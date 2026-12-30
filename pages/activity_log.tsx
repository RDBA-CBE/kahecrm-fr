import React, { useCallback, useEffect, useMemo } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import Head from 'next/head';
import moment from 'moment';
import {
    Calendar,
    ClipboardList,
    Search,
    User,
    X,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import DatePicker from 'react-datepicker';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { Failure, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';
import Models from '@/imports/models.import';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';

interface AuditEntry {
    id: string;
    contactId?: number | null;
    date: string;
    time: string;
    displayTime: string;
    timestamp: string;
    staff_name: string;
    staff_role: string;
    module: string;
    action: string;
    student_name: string;
    record_number: string;
    details: string;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const capitalizeRole = (role?: string) => {
    if (!role) return '';
    return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
};

const mapApiActivityToEntry = (item: any): AuditEntry => {
    const timestamp = String(item?.timestamp || '');
    const displayTime = String(item?.displayTime || '');
    const parsed = timestamp
        ? moment(timestamp)
        : displayTime
            ? moment(displayTime, ['DD/MM/YYYY, hh:mm A', 'DD/MM/YYYY HH:mm', 'DD MMM YYYY, hh:mm A', 'YYYY-MM-DD HH:mm', 'YYYY-MM-DD'], true)
            : null;
    const date = parsed?.isValid() ? parsed.format('YYYY-MM-DD') : '';
    const time = parsed?.isValid() ? parsed.format('hh:mm A') : displayTime;

    return {
        id: String(item?.id ?? ''),
        contactId: item?.contactId ?? null,
        date,
        time,
        displayTime: parsed?.isValid() ? parsed.format('DD/MM/YYYY, hh:mm A') : displayTime || '—',
        timestamp,
        staff_name: item?.staffName || '—',
        staff_role: capitalizeRole(item?.staffRole),
        module: item?.module || '—',
        action: item?.action || '—',
        student_name: item?.studentName || '',
        record_number: item?.enquiryId || '',
        details: item?.details || '—',
    };
};

// =============================================================================
// PAGE COMPONENT
// =============================================================================

const ActivityLogPage = () => {
    const [state, setState] = useSetState({
        search: '',
        staffFilter: 'All Members',
        moduleFilter: 'All',
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        currentPage: 1,
        recordsPerPage: 10,
        entries: [] as AuditEntry[],
        totalEntries: 0,
        isLoading: false,
        selectedEntry: null as AuditEntry | null,
    });

    const debouncedSearch = useDebounce(state.search, 250);

    const loadActivityLog = useCallback(
        async (page = state.currentPage, pageSize = state.recordsPerPage, search = debouncedSearch) => {
            setState({ isLoading: true });
            try {
                const res: any = await Models.activity.activity_list(page, pageSize, search);
                const rawList = res?.data ?? [];
                const meta = res?.meta || {};
                setState({
                    entries: (Array.isArray(rawList) ? rawList : []).map(mapApiActivityToEntry),
                    totalEntries: Number(meta.total ?? (Array.isArray(rawList) ? rawList.length : 0)),
                    isLoading: false,
                });
            } catch (error) {
                console.log('activity_log error:', error);
                Failure(typeof error === 'string' ? error : 'Unable to load activity log.');
                setState({ entries: [], totalEntries: 0, isLoading: false });
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [state.currentPage, state.recordsPerPage, debouncedSearch]
    );

    useEffect(() => {
        loadActivityLog(state.currentPage, state.recordsPerPage, debouncedSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.currentPage, state.recordsPerPage, debouncedSearch]);

    const staffOptions = useMemo(() => {
        const entries = state.entries as AuditEntry[];
        const uniqueStaff = Array.from(new Set(entries.map((e) => e.staff_name).filter(Boolean)));
        return [
            { value: 'All Members', label: 'Staff: All Members' },
            ...uniqueStaff.map((name) => ({ value: name, label: `Staff: ${name}` })),
        ];
    }, [state.entries]);

    const moduleOptions = [
        { value: 'All', label: 'Module: All' },
        { value: 'Contacts', label: 'Module: Contacts' },
        { value: 'Import', label: 'Module: Import' },
        { value: 'Assignments', label: 'Module: Assignments' },
        { value: 'Pipeline', label: 'Module: Pipeline' },
        { value: 'Counselling', label: 'Module: Counselling' },
        { value: 'Admissions', label: 'Module: Admissions' },
        { value: 'Users', label: 'Module: Users' },
        { value: 'Masters', label: 'Module: Masters' },
        { value: 'Communication', label: 'Module: Communication' },
        { value: 'Follow-ups', label: 'Module: Follow-ups' },
    ];

    const handlePeriodChange = (period: PeriodOption) => {
        if (period === 'Custom') {
            setState({ datePeriod: period, currentPage: 1 });
            return;
        }
        setState({ datePeriod: period, from_date: null, to_date: null, currentPage: 1 });
    };

    const clearCustomDates = () => {
        setState({ datePeriod: 'All', from_date: null, to_date: null, currentPage: 1 });
    };

    const filteredRows = useMemo(() => {
        const now = moment();

        return state.entries.filter((row) => {
            if (state.staffFilter !== 'All Members' && row.staff_name !== state.staffFilter) return false;
            if (state.moduleFilter !== 'All' && row.module !== state.moduleFilter) return false;

            const rowMoment = row.timestamp
                ? moment(row.timestamp)
                : row.date
                    ? moment(row.date, 'YYYY-MM-DD')
                    : null;

            if (rowMoment?.isValid()) {
                if (state.datePeriod === 'Today' && !rowMoment.isSame(now, 'day')) return false;
                if (state.datePeriod === 'This Week' && !rowMoment.isSame(now, 'week')) return false;
                if (state.datePeriod === 'This Month' && !rowMoment.isSame(now, 'month')) return false;
                if (state.datePeriod === 'This Year' && !rowMoment.isSame(now, 'year')) return false;
                if (state.datePeriod === 'Custom') {
                    if (state.from_date && rowMoment.isBefore(moment(state.from_date), 'day')) return false;
                    if (state.to_date && rowMoment.isAfter(moment(state.to_date), 'day')) return false;
                }
            } else if (state.datePeriod !== 'All') {
                return false;
            }

            return true;
        });
    }, [
        state.entries,
        state.staffFilter,
        state.moduleFilter,
        state.datePeriod,
        state.from_date,
        state.to_date,
    ]);

    const mapToSidebar = (entry: AuditEntry | null): ContactDetailData | null => {
        if (!entry || !entry.student_name) return null;
        return {
            id: entry.contactId ? String(entry.contactId) : entry.id,
            studentName: entry.student_name,
            recordNumber: entry.record_number || '—',
            statusBadge: '',
            academicYear: '',
            leadSource: '',
            owner: entry.staff_name,
            assignedOwner: entry.staff_name,
            callsAttempted: 0,
            callsConnected: 0,
            lastOutcome: '',
            nextAction: entry.details,
            institution: '',
            course: '',
            city: '',
            mobile: '',
            email: '',
        };
    };

    const columns = [
        {
            accessor: 'displayTime',
            title: 'Date & Time',
            render: (row: AuditEntry) => (
                <span className="whitespace-nowrap font-mono text-[13.5px] text-secondary">
                    {row.displayTime}
                </span>
            ),
        },
        {
            accessor: 'staff_name',
            title: 'Staff & Role',
            render: (row: AuditEntry) => (
                <div className="flex flex-col">
                    <span className="text-[14px] font-semibold text-primary dark:text-white">
                        {row.staff_name}
                    </span>
                    <span className="mt-0.5 text-[13px] text-secondary">{row.staff_role}</span>
                </div>
            ),
        },
        {
            accessor: 'module',
            title: 'Module',
            render: (row: AuditEntry) => (
                <span className="inline-flex items-center rounded border border-gray-200 bg-[#f8faf9] px-2.5 py-0.5 text-[13px] font-medium text-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                    {row.module}
                </span>
            ),
        },
        {
            accessor: 'action',
            title: 'Action',
            render: (row: AuditEntry) => (
                <span className="whitespace-nowrap text-[14px] font-medium text-primary dark:text-white">
                    {row.action}
                </span>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student / Record No.',
            render: (row: AuditEntry) => {
                if (!row.student_name) {
                    return <span className="text-[13px] text-secondary">—</span>;
                }
                return (
                    <button
                        type="button"
                        className="flex cursor-pointer flex-col text-left"
                        onClick={(e) => {
                            e.stopPropagation();
                            setState({ selectedEntry: row });
                        }}
                    >
                        <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-dgreen hover:underline">
                            <User className="h-4 w-4 shrink-0" />
                            <span>{row.student_name}</span>
                        </span>
                        {row.record_number ? (
                            <span className="mt-0.5 font-mono text-[12.5px] text-secondary">
                                {row.record_number}
                            </span>
                        ) : null}
                    </button>
                );
            },
        },
        {
            accessor: 'details',
            title: 'Details',
            render: (row: AuditEntry) => (
                <span className="text-[14px] leading-relaxed text-primary dark:text-gray-200">
                    {row.details}
                </span>
            ),
        },
    ];

    const displayTotal =
        state.staffFilter !== 'All Members' ||
            state.moduleFilter !== 'All' ||
            state.datePeriod !== 'All'
            ? filteredRows.length
            : state.totalEntries;

    return (
        <div className="main-page">
            <Head>
                <title>Activity &amp; Audit Log - KAHE CRM</title>
            </Head>

            {/* Page Header */}
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="page-title">Activity &amp; Audit Log</h1>
                    <p className="page-subtitle">
                        Track contact creation, bulk imports, assignments, edits, stage updates, and admission approvals
                    </p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3.5 py-2 text-[13px] shadow-sm dark:border-gray-700 dark:bg-[#0e1726]">
                    <ClipboardList className="h-4 w-4 text-secondary" />
                    <span className="font-semibold text-primary dark:text-white">{displayTotal}</span>
                    <span className="text-secondary">audit entries</span>
                </div>
            </div>

            {/* Filter Card */}
            <div className="overview-panel !p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                    <div className="masters-filter-control flex-1">
                        <TextInput
                            value={state.search}
                            onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                            placeholder="Search student, Record Number, staff, action or details..."
                            bgColor="#f7f9f7"
                            icon={<Search />}
                        />
                    </div>
                    <div className="masters-filter-control w-full lg:w-56">
                        <CustomSelect
                            options={staffOptions}
                            value={
                                staffOptions.find((o) => o.value === state.staffFilter) || staffOptions[0]
                            }
                            onChange={(opt) =>
                                setState({
                                    staffFilter: opt ? String(opt.value) : 'All Members',
                                    currentPage: 1,
                                })
                            }
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                        />
                    </div>
                    <div className="masters-filter-control w-full lg:w-48">
                        <CustomSelect
                            options={moduleOptions}
                            value={
                                moduleOptions.find((o) => o.value === state.moduleFilter) ||
                                moduleOptions[0]
                            }
                            onChange={(opt) =>
                                setState({
                                    moduleFilter: opt ? String(opt.value) : 'All',
                                    currentPage: 1,
                                })
                            }
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                        />
                    </div>
                </div>

                {/* Period Pills + Custom Date Range */}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <div className="contacts-period">
                        {PERIOD_OPTIONS.map((period) => (
                            <button
                                key={period}
                                type="button"
                                onClick={() => handlePeriodChange(period)}
                                className={`contacts-period__btn whitespace-nowrap ${state.datePeriod === period ? 'is-active' : ''
                                    }`}
                            >
                                {period === 'Custom' && <Calendar />}
                                <span>{period}</span>
                            </button>
                        ))}
                    </div>

                    {state.datePeriod === 'Custom' && (
                        <div className="contacts-custom-range">
                            <DatePicker
                                selected={state.from_date}
                                onChange={(date: Date | null) =>
                                    setState({ from_date: date, currentPage: 1 })
                                }
                                placeholderText="From date"
                                dateFormat="dd/MM/yyyy"
                                selectsStart
                                startDate={state.from_date}
                                endDate={state.to_date}
                                maxDate={state.to_date || undefined}
                                className="contacts-custom-range__input"
                                wrapperClassName="!w-auto"
                                shouldCloseOnSelect
                                portalId="root-portal"
                                popperClassName="z-[9999]"
                            />
                            <span className="text-muted">to</span>
                            <DatePicker
                                selected={state.to_date}
                                onChange={(date: Date | null) =>
                                    setState({ to_date: date, currentPage: 1 })
                                }
                                placeholderText="To date"
                                dateFormat="dd/MM/yyyy"
                                selectsEnd
                                startDate={state.from_date}
                                endDate={state.to_date}
                                minDate={state.from_date || undefined}
                                className="contacts-custom-range__input"
                                wrapperClassName="!w-auto"
                                shouldCloseOnSelect
                                portalId="root-portal"
                                popperClassName="z-[9999]"
                            />
                            <button
                                type="button"
                                onClick={clearCustomDates}
                                className="btn-icon-ghost"
                                aria-label="Clear custom dates"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Audit Log Table */}
            <div className="overview-panel contacts-data-table-wrap !p-0">
                <DataTable
                    className="contacts-data-table table-responsive"
                    minHeight={240}
                    records={filteredRows}
                    columns={columns as any}
                    withBorder={false}
                    highlightOnHover
                    fetching={state.isLoading}
                    noRecordsText="No data found"
                    onRowClick={(row: any) => {
                        const entry = (row?.record || row) as AuditEntry;
                        if (entry?.student_name) setState({ selectedEntry: entry });
                    }}
                />

                {state.totalEntries > 0 && (
                    <div className="contacts-data-table-footer">
                        <Pagination
                            totalPage={state.totalEntries}
                            pageSize={state.recordsPerPage}
                            currentPages={state.currentPage}
                            activeNumber={(page: number) => setState({ currentPage: page })}
                            infoLabel="audit entries"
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

            {/* Student Profile Sidebar */}
            <ContactDetailSidebar
                open={Boolean(state.selectedEntry && state.selectedEntry.student_name)}
                onClose={() => setState({ selectedEntry: null })}
                contact={mapToSidebar(state.selectedEntry)}
                initialTab="overview"
            />
        </div>
    );
};

export default PrivateRouter(ActivityLogPage);
