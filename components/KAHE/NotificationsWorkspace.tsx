import React, { useCallback, useEffect, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    Bell,
    Check,
    CheckCircle2,
    Eye,
    Search,
    User,
} from 'lucide-react';
import { DataTable, type DataTableColumn } from 'mantine-datatable';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import Models from '@/imports/models.import';
import { capitalizeFLetter, Failure, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';

export interface NotificationRecord {
    id: number;
    recipientStaffId?: number | null;
    category: string;
    type: string;
    title: string;
    message: string;
    contactId?: number | null;
    studentName: string;
    enquiryId: string;
    entityType: string;
    entityId?: number | null;
    actorId?: number | null;
    actorName: string;
    isRead: boolean;
    createdAt: string;
    displayTime: string;
}

type ReadFilter = 'all' | 'unread' | 'read';

interface NotificationsWorkspaceProps {
    mode?: 'admin' | 'telecaller' | 'counsellor';
}

const mapApiNotification = (item: any): NotificationRecord => {
    const createdAt = String(item?.createdAt || item?.created_at || '');
    const parsed = createdAt ? moment(createdAt) : null;
    return {
        id: Number(item?.id ?? 0),
        recipientStaffId: item?.recipientStaffId ?? null,
        category: String(item?.category || 'general'),
        type: String(item?.type || ''),
        title: String(item?.title || 'Notification'),
        message: String(item?.message || '—'),
        contactId: item?.contactId ?? (item?.entityType === 'contact' ? item?.entityId : null),
        studentName: String(item?.studentName || ''),
        enquiryId: String(item?.enquiryId || ''),
        entityType: String(item?.entityType || ''),
        entityId: item?.entityId ?? null,
        actorId: item?.actorId ?? null,
        actorName:
            item?.actorName && String(item.actorName).trim().toLowerCase() !== 'system'
                ? String(item.actorName).trim()
                : '',
        isRead: Boolean(item?.isRead),
        createdAt,
        displayTime: parsed?.isValid() ? parsed.format('DD MMM YYYY, hh:mm A') : '—',
    };
};

const categoryBadgeClass = (category: string) => {
    const lower = category.toLowerCase();
    if (lower.includes('admission')) return 'badge-soft-green';
    if (lower.includes('counsell')) return 'badge-stage-warning badge-stage-warning--compact';
    return 'lead-source-badge';
};

const NotificationsWorkspace: React.FC<NotificationsWorkspaceProps> = ({ mode = 'admin' }) => {
    const router = useRouter();

    const [state, setState] = useSetState({
        notifications: [] as NotificationRecord[],
        isLoading: true,
        markingId: null as number | null,
        readFilter: 'all' as ReadFilter,
        categoryFilter: 'All',
        search: '',
        currentPage: 1,
        recordsPerPage: 10,
        totalRecords: 0,
        unreadCount: 0,
        selectedContactNotification: null as NotificationRecord | null,
    });

    const debouncedSearch = useDebounce(state.search, 250);

    const loadNotifications = useCallback(
        async (
            page = state.currentPage,
            pageSize = state.recordsPerPage,
            readFilter = state.readFilter,
            categoryFilter = state.categoryFilter,
            search = debouncedSearch
        ) => {
            setState({ isLoading: true });
            try {
                const body: Record<string, any> = {};
                if (search && String(search).trim()) body.search = String(search).trim();
                if (categoryFilter && categoryFilter !== 'All') body.category = categoryFilter;
                if (readFilter === 'unread') body.isRead = false;
                if (readFilter === 'read') body.isRead = true;

                const res: any = await Models.notifications.list(page, pageSize, body);
                const rawList = Array.isArray(res?.data) ? res.data : [];
                const mapped = rawList.map(mapApiNotification);
                const meta = res?.meta || {};

                setState({
                    notifications: mapped,
                    totalRecords: Number(meta.total ?? mapped.length),
                    unreadCount: Number(
                        meta.unreadCount ?? mapped.filter((n) => !n.isRead).length
                    ),
                    isLoading: false,
                });
            } catch (error: any) {
                console.log('loadNotifications error:', error);
                Failure(typeof error === 'string' ? error : 'Unable to load notifications.');
                setState({ notifications: [], totalRecords: 0, isLoading: false });
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [
            state.currentPage,
            state.recordsPerPage,
            state.readFilter,
            state.categoryFilter,
            debouncedSearch,
        ]
    );

    useEffect(() => {
        loadNotifications(
            state.currentPage,
            state.recordsPerPage,
            state.readFilter,
            state.categoryFilter,
            debouncedSearch
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        state.currentPage,
        state.recordsPerPage,
        state.readFilter,
        state.categoryFilter,
        debouncedSearch,
    ]);

    useEffect(() => {
        const handleExternalUpdate = () => {
            loadNotifications(
                state.currentPage,
                state.recordsPerPage,
                state.readFilter,
                state.categoryFilter,
                debouncedSearch
            );
        };
        if (typeof window !== 'undefined') {
            window.addEventListener('crmNotificationsUpdated', handleExternalUpdate);
        }
        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('crmNotificationsUpdated', handleExternalUpdate);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        state.currentPage,
        state.recordsPerPage,
        state.readFilter,
        state.categoryFilter,
        debouncedSearch,
    ]);

    useEffect(() => {
        if (!router.isReady) return;
        const contactIdParam = router.query.contactId;
        if (contactIdParam) {
            const numericContactId = Number(
                Array.isArray(contactIdParam) ? contactIdParam[0] : contactIdParam
            );
            if (Number.isFinite(numericContactId) && numericContactId > 0) {
                const studentNameParam = Array.isArray(router.query.studentName)
                    ? router.query.studentName[0]
                    : router.query.studentName;
                const enquiryIdParam = Array.isArray(router.query.enquiryId)
                    ? router.query.enquiryId[0]
                    : router.query.enquiryId;
                setState({
                    selectedContactNotification: {
                        id: Number(router.query.notificationId || 0),
                        category: 'admission',
                        type: '',
                        title: '',
                        message: '',
                        contactId: numericContactId,
                        studentName: String(studentNameParam || 'Student'),
                        enquiryId: String(enquiryIdParam || ''),
                        entityType: 'contact',
                        entityId: numericContactId,
                        actorName: '',
                        isRead: true,
                        createdAt: '',
                        displayTime: '',
                    },
                });
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query.contactId, router.query.notificationId]);

    const handleMarkAsRead = async (item: NotificationRecord, e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (item.isRead) return;
        setState({ markingId: item.id });
        try {
            await Models.notifications.markAsRead(item.id);
            const nextUnreadCount = Math.max(0, Number(state.unreadCount || 0) - 1);
            const nextList =
                state.readFilter === 'unread'
                    ? (state.notifications as NotificationRecord[]).filter((n) => n.id !== item.id)
                    : (state.notifications as NotificationRecord[]).map((n) =>
                          n.id === item.id ? { ...n, isRead: true } : n
                      );
            setState({
                notifications: nextList,
                unreadCount: nextUnreadCount,
                markingId: null,
            });
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('crmNotificationsUpdated'));
            }
            Success('Notification marked as read.');
        } catch (error: any) {
            setState({ markingId: null });
            Failure(typeof error === 'string' ? error : 'Failed to mark notification as read.');
        }
    };

    const handleRowClick = async (item: NotificationRecord) => {
        if (!item.isRead) {
            await handleMarkAsRead(item);
        }
        if (item.contactId) {
            setState({ selectedContactNotification: item });
        }
    };

    const categoryOptions = useMemo(() => {
        const dynamic = Array.from(
            new Set(
                (state.notifications as NotificationRecord[])
                    .map((n) => n.category)
                    .filter(Boolean)
            )
        );
        const defaults = ['admission', 'followup', 'counselling', 'assignment'];
        const merged = Array.from(new Set([...defaults, ...dynamic]));
        return [
            { value: 'All', label: 'All Categories' },
            ...merged.map((cat) => ({
                value: cat,
                label: capitalizeFLetter(cat),
            })),
        ];
    }, [state.notifications]);

    const filteredRecords = useMemo(() => {
        return (state.notifications as NotificationRecord[]).filter((item) => {
            if (state.readFilter === 'unread' && item.isRead) return false;
            if (state.readFilter === 'read' && !item.isRead) return false;
            if (
                state.categoryFilter !== 'All' &&
                item.category.toLowerCase() !== state.categoryFilter.toLowerCase()
            ) {
                return false;
            }
            if (debouncedSearch && String(debouncedSearch).trim()) {
                const q = String(debouncedSearch).trim().toLowerCase();
                const matches =
                    item.title.toLowerCase().includes(q) ||
                    item.message.toLowerCase().includes(q) ||
                    item.studentName.toLowerCase().includes(q) ||
                    item.enquiryId.toLowerCase().includes(q) ||
                    item.actorName.toLowerCase().includes(q);
                if (!matches) return false;
            }
            return true;
        });
    }, [state.notifications, state.readFilter, state.categoryFilter, debouncedSearch]);

    const mapToSidebar = (item: NotificationRecord | null): ContactDetailData | null => {
        if (!item || !item.contactId) return null;
        return {
            id: String(item.contactId),
            studentName: item.studentName || 'Student',
            recordNumber: item.enquiryId || `#${item.contactId}`,
            statusBadge: '',
            academicYear: '',
            leadSource: '',
            owner: item.actorName || '',
            assignedOwner: item.actorName || '',
            callsAttempted: 0,
            callsConnected: 0,
            lastOutcome: '',
            nextAction: item.message,
            institution: '',
            course: '',
            city: '',
            mobile: '',
            email: '',
        };
    };

    const columns: DataTableColumn<NotificationRecord>[] = [
        {
            accessor: 'title',
            title: 'Notification & Purpose',
            render: (row) => (
                <div className="flex min-w-[230px] max-w-[340px] items-start gap-2.5 whitespace-normal">
                    <span
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            row.isRead ? 'bg-gray-300 dark:bg-gray-600' : 'bg-[#246b45]'
                        }`}
                        title={row.isRead ? 'Read' : 'Unread'}
                    />
                    <div className="min-w-0">
                        <div
                            className={`text-[13.5px] leading-snug ${
                                row.isRead
                                    ? 'font-medium text-primary dark:text-gray-200'
                                    : 'font-bold text-primary dark:text-white'
                            }`}
                        >
                            {row.title}
                        </div>
                        <div className="mt-0.5 text-[12.5px] leading-relaxed text-secondary">
                            {row.message}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            accessor: 'studentName',
            title: 'Contact',
            render: (row) =>
                row.studentName || row.enquiryId ? (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleRowClick(row);
                        }}
                        className="flex cursor-pointer flex-col border-0 bg-transparent p-0 text-left whitespace-nowrap"
                    >
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-dgreen hover:underline">
                            <User className="h-3.5 w-3.5 shrink-0" />
                            <span>{row.studentName || 'Contact'}</span>
                        </span>
                        {row.enquiryId ? (
                            <span className="mt-0.5 font-mono text-[11.5px] text-secondary">
                                {row.enquiryId}
                            </span>
                        ) : null}
                    </button>
                ) : (
                    <span className="body-sub-text text-secondary whitespace-nowrap">—</span>
                ),
        },
        {
            accessor: 'category',
            title: 'Category',
            render: (row) => (
                <span className={`${categoryBadgeClass(row.category)} whitespace-nowrap`}>
                    {capitalizeFLetter(row.category)}
                </span>
            ),
        },
        {
            accessor: 'actorName',
            title: 'By',
            render: (row) => (
                <span className="body-sub-text text-primary whitespace-nowrap">
                    {row.actorName || '—'}
                </span>
            ),
        },
        {
            accessor: 'displayTime',
            title: 'When',
            render: (row) => (
                <span className="whitespace-nowrap font-mono text-[12px] text-secondary">
                    {row.displayTime}
                </span>
            ),
        },
        {
            accessor: 'isRead',
            title: 'Status',
            render: (row) => (
                <span
                    className={`${
                        row.isRead ? 'lead-source-badge' : 'badge-soft-green'
                    } whitespace-nowrap`}
                >
                    {row.isRead ? 'Read' : 'Unread'}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            textAlignment: 'right',
            render: (row) => (
                <div
                    className="flex items-center justify-end gap-1.5 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    {!row.isRead && (
                        <button
                            type="button"
                            disabled={state.markingId === row.id}
                            onClick={(e) => handleMarkAsRead(row, e)}
                            className="btn-sm-outline !border-[#246b45] !text-[#246b45]"
                        >
                            <Check className="h-3.5 w-3.5" />
                            <span>{state.markingId === row.id ? 'Saving...' : 'Mark Read'}</span>
                        </button>
                    )}
                    {row.contactId ? (
                        <button
                            type="button"
                            onClick={() => handleRowClick(row)}
                            className="btn-sm-outline"
                        >
                            <Eye className="h-3.5 w-3.5" />
                            <span>View</span>
                        </button>
                    ) : row.isRead ? (
                        <span className="inline-flex items-center gap-1 text-[12px] text-secondary">
                            <CheckCircle2 className="h-3.5 w-3.5 text-dgreen" />
                            Done
                        </span>
                    ) : null}
                </div>
            ),
        },
    ];

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>Notifications · KAHE Admissions CRM</title>
            </Head>

            {/* Page Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="page-title m-0">Notifications</h1>
                    <p className="page-subtitle m-0">
                        Real-time alerts for stage updates, follow-ups, assignments, and verification requests
                    </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3.5 py-2 text-[13px] shadow-sm dark:border-gray-700 dark:bg-[#0e1726]">
                    <Bell className="h-4 w-4 text-dgreen" />
                    <span className="font-bold text-primary dark:text-white">{state.unreadCount}</span>
                    <span className="text-secondary">unread</span>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="contacts-filters">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2.5 flex-1">
                        <div className="w-full sm:w-72">
                            <TextInput
                                value={state.search}
                                onChange={(val: string) =>
                                    setState({ search: val, currentPage: 1 })
                                }
                                placeholder="Search student, Enquiry ID, title..."
                                bgColor="#ffffff"
                                icon={<Search />}
                            />
                        </div>

                        <div className="w-44">
                            <CustomSelect
                                options={categoryOptions}
                                value={
                                    categoryOptions.find((o) => o.value === state.categoryFilter) ||
                                    categoryOptions[0]
                                }
                                onChange={(opt) =>
                                    setState({
                                        categoryFilter: opt?.value ? String(opt.value) : 'All',
                                        currentPage: 1,
                                    })
                                }
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                            />
                        </div>

                        <div className="contacts-period">
                            {(
                                [
                                    { id: 'all', label: 'All' },
                                    { id: 'unread', label: `Unread (${state.unreadCount})` },
                                    { id: 'read', label: 'Read' },
                                ] as const
                            ).map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() =>
                                        setState({ readFilter: tab.id, currentPage: 1 })
                                    }
                                    className={`contacts-period__btn ${
                                        state.readFilter === tab.id ? 'is-active' : ''
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="body-sub-text text-secondary whitespace-nowrap">
                        {state.totalRecords} total notifications
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overview-panel contacts-data-table-wrap !p-0">
                <DataTable
                    className="contacts-data-table notifications-data-table table-responsive no-rounded"
                    minHeight={240}
                    records={filteredRecords}
                    columns={columns}
                    fetching={state.isLoading}
                    withBorder={false}
                    highlightOnHover
                    noRecordsText="No notifications found."
                    rowClassName={(row) =>
                        row.isRead
                            ? 'cursor-pointer'
                            : 'bg-[#f4faf6] dark:bg-[#102218] cursor-pointer'
                    }
                    onRowClick={(row: any) => {
                        const item = (row?.record || row) as NotificationRecord;
                        if (item?.id) handleRowClick(item);
                    }}
                />

                {state.totalRecords > 0 && (
                    <div className="contacts-data-table-footer">
                        <Pagination
                            totalPage={state.totalRecords}
                            pageSize={state.recordsPerPage}
                            currentPages={state.currentPage}
                            activeNumber={(page: number) => setState({ currentPage: page })}
                            infoLabel="notifications"
                            showInfo
                            leftExtra={
                                <div className="pagination__rows">
                                    <span className="pagination__rows-label">Rows:</span>
                                    <div className="pagination__rows-select">
                                        <CustomSelect
                                            options={[10, 20, 50].map((n) => ({
                                                value: String(n),
                                                label: String(n),
                                            }))}
                                            value={{
                                                value: String(state.recordsPerPage),
                                                label: String(state.recordsPerPage),
                                            }}
                                            onChange={(opt) =>
                                                setState({
                                                    recordsPerPage: Number(opt?.value || 10),
                                                    currentPage: 1,
                                                })
                                            }
                                            isClearable={false}
                                            isSearchable={false}
                                            bgColor="#ffffff"
                                            compact
                                        />
                                    </div>
                                </div>
                            }
                        />
                    </div>
                )}
            </div>

            {/* Student Detail Sidebar when clicking a notification linked to a contact */}
            <ContactDetailSidebar
                open={Boolean(state.selectedContactNotification?.contactId)}
                onClose={() => setState({ selectedContactNotification: null })}
                contact={mapToSidebar(state.selectedContactNotification)}
                initialTab="overview"
                mode={mode === 'telecaller' ? 'telecaller' : 'admin'}
            />
        </div>
    );
};

export default NotificationsWorkspace;
