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
import { formatDisplayDate, Success, useSetState } from '@/utils/functions.utils';

type MyReportTab = 'calling' | 'followup' | 'enquiry';

const CURRENT_TELECALLER = 'Priya Nair';

const MY_REPORT_TABS: { id: MyReportTab; label: string }[] = [
    { id: 'calling', label: 'Calling Activity' },
    { id: 'followup', label: 'Follow-up Performance' },
    { id: 'enquiry', label: 'Enquiry Progress' },
];

const PERIOD_META: Record<ReportPeriodKey, { label: string; range: string; multiplier: number }> = {
    today: { label: 'Today (07/12/2026)', range: '07/12/2026 – 07/12/2026', multiplier: 0.25 },
    week: { label: 'This Week', range: '01/12/2026 – 07/12/2026', multiplier: 0.55 },
    month: { label: 'This Month (Dec 2026)', range: '01/12/2026 – 31/12/2026', multiplier: 0.8 },
    year: { label: 'This Year (2026)', range: '01/01/2026 – 31/12/2026', multiplier: 1 },
    custom: { label: 'Custom Range', range: 'Custom selection', multiplier: 1 },
};

const MY_CALL_GROUPS = [
    { label: 'Q1 Jan–Mar', values: { attempts: 0, connected: 0 } },
    { label: 'Q2 Apr–Jun', values: { attempts: 0, connected: 0 } },
    { label: 'Q3 Jul–Sep', values: { attempts: 0, connected: 0 } },
    { label: 'Q4 Oct–Dec', values: { attempts: 13, connected: 11 } },
];

const MY_CALL_OUTCOMES = [
    { id: 'interested', label: 'Interested', value: 5, pct: 28, color: '#246b45' },
    { id: 'callback', label: 'Callback', value: 3, pct: 17, color: '#b45309' },
    { id: 'busy', label: 'Busy', value: 2, pct: 11, color: '#1e3a5f' },
    { id: 'no-answer', label: 'No Answer', value: 3, pct: 17, color: '#0f766e' },
    { id: 'not-interested', label: 'Not Interested', value: 2, pct: 11, color: '#b91c1c' },
    { id: 'wrong', label: 'Wrong Number', value: 3, pct: 16, color: '#64748b' },
];

const MY_CALL_LOG_ROWS = [
    {
        id: 'cl-1',
        student: 'Sabarish Narasimhan',
        date: '2026-12-07',
        outcome: 'Interested',
        remarks: 'Collected email and school details; student interested in KCE CSE.',
    },
    {
        id: 'cl-2',
        student: 'Harishankar Balasubramanian',
        date: '2026-12-07',
        outcome: 'Callback',
        remarks: 'Scheduled On-Campus appointment with Prof. Rajesh Kumar.',
    },
    {
        id: 'cl-3',
        student: 'Rakshitha Mohan',
        date: '2026-12-07',
        outcome: 'Busy',
        remarks: 'Line busy; asked to retry after 5 PM for Pollachi campus visit.',
    },
    {
        id: 'cl-4',
        student: 'Kumar Venkatesh',
        date: '2026-12-06',
        outcome: 'Interested',
        remarks: 'TANCET score review pending; shared MBA Finance pathway notes.',
    },
    {
        id: 'cl-5',
        student: 'Vasanth Raj',
        date: '2026-12-06',
        outcome: 'Callback',
        remarks: 'Parent requested evening callback for KCE CSE fee structure.',
    },
    {
        id: 'cl-6',
        student: 'Divya Lakshmi',
        date: '2026-12-05',
        outcome: 'Interested',
        remarks: 'Referred for PG counselling after result clarification.',
    },
    {
        id: 'cl-7',
        student: 'Meenakshi Sundaram',
        date: '2026-12-05',
        outcome: 'Interested',
        remarks: 'Shared hostel brochure and scholarship slab for KAHE.',
    },
    {
        id: 'cl-8',
        student: 'Arjun Krishnan',
        date: '2026-12-04',
        outcome: 'No Answer',
        remarks: 'No answer on primary; will retry alternate number tomorrow.',
    },
    {
        id: 'cl-9',
        student: 'Nandhini Selvaraj',
        date: '2026-12-04',
        outcome: 'Interested',
        remarks: 'Confirmed interest in Pharm.D; asked about hostel allotment.',
    },
    {
        id: 'cl-10',
        student: 'Karthik Subramanian',
        date: '2026-12-03',
        outcome: 'Not Interested',
        remarks: 'Needs counsellor for lateral entry credit mapping.',
    },
    {
        id: 'cl-11',
        student: 'Sneha Parameswaran',
        date: '2026-12-03',
        outcome: 'Wrong Number',
        remarks: 'Campus visit scheduled; documents checklist shared.',
    },
    {
        id: 'cl-12',
        student: 'Praveen Kumar',
        date: '2026-12-02',
        outcome: 'Interested',
        remarks: 'Discussed MBA Finance & Analytics specializations.',
    },
    {
        id: 'cl-13',
        student: 'Anitha R.',
        date: '2026-12-02',
        outcome: 'Counselling Needed',
        remarks: 'Referred after parent asked about fee concession process.',
    },
];

const MY_FOLLOWUP_SLICES = [
    { id: 'fu-completed', label: 'Completed', value: 5, pct: 45, color: '#246b45' },
    { id: 'fu-due', label: 'Due Today', value: 3, pct: 27, color: '#b45309' },
    { id: 'fu-sched', label: 'Scheduled', value: 2, pct: 18, color: '#2b547e' },
    { id: 'fu-overdue', label: 'Overdue', value: 1, pct: 9, color: '#b91c1c' },
];

const MY_FOLLOWUP_TREND = [
    { label: 'Q1 Jan–Mar', value: 0 },
    { label: 'Q2 Apr–Jun', value: 0 },
    { label: 'Q3 Jul–Sep', value: 0 },
    { label: 'Q4 Oct–Dec', value: 45 },
];

const MY_ENQUIRY_FUNNEL = [
    { id: 'assigned', label: 'Assigned Enquiries', value: 13, pct: 100, color: '#246b45' },
    { id: 'contacted', label: 'Contacted+', value: 11, pct: 85, stepLabel: 'step 85%', color: '#246b45' },
    { id: 'interested', label: 'Interested+', value: 10, pct: 77, stepLabel: 'step 91%', color: '#2f7a51' },
    {
        id: 'counselling',
        label: 'Counselling Referred',
        value: 7,
        pct: 54,
        stepLabel: 'step 70%',
        color: '#408f65',
    },
    { id: 'applied', label: 'Applied', value: 4, pct: 31, stepLabel: 'step 57%', color: '#63a983' },
];

const MY_INSTITUTION_SLICES = [
    { id: 'kce', label: 'KCE', value: 4, pct: 31, color: '#246b45' },
    { id: 'kahe', label: 'KAHE', value: 5, pct: 38, color: '#0f766e' },
    { id: 'kit', label: 'KIT', value: 1, pct: 8, color: '#2b547e' },
    { id: 'ksa', label: 'KSA', value: 2, pct: 15, color: '#b45309' },
    { id: 'none', label: 'Not specified', value: 1, pct: 8, color: '#94a3b8' },
];

const outcomeBadgeClass = (outcome: string) => {
    const lower = outcome.toLowerCase();
    if (lower === 'interested') return 'badge-soft-green';
    if (lower === 'counselling needed') return 'badge-soft-success';
    if (lower === 'busy') return 'badge-soft-danger';
    if (lower === 'callback') return 'badge-soft-warning';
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
        activeTab: 'calling' as MyReportTab,
        period: 'year' as ReportPeriodKey,
        customFrom: new Date(2026, 0, 1) as Date | null,
        customTo: new Date(2026, 11, 31) as Date | null,
        academicYear: REPORT_ACADEMIC_YEARS[0],
        callLogPage: 1,
        recordsPerPage: 10,
    });

    const periodInfo = PERIOD_META[state.period] || PERIOD_META.year;
    const rangeLabel =
        state.period === 'custom'
            ? `${formatDateShort(state.customFrom, '01/01/2026')} – ${formatDateShort(
                state.customTo,
                '31/12/2026'
            )}`
            : periodInfo.range;

    const scaleValue = (base: number) =>
        periodInfo.multiplier === 1 ? base : Math.max(0, Math.round(base * periodInfo.multiplier));

    const callAttempts = scaleValue(13);
    const successfulContacts = scaleValue(11);
    const connectRate = callAttempts ? Math.round((successfulContacts / callAttempts) * 100) : 0;
    const uniqueStudents = scaleValue(9);

    const paginatedCallLogs = useMemo(() => {
        const start = (state.callLogPage - 1) * state.recordsPerPage;
        return MY_CALL_LOG_ROWS.slice(start, start + state.recordsPerPage);
    }, [state.callLogPage, state.recordsPerPage]);

    const handleExportSummary = () => {
        const activeMeta = MY_REPORT_TABS.find((t) => t.id === state.activeTab);
        const lines = [
            'My Reports Summary',
            `Tab,${activeMeta?.label || 'Report'}`,
            `Period,${periodInfo.label}`,
            `Range,${rangeLabel}`,
            `Academic Year,${state.academicYear?.label || 'AY 2027–28'}`,
            `Scope,${CURRENT_TELECALLER}`,
            `Call Attempts,${callAttempts}`,
            `Successful Contacts,${successfulContacts}`,
            `Connect Rate,${connectRate}%`,
        ];
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `my-reports-${state.activeTab}-${Date.now()}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        Success(`Exported "${activeMeta?.label || 'Report'}" summary CSV.`);
    };

    const callLogColumns: DataTableColumn<(typeof MY_CALL_LOG_ROWS)[number]>[] = [
        {
            accessor: 'student',
            title: 'Student',
            render: (row) => <span className="body-text font-semibold text-primary">{row.student}</span>,
        },
        {
            accessor: 'date',
            title: 'Date',
            render: (row) => <span className="body-text text-primary">{formatDisplayDate(row.date)}</span>,
        },
        {
            accessor: 'outcome',
            title: 'Outcome',
            render: (row) => (
                <span className={`${outcomeBadgeClass(row.outcome)} !py-0.5 !text-[11px] font-semibold`}>
                    {row.outcome}
                </span>
            ),
        },
        {
            accessor: 'remarks',
            title: 'Remarks',
            render: (row) => (
                <span className="body-sub-text line-clamp-2 text-secondary">{row.remarks}</span>
            ),
        },
    ];

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>My Reports - KAHE Admissions CRM</title>
            </Head>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0">My Reports</h1>
                    <p className="page-subtitle m-0">Academic Year {state.academicYear?.label}</p>
                </div>

                <button type="button" onClick={handleExportSummary} className="btn-action-outline">
                    <Download />
                    <span>Export Report Summary</span>
                </button>
            </div>

            <div className="report-period-bar">
                <div className="flex flex-wrap items-center gap-2 body-sub-text text-secondary">
                    <Calendar className="h-4 w-4 shrink-0 text-green" />
                    <span>Selected Reporting Period:</span>
                    <span className="font-bold text-primary">{periodInfo.label}</span>
                    <span>({rangeLabel})</span>
                    <span>· {state.academicYear?.label}</span>
                </div>
                <span className="body-sub-text whitespace-nowrap text-secondary">
                    Scope: {CURRENT_TELECALLER}
                </span>
            </div>

            <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-period" style={{ backgroundColor: '#F1F5F3' }}>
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
                                onClick={() => setState({ period: item.id, callLogPage: 1 })}
                                className={`contacts-period__btn ${state.period === item.id ? 'is-active' : ''
                                    }`}
                                style={
                                    state.period === item.id ? { backgroundColor: '#ffffff' } : undefined
                                }
                            >
                                {item.label}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => setState({ period: 'custom', callLogPage: 1 })}
                            className={`contacts-period__btn ${state.period === 'custom' ? 'is-active' : ''}`}
                            style={
                                state.period === 'custom' ? { backgroundColor: '#ffffff' } : undefined
                            }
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
                            bgColor="#f7f9f7"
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
                                        : `Period: ${PERIOD_META[state.period]?.label || state.period}`}
                                    <button type="button" onClick={() => setState({ period: 'year', callLogPage: 1 })}>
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
                                        callLogPage: 1,
                                    })
                                }
                            >
                                Clear all
                            </button>
                        </div>
                    )}
            </div>

            <div className="contacts-category-tabs" role="tablist" aria-label="My report categories">
                {MY_REPORT_TABS.map((tab) => (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={state.activeTab === tab.id}
                        onClick={() => setState({ activeTab: tab.id, callLogPage: 1 })}
                        className={`contacts-category-tab ${state.activeTab === tab.id ? 'is-active' : ''
                            }`}
                    >
                        <span>{tab.label}</span>
                    </button>
                ))}
            </div>

            {/* ── Calling Activity ─────────────────────────────────────────── */}
            {state.activeTab === 'calling' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">My Call Attempts</span>
                            <div className="stat-card-value is-compact">{callAttempts}</div>
                            <p className="stat-card-subtitle m-0">All dial attempts logged</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Successful Contacts</span>
                            <div className="stat-card-value is-compact">{successfulContacts}</div>
                            <p className="stat-card-subtitle m-0">Connected conversations</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Connect Rate</span>
                            <div className="stat-card-value is-compact">{connectRate}%</div>
                            <p className="stat-card-subtitle m-0">Connected / attempts</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Unique Students Called</span>
                            <div className="stat-card-value is-compact">{uniqueStudents}</div>
                            <p className="stat-card-subtitle m-0">Distinct enquiries reached</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <ReportGroupedBarChart
                            title="My Call Attempts vs Successful Contacts"
                            subtitle="Quarterly dial volume for your desk"
                            groups={MY_CALL_GROUPS.map((g) => ({
                                ...g,
                                values: {
                                    attempts: scaleValue(g.values.attempts),
                                    connected: scaleValue(g.values.connected),
                                },
                            }))}
                            series={[
                                { key: 'attempts', label: 'Attempts', color: '#d1d5db' },
                                { key: 'connected', label: 'Successful', color: '#246b45' },
                            ]}
                        />
                        <ReportHorizontalBars
                            title="My Call Status Breakdown"
                            subtitle="Share of logged outcomes in selected period"
                            items={MY_CALL_OUTCOMES.map((item) => ({
                                ...item,
                                value: scaleValue(item.value),
                            }))}
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="mb-3">
                            <h3 className="section-title m-0">Logged Calls in Period</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            minHeight={240}
                            records={paginatedCallLogs}
                            columns={callLogColumns}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={MY_CALL_LOG_ROWS.length}
                                pageSize={state.recordsPerPage}
                                currentPages={state.callLogPage}
                                activeNumber={(page: number) => setState({ callLogPage: page })}
                                infoLabel="calls"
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
                                                        callLogPage: 1,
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
                    </div>
                </div>
            )}

            {/* ── Follow-up Performance ────────────────────────────────────── */}
            {state.activeTab === 'followup' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Assigned Follow-ups</span>
                            <div className="stat-card-value is-compact">{scaleValue(11)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Completed</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(5)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Due / Scheduled</span>
                            <div className="stat-card-value is-compact">{scaleValue(5)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Overdue</span>
                            <div className="stat-card-value is-compact is-danger">{scaleValue(1)}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <ReportDonutChart
                            title="My Follow-up Status Mix"
                            subtitle="Open and completed callback tasks on your desk"
                            centerLabel="Tasks"
                            centerValue={String(scaleValue(11))}
                            slices={MY_FOLLOWUP_SLICES.map((s) => ({
                                ...s,
                                value: scaleValue(s.value),
                            }))}
                        />
                        <ReportAreaTrendChart
                            title="My Follow-up Completion Rate"
                            subtitle="Completed share of assigned follow-ups by quarter"
                            points={MY_FOLLOWUP_TREND}
                        />
                    </div>
                </div>
            )}

            {/* ── Enquiry Progress ─────────────────────────────────────────── */}
            {state.activeTab === 'enquiry' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">My Assigned Enquiries</span>
                            <div className="stat-card-value is-compact">{scaleValue(13)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Interested</span>
                            <div className="stat-card-value is-compact is-success">{scaleValue(10)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Referred to Counselling</span>
                            <div className="stat-card-value is-compact">{scaleValue(7)}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Applied</span>
                            <div className="stat-card-value is-compact">{scaleValue(4)}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <ReportHorizontalBars
                            title="My Enquiry Progression Funnel"
                            subtitle="Pre-verification enquiry movement for your assigned students"
                            items={MY_ENQUIRY_FUNNEL.map((item) => ({
                                ...item,
                                value: scaleValue(item.value),
                            }))}
                        />
                        <ReportDonutChart
                            title="My Enquiries by Institution"
                            subtitle="Assigned enquiries by preferred Karpagam institution"
                            centerLabel="Enquiries"
                            centerValue={String(scaleValue(13))}
                            slices={MY_INSTITUTION_SLICES.map((s) => ({
                                ...s,
                                value: scaleValue(s.value),
                            }))}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateRouter(ReportsPage);
