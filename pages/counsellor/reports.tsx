import React, { useMemo } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import Head from 'next/head';
import { Calendar, Download, X } from 'lucide-react';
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
import { REPORT_ACADEMIC_YEARS, ReportPeriodKey } from '@/components/KAHE/ReportsAnalyticsData';
import { Success, useSetState } from '@/utils/functions.utils';

// =============================================================================
// TYPES & CONSTANTS — Counsellor My Reports (Analytics - Report)
// =============================================================================

type CounsellorReportTab =
    | 'counselling'
    | 'calling'
    | 'admission'
    | 'followup';

const COUNSELLOR_REPORT_TABS: { id: CounsellorReportTab; label: string }[] = [
    { id: 'counselling', label: 'Counselling Activity' },
    { id: 'calling', label: 'Calling Activity' },
    { id: 'admission', label: 'Admission Progress' },
    { id: 'followup', label: 'Follow-up Performance' },
];

const COUNSELLOR_SCOPE = 'Prof. Rajesh Kumar';

const PERIOD_META: Record<ReportPeriodKey, { label: string; range: string; multiplier: number }> = {
    today: { label: 'Today (07/12/2026)', range: '07/12/2026 – 07/12/2026', multiplier: 0.25 },
    week: { label: 'This Week', range: '01/12/2026 – 07/12/2026', multiplier: 0.55 },
    month: { label: 'This Month (Dec 2026)', range: '01/12/2026 – 31/12/2026', multiplier: 0.8 },
    year: { label: 'This Year (2026)', range: '01/01/2026 – 31/12/2026', multiplier: 1 },
    custom: { label: 'Custom Range', range: 'Custom selection', multiplier: 1 },
};

const CASE_STATUS_SLICES = [
    { id: 'completed', label: 'Completed', value: 4, pct: 50, color: '#246b45' },
    { id: 'in_progress', label: 'In Progress', value: 1, pct: 13, color: '#2b547e' },
    { id: 'pending', label: 'Pending', value: 3, pct: 38, color: '#b45309' },
];

const SESSION_MODE_ITEMS = [
    { id: 'campus', label: 'On-Campus', value: 5, pct: 63, color: '#246b45' },
    { id: 'video', label: 'Video Call', value: 1, pct: 13, color: '#63a983' },
    { id: 'direct', label: 'Direct Review', value: 1, pct: 13, color: '#2b547e' },
    { id: 'phone', label: 'Phone', value: 1, pct: 13, color: '#b45309' },
];

const COUNSELLING_CASE_ROWS = [
    {
        id: 'cc-1',
        student: 'Harishankar Balasubramanian',
        course: 'KCE · B.E. Computer Science & Engineering',
        sessionMode: 'On-Campus',
        counsellingStatus: 'Pending',
        admissionStage: 'Counselling',
    },
    {
        id: 'cc-2',
        student: 'Sneha Parameswaran',
        course: 'KSA · B.Arch. Bachelor of Architecture',
        sessionMode: 'Video Call',
        counsellingStatus: 'Completed',
        admissionStage: 'Applied',
    },
    {
        id: 'cc-3',
        student: 'Sanjay Vigneshwar',
        course: 'KCE · B.E. Mechanical Engineering',
        sessionMode: 'On-Campus',
        counsellingStatus: 'Pending',
        admissionStage: 'Counselling',
    },
    {
        id: 'cc-4',
        student: 'Shruthi Narayanan',
        course: 'KAHE · B.E. Computer Science & Engineering',
        sessionMode: '—',
        counsellingStatus: 'Completed',
        admissionStage: 'Applied',
    },
    {
        id: 'cc-5',
        student: 'Yogeshwaran K.',
        course: 'KCE · B.E. Computer Science & Engineering',
        sessionMode: 'Phone',
        counsellingStatus: 'Pending',
        admissionStage: 'Counselling',
    },
    {
        id: 'cc-6',
        student: 'Sivakumar Palanisamy',
        course: 'KCE · B.E. Computer Science & Engineering',
        sessionMode: 'On-Campus',
        counsellingStatus: 'Completed',
        admissionStage: 'Admitted',
    },
    {
        id: 'cc-7',
        student: 'Meena Ramesh',
        course: 'KAHE · B.Tech Information Technology',
        sessionMode: 'On-Campus',
        counsellingStatus: 'Completed',
        admissionStage: 'Admitted',
    },
    {
        id: 'cc-8',
        student: 'Praveen Kumar Venkatesh',
        course: 'KAHE · MBA Finance & Analytics',
        sessionMode: 'Video Call',
        counsellingStatus: 'In Progress',
        admissionStage: 'Applied',
    },
];

const CALL_ATTEMPT_GROUPS = [
    { label: 'Q1 Jan–Mar', values: { attempts: 0, successful: 0 } },
    { label: 'Q2 Apr–Jun', values: { attempts: 0, successful: 0 } },
    { label: 'Q3 Jul–Sep', values: { attempts: 0, successful: 0 } },
    { label: 'Q4 Oct–Dec', values: { attempts: 5, successful: 4 } },
];

const CALL_OUTCOME_ITEMS = [
    { id: 'interested', label: 'Interested', value: 3, pct: 60, color: '#246b45' },
    { id: 'callback', label: 'Callback', value: 1, pct: 20, color: '#408f65' },
    { id: 'no_answer', label: 'No Answer', value: 1, pct: 20, color: '#2b547e' },
];

const LOGGED_CALL_ROWS = [
    {
        id: 'cl-1',
        recordNumber: 'REC-2026-00101',
        student: 'Harishankar Balasubramanian',
        dateTime: 'Today · 9:20 AM',
        outcome: 'Callback',
        counsellingStatus: 'Pending',
        remarks: 'Spoke with father to confirm 11:00 AM campus visit and CSE lab review...',
    },
    {
        id: 'cl-2',
        recordNumber: 'REC-2026-00106',
        student: 'Sneha Parameswaran',
        dateTime: 'Today · 9:30 AM',
        outcome: 'Interested',
        counsellingStatus: 'Completed',
        remarks: 'Confirmed B.Arch application APP-2026-441 documents with parent...',
    },
    {
        id: 'cl-3',
        recordNumber: 'REC-2026-00110',
        student: 'Sanjay Vigneshwar',
        dateTime: 'Today · 10:05 AM',
        outcome: 'No Answer',
        counsellingStatus: 'Pending',
        remarks: 'Called to confirm tomorrow 10:30 AM campus counselling; schedule...',
    },
    {
        id: 'cl-4',
        recordNumber: 'REC-2026-00115',
        student: 'Shruthi Narayanan',
        dateTime: '2 days ago · 2:40 PM',
        outcome: 'Interested',
        counsellingStatus: 'Completed',
        remarks: 'Confirmed Chancellor Merit Scholarship eligibility documents with pa...',
    },
    {
        id: 'cl-5',
        recordNumber: 'REC-2026-00104',
        student: 'Yogeshwaran K.',
        dateTime: 'Today · 10:15 AM',
        outcome: 'Interested',
        counsellingStatus: 'Pending',
        remarks: 'Phone counselling with parent regarding AI & ML track preference...',
    },
];

const ADMISSION_FUNNEL_ITEMS = [
    { id: 'referred', label: 'Referred Cases', value: 8, pct: 100, color: '#246b45' },
    {
        id: 'completed',
        label: 'Counselling Completed',
        value: 4,
        pct: 50,
        stepLabel: 'step 50%',
        color: '#246b45',
    },
    {
        id: 'applied',
        label: 'Applied+',
        value: 4,
        pct: 50,
        stepLabel: 'step 100%',
        color: '#2f7a51',
    },
    {
        id: 'admitted',
        label: 'Verified Admitted',
        subLabel: 'Admin verified',
        value: 2,
        pct: 25,
        stepLabel: 'step 50%',
        color: '#14532d',
    },
];

const ADMISSION_INSTITUTION_GROUPS = [
    { label: 'KCE', values: { applied: 0, admitted: 1 } },
    { label: 'KSA', values: { applied: 1, admitted: 0 } },
    { label: 'KAHE', values: { applied: 1, admitted: 1 } },
];

const FOLLOWUP_STATUS_SLICES = [
    { id: 'fu-completed', label: 'Completed', value: 5, pct: 63, color: '#246b45' },
    { id: 'fu-due', label: 'Due / Scheduled', value: 3, pct: 38, color: '#2b547e' },
    { id: 'fu-overdue', label: 'Overdue', value: 0, pct: 0, color: '#b91c1c' },
];

const FOLLOWUP_TREND_POINTS = [
    { label: 'Q1 Jan–Mar', value: 0 },
    { label: 'Q2 Apr–Jun', value: 0 },
    { label: 'Q3 Jul–Sep', value: 0 },
    { label: 'Q4 Oct–Dec', value: 63 },
];

const stagePillClass = (stage: string) => {
    const normalized = stage.toLowerCase();
    if (normalized === 'admitted') return 'btn-sm-solid !py-0.5 !px-2.5 !text-[12px] cursor-default';
    if (normalized === 'interested' || normalized === 'applied') return 'badge-soft-green';
    if (normalized === 'counselling') return 'badge-stage-warning badge-stage-warning--compact';
    return 'lead-source-badge';
};

const outcomeTextClass = (outcome: string) => {
    const lower = outcome.toLowerCase();
    if (lower === 'interested') return 'text-dgreen font-semibold';
    if (lower === 'callback') return 'text-dgreen font-semibold';
    return 'text-secondary font-semibold';
};

const formatDateShort = (date: Date | null, fallback: string) => {
    if (!date) return fallback;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}/${date.getFullYear()}`;
};

// =============================================================================
// PAGE
// =============================================================================

const CounsellorAnalyticsReportPage = () => {
    const [state, setState] = useSetState({
        activeTab: 'counselling' as CounsellorReportTab,
        period: 'year' as ReportPeriodKey,
        customFrom: new Date(2026, 0, 1) as Date | null,
        customTo: new Date(2026, 11, 31) as Date | null,
        academicYear: REPORT_ACADEMIC_YEARS[0],
        casesPage: 1,
        callsPage: 1,
    });

    const periodInfo = PERIOD_META[state.period as ReportPeriodKey] || PERIOD_META.year;
    const rangeLabel =
        state.period === 'custom'
            ? `${formatDateShort(state.customFrom, '01/01/2026')} – ${formatDateShort(
                  state.customTo,
                  '31/12/2026'
              )}`
            : periodInfo.range;

    const scaleValue = (base: number) =>
        periodInfo.multiplier === 1 ? base : Math.max(0, Math.round(base * periodInfo.multiplier));

    const casesPageSize = 6;
    const callsPageSize = 5;

    const paginatedCases = useMemo(() => {
        const start = (state.casesPage - 1) * casesPageSize;
        return COUNSELLING_CASE_ROWS.slice(start, start + casesPageSize);
    }, [state.casesPage]);

    const paginatedCalls = useMemo(() => {
        const start = (state.callsPage - 1) * callsPageSize;
        return LOGGED_CALL_ROWS.slice(start, start + callsPageSize);
    }, [state.callsPage]);

    const handleExportSummary = () => {
        const activeMeta = COUNSELLOR_REPORT_TABS.find((t) => t.id === state.activeTab);
        const csvLines = [
            `Report,${activeMeta?.label || 'Counselling Activity'}`,
            `Academic Year,${state.academicYear?.value || 'AY 2026–27'}`,
            `Reporting Period,${periodInfo.label} (${rangeLabel})`,
            `Scope,${COUNSELLOR_SCOPE}`,
        ].join('\n');

        if (typeof window !== 'undefined') {
            const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `counsellor-${state.activeTab}-report.csv`;
            a.click();
            URL.revokeObjectURL(url);
        }
        Success(`Exported "${activeMeta?.label || 'Report'}" summary CSV.`);
    };

    const caseColumns: DataTableColumn<(typeof COUNSELLING_CASE_ROWS)[number]>[] = [
        {
            accessor: 'student',
            title: 'Student',
            width: 220,
            render: (row) => <span className="body-text font-semibold text-primary">{row.student}</span>,
        },
        {
            accessor: 'course',
            title: 'Course',
            render: (row) => <span className="body-sub-text text-primary">{row.course}</span>,
        },
        {
            accessor: 'sessionMode',
            title: 'Session Mode',
            width: 130,
            render: (row) => <span className="body-sub-text text-primary">{row.sessionMode}</span>,
        },
        {
            accessor: 'counsellingStatus',
            title: 'Counselling Status',
            width: 150,
            render: (row) => <span className="body-sub-text font-medium text-primary">{row.counsellingStatus}</span>,
        },
        {
            accessor: 'admissionStage',
            title: 'Admission Stage',
            width: 140,
            render: (row) => <span className={stagePillClass(row.admissionStage)}>{row.admissionStage}</span>,
        },
    ];

    const callColumns: DataTableColumn<(typeof LOGGED_CALL_ROWS)[number]>[] = [
        {
            accessor: 'recordNumber',
            title: 'Record Number',
            width: 150,
            render: (row) => (
                <span className="body-sub-text font-semibold text-dgreen">{row.recordNumber}</span>
            ),
        },
        {
            accessor: 'student',
            title: 'Student',
            width: 200,
            render: (row) => <span className="body-text font-semibold text-primary">{row.student}</span>,
        },
        {
            accessor: 'dateTime',
            title: 'Date & Time',
            width: 160,
            render: (row) => <span className="body-sub-text text-primary">{row.dateTime}</span>,
        },
        {
            accessor: 'outcome',
            title: 'Call Status',
            width: 130,
            render: (row) => <span className={`body-sub-text ${outcomeTextClass(row.outcome)}`}>{row.outcome}</span>,
        },
        {
            accessor: 'counsellingStatus',
            title: 'Counselling Status',
            width: 150,
            render: (row) => <span className="body-sub-text font-medium text-primary">{row.counsellingStatus}</span>,
        },
        {
            accessor: 'remarks',
            title: 'Remarks',
            render: (row) => (
                <span className="body-sub-text text-secondary line-clamp-2">{row.remarks}</span>
            ),
        },
    ];

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>Analytics - Report · Counsellor CRM</title>
            </Head>

            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0">My Reports</h1>
                    <p className="page-subtitle m-0">Academic Year {state.academicYear?.label}</p>
                </div>

                <button type="button" onClick={handleExportSummary} className="btn-modal-outline">
                    <Download />
                    <span>Export Report Summary</span>
                </button>
            </div>

            {/* Period strip */}
            <div className="report-period-bar">
                <div className="flex flex-wrap items-center gap-2 body-sub-text text-secondary">
                    <Calendar className="w-4 h-4 text-green shrink-0" />
                    <span>Selected Reporting Period:</span>
                    <span className="font-bold text-primary">{periodInfo.label}</span>
                    <span>({rangeLabel})</span>
                    <span>· {state.academicYear?.label}</span>
                </div>
                <span className="body-sub-text text-secondary whitespace-nowrap">
                    Scope: {COUNSELLOR_SCOPE}
                </span>
            </div>

            {/* Period + AY filters */}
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
                                onClick={() => setState({ period: item.id, casesPage: 1, callsPage: 1 })}
                                className={`contacts-period__btn ${
                                    state.period === item.id ? 'is-active' : ''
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
                </div>

                {(state.period !== 'year' ||
                    state.academicYear?.value !== REPORT_ACADEMIC_YEARS[0]?.value) && (
                    <div className="contacts-filters__active">
                        <span className="contacts-filters__active-label">Active filters:</span>
                        {state.period !== 'year' && (
                            <span className="filter-chip">
                                {state.period === 'custom'
                                    ? `Custom: ${rangeLabel}`
                                    : `Period: ${
                                          PERIOD_META[state.period as ReportPeriodKey]?.label || state.period
                                      }`}
                                <button
                                    type="button"
                                    onClick={() => setState({ period: 'year', casesPage: 1, callsPage: 1 })}
                                >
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
                        <button
                            type="button"
                            className="contacts-filters__clear"
                            onClick={() =>
                                setState({
                                    period: 'year',
                                    academicYear: REPORT_ACADEMIC_YEARS[0],
                                    casesPage: 1,
                                    callsPage: 1,
                                })
                            }
                        >
                            Clear all
                        </button>
                    </div>
                )}
            </div>

            {/* Tabs */}
            <div>
                <div className="contacts-category-tabs" role="tablist" aria-label="Counsellor report categories">
                    {COUNSELLOR_REPORT_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={state.activeTab === tab.id}
                            onClick={() => setState({ activeTab: tab.id, casesPage: 1, callsPage: 1 })}
                            className={`contacts-category-tab ${
                                state.activeTab === tab.id ? 'is-active' : ''
                            }`}
                        >
                            <span>{tab.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ── TAB 1: COUNSELLING ACTIVITY ─────────────────────────────── */}
            {state.activeTab === 'counselling' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">My Counselling Cases</span>
                            <div className="stat-card-value is-compact">{scaleValue(8)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Completed Sessions</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(4)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Calls Made</span>
                            <div className="stat-card-value is-compact">{scaleValue(5)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Pending Review</span>
                            <div className="stat-card-value is-compact">{scaleValue(3)}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportDonutChart
                            title="Counselling Case Status"
                            centerValue={scaleValue(8)}
                            centerLabel="Cases"
                            slices={CASE_STATUS_SLICES.map((s) => ({
                                ...s,
                                value: scaleValue(s.value),
                            }))}
                        />
                        <ReportHorizontalBars
                            title="Counselling Session Modes"
                            items={SESSION_MODE_ITEMS.map((item) => ({
                                ...item,
                                value: scaleValue(item.value),
                            }))}
                            compact
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Counselling Cases in Selected Period</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={paginatedCases}
                            columns={caseColumns}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No counselling cases in this period."
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={COUNSELLING_CASE_ROWS.length}
                                pageSize={casesPageSize}
                                currentPages={state.casesPage}
                                activeNumber={(page: number) => setState({ casesPage: page })}
                                infoLabel="cases"
                                showInfo
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* ── TAB 2: CALLING ACTIVITY ─────────────────────────────────── */}
            {state.activeTab === 'calling' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Calls Made</span>
                            <div className="stat-card-value is-compact">{scaleValue(5)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Successful Contacts</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(4)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Students Contacted</span>
                            <div className="stat-card-value is-compact">{scaleValue(5)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Follow-ups Due</span>
                            <div className="stat-card-value is-compact">{scaleValue(3)}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportGroupedBarChart
                            title="My Call Attempts vs Successful Contacts"
                            series={[
                                { key: 'attempts', label: 'Calls Made', color: '#8fa399' },
                                { key: 'successful', label: 'Successful', color: '#246b45' },
                            ]}
                            groups={CALL_ATTEMPT_GROUPS.map((g) => ({
                                ...g,
                                values: {
                                    attempts: scaleValue(g.values.attempts),
                                    successful: scaleValue(g.values.successful),
                                },
                            }))}
                            yMaxOverride={6}
                        />
                        <ReportHorizontalBars
                            title="My Call Status Distribution"
                            items={CALL_OUTCOME_ITEMS.map((item) => ({
                                ...item,
                                value: scaleValue(item.value),
                            }))}
                            compact
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Logged Calls in Selected Period</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={paginatedCalls}
                            columns={callColumns}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No logged calls in this period."
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={LOGGED_CALL_ROWS.length}
                                pageSize={callsPageSize}
                                currentPages={state.callsPage}
                                activeNumber={(page: number) => setState({ callsPage: page })}
                                infoLabel="calls"
                                showInfo
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* ── TAB 3: ADMISSION PROGRESS ───────────────────────────────── */}
            {state.activeTab === 'admission' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Referred Cases</span>
                            <div className="stat-card-value is-compact">{scaleValue(8)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counselling Completed</span>
                            <div className="stat-card-value is-compact">{scaleValue(4)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Applied (Pending Verification)</span>
                            <div className="stat-card-value is-compact">{scaleValue(2)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Verified Admitted</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(2)}</div>
                            <p className="stat-card-subtitle m-0">Verified by Admin only</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportHorizontalBars
                            title="Counselling-to-Admission Funnel"
                            items={ADMISSION_FUNNEL_ITEMS.map((item) => ({
                                ...item,
                                value: scaleValue(item.value),
                            }))}
                        />
                        <ReportGroupedBarChart
                            title="Applied vs Verified Admitted by Institution"
                            series={[
                                { key: 'applied', label: 'Applied (Pending)', color: '#2b547e' },
                                { key: 'admitted', label: 'Verified Admitted', color: '#246b45' },
                            ]}
                            groups={ADMISSION_INSTITUTION_GROUPS.map((g) => ({
                                ...g,
                                values: {
                                    applied: scaleValue(g.values.applied),
                                    admitted: scaleValue(g.values.admitted),
                                },
                            }))}
                            yMaxOverride={4}
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 4: FOLLOW-UP PERFORMANCE ────────────────────────────── */}
            {state.activeTab === 'followup' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Cases with Follow-ups</span>
                            <div className="stat-card-value is-compact">{scaleValue(8)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Completed</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(5)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Due / Scheduled</span>
                            <div className="stat-card-value is-compact">{scaleValue(3)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Overdue</span>
                            <div className="stat-card-value is-compact">{scaleValue(0)}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <ReportDonutChart
                            title="Counsellor Follow-up Status"
                            centerValue={scaleValue(8)}
                            centerLabel="Cases"
                            slices={FOLLOWUP_STATUS_SLICES.map((s) => ({
                                ...s,
                                value: scaleValue(s.value),
                            }))}
                        />
                        <ReportAreaTrendChart
                            title="Follow-up Completion Trend"
                            subtitle="Percentage of follow-ups completed across period intervals"
                            points={FOLLOWUP_TREND_POINTS}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateRouter(CounsellorAnalyticsReportPage);
