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
    ReportCurvedLineChart,
    ReportDonutChart,
    ReportGroupedBarChart,
    ReportHorizontalBars,
} from '@/components/KAHE/ReportCharts';
import {
    capitalizeFLetter,
    Dropdown,
    formatDisplayDate,
    getActiveAcademicYearLabel,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import Models from '@/imports/models.import';
import MonthlyCallingReportChart from '@/components/KAHE/MonthlyCallingReportChart';

// =============================================================================
// TYPES & CONSTANTS — Counsellor My Reports (Analytics - Report)
// =============================================================================

type CounsellorReportTab = 'counselling' | 'calling' | 'admission' | 'followup';
type PeriodFilterKey =
    | 'all'
    | 'today'
    | 'week'
    | 'last_week'
    | 'month'
    | 'last_month'
    | 'last_3_months'
    | 'year'
    | 'custom';
type SelectOption = { value: string | number; label: string };

const toOpt = (label: string, value?: string | number): SelectOption => ({
    value: value ?? label,
    label,
});

const ALL_YEARS_OPT = toOpt('All Academic Years', 'All Academic Years');
const ALL_INSTITUTIONS_OPT = toOpt('All Institutions', 'All Institutions');
const ALL_CITIES_OPT = toOpt('All Cities / Districts', 'All Cities');
const ALL_COURSES_OPT = toOpt('All Courses', 'All Courses');
const ALL_STAGES_OPT = toOpt('All Admission Stages', 'All Stages');
const ALL_SOURCES_OPT = toOpt('All Lead Sources', 'All Sources');

const COUNSELLOR_REPORT_TABS: { id: CounsellorReportTab; label: string }[] = [
    { id: 'counselling', label: 'Counselling Activity' },
    { id: 'calling', label: 'Calling Activity' },
    { id: 'admission', label: 'Admission Progress' },
    { id: 'followup', label: 'Follow-up Performance' },
];

type TabFilterVisibility = {
    institution: boolean;
    city: boolean;
    course: boolean;
    stage: boolean;
    source: boolean;
};

const TAB_FILTER_CONFIG: Record<CounsellorReportTab, TabFilterVisibility> = {
    counselling: { institution: true, city: false, course: true, stage: true, source: false },
    calling: { institution: true, city: false, course: false, stage: true, source: false },
    admission: { institution: true, city: true, course: true, stage: true, source: true },
    followup: { institution: true, city: false, course: false, stage: true, source: false },
};

const PERIOD_PILLS: { id: PeriodFilterKey; label: string; preset?: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today', preset: 'today' },
    { id: 'week', label: 'This Week', preset: 'this_week' },
    { id: 'last_week', label: 'Last Week', preset: 'last_week' },
    { id: 'month', label: 'This Month', preset: 'this_month' },
    { id: 'last_month', label: 'Last Month', preset: 'last_month' },
    { id: 'last_3_months', label: 'Last 3 Months', preset: 'last_3_months' },
    { id: 'year', label: 'This Year', preset: 'this_year' },
];

const CHART_PALETTE = [
    '#246b45',
    '#db6810',
    '#0f5684',
    '#6d0792',
    '#64748b',
    '#b91c1c',
    '#fee32a',
    '#408f65',
    '#0f766e',
    '#15803d',
    '#475569',
];

const FUNNEL_STAGE_COLORS: Record<string, string> = {
    all: '#246b45',
    new: '#0f5684',
    contacted: '#246b45',
    interested: '#db6810',
    'follow up': '#6d0792',
    counselling: '#408f65',
    'admission process': '#63a983',
    applied: '#63a983',
    admitted: '#14532d',
};

const OUTCOME_BAR_COLORS: Record<string, string> = {
    interested: '#246b45',
    callback: '#0f5684',
    'call back': '#0f5684',
    'counselling needed': '#408f65',
    busy: '#db6810',
    'no answer': '#64748b',
    'not interested': '#b91c1c',
    'wrong number': '#6d0792',
};

const FOLLOWUP_STATUS_COLORS: Record<string, string> = {
    scheduled: '#246b45',
    'due today': '#db6810',
    upcoming: '#0f5684',
    overdue: '#b91c1c',
    completed: '#15803d',
};

const stagePillClass = (stage: string) => {
    const normalized = String(stage || '').toLowerCase();
    if (normalized === 'admitted') return 'btn-sm-solid !py-0.5 !px-2.5 !text-[12px] cursor-default';
    if (normalized === 'interested' || normalized === 'applied') return 'badge-soft-green';
    if (normalized === 'counselling') return 'badge-stage-warning badge-stage-warning--compact';
    return 'lead-source-badge';
};

const outcomeTextClass = (outcome: string) => {
    const lower = String(outcome || '').toLowerCase();
    if (lower === 'interested' || lower === 'callback') return 'text-dgreen font-semibold';
    return 'text-secondary font-semibold';
};

const formatDateShort = (date: Date | null, fallback: string) => {
    if (!date) return fallback;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}/${date.getFullYear()}`;
};

const shortBarName = (name: string) => {
    const clean = String(name || '').trim();
    if (!clean) return '—';
    return clean.length > 16 ? `${clean.slice(0, 15)}…` : clean;
};

interface StageSnapshotRow {
    id: string;
    stage: string;
    students: number;
    share: string;
    topCity: string;
}

interface CounsellorCallLogRow {
    id: string;
    recordNumber: string;
    student: string;
    counsellor: string;
    dateTime: string;
    outcome: string;
    remarks: string;
}

interface InstitutionSummaryRow {
    id: string;
    institution: string;
    code: string;
    enquiries: number;
    counselling: number;
    appliedPlus: number;
    admitted: number;
    conversion: string;
}

interface StaffComplianceRow {
    id: string;
    staff: string;
    roleTag: string;
    totalTasks: number;
    completed: number;
    dueScheduled: number;
    overdue: number;
}

// =============================================================================
// PAGE
// =============================================================================

const CounsellorAnalyticsReportPage = () => {
    const [state, setState] = useSetState({
        activeTab: 'counselling' as CounsellorReportTab,
        period: 'all' as PeriodFilterKey,
        customFrom: moment().startOf('year').toDate() as Date | null,
        customTo: moment().endOf('year').toDate() as Date | null,

        academicYear: ALL_YEARS_OPT as SelectOption | null,
        institution: ALL_INSTITUTIONS_OPT as SelectOption | null,
        city: ALL_CITIES_OPT as SelectOption | null,
        course: ALL_COURSES_OPT as SelectOption | null,
        stage: ALL_STAGES_OPT as SelectOption | null,
        source: ALL_SOURCES_OPT as SelectOption | null,

        academicYearOptions: [ALL_YEARS_OPT] as SelectOption[],
        institutionOptions: [ALL_INSTITUTIONS_OPT] as SelectOption[],
        institutionPage: 1,
        institutionHasNext: null as any,
        institutionLoading: false,

        cityOptions: [ALL_CITIES_OPT] as SelectOption[],
        cityPage: 1,
        cityHasNext: null as any,
        cityLoading: false,

        courseOptions: [ALL_COURSES_OPT] as SelectOption[],
        coursePage: 1,
        courseHasNext: null as any,
        courseLoading: false,

        stageOptions: [ALL_STAGES_OPT] as SelectOption[],
        stagePage: 1,
        stageHasNext: null as any,
        stageLoading: false,

        sourceOptions: [ALL_SOURCES_OPT] as SelectOption[],
        sourcePage: 1,
        sourceHasNext: null as any,
        sourceLoading: false,

        reportData: null as any,
        isLoading: false,
        counsellorScope: '',
        counsellorUserId: '',
        userReady: false,
        callsPage: 1,
    });

    const isInitialLoad = useRef(true);
    const prevDeps = useRef<string | null>(null);

    const activeFilterConfig = TAB_FILTER_CONFIG[state.activeTab] || TAB_FILTER_CONFIG.counselling;

    const filterDeps = useMemo(
        () => ({
            activeTab: state.activeTab,
            period: state.period,
            customFrom: state.customFrom ? moment(state.customFrom).format('YYYY-MM-DD') : null,
            customTo: state.customTo ? moment(state.customTo).format('YYYY-MM-DD') : null,
            academicYear: state.academicYear?.value ?? null,
            institution: activeFilterConfig.institution ? state.institution?.value ?? null : null,
            city: activeFilterConfig.city ? state.city?.value ?? null : null,
            course: activeFilterConfig.course ? state.course?.value ?? null : null,
            stage: activeFilterConfig.stage ? state.stage?.value ?? null : null,
            source: activeFilterConfig.source ? state.source?.value ?? null : null,
            counsellorUserId: state.counsellorUserId,
            userReady: state.userReady,
        }),
        [
            state.activeTab,
            state.period,
            state.customFrom,
            state.customTo,
            state.academicYear,
            state.institution,
            state.city,
            state.course,
            state.stage,
            state.source,
            activeFilterConfig.institution,
            activeFilterConfig.city,
            activeFilterConfig.course,
            activeFilterConfig.stage,
            activeFilterConfig.source,
            state.counsellorUserId,
            state.userReady,
        ]
    );

    const buildReportParams = () => {
        const body: Record<string, any> = {};
        const cfg = TAB_FILTER_CONFIG[state.activeTab] || TAB_FILTER_CONFIG.counselling;

        if (state.counsellorUserId) {
            body.staff_id = state.counsellorUserId;
        }

        if (state.period && state.period !== 'all') {
            if (state.period === 'custom') {
                body.date_preset = 'custom';
                if (state.customFrom) body.date_from = moment(state.customFrom).format('YYYY-MM-DD');
                if (state.customTo) body.date_to = moment(state.customTo).format('YYYY-MM-DD');
            } else {
                const pill = PERIOD_PILLS.find((p) => p.id === state.period);
                if (pill?.preset) body.date_preset = pill.preset;
            }
        }

        // Academic year filter is hidden on this page.
        // if (state.academicYear?.value && state.academicYear.value !== ALL_YEARS_OPT.value) {
        //     body.academic_year_id = state.academicYear.value;
        //     body.academic_year = state.academicYear.label;
        // }
        if (cfg.institution && state.institution?.value && state.institution.value !== ALL_INSTITUTIONS_OPT.value) {
            body.institution_id = state.institution.value;
        }
        if (cfg.city && state.city?.value && state.city.value !== ALL_CITIES_OPT.value) {
            body.city_id = state.city.value;
        }
        if (cfg.course && state.course?.value && state.course.value !== ALL_COURSES_OPT.value) {
            body.course_id = state.course.value;
        }
        if (cfg.stage && state.stage?.value && state.stage.value !== ALL_STAGES_OPT.value) {
            body.stage_id = state.stage.value;
        }
        if (cfg.source && state.source?.value && state.source.value !== ALL_SOURCES_OPT.value) {
            body.source_id = state.source.value;
        }

        return body;
    };

    const fetchReports = async () => {
        try {
            setState({ isLoading: true });
            const res: any = await Models.report.reports(buildReportParams());
            const payload = res?.data ?? {};
            setState({
                reportData: payload,
                isLoading: false,
                callsPage: 1,
            });
        } catch (error) {
            console.log('fetchReports error:', error);
            setState({ isLoading: false });
        }
    };

    useEffect(() => {
        if (!state.userReady) return;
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

    useEffect(() => {
        if (typeof window !== 'undefined') {
            try {
                const raw = localStorage.getItem('crmUser');
                if (raw) {
                    const parsed = JSON.parse(raw);
                    const userId = parsed?.id ?? parsed?.user_id ?? parsed?.userId ?? parsed?.staff_id ?? parsed?.staffId ?? '';
                    const name =
                        parsed?.name ||
                        [parsed?.first_name, parsed?.last_name].filter(Boolean).join(' ') ||
                        parsed?.username ||
                        '';
                    setState({
                        counsellorScope: name ? String(name) : '',
                        counsellorUserId: userId ? String(userId) : '',
                        userReady: true,
                    });
                } else {
                    setState({ userReady: true });
                }
            } catch {
                // ignore storage parse issues
                setState({ userReady: true });
            }
        } else {
            setState({ userReady: true });
        }
        loadAcademicYearList();
        loadInstitutionList();
        loadCityList();
        loadCourseList();
        loadStageList();
        loadSourceList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadAcademicYearList = async () => {
        try {
            const res: any = await Models.masters.academic_year_list(1);
            const list = res?.data ?? res?.results ?? [];
            const opts: SelectOption[] = [
                ALL_YEARS_OPT,
                ...(Array.isArray(list) ? list : [])
                    .map((y: any) => ({
                        value: y?.id ?? y?.label ?? y?.name ?? '',
                        label: String(y?.label || y?.name || '').trim(),
                    }))
                    .filter((o) => o.label),
            ];
            setState({ academicYearOptions: opts });
        } catch (error) {
            console.log('loadAcademicYearList error:', error);
        }
    };

    const loadInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? res?.results ?? [];
            setState({
                institutionOptions: [ALL_INSTITUTIONS_OPT, ...Dropdown(list, 'name')],
                institutionPage: 1,
                institutionHasNext: res?.meta?.next || null,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.log('loadInstitutionList error:', error);
        }
    };

    const loadMoreInstitutionList = async () => {
        if (!state.institutionHasNext || state.institutionLoading) return;
        try {
            setState({ institutionLoading: true });
            const nextPage = (state.institutionPage || 1) + 1;
            const res: any = await Models.masters.institute_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            setState({
                institutionOptions: [...state.institutionOptions, ...Dropdown(list, 'name')],
                institutionPage: nextPage,
                institutionHasNext: res?.meta?.next || null,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.log('loadMoreInstitutionList error:', error);
        }
    };

    const loadCityList = async () => {
        try {
            setState({ cityLoading: true });
            const res: any = await Models.masters.city_list(1);
            const list = res?.data ?? res?.results ?? [];
            setState({
                cityOptions: [ALL_CITIES_OPT, ...Dropdown(list, 'name')],
                cityPage: 1,
                cityHasNext: res?.meta?.next || null,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadCityList error:', error);
        }
    };

    const loadMoreCityList = async () => {
        if (!state.cityHasNext || state.cityLoading) return;
        try {
            setState({ cityLoading: true });
            const nextPage = (state.cityPage || 1) + 1;
            const res: any = await Models.masters.city_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            setState({
                cityOptions: [...state.cityOptions, ...Dropdown(list, 'name')],
                cityPage: nextPage,
                cityHasNext: res?.meta?.next || null,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadMoreCityList error:', error);
        }
    };

    const loadCourseList = async (institutionId?: string | number | null) => {
        try {
            setState({ courseLoading: true });
            const body =
                institutionId && institutionId !== ALL_INSTITUTIONS_OPT.value
                    ? { institution_id: institutionId }
                    : undefined;
            const res: any = await Models.masters.course_list(1, body);
            const list = res?.data ?? res?.results ?? [];
            setState({
                courseOptions: [ALL_COURSES_OPT, ...Dropdown(list, 'courseName')],
                coursePage: 1,
                courseHasNext: res?.meta?.next || null,
                courseLoading: false,
            });
        } catch (error) {
            setState({ courseLoading: false });
            console.log('loadCourseList error:', error);
        }
    };

    const loadMoreCourseList = async () => {
        if (!state.courseHasNext || state.courseLoading) return;
        try {
            setState({ courseLoading: true });
            const nextPage = (state.coursePage || 1) + 1;
            const institutionId = state.institution?.value;
            const body =
                institutionId && institutionId !== ALL_INSTITUTIONS_OPT.value
                    ? { institution_id: institutionId }
                    : undefined;
            const res: any = await Models.masters.course_list(nextPage, body);
            const list = res?.data ?? res?.results ?? [];
            setState({
                courseOptions: [...state.courseOptions, ...Dropdown(list, 'courseName')],
                coursePage: nextPage,
                courseHasNext: res?.meta?.next || null,
                courseLoading: false,
            });
        } catch (error) {
            setState({ courseLoading: false });
            console.log('loadMoreCourseList error:', error);
        }
    };

    const loadStageList = async () => {
        try {
            setState({ stageLoading: true });
            const res: any = await Models.masters.stage_list(1);
            const list = res?.data ?? res?.results ?? [];
            setState({
                stageOptions: [ALL_STAGES_OPT, ...Dropdown(list, 'name')],
                stagePage: 1,
                stageHasNext: res?.meta?.next || null,
                stageLoading: false,
            });
        } catch (error) {
            setState({ stageLoading: false });
            console.log('loadStageList error:', error);
        }
    };

    const loadMoreStageList = async () => {
        if (!state.stageHasNext || state.stageLoading) return;
        try {
            setState({ stageLoading: true });
            const nextPage = (state.stagePage || 1) + 1;
            const res: any = await Models.masters.stage_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            setState({
                stageOptions: [...state.stageOptions, ...Dropdown(list, 'name')],
                stagePage: nextPage,
                stageHasNext: res?.meta?.next || null,
                stageLoading: false,
            });
        } catch (error) {
            setState({ stageLoading: false });
            console.log('loadMoreStageList error:', error);
        }
    };

    const loadSourceList = async () => {
        try {
            setState({ sourceLoading: true });
            const res: any = await Models.masters.source_list(1);
            const list = res?.data ?? res?.results ?? [];
            setState({
                sourceOptions: [ALL_SOURCES_OPT, ...Dropdown(list, 'name')],
                sourcePage: 1,
                sourceHasNext: res?.meta?.next || null,
                sourceLoading: false,
            });
        } catch (error) {
            setState({ sourceLoading: false });
            console.log('loadSourceList error:', error);
        }
    };

    const loadMoreSourceList = async () => {
        if (!state.sourceHasNext || state.sourceLoading) return;
        try {
            setState({ sourceLoading: true });
            const nextPage = (state.sourcePage || 1) + 1;
            const res: any = await Models.masters.source_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            setState({
                sourceOptions: [...state.sourceOptions, ...Dropdown(list, 'name')],
                sourcePage: nextPage,
                sourceHasNext: res?.meta?.next || null,
                sourceLoading: false,
            });
        } catch (error) {
            setState({ sourceLoading: false });
            console.log('loadMoreSourceList error:', error);
        }
    };

    // =========================================================================
    // DERIVED METRICS & CHARTS (from reportData)
    // =========================================================================
    const report = state.reportData || {};
    const activeAcademicLabel =
        state.academicYear?.value && state.academicYear.value !== ALL_YEARS_OPT.value
            ? state.academicYear.label
            : getActiveAcademicYearLabel() || 'All Academic Years';

    const periodLabelMap: Record<PeriodFilterKey, string> = {
        all: 'All Time',
        today: `Today (${moment().format('DD/MM/YYYY')})`,
        week: 'This Week',
        last_week: 'Last Week',
        month: `This Month (${moment().format('MMM YYYY')})`,
        last_month: `Last Month (${moment().subtract(1, 'month').format('MMM YYYY')})`,
        last_3_months: 'Last 3 Months',
        year: `This Year (${moment().format('YYYY')})`,
        custom: 'Custom Range',
    };

    const rangeLabel = useMemo(() => {
        if (state.period === 'today') {
            const d = moment().format('DD/MM/YYYY');
            return `${d} – ${d}`;
        }
        if (state.period === 'week') {
            return `${moment().startOf('week').format('DD/MM/YYYY')} – ${moment().endOf('week').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'last_week') {
            return `${moment().subtract(1, 'week').startOf('week').format('DD/MM/YYYY')} – ${moment().subtract(1, 'week').endOf('week').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'month') {
            return `${moment().startOf('month').format('DD/MM/YYYY')} – ${moment().endOf('month').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'last_month') {
            return `${moment().subtract(1, 'month').startOf('month').format('DD/MM/YYYY')} – ${moment().subtract(1, 'month').endOf('month').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'last_3_months') {
            return `${moment().subtract(3, 'months').startOf('day').format('DD/MM/YYYY')} – ${moment().endOf('day').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'year') {
            return `${moment().startOf('year').format('DD/MM/YYYY')} – ${moment().endOf('year').format('DD/MM/YYYY')}`;
        }
        if (state.period === 'custom') {
            return `${formatDateShort(state.customFrom, 'DD/MM/YYYY')} – ${formatDateShort(
                state.customTo,
                'DD/MM/YYYY'
            )}`;
        }
        return 'Complete Dataset';
    }, [state.period, state.customFrom, state.customTo]);

    const periodLabel = periodLabelMap[state.period as PeriodFilterKey] || 'All Time';

    const admissionPipeline = report.admissionPipeline || {};
    const counsellorActivity = report.counsellorActivity || {};
    const followUpAnalytics = report.followUpAnalytics || {};
    const institutionAdmissions = report.institutionAdmissions || {};
    const counsellorBreakdownList = Array.isArray(counsellorActivity.counsellorBreakdown)
        ? counsellorActivity.counsellorBreakdown
        : [];
    const counsellorRow = counsellorBreakdownList[0] || {};

    const scopeLabel = String(counsellorRow.name ?? state.counsellorScope ?? '');

    // Tab 1: Counselling Activity
    const myCounsellingCases = Number(counsellorRow.assignedCases ?? 0);
    const counsellingCompleted = Number(counsellorActivity.counsellingCompleted ?? 0);
    const monthlyCallingReport = useMemo(
        () =>
            Array.isArray(report.monthlyCallingReport)
                ? report.monthlyCallingReport
                : Array.isArray(counsellorActivity.monthlyCallingReport)
                  ? counsellorActivity.monthlyCallingReport
                  : [],
        [report.monthlyCallingReport, counsellorActivity.monthlyCallingReport]
    );

    const reportDateBounds = useMemo(() => {
        if (state.period === 'today') return { from: moment().startOf('day').toDate(), to: moment().endOf('day').toDate() };
        if (state.period === 'week') return { from: moment().startOf('week').toDate(), to: moment().endOf('week').toDate() };
        if (state.period === 'last_week') {
            return {
                from: moment().subtract(1, 'week').startOf('week').toDate(),
                to: moment().subtract(1, 'week').endOf('week').toDate(),
            };
        }
        if (state.period === 'month') return { from: moment().startOf('month').toDate(), to: moment().endOf('month').toDate() };
        if (state.period === 'last_month') {
            return {
                from: moment().subtract(1, 'month').startOf('month').toDate(),
                to: moment().subtract(1, 'month').endOf('month').toDate(),
            };
        }
        if (state.period === 'last_3_months') {
            return { from: moment().subtract(3, 'months').startOf('day').toDate(), to: moment().endOf('day').toDate() };
        }
        if (state.period === 'year') return { from: moment().startOf('year').toDate(), to: moment().endOf('year').toDate() };
        if (state.period === 'custom') {
            return {
                from: state.customFrom ? moment(state.customFrom).toDate() : null,
                to: state.customTo ? moment(state.customTo).toDate() : null,
            };
        }
        return { from: null, to: null };
    }, [state.period, state.customFrom, state.customTo]);

    const counsellorCallsMade = Number(
        report.contactCounts
    );
    const counsellorPendingFollowUps = Number(counsellorActivity.pendingFollowUps ?? 0);

    const enquirySourcesSlices: DonutSliceItem[] = useMemo(() => {
        const list = Array.isArray(admissionPipeline.enquirySources)
            ? admissionPipeline.enquirySources
            : [];
        return list.map((s: any, idx: number) => ({
            id: `${String(s.source)}-${idx}`,
            label: String(s.source),
            value: Number(s.count),
            pct: Number(s.percent),
            color: CHART_PALETTE[idx % CHART_PALETTE.length],
        }));
    }, [admissionPipeline.enquirySources]);

    const enquirySourcesTotal = Number(admissionPipeline.totalEnquiries ?? 0);

    const topRequestedCourseItems: HorizontalBarItem[] = useMemo(() => {
        const list = Array.isArray(institutionAdmissions.topRequestedCourses)
            ? institutionAdmissions.topRequestedCourses
            : [];
        return list.map((c: any, idx: number) => ({
            id: `course-${String(c.course)}-${idx}`,
            label: String(c.course),
            value: Number(c.count),
            pct: Number(c.percent),
            color: CHART_PALETTE[idx % CHART_PALETTE.length],
        }));
    }, [institutionAdmissions.topRequestedCourses]);

    const stageSnapshotRows: StageSnapshotRow[] = useMemo(() => {
        const list = Array.isArray(admissionPipeline.currentStageSnapshot)
            ? admissionPipeline.currentStageSnapshot
            : [];
        return list.map((row: any) => ({
            id: `snap-${String(row.stage)}`,
            stage: String(row.stage),
            students: Number(row.students),
            share: `${Number(row.sharePercent)}%`,
            topCity: String(row.topCity),
        }));
    }, [admissionPipeline.currentStageSnapshot]);

    // Tab 2: Calling Activity
    const counsellorStudentsContacted = Number(counsellorActivity.studentsContacted ?? 0);
    const counsellorUniqueStudents = Number(counsellorActivity.uniqueStudents ?? 0);
    const counsellorConnectRate = Number(counsellorActivity.connectRatePercent ?? 0);

    const counsellorCallGroups: GroupedBarGroup[] = useMemo(
        () =>
            counsellorBreakdownList.map((c: any) => ({
                label: shortBarName(c.name),
                values: {
                    callsMade: Number(c.callsMade),
                    studentsContacted: Number(c.studentsContacted),
                },
            })),
        [counsellorBreakdownList]
    );

    const counsellorOutcomeItems: HorizontalBarItem[] = useMemo(() => {
        const list = Array.isArray(counsellorActivity.callStatusDistribution)
            ? counsellorActivity.callStatusDistribution
            : [];
        return list.map((item: any, idx: number) => ({
            id: `cns-outcome-${item.outcome}-${idx}`,
            label: String(item.outcome),
            value: Number(item.count),
            pct: Number(item.percent),
            color:
                OUTCOME_BAR_COLORS[String(item.outcome).toLowerCase()] ||
                CHART_PALETTE[idx % CHART_PALETTE.length],
        }));
    }, [counsellorActivity.callStatusDistribution]);

    const loggedCallRows: CounsellorCallLogRow[] = useMemo(() => {
        const list = Array.isArray(counsellorActivity.callLog) ? counsellorActivity.callLog : [];
        return list.map((item: any) => ({
            id: `cns-log-${item.id}`,
            recordNumber: String(item.enquiryId),
            student: capitalizeFLetter(String(item.studentName)),
            counsellor: String(item.counsellorName),
            dateTime: String(item.dateTime),
            outcome: capitalizeFLetter(String(item.outcome)),
            remarks: String(item.remarks || '—'),
        }));
    }, [counsellorActivity.callLog]);

    const callsPageSize = 5;
    const paginatedCalls = useMemo(() => {
        const start = (state.callsPage - 1) * callsPageSize;
        return loggedCallRows.slice(start, start + callsPageSize);
    }, [loggedCallRows, state.callsPage]);

    // Tab 3: Admission Progress
    const totalEnquiries = Number(admissionPipeline.totalEnquiries ?? 0);
    const outreachReachPercent = Number(admissionPipeline.outreachReachPercent ?? 0);
    const applicationsSubmitted = Number(admissionPipeline.applicationsSubmitted ?? 0);
    const verifiedAdmitted = Number(admissionPipeline.verifiedAdmitted ?? 0);
    const enquiryToAdmissionPercent = Number(admissionPipeline.enquiryToAdmissionPercent ?? 0);

    const admissionFunnelItems: HorizontalBarItem[] = useMemo(() => {
        const list = Array.isArray(admissionPipeline.conversionFunnel)
            ? admissionPipeline.conversionFunnel
            : [];
        return list.map((item: any, idx: number) => {
            const stageKey = String(item.stage).toLowerCase();
            return {
                id: `${stageKey}-${idx}`,
                label: String(item.label),
                subLabel: stageKey === 'admitted' ? 'Admin verified' : undefined,
                value: Number(item.count),
                pct: Number(item.percentOfTotal),
                stepLabel: stageKey !== 'all' ? `step ${Number(item.stepConversionPercent)}%` : undefined,
                color: FUNNEL_STAGE_COLORS[stageKey] || CHART_PALETTE[idx % CHART_PALETTE.length],
            };
        });
    }, [admissionPipeline.conversionFunnel]);

    const institutionSummaryRows: InstitutionSummaryRow[] = useMemo(() => {
        const list = Array.isArray(institutionAdmissions.institutionSummary)
            ? institutionAdmissions.institutionSummary
            : [];
        return list.map((item: any, idx: number) => ({
            id: `inst-${String(item.code)}-${idx}`,
            institution: String(item.fullName),
            code: String(item.code),
            enquiries: Number(item.enquiries),
            counselling: Number(item.counselling),
            appliedPlus: Number(item.appliedPlus),
            admitted: Number(item.admitted),
            conversion: `${Number(item.conversionRate)}%`,
        }));
    }, [institutionAdmissions.institutionSummary]);

    const institutionBarGroups: GroupedBarGroup[] = useMemo(
        () =>
            institutionSummaryRows.map((inst) => ({
                label: shortBarName(inst.code),
                values: {
                    enquiries: inst.enquiries,
                    applied: inst.appliedPlus,
                    admitted: inst.admitted,
                },
            })),
        [institutionSummaryRows]
    );

    // Tab 4: Follow-up Performance
    const totalFollowUpTasks = Number(followUpAnalytics.totalFollowUpTasks ?? 0);
    const completedFollowUps = Number(followUpAnalytics.completed ?? 0);
    const completionRatePercent = Number(followUpAnalytics.completionRatePercent ?? 0);
    const dueAndScheduledFollowUps = Number(followUpAnalytics.dueAndScheduled ?? 0);
    const overdueFollowUps = Number(followUpAnalytics.overdueFollowUps ?? 0);
    const dueTodayFollowUps = Number(followUpAnalytics.dueToday ?? 0);

    const followUpStatusSlices: DonutSliceItem[] = useMemo(() => {
        const list = Array.isArray(followUpAnalytics.statusDistribution)
            ? followUpAnalytics.statusDistribution
            : [];
        return list.map((s: any, idx: number) => ({
            id: `flw-st-${s.status}-${idx}`,
            label: String(s.status),
            value: Number(s.count),
            pct: Number(s.percent),
            color:
                FOLLOWUP_STATUS_COLORS[String(s.status).toLowerCase()] ||
                CHART_PALETTE[idx % CHART_PALETTE.length],
        }));
    }, [followUpAnalytics.statusDistribution]);

    const followUpTrendPoints: AreaTrendPoint[] = useMemo(() => {
        const list = Array.isArray(followUpAnalytics.completionRateTrend)
            ? followUpAnalytics.completionRateTrend
            : [];
        return list.map((pt: any) => ({
            label: String(pt.label),
            value: Number(pt.completionRatePercent),
        }));
    }, [followUpAnalytics.completionRateTrend]);

    const staffComplianceRows: StaffComplianceRow[] = useMemo(() => {
        const list = Array.isArray(followUpAnalytics.staffCompliance)
            ? followUpAnalytics.staffCompliance
            : [];
        return list.map((s: any) => ({
            id: `comp-${s.staffId}`,
            staff: String(s.name),
            roleTag: capitalizeFLetter(s.role),
            totalTasks: Number(s.totalTasks),
            completed: Number(s.completed),
            dueScheduled: Number(s.dueOrScheduled),
            overdue: Number(s.overdue),
        }));
    }, [followUpAnalytics.staffCompliance]);

    const hasActiveFilters =
        state.period !== 'all' ||
        // state.academicYear?.value !== ALL_YEARS_OPT.value ||
        (activeFilterConfig.institution &&
            state.institution?.value !== ALL_INSTITUTIONS_OPT.value) ||
        (activeFilterConfig.city && state.city?.value !== ALL_CITIES_OPT.value) ||
        (activeFilterConfig.course && state.course?.value !== ALL_COURSES_OPT.value) ||
        (activeFilterConfig.stage && state.stage?.value !== ALL_STAGES_OPT.value) ||
        (activeFilterConfig.source && state.source?.value !== ALL_SOURCES_OPT.value);

    const handleExportSummary = () => {
        const activeMeta = COUNSELLOR_REPORT_TABS.find((t) => t.id === state.activeTab);
        const csvLines = [
            `Report,${activeMeta?.label || 'Counselling Activity'}`,
            `Academic Year,${activeAcademicLabel}`,
            `Reporting Period,${periodLabel} (${rangeLabel})`,
            `Scope,${scopeLabel}`,
            `Total Cases,${myCounsellingCases}`,
            `Calls Made,${counsellorCallsMade}`,
            `Students Contacted,${counsellorStudentsContacted}`,
            `Pending Follow-ups,${counsellorPendingFollowUps}`,
            `Follow-up Tasks,${totalFollowUpTasks}`,
            `Follow-up Completed,${completedFollowUps} (${completionRatePercent}%)`,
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

    const snapshotColumns: DataTableColumn<StageSnapshotRow>[] = [
        {
            accessor: 'stage',
            title: 'Admission Stage',
            render: (row) => <span className={stagePillClass(row.stage)}>{row.stage}</span>,
        },
        {
            accessor: 'students',
            title: 'Students',
            render: (row) => <span className="body-text font-bold text-primary">{row.students}</span>,
        },
        {
            accessor: 'share',
            title: 'Share %',
            render: (row) => <span className="body-sub-text text-secondary">{row.share}</span>,
        },
        {
            accessor: 'topCity',
            title: 'Top City / District',
            render: (row) => <span className="body-sub-text text-primary">{row.topCity}</span>,
        },
    ];

    const callColumns: DataTableColumn<CounsellorCallLogRow>[] = [
        {
            accessor: 'recordNumber',
            title: 'Enquiry ID',
            render: (row) => (
                <span className="body-sub-text font-semibold text-dgreen">{row.recordNumber}</span>
            ),
        },
        {
            accessor: 'student',
            title: 'Student',
            render: (row) => <span className="body-text font-semibold text-primary">{row.student}</span>,
        },
        {
            accessor: 'counsellor',
            title: 'Counsellor',
            render: (row) => <span className="body-sub-text text-primary">{row.counsellor}</span>,
        },
        {
            accessor: 'dateTime',
            title: 'Date & Time',
            render: (row) => <span className="body-sub-text text-primary">{row.dateTime}</span>,
        },
        {
            accessor: 'outcome',
            title: 'Call Status',
            render: (row) => <span className={`body-sub-text ${outcomeTextClass(row.outcome)}`}>{row.outcome}</span>,
        },
        {
            accessor: 'remarks',
            title: 'Remarks',
            render: (row) => (
                <span className="body-sub-text text-secondary line-clamp-2">{row.remarks}</span>
            ),
        },
    ];

    const institutionSummaryColumns: DataTableColumn<InstitutionSummaryRow>[] = [
        {
            accessor: 'institution',
            title: 'Institution',
            render: (row) => (
                <div>
                    <div className="body-text font-semibold text-primary">{row.institution}</div>
                    {row.code && row.code !== row.institution && (
                        <div className="body-sub-text text-secondary">{row.code}</div>
                    )}
                </div>
            ),
        },
        {
            accessor: 'enquiries',
            title: 'Enquiries',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-primary">{row.enquiries}</span>,
        },
        {
            accessor: 'counselling',
            title: 'Counselling',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-primary">{row.counselling}</span>,
        },
        {
            accessor: 'appliedPlus',
            title: 'Applied+',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-primary">{row.appliedPlus}</span>,
        },
        {
            accessor: 'admitted',
            title: 'Admitted',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text font-semibold text-dgreen">{row.admitted}</span>,
        },
        {
            accessor: 'conversion',
            title: 'Conversion',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-secondary">{row.conversion}</span>,
        },
    ];

    const staffComplianceColumns: DataTableColumn<StaffComplianceRow>[] = [
        {
            accessor: 'staff',
            title: 'Staff Member',
            render: (row) => <span className="body-text font-semibold text-primary">{row.staff}</span>,
        },
        {
            accessor: 'roleTag',
            title: 'Role',
            render: (row) => <span className="lead-source-badge">{row.roleTag}</span>,
        },
        {
            accessor: 'totalTasks',
            title: 'Total Tasks',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-primary">{row.totalTasks}</span>,
        },
        {
            accessor: 'completed',
            title: 'Completed',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text font-semibold text-dgreen">{row.completed}</span>,
        },
        {
            accessor: 'dueScheduled',
            title: 'Scheduled',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-primary">{row.dueScheduled}</span>,
        },
        {
            accessor: 'overdue',
            title: 'Overdue',
            textAlignment: 'right',
            render: (row) => (
                <span className={`body-sub-text font-semibold ${row.overdue > 0 ? 'text-[#dc2626]' : 'text-secondary'}`}>
                    {row.overdue}
                </span>
            ),
        },
    ];

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>My Reports · Counsellor CRM</title>
            </Head>

            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0">My Reports</h1>
                    <p className="page-subtitle m-0">Academic Year {activeAcademicLabel}</p>
                </div>

                {/* <div className="flex items-center gap-2">
                    {state.isLoading && <Loader2 className="w-4 h-4 animate-spin text-green" />}
                    <button type="button" onClick={handleExportSummary} className="btn-modal-outline">
                        <Download />
                        <span>Export Report Summary</span>
                    </button>
                </div> */}
            </div>

            {/* Period strip */}
            <div className="report-period-bar">
                <div className="flex flex-wrap items-center gap-2 body-sub-text text-secondary">
                    <Calendar className="w-4 h-4 text-green shrink-0" />
                    <span>Selected Reporting Period:</span>
                    <span className="font-bold text-primary">{periodLabel}</span>
                    <span>({rangeLabel})</span>
                </div>
                <span className="body-sub-text text-secondary whitespace-nowrap">
                    Scope: {scopeLabel}
                </span>
            </div>

            {/* Filters Toolbar */}
            <div className="contacts-filters">
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-period">
                        {PERIOD_PILLS.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setState({ period: item.id, callsPage: 1 })}
                                className={`contacts-period__btn ${state.period === item.id ? 'is-active' : ''}`}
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

                    {/* Academic year filter
                    <div className="w-40">
                        <CustomSelect
                            options={state.academicYearOptions}
                            value={state.academicYear}
                            onChange={(opt) => setState({ academicYear: opt || ALL_YEARS_OPT })}
                            isSearchable={false}
                            isClearable={false}
                        />
                    </div>
                    */}

                    {activeFilterConfig.institution && (
                        <div className="w-48">
                            <CustomSelect
                                options={state.institutionOptions}
                                value={state.institution}
                                onChange={(opt) => {
                                    const nextInstitution = opt || ALL_INSTITUTIONS_OPT;
                                    setState({
                                        institution: nextInstitution,
                                        course: ALL_COURSES_OPT,
                                    });
                                    loadCourseList(nextInstitution.value);
                                }}
                                loadMore={loadMoreInstitutionList}
                                loading={state.institutionLoading}
                                isSearchable
                                isClearable={false}
                            />
                        </div>
                    )}

                    {activeFilterConfig.city && (
                        <div className="w-44">
                            <CustomSelect
                                options={state.cityOptions}
                                value={state.city}
                                onChange={(opt) => setState({ city: opt || ALL_CITIES_OPT })}
                                loadMore={loadMoreCityList}
                                loading={state.cityLoading}
                                isSearchable
                                isClearable={false}
                            />
                        </div>
                    )}

                    {activeFilterConfig.course && (
                        <div className="w-44">
                            <CustomSelect
                                options={state.courseOptions}
                                value={state.course}
                                onChange={(opt) => setState({ course: opt || ALL_COURSES_OPT })}
                                loadMore={loadMoreCourseList}
                                loading={state.courseLoading}
                                isSearchable
                                isClearable={false}
                            />
                        </div>
                    )}

                    {activeFilterConfig.stage && (
                        <div className="w-44">
                            <CustomSelect
                                options={state.stageOptions}
                                value={state.stage}
                                onChange={(opt) => setState({ stage: opt || ALL_STAGES_OPT })}
                                loadMore={loadMoreStageList}
                                loading={state.stageLoading}
                                isSearchable
                                isClearable={false}
                            />
                        </div>
                    )}

                    {activeFilterConfig.source && (
                        <div className="w-44">
                            <CustomSelect
                                options={state.sourceOptions}
                                value={state.source}
                                onChange={(opt) => setState({ source: opt || ALL_SOURCES_OPT })}
                                loadMore={loadMoreSourceList}
                                loading={state.sourceLoading}
                                isSearchable
                                isClearable={false}
                            />
                        </div>
                    )}
                </div>

                {hasActiveFilters && (
                    <div className="contacts-filters__active">
                        <span className="contacts-filters__active-label">Active filters:</span>
                        {state.period !== 'all' && (
                            <span className="filter-chip">
                                {state.period === 'custom'
                                    ? `Custom: ${rangeLabel}`
                                    : `Period: ${periodLabel}`}
                                <button type="button" onClick={() => setState({ period: 'all', callsPage: 1 })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {/* Academic year filter chip
                        {state.academicYear?.value !== ALL_YEARS_OPT.value && (
                            <span className="filter-chip">
                                Year: {state.academicYear?.label}
                                <button
                                    type="button"
                                    onClick={() => setState({ academicYear: ALL_YEARS_OPT })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        */}
                        {activeFilterConfig.institution &&
                            state.institution?.value !== ALL_INSTITUTIONS_OPT.value && (
                                <span className="filter-chip">
                                    Institution: {state.institution?.label}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setState({
                                                institution: ALL_INSTITUTIONS_OPT,
                                                course: ALL_COURSES_OPT,
                                            });
                                            loadCourseList(null);
                                        }}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                        {activeFilterConfig.city && state.city?.value !== ALL_CITIES_OPT.value && (
                            <span className="filter-chip">
                                City: {state.city?.label}
                                <button type="button" onClick={() => setState({ city: ALL_CITIES_OPT })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {activeFilterConfig.course && state.course?.value !== ALL_COURSES_OPT.value && (
                            <span className="filter-chip">
                                Course: {state.course?.label}
                                <button type="button" onClick={() => setState({ course: ALL_COURSES_OPT })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {activeFilterConfig.stage && state.stage?.value !== ALL_STAGES_OPT.value && (
                            <span className="filter-chip">
                                Stage: {state.stage?.label}
                                <button type="button" onClick={() => setState({ stage: ALL_STAGES_OPT })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {activeFilterConfig.source && state.source?.value !== ALL_SOURCES_OPT.value && (
                            <span className="filter-chip">
                                Source: {state.source?.label}
                                <button type="button" onClick={() => setState({ source: ALL_SOURCES_OPT })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        <button
                            type="button"
                            className="contacts-filters__clear"
                            onClick={() => {
                                setState({
                                    period: 'all',
                                    academicYear: ALL_YEARS_OPT,
                                    institution: ALL_INSTITUTIONS_OPT,
                                    city: ALL_CITIES_OPT,
                                    course: ALL_COURSES_OPT,
                                    stage: ALL_STAGES_OPT,
                                    source: ALL_SOURCES_OPT,
                                    callsPage: 1,
                                });
                                loadCourseList(null);
                            }}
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
                            onClick={() => setState({ activeTab: tab.id, callsPage: 1 })}
                            className={`contacts-category-tab ${state.activeTab === tab.id ? 'is-active' : ''}`}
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
                            <div className="stat-card-value is-compact">{myCounsellingCases}</div>
                            <p className="stat-card-subtitle m-0">Active cases in selected period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counselling Completed</span>
                            <div className="stat-card-value is-compact is-success">{counsellingCompleted}</div>
                            <p className="stat-card-subtitle m-0">Sessions completed</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Calls Made</span>
                            <div className="stat-card-value is-compact">{counsellorCallsMade}</div>
                            <p className="stat-card-subtitle m-0">{counsellorConnectRate}% connect rate</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Pending Follow-ups</span>
                            <div className="stat-card-value is-compact">{counsellorPendingFollowUps}</div>
                            <p className="stat-card-subtitle m-0">Active follow-up queue</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-8">
                            <ReportHorizontalBars
                                title="Top Requested Courses"
                                subtitle="Most requested courses across counselling cases"
                                items={topRequestedCourseItems}
                                compact
                            />
                        </div>
                        <div className="min-w-0 lg:col-span-4">
                            <ReportDonutChart
                                title="Enquiry Sources Breakdown"
                                subtitle="Distribution of assigned cases by intake channel"
                                centerValue={enquirySourcesTotal}
                                centerLabel="Cases"
                                slices={enquirySourcesSlices}
                                stacked
                            />
                        </div>
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Current Stage Snapshot ({periodLabel})</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={stageSnapshotRows}
                            columns={snapshotColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 2: CALLING ACTIVITY ─────────────────────────────────── */}
            {state.activeTab === 'calling' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">My Calls Attempts</span>
                            <div className="stat-card-value is-compact">{counsellorCallsMade}</div>
                            <p className="stat-card-subtitle m-0">All dial attempts logged</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Unique Students Called</span>
                            <div className="stat-card-value is-compact is-success">
                                {counsellorUniqueStudents}
                            </div>
                            <p className="stat-card-subtitle m-0">Distinct enquiries reached</p>
                        </div>
                        {/* <div className="stat-card">
                            <span className="stat-card-title is-muted">Connect Rate</span>
                            <div className="stat-card-value is-compact">{counsellorConnectRate}%</div>
                            <p className="stat-card-subtitle m-0">Successful contact ratio</p>
                        </div> */}
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Pending Follow-ups</span>
                            <div className="stat-card-value is-compact">{counsellorPendingFollowUps}</div>
                            <p className="stat-card-subtitle m-0">Awaiting next follow-up</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <MonthlyCallingReportChart
                            title="Monthly Calling Report"
                            report={monthlyCallingReport}
                            valueTitle="Number of Calls"
                            userName={scopeLabel || 'Counsellor'}
                            roleBadge="counsellor"
                            fromDate={reportDateBounds.from}
                            toDate={reportDateBounds.to}
                        />
                        <ReportCurvedLineChart
                            title="My Call Status Distribution"
                            subtitle="Outcomes logged during counsellor calls"
                            items={counsellorOutcomeItems}
                            valueTitle="Call Count"
                            categoryTitle="Call Outcome"
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Logged Calls in Selected Period</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={paginatedCalls}
                            columns={callColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={loggedCallRows.length}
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
                            <span className="stat-card-title is-muted">Total Enquiries</span>
                            <div className="stat-card-value is-compact">{totalEnquiries}</div>
                            <p className="stat-card-subtitle m-0">{outreachReachPercent}% outreach reach</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counselling Completed</span>
                            <div className="stat-card-value is-compact">{counsellingCompleted}</div>
                            <p className="stat-card-subtitle m-0">Sessions completed in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Applications Submitted</span>
                            <div className="stat-card-value is-compact">{applicationsSubmitted}</div>
                            <p className="stat-card-subtitle m-0">Applied + Verified Admitted</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Verified Admitted</span>
                            <div className="stat-card-value is-compact is-success">{verifiedAdmitted}</div>
                            <p className="stat-card-subtitle m-0">
                                {enquiryToAdmissionPercent}% enquiry-to-admission
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-8">
                            <ReportGroupedBarChart
                                title="Enquiries vs Applied by Institution"
                                subtitle="Comparison across Karpagam Institutions"
                                series={[
                                    { key: 'enquiries', label: 'Enquiries', color: '#0f5684' },
                                    { key: 'applied', label: 'Applied+', color: '#246b45' },
                                ]}
                                groups={institutionBarGroups}
                            />
                        </div>
                        <div className="min-w-0 lg:col-span-4">
                            <ReportHorizontalBars
                                title="Admission Conversion Funnel"
                                subtitle="Cumulative progression across verified admission stages"
                                items={admissionFunnelItems}
                            />
                        </div>
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Institution-wise Admission Summary</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={institutionSummaryRows}
                            columns={institutionSummaryColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                    </div>
                </div>
            )}

            {/* ── TAB 4: FOLLOW-UP PERFORMANCE ────────────────────────────── */}
            {state.activeTab === 'followup' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Total Follow-up Tasks</span>
                            <div className="stat-card-value is-compact">{totalFollowUpTasks}</div>
                            <p className="stat-card-subtitle m-0">Active or completed in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Completed</span>
                            <div className="stat-card-value is-compact is-success">{completedFollowUps}</div>
                            <p className="stat-card-subtitle m-0">{completionRatePercent}% completion rate</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Scheduled</span>
                            <div className="stat-card-value is-compact">{dueAndScheduledFollowUps}</div>
                            <p className="stat-card-subtitle m-0">{dueTodayFollowUps} due today</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Overdue Follow-ups</span>
                            <div className="stat-card-value is-compact is-danger">{overdueFollowUps}</div>
                            <p className="stat-card-subtitle m-0">Requires immediate follow-up</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-8">
                            <ReportAreaTrendChart
                                title="Follow-up Completion Rate Trend"
                                subtitle="Percentage of follow-ups completed across period intervals"
                                points={followUpTrendPoints}
                                xAxisLabel="Quarter"
                                yAxisLabel="Completion Rate (%)"
                            />
                        </div>
                        <div className="min-w-0 lg:col-span-4">
                            <ReportDonutChart
                                title="Follow-up Status Distribution"
                                subtitle="Operational status split across period tasks"
                                centerValue={totalFollowUpTasks}
                                centerLabel="Tasks"
                                slices={followUpStatusSlices}
                                stacked
                            />
                        </div>
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Staff Follow-up Compliance</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={staffComplianceRows}
                            columns={staffComplianceColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateRouter(CounsellorAnalyticsReportPage);
