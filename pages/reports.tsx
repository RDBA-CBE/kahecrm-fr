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
import { REPORT_TABS, ReportTabId } from '@/components/KAHE/ReportsAnalyticsData';
import MonthlyCallingReportChart from '@/components/KAHE/MonthlyCallingReportChart';
import {
    capitalizeFLetter,

    Dropdown,
    Failure,
    formatDisplayDate,
    getActiveAcademicYearLabel,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import Models from '@/imports/models.import';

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
const ALL_STAFF_OPT = toOpt('All Users', 'all');
const ALL_ROLES_OPT = toOpt('All Roles', 'all');

const STAFF_ROLE_OPTIONS: SelectOption[] = [
    ALL_ROLES_OPT,
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

type StaffRoleValue = 'all' | 'telecaller' | 'counsellor';

const getAllStaffOption = (role?: StaffRoleValue | string | null): SelectOption => {
    const normalized = String(role || 'all').toLowerCase();
    if (normalized === 'telecaller') return toOpt('All Telecallers', ALL_STAFF_OPT.value);
    if (normalized === 'counsellor') return toOpt('All Counsellors', ALL_STAFF_OPT.value);
    return ALL_STAFF_OPT;
};

type TabFilterVisibility = {
    institution: boolean;
    city: boolean;
    course: boolean;
    stage: boolean;
    source: boolean;
    staff: boolean;
};

const TAB_FILTER_CONFIG: Record<ReportTabId, TabFilterVisibility> = {
    pipeline: { institution: true, city: true, course: true, stage: true, source: true, staff: true },
    assignments: { institution: false, city: true, course: false, stage: false, source: true, staff: true },
    telecaller: { institution: true, city: false, course: false, stage: true, source: false, staff: true },
    counsellor: { institution: true, city: false, course: false, stage: true, source: false, staff: true },
    followup: { institution: true, city: false, course: false, stage: true, source: false, staff: true },
    institution: { institution: true, city: true, course: true, stage: true, source: false, staff: true },
    whatsapp: { institution: true, city: true, course: true, stage: true, source: false, staff: true },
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

const outcomeBadgeClass = (outcome: string) => {
    const lower = String(outcome || '').toLowerCase();
    if (lower === 'interested' || lower.includes('counselling')) return 'badge-soft-green';
    if (lower.includes('callback') || lower.includes('call back')) {
        return 'badge-stage-warning badge-stage-warning--compact';
    }
    return 'lead-source-badge';
};

const waStatusBadgeClass = (status: string) => {
    const lower = String(status || '').toLowerCase();
    if (lower.startsWith('sent') || lower === 'completed' || lower === 'active') return 'badge-soft-green';
    if (lower.startsWith('scheduled') || lower === 'pending') {
        return 'badge-stage-warning badge-stage-warning--compact';
    }
    return 'lead-source-badge';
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

interface DateAssignmentRow {
    id: string;
    date: string;
    total: number;
    initial: number;
    reassigned: number;
}

interface StaffCoverageRow {
    id: string;
    staffId: string;
    telecaller: string;
    role: string;
    assignedPeriod: number;
    totalWorkload: number;
    notYetContacted: number;
    contacted: number;
    coverage: string;
}

interface TelecallerBreakdownRow {
    id: string;
    staffId: string;
    telecaller: string;
    role: string;
    assignedEnquiries: number;
    callAttempts: number;
    successfulContacts: number;
    uniqueStudents: number;
    connectRate: string;
    counsellingReferrals: number;
}

interface CounsellorBreakdownRow {
    id: string;
    staffId: string;
    counsellor: string;
    callsMade: number;
    studentsContacted: number;
    connectRate: string;
    pendingFollowups: number;
    counsellingCompleted: number;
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

interface StaffComplianceRow {
    id: string;
    staffId: string;
    staff: string;
    roleTag: string;
    totalTasks: number;
    completed: number;
    dueScheduled: number;
    overdue: number;
}

interface InstitutionSummaryRow {
    id: string;
    institution: string;
    code: string;
    enquiries: number;
    counselling: number;
    applied: number;
    appliedPlus: number;
    admitted: number;
    conversion: string;
}

interface WhatsAppCampaignRow {
    id: string;
    campaignId: number | string;
    name: string;
    status: string;
    totalMatching: number;
    eligibleCount: number;
    selectedRecipients: number;
    excludedCount: number;
    sentCount: number;
    deliveredCount: number;
    readCount: number;
    responsesCount: number;
}

const ReportsPage = () => {
    const [state, setState] = useSetState({
        activeTab: 'pipeline' as ReportTabId,
        period: 'all' as PeriodFilterKey,
        customFrom: moment().startOf('year').toDate() as Date | null,
        customTo: moment().endOf('year').toDate() as Date | null,

        academicYear: ALL_YEARS_OPT as SelectOption | null,
        institution: ALL_INSTITUTIONS_OPT as SelectOption | null,
        city: ALL_CITIES_OPT as SelectOption | null,
        course: ALL_COURSES_OPT as SelectOption | null,
        stage: ALL_STAGES_OPT as SelectOption | null,
        source: ALL_SOURCES_OPT as SelectOption | null,
        staffRole: ALL_ROLES_OPT as SelectOption | null,
        staff: ALL_STAFF_OPT as SelectOption | null,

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

        staffOptions: [ALL_STAFF_OPT] as SelectOption[],
        staffPage: 1,
        staffHasNext: null as any,
        staffLoading: false,

        reportData: null as any,
        isLoading: false,

        assignmentDatePage: 1,
        counsellorLogPage: 1,
        waPage: 1,
    });

    const isInitialLoad = useRef(true);
    const prevDeps = useRef<string | null>(null);
    const staffRequestId = useRef(0);
    const prevEffectiveStaffKeyRef = useRef<string | null>(null);

    const activeFilterConfig = TAB_FILTER_CONFIG[state.activeTab] || TAB_FILTER_CONFIG.pipeline;
    const effectiveStaffRole: StaffRoleValue = (state.staffRole?.value as StaffRoleValue) || 'all';
    const showRoleDropdown = activeFilterConfig.staff;
    const isStaffDropdownDisabled = !activeFilterConfig.staff;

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
            role: activeFilterConfig.staff ? effectiveStaffRole : 'all',
            staff: activeFilterConfig.staff ? state.staff?.value ?? ALL_STAFF_OPT.value : ALL_STAFF_OPT.value,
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
            effectiveStaffRole,
            state.staff,
            activeFilterConfig.institution,
            activeFilterConfig.city,
            activeFilterConfig.course,
            activeFilterConfig.stage,
            activeFilterConfig.source,
            activeFilterConfig.staff,
        ]
    );

    const buildReportParams = () => {
        const body: Record<string, any> = {};
        const cfg = TAB_FILTER_CONFIG[state.activeTab] || TAB_FILTER_CONFIG.pipeline;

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

        if (state.academicYear?.value && state.academicYear.value !== ALL_YEARS_OPT.value) {
            body.academic_year_id = state.academicYear.value;
            body.academic_year = state.academicYear.label;
        }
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
        if (cfg.staff && effectiveStaffRole !== 'all') {
            body.role = effectiveStaffRole;
        }
        if (cfg.staff && state.staff?.value && state.staff.value !== ALL_STAFF_OPT.value) {
            body.staff_id = state.staff.value;
        }

        return body;
    };

    const fetchReports = async () => {
        try {
            setState({ isLoading: true });
            const res: any = await Models.report.reports(buildReportParams());
            console.log('fetchReports res:', res);
            const payload = res?.data ?? res ?? {};
            setState({
                reportData: payload,
                isLoading: false,
                assignmentDatePage: 1,
                counsellorLogPage: 1,
                waPage: 1,
            });
        } catch (error) {
            console.log('fetchReports error:', error);
            // Failure('Unable to load reports data.');
            setState({ isLoading: false });
        }
    };

    useEffect(() => {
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

    // Load filter dropdowns from Masters & Users APIs
    useEffect(() => {
        loadAcademicYearList();
        loadInstitutionList();
        loadCityList();
        loadCourseList();
        loadStageList();
        loadSourceList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const key = String(effectiveStaffRole);
        if (prevEffectiveStaffKeyRef.current === key) return;
        prevEffectiveStaffKeyRef.current = key;

        setState({ staff: getAllStaffOption(effectiveStaffRole) });
        loadStaffList(effectiveStaffRole);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [effectiveStaffRole]);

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
                    .filter((o) => Boolean(o.label)),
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
            const opts = [ALL_INSTITUTIONS_OPT, ...Dropdown(list, 'name')];
            setState({
                institutionOptions: opts,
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
            const opts = [ALL_CITIES_OPT, ...Dropdown(list, 'name')];
            setState({
                cityOptions: opts,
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

    const loadStaffList = async (role: StaffRoleValue = effectiveStaffRole) => {
        const requestId = ++staffRequestId.current;
        const allOpt = getAllStaffOption(role);
        try {
            setState({ staffLoading: true, staffOptions: [allOpt], staffPage: 1, staffHasNext: null });
            const res: any = await Models.user.userList(1, { role });
            if (requestId !== staffRequestId.current) return;
            const list = res?.data ?? res?.results ?? [];
            const mapped = Dropdown(
                (Array.isArray(list) ? list : []).map((u: any) => ({
                    ...u,
                    name:
                        u?.name ||
                        [u?.first_name, u?.last_name].filter(Boolean).join(' ') ||
                        u?.username ||
                        `Staff #${u?.id}`,
                })),
                'name'
            );
            setState({
                staffOptions: [allOpt, ...mapped],
                staffPage: 1,
                staffHasNext: res?.meta?.next || null,
                staffLoading: false,
            });
        } catch (error) {
            if (requestId !== staffRequestId.current) return;
            setState({ staffLoading: false });
            console.log('loadStaffList error:', error);
        }
    };

    const loadMoreStaffList = async () => {
        if (!state.staffHasNext || state.staffLoading) return;
        const role = effectiveStaffRole;
        const requestId = staffRequestId.current;
        try {
            setState({ staffLoading: true });
            const nextPage = (state.staffPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role });
            if (requestId !== staffRequestId.current) return;
            const list = res?.data ?? res?.results ?? [];
            const mapped = Dropdown(
                (Array.isArray(list) ? list : []).map((u: any) => ({
                    ...u,
                    name:
                        u?.name ||
                        [u?.first_name, u?.last_name].filter(Boolean).join(' ') ||
                        u?.username ||
                        `Staff #${u?.id}`,
                })),
                'name'
            );
            setState({
                staffOptions: [...state.staffOptions, ...mapped],
                staffPage: nextPage,
                staffHasNext: res?.meta?.next || null,
                staffLoading: false,
            });
        } catch (error) {
            if (requestId !== staffRequestId.current) return;
            setState({ staffLoading: false });
            console.log('loadMoreStaffList error:', error);
        }
    };

    const report = state.reportData || {};
    const activeAcademicLabel =
        state.academicYear?.value && state.academicYear.value !== ALL_YEARS_OPT.value
            ? state.academicYear.label
            : getActiveAcademicYearLabel() || 'AY 2027–28';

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

    // =========================================================================
    // 1. TAB 1: ADMISSION PIPELINE (from report.admissionPipeline)
    // =========================================================================
    const admissionPipeline = report.admissionPipeline || {};
    const totalEnquiries = Number(admissionPipeline.totalEnquiries ?? 0);
    const contactedAndProgressed = Number(admissionPipeline.contactedAndProgressed ?? 0);
    const outreachReachPercent = Number(admissionPipeline.outreachReachPercent ?? 0);
    const applicationsSubmitted = Number(admissionPipeline.applicationsSubmitted ?? 0);
    const verifiedAdmitted = Number(admissionPipeline.verifiedAdmitted ?? 0);
    const enquiryToAdmissionPercent = Number(admissionPipeline.enquiryToAdmissionPercent ?? 0);

    const pipelineFunnelItems: HorizontalBarItem[] = useMemo(() => {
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

    const pipelineSnapshotRows: StageSnapshotRow[] = useMemo(() => {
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

    // =========================================================================
    // 2. TAB 2: ASSIGNMENTS & IMPORTS (from report.assignmentsAndImports)
    // =========================================================================
    const assignmentsAndImports = report.assignmentsAndImports || {};
    const contactsImported = Number(assignmentsAndImports.contactsImported ?? 0);
    const importBatchesCount = Number(assignmentsAndImports.importBatchesCount ?? 0);
    const bulkImportContacts = Number(assignmentsAndImports.bulkImportContacts ?? 0);
    const newlyAssigned = Number(assignmentsAndImports.newlyAssigned ?? 0);
    const reassignedCount = Number(assignmentsAndImports.reassignedCount ?? 0);
    const newlyAssignedContacted = Number(assignmentsAndImports.newlyAssignedContacted ?? 0);
    const unassignedContacts = Number(assignmentsAndImports.unassignedContacts ?? 0);
    const activeTelecallers = Number(assignmentsAndImports.activeTelecallers ?? 0);

    const assignmentStaffRows: StaffCoverageRow[] = useMemo(() => {
        const list = Array.isArray(assignmentsAndImports.staffAssignmentOutreach)
            ? assignmentsAndImports.staffAssignmentOutreach
            : [];
        return list.map((s: any) => ({
            id: `assign-staff-${s.staffId}`,
            staffId: String(s.staffId),
            telecaller: String(s.name),
            role: capitalizeFLetter(s.role),
            assignedPeriod: Number(s.assignedInPeriod),
            totalWorkload: Number(s.totalWorkload),
            notYetContacted: Number(s.notContacted),
            contacted: Number(s.contacted),
            coverage: `${Number(s.contactCoveragePercent)}%`,
        }));
    }, [assignmentsAndImports.staffAssignmentOutreach]);

    const assignmentChartGroups: GroupedBarGroup[] = useMemo(
        () =>
            assignmentStaffRows.map((s) => ({
                label: shortBarName(s.telecaller),
                values: {
                    contacted: s.contacted,
                    notContacted: s.notYetContacted,
                },
            })),
        [assignmentStaffRows]
    );

    const dateWiseAssignmentRows: DateAssignmentRow[] = useMemo(() => {
        const list = Array.isArray(assignmentsAndImports.dateWiseAssignments)
            ? assignmentsAndImports.dateWiseAssignments
            : [];
        return list.map((d: any) => ({
            id: `date-assign-${d.date}`,
            date: formatDisplayDate(d.date),
            total: Number(d.totalAssigned),
            initial: Number(d.initial),
            reassigned: Number(d.reassigned),
        }));
    }, [assignmentsAndImports.dateWiseAssignments]);

    const assignmentDatePageSize = 5;
    const paginatedDateRows = useMemo(() => {
        const start = (state.assignmentDatePage - 1) * assignmentDatePageSize;
        return dateWiseAssignmentRows.slice(start, start + assignmentDatePageSize);
    }, [dateWiseAssignmentRows, state.assignmentDatePage]);

    // =========================================================================
    // 3. TAB 3: TELECALLER PERFORMANCE (from report.telecallerPerformance)
    // =========================================================================
    const telecallerPerformance = report.telecallerPerformance || {};
    const totalCallAttempts = Number(
        report.contactCounts
    );
    const successfulContacts = Number(telecallerPerformance.successfulContacts ?? 0);
    const telecallerConnectRate = Number(telecallerPerformance.connectRatePercent ?? 0);
    const counsellingReferrals = Number(telecallerPerformance.counsellingReferrals ?? 0);

    const telecallerBreakdownRows: TelecallerBreakdownRow[] = useMemo(() => {
        const list = Array.isArray(telecallerPerformance.telecallerBreakdown)
            ? telecallerPerformance.telecallerBreakdown
            : [];
        return list.map((t: any) => ({
            id: `tc-brk-${t.staffId}`,
            staffId: String(t.staffId),
            telecaller: String(t.name),
            role: capitalizeFLetter(t.role),
            assignedEnquiries: Number(t.assignedEnquiries),
            callAttempts: Number(t.contactCounts ?? t.callAttempts ?? 0),
            successfulContacts: Number(t.successfulContacts),
            uniqueStudents: Number(t.uniqueStudents),
            connectRate: `${Number(t.connectRatePercent)}%`,
            counsellingReferrals: Number(t.counsellingReferrals),
        }));
    }, [telecallerPerformance.telecallerBreakdown]);

    const monthlyCallingReport = useMemo(
        () =>
            Array.isArray(report.monthlyCallingReport)
                ? report.monthlyCallingReport
                : Array.isArray(telecallerPerformance.monthlyCallingReport)
                  ? telecallerPerformance.monthlyCallingReport
                  : [],
        [report.monthlyCallingReport, telecallerPerformance.monthlyCallingReport]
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

    const filteredStaffName =
        state.staff?.value && state.staff.value !== ALL_STAFF_OPT.value ? String(state.staff.label) : null;

    const telecallerCallGroups: GroupedBarGroup[] = useMemo(
        () =>
            telecallerBreakdownRows.map((t) => ({
                label: shortBarName(t.telecaller),
                values: {
                    attempts: t.callAttempts,
                    connected: t.successfulContacts,
                },
            })),
        [telecallerBreakdownRows]
    );

    const telecallerOutcomeItems: HorizontalBarItem[] = useMemo(() => {
        const list = Array.isArray(telecallerPerformance.callStatusDistribution)
            ? telecallerPerformance.callStatusDistribution
            : [];
        return list.map((item: any, idx: number) => ({
            id: `tc-outcome-${item.outcome}-${idx}`,
            label: String(item.outcome),
            value: Number(item.count),
            pct: Number(item.percent),
            color:
                OUTCOME_BAR_COLORS[String(item.outcome).toLowerCase()] ||
                CHART_PALETTE[idx % CHART_PALETTE.length],
        }));
    }, [telecallerPerformance.callStatusDistribution]);

    // =========================================================================
    // 4. TAB 4: COUNSELLOR CALLING & ACTIVITY (from report.counsellorActivity)
    // =========================================================================
    const counsellorActivity = report.counsellorActivity || {};
    const counsellorCallsMade = Number(counsellorActivity.counsellorCallsMade ?? 0);
    const counsellorStudentsContacted = Number(counsellorActivity.studentsContacted ?? 0);
    const counsellorUniqueStudents = Number(counsellorActivity.uniqueStudents ?? 0);
    const counsellorConnectRate = Number(counsellorActivity.connectRatePercent ?? 0);
    const counsellorPendingFollowUps = Number(counsellorActivity.pendingFollowUps ?? 0);
    const counsellingCompleted = Number(counsellorActivity.counsellingCompleted ?? 0);

    const counsellorBreakdownRows: CounsellorBreakdownRow[] = useMemo(() => {
        const list = Array.isArray(counsellorActivity.counsellorBreakdown)
            ? counsellorActivity.counsellorBreakdown
            : [];
        return list.map((c: any) => ({
            id: `cns-brk-${c.staffId}`,
            staffId: String(c.staffId),
            counsellor: String(c.name),
            callsMade: Number(c.callsMade),
            studentsContacted: Number(c.studentsContacted),
            connectRate: `${Number(c.connectRatePercent)}%`,
            pendingFollowups: Number(c.pendingFollowUps),
            counsellingCompleted: Number(c.counsellingCompleted),
        }));
    }, [counsellorActivity.counsellorBreakdown]);

    const counsellorCallGroups: GroupedBarGroup[] = useMemo(
        () =>
            counsellorBreakdownRows.map((c) => ({
                label: shortBarName(c.counsellor),
                values: {
                    callsMade: c.callsMade,
                    studentsContacted: c.studentsContacted,
                },
            })),
        [counsellorBreakdownRows]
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

    const counsellorLogRows: CounsellorCallLogRow[] = useMemo(() => {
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

    const counsellorLogPageSize = 10;
    const paginatedCounsellorLogs = useMemo(() => {
        const start = (state.counsellorLogPage - 1) * counsellorLogPageSize;
        return counsellorLogRows.slice(start, start + counsellorLogPageSize);
    }, [counsellorLogRows, state.counsellorLogPage]);

    // =========================================================================
    // 5. TAB 5: FOLLOW-UP ANALYTICS (from report.followUpAnalytics)
    // =========================================================================
    const followUpAnalytics = report.followUpAnalytics || {};
    const totalFollowUpTasks = Number(followUpAnalytics.totalFollowUpTasks ?? 0);
    const completedFollowUps = Number(followUpAnalytics.completed ?? 0);
    const completionRatePercent = Number(followUpAnalytics.completionRatePercent ?? 0);
    const dueAndScheduledFollowUps = Number(followUpAnalytics.dueAndScheduled ?? 0);
    const overdueFollowUps = Number(followUpAnalytics.overdueFollowUps ?? 0);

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
            staffId: String(s.staffId),
            staff: String(s.name),
            roleTag: capitalizeFLetter(s.role),
            totalTasks: Number(s.totalTasks),
            completed: Number(s.completed),
            dueScheduled: Number(s.dueOrScheduled),
            overdue: Number(s.overdue),
        }));
    }, [followUpAnalytics.staffCompliance]);

    // =========================================================================
    // 6. TAB 6: INSTITUTION-WISE ADMISSIONS (from report.institutionAdmissions)
    // =========================================================================
    const institutionAdmissions = report.institutionAdmissions || {};
    const institutionsWithDemand = Number(institutionAdmissions.institutionsWithDemand ?? 0);
    const totalConfiguredInstitutions = Number(
        institutionAdmissions.totalConfiguredInstitutions ?? 0
    );
    const highestEnquiryInstitution = String(
        institutionAdmissions.highestEnquiryInstitution ?? '—'
    );
    const institutionTotalApplied = Number(institutionAdmissions.totalApplied ?? 0);
    const institutionVerifiedAdmitted = Number(institutionAdmissions.verifiedAdmitted ?? 0);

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
            applied: Number(item.applied),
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

    // =========================================================================
    // 7. TAB 7: WHATSAPP OUTREACH (from report.whatsappOutreach)
    // =========================================================================
    const whatsappOutreach = report.whatsappOutreach || {};
    const waCampaignsCreated = Number(whatsappOutreach.campaignsCreated ?? 0);
    const waSelectedRecipients = Number(whatsappOutreach.selectedRecipients ?? 0);
    const waOptedInPool = Number(whatsappOutreach.optedInPool ?? 0);
    const waExcludedCount = Number(whatsappOutreach.excludedCount ?? 0);
    const waSentCount = Number(whatsappOutreach.sentCount ?? 0);
    const waDeliveredCount = Number(whatsappOutreach.deliveredCount ?? 0);
    const waReadCount = Number(whatsappOutreach.readCount ?? 0);
    const waFailedCount = Number(whatsappOutreach.failedCount ?? 0);
    const waResponsesCount = Number(whatsappOutreach.responsesCount ?? 0);
    const waOneToOneReplies = Number(whatsappOutreach.oneToOneStudentReplies ?? 0);
    const waOneToOneStaffSent = Number(whatsappOutreach.oneToOneStaffSent ?? 0);
    const waTotalMessages = Number(whatsappOutreach.totalMessages ?? 0);

    const whatsappRows: WhatsAppCampaignRow[] = useMemo(() => {
        const list = Array.isArray(whatsappOutreach.campaignReach)
            ? whatsappOutreach.campaignReach
            : [];
        return list.map((c: any) => ({
            id: `wa-camp-${c.campaignId}`,
            campaignId: c.campaignId,
            name: String(c.name),
            status: capitalizeFLetter(c.status),
            totalMatching: Number(c.totalMatching),
            eligibleCount: Number(c.eligibleCount),
            selectedRecipients: Number(c.selectedRecipients),
            excludedCount: Number(c.excludedCount),
            sentCount: Number(c.sentCount),
            deliveredCount: Number(c.deliveredCount),
            readCount: Number(c.readCount),
            responsesCount: Number(c.responsesCount),
        }));
    }, [whatsappOutreach.campaignReach]);

    const waPageSize = 10;
    const paginatedWhatsAppRows = useMemo(() => {
        const start = (state.waPage - 1) * waPageSize;
        return whatsappRows.slice(start, start + waPageSize);
    }, [whatsappRows, state.waPage]);

    const waCampaignBarGroups: GroupedBarGroup[] = useMemo(
        () =>
            whatsappRows.slice(0, 6).map((c) => ({
                label: shortBarName(c.name),
                values: {
                    selected: c.selectedRecipients,
                    excluded: c.excludedCount,
                },
            })),
        [whatsappRows]
    );

    const waMixSlices: DonutSliceItem[] = useMemo(() => {
        const list = Array.isArray(whatsappOutreach.chatActivityMix)
            ? whatsappOutreach.chatActivityMix
            : [];
        return list.map((m: any, idx: number) => ({
            id: `wa-mix-${String(m?.label || idx)}`,
            label: String(m?.label || 'Messages'),
            value: Number(m?.count ?? 0),
            pct: Number(m?.percent ?? 0),
            color: CHART_PALETTE[idx % CHART_PALETTE.length],
        }));
    }, [whatsappOutreach.chatActivityMix]);

    const handleExportSummary = () => {
        const activeMeta = REPORT_TABS.find((t) => t.id === state.activeTab);
        const csvLines = [
            `Report,${activeMeta?.label || 'Admission Pipeline'}`,
            `Academic Year,${activeAcademicLabel}`,
            `Reporting Period,${periodLabel} (${rangeLabel})`,
            `Scope,${state.institution?.label || 'All Institutions'}`,
            `City Filter,${state.city?.label || 'All Cities / Districts'}`,
            `Staff Filter,${state.staff?.label || getAllStaffOption(effectiveStaffRole).label}`,
            `Total Enquiries,${totalEnquiries}`,
            `Contacted & Progressed,${contactedAndProgressed}`,
            `Applications Submitted,${applicationsSubmitted}`,
            `Verified Admitted,${verifiedAdmitted}`,
            `Total Call Attempts,${totalCallAttempts}`,
            `Successful Contacts,${successfulContacts}`,
            `Total Follow-up Tasks,${totalFollowUpTasks}`,
            `Overdue Follow-ups,${overdueFollowUps}`,
            `WhatsApp Campaigns,${waCampaignsCreated}`,
            `WhatsApp Messages,${waTotalMessages}`,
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
    const snapshotColumns: DataTableColumn<StageSnapshotRow>[] = [
        {
            accessor: 'stage',
            title: 'Admission Stage',
            render: (row) => <span className={stagePillClass(row.stage)}>{row.stage}</span>,
        },
        {
            accessor: 'students',
            title: 'Students',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-primary">{row.students}</span>,
        },
        {
            accessor: 'share',
            title: 'Share',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-secondary">{row.share}</span>,
        },
        {
            accessor: 'topCity',
            title: 'Top City / District',
            render: (row) => <span className="body-text text-primary">{row.topCity}</span>,
        },
    ];

    const dateAssignmentColumns: DataTableColumn<DateAssignmentRow>[] = [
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

    const staffCoverageColumns: DataTableColumn<StaffCoverageRow>[] = [
        {
            accessor: 'telecaller',
            title: 'Staff Member',
            render: (row) => (
                <span className="body-text font-semibold text-primary">
                    {row.telecaller}{' '}
                    <span className="font-normal body-sub-text text-secondary">({row.role})</span>
                </span>
            ),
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

    const telecallerBreakdownColumns: DataTableColumn<TelecallerBreakdownRow>[] = [
        {
            accessor: 'telecaller',
            title: 'Staff Member',
            render: (row) => (
                <span className="body-text font-semibold text-primary">
                    {row.telecaller}{' '}
                    <span className="font-normal body-sub-text text-secondary">({row.role})</span>
                </span>
            ),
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
            render: (row) => (
                <span className="body-text font-bold text-green">{row.successfulContacts}</span>
            ),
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

    const counsellorBreakdownColumns: DataTableColumn<CounsellorBreakdownRow>[] = [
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
            render: (row) => (
                <span className="body-text font-bold text-green">{row.studentsContacted}</span>
            ),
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
            render: (row) => (
                <span className="body-text font-bold text-primary">{row.counsellingCompleted}</span>
            ),
        },
    ];

    const counsellorLogColumns: DataTableColumn<CounsellorCallLogRow>[] = [
        {
            accessor: 'recordNumber',
            title: 'Record Number',
            render: (row) => <span className="record-number">{row.recordNumber}</span>,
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
            render: (row) => <span className="body-sub-text text-secondary">{row.dateTime}</span>,
        },
        {
            accessor: 'outcome',
            title: 'Outcome',
            render: (row) => <span className={outcomeBadgeClass(row.outcome)}>{row.outcome}</span>,
        },
        {
            accessor: 'remarks',
            title: 'Remarks',
            render: (row) => <span className="body-sub-text text-secondary">{row.remarks}</span>,
        },
    ];

    const staffComplianceColumns: DataTableColumn<StaffComplianceRow>[] = [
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
            title: 'Scheduled',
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

    const institutionSummaryColumns: DataTableColumn<InstitutionSummaryRow>[] = [
        {
            accessor: 'institution',
            title: 'Institution',
            render: (row) => (
                <div>
                    <span className="body-text font-semibold text-primary">{row.institution}</span>
                    {row.code && row.code !== row.institution ? (
                        <span className="ml-2 body-sub-text text-secondary">({row.code})</span>
                    ) : null}
                </div>
            ),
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

    const whatsappColumns: DataTableColumn<WhatsAppCampaignRow>[] = [
        {
            accessor: 'name',
            title: 'Campaign / Message',
            render: (row) => (
                <div>
                    <div className="body-text font-bold text-primary break-all">{row.name}</div>
                    <div className="body-sub-text text-secondary mt-0.5">Campaign #{row.campaignId}</div>
                </div>
            ),
        },
        {
            accessor: 'status',
            title: 'Status',
            render: (row) => <span className={waStatusBadgeClass(row.status)}>{row.status}</span>,
        },
        {
            accessor: 'eligibleCount',
            title: 'Eligible',
            textAlignment: 'right',
            render: (row) => <span className="body-text text-primary">{row.eligibleCount}</span>,
        },
        {
            accessor: 'selectedRecipients',
            title: 'Recipients',
            textAlignment: 'right',
            render: (row) => <span className="body-text font-bold text-primary">{row.selectedRecipients}</span>,
        },
        {
            accessor: 'sentCount',
            title: 'Sent',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-primary">{row.sentCount}</span>,
        },
        {
            accessor: 'deliveredCount',
            title: 'Delivered',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-primary">{row.deliveredCount}</span>,
        },
        {
            accessor: 'readCount',
            title: 'Read',
            textAlignment: 'right',
            render: (row) => <span className="body-sub-text text-primary">{row.readCount}</span>,
        },
        {
            accessor: 'responsesCount',
            title: 'Responses',
            textAlignment: 'right',
            render: (row) => (
                <span className="body-sub-text font-semibold text-primary">{row.responsesCount}</span>
            ),
        },
    ];

    const hasActiveFilters =
        state.period !== 'all' ||
        (state.academicYear?.value && state.academicYear.value !== ALL_YEARS_OPT.value) ||
        (activeFilterConfig.institution &&
            state.institution?.value &&
            state.institution.value !== ALL_INSTITUTIONS_OPT.value) ||
        (activeFilterConfig.city && state.city?.value && state.city.value !== ALL_CITIES_OPT.value) ||
        (activeFilterConfig.course &&
            state.course?.value &&
            state.course.value !== ALL_COURSES_OPT.value) ||
        (activeFilterConfig.stage &&
            state.stage?.value &&
            state.stage.value !== ALL_STAGES_OPT.value) ||
        (activeFilterConfig.source &&
            state.source?.value &&
            state.source.value !== ALL_SOURCES_OPT.value) ||
        (showRoleDropdown && Boolean(state.staffRole?.value) && state.staffRole?.value !== ALL_ROLES_OPT.value) ||
        (activeFilterConfig.staff && state.staff?.value && state.staff.value !== ALL_STAFF_OPT.value);

    return (
        <div className="main-page space-y-5">
            <Head>
                <title>Reports &amp; Analytics - KAHE Admissions CRM</title>
            </Head>

            {/* ── Page Header ───────────────────────────────────────────────── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0 flex items-center gap-2">
                        <span>Reports &amp; Analytics</span>
                        {state.isLoading && <Loader2 className="h-4 w-4 animate-spin text-green" />}
                    </h1>
                    <p className="page-subtitle m-0">Academic Year AY 2027-28</p>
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
                    <span className="font-bold text-primary">{periodLabel}</span>
                    <span>({rangeLabel})</span>
                    <span>· AY 2027-28</span>
                </div>

                <span className="body-sub-text text-secondary whitespace-nowrap">
                    Scope: {state.institution?.label || 'All Institutions'}
                </span>
            </div>

            {/* ── Filters Toolbar ───────────────────────────────────────────── */}
            <div className="contacts-filters">
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-period">
                        {PERIOD_PILLS.map((item) => (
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

                    <div className="w-40">
                        <CustomSelect
                            options={state.academicYearOptions}
                            value={state.academicYear}
                            onChange={(opt) => setState({ academicYear: opt || ALL_YEARS_OPT })}
                            isSearchable={false}
                            isClearable={false}
                        />
                    </div>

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

                    {showRoleDropdown && (
                        <div className="w-40">
                            <CustomSelect
                                options={STAFF_ROLE_OPTIONS}
                                value={state.staffRole}
                                onChange={(opt) =>
                                    setState({
                                        staffRole: opt || ALL_ROLES_OPT,
                                        staff: getAllStaffOption(opt?.value || 'all'),
                                    })
                                }
                                placeholder="All Roles"
                                isSearchable={false}
                                isClearable={false}
                            />
                        </div>
                    )}

                    {activeFilterConfig.staff && (
                        <div className="w-48">
                            <CustomSelect
                                options={state.staffOptions}
                                value={state.staff}
                                onChange={(opt) =>
                                    setState({
                                        staff: opt || getAllStaffOption(effectiveStaffRole),
                                    })
                                }
                                placeholder={getAllStaffOption(effectiveStaffRole).label}
                                loadMore={loadMoreStaffList}
                                loading={state.staffLoading}
                                disabled={isStaffDropdownDisabled}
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
                                <button type="button" onClick={() => setState({ period: 'all' })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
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
                        {activeFilterConfig.course &&
                            state.course?.value !== ALL_COURSES_OPT.value && (
                                <span className="filter-chip">
                                    Course: {state.course?.label}
                                    <button
                                        type="button"
                                        onClick={() => setState({ course: ALL_COURSES_OPT })}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                        {activeFilterConfig.stage && state.stage?.value !== ALL_STAGES_OPT.value && (
                            <span className="filter-chip">
                                Stage: {state.stage?.label}
                                <button
                                    type="button"
                                    onClick={() => setState({ stage: ALL_STAGES_OPT })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {activeFilterConfig.source &&
                            state.source?.value !== ALL_SOURCES_OPT.value && (
                                <span className="filter-chip">
                                    Source: {state.source?.label}
                                    <button
                                        type="button"
                                        onClick={() => setState({ source: ALL_SOURCES_OPT })}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                        {showRoleDropdown &&
                            state.staffRole?.value &&
                            state.staffRole.value !== ALL_ROLES_OPT.value && (
                                <span className="filter-chip">
                                    Role: {state.staffRole?.label}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                staffRole: ALL_ROLES_OPT,
                                                staff: ALL_STAFF_OPT,
                                            })
                                        }
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                        {activeFilterConfig.staff &&
                            state.staff?.value &&
                            state.staff.value !== ALL_STAFF_OPT.value && (
                                <span className="filter-chip">
                                    User: {state.staff?.label}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                staff: getAllStaffOption(effectiveStaffRole),
                                            })
                                        }
                                    >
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
                                    staffRole: ALL_ROLES_OPT,
                                    staff: ALL_STAFF_OPT,
                                });
                                loadCourseList(null);
                            }}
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
                            <div className="stat-card-value is-compact">{totalEnquiries}</div>
                            <p className="stat-card-subtitle m-0">Active or created in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Contacted &amp; Progressed</span>
                            <div className="stat-card-value is-compact">{contactedAndProgressed}</div>
                            <p className="stat-card-subtitle m-0">{outreachReachPercent}% outreach reach</p>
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
                            <ReportHorizontalBars
                                title="Student Admission Conversion Funnel"
                                subtitle="Cumulative progression across verified admission stages"
                                items={pipelineFunnelItems}
                            />
                        </div>

                        <div className="min-w-0 lg:col-span-4">
                            <ReportDonutChart
                                title="Enquiry Sources Breakdown"
                                subtitle="Distribution of student enquiries by intake channel"
                                centerValue={totalEnquiries}
                                centerLabel="Enquiries"
                                slices={enquirySourcesSlices}
                                stacked
                            />
                        </div>
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">
                                Current Stage Snapshot ({periodLabel})
                            </h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={pipelineSnapshotRows}
                            columns={snapshotColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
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
                            <div className="stat-card-value is-compact">{contactsImported}</div>
                            <p className="stat-card-subtitle m-0">
                                {importBatchesCount} import batches · {bulkImportContacts} bulk contacts
                            </p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Newly Assigned</span>
                            <div className="stat-card-value is-compact is-success">{newlyAssigned}</div>
                            <p className="stat-card-subtitle m-0">
                                {newlyAssignedContacted} contacted · {reassignedCount} reassigned
                            </p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Unassigned Contacts</span>
                            <div className="stat-card-value is-compact is-danger">{unassignedContacts}</div>
                            <p className="stat-card-subtitle m-0">Awaiting telecaller allocation</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Active Telecallers</span>
                            <div className="stat-card-value is-compact">{activeTelecallers}</div>
                            <p className="stat-card-subtitle m-0">Receiving contact assignments</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <ReportGroupedBarChart
                            title="Staff-wise Assignment Outreach Status"
                            subtitle="Contacted vs Not Yet Contacted across assigned workload"
                            series={[
                                { key: 'contacted', label: 'Contacted', color: '#246b45' },
                                { key: 'notContacted', label: 'Not Contacted', color: '#db6810' },
                            ]}
                            groups={assignmentChartGroups}
                        />

                        <div className="overview-panel contacts-data-table-wrap flex flex-col justify-between">
                            <div>
                                <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                                    <h3 className="section-title m-0">
                                        Date-wise Assignment Summary ({periodLabel})
                                    </h3>
                                </div>
                                <DataTable
                                    className="contacts-data-table table-responsive no-rounded"
                                    minHeight={240}
                                    records={paginatedDateRows}
                                    columns={dateAssignmentColumns}
                                    fetching={state.isLoading}
                                    withBorder={false}
                                    highlightOnHover
                                    noRecordsText="No data found"
                                />
                            </div>

                            <div className="contacts-data-table-footer">
                                <Pagination
                                    totalPage={dateWiseAssignmentRows.length}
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
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={assignmentStaffRows}
                            columns={staffCoverageColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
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
                            <div className="stat-card-value is-compact">{totalCallAttempts}</div>
                            <p className="stat-card-subtitle m-0">
                                Includes No Answer, Busy &amp; Wrong Number
                            </p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Connect Rate</span>
                            <div className="stat-card-value is-compact">{telecallerConnectRate}%</div>
                            <p className="stat-card-subtitle m-0">Successful contacts / dial attempts</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counselling Referrals</span>
                            <div className="stat-card-value is-compact">{counsellingReferrals}</div>
                            <p className="stat-card-subtitle m-0">Referred to Counsellors</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <MonthlyCallingReportChart
                            title="Monthly Calling Report"
                            subtitle="Calls made by period / team member"
                            report={monthlyCallingReport}
                            valueTitle="Number of Calls"
                            userName={filteredStaffName}
                            fromDate={reportDateBounds.from}
                            toDate={reportDateBounds.to}
                            groupByUser={!filteredStaffName}
                        />

                        <ReportCurvedLineChart
                            title="Call Status Distribution"
                            subtitle="Logged Call Status during selected reporting period"
                            items={telecallerOutcomeItems}
                            valueTitle="Call Count"
                            categoryTitle="Call Outcome"
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Telecaller Productivity Breakdown</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={telecallerBreakdownRows}
                            columns={telecallerBreakdownColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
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
                            <div className="stat-card-value is-compact">{counsellorCallsMade}</div>
                            <p className="stat-card-subtitle m-0">Logged call attempts by counsellors</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Unique Students Called</span>
                            <div className="stat-card-value is-compact is-success">
                                {counsellorUniqueStudents}
                            </div>
                            <p className="stat-card-subtitle m-0">Distinct enquiries reached</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Pending Follow-ups</span>
                            <div className="stat-card-value is-compact">{counsellorPendingFollowUps}</div>
                            <p className="stat-card-subtitle m-0">Active counsellor follow-up tasks</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Counselling Completed</span>
                            <div className="stat-card-value is-compact is-success">{counsellingCompleted}</div>
                            <p className="stat-card-subtitle m-0">Sessions completed in period</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <ReportGroupedBarChart
                            title="Calls Made vs Students Contacted by Counsellor"
                            subtitle="Counsellor calling outreach in selected period"
                            series={[
                                { key: 'callsMade', label: 'Calls Made', color: '#246b45' },
                                { key: 'studentsContacted', label: 'Students Contacted', color: '#6cc282' },
                            ]}
                            groups={counsellorCallGroups}
                        />

                        <ReportCurvedLineChart
                            title="Counsellor Call Status Distribution"
                            subtitle="Outcomes logged during counsellor calls"
                            items={counsellorOutcomeItems}
                            valueTitle="Call Count"
                            categoryTitle="Call Outcome"
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Counsellor Calling &amp; Counselling Breakdown</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={counsellorBreakdownRows}
                            columns={counsellorBreakdownColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">Counsellor Call Log ({periodLabel})</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={paginatedCounsellorLogs}
                            columns={counsellorLogColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={counsellorLogRows.length}
                                pageSize={counsellorLogPageSize}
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
                            <p className="stat-card-subtitle m-0">Active upcoming callbacks</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Overdue Follow-ups</span>
                            <div className="stat-card-value is-compact is-danger">{overdueFollowUps}</div>
                            <p className="stat-card-subtitle m-0">Requires immediate telecaller retry</p>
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

            {/* ── TAB 6: INSTITUTION-WISE ADMISSIONS ────────────────────────── */}
            {state.activeTab === 'institution' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Institutions with Demand</span>
                            <div className="stat-card-value is-compact">{institutionsWithDemand}</div>
                            <p className="stat-card-subtitle m-0">
                                Out of {totalConfiguredInstitutions} configured colleges
                            </p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Highest Enquiry Institution</span>
                            <div className="stat-card-value is-compact">{highestEnquiryInstitution}</div>
                            <p className="stat-card-subtitle m-0">Top student interest volume</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Total Applied</span>
                            <div className="stat-card-value is-compact">{institutionTotalApplied}</div>
                            <p className="stat-card-subtitle m-0">Applied + Verified Admitted</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Verified Admitted</span>
                            <div className="stat-card-value is-compact is-success">
                                {institutionVerifiedAdmitted}
                            </div>
                            <p className="stat-card-subtitle m-0">Authorized Admin verification only</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        <ReportGroupedBarChart
                            title="Enquiries vs Applied by Institution"
                            subtitle="Comparison across Karpagam Institutions"
                            series={[
                                { key: 'enquiries', label: 'Enquiries', color: '#0f5684' },
                                { key: 'applied', label: 'Applied+', color: '#246b45' },
                            ]}
                            groups={institutionBarGroups}
                        />

                        <ReportHorizontalBars
                            title="Top Requested Courses"
                            subtitle="Most requested degrees and courses in selected period"
                            items={topRequestedCourseItems}
                            compact
                        />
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

            {/* ── TAB 7: WHATSAPP OUTREACH ──────────────────────────────────── */}
            {state.activeTab === 'whatsapp' && (
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Campaigns Created</span>
                            <div className="stat-card-value is-compact">{waCampaignsCreated}</div>
                            <p className="stat-card-subtitle m-0">Total campaigns &amp; logs in period</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Selected Recipients</span>
                            <div className="stat-card-value is-compact">{waSelectedRecipients}</div>
                            <p className="stat-card-subtitle m-0">
                                {waOptedInPool} opted-in pool · {waExcludedCount} excluded
                            </p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Sent / Delivered</span>
                            <div className="stat-card-value is-compact is-success">
                                {waSentCount} / {waDeliveredCount}
                            </div>
                            <p className="stat-card-subtitle m-0">
                                {waReadCount} read · {waFailedCount} failed
                            </p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Responses</span>
                            <div className="stat-card-value is-compact">{waResponsesCount}</div>
                            <p className="stat-card-subtitle m-0">
                                {waOneToOneReplies} student replies · {waOneToOneStaffSent} staff sent
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-8">
                            <ReportGroupedBarChart
                                title="Broadcast Campaign Reach & Engagement"
                                subtitle="Selected recipients vs excluded contacts across recent campaigns"
                                series={[
                                    { key: 'selected', label: 'Selected Recipients', color: '#246b45' },
                                    { key: 'excluded', label: 'Excluded (Opt-out)', color: '#db6810' },
                                ]}
                                groups={waCampaignBarGroups}
                            />
                        </div>

                        <div className="min-w-0 lg:col-span-4">
                            <ReportDonutChart
                                title="Chat &amp; Broadcast Activity Mix"
                                subtitle="Staff outreach vs student replies logged in period"
                                centerValue={waTotalMessages}
                                centerLabel="Messages"
                                slices={waMixSlices}
                                stacked
                            />
                        </div>
                    </div>

                    <div className="overview-panel contacts-data-table-wrap">
                        <div className="px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <h3 className="section-title m-0">WhatsApp Broadcasts ({periodLabel})</h3>
                        </div>
                        <DataTable
                            className="contacts-data-table table-responsive no-rounded"
                            minHeight={240}
                            records={paginatedWhatsAppRows}
                            columns={whatsappColumns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={whatsappRows.length}
                                pageSize={waPageSize}
                                currentPages={state.waPage}
                                activeNumber={(page: number) => setState({ waPage: page })}
                                infoLabel="campaigns"
                                showInfo
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PrivateRouter(ReportsPage);
