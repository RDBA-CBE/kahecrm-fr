import React, { useEffect, useMemo, useRef } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import Head from 'next/head';
import moment from 'moment';
import { Calendar, Download, Loader2, X } from 'lucide-react';
import { DataTable, type DataTableColumn } from 'mantine-datatable';
import CustomeDatePicker from '@/common_component/datePicker';
import Pagination from '@/common_component/pagination';
import CustomSelect from '@/components/Select';
import {
    AreaTrendPoint,
    DonutSliceItem,
    GroupedBarGroup,
    HorizontalBarItem,
    ReportAreaTrendChart,
    ReportDonutChart,
    ReportGroupedBarChart,
    ReportHorizontalBars,
} from '@/components/KAHE/ReportCharts';
import { REPORT_ACADEMIC_YEARS, ReportPeriodKey } from '@/components/KAHE/ReportsAnalyticsData';
import {
    capitalizeFLetter,
    formatDisplayDate,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import Models from '@/imports/models.import';

type MyReportTab = 'calling' | 'followup' | 'enquiry';
type SelectOption = { value: string | number; label: string };

const ALL_YEARS_OPT: SelectOption = { value: 'All Academic Years', label: 'All Academic Years' };

const MY_REPORT_TABS: { id: MyReportTab; label: string }[] = [
    { id: 'calling', label: 'Calling Activity' },
    { id: 'followup', label: 'Follow-up Performance' },
    { id: 'enquiry', label: 'Enquiry Progress' },
];

const PERIOD_PILLS: { id: ReportPeriodKey; label: string; preset: string }[] = [
    { id: 'today', label: 'Today', preset: 'today' },
    { id: 'week', label: 'This Week', preset: 'this_week' },
    { id: 'month', label: 'This Month', preset: 'this_month' },
    { id: 'year', label: 'This Year', preset: 'this_year' },
];

const CHART_PALETTE = [
    '#246b45',
    '#2f7a51',
    '#408f65',
    '#3b5998',
    '#b45309',
    '#0f766e',
    '#64748b',
    '#b91c1c',
    '#15803d',
    '#475569',
];

const FUNNEL_STAGE_COLORS: Record<string, string> = {
    all: '#246b45',
    assigned: '#246b45',
    contacted: '#246b45',
    interested: '#2f7a51',
    counselling: '#408f65',
    applied: '#63a983',
    admitted: '#14532d',
};

const OUTCOME_BAR_COLORS: Record<string, string> = {
    interested: '#246b45',
    callback: '#b45309',
    'call back': '#b45309',
    'counselling needed': '#0f766e',
    busy: '#1e3a5f',
    'no answer': '#0f766e',
    'not interested': '#b91c1c',
    'wrong number': '#64748b',
};

const FOLLOWUP_STATUS_COLORS: Record<string, string> = {
    'due today': '#b45309',
    upcoming: '#2b547e',
    scheduled: '#2b547e',
    overdue: '#b91c1c',
    completed: '#246b45',
};

const QUARTERS = [
    { label: 'Q1 Jan–Mar', startMonth: 0, endMonth: 2 },
    { label: 'Q2 Apr–Jun', startMonth: 3, endMonth: 5 },
    { label: 'Q3 Jul–Sep', startMonth: 6, endMonth: 8 },
    { label: 'Q4 Oct–Dec', startMonth: 9, endMonth: 11 },
];

interface CallLogRow {
    id: string;
    student: string;
    date: string;
    outcome: string;
    remarks: string;
    successful: boolean;
    rawDate: string;
}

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

const asArray = (value: any): any[] => (Array.isArray(value) ? value : []);

const readCurrentUser = (): { id: string; name: string } => {
    if (typeof window === 'undefined') return { id: '', name: '' };
    try {
        const raw = localStorage.getItem('crmUser');
        if (!raw) return { id: '', name: '' };
        const parsed = JSON.parse(raw);
        const id = parsed?.id ?? parsed?.user_id ?? parsed?.userId ?? '';
        const name =
            parsed?.name ||
            [parsed?.first_name, parsed?.last_name].filter(Boolean).join(' ') ||
            parsed?.username ||
            '';
        return { id: id ? String(id) : '', name: String(name || '') };
    } catch {
        return { id: '', name: '' };
    }
};

const isSuccessfulOutcome = (outcome: string) => {
    const lower = String(outcome || '').toLowerCase();
    return (
        lower === 'interested' ||
        lower.includes('callback') ||
        lower.includes('call back') ||
        lower.includes('counselling') ||
        lower === 'not interested'
    );
};

const ReportsPage = () => {
    const [state, setState] = useSetState({
        activeTab: 'calling' as MyReportTab,
        period: 'year' as ReportPeriodKey,
        customFrom: moment().startOf('year').toDate() as Date | null,
        customTo: moment().endOf('year').toDate() as Date | null,
        academicYear: (REPORT_ACADEMIC_YEARS[0] || ALL_YEARS_OPT) as SelectOption | null,
        academicYearOptions: [ALL_YEARS_OPT, ...REPORT_ACADEMIC_YEARS] as SelectOption[],
        callLogPage: 1,
        recordsPerPage: 10,
        reportData: null as any,
        isLoading: false,
        scopeLabel: '',
        academicYearReady: false,
    });

    const isInitialLoad = useRef(true);
    const prevDeps = useRef<string | null>(null);

    const filterDeps = useMemo(
        () => ({
            period: state.period,
            customFrom: state.customFrom ? moment(state.customFrom).format('YYYY-MM-DD') : null,
            customTo: state.customTo ? moment(state.customTo).format('YYYY-MM-DD') : null,
            academicYear: state.academicYear?.value ?? null,
            academicYearLabel: state.academicYear?.label ?? null,
            academicYearReady: state.academicYearReady,
        }),
        [
            state.period,
            state.customFrom,
            state.customTo,
            state.academicYear,
            state.academicYearReady,
        ]
    );

    const buildReportParams = () => {
        const body: Record<string, any> = {};

        if (state.period === 'custom') {
            body.date_preset = 'custom';
            if (state.customFrom) body.date_from = moment(state.customFrom).format('YYYY-MM-DD');
            if (state.customTo) body.date_to = moment(state.customTo).format('YYYY-MM-DD');
        } else {
            const pill = PERIOD_PILLS.find((p) => p.id === state.period);
            if (pill?.preset) body.date_preset = pill.preset;
        }

        // Academic year filter is hidden on this page.
        // if (state.academicYear?.value && state.academicYear.value !== ALL_YEARS_OPT.value) {
        //     const matched = state.academicYearOptions.find(
        //         (opt) =>
        //             opt.value !== ALL_YEARS_OPT.value &&
        //             (String(opt.value) === String(state.academicYear?.value) ||
        //                 opt.label === state.academicYear?.label)
        //     );
        //     body.academic_year_id = matched?.value ?? state.academicYear.value;
        //     body.academic_year = state.academicYear.label;
        // }

        return body;
    };

    const fetchReports = async () => {
        try {
            setState({ isLoading: true });
            const res: any = await Models.report.reports(buildReportParams());
            const payload = res?.data ?? res ?? {};
            setState({
                reportData: payload,
                isLoading: false,
                callLogPage: 1,
            });
        } catch (error) {
            console.log('fetchReports error:', error);
            setState({ isLoading: false });
        }
    };

    useEffect(() => {
        const current = readCurrentUser();
        setState({
            scopeLabel: current.name,
        });
        loadAcademicYearList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (!state.academicYearReady) return;
        const currentDeps = JSON.stringify(filterDeps);
        if (isInitialLoad.current) {
            isInitialLoad.current = false;
            prevDeps.current = currentDeps;
            fetchReports();
            return;
        }
        if (prevDeps.current !== currentDeps) {
            prevDeps.current = currentDeps;
            fetchReports();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filterDeps]);

    const loadAcademicYearList = async () => {
        try {
            const res: any = await Models.masters.academic_year_list(1);
            const list = res?.data ?? res?.results ?? [];
            const loaded = asArray(list)
                .map((y: any) => ({
                    value: y?.id ?? y?.label ?? y?.name ?? '',
                    label: String(y?.label || y?.name || '').trim(),
                }))
                .filter((o) => Boolean(o.label));
            const opts: SelectOption[] = [ALL_YEARS_OPT, ...loaded];
            const currentLabel = state.academicYear?.label || REPORT_ACADEMIC_YEARS[0]?.label;
            const matched = loaded.find(
                (opt) =>
                    opt.label === currentLabel ||
                    opt.label.replace('–', '-') === String(currentLabel || '').replace('–', '-')
            );
            setState({
                academicYearOptions: opts,
                academicYear: matched || state.academicYear || ALL_YEARS_OPT,
                academicYearReady: true,
            });
        } catch (error) {
            console.log('loadAcademicYearList error:', error);
            setState({ academicYearReady: true });
        }
    };

    const report = state.reportData || {};
    const telecallerPerformance = report.telecallerPerformance || {};
    const followUpAnalytics = report.followUpAnalytics || {};
    const admissionPipeline = report.admissionPipeline || {};
    const institutionAdmissions = report.institutionAdmissions || {};

    const periodLabelMap: Record<ReportPeriodKey, string> = {
        today: `Today (${moment().format('DD/MM/YYYY')})`,
        week: 'This Week',
        month: `This Month (${moment().format('MMM YYYY')})`,
        year: `This Year (${moment().format('YYYY')})`,
        custom: 'Custom Range',
    };
    const periodLabel = periodLabelMap[state.period] || 'This Year';

    const rangeLabel = useMemo(() => {
        if (state.period === 'today') {
            const d = moment().format('DD/MM/YYYY');
            return `${d} – ${d}`;
        }
        if (state.period === 'week') {
            return `${moment().startOf('week').format('DD/MM/YYYY')} – ${moment().endOf('week').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'month') {
            return `${moment().startOf('month').format('DD/MM/YYYY')} – ${moment().endOf('month').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'year') {
            return `${moment().startOf('year').format('DD/MM/YYYY')} – ${moment().endOf('year').format('DD/MM/YYYY')}`;
        }
        return `${formatDateShort(state.customFrom, 'DD/MM/YYYY')} – ${formatDateShort(
            state.customTo,
            'DD/MM/YYYY'
        )}`;
    }, [state.period, state.customFrom, state.customTo]);

    const academicYearLabel =
        state.academicYear?.value && state.academicYear.value !== ALL_YEARS_OPT.value
            ? state.academicYear.label
            : 'All Academic Years';

    const scopeLabel =
        state.scopeLabel ||
        telecallerPerformance.telecallerBreakdown?.[0]?.name ||
        'Telecaller';

    // Calling Activity
    const callAttempts = Number(telecallerPerformance.totalCallAttempts ?? 0);
    const successfulContacts = Number(telecallerPerformance.successfulContacts ?? 0);
    const connectRate = Number(
        telecallerPerformance.connectRatePercent ??
            (callAttempts ? Math.round((successfulContacts / callAttempts) * 100) : 0)
    );

    const telecallerBreakdown = asArray(telecallerPerformance.telecallerBreakdown);
    const uniqueStudents = Number(
        telecallerPerformance.uniqueStudents ??
            telecallerPerformance.uniqueStudentsCalled ??
            telecallerBreakdown.reduce((sum: number, row: any) => sum + Number(row?.uniqueStudents ?? 0), 0)
    );

    const callLogRows: CallLogRow[] = useMemo(() => {
        const list = asArray(
            telecallerPerformance.callLog ??
                telecallerPerformance.loggedCalls ??
                report.telecallerCallLog
        );
        return list.map((item: any, idx: number) => {
            const outcome = capitalizeFLetter(item?.outcome || item?.callOutcome || item?.status) || '—';
            const rawDate = item?.date || item?.calledAt || item?.timestamp || item?.createdAt || item?.dateTime || '';
            const parsed = rawDate ? moment(rawDate) : null;
            return {
                id: `tc-log-${item?.id ?? idx}`,
                student: capitalizeFLetter(item?.student || item?.studentName || item?.contactName) || '—',
                date: rawDate && parsed?.isValid() ? parsed.format('YYYY-MM-DD') : String(rawDate || '—'),
                outcome,
                remarks: String(item?.remarks || item?.notes || '—'),
                successful:
                    typeof item?.successful === 'boolean'
                        ? item.successful
                        : typeof item?.isSuccessful === 'boolean'
                            ? item.isSuccessful
                            : isSuccessfulOutcome(outcome),
                rawDate: rawDate && parsed?.isValid() ? parsed.format('YYYY-MM-DD') : '',
            };
        });
    }, [telecallerPerformance.callLog, telecallerPerformance.loggedCalls, report.telecallerCallLog]);

    const callGroups: GroupedBarGroup[] = useMemo(() => {
        const trend = asArray(
            telecallerPerformance.callAttemptsTrend ??
                telecallerPerformance.callsTrend ??
                telecallerPerformance.activityTrend ??
                telecallerPerformance.intervalTrend
        );
        if (trend.length > 0) {
            return trend.map((pt: any) => ({
                label: String(pt?.label || pt?.period || ''),
                values: {
                    attempts: Number(pt?.attempts ?? pt?.callAttempts ?? pt?.totalCallAttempts ?? 0),
                    connected: Number(
                        pt?.connected ?? pt?.successfulContacts ?? pt?.successful ?? 0
                    ),
                },
            }));
        }

        if (callLogRows.some((row) => row.rawDate)) {
            return QUARTERS.map((quarter) => {
                const rows = callLogRows.filter((row) => {
                    if (!row.rawDate) return false;
                    const month = moment(row.rawDate).month();
                    return month >= quarter.startMonth && month <= quarter.endMonth;
                });
                return {
                    label: quarter.label,
                    values: {
                        attempts: rows.length,
                        connected: rows.filter((row) => row.successful).length,
                    },
                };
            });
        }

        return [
            {
                label: periodLabel,
                values: {
                    attempts: callAttempts,
                    connected: successfulContacts,
                },
            },
        ];
    }, [
        telecallerPerformance.callAttemptsTrend,
        telecallerPerformance.callsTrend,
        telecallerPerformance.activityTrend,
        telecallerPerformance.intervalTrend,
        callLogRows,
        periodLabel,
        callAttempts,
        successfulContacts,
    ]);

    const callOutcomeItems: HorizontalBarItem[] = useMemo(() => {
        const list = asArray(telecallerPerformance.callStatusDistribution);
        return list.map((item: any, idx: number) => {
            const label = String(item?.outcome || item?.status || 'Other');
            return {
                id: `tc-outcome-${label}-${idx}`,
                label,
                value: Number(item?.count ?? 0),
                pct: Number(item?.percent ?? 0),
                color:
                    OUTCOME_BAR_COLORS[label.toLowerCase()] ||
                    CHART_PALETTE[idx % CHART_PALETTE.length],
            };
        });
    }, [telecallerPerformance.callStatusDistribution]);

    const paginatedCallLogs = useMemo(() => {
        const start = (state.callLogPage - 1) * state.recordsPerPage;
        return callLogRows.slice(start, start + state.recordsPerPage);
    }, [callLogRows, state.callLogPage, state.recordsPerPage]);

    // Follow-up Performance
    const totalFollowUpTasks = Number(followUpAnalytics.totalFollowUpTasks ?? 0);
    const completedFollowUps = Number(followUpAnalytics.completed ?? 0);
    const dueAndScheduledFollowUps = Number(followUpAnalytics.dueAndScheduled ?? 0);
    const overdueFollowUps = Number(
        followUpAnalytics.overdueFollowUps ?? report.overdueFollowUps ?? 0
    );

    const followUpSlices: DonutSliceItem[] = useMemo(() => {
        const list = asArray(followUpAnalytics.statusDistribution);
        return list.map((s: any, idx: number) => {
            const label = String(s?.status || 'Other');
            return {
                id: `fu-${label}-${idx}`,
                label,
                value: Number(s?.count ?? 0),
                pct: Number(s?.percent ?? 0),
                color:
                    FOLLOWUP_STATUS_COLORS[label.toLowerCase()] ||
                    CHART_PALETTE[idx % CHART_PALETTE.length],
            };
        });
    }, [followUpAnalytics.statusDistribution]);

    const followUpTrendPoints: AreaTrendPoint[] = useMemo(() => {
        const list = asArray(followUpAnalytics.completionRateTrend);
        return list.map((pt: any) => ({
            label: String(pt?.label || ''),
            value: Number(pt?.completionRatePercent ?? pt?.value ?? 0),
        }));
    }, [followUpAnalytics.completionRateTrend]);

    // Enquiry Progress
    const funnelList = asArray(admissionPipeline.conversionFunnel);
    const assignedEnquiries = Number(
        admissionPipeline.totalEnquiries ?? report.totalContacts ?? 0
    );

    const funnelCountFor = (keys: string[]) => {
        const match = funnelList.find((item: any) => {
            const stage = String(item?.stage || '').toLowerCase();
            const label = String(item?.label || '').toLowerCase();
            return keys.some((key) => stage === key || label.includes(key));
        });
        return match ? Number(match?.count ?? 0) : 0;
    };

    const interestedCount = funnelCountFor(['interested']);
    const counsellingFunnelStage = funnelList.find((item: any) => {
        const stage = String(item?.stage || '').toLowerCase();
        const label = String(item?.label || '').toLowerCase();
        return stage === 'counselling' || label.includes('counselling');
    });
    const referredCount = counsellingFunnelStage
        ? Number(counsellingFunnelStage?.count ?? 0)
        : Number(telecallerPerformance.counsellingReferrals ?? 0);
    const appliedCount = Number(
        admissionPipeline.applicationsSubmitted ?? funnelCountFor(['applied'])
    );

    const enquiryFunnelItems: HorizontalBarItem[] = useMemo(() => {
        const preferred: { id: string; label: string; keys: string[]; fallback?: number }[] = [
            { id: 'assigned', label: 'Assigned Enquiries', keys: ['all', 'assigned'], fallback: assignedEnquiries },
            { id: 'contacted', label: 'Contacted+', keys: ['contacted'] },
            { id: 'interested', label: 'Interested+', keys: ['interested'] },
            { id: 'counselling', label: 'Counselling Referred', keys: ['counselling'] },
            { id: 'applied', label: 'Applied', keys: ['applied'] },
        ];

        return preferred.map((step, idx) => {
            const match = funnelList.find((item: any) => {
                const stage = String(item?.stage || '').toLowerCase();
                const label = String(item?.label || '').toLowerCase();
                return step.keys.some((key) => stage === key || label === key || label.startsWith(key));
            });
            const value = match ? Number(match?.count ?? 0) : Number(step.fallback ?? 0);
            const pct = match
                ? Number(match?.percentOfTotal ?? 0)
                : assignedEnquiries
                    ? Math.round((value / assignedEnquiries) * 100)
                    : 0;
            const stageKey = String(match?.stage || step.id).toLowerCase();
            return {
                id: step.id,
                label: step.label,
                value,
                pct,
                stepLabel:
                    idx > 0 && match
                        ? `step ${Number(match?.stepConversionPercent ?? 0)}%`
                        : undefined,
                color: FUNNEL_STAGE_COLORS[stageKey] || CHART_PALETTE[idx % CHART_PALETTE.length],
            };
        });
    }, [funnelList, assignedEnquiries]);

    const institutionSlices: DonutSliceItem[] = useMemo(() => {
        const raw = institutionAdmissions.institutionSummary ?? report.institutionStats ?? [];
        return asArray(raw)
            .filter((item: any) => Number(item?.enquiries ?? 0) > 0)
            .map((item: any, idx: number) => {
            const value = Number(item?.enquiries ?? 0);
            const total = assignedEnquiries || asArray(raw).reduce(
                (sum: number, row: any) => sum + Number(row?.enquiries ?? 0),
                0
            );
            return {
                id: `inst-${String(item?.code || item?.institution || idx)}`,
                label: String(item?.code || item?.institution || item?.fullName || '—'),
                value,
                pct: total ? Math.round((value / total) * 100) : Number(item?.percent ?? 0),
                color: CHART_PALETTE[idx % CHART_PALETTE.length],
            };
        });
    }, [institutionAdmissions.institutionSummary, report.institutionStats, assignedEnquiries]);

    const handleExportSummary = () => {
        const activeMeta = MY_REPORT_TABS.find((t) => t.id === state.activeTab);
        const lines = [
            'My Reports Summary',
            `Tab,${activeMeta?.label || 'Report'}`,
            `Period,${periodLabel}`,
            `Range,${rangeLabel}`,
            `Academic Year,${academicYearLabel}`,
            `Scope,${scopeLabel}`,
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

    const callLogColumns: DataTableColumn<CallLogRow>[] = [
        {
            accessor: 'student',
            title: 'Student',
            render: (row) => <span className="body-text font-semibold text-primary">{row.student}</span>,
        },
        {
            accessor: 'date',
            title: 'Date',
            width: 120,
            render: (row) => (
                <span className="body-text text-primary">
                    {row.date && row.date !== '—' ? formatDisplayDate(row.date) : '—'}
                </span>
            ),
        },
        {
            accessor: 'outcome',
            title: 'Outcome',
            width: 160,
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

    const hasActiveFilters =
        state.period !== 'year';
        // || state.academicYear?.label !== (REPORT_ACADEMIC_YEARS[0]?.label || ALL_YEARS_OPT.label);

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>My Reports - KAHE Admissions CRM</title>
            </Head>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0 flex items-center gap-2">
                        <span>My Reports</span>
                        {state.isLoading && <Loader2 className="h-4 w-4 animate-spin text-green" />}
                    </h1>
                    <p className="page-subtitle m-0">Academic Year {academicYearLabel}</p>
                </div>

                {/* <button type="button" onClick={handleExportSummary} className="btn-action-outline">
                    <Download />
                    <span>Export Report Summary</span>
                </button> */}
            </div>

            <div className="report-period-bar">
                <div className="flex flex-wrap items-center gap-2 body-sub-text text-secondary">
                    <Calendar className="h-4 w-4 shrink-0 text-green" />
                    <span>Selected Reporting Period:</span>
                    <span className="font-bold text-primary">{periodLabel}</span>
                    <span>({rangeLabel})</span>
                    <span>· {academicYearLabel}</span>
                </div>
                <span className="body-sub-text whitespace-nowrap text-secondary">
                    Scope: {scopeLabel}
                </span>
            </div>

            <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-period" style={{ backgroundColor: '#F1F5F3' }}>
                        {PERIOD_PILLS.map((item) => (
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

                    {/* Academic year filter
                    <div className="w-40">
                        <CustomSelect
                            options={state.academicYearOptions}
                            value={state.academicYear}
                            onChange={(opt) => setState({ academicYear: opt || ALL_YEARS_OPT })}
                            isSearchable={false}
                            isClearable={false}
                            bgColor="#f7f9f7"
                        />
                    </div>
                    */}
                </div>

                {hasActiveFilters && (
                    <div className="contacts-filters__active">
                        <span className="contacts-filters__active-label">Active filters:</span>
                        {state.period !== 'year' && (
                            <span className="filter-chip">
                                {state.period === 'custom'
                                    ? `Custom: ${rangeLabel}`
                                    : `Period: ${periodLabel}`}
                                <button type="button" onClick={() => setState({ period: 'year', callLogPage: 1 })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {/* Academic year filter chip
                        {state.academicYear?.label !== (REPORT_ACADEMIC_YEARS[0]?.label || ALL_YEARS_OPT.label) && (
                            <span className="filter-chip">
                                Year: {state.academicYear?.label}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setState({
                                            academicYear:
                                                state.academicYearOptions.find(
                                                    (opt) =>
                                                        opt.label === REPORT_ACADEMIC_YEARS[0]?.label ||
                                                        opt.label.replace('–', '-') ===
                                                            String(REPORT_ACADEMIC_YEARS[0]?.label || '').replace('–', '-')
                                                ) ||
                                                REPORT_ACADEMIC_YEARS[0] ||
                                                ALL_YEARS_OPT,
                                        })
                                    }
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        */}
                        <button
                            type="button"
                            className="contacts-filters__clear"
                            onClick={() =>
                                setState({
                                    period: 'year',
                                    academicYear:
                                        state.academicYearOptions.find(
                                            (opt) =>
                                                opt.label === REPORT_ACADEMIC_YEARS[0]?.label ||
                                                opt.label.replace('–', '-') ===
                                                    String(REPORT_ACADEMIC_YEARS[0]?.label || '').replace('–', '-')
                                        ) ||
                                        REPORT_ACADEMIC_YEARS[0] ||
                                        ALL_YEARS_OPT,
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
                            groups={callGroups}
                            series={[
                                { key: 'attempts', label: 'Attempts', color: '#d1d5db' },
                                { key: 'connected', label: 'Successful', color: '#246b45' },
                            ]}
                        />
                        <ReportHorizontalBars
                            title="My Call Status Breakdown"
                            subtitle="Share of logged outcomes in selected period"
                            items={callOutcomeItems}
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Logged Calls in Period</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive  no-rounded"
                            records={paginatedCallLogs}
                            minHeight={240}
                            columns={callLogColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={callLogRows.length}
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
                            <div className="stat-card-value is-compact">{totalFollowUpTasks}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Completed</span>
                            <div className="stat-card-value is-compact is-success">{completedFollowUps}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Due / Scheduled</span>
                            <div className="stat-card-value is-compact">{dueAndScheduledFollowUps}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Overdue</span>
                            <div className="stat-card-value is-compact is-danger">{overdueFollowUps}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <ReportDonutChart
                            title="My Follow-up Status Mix"
                            subtitle="Open and completed callback tasks on your desk"
                            centerLabel="Tasks"
                            centerValue={String(totalFollowUpTasks)}
                            slices={followUpSlices}
                        />
                        <ReportAreaTrendChart
                            title="My Follow-up Completion Rate"
                            subtitle="Completed share of assigned follow-ups by quarter"
                            points={followUpTrendPoints}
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
                            <div className="stat-card-value is-compact">{assignedEnquiries}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Interested</span>
                            <div className="stat-card-value is-compact is-success">{interestedCount}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Referred to Counselling</span>
                            <div className="stat-card-value is-compact">{referredCount}</div>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Applied</span>
                            <div className="stat-card-value is-compact">{appliedCount}</div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <ReportHorizontalBars
                            title="My Enquiry Progression Funnel"
                            subtitle="Pre-verification enquiry movement for your assigned students"
                            items={enquiryFunnelItems}
                        />
                        <ReportDonutChart
                            title="My Enquiries by Institution"
                            subtitle="Assigned enquiries by preferred Karpagam institution"
                            centerLabel="Enquiries"
                            centerValue={String(assignedEnquiries)}
                            slices={institutionSlices}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateRouter(ReportsPage);
