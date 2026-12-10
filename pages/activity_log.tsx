import React, { useMemo } from 'react';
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
import { useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';

interface AuditEntry {
    id: string;
    date: string;
    time: string;
    staff_name: string;
    staff_role: 'Admin' | 'Counsellor' | 'Telecaller';
    module: string;
    action: string;
    student_name: string;
    record_number: string;
    details: string;
    stage_badge: string;
    lead_source: string;
    institution: string;
    course: string;
    city: string;
    mobile: string;
    email: string;
    calls_attempted: number;
    calls_connected: number;
    last_outcome: string;
    next_action: string;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const TODAY_STR = moment().format('YYYY-MM-DD');

const SAMPLE_AUDIT_ENTRIES: AuditEntry[] = [
    {
        id: 'aud-1',
        date: TODAY_STR,
        time: '09:50 AM',
        staff_name: 'Prof. Rajesh Kumar',
        staff_role: 'Counsellor',
        module: 'Communication',
        action: 'Email Sent',
        student_name: 'Sneha Parameswaran',
        record_number: 'REC-2026-00106',
        details: 'Sent follow-up email regarding B.Arch application APP-2026-441 verification.',
        stage_badge: 'Applied',
        lead_source: 'Website',
        institution: 'KSA — Karpagam School of Architecture',
        course: 'B.Arch. Bachelor of Architecture',
        city: 'Palakkad',
        mobile: '98940 71235',
        email: 'sneha.p@gmail.com',
        calls_attempted: 3,
        calls_connected: 3,
        last_outcome: 'Counselling Needed',
        next_action: 'Verify NATA scorecard & issue application link',
    },
    {
        id: 'aud-2',
        date: TODAY_STR,
        time: '09:20 AM',
        staff_name: 'Dr. Kavitha Rajan',
        staff_role: 'Admin',
        module: 'Assignments',
        action: 'Contact Assigned',
        student_name: 'Sabarish Narasimhan',
        record_number: 'REC-2026-00122',
        details: 'Assigned Sabarish Narasimhan from Tiruppur morning batch to Priya Nair.',
        stage_badge: 'Counselling',
        lead_source: 'School Outreach',
        institution: 'KCE — Karpagam College of Engineering',
        course: 'B.E. Computer Science & Engineering',
        city: 'Tiruppur',
        mobile: '94432 88519',
        email: 'sabarish.n2026@gmail.com',
        calls_attempted: 1,
        calls_connected: 1,
        last_outcome: 'Interested',
        next_action: 'New bulk import contact allocated to Regional Outreach Desk.',
    },
    {
        id: 'aud-3',
        date: TODAY_STR,
        time: '08:45 AM',
        staff_name: 'Priya Nair',
        staff_role: 'Telecaller',
        module: 'Contacts',
        action: 'Bulk Import',
        student_name: 'Kaviyasri M.',
        record_number: 'REC-2026-00118',
        details: 'Imported Kaviyasri M. and 14 Tiruppur HSC contacts via Tiruppur_School_Expo.xlsx.',
        stage_badge: 'New',
        lead_source: 'Education Expo / Fair',
        institution: 'KAHE — Karpagam Academy of Higher Education',
        course: 'B.Tech. Artificial Intelligence & Data Science',
        city: 'Tiruppur',
        mobile: '98421 55410',
        email: 'kaviyasri.m@gmail.com',
        calls_attempted: 1,
        calls_connected: 0,
        last_outcome: 'Callback',
        next_action: 'Initial introductory call scheduled for afternoon.',
    },
    {
        id: 'aud-4',
        date: moment().subtract(1, 'day').format('YYYY-MM-DD'),
        time: '05:15 PM',
        staff_name: 'Dr. Meenakshi V.',
        staff_role: 'Counsellor',
        module: 'Counselling',
        action: 'Stage Updated',
        student_name: 'Praveen Kumar Venkatesh',
        record_number: 'REC-2026-00103',
        details: 'Moved pipeline stage from Counselling to Applied after TANCET score review.',
        stage_badge: 'Applied',
        lead_source: 'Digital Marketing',
        institution: 'KAHE — Karpagam Academy of Higher Education',
        course: 'MBA Finance & Analytics',
        city: 'Erode',
        mobile: '90037 64812',
        email: 'praveen.kv@yahoo.com',
        calls_attempted: 4,
        calls_connected: 3,
        last_outcome: 'Interested',
        next_action: 'Verify MBA application fee receipt',
    },
    {
        id: 'aud-5',
        date: moment().subtract(1, 'day').format('YYYY-MM-DD'),
        time: '03:40 PM',
        staff_name: 'Dr. Kavitha Rajan',
        staff_role: 'Admin',
        module: 'Admissions',
        action: 'Admission Verified',
        student_name: 'Nandhini Selvaraj',
        record_number: 'REC-2026-00102',
        details: 'Verified fee receipt #KAHE-2026-8841 and approved Admitted stage.',
        stage_badge: 'Admitted',
        lead_source: 'Campus Walk-in',
        institution: 'KCP — Karpagam College of Pharmacy',
        course: 'Pharm.D Doctor of Pharmacy',
        city: 'Coimbatore',
        mobile: '98942 11902',
        email: 'nandhini.s08@gmail.com',
        calls_attempted: 3,
        calls_connected: 3,
        last_outcome: 'Interested',
        next_action: 'Completed — Orientation pass issued',
    },
    {
        id: 'aud-6',
        date: moment().subtract(2, 'days').format('YYYY-MM-DD'),
        time: '12:32 PM',
        staff_name: 'Priya Nair',
        staff_role: 'Telecaller',
        module: 'Follow-ups',
        action: 'Call Logged',
        student_name: 'Harishankar Balasubramanian',
        record_number: 'REC-2026-00101',
        details: 'Logged connected call (Interested) and scheduled scholarship counselling slot.',
        stage_badge: 'Counselling',
        lead_source: 'Website',
        institution: 'KCE — Karpagam College of Engineering',
        course: 'B.E. Computer Science & Engineering',
        city: 'Coimbatore',
        mobile: '98431 55210',
        email: 'harishankar.b@gmail.com',
        calls_attempted: 4,
        calls_connected: 3,
        last_outcome: 'Interested',
        next_action: 'Confirm on-campus counselling visit with parent',
    },
    {
        id: 'aud-7',
        date: moment().subtract(3, 'days').format('YYYY-MM-DD'),
        time: '11:05 AM',
        staff_name: 'Arunachalam S.',
        staff_role: 'Telecaller',
        module: 'Communication',
        action: 'WhatsApp Sent',
        student_name: 'Aishwarya Lakshmi R.',
        record_number: 'REC-2026-00104',
        details: 'Sent Campus Visit Invitation template with Eachanari campus route details.',
        stage_badge: 'Interested',
        lead_source: 'Sibling Referral',
        institution: 'KAHE — Karpagam Academy of Higher Education',
        course: 'B.Tech. Artificial Intelligence & Data Science',
        city: 'Tiruppur',
        mobile: '97882 44109',
        email: 'aishwarya.r@gmail.com',
        calls_attempted: 2,
        calls_connected: 2,
        last_outcome: 'Interested',
        next_action: 'Follow up on sibling concession form',
    },
];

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
        entries: SAMPLE_AUDIT_ENTRIES as AuditEntry[],
        selectedEntry: null as AuditEntry | null,
    });

    const debouncedSearch = useDebounce(state.search, 250);

    const staffOptions = useMemo(() => {
        const entries = state.entries as AuditEntry[];
        const uniqueStaff = Array.from(new Set(entries.map((e) => e.staff_name)));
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
        const q = debouncedSearch.trim().toLowerCase();
        const now = moment();

        return state.entries.filter((row) => {
            if (state.staffFilter !== 'All Members' && row.staff_name !== state.staffFilter) return false;
            if (state.moduleFilter !== 'All' && row.module !== state.moduleFilter) return false;

            const rowMoment = moment(row.date, 'YYYY-MM-DD');
            if (state.datePeriod === 'Today' && !rowMoment.isSame(now, 'day')) return false;
            if (state.datePeriod === 'This Week' && !rowMoment.isSame(now, 'week')) return false;
            if (state.datePeriod === 'This Month' && !rowMoment.isSame(now, 'month')) return false;
            if (state.datePeriod === 'This Year' && !rowMoment.isSame(now, 'year')) return false;
            if (state.datePeriod === 'Custom') {
                if (state.from_date && rowMoment.isBefore(moment(state.from_date), 'day')) return false;
                if (state.to_date && rowMoment.isAfter(moment(state.to_date), 'day')) return false;
            }

            if (!q) return true;
            return (
                row.student_name.toLowerCase().includes(q) ||
                row.record_number.toLowerCase().includes(q) ||
                row.staff_name.toLowerCase().includes(q) ||
                row.staff_role.toLowerCase().includes(q) ||
                row.module.toLowerCase().includes(q) ||
                row.action.toLowerCase().includes(q) ||
                row.details.toLowerCase().includes(q)
            );
        });
    }, [
        state.entries,
        state.staffFilter,
        state.moduleFilter,
        state.datePeriod,
        state.from_date,
        state.to_date,
        debouncedSearch,
    ]);

    const paginatedRows = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filteredRows.slice(start, start + state.recordsPerPage);
    }, [filteredRows, state.currentPage, state.recordsPerPage]);

    const mapToSidebar = (entry: AuditEntry | null): ContactDetailData | null => {
        if (!entry) return null;
        return {
            id: entry.id,
            studentName: entry.student_name,
            recordNumber: entry.record_number,
            statusBadge: entry.stage_badge,
            academicYear: 'AY 2026–27',
            leadSource: entry.lead_source,
            owner: entry.staff_name,
            assignedOwner: entry.staff_name,
            callsAttempted: entry.calls_attempted,
            callsConnected: entry.calls_connected,
            lastOutcome: entry.last_outcome,
            nextAction: entry.next_action,
            institution: entry.institution,
            course: entry.course,
            city: entry.city,
            mobile: entry.mobile,
            email: entry.email,
        };
    };

    const columns = [
        {
            accessor: 'date',
            title: 'Date & Time',
            width: 190,
            render: (row: AuditEntry) => (
                <span className="whitespace-nowrap font-mono text-[13.5px] text-secondary">
                    {row.date} · {row.time}
                </span>
            ),
        },
        {
            accessor: 'staff_name',
            title: 'Staff & Role',
            width: 185,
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
            width: 150,
            render: (row: AuditEntry) => (
                <span className="inline-flex items-center rounded border border-gray-200 bg-[#f8faf9] px-2.5 py-0.5 text-[13px] font-medium text-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                    {row.module}
                </span>
            ),
        },
        {
            accessor: 'action',
            title: 'Action',
            width: 165,
            render: (row: AuditEntry) => (
                <span className="whitespace-nowrap text-[14px] font-medium text-primary dark:text-white">
                    {row.action}
                </span>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student / Record No.',
            width: 245,
            render: (row: AuditEntry) => (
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
                    <span className="mt-0.5 font-mono text-[12.5px] text-secondary">
                        Record No. {row.record_number}
                    </span>
                </button>
            ),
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
                    <span className="font-semibold text-primary dark:text-white">{filteredRows.length}</span>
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
                                className={`contacts-period__btn whitespace-nowrap ${
                                    state.datePeriod === period ? 'is-active' : ''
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
                                dateFormat="dd MMM yyyy"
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
                                dateFormat="dd MMM yyyy"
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
                    records={paginatedRows}
                    columns={columns as any}
                    minHeight={220}
                    withBorder={false}
                    highlightOnHover
                    noRecordsText="No audit log entries match your filters."
                    onRowClick={(row: any) =>
                        setState({ selectedEntry: (row?.record || row) as AuditEntry })
                    }
                />

                {filteredRows.length > 0 && (
                    <div className="contacts-data-table-footer">
                        <Pagination
                            totalPage={filteredRows.length}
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
                open={Boolean(state.selectedEntry)}
                onClose={() => setState({ selectedEntry: null })}
                contact={mapToSidebar(state.selectedEntry)}
                initialTab="overview"
            />
        </div>
    );
};

export default ActivityLogPage;
