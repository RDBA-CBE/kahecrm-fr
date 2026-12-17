import React, { useMemo, useEffect } from 'react';
import Head from 'next/head';
import { Calendar, Download, Info, X } from 'lucide-react';
import { DataTable, type DataTableColumn } from 'mantine-datatable';
import CustomeDatePicker from '@/common_component/datePicker';
import Pagination from '@/common_component/pagination';
import CustomSelect from '@/components/Select';
import {
    ReportAreaTrendChart,
    ReportDonutChart,
    ReportGroupedBarChart,
    ReportHorizontalBars,
} from '@/components/KAHE/ReportCharts';
import {
    ASSIGNMENT_CHART_GROUPS,
    COUNSELLOR_BREAKDOWN_ROWS,
    COUNSELLOR_CALL_GROUPS,
    COUNSELLOR_CALL_LOG_ROWS,
    COUNSELLOR_OUTCOME_ITEMS,
    DATE_WISE_ASSIGNMENT_ROWS,
    ENQUIRY_SOURCES_SLICES,
    FOLLOWUP_STATUS_SLICES,
    FOLLOWUP_TREND_POINTS,
    INSTITUTION_BAR_GROUPS,
    INSTITUTION_SUMMARY_ROWS,
    PIPELINE_FUNNEL_ITEMS,
    PIPELINE_SNAPSHOT_ROWS,
    REPORT_ACADEMIC_YEARS,
    REPORT_CITIES,
    REPORT_INSTITUTIONS,
    REPORT_STAFF,
    REPORT_TABS,
    ReportPeriodKey,
    ReportTabId,
    STAFF_ASSIGNMENT_COVERAGE_ROWS,
    STAFF_COMPLIANCE_ROWS,
    TELECALLER_BREAKDOWN_ROWS,
    TELECALLER_CALL_GROUPS,
    TELECALLER_OUTCOME_ITEMS,
    TOP_COURSE_ITEMS,
    WHATSAPP_CAMPAIGN_BAR_GROUPS,
    WHATSAPP_MIX_SLICES,
    WHATSAPP_REPORT_ROWS,
} from '@/components/KAHE/ReportsAnalyticsData';
import { Success, useSetState } from '@/utils/functions.utils';
import Models from '@/imports/models.import';

const PERIOD_META: Record<ReportPeriodKey, { label: string; range: string; multiplier: number }> = {
    today: { label: 'Today (07/12/2026)', range: '07/12/2026 – 07/12/2026', multiplier: 0.25 },
    week: { label: 'This Week', range: '01/12/2026 – 07/12/2026', multiplier: 0.55 },
    month: { label: 'This Month (Dec 2026)', range: '01/12/2026 – 31/12/2026', multiplier: 0.8 },
    year: { label: 'This Year (2026)', range: '01/01/2026 – 31/12/2026', multiplier: 1 },
    custom: { label: 'Custom Range', range: 'Custom selection', multiplier: 1 },
};

const stagePillClass = (stage: string) => {
    const normalized = stage.toLowerCase();
    if (normalized === 'admitted') return 'btn-sm-solid !py-0.5 !px-2.5 !text-[12px] cursor-default';
    if (normalized === 'interested' || normalized === 'applied') return 'badge-soft-green';
    if (normalized === 'counselling') return 'badge-stage-warning badge-stage-warning--compact';
    return 'lead-source-badge';
};

const outcomeBadgeClass = (outcome: string) => {
    const lower = outcome.toLowerCase();
    if (lower === 'interested') return 'badge-soft-green';
    if (lower === 'callback') return 'badge-stage-warning badge-stage-warning--compact';
    return 'lead-source-badge';
};

const waStatusBadgeClass = (status: string) => {
    if (status.startsWith('Sent')) return 'badge-soft-green';
    if (status.startsWith('Scheduled')) return 'badge-stage-warning badge-stage-warning--compact';
    return 'lead-source-badge';
};

const formatDateShort = (date: Date | null, fallback: string) => {
    if (!date) return fallback;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}/${date.getFullYear()}`;
};

const ReportsPage = () => {
    const [state, setState] = useSetState({
        activeTab: 'pipeline' as ReportTabId,
        period: 'year' as ReportPeriodKey,
        customFrom: new Date(2026, 0, 1) as Date | null,
        customTo: new Date(2026, 11, 31) as Date | null,
        academicYear: REPORT_ACADEMIC_YEARS[0],
        institution: REPORT_INSTITUTIONS[0],
        city: REPORT_CITIES[0],
        staff: REPORT_STAFF[0],

        assignmentDatePage: 1,
        counsellorLogPage: 1,
        waPage: 1,
    });

    useEffect(() => {
        reports()
    }, [])

    const reports = async () => {
        try {
            const res = await Models.report.reports({})
            console.log("res", res)

        } catch (error) {
            console.log("error", error)

        }
    }

    const periodInfo = PERIOD_META[state.period as ReportPeriodKey] || PERIOD_META.year;
    const rangeLabel =
        state.period === 'custom'
            ? `${formatDateShort(state.customFrom, '01/01/2026')} – ${formatDateShort(
                state.customTo,
                '31/12/2026'
            )}`
            : periodInfo.range;

    const scaleValue = (base: number) =>
        periodInfo.multiplier === 1 ? base : Math.max(1, Math.round(base * periodInfo.multiplier));

    // Filtered & Paginated Data Slices
    const filteredAssignmentStaff = useMemo(() => {
        if (!state.staff?.value || state.staff.value === 'All Staff') return STAFF_ASSIGNMENT_COVERAGE_ROWS;
        return STAFF_ASSIGNMENT_COVERAGE_ROWS.filter((r) => r.telecaller === state.staff.value);
    }, [state.staff]);

    const filteredTelecallers = useMemo(() => {
        if (!state.staff?.value || state.staff.value === 'All Staff') return TELECALLER_BREAKDOWN_ROWS;
        return TELECALLER_BREAKDOWN_ROWS.filter((r) => r.telecaller === state.staff.value);
    }, [state.staff]);

    const filteredCounsellors = useMemo(() => {
        if (!state.staff?.value || state.staff.value === 'All Staff') return COUNSELLOR_BREAKDOWN_ROWS;
        return COUNSELLOR_BREAKDOWN_ROWS.filter((r) => r.counsellor === state.staff.value);
    }, [state.staff]);

    const filteredCounsellorLogs = useMemo(() => {
        if (!state.staff?.value || state.staff.value === 'All Staff') return COUNSELLOR_CALL_LOG_ROWS;
        return COUNSELLOR_CALL_LOG_ROWS.filter((r) => r.counsellor === state.staff.value);
    }, [state.staff]);

    const filteredCompliance = useMemo(() => {
        if (!state.staff?.value || state.staff.value === 'All Staff') return STAFF_COMPLIANCE_ROWS;
        return STAFF_COMPLIANCE_ROWS.filter((r) => r.staff === state.staff.value);
    }, [state.staff]);

    const filteredInstitutions = useMemo(() => {
        if (!state.institution?.value || state.institution.value === 'All Institutions') {
            return INSTITUTION_SUMMARY_ROWS;
        }
        return INSTITUTION_SUMMARY_ROWS.filter((r) => r.code === state.institution.value);
    }, [state.institution]);

    const filteredWhatsAppRows = useMemo(() => {
        if (!state.city?.value || state.city.value === 'All Cities / Districts') return WHATSAPP_REPORT_ROWS;
        return WHATSAPP_REPORT_ROWS.filter((r) => r.location === state.city.value || r.location === 'All');
    }, [state.city]);

    const assignmentDatePageSize = 5;
    const paginatedDateRows = useMemo(() => {
        const start = (state.assignmentDatePage - 1) * assignmentDatePageSize;
        return DATE_WISE_ASSIGNMENT_ROWS.slice(start, start + assignmentDatePageSize);
    }, [state.assignmentDatePage]);

    const handleExportSummary = () => {
        const activeMeta = REPORT_TABS.find((t) => t.id === state.activeTab);
        const csvLines = [
            `Report,${activeMeta?.label || 'Admission Pipeline'}`,
            `Academic Year,${state.academicYear?.value || 'AY 2026-27'}`,
            `Reporting Period,${periodInfo.label} (${rangeLabel})`,
            `Scope,${state.institution?.value || 'All Institutions'}`,
            `City Filter,${state.city?.value || 'All Cities / Districts'}`,
            `Staff Filter,${state.staff?.value || 'All Staff'}`,
        ].join('\n');

        if (typeof window !== 'undefined') {
            const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `kahe-${state.activeTab}-report.csv`;
            a.click();
            URL.revokeObjectURL(url);
        }
        Success(`Exported "${activeMeta?.label || 'Report'}" summary CSV.`);
    };

    // Table Columns
    const snapshotColumns: DataTableColumn<(typeof PIPELINE_SNAPSHOT_ROWS)[number]>[] = [
        {
            accessor: 'stage',
            title: 'Admission Stage',
            width: 240,
            render: (row) => <span className={stagePillClass(row.stage)}>{row.stage}</span>,
        },
        {
            accessor: 'students',
            title: 'Students',
            textAlignment: 'right',
            width: 140,
            render: (row) => (
                <span className="body-text font-bold text-primary">{scaleValue(row.students)}</span>
            ),
        },
        {
            accessor: 'share',
            title: 'Share',
            textAlignment: 'right',
            width: 120,
            render: (row) => <span className="body-sub-text text-secondary">{row.share}</span>,
        },
        {
            accessor: 'topCity',
            title: 'Top City / District',
            render: (row) => <span className="body-text text-primary">{row.topCity}</span>,
        },
    ];

    const dateAssignmentColumns: DataTableColumn<(typeof DATE_WISE_ASSIGNMENT_ROWS)[number]>[] = [
        {
            accessor: 'date',
            title: 'Assignment Date',
            render: (row) => <span className="body-text text-primary">{row.date}</span>,
        },
        {
            accessor: 'total',
            title: 'Total Assigned',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-green">{row.total}</span>,
        },
        {
            accessor: 'initial',
            title: 'Initial',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.initial}</span>,
        },
        {
            accessor: 'reassigned',
            title: 'Reassigned',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-secondary">{row.reassigned}</span>,
        },
    ];

    const staffCoverageColumns: DataTableColumn<(typeof STAFF_ASSIGNMENT_COVERAGE_ROWS)[number]>[] = [
        {
            accessor: 'telecaller',
            title: 'Telecaller',
            render: (row) => <span className="body-text font-semibold text-primary">{row.telecaller}</span>,
        },
        {
            accessor: 'assignedPeriod',
            title: 'Assigned in Period',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.assignedPeriod}</span>,
        },
        {
            accessor: 'totalWorkload',
            title: 'Total Workload',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.totalWorkload}</span>,
        },
        {
            accessor: 'notYetContacted',
            title: 'Not Yet Contacted',
            textAlignment: 'right',
            render: (row) => (
                <span className="body-text font-semibold text-[#b45309]">{row.notYetContacted}</span>
            ),
        },
        {
            accessor: 'contacted',
            title: 'Contacted',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-green">{row.contacted}</span>,
        },
        {
            accessor: 'coverage',
            title: 'Contact Coverage',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-semibold text-primary">{row.coverage}</span>,
        },
    ];

    const telecallerBreakdownColumns: DataTableColumn<(typeof TELECALLER_BREAKDOWN_ROWS)[number]>[] = [
        {
            accessor: 'telecaller',
            title: 'Telecaller',
            render: (row) => <span className="body-text font-semibold text-primary">{row.telecaller}</span>,
        },
        {
            accessor: 'assignedEnquiries',
            title: 'Assigned Enquiries',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.assignedEnquiries}</span>,
        },
        {
            accessor: 'callAttempts',
            title: 'Call Attempts',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.callAttempts}</span>,
        },
        {
            accessor: 'successfulContacts',
            title: 'Successful Contacts',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-green">{row.successfulContacts}</span>,
        },
        {
            accessor: 'uniqueStudents',
            title: 'Unique Students',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.uniqueStudents}</span>,
        },
        {
            accessor: 'connectRate',
            title: 'Connect Rate',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-semibold text-primary">{row.connectRate}</span>,
        },
        {
            accessor: 'counsellingReferrals',
            title: 'Counselling Referrals',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.counsellingReferrals}</span>,
        },
    ];

    const counsellorBreakdownColumns: DataTableColumn<(typeof COUNSELLOR_BREAKDOWN_ROWS)[number]>[] = [
        {
            accessor: 'counsellor',
            title: 'Counsellor Name',
            render: (row) => <span className="body-text font-semibold text-primary">{row.counsellor}</span>,
        },
        {
            accessor: 'callsMade',
            title: 'Calls Made',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.callsMade}</span>,
        },
        {
            accessor: 'studentsContacted',
            title: 'Students Contacted',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-green">{row.studentsContacted}</span>,
        },
        {
            accessor: 'connectRate',
            title: 'Connect Rate',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.connectRate}</span>,
        },
        {
            accessor: 'pendingFollowups',
            title: 'Pending Follow-ups',
            textAlignment: 'right',
            render: (row) => (
                <span className="body-text font-semibold text-[#b45309]">{row.pendingFollowups}</span>
            ),
        },
        {
            accessor: 'counsellingCompleted',
            title: 'Counselling Completed',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-primary">{row.counsellingCompleted}</span>,
        },
    ];

    const counsellorLogColumns: DataTableColumn<(typeof COUNSELLOR_CALL_LOG_ROWS)[number]>[] = [
        {
            accessor: 'recordNumber',
            title: 'Record Number',
            width: 140,
            render: (row) => <span className="record-number">{row.recordNumber}</span>,
        },
        {
            accessor: 'student',
            title: 'Student',
            width: 195,
            render: (row) => <span className="body-text font-semibold text-primary">{row.student}</span>,
        },
        {
            accessor: 'counsellor',
            title: 'Counsellor',
            width: 165,
            render: (row) => <span className="body-sub-text text-primary">{row.counsellor}</span>,
        },
        {
            accessor: 'dateTime',
            title: 'Date & Time',
            width: 160,
            render: (row) => <span className="body-sub-text text-secondary">{row.dateTime}</span>,
        },
        {
            accessor: 'outcome',
            title: 'Outcome',
            width: 115,
            render: (row) => <span className={outcomeBadgeClass(row.outcome)}>{row.outcome}</span>,
        },
        {
            accessor: 'remarks',
            title: 'Remarks',
            render: (row) => <span className="body-sub-text text-secondary">{row.remarks}</span>,
        },
    ];

    const staffComplianceColumns: DataTableColumn<(typeof STAFF_COMPLIANCE_ROWS)[number]>[] = [
        {
            accessor: 'staff',
            title: 'Staff Member',
            render: (row) => (
                <span className="body-text font-semibold text-primary">
                    {row.staff}{' '}
                    <span className="font-normal body-sub-text text-secondary">({row.roleTag})</span>
                </span>
            ),
        },
        {
            accessor: 'totalTasks',
            title: 'Total Tasks',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.totalTasks}</span>,
        },
        {
            accessor: 'completed',
            title: 'Completed',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-green">{row.completed}</span>,
        },
        {
            accessor: 'dueScheduled',
            title: 'Due / Scheduled',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.dueScheduled}</span>,
        },
        {
            accessor: 'overdue',
            title: 'Overdue',
            textAlignment: 'right',
            render: (row) => (
                <span className="body-text font-bold text-[#dc2626]">{row.overdue}</span>
            ),
        },
    ];

    const institutionSummaryColumns: DataTableColumn<(typeof INSTITUTION_SUMMARY_ROWS)[number]>[] = [
        {
            accessor: 'institution',
            title: 'Institution',
            render: (row) => <span className="body-text font-semibold text-primary">{row.institution}</span>,
        },
        {
            accessor: 'enquiries',
            title: 'Enquiries',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.enquiries}</span>,
        },
        {
            accessor: 'counselling',
            title: 'Counselling',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.counselling}</span>,
        },
        {
            accessor: 'applied',
            title: 'Applied',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.applied}</span>,
        },
        {
            accessor: 'admitted',
            title: 'Verified Admitted',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-green">{row.admitted}</span>,
        },
        {
            accessor: 'conversion',
            title: 'Conversion %',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-semibold text-primary">{row.conversion}</span>,
        },
    ];

    const whatsappColumns: DataTableColumn<(typeof WHATSAPP_REPORT_ROWS)[number]>[] = [
        {
            accessor: 'campaignName',
            title: 'Campaign Name',
            width: 260,
            render: (row) => (
                <div>
                    <div className="body-text font-bold text-primary">{row.campaignName}</div>
                    <div className="body-sub-text text-secondary mt-0.5">{row.subtitle}</div>
                </div>
            ),
        },
        {
            accessor: 'location',
            title: 'Location',
            width: 110,
            render: (row) => <span className="body-sub-text text-primary">{row.location}</span>,
        },
        {
            accessor: 'template',
            title: 'Template',
            width: 210,
            render: (row) => <span className="body-sub-text text-primary">{row.template}</span>,
        },
        {
            accessor: 'status',
            title: 'Status',
            width: 135,
            render: (row) => <span className={waStatusBadgeClass(row.status)}>{row.status}</span>,
        },
        {
            accessor: 'recipients',
            title: 'Recipients',
            textAlignment: 'right',
            width: 100,
            render: (row) => <span className="body-text font-bold text-primary">{row.recipients}</span>,
        },
        {
            accessor: 'sentSim',
            title: 'Sent (Sim.)',
            textAlignment: 'right',
            width: 100,
            render: (row) => <span className="body-sub-text text-primary">{row.sentSim}</span>,
        },
        {
            accessor: 'deliveredSim',
            title: 'Delivered (Sim.)',
            textAlignment: 'right',
            width: 120,
            render: (row) => <span className="body-sub-text text-primary">{row.deliveredSim}</span>,
        },
        {
            accessor: 'responsesSim',
            title: 'Responses (Sim.)',
            textAlignment: 'right',
            width: 125,
            render: (row) => <span className="body-sub-text font-semibold text-primary">{row.responsesSim}</span>,
        },
    ];

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>Reports &amp; Analytics - KAHE Admissions CRM</title>
            </Head>

            {/* ── Page Header ───────────────────────────────────────────────── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0">Reports &amp; Analytics</h1>
                    <p className="page-subtitle m-0">Academic Year {state.academicYear?.label}</p>
                </div>

                <button type="button" onClick={handleExportSummary} className="btn-modal-outline">
                    <Download />
                    <span>Export Report Summary</span>
                </button>
            </div>

            {/* ── Selected Reporting Period Summary Strip ───────────────────── */}
            <div className="report-period-bar">
                <div className="flex flex-wrap items-center gap-2 body-sub-text text-secondary">
                    <Calendar className="w-4 h-4 text-green shrink-0" />
                    <span>Selected Reporting Period:</span>
                    <span className="font-bold text-primary">{periodInfo.label}</span>
                    <span>({rangeLabel})</span>
                    <span>· {state.academicYear?.label}</span>
                </div>

                <span className="body-sub-text text-secondary whitespace-nowrap">
                    Scope: {state.institution?.value || 'All Institutions'}
                </span>
            </div>

            {/* ── Filters Toolbar (Reusing contacts-filters + contacts-period) ─ */}
            <div className="contacts-filters">
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-period">
                        {(
                            [
                                { id: 'today', label: 'Today' },
                                { id: 'week', label: 'This Week' },
                                { id: 'month', label: 'This Month' },
                                { id: 'year', label: 'This Year' },
                            ] as const
                        ).map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setState({ period: item.id })}
                                className={`contacts-period__btn ${state.period === item.id ? 'is-active' : ''
                                    }`}
                            >
                                {item.label}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => setState({ period: 'custom' })}
                            className={`contacts-period__btn ${state.period === 'custom' ? 'is-active' : ''}`}
                        >
                            <Calendar />
                            <span>Custom</span>
                        </button>
                    </div>

                    {state.period === 'custom' && (
                        <div className="contacts-custom-range">
                            <CustomeDatePicker
                                value={state.customFrom}
                                onChange={(d: Date | null) => setState({ customFrom: d })}
                                showTimeSelect={false}
                                dateFormat="dd/MM/yyyy"
                                placeholder="From date"
                                className="btn-date"
                            />
                            <span className="contacts-custom-range__sep">to</span>
                            <CustomeDatePicker
                                value={state.customTo}
                                onChange={(d: Date | null) => setState({ customTo: d })}
                                showTimeSelect={false}
                                dateFormat="dd/MM/yyyy"
                                placeholder="To date"
                                className="btn-date"
                            />
                        </div>
                    )}

                    <div className="w-36">
                        <CustomSelect
                            options={REPORT_ACADEMIC_YEARS}
                            value={state.academicYear}
                            onChange={(opt) => setState({ academicYear: opt })}
                            isSearchable={false}
                            isClearable={false}
                        />
                    </div>

                    <div className="w-44">
                        <CustomSelect
                            options={REPORT_INSTITUTIONS}
                            value={state.institution}
                            onChange={(opt) => setState({ institution: opt })}
                            isSearchable={false}
                            isClearable={false}
                        />
                    </div>

                    <div className="w-44">
                        <CustomSelect
                            options={REPORT_CITIES}
                            value={state.city}
                            onChange={(opt) => setState({ city: opt })}
                            isSearchable={false}
                            isClearable={false}
                        />
                    </div>

                    <div className="w-44">
                        <CustomSelect
                            options={REPORT_STAFF}
                            value={state.staff}
                            onChange={(opt) => setState({ staff: opt })}
                            isSearchable={false}
                            isClearable={false}
                        />
                    </div>
                </div>

                {(state.period !== 'year' ||
                    state.institution?.value !== 'All Institutions' ||
                    (state.city?.value && state.city.value !== 'All Cities / Districts') ||
                    (state.staff?.value && state.staff.value !== 'All Staff') ||
                    state.academicYear?.value !== REPORT_ACADEMIC_YEARS[0]?.value) && (
                        <div className="contacts-filters__active">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            {state.period !== 'year' && (
                                <span className="filter-chip">
                                    {state.period === 'custom'
                                        ? `Custom: ${rangeLabel}`
                                        : `Period: ${PERIOD_META[state.period]?.label || state.period}`}
                                    <button type="button" onClick={() => setState({ period: 'year' })}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.academicYear?.value !== REPORT_ACADEMIC_YEARS[0]?.value && (
                                <span className="filter-chip">
                                    Year: {state.academicYear?.label}
                                    <button
                                        type="button"
                                        onClick={() => setState({ academicYear: REPORT_ACADEMIC_YEARS[0] })}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.institution?.value !== 'All Institutions' && (
                                <span className="filter-chip">
                                    Institution: {state.institution?.label}
                                    <button
                                        type="button"
                                        onClick={() => setState({ institution: REPORT_INSTITUTIONS[0] })}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.city?.value && state.city.value !== 'All Cities / Districts' && (
                                <span className="filter-chip">
                                    City: {state.city?.label}
                                    <button type="button" onClick={() => setState({ city: REPORT_CITIES[0] })}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.staff?.value && state.staff.value !== 'All Staff' && (
                                <span className="filter-chip">
                                    Staff: {state.staff?.label}
                                    <button type="button" onClick={() => setState({ staff: REPORT_STAFF[0] })}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            <button
                                type="button"
                                className="contacts-filters__clear"
                                onClick={() =>
                                    setState({
                                        period: 'year',
                                        academicYear: REPORT_ACADEMIC_YEARS[0],
                                        institution: REPORT_INSTITUTIONS[0],
                                        city: REPORT_CITIES[0],
                                        staff: REPORT_STAFF[0],
                                    })
                                }
                            >
                                Clear all
                            </button>
                        </div>
                    )}
            </div>

            {/* ── 7 Report Tabs ─────────────────────────────────────────────── */}
            <div>
                <div className="contacts-category-tabs" role="tablist" aria-label="Report categories">
                    {REPORT_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={state.activeTab === tab.id}
                            onClick={() => setState({ activeTab: tab.id })}
                            className={`contacts-category-tab ${state.activeTab === tab.id ? 'is-active' : ''
                                }`}
                        >
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ── TAB 1: ADMISSION PIPELINE ─────────────────────────────────── */}
            {state.activeTab === 'pipeline' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Total Enquiries (Period)</span>
                            <div className="stat-card-value is-compact">{scaleValue(52)}</div>
                            <p className="stat-card-subtitle m-0">Active or created in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Contacted &amp; Progressed</span>
                            <div className="stat-card-value is-compact">{scaleValue(25)}</div>
                            <p className="stat-card-subtitle m-0">48% outreach reach</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Applications Submitted</span>
                            <div className="stat-card-value is-compact">{scaleValue(8)}</div>
                            <p className="stat-card-subtitle m-0">Applied + Verified Admitted</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Verified Admitted</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(4)}</div>
                            <p className="stat-card-subtitle m-0">8% enquiry-to-admission</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportHorizontalBars
                            title="Student Admission Conversion Funnel"
                            subtitle="Cumulative progression across verified admission stages"
                            items={PIPELINE_FUNNEL_ITEMS.map((item) => ({
                                ...item,
                                value: scaleValue(item.value),
                            }))}
                        />

                        <ReportDonutChart
                            title="Enquiry Sources Breakdown"
                            subtitle="Distribution of student enquiries by intake channel"
                            centerValue={scaleValue(52)}
                            centerLabel="Enquiries"
                            slices={ENQUIRY_SOURCES_SLICES.map((s) => ({
                                ...s,
                                value: scaleValue(s.value),
                            }))}
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">
                                Current Stage Snapshot ({periodInfo.label})
                            </h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={PIPELINE_SNAPSHOT_ROWS}
                            columns={snapshotColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 2: ASSIGNMENTS & IMPORTS ──────────────────────────────── */}
            {state.activeTab === 'assignments' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Contacts Imported</span>
                            <div className="stat-card-value is-compact">{scaleValue(25)}</div>
                            <p className="stat-card-subtitle m-0">Bulk sheets imported in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Newly Assigned</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(47)}</div>
                            <p className="stat-card-subtitle m-0">25 contacted so far</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Unassigned Contacts</span>
                            <div className="stat-card-value is-compact is-danger">{scaleValue(5)}</div>
                            <p className="stat-card-subtitle m-0">Awaiting telecaller allocation</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Active Telecallers</span>
                            <div className="stat-card-value is-compact">3</div>
                            <p className="stat-card-subtitle m-0">Receiving contact assignments</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportGroupedBarChart
                            title="Staff-wise Assignment Outreach Status"
                            subtitle="Contacted vs Not Yet Contacted across assigned workload"
                            series={[
                                { key: 'contacted', label: 'Contacted', color: '#246b45' },
                                { key: 'notContacted', label: 'Not Contacted', color: '#b45309' },
                            ]}
                            groups={ASSIGNMENT_CHART_GROUPS}
                            yMaxOverride={12}
                        />

                        <div className="overview-panel contacts-data-table-wrap flex flex-col justify-between">
                            <div>
                                <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                                    <h3 className="section-title m-0">
                                        Date-wise Assignment Summary ({periodInfo.label})
                                    </h3>
                                </div>
                                <DataTable
                                    className="contacts-data-table table-responsive  no-rounded"
                                    records={paginatedDateRows}
                                    columns={dateAssignmentColumns}
                                    withBorder={false}
                                    highlightOnHover
                                />
                            </div>

                            <div className="contacts-data-table-footer">
                                <Pagination
                                    totalPage={DATE_WISE_ASSIGNMENT_ROWS.length}
                                    pageSize={assignmentDatePageSize}
                                    currentPages={state.assignmentDatePage}
                                    activeNumber={(page: number) => setState({ assignmentDatePage: page })}
                                    infoLabel="days"
                                    showInfo
                                />
                            </div>
                        </div>
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">
                                Staff-wise Assignments &amp; Initial Contact Status
                            </h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={filteredAssignmentStaff}
                            columns={staffCoverageColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 3: TELECALLER PERFORMANCE ─────────────────────────────── */}
            {state.activeTab === 'telecaller' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Total Call Attempts</span>
                            <div className="stat-card-value is-compact">{scaleValue(31)}</div>
                            <p className="stat-card-subtitle m-0">
                                Includes No Answer, Busy &amp; Wrong Number
                            </p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Successful Contacts</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(24)}</div>
                            <p className="stat-card-subtitle m-0">Two-way student/parent conversations</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Connect Rate</span>
                            <div className="stat-card-value is-compact">77%</div>
                            <p className="stat-card-subtitle m-0">Successful contacts / dial attempts</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counselling Referrals</span>
                            <div className="stat-card-value is-compact">{scaleValue(10)}</div>
                            <p className="stat-card-subtitle m-0">Referred to Counsellors</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportGroupedBarChart
                            title="Call Attempts vs Successful Contacts by Telecaller"
                            subtitle="Separate tracking of dial attempts and meaningful conversations"
                            series={[
                                { key: 'attempts', label: 'Call Attempts', color: '#8fa399' },
                                { key: 'connected', label: 'Successful Contacts', color: '#246b45' },
                            ]}
                            groups={TELECALLER_CALL_GROUPS}
                            yMaxOverride={16}
                        />

                        <ReportHorizontalBars
                            title="Call Status Distribution"
                            subtitle="Logged Call Status during selected reporting period"
                            items={TELECALLER_OUTCOME_ITEMS}
                            compact
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Telecaller Productivity Breakdown</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={filteredTelecallers}
                            columns={telecallerBreakdownColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 4: COUNSELLOR CALLING & ACTIVITY ──────────────────────── */}
            {state.activeTab === 'counsellor' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counsellor Calls Made</span>
                            <div className="stat-card-value is-compact">{scaleValue(6)}</div>
                            <p className="stat-card-subtitle m-0">Logged call attempts by counsellors</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Students Contacted</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(6)}</div>
                            <p className="stat-card-subtitle m-0">Unique students reached by counsellors</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Pending Follow-ups</span>
                            <div className="stat-card-value is-compact">{scaleValue(4)}</div>
                            <p className="stat-card-subtitle m-0">Active counsellor follow-up tasks</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counselling Completed</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(8)}</div>
                            <p className="stat-card-subtitle m-0">Sessions completed in period</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportGroupedBarChart
                            title="Calls Made vs Students Contacted by Counsellor"
                            subtitle="Counsellor calling outreach in selected period"
                            series={[
                                { key: 'callsMade', label: 'Calls Made', color: '#8fa399' },
                                { key: 'studentsContacted', label: 'Students Contacted', color: '#246b45' },
                            ]}
                            groups={COUNSELLOR_CALL_GROUPS}
                            yMaxOverride={4}
                        />

                        <ReportHorizontalBars
                            title="Counsellor Call Status Distribution"
                            subtitle="Outcomes logged during counsellor calls"
                            items={COUNSELLOR_OUTCOME_ITEMS}
                            compact
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Counsellor Calling &amp; Counselling Breakdown</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={filteredCounsellors}
                            columns={counsellorBreakdownColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">
                                Counsellor Call Log ({periodInfo.label})
                            </h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={filteredCounsellorLogs}
                            columns={counsellorLogColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={filteredCounsellorLogs.length}
                                pageSize={10}
                                currentPages={state.counsellorLogPage}
                                activeNumber={(page: number) => setState({ counsellorLogPage: page })}
                                infoLabel="calls"
                                showInfo
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* ── TAB 5: FOLLOW-UP ANALYTICS ────────────────────────────────── */}
            {state.activeTab === 'followup' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Total Follow-up Tasks</span>
                            <div className="stat-card-value is-compact">{scaleValue(25)}</div>
                            <p className="stat-card-subtitle m-0">Active or completed in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Completed</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(11)}</div>
                            <p className="stat-card-subtitle m-0">44% completion rate</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Due / Scheduled</span>
                            <div className="stat-card-value is-compact">{scaleValue(11)}</div>
                            <p className="stat-card-subtitle m-0">Active upcoming callbacks</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Overdue Follow-ups</span>
                            <div className="stat-card-value is-compact is-danger">{scaleValue(3)}</div>
                            <p className="stat-card-subtitle m-0">Requires immediate telecaller retry</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportDonutChart
                            title="Follow-up Status Distribution"
                            subtitle="Operational status split across period tasks"
                            centerValue={scaleValue(25)}
                            centerLabel="Tasks"
                            slices={FOLLOWUP_STATUS_SLICES}
                        />

                        <ReportAreaTrendChart
                            title="Follow-up Completion Rate Trend"
                            subtitle="Percentage of follow-ups completed across period intervals"
                            points={FOLLOWUP_TREND_POINTS}
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Staff Follow-up Compliance</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={filteredCompliance}
                            columns={staffComplianceColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 6: INSTITUTION-WISE ADMISSIONS ────────────────────────── */}
            {state.activeTab === 'institution' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Institutions with Demand</span>
                            <div className="stat-card-value is-compact">{filteredInstitutions.length}</div>
                            <p className="stat-card-subtitle m-0">Out of 5 configured colleges</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Highest Enquiry Institution</span>
                            <div className="stat-card-value is-compact">
                                {filteredInstitutions[0]?.code || 'KAHE'}
                            </div>
                            <p className="stat-card-subtitle m-0">Top student interest volume</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Total Applied</span>
                            <div className="stat-card-value is-compact">{scaleValue(8)}</div>
                            <p className="stat-card-subtitle m-0">Applied + Verified Admitted</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Verified Admitted</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(4)}</div>
                            <p className="stat-card-subtitle m-0">Authorized Admin verification only</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportGroupedBarChart
                            title="Enquiries vs Applied vs Verified Admitted by Institution"
                            subtitle="Comparison across Karpagam Institutions"
                            series={[
                                { key: 'enquiries', label: 'Enquiries', color: '#8fa399' },
                                { key: 'applied', label: 'Applied+', color: '#2b547e' },
                                { key: 'admitted', label: 'Verified Admitted', color: '#246b45' },
                            ]}
                            groups={INSTITUTION_BAR_GROUPS}
                            yMaxOverride={16}
                        />

                        <ReportHorizontalBars
                            title="Top Requested Courses"
                            subtitle="Most requested degrees and courses in selected period"
                            items={TOP_COURSE_ITEMS}
                            compact
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Institution-wise Admission Summary</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={filteredInstitutions}
                            columns={institutionSummaryColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 7: WHATSAPP OUTREACH ──────────────────────────────────── */}
            {state.activeTab === 'whatsapp' && (
                <div className="space-y-5">
                    <div className="notice-banner-amber flex items-start gap-2.5">
                        <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                            <strong>Demo Outreach Metrics Disclaimer:</strong> All broadcast delivery, read,
                            and reply statistics shown below reflect simulated demo logs recorded inside
                            this CRM prototype, not live WhatsApp Business API delivery receipts.
                        </span>
                    </div>

                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Campaigns Created (Demo)</span>
                            <div className="stat-card-value is-compact">{filteredWhatsAppRows.length}</div>
                            <p className="stat-card-subtitle m-0">Draft, Scheduled &amp; Sent in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Selected Recipients</span>
                            <div className="stat-card-value is-compact">125</div>
                            <p className="stat-card-subtitle m-0">50 opted-in pool</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Sent / Delivered (Simulated)</span>
                            <div className="stat-card-value is-compact is-success">117 / 114</div>
                            <p className="stat-card-subtitle m-0">Simulated sample campaign metrics</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Responses (Simulated)</span>
                            <div className="stat-card-value is-compact">33</div>
                            <p className="stat-card-subtitle m-0">+ 6 1-to-1 chat replies</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportGroupedBarChart
                            title="Demo Broadcast Campaign Reach & Engagement"
                            subtitle="Simulated sent recipients vs excluded contacts per campaign"
                            series={[
                                { key: 'selected', label: 'Selected Recipients', color: '#246b45' },
                                { key: 'excluded', label: 'Excluded (Opt-out)', color: '#b45309' },
                            ]}
                            groups={WHATSAPP_CAMPAIGN_BAR_GROUPS}
                            yMaxOverride={52}
                        />

                        <ReportDonutChart
                            title="1-to-1 Chat Activity Mix (Demo)"
                            subtitle="Staff outreach vs student replies logged in period"
                            centerValue={139}
                            centerLabel="Messages"
                            slices={WHATSAPP_MIX_SLICES}
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">
                                WhatsApp Broadcasts ({periodInfo.label})
                            </h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded  no-rounded"
                            records={filteredWhatsAppRows}
                            columns={whatsappColumns}
                            withBorder={false}
                            highlightOnHover
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={filteredWhatsAppRows.length}
                                pageSize={10}
                                currentPages={state.waPage}
                                activeNumber={(page: number) => setState({ waPage: page })}
                                infoLabel="broadcasts"
                                showInfo
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReportsPage;
