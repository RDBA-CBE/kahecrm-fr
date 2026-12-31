import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import moment from 'moment';
import type { DataTableColumn } from 'mantine-datatable';
import { CheckCircle2, Eye, Mail, MessageCircle, MoreHorizontal, Trash2 } from 'lucide-react';
import CustomSelect from '@/components/Select';
import { AssignedByCell, AssignedToCell, resolveAssigneeDisplay } from '@/components/KAHE/AssignmentTableCells';
import { requestSendEmail } from '@/components/KAHE/MissingEmailPopup';
import TableRowActionsMenu, { getTableRowMenuPosition, type RowMenuPosition } from '@/components/KAHE/TableRowActionsMenu';
import { navigateToContactChat, navigateToContactEmail } from '@/utils/contactCommunication.utils';
import Models from '@/imports/models.import';
import {
    capitalizeFLetter,
    confirmAction,
    Failure,
    formatDisplayDate,
    getFollowUpBadgeClass,
    getStageBadgeClass,
    Success,
} from '@/utils/functions.utils';

export type DashboardTableLayout = 'contacts' | 'follow_ups' | 'counselling' | 'appointments' | 'assignment';

type SelectOption = { value: string | number; label: string };

const SELECT_USER_OPTION: SelectOption = { value: 'Select User', label: 'Select User' };

const FOLLOW_UP_OUTCOME_COLOR: Record<string, string> = {
    Interested: 'text-emerald-700',
    Busy: 'text-amber-600',
    'No Answer': 'text-gray-500',
    'Call Later': 'text-blue-600',
    'Not Interested': 'text-red-600',
};

const COUNSELLING_OUTCOME_COLOR: Record<string, string> = {
    Interested: 'text-dgreen',
    'Counselling Needed': 'text-[#b45309]',
    Callback: 'text-blue-600',
    Busy: 'text-amber-600',
    'No Answer': 'text-gray-500',
    'Not Interested': 'text-red-600',
};

type CounsellingStatus = 'Pending' | 'In Progress' | 'Completed';

const COUNSELLING_STATUS_BADGE_CLASS: Record<CounsellingStatus, string> = {
    Pending: 'bg-[#fef3c7] text-[#b45309] dark:bg-amber-950/40 dark:text-amber-300',
    'In Progress': 'bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-950/40 dark:text-blue-400',
    Completed: 'bg-[#d1fae5] text-[#047857] dark:bg-emerald-950/40 dark:text-emerald-400',
};

const CLOSED_FOLLOW_UP_STAGES = ['applied', 'admitted', 'documents pending', 'fee pending'];

const rawOf = (row: any) => row?.allData || row || {};

const stageOf = (row: any): string =>
    String(typeof row.status === 'object' && row.status ? row.status.status || row.status.name || 'New' : row.status || 'New');

const cityOf = (row: any): string =>
    (typeof row.city === 'object' && row.city ? row.city.city_name || row.city.name : row.city) || '—';

const formatPhone = (phone: string) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
    if (digits.length > 10) return `${digits.slice(-10, -5)} ${digits.slice(-5)}`;
    return phone || '—';
};

const normalizeCounsellingStatus = (value: unknown): CounsellingStatus => {
    const status = String(value || '').toLowerCase().replace(/[_-]/g, ' ');
    if (status.includes('complete')) return 'Completed';
    if (status.includes('progress')) return 'In Progress';
    return 'Pending';
};

const normalizeFollowUpStatus = (value: unknown, date: string): string => {
    const statusText = String(value || '').trim();
    const status = statusText.toLowerCase().replace(/[_-]/g, ' ');
    if (status.includes('complete')) return 'Completed';
    if (status.includes('overdue')) return 'Overdue';
    if (status.includes('due')) return 'Due Today';
    if (status.includes('upcoming')) return 'Upcoming';
    if (statusText) return statusText;
    const followUpDate = moment(date, 'YYYY-MM-DD', true);
    if (!followUpDate.isValid()) return 'Not scheduled';
    if (followUpDate.isBefore(moment(), 'day')) return 'Overdue';
    if (followUpDate.isSame(moment(), 'day')) return 'Due Today';
    return 'Upcoming';
};

const mapAssignmentStage = (status: string): string => {
    const s = String(status || '').toLowerCase();
    if (s.includes('counsel')) return 'Counselling';
    if (s.includes('interest')) return 'Interested';
    if (s.includes('contact')) return 'Contacted';
    if (s.includes('admit')) return 'Admitted';
    if (s.includes('appl')) return 'Applied';
    if (s) return capitalizeFLetter(status);
    return 'New';
};

const assignmentOf = (row: any) => {
    const item = rawOf(row);
    const assignedName =
        item?.assignedToName ||
        (typeof item?.assigned_to === 'object' && item?.assigned_to
            ? (capitalizeFLetter(item.assigned_to.first_name) + ' ' + capitalizeFLetter(item.assigned_to.last_name)).trim() ||
              capitalizeFLetter(item.assigned_to.username)
            : item?.assigned_to) ||
        '';
    const assignedToId = item?.assignedToId ?? item?.assigned_to_id ?? null;
    const isUnassigned =
        item?.assignmentStatus === 'Unassigned' || (!assignedToId && (!assignedName || assignedName === 'Unassigned'));
    return {
        ...row,
        assignment_status: isUnassigned ? 'Unassigned' : 'Assigned',
        assigned_to: isUnassigned ? '—' : assignedName || '—',
        assigned_to_id: assignedToId,
        assigned_by: item?.assignedByName || item?.assigned_by || item?.assignedBy || '',
        assigned_by_role: item?.assignedByRole || item?.assignerRole || '',
        assigned_role: item?.assignedToRole || item?.assigned_role || '',
        assignment_date: item?.assignedDateTime ? moment(item.assignedDateTime).format('DD/MM/YYYY') : '—',
        stage: mapAssignmentStage(item?.admissionStage || item?.status?.status || item?.status || item?.stage || ''),
    };
};

const formatStaffLabel = (item: any) =>
    capitalizeFLetter(
        item?.name ||
            `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
            item?.username ||
            (item?.id != null ? `Staff #${item.id}` : '')
    );

const errorMessage = (error: any, fallback: string) =>
    typeof error === 'string' ? error : error?.message || error?.error || fallback;

const StageBadge = ({ stage }: { stage: string }) => (
    <span className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${getStageBadgeClass(stage)}`}>{stage}</span>
);

const FollowUpBadge = ({ status, label }: { status: string; label?: string }) => (
    <span className={`body-sub-text inline-flex w-fit rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(status)}`}>
        {label ?? status}
    </span>
);

const CourseCell = ({ course }: { course?: string }) => {
    const value = course && course !== '—' ? course : '—';
    return (
        <div className="flex max-w-[200px] flex-col">
            <span className={`body-text truncate ${value === '—' ? 'text-secondary' : 'font-normal text-primary'}`} title={value}>
                {value}
            </span>
        </div>
    );
};

interface UseOwnDashboardTableColumnsArgs {
    layout: DashboardTableLayout | null;
    rows: any[];
    onView: (row: any) => void;
    onChanged: () => void;
}

export const useOwnDashboardTableColumns = ({ layout, rows, onView, onChanged }: UseOwnDashboardTableColumnsArgs) => {
    const router = useRouter();
    const [menu, setMenu] = useState<{ id: string; position: RowMenuPosition } | null>(null);
    const [completingId, setCompletingId] = useState<string | null>(null);
    const [staff, setStaff] = useState<{ options: SelectOption[]; page: number; hasNext: boolean; loading: boolean }>({
        options: [],
        page: 0,
        hasNext: true,
        loading: false,
    });

    const loadStaff = async () => {
        if (staff.loading || !staff.hasNext) return;
        const nextPage = staff.page + 1;
        setStaff((prev) => ({ ...prev, loading: true }));
        try {
            const res: any = await Models.user.userList(nextPage, { role: 'all' });
            const list = res?.data ?? res?.results ?? [];
            const opts = (Array.isArray(list) ? list : []).map((item: any) => ({ value: item?.id, label: formatStaffLabel(item) }));
            setStaff((prev) => ({
                options: [...prev.options, ...opts],
                page: nextPage,
                hasNext: Boolean(res?.meta?.next),
                loading: false,
            }));
        } catch (error) {
            setStaff((prev) => ({ ...prev, loading: false }));
            console.log('loadStaff error:', error);
        }
    };

    useEffect(() => {
        if (layout === 'assignment' && staff.page === 0) void loadStaff();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [layout]);

    useEffect(() => {
        setMenu(null);
    }, [layout, rows]);

    const closeMenu = () => setMenu(null);

    const refresh = () => onChanged();

    const handleSendEmail = (row: any) => {
        requestSendEmail({
            contact: row,
            send: (email) => navigateToContactEmail(router, '/email', email),
            onUpdated: refresh,
        });
    };

    const handleDelete = (row: any) => {
        if (!row?.id) {
            Failure('Contact id not found');
            return;
        }
        confirmAction({
            title: 'Delete this contact?',
            text: `Delete ${row?.student_name || row?.enquiry_id || 'this contact'}? This cannot be undone.`,
            confirmButtonText: 'Yes, Delete',
            onConfirm: async () => {
                try {
                    await Models.contacts.delete(row.id);
                    Success('Contact deleted successfully');
                    refresh();
                } catch (error: any) {
                    Failure(errorMessage(error, 'Failed to delete contact'));
                }
            },
        });
    };

    const requestCompleteFollowUp = (row: any) => {
        if (String(row.follow_up_status || '').toLowerCase() === 'completed') return;
        confirmAction({
            title: 'Mark follow-up as completed?',
            text: `Complete the follow-up for ${row.student_name || 'this contact'}?`,
            confirmButtonText: 'Complete',
            cancelButtonText: 'Cancel',
            onConfirm: async () => {
                if (!row?.id) {
                    Failure('Contact id not found');
                    return;
                }
                try {
                    setCompletingId(String(row.id));
                    await Models.contacts.update({ follow_up_status: 'Completed', followUpStatus: 'Completed' }, row.id);
                    Success('Follow-up marked as completed');
                    refresh();
                } catch (error: any) {
                    Failure(errorMessage(error, 'Failed to mark follow-up completed'));
                } finally {
                    setCompletingId(null);
                }
            },
        });
    };

    const requestReassign = (row: any, currentId: string | number | null, option: SelectOption) => {
        if (String(option.value) === String(SELECT_USER_OPTION.value)) {
            if (currentId == null || currentId === '') return;
            confirmAction({
                title: 'Confirm unassignment?',
                text: 'Are you sure to unassign this contact?',
                confirmButtonText: 'Yes, unassign',
                cancelButtonText: 'Cancel',
                onConfirm: async () => {
                    try {
                        try {
                            await Models.contacts.assignBulk({ contactIds: [row.id], assigneeId: null, note: '' });
                        } catch {
                            await Models.contacts.update({ assignedToId: null }, row.id);
                        }
                        Success('Unassigned 1 contact');
                        refresh();
                    } catch (error: any) {
                        Failure(errorMessage(error, 'Failed to unassign contacts'));
                    }
                },
            });
            return;
        }
        if (currentId != null && String(currentId) === String(option.value)) return;
        confirmAction({
            title: 'Confirm reassignment?',
            text: `Are you sure to assign ${option.label}?`,
            confirmButtonText: 'Yes, assign',
            cancelButtonText: 'Cancel',
            onConfirm: async () => {
                try {
                    await Models.contacts.assignBulk({ contactIds: [row.id], assigneeId: option.value, note: '' });
                    Success(`Assigned 1 contact to ${option.label}`);
                    refresh();
                } catch (error: any) {
                    Failure(errorMessage(error, 'Failed to assign contacts'));
                }
            },
        });
    };

    const menuButton = (row: any) => {
        const id = String(row.id || row.enquiry_id);
        return (
            <button
                type="button"
                className="btn-icon shrink-0"
                aria-label="More actions"
                onClick={(e) => {
                    e.stopPropagation();
                    if (menu?.id === id) {
                        closeMenu();
                        return;
                    }
                    setMenu({ id, position: getTableRowMenuPosition(e.currentTarget, 192, 160) });
                }}
            >
                <MoreHorizontal className="h-4 w-4" />
            </button>
        );
    };

    const actionsColumn: DataTableColumn<any> = {
        accessor: 'actions',
        title: 'Actions',
        titleClassName: '!text-center',
        textAlignment: 'center',
        render: (row: any) => (
            <div className="relative flex items-center justify-center gap-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="btn-sm-outline" onClick={() => onView(row)}>
                    <span>Update & View</span>
                </button>
                {menuButton(row)}
            </div>
        ),
    };

    const recordNumberColumn = (accessor: string, sortable = false): DataTableColumn<any> => ({
        accessor,
        title: 'Record Number',
        sortable,
        render: (row: any) => (
            <button type="button" onClick={() => onView(row)} className="record-number text-left hover:underline">
                {row.record_number || row.enquiry_id || '—'}
            </button>
        ),
    });

    const studentColumn = (title: string, sortable = false): DataTableColumn<any> => ({
        accessor: 'student_name',
        title,
        sortable,
        render: (row: any) => (
            <button type="button" onClick={() => onView(row)} className="body-text text-left font-semibold text-primary hover:text-green">
                {row.student_name || '—'}
            </button>
        ),
    });

    const assignedToColumn = (accessor: string, sortable = false): DataTableColumn<any> => ({
        accessor,
        title: 'Assigned To',
        sortable,
        render: (row: any) => <AssignedToCell row={row} />,
    });

    const assignedByColumn: DataTableColumn<any> = {
        accessor: 'assigned_by',
        title: 'Assigned By',
        render: (row: any) => <AssignedByCell row={row} />,
    };

    const stageColumn = (accessor: string, sortable = false): DataTableColumn<any> => ({
        accessor,
        title: 'Stage',
        sortable,
        render: (row: any) => <StageBadge stage={stageOf(row)} />,
    });

    // Matches /contacts/all_contacts
    const contactColumns = (): DataTableColumn<any>[] => [
        recordNumberColumn('enquiry_id', true),
        studentColumn('Student Name', true),
        {
            accessor: 'phone_number',
            title: 'Mobile',
            noWrap: true,
            render: (row: any) => (
                <div className="flex min-w-[8.5rem] flex-col whitespace-nowrap">
                    <span className="body-text font-semibold text-primary">{row.phone_number || '—'}</span>
                </div>
            ),
        },
        {
            accessor: 'city',
            title: 'City',
            sortable: true,
            render: (row: any) => <span className="body-text font-medium text-primary">{cityOf(row)}</span>,
        },
        {
            accessor: 'lead_source',
            title: 'Lead Source',
            render: (row: any) => (
                <span className="lead-source-badge">{row.lead_source && row.lead_source !== '—' ? row.lead_source : 'Website'}</span>
            ),
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            sortable: true,
            render: (row: any) => <CourseCell course={row.target_course} />,
        },
        assignedToColumn('assigned_to', true),
        assignedByColumn,
        stageColumn('status', true),
        {
            accessor: 'follow_up',
            title: 'Scheduled Follow-up',
            render: (row: any) => {
                if (CLOSED_FOLLOW_UP_STAGES.includes(stageOf(row).trim().toLowerCase())) {
                    return (
                        <div className="flex flex-col">
                            <FollowUpBadge status="Completed" />
                        </div>
                    );
                }
                const apiFollowStatus = String(row.follow_up_status || row.followUpStatus || '').trim();
                const followDate = row.follow_up_date || row.next_follow_up || row.next_followup || row.callback_date || '';
                if (!followDate || !moment(followDate).isValid()) {
                    return <FollowUpBadge status={apiFollowStatus || 'Not scheduled'} />;
                }
                const today = moment().startOf('day');
                const follow = moment(followDate).startOf('day');
                const derivedLabel = follow.isBefore(today, 'day') ? 'Overdue' : follow.isSame(today, 'day') ? 'Due Today' : 'Upcoming';
                return (
                    <div className="flex flex-col">
                        <FollowUpBadge status={apiFollowStatus || derivedLabel} />
                        <span className="body-sub-text mt-0.5 font-mono font-medium text-secondary">
                            {moment(followDate).format('DD/MM/YYYY')}
                        </span>
                    </div>
                );
            },
        },
        actionsColumn,
    ];

    // Matches /admin/telecaller/follow_ups
    const followUpColumns = (): DataTableColumn<any>[] => [
        recordNumberColumn('record_number'),
        studentColumn('Student'),
        {
            accessor: 'contact_number',
            title: 'Mobile',
            noWrap: true,
            render: (row: any) => <span className="body-text font-semibold text-primary">{formatPhone(row.phone_number)}</span>,
        },
        {
            accessor: 'city',
            title: 'City',
            render: (row: any) => <span className="body-text font-medium text-primary">{cityOf(row)}</span>,
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            render: (row: any) => (
                <div className="flex max-w-[200px] flex-col">
                    <span className="body-text truncate text-primary" title={row.target_course}>
                        {row.target_course || '—'}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'outcome',
            title: 'Last Call',
            render: (row: any) => {
                const item = rawOf(row);
                const outcome = capitalizeFLetter(item.callOutcome) || '—';
                return (
                    <div className="flex flex-col">
                        <span className={`body-text font-semibold ${FOLLOW_UP_OUTCOME_COLOR[outcome] || 'text-primary'}`}>{outcome}</span>
                        <span className="body-sub-text mt-0.5 text-secondary">
                            Attempts: {Number(item.callAttempts ?? 0)} · Connected: {Number(item.successfulContacts ?? 0)}
                        </span>
                    </div>
                );
            },
        },
        {
            accessor: 'scheduled_date',
            title: 'Scheduled Follow-up',
            render: (row: any) => {
                const date = row.follow_up_date;
                const hasDate = Boolean(date) && moment(date).isValid();
                const status = row.follow_up_status || (hasDate ? 'Scheduled' : 'Not scheduled');
                return (
                    <div className="flex flex-col">
                        <FollowUpBadge status={status} />
                        {hasDate && (
                            <span className="body-sub-text mt-0.5 font-mono font-medium text-secondary">{formatDisplayDate(date)}</span>
                        )}
                    </div>
                );
            },
        },
        assignedToColumn('assigned_telecaller'),
        assignedByColumn,
        stageColumn('stage'),
        {
            accessor: 'complete_follow_up',
            title: 'Complete Follow-up',
            render: (row: any) => {
                const completed = String(row.follow_up_status || '').toLowerCase() === 'completed';
                const saving = completingId === String(row.id);
                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            className={`btn-sm-outline inline-flex items-center gap-1.5 ${
                                completed ? '!border-emerald-200 !bg-emerald-50 !text-emerald-700' : ''
                            }`}
                            disabled={completed || saving}
                            onClick={() => requestCompleteFollowUp(row)}
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{completed ? 'Completed' : saving ? 'Saving…' : 'Complete'}</span>
                        </button>
                    </div>
                );
            },
        },
        actionsColumn,
    ];

    // Matches /counsellor/queue
    const counsellingColumns = (): DataTableColumn<any>[] => [
        recordNumberColumn('record_number'),
        studentColumn('Student Name'),
        {
            accessor: 'city',
            title: 'City',
            render: (row: any) => <span className="body-text whitespace-nowrap font-semibold text-primary">{cityOf(row)}</span>,
        },
        {
            accessor: 'mobile',
            title: 'Mobile',
            render: (row: any) => <span className="body-text whitespace-nowrap font-semibold text-primary">{row.phone_number || '—'}</span>,
        },
        {
            accessor: 'target_programme',
            title: 'Interested Course',
            render: (row: any) => {
                const item = rawOf(row);
                const course = item.interestedCourse || item.target_course || item.course || '';
                return (
                    <div className="flex max-w-[200px] flex-col">
                        <span className="body-text truncate font-normal text-primary" title={course}>
                            {course || '—'}
                        </span>
                    </div>
                );
            },
        },
        {
            accessor: 'assigned_by',
            title: 'Assigned By',
            render: (row: any) => {
                const item = rawOf(row);
                const assignee = resolveAssigneeDisplay(item).name;
                const referredBy = capitalizeFLetter(item.referredByStaffName || item.referred_by || '');
                return (
                    <AssignedByCell
                        row={{
                            ...row,
                            assigned_to: assignee || referredBy || '',
                            assigned_by_role: item.assignedByRole || item.assignerRole || item.createdByRole || '',
                        }}
                    />
                );
            },
        },
        stageColumn('current_stage'),
        {
            accessor: 'last_outcome',
            title: 'Last Call & Outcome',
            render: (row: any) => {
                const item = rawOf(row);
                const outcome = item.callOutcome || item.lastOutcome || item.last_outcome || '';
                const lastCallAt = item.lastCallAt || item.last_call_at || item.lastContactedAt || item.last_contacted_at || '';
                const when = lastCallAt ? formatDisplayDate(lastCallAt) : '';
                const by = item.lastCallBy || item.last_call_by || resolveAssigneeDisplay(item).name;
                return (
                    <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                            <span className={`body-text font-semibold ${COUNSELLING_OUTCOME_COLOR[outcome] || 'text-primary'}`}>
                                {outcome || '—'}
                            </span>
                        </div>
                        {(when || by) && (
                            <span className="body-sub-text mt-0.5 line-clamp-2 max-w-[195px] text-secondary">
                                {[when, by].filter(Boolean).join(' · ')}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            accessor: 'counselling_status',
            title: 'Counselling Status',
            render: (row: any) => {
                const item = rawOf(row);
                const status = normalizeCounsellingStatus(item.counsellingStatus || item.counselling_status);
                return (
                    <span className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${COUNSELLING_STATUS_BADGE_CLASS[status]}`}>
                        {status}
                    </span>
                );
            },
        },
        {
            accessor: 'followup_status',
            title: 'Scheduled Follow-up',
            render: (row: any) => {
                const item = rawOf(row);
                const rawDate = item.nextFollowUpDate || item.follow_up_date || item.next_followup || '';
                const date = rawDate && moment(rawDate).isValid() ? moment(rawDate).format('YYYY-MM-DD') : '';
                const status = CLOSED_FOLLOW_UP_STAGES.includes(stageOf(row).trim().toLowerCase())
                    ? 'Completed'
                    : normalizeFollowUpStatus(item.followUpStatus || item.follow_up_status, date);
                const nextAction = item.nextActionText || item.next_action || '';
                return (
                    <div className="flex flex-col">
                        <FollowUpBadge status={status} />
                        {date && (
                            <span className="body-sub-text mt-0.5 font-mono font-medium text-secondary">{moment(date).format('DD/MM/YYYY')}</span>
                        )}
                        {nextAction && <span className="body-sub-text mt-0.5 line-clamp-1 max-w-[205px] text-secondary">{nextAction}</span>}
                    </div>
                );
            },
        },
        actionsColumn,
    ];

    // Matches /counsellor/queue appointments table
    const appointmentColumns = (): DataTableColumn<any>[] => [
        {
            accessor: 'student_name',
            title: 'Student',
            render: (row: any) => (
                <button type="button" className="flex flex-col text-left" onClick={() => onView(row.contact)}>
                    <span className="body-text font-semibold text-primary hover:text-green">{row.student_name || '—'}</span>
                    <span className="body-sub-text mt-0.5 text-secondary">{row.record_number || '—'}</span>
                </button>
            ),
        },
        {
            accessor: 'date_label',
            title: 'Date & Time',
            render: (row: any) => (
                <div className="flex flex-col">
                    <span className="body-text font-semibold text-primary">{formatDisplayDate(row.date_label) || '—'}</span>
                    <span className="body-sub-text mt-0.5 font-mono text-secondary">{row.time || '—'}</span>
                </div>
            ),
        },
        {
            accessor: 'course',
            title: 'Interested Course',
            render: (row: any) => (
                <div className="flex max-w-[220px] flex-col">
                    <span className="body-text truncate text-primary" title={row.course}>
                        {row.course || '—'}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'referred_by_staff_name',
            title: 'Referred From',
            render: (row: any) => <span className="body-text font-medium text-primary">{row.referred_by_staff_name || '—'}</span>,
        },
        {
            accessor: 'status',
            title: 'Appointment Status',
            render: (row: any) =>
                row.status ? (
                    <span className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(row.status)}`}>
                        {row.status}
                    </span>
                ) : (
                    <span className="body-sub-text text-secondary">—</span>
                ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center',
            render: (row: any) => (
                <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                    <button type="button" className="btn-sm-outline" onClick={() => onView(row.contact)}>
                        <span>Update & View</span>
                    </button>
                </div>
            ),
        },
    ];

    // Matches /contacts/assign_contact
    const assignmentColumns = (): DataTableColumn<any>[] => [
        {
            accessor: 'student_name',
            title: 'Student & Record No.',
            render: (row: any) => (
                <div className="flex flex-col text-left">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onView(row);
                        }}
                        className="body-text w-fit text-left font-semibold text-primary hover:text-green"
                    >
                        {row.student_name}
                    </button>
                    <span className="body-sub-text mt-0.5 font-normal text-secondary">{row.record_number}</span>
                </div>
            ),
        },
        {
            accessor: 'phone_number',
            title: 'Phone Number',
            render: (row: any) => <span className="body-text truncate font-semibold text-primary">{row.phone_number || '—'}</span>,
        },
        {
            accessor: 'city',
            title: 'City',
            render: (row: any) => (
                <div className="flex max-w-[220px] flex-col">
                    <span className="body-text truncate font-semibold text-primary">{cityOf(row)}</span>
                </div>
            ),
        },
        {
            accessor: 'course',
            title: 'Course',
            render: (row: any) => (
                <span className="body-text truncate font-semibold text-primary" title={row.target_course}>
                    {row.target_course || '—'}
                </span>
            ),
        },
        {
            accessor: 'assignment_status',
            title: 'Assignment Status',
            render: (row: any) => {
                const label = assignmentOf(row).assignment_status;
                return <FollowUpBadge status={label === 'Assigned' ? 'Completed' : 'Not scheduled'} label={label} />;
            },
        },
        {
            accessor: 'assigned_to',
            title: 'Assigned To',
            render: (row: any) => <AssignedToCell row={assignmentOf(row)} />,
        },
        {
            accessor: 'assigned_by',
            title: 'Assigned By',
            render: (row: any) => <AssignedByCell row={assignmentOf(row)} />,
        },
        {
            accessor: 'assignment_date',
            title: 'Assignment Date',
            render: (row: any) => <span className="body-text font-medium text-primary">{assignmentOf(row).assignment_date}</span>,
        },
        {
            accessor: 'stage',
            title: 'Stage',
            render: (row: any) => <StageBadge stage={assignmentOf(row).stage} />,
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center',
            render: (row: any) => {
                const a = assignmentOf(row);
                const isUnassigned = a.assignment_status === 'Unassigned' || !a.assigned_to || a.assigned_to === '—' || a.assigned_to === 'Unassigned';
                const options = [SELECT_USER_OPTION, ...staff.options];
                const value = isUnassigned
                    ? null
                    : options.find((o) => a.assigned_to_id != null && String(o.value) === String(a.assigned_to_id)) ||
                      options.find((o) => o.label === a.assigned_to) || { value: a.assigned_to_id ?? a.assigned_to, label: a.assigned_to };
                return (
                    <div className="relative flex items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <div className="w-[148px]">
                            <CustomSelect
                                options={options}
                                value={value}
                                onChange={(opt) => {
                                    if (opt?.value != null) requestReassign(row, a.assigned_to_id, { value: opt.value, label: String(opt.label || '') });
                                }}
                                placeholder={isUnassigned ? 'Assign' : 'Reassign'}
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#f7f9f7"
                                compact
                                loadMore={loadStaff}
                            />
                        </div>
                        {menuButton(row)}
                    </div>
                );
            },
        },
    ];

    const columns =
        layout === 'contacts'
            ? contactColumns()
            : layout === 'follow_ups'
              ? followUpColumns()
              : layout === 'counselling'
                ? counsellingColumns()
                : layout === 'appointments'
                  ? appointmentColumns()
                  : layout === 'assignment'
                    ? assignmentColumns()
                    : null;

    const menuRow = menu ? rows.find((r) => String(r.id || r.enquiry_id) === menu.id) : null;
    const runMenuAction = (action: (row: any) => void) => () => {
        closeMenu();
        if (menuRow) action(menuRow);
    };

    const rowActionsMenu = (
        <TableRowActionsMenu open={Boolean(menu && menuRow)} position={menu?.position ?? null} onClose={closeMenu} width={192}>
            {layout === 'assignment' && (
                <button type="button" className="btn-menu-item" onClick={runMenuAction(onView)}>
                    <Eye />
                    <span>Update & View</span>
                </button>
            )}
            <button
                type="button"
                className="btn-menu-item"
                onClick={runMenuAction((row) => navigateToContactChat(router, '/apps/chat', row, row.phone_number))}
            >
                <MessageCircle />
                <span>WhatsApp Chat</span>
            </button>
            <button type="button" className="btn-menu-item" onClick={runMenuAction(handleSendEmail)}>
                <Mail />
                <span>Send Email</span>
            </button>
            {layout === 'contacts' && (
                <button
                    type="button"
                    className="btn-menu-item !text-red-600 hover:!bg-red-50 hover:!text-red-700 [&>svg]:!text-red-600 hover:[&>svg]:!text-red-700"
                    onClick={runMenuAction(handleDelete)}
                >
                    <Trash2 />
                    <span>Delete</span>
                </button>
            )}
        </TableRowActionsMenu>
    );

    return { columns, rowActionsMenu };
};
