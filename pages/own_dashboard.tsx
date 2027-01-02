import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PrivateRouter, Validation } from '@/utils/imports.utils';
import * as Yup from 'yup';
import { useRouter } from 'next/router';
import OverviewStatCards from '@/components/KAHE/OverviewStatCards';
import OwnDashboardReports from '@/components/KAHE/OwnDashboardReports';
import { useOwnDashboardTableColumns, type DashboardTableLayout } from '@/components/KAHE/OwnDashboardTableColumns';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { AssignedByCell, AssignedToCell, resolveAssigneeDisplay } from '@/components/KAHE/AssignmentTableCells';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import {
    buildCallEntriesTableColumns,
    buildEmailTableColumns,
    buildWhatsappTableColumns,
    DashboardEmailPreviewModal,
    fetchCallEntriesData,
    fetchEmailSentData,
    fetchWhatsappChatsData,
} from '@/components/KAHE/DashboardCommTables';
import { DataTable, type DataTableColumn, type DataTableSortStatus } from 'mantine-datatable';
import {
    Calendar,
    UserCheck,
    UserPlus,
    Plus,
    FileSpreadsheet,
    X,
    Users,
    UserX,
    Search,
    Phone,
    PhoneCall,
    Eye,
    Pencil,
    Loader2,
    AlertCircle,
    CalendarClock,
    Clock,
    CheckCircle2,
    ClipboardList,
    GraduationCap,
    CalendarCheck,
    MessageCircle,
    Mail,
} from 'lucide-react';
import Models from '@/imports/models.import';
import moment from 'moment';
import {
    capitalizeFLetter,
    Dropdown,
    Failure,
    getActiveAcademicYearId,
    getActiveAcademicYearLabel,
    getStageBadgeClass,
    Success,
} from '@/utils/functions.utils';
import { buildAcademicContactFields } from '@/utils/academicContact.utils';
import { isSiblingConflictError } from '@/utils/siblingConflict.utils';
import useDebounce from '@/common_component/useDebounce';
import DatePicker from 'react-datepicker';

type SelectOption = { value: string | number; label: string; role?: string };
type StatCardId =
    | 'total_contacts'
    | 'assigned'
    | 'unassigned'
    | 'new_contacts'
    | 'scheduled_followups'
    | 'overdue_followups'
    | 'due_today'
    | 'upcoming_followups'
    | 'completed_followups'
    | 'counselling'
    | 'counselling_appointments'
    | 'admitted'
    | 'total_calls'
    | 'whatsapp_sent'
    | 'email_sent';

const ALL_USERS_OPTION: SelectOption = { value: 'all', label: 'All Users' };
const ALL_ROLES_OPTION: SelectOption = { value: 'all', label: 'All Roles' };
const ALL_CITIES_OPTION: SelectOption = { value: 'All Cities', label: 'All Cities / Districts' };
const ALL_INSTITUTIONS_OPTION: SelectOption = { value: 'All Institutions', label: 'All Karpagam Institutions' };
const ALL_QUALIFICATIONS_OPTION: SelectOption = { value: 'All Qualifications', label: 'All Qualifications (UG / PG / Diploma)' };
const ALL_STAGES_OPTION: SelectOption = { value: 'All Stages', label: 'All Admission Stages' };

const ROLE_OPTIONS: SelectOption[] = [
    ALL_ROLES_OPTION,
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

const PERIOD_OPTIONS = ['All', 'Today', 'This Week', 'Last Week', 'This Month', 'Last Month', 'Last 3 Months', 'This Year', 'Custom'] as const;
type PeriodOption = (typeof PERIOD_OPTIONS)[number];

const PERIOD_PRESET_MAP: Record<Exclude<PeriodOption, 'All'>, string> = {
    Today: 'today',
    'This Week': 'this_week',
    'Last Week': 'last_week',
    'This Month': 'this_month',
    'Last Month': 'last_month',
    'Last 3 Months': 'last_3_months',
    'This Year': 'this_year',
    Custom: 'custom',
};

const STAT_CARD_TITLES: Record<StatCardId, string> = {
    total_contacts: 'Total Contacts',
    assigned: 'Assigned Contacts',
    unassigned: 'Unassigned Contacts',
    new_contacts: 'New Contacts',
    scheduled_followups: 'Follow-ups Scheduled',
    overdue_followups: 'Overdue Follow-ups',
    due_today: 'Due Today Follow-ups',
    upcoming_followups: 'Upcoming Follow-ups',
    completed_followups: 'Completed Follow-ups',
    counselling: 'Counselling',
    counselling_appointments: 'Counselling Appointments',
    admitted: 'Admission Process',
    total_calls: 'Total Calls',
    whatsapp_sent: 'Total WhatsApp Sent',
    email_sent: 'Total Email Sent',
};

const STAT_CARD_TABLE_LAYOUT: Partial<Record<StatCardId, DashboardTableLayout>> = {
    total_contacts: 'contacts',
    new_contacts: 'contacts',
    admitted: 'contacts',
    assigned: 'assignment',
    unassigned: 'assignment',
    scheduled_followups: 'follow_ups',
    overdue_followups: 'follow_ups',
    due_today: 'follow_ups',
    upcoming_followups: 'follow_ups',
    completed_followups: 'follow_ups',
    counselling: 'counselling',
    counselling_appointments: 'appointments',
};

const STAT_CARD_TABLE_ICONS: Record<StatCardId, React.ReactNode> = {
    total_contacts: <Users />,
    assigned: <UserCheck />,
    unassigned: <UserX />,
    new_contacts: <UserPlus />,
    scheduled_followups: <CalendarCheck />,
    overdue_followups: <AlertCircle />,
    due_today: <CalendarClock />,
    upcoming_followups: <Clock />,
    completed_followups: <CheckCircle2 />,
    counselling: <ClipboardList />,
    counselling_appointments: <Calendar />,
    admitted: <GraduationCap />,
    total_calls: <PhoneCall />,
    whatsapp_sent: <MessageCircle />,
    email_sent: <Mail />,
};

const getPeriodDates = (period: PeriodOption): { from: Date | null; to: Date | null } => {
    const today = moment().endOf('day');
    switch (period) {
        case 'Today':
            return { from: moment().startOf('day').toDate(), to: today.toDate() };
        case 'This Week':
            return { from: moment().startOf('week').toDate(), to: moment().endOf('week').toDate() };
        case 'Last Week':
            return {
                from: moment().subtract(1, 'week').startOf('week').toDate(),
                to: moment().subtract(1, 'week').endOf('week').toDate(),
            };
        case 'This Month':
            return { from: moment().startOf('month').toDate(), to: moment().endOf('month').toDate() };
        case 'Last Month':
            return {
                from: moment().subtract(1, 'month').startOf('month').toDate(),
                to: moment().subtract(1, 'month').endOf('month').toDate(),
            };
        case 'Last 3 Months':
            return { from: moment().subtract(3, 'months').startOf('day').toDate(), to: today.toDate() };
        case 'This Year':
            return { from: moment().startOf('year').toDate(), to: moment().endOf('year').toDate() };
        case 'Custom':
        case 'All':
        default:
            return { from: null, to: null };
    }
};

const formatRangeDate = (date: Date | null) => (date ? moment(date).format('DD/MM/YYYY') : 'DD/MM/YYYY');

const RangeDateButton = React.forwardRef<HTMLButtonElement, { value?: string; onClick?: () => void; date?: Date | null }>(
    ({ onClick, date }, ref) => (
        <button
            type="button"
            ref={ref}
            onClick={onClick}
            className="inline-flex items-center gap-2 font-inter text-sm font-medium text-gray-900"
        >
            <span>{formatRangeDate(date ?? null)}</span>
            <Calendar className="h-4 w-4 text-gray-700" />
        </button>
    )
);
RangeDateButton.displayName = 'RangeDateButton';

const mapContactToSidebar = (contact: any | null): ContactDetailData | null => {
    if (!contact) return null;
    const cityStr =
        typeof contact.city === 'object' && contact.city
            ? contact.city?.city_name || contact.city?.name || ''
            : contact.cityName || contact.city || '';
    const countryStr =
        typeof contact.country === 'object' && contact.country
            ? contact.country?.name || contact.country?.country_name || ''
            : contact.countryName || (typeof contact.country === 'string' && !/^\d+$/.test(contact.country) ? contact.country : '');
    const stateStr =
        typeof contact.state === 'object' && contact.state
            ? contact.state?.name || contact.state?.state_name || ''
            : contact.stateName || (typeof contact.state === 'string' && !/^\d+$/.test(contact.state) ? contact.state : '');
    const districtStr =
        typeof contact.district === 'object' && contact.district
            ? contact.district?.name || contact.district?.district_name || ''
            : contact.districtName || (typeof contact.district === 'string' && !/^\d+$/.test(contact.district) ? contact.district : '');

    return {
        id: contact.id,
        studentName: contact.student_name || contact.studentName || 'Student',
        recordNumber: contact.record_number || contact.enquiry_id || contact.enquiryId || '—',
        statusBadge: String(contact.status || contact.admissionStage || 'New'),
        academicYear: contact.academicYear || getActiveAcademicYearLabel() || undefined,
        academicYearId: contact.academicYearId ?? getActiveAcademicYearId(),
        leadSource: contact.lead_source || contact.enquirySource || undefined,
        leadSourceId: contact.enquirySourceId ?? null,
        owner: contact.assigned_to || contact.assignedToName || undefined,
        assignedOwner: contact.assigned_to || contact.assignedToName || undefined,
        assignedToId: contact.assignedToId ?? contact.assigned_to_id ?? null,
        assignedToRole: contact.assigned_role || contact.assignedToRole || undefined,
        assignedDate: contact.assignedDate || undefined,
        callsAttempted: contact.callAttempts ?? contact.calls_count ?? 0,
        callsConnected: contact.successfulContacts ?? contact.calls_connected ?? 0,
        callsCompleted: contact.callsCompleted ?? 0,
        callOutcome: contact.callOutcome || contact.outreach_status || undefined,
        lastOutcome: contact.callOutcome || contact.outreach_status || undefined,
        nextAction: contact.nextActionText || contact.next_action || undefined,
        remarks: contact.remarks ?? contact.remark ?? null,
        followUpStatus: contact.followUpStatus ?? contact.follow_up_status ?? null,
        nextFollowUpDate: contact.nextFollowUpDate || contact.follow_up_date || null,
        nextFollowUpTime: contact.nextFollowUpTime || null,
        counsellingStatus: contact.counsellingStatus ?? contact.counselling_status ?? null,
        counsellingRemark: contact.counsellingRemark ?? contact.counselling_remark ?? null,
        referredByStaffName: contact.referredByStaffName ?? contact.referred_counsellor ?? null,
        referralReason: contact.referralReason ?? null,
        upcomingCounsellingAppointment: contact.upcomingCounsellingAppointment ?? null,
        mobile: contact.phone_number || contact.mobile || undefined,
        email: contact.email || undefined,
        parentName: contact.parent_name || contact.parentName || undefined,
        parentMobile: contact.parent_phone && contact.parent_phone !== '-' ? contact.parent_phone : contact.parentMobile || undefined,
        parentRelation: contact.parentRelation || undefined,
        country: countryStr || undefined,
        countryId: contact.countryId ?? null,
        state: stateStr || undefined,
        stateId: contact.stateId ?? null,
        district: districtStr || undefined,
        districtId: contact.districtId ?? null,
        city: cityStr || undefined,
        cityId: contact.cityId ?? null,
        address: contact.address || contact.area || undefined,
        qualification: contact.currentQualification || contact.qualification || undefined,
        currentQualification: contact.currentQualification || contact.qualification || undefined,
        qualificationId: contact.currentQualificationId ?? contact.qualificationId ?? null,
        educationLevel: contact.educationLevel || undefined,
        institution: contact.interestedInstitution || contact.institution || undefined,
        institutionId: contact.interestedInstitutionId ?? contact.institutionId ?? null,
        course: contact.interestedCourse || contact.target_course || undefined,
        courseId: contact.interestedCourseId ?? contact.courseId ?? null,
        specialization: contact.interestedSpecialization || contact.specialization || undefined,
        school: contact.schoolOrCollege || contact.school || undefined,
        board: contact.boardOrUniversity || contact.board || undefined,
        stream: contact.streamOrDegree || contact.stream || undefined,
        marks10th: contact.tenthPercentage || contact.marks10th || undefined,
        twelfthPercentage: contact.twelfthPercentage || undefined,
        cutoffScore: contact.cutoffScore || undefined,
        hostel: contact.hostelRequired ?? contact.hostel,
        transport: contact.transportRequired ?? contact.transport,
        scholarship: contact.scholarshipInterest ?? contact.scholarship,
        applicationNo: contact.applicationNumber || contact.applicationNo || undefined,
    };
};

function DashboardCustomTabs() {
    const router = useRouter();
    const [selectedStatCard, setSelectedStatCard] = useState<StatCardId | null>(null);
    const [datePeriod, setDatePeriod] = useState<PeriodOption>('This Month');

    const [state, setState] = useState(() => {
        const initialDates = getPeriodDates('This Month');
        return {
        // Dashboard API State
        dashboardLoading: false,
        dashboardResponse: null as any,
        dashboardUser: null as string | null,

        // Top Dashboard Filters
        from_date: initialDates.from as Date | null,
        to_date: initialDates.to as Date | null,
        roleFilter: ALL_ROLES_OPTION as SelectOption,
        userFilter: ALL_USERS_OPTION as SelectOption,
        userOptions: [ALL_USERS_OPTION] as SelectOption[],
        userPage: 1,
        userHasNext: null as string | null,
        userLoading: false,

        // Modals & Drawers
        isOpenAddContact: false,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        actionContact: null as any,

        // Stat Card Table Data State (API-driven, mirrors all_contacts.tsx)
        tableLoading: false,
        contactList: [] as any[],
        whatsappAllList: [] as any[],
        whatsappList: [] as any[],
        emailList: [] as any[],
        callEntryList: [] as any[],
        previewEmail: null as any,
        tableTotalRecords: 0,
        tablePage: 1,
        tablePageSize: 10,
        tableSortStatus: { columnAccessor: 'enquiry_id', direction: 'desc' } as DataTableSortStatus,

        // Stat Card Table Filter State
        tableSearch: '',
        cityFilter: ALL_CITIES_OPTION as SelectOption,
        institutionFilter: ALL_INSTITUTIONS_OPTION as SelectOption,
        qualificationFilter: ALL_QUALIFICATIONS_OPTION as SelectOption,
        stageFilter: ALL_STAGES_OPTION as SelectOption,

        // Master Dropdowns for Table Filters
        cityOptions: [ALL_CITIES_OPTION] as SelectOption[],
        cityPage: 1,
        cityHasNext: null as string | null,
        cityLoading: false,

        institutionOptions: [ALL_INSTITUTIONS_OPTION] as SelectOption[],
        institutionPage: 1,
        institutionHasNext: null as string | null,
        institutionLoading: false,

        qualificationOptions: [ALL_QUALIFICATIONS_OPTION] as SelectOption[],
        qualificationPage: 1,
        qualificationHasNext: null as string | null,
        qualificationLoading: false,

        stageOptions: [ALL_STAGES_OPTION] as SelectOption[],
        stagePage: 1,
        stageHasNext: null as string | null,
        stageLoading: false,
        };
    });

    const updateState = (newState: Partial<typeof state>) => {
        setState((prevState) => ({
            ...prevState,
            ...newState,
        }));
    };

    const debouncedTableSearch = useDebounce(state.tableSearch, 500);
    const isInitialDashboardLoad = useRef(true);
    const prevDashboardDeps = useRef<string | null>(null);
    const prevTableDeps = useRef<string | null>(null);

    // =========================================================================
    // 1. FILTER DROPDOWN API FUNCTIONS (refer all_contacts.tsx)
    // =========================================================================

    const loadUserList = async (role?: string | number | null) => {
        const effectiveRole = role !== undefined ? role : state.roleFilter?.value;
        const apiRole = effectiveRole && String(effectiveRole) !== 'all' ? String(effectiveRole) : 'all';
        try {
            updateState({ userLoading: true });
            const res: any = await Models.user.userList(1, { role: apiRole });
            const list = res?.data ?? res?.results ?? [];
            const mapped: SelectOption[] = (Array.isArray(list) ? list : []).map((u: any) => ({
                value: u?.id,
                label:
                    u?.name ||
                    [u?.first_name, u?.last_name].filter(Boolean).join(' ') ||
                    u?.username ||
                    `Staff #${u?.id}`,
                role: String(u?.role ?? u?.staff_role ?? u?.user_role ?? '').toLowerCase(),
            }));
            const opts: SelectOption[] = [ALL_USERS_OPTION, ...mapped];
            setState((prev) => {
                const stillValid = opts.some((o) => String(o.value) === String(prev.userFilter?.value));
                return {
                    ...prev,
                    userOptions: opts,
                    userFilter: stillValid ? prev.userFilter : ALL_USERS_OPTION,
                    userPage: 1,
                    userHasNext: res?.meta?.next ?? null,
                    userLoading: false,
                };
            });
        } catch (error) {
            updateState({ userLoading: false });
            console.log('loadUserList error:', error);
        }
    };

    const loadMoreUserList = async () => {
        if (!state.userHasNext || state.userLoading) return;
        const apiRole =
            state.roleFilter?.value && String(state.roleFilter.value) !== 'all'
                ? String(state.roleFilter.value)
                : 'all';
        try {
            updateState({ userLoading: true });
            const nextPage = (state.userPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: apiRole });
            const list = res?.data ?? res?.results ?? [];
            const mapped: SelectOption[] = (Array.isArray(list) ? list : []).map((u: any) => ({
                value: u?.id,
                label:
                    u?.name ||
                    [u?.first_name, u?.last_name].filter(Boolean).join(' ') ||
                    u?.username ||
                    `Staff #${u?.id}`,
                role: String(u?.role ?? u?.staff_role ?? u?.user_role ?? '').toLowerCase(),
            }));
            updateState({
                userOptions: [...state.userOptions, ...mapped],
                userPage: nextPage,
                userHasNext: res?.meta?.next ?? null,
                userLoading: false,
            });
        } catch (error) {
            updateState({ userLoading: false });
            console.log('loadMoreUserList error:', error);
        }
    };

    const loadCityList = async () => {
        try {
            updateState({ cityLoading: true });
            const res: any = await Models.masters.city_list(1);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                cityOptions: [ALL_CITIES_OPTION, ...(Dropdown(list, 'name') || [])],
                cityPage: 1,
                cityHasNext: res?.meta?.next ?? null,
                cityLoading: false,
            });
        } catch (error) {
            updateState({ cityLoading: false });
            console.log('loadCityList error:', error);
        }
    };

    const loadMoreCityList = async () => {
        if (!state.cityHasNext || state.cityLoading) return;
        try {
            updateState({ cityLoading: true });
            const nextPage = (state.cityPage || 1) + 1;
            const res: any = await Models.masters.city_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                cityOptions: [...state.cityOptions, ...(Dropdown(list, 'name') || [])],
                cityPage: nextPage,
                cityHasNext: res?.meta?.next ?? null,
                cityLoading: false,
            });
        } catch (error) {
            updateState({ cityLoading: false });
            console.log('loadMoreCityList error:', error);
        }
    };

    const loadInstitutionList = async () => {
        try {
            updateState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                institutionOptions: [ALL_INSTITUTIONS_OPTION, ...(Dropdown(list, 'name') || [])],
                institutionPage: 1,
                institutionHasNext: res?.meta?.next ?? null,
                institutionLoading: false,
            });
        } catch (error) {
            updateState({ institutionLoading: false });
            console.log('loadInstitutionList error:', error);
        }
    };

    const loadMoreInstitutionList = async () => {
        if (!state.institutionHasNext || state.institutionLoading) return;
        try {
            updateState({ institutionLoading: true });
            const nextPage = (state.institutionPage || 1) + 1;
            const res: any = await Models.masters.institute_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                institutionOptions: [...state.institutionOptions, ...(Dropdown(list, 'name') || [])],
                institutionPage: nextPage,
                institutionHasNext: res?.meta?.next ?? null,
                institutionLoading: false,
            });
        } catch (error) {
            updateState({ institutionLoading: false });
            console.log('loadMoreInstitutionList error:', error);
        }
    };

    const loadQualificationList = async () => {
        try {
            updateState({ qualificationLoading: true });
            const res: any = await Models.masters.qualification_list(1);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                qualificationOptions: [ALL_QUALIFICATIONS_OPTION, ...(Dropdown(list, 'name') || [])],
                qualificationPage: 1,
                qualificationHasNext: res?.meta?.next ?? null,
                qualificationLoading: false,
            });
        } catch (error) {
            updateState({ qualificationLoading: false });
            console.log('loadQualificationList error:', error);
        }
    };

    const loadMoreQualificationList = async () => {
        if (!state.qualificationHasNext || state.qualificationLoading) return;
        try {
            updateState({ qualificationLoading: true });
            const nextPage = (state.qualificationPage || 1) + 1;
            const res: any = await Models.masters.qualification_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                qualificationOptions: [...state.qualificationOptions, ...(Dropdown(list, 'name') || [])],
                qualificationPage: nextPage,
                qualificationHasNext: res?.meta?.next ?? null,
                qualificationLoading: false,
            });
        } catch (error) {
            updateState({ qualificationLoading: false });
            console.log('loadMoreQualificationList error:', error);
        }
    };

    const loadStageList = async () => {
        try {
            updateState({ stageLoading: true });
            const res: any = await Models.masters.stage_list(1);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                stageOptions: [ALL_STAGES_OPTION, ...(Dropdown(list, 'name') || [])],
                stagePage: 1,
                stageHasNext: res?.meta?.next ?? null,
                stageLoading: false,
            });
        } catch (error) {
            updateState({ stageLoading: false });
            console.log('loadStageList error:', error);
        }
    };

    const loadMoreStageList = async () => {
        if (!state.stageHasNext || state.stageLoading) return;
        try {
            updateState({ stageLoading: true });
            const nextPage = (state.stagePage || 1) + 1;
            const res: any = await Models.masters.stage_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            updateState({
                stageOptions: [...state.stageOptions, ...(Dropdown(list, 'name') || [])],
                stagePage: nextPage,
                stageHasNext: res?.meta?.next ?? null,
                stageLoading: false,
            });
        } catch (error) {
            updateState({ stageLoading: false });
            console.log('loadMoreStageList error:', error);
        }
    };

    // =========================================================================
    // 2. DASHBOARD API BODY BUILDER & FETCH FUNCTIONS
    // =========================================================================

    const dashboardBodyData = () => {
        const body: Record<string, any> = {};

        // body.team = false;

        if (datePeriod && datePeriod !== 'All') {
            body.date_preset = PERIOD_PRESET_MAP[datePeriod];
            if (datePeriod === 'Custom') {
                if (state.from_date) body.date_from = moment(state.from_date).format('YYYY-MM-DD');
                if (state.to_date) body.date_to = moment(state.to_date).format('YYYY-MM-DD');
            }
        }

        if (state.roleFilter?.value && String(state.roleFilter.value) !== 'all') {
            body.role = String(state.roleFilter.value);
        }

        if (state.userFilter?.value && String(state.userFilter.value) !== 'all') {
            body.staff_id = state.userFilter.value;
        }

        return body;
    };

    const getDashboardData = async () => {
        try {
            updateState({ dashboardLoading: true });
            const body = dashboardBodyData();
            const res: any = await Models.report.dashboard(body);
            const payload = res?.data ?? res ?? null;
            updateState({
                dashboardResponse: payload,
                dashboardUser: body.staff_id ? String(state.userFilter?.label || 'User') : null,
                dashboardLoading: false,
            });
        } catch (error) {
            updateState({ dashboardLoading: false });
            console.log('getDashboardData error:', error);
        }
    };

    // =========================================================================
    // 3. CONTACTS BASE FILTER BODY, COUNTS & ROW MAPPER (refer all_contacts.tsx)
    // =========================================================================

    const scheduledDateRange = (fromKey: string, toKey: string) => {
        const range: Record<string, string> = {};
        if (datePeriod && datePeriod !== 'All') {
            if (state.from_date) range[fromKey] = moment(state.from_date).format('YYYY-MM-DD');
            if (state.to_date) range[toKey] = moment(state.to_date).format('YYYY-MM-DD');
        }
        return range;
    };

    const baseContactBodyData = (dateFilter: 'default' | 'follow_up' | 'allocation' = 'default') => {
        const body: Record<string, any> = {
            page_size: state.tablePageSize || 10,
            pagination: true,
        };

        const hasRoleFilter = Boolean(state.roleFilter?.value && String(state.roleFilter.value) !== 'all');
        const hasUserFilter = Boolean(state.userFilter?.value && String(state.userFilter.value) !== 'all');
        if (hasRoleFilter || hasUserFilter) {
            body.team = true;
        }

        if (dateFilter === 'follow_up') {
            Object.assign(body, scheduledDateRange('from_follow_up_scheduled_date', 'to_follow_up_scheduled_date'));
        } else if (dateFilter === 'allocation') {
            body.date_field = 'allocation_date';
            if (datePeriod && datePeriod !== 'All') {
                body.date_preset = PERIOD_PRESET_MAP[datePeriod];
                if (datePeriod === 'Custom') {
                    if (state.from_date) body.from_allocation_date = moment(state.from_date).format('YYYY-MM-DD');
                    if (state.to_date) body.to_allocation_date = moment(state.to_date).format('YYYY-MM-DD');
                }
            }
        } else if (datePeriod && datePeriod !== 'All') {
            body.date_preset = PERIOD_PRESET_MAP[datePeriod];
            if (datePeriod === 'Custom') {
                if (state.from_date) body.date_from = moment(state.from_date).format('YYYY-MM-DD');
                if (state.to_date) body.date_to = moment(state.to_date).format('YYYY-MM-DD');
            }
        }

        if (hasRoleFilter) {
            body.role = String(state.roleFilter.value);
        }

        if (hasUserFilter) {
            body.staff_id = state.userFilter.value;
        }

        if (debouncedTableSearch?.trim()) {
            body.search = debouncedTableSearch.trim();
        }

        if (state.cityFilter?.value && String(state.cityFilter.value) !== ALL_CITIES_OPTION.value) {
            body.city_id = state.cityFilter.value;
        }

        if (state.institutionFilter?.value && String(state.institutionFilter.value) !== ALL_INSTITUTIONS_OPTION.value) {
            body.institution = state.institutionFilter.value;
        }

        if (
            state.qualificationFilter?.value &&
            String(state.qualificationFilter.value) !== ALL_QUALIFICATIONS_OPTION.value
        ) {
            const q = String(state.qualificationFilter.label || state.qualificationFilter.value).toLowerCase();
            if (q.includes('ug')) body.qualification_level = 'UG';
            else if (q.includes('pg')) body.qualification_level = 'PG';
            else if (q.includes('diploma')) body.qualification_level = 'Diploma';
            else body.qualification_level = state.qualificationFilter.value;
        }

        if (state.stageFilter?.value && String(state.stageFilter.value) !== ALL_STAGES_OPTION.value) {
            body.stage_id = state.stageFilter.value;
        }

        if (state.tableSortStatus?.columnAccessor && state.tableSortStatus?.direction) {
            body.sort_field = state.tableSortStatus.columnAccessor;
            body.sort_dir = state.tableSortStatus.direction;
        }

        return body;
    };

    const mapContactTableData = (res: any) => {
        const rawList = res?.data || res?.results || (Array.isArray(res) ? res : []);
        const data = (Array.isArray(rawList) ? rawList : []).map((item: any) => {
            const assignee = resolveAssigneeDisplay(item);
            const apiAssignedName = String(item?.assignedToName || '').trim();
            const assignedName = assignee.name || apiAssignedName;
            const assignedToId = item?.assignedToId ?? item?.assigned_to?.id ?? item?.assignedTo?.id ?? null;

            return {
                ...item,
                allData: item,
                id: item?.id,
                student_name: capitalizeFLetter(item?.studentName || item?.student_name) || '',
                badge: item?.siblings_count && Number(item?.siblings_count) > 0 ? 'Sibling' : item?.badge || '',
                enquiry_id:
                    item?.enquiryId ||
                    item?.enquiry_id ||
                    (item?.id ? `KRP-2026-${String(item?.id).padStart(5, '0')}` : '—'),
                record_number:
                    item?.enquiryId ||
                    item?.record_number ||
                    item?.record_no ||
                    item?.enquiry_id ||
                    (item?.id ? `KRP-2026-${String(item?.id).replace(/\D/g, '').padStart(5, '0') || '00000'}` : '—'),
                qualification:
                    capitalizeFLetter(item?.currentQualification) ||
                    capitalizeFLetter(item?.educationLevel) ||
                    capitalizeFLetter(item?.education_qualification?.qualification) ||
                    capitalizeFLetter(item?.qualification) ||
                    '—',
                phone_number: item?.mobile || item?.phone_number || '',
                parent_phone: item?.parentMobile || item?.secondary_phone_number || item?.parent_phone || '-',
                parent_name: capitalizeFLetter(item?.parentName || item?.parent_name) || '',
                city: capitalizeFLetter(item?.city?.city_name || item?.city) || '—',
                area: capitalizeFLetter(item?.address || item?.preferred_location || item?.location || item?.area) || '',
                target_course:
                    capitalizeFLetter(item?.interestedCourse) ||
                    capitalizeFLetter(item?.target_course) ||
                    capitalizeFLetter(item?.course_specialization?.name) ||
                    '—',
                institution:
                    item?.interestedInstitution ||
                    capitalizeFLetter(item?.preferred_institution?.name) ||
                    capitalizeFLetter(item?.institution) ||
                    '—',
                lead_source:
                    item?.enquirySource ||
                    capitalizeFLetter(item?.lead_source_category?.name) ||
                    capitalizeFLetter(item?.lead_source?.source) ||
                    capitalizeFLetter(item?.lead_source) ||
                    '—',
                outreach_status: item?.callOutcome || item?.outreach_status || '',
                assigned_to: assignedName || (assignedToId != null ? apiAssignedName || 'Assigned' : 'Unassigned'),
                assignedToName: apiAssignedName || assignedName,
                assignedToId,
                assigned_role: assignee.role || item?.assignedToRole || item?.assigned_role || '',
                assigned_by: capitalizeFLetter(item?.assignedByName || item?.createdByName || ''),
                assigned_by_role: item?.assignedByRole || item?.assignerRole || '',
                assigned_to_id: assignedToId,
                status:
                    item?.admissionStage ||
                    capitalizeFLetter(item?.status?.status) ||
                    capitalizeFLetter(item?.status) ||
                    'New',
                follow_up_status: item?.followUpStatus || item?.follow_up_status || null,
                follow_up_date: item?.nextFollowUpDate || item?.follow_up_date || item?.next_followup || '',
                calls_count: item?.callAttempts ?? item?.callsCompleted ?? 0,
                calls_connected: item?.successfulContacts ?? 0,
                next_action: item?.nextActionText || '',
                remark: capitalizeFLetter(item?.remark) || '',
            };
        });

        const meta = res?.meta || {};
        updateState({
            contactList: data,
            tableTotalRecords: meta.total ?? data.length,
            tablePage: meta.page ?? 1,
        });
    };

    // =========================================================================
    // 4. SEPARATE TABLE DATA BODY BUILDERS & API FUNCTIONS FOR EACH STAT CARD
    // =========================================================================

    // Card 1: Total Contacts
    const totalContactsBodyData = () => {
        const body = baseContactBodyData();
        return body;
    };

    const getTotalContactsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = totalContactsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getTotalContactsTableData error:', error);
        }
    };

    // Card 2: Assigned Contacts
    const assignedContactsBodyData = () => {
        const body = baseContactBodyData();
        body.quick_tab = 'assigned';
        return body;
    };

    const getAssignedContactsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = assignedContactsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getAssignedContactsTableData error:', error);
        }
    };

    // Card 3: Unassigned Contacts
    const unassignedContactsBodyData = () => {
        const body = baseContactBodyData();
        body.quick_tab = 'unassigned';
        return body;
    };

    const getUnassignedContactsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = unassignedContactsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getUnassignedContactsTableData error:', error);
        }
    };

    // Card 4: New Contacts
    const newContactsBodyData = () => {
        const body = baseContactBodyData();
        body.quick_tab = 'new';
        return body;
    };

    const getNewContactsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = newContactsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getNewContactsTableData error:', error);
        }
    };

    // Card 5: Overdue Follow-ups
    const overdueFollowUpsBodyData = () => {
        const body = baseContactBodyData('follow_up');
        body.followup_tab = 'overdue';
        return body;
    };

    const getOverdueFollowUpsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = overdueFollowUpsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getOverdueFollowUpsTableData error:', error);
        }
    };

    // Card 6: Due Today Follow-ups
    const dueTodayFollowUpsBodyData = () => {
        const body = baseContactBodyData('follow_up');
        body.followup_tab = 'due_today';
        return body;
    };

    const getDueTodayFollowUpsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = dueTodayFollowUpsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getDueTodayFollowUpsTableData error:', error);
        }
    };

    // Card 7: Upcoming Follow-ups
    const upcomingFollowUpsBodyData = () => {
        const body = baseContactBodyData('follow_up');
        body.followup_tab = 'upcoming';
        if (datePeriod === 'Last 3 Months') {
            body.to_follow_up_scheduled_date = moment().endOf('month').format('YYYY-MM-DD');
        }
        return body;
    };

    const getUpcomingFollowUpsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = upcomingFollowUpsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getUpcomingFollowUpsTableData error:', error);
        }
    };

    // Card 8: Completed Follow-ups
    const completedFollowUpsBodyData = () => {
        const body = baseContactBodyData('follow_up');
        body.followup_tab = 'completed';
        return body;
    };

    const getCompletedFollowUpsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = completedFollowUpsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getCompletedFollowUpsTableData error:', error);
        }
    };

    const isSelectedUserCounsellor = () => {
        if (!state.userFilter?.value || String(state.userFilter.value) === 'all') return false;
        const selectedRole = String(state.roleFilter?.value ?? 'all').toLowerCase();
        if (selectedRole.includes('counsellor') || selectedRole.includes('counselor')) return true;
        const matched = state.userOptions.find(
            (o) => String(o.value) === String(state.userFilter?.value)
        );
        const userRole = String(matched?.role ?? state.userFilter?.role ?? '').toLowerCase();
        return userRole.includes('counsellor') || userRole.includes('counselor');
    };

    // Card 9: Counselling Active
    const counsellingContactsBodyData = () => {
        const body = baseContactBodyData('allocation');
        body.quick_tab = 'counselling';
        if (isSelectedUserCounsellor()) {
            body.counsellor_id = state.userFilter.value;
            delete body.staff_id;
        }
        return body;
    };

    const getCounsellingContactsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = counsellingContactsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getCounsellingContactsTableData error:', error);
        }
    };

    // Counselling Appointments (refer /counsellor/queue appointments table)
    const counsellingAppointmentsBodyData = () => {
        const body: Record<string, any> = {
            page_size: state.tablePageSize || 10,
            pagination: true,
            ...scheduledDateRange('from_appointment_scheduled_date', 'to_appointment_scheduled_date'),
        };

        if (isSelectedUserCounsellor()) {
            body.counsellor_id = state.userFilter.value;
        }

        if (debouncedTableSearch?.trim()) {
            body.search = debouncedTableSearch.trim();
        }

        if (state.institutionFilter?.value && String(state.institutionFilter.value) !== ALL_INSTITUTIONS_OPTION.value) {
            body.institution = state.institutionFilter.value;
        }

        return body;
    };

    const mapAppointmentTableData = (res: any, page: number) => {
        const rawList = res?.data || res?.results || (Array.isArray(res) ? res : []);
        const data = (Array.isArray(rawList) ? rawList : []).map((item: any) => {
            const contact = item?.contact || {};
            const appointmentDate = item?.date || '';
            const dateLabel = appointmentDate && moment(appointmentDate).isValid() ? moment(appointmentDate).format('YYYY-MM-DD') : '';
            const contactId = item?.contactId ?? contact?.id ?? null;
            const recordNumber = contact?.enquiryId || '';
            const studentName = capitalizeFLetter(contact?.studentName) || '';
            const course = capitalizeFLetter(contact?.interestedCourse) || '';
            const city = capitalizeFLetter(contact?.city?.city_name || contact?.city?.name || contact?.city) || '';

            return {
                id: String(item?.id ?? ''),
                contact_id: contactId,
                counsellor_id: item?.counsellorId ?? null,
                record_number: recordNumber,
                student_name: studentName,
                date_label: dateLabel,
                time: item?.time || '',
                course,
                referred_by_staff_name: contact?.referredByStaffName || '',
                status: String(item?.status || ''),
                contact: {
                    ...contact,
                    id: contactId,
                    student_name: studentName,
                    enquiry_id: recordNumber,
                    record_number: recordNumber,
                    phone_number: String(contact?.mobile || ''),
                    email: String(contact?.email || ''),
                    city,
                    institution: contact?.interestedInstitution || '',
                    target_course: course,
                    status: contact?.admissionStage || 'Counselling',
                    assigned_to: item?.counsellorName || contact?.assignedToName || '',
                    outreach_status: contact?.callOutcome || '',
                    calls_count: Number(contact?.callAttempts ?? 0),
                    follow_up_date: item?.followUpDate || dateLabel,
                    nextFollowUpTime: item?.followUpTime || item?.time || null,
                    counsellingStatus: contact?.counsellingStatus || item?.status || null,
                    next_action: item?.notes || '',
                },
            };
        });

        const meta = res?.meta || {};
        const pageSize = state.tablePageSize || 10;
        const isUnpaginated = data.length > pageSize;
        updateState({
            contactList: isUnpaginated ? data.slice((page - 1) * pageSize, page * pageSize) : data,
            tableTotalRecords: meta.total ?? res?.count ?? data.length,
            tablePage: isUnpaginated ? page : meta.page ?? page,
        });
    };

    const getCounsellingAppointmentsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = counsellingAppointmentsBodyData();
            const res: any = await Models.contacts.counselling_appointments_list('', body, page);
            mapAppointmentTableData(res, page);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getCounsellingAppointmentsTableData error:', error);
        }
    };

    // Card 10: Admitted
    const admittedContactsBodyData = () => {
        const body = baseContactBodyData();
        body.stage = 'Admitted';
        return body;
    };

    const getAdmittedContactsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = admittedContactsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getAdmittedContactsTableData error:', error);
        }
    };

    // Card 11: Follow-ups Scheduled
    const scheduledFollowUpsBodyData = () => {
        const body = baseContactBodyData('follow_up');
        body.followup_tab = 'all';
        return body;
    };

    const getScheduledFollowUpsTableData = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const body = scheduledFollowUpsBodyData();
            const res: any = await Models.contacts.list(page, body);
            mapContactTableData(res);
            updateState({ tableLoading: false });
        } catch (error) {
            updateState({ tableLoading: false, contactList: [], tableTotalRecords: 0 });
            console.log('getScheduledFollowUpsTableData error:', error);
        }
    };

    const fetchWhatsappChatsTable = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const hasRole = Boolean(state.roleFilter?.value && String(state.roleFilter.value) !== 'all');
            const staffId =
                state.userFilter?.value && String(state.userFilter.value) !== 'all'
                    ? state.userFilter.value
                    : null;
            const result = await fetchWhatsappChatsData({
                datePeriod,
                fromDate: state.from_date,
                toDate: state.to_date,
                search: debouncedTableSearch || '',
                staffId,
                team: hasRole ? true : null,
                staffRole: hasRole ? String(state.roleFilter.value) : null,
                page,
                pageSize: state.tablePageSize || 10,
            });
            updateState({
                whatsappAllList: result.allRows,
                whatsappList: result.pageRows,
                tableTotalRecords: result.total,
                tablePage: result.page,
                tableLoading: false,
            });
        } catch (error) {
            updateState({
                tableLoading: false,
                whatsappAllList: [],
                whatsappList: [],
                tableTotalRecords: 0,
            });
            console.log('fetchWhatsappChatsTable error:', error);
        }
    };

    const fetchEmailTable = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const hasRole = Boolean(state.roleFilter?.value && String(state.roleFilter.value) !== 'all');
            const staffId =
                state.userFilter?.value && String(state.userFilter.value) !== 'all'
                    ? state.userFilter.value
                    : null;
            const result = await fetchEmailSentData({
                datePeriod,
                fromDate: state.from_date,
                toDate: state.to_date,
                search: debouncedTableSearch || '',
                staffId,
                team: hasRole ? true : null,
                staffRole: hasRole ? String(state.roleFilter.value) : null,
                page,
                pageSize: state.tablePageSize || 10,
            });
            updateState({
                emailList: result.rows,
                tableTotalRecords: result.total,
                tablePage: result.page,
                tableLoading: false,
            });
        } catch (error) {
            updateState({
                tableLoading: false,
                emailList: [],
                tableTotalRecords: 0,
            });
            console.log('fetchEmailTable error:', error);
        }
    };

    const fetchCallEntriesTable = async (page = 1) => {
        try {
            updateState({ tableLoading: true });
            const hasRole = Boolean(state.roleFilter?.value && String(state.roleFilter.value) !== 'all');
            const staffId =
                state.userFilter?.value && String(state.userFilter.value) !== 'all'
                    ? state.userFilter.value
                    : null;
            const result = await fetchCallEntriesData({
                datePeriod,
                fromDate: state.from_date,
                toDate: state.to_date,
                search: debouncedTableSearch || '',
                staffId,
                team: hasRole ? true : null,
                staffRole: hasRole ? String(state.roleFilter.value) : null,
                page,
                pageSize: state.tablePageSize || 10,
            });
            updateState({
                callEntryList: result.rows,
                tableTotalRecords: result.total,
                tablePage: result.page,
                tableLoading: false,
            });
        } catch (error) {
            updateState({
                tableLoading: false,
                callEntryList: [],
                tableTotalRecords: 0,
            });
            console.log('fetchCallEntriesTable error:', error);
        }
    };

    const fetchTableForCard = (cardId: StatCardId, page = 1) => {
        switch (cardId) {
            case 'total_contacts':
                return getTotalContactsTableData(page);
            case 'assigned':
                return getAssignedContactsTableData(page);
            case 'unassigned':
                return getUnassignedContactsTableData(page);
            case 'new_contacts':
                return getNewContactsTableData(page);
            case 'overdue_followups':
                return getOverdueFollowUpsTableData(page);
            case 'due_today':
                return getDueTodayFollowUpsTableData(page);
            case 'upcoming_followups':
                return getUpcomingFollowUpsTableData(page);
            case 'completed_followups':
                return getCompletedFollowUpsTableData(page);
            case 'counselling':
                return getCounsellingContactsTableData(page);
            case 'counselling_appointments':
                return getCounsellingAppointmentsTableData(page);
            case 'admitted':
                return getAdmittedContactsTableData(page);
            case 'scheduled_followups':
                return getScheduledFollowUpsTableData(page);
            case 'total_calls':
                return fetchCallEntriesTable(page);
            case 'whatsapp_sent':
                return fetchWhatsappChatsTable(page);
            case 'email_sent':
                return fetchEmailTable(page);
        }
    };

    const handleStatCardClick = (cardId: StatCardId) => {
        setSelectedStatCard(cardId);
        const switchesAppointmentLayout =
            (cardId === 'counselling_appointments') !== (selectedStatCard === 'counselling_appointments');
        updateState(switchesAppointmentLayout ? { tablePage: 1, contactList: [], tableTotalRecords: 0 } : { tablePage: 1 });
        fetchTableForCard(cardId, 1);
    };

    // ── Create Contact (refer all_contacts.tsx) ──────────────────────────────
    const buildContactPayload = (payload: Record<string, any>) => {
        const track = payload.academicTrack ? String(payload.academicTrack) : '';
        let educationLevel: string | null = payload.educationLevel || null;
        if (!educationLevel && track) {
            if (track.includes('PG')) educationLevel = 'PG';
            else if (track.includes('Diploma')) educationLevel = 'Diploma';
            else if (track.includes('UG') || track.includes('12th')) educationLevel = 'UG';
        }

        return {
            academicYearId: payload.academicYearId ?? getActiveAcademicYearId(),
            academicYear: payload.academicYear || getActiveAcademicYearLabel() || null,
            studentName: payload.studentName?.trim() || '',
            mobile: payload.mobile?.trim() || '',
            email: payload.email?.trim() || '',
            parentName: payload.parentName?.trim() || '',
            parentRelation: payload.relation?.value ?? null,
            parentMobile: payload.parentMobile?.trim() || '',
            country: payload.country?.value ?? null,
            state: payload.state?.value ?? null,
            district: payload.district?.value ?? null,
            countryId: payload.country?.value ?? null,
            stateId: payload.state?.value ?? null,
            districtId: payload.district?.value ?? null,
            city: payload.city?.value ?? null,
            educationLevel,
            ...buildAcademicContactFields({
                academicTrack: track,
                resultPending: payload.resultPending,
                qualification: payload.qualifyingBoard,
                includeEmptyQualification: Boolean(payload.includeEmptyQualification),
                schoolOrCollege: payload.schoolName,
                boardOrUniversity: payload.board,
                streamOrDegree: payload.stream,
                majorGroupId: payload.majorGroup?.value ?? payload.majorGroupId ?? null,
                tenthPercentage: payload.tenthMarks,
                twelfthPercentage: payload.twelfthMarks,
                passingYear: payload.passingYear,
                cutoffScore: payload.cutoffScore,
                degreeMarks: payload.degreeMarks,
                entranceScore: payload.entranceScore,
                admissionEntryType: payload.admissionEntryType,
            }),
            schoolTypeId: payload.schoolType?.value ?? payload.schoolTypeId ?? null,
            interestedInstitution: payload.institution?.value ?? null,
            interestedStreamId: payload.interestStream?.value ?? null,
            degreeLevelId: payload.degreeLevel?.value ?? null,
            interestedCourse: payload.course?.value ?? null,
            interestedSpecialization: payload.specialization?.value ?? null,
            enquirySource: payload.leadSource?.value ?? null,
            refSourceType: payload.reference?.value ?? null,
            assignedToId:
                payload.assignment === 'telecaller'
                    ? payload.telecaller?.value ?? null
                    : payload.assignment === 'counsellor'
                      ? payload.counsellor?.value ?? null
                      : null,
            whatsappOptIn: payload.whatsappOptIn ?? true,
            ...(payload.approveSibling ? { approveSibling: true } : {}),
        };
    };

    const formatFileSizeLabel = (bytes: number) => {
        if (!bytes || bytes < 1024) return `${Math.max(1, bytes || 0)} B`;
        if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const handleCreateContact = async (payload: Record<string, any>) => {
        try {
            const body = buildContactPayload(payload);

            await Validation.createStudentContactValidation.validate(body, { abortEarly: false });

            const res: any = await Models.contacts.create(body);
            const contactId = res?.data?.id ?? res?.id;

            if (contactId && payload.documentFile instanceof File) {
                const file: File = payload.documentFile;
                const documentBody = {
                    contactId,
                    docType:
                        typeof payload.documentType === 'object'
                            ? payload.documentType?.label || ''
                            : payload.documentType || '',
                    fileName: file.name,
                    storagePath: `/uploads/${file.name}`,
                    fileSizeLabel: formatFileSizeLabel(file.size),
                    mimeType: file.type || 'application/octet-stream',
                    notes: payload.notes?.trim() || '',
                };

                await Models.contacts.upload_document(documentBody);
            }

            Success('Contact created successfully');
            updateState({ isOpenAddContact: false });
            router.push('/contacts/all_contacts?scope=own');
        } catch (error: any) {
            if (error instanceof Yup.ValidationError) {
                const validationErrors: Record<string, string> = {};
                error.inner.forEach((err) => {
                    if (err.path) validationErrors[err.path] = err.message;
                });
                Failure(Object.values(validationErrors)[0] || 'Please enter all required fields');
                throw error;
            }
            if (!isSiblingConflictError(error)) {
                Failure(typeof error === 'string' ? error : error?.message || 'Failed to create contact');
            }
            throw error;
        }
    };

    // ── View Contact Details (refer all_contacts.tsx) ────────────────────────
    const handleViewContact = async (contact: any) => {
        updateState({
            actionContact: contact,
            isOpenViewDetails: true,
        });
        if (!contact?.id) return;
        try {
            const res: any = await Models.contacts.details(contact.id);
            const d = res?.data;
            if (!d) return;
            const detailedContact: any = {
                ...d,
                id: d.id,
                student_name: d.studentName || '',
                enquiry_id: d.enquiryId || '',
                record_number: d.enquiryId || '',
                phone_number: d.mobile || '',
                parent_name: d.parentName || '',
                parent_phone: d.parentMobile || '',
                qualification: d.currentQualification || d.educationLevel || '',
                target_course: d.interestedCourse || '',
                institution: d.interestedInstitution || '',
                lead_source: d.enquirySource || '',
                status: d.admissionStage || '',
                assigned_to: d.assignedToName || d.assignedByName || '',
                assigned_role: d.assignedToRole || d.assigned_role || '',
                follow_up_status: d.followUpStatus ?? null,
                follow_up_date: d.nextFollowUpDate || d.next_follow_up_date || '',
            };
            updateState({ actionContact: detailedContact });
        } catch (error) {
            console.log('handleViewContact error:', error);
        }
    };

    // =========================================================================
    // 5. EFFECTS
    // =========================================================================

    // Mount: load dropdown masters
    useEffect(() => {
        loadUserList('all');
        loadCityList();
        loadInstitutionList();
        loadQualificationList();
        loadStageList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Dashboard filter dependencies
    const dashboardDeps = useMemo(
        () => ({
            datePeriod,
            from_date: state.from_date ? moment(state.from_date).format('YYYY-MM-DD') : null,
            to_date: state.to_date ? moment(state.to_date).format('YYYY-MM-DD') : null,
            role: state.roleFilter?.value ?? 'all',
            staff_id: state.userFilter?.value ?? 'all',
        }),
        [datePeriod, state.from_date, state.to_date, state.roleFilter, state.userFilter]
    );

    useEffect(() => {
        const serialized = JSON.stringify(dashboardDeps);
        if (isInitialDashboardLoad.current) {
            isInitialDashboardLoad.current = false;
            prevDashboardDeps.current = serialized;
            getDashboardData();
            return;
        }
        if (prevDashboardDeps.current !== serialized) {
            prevDashboardDeps.current = serialized;
            getDashboardData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dashboardDeps]);

    // Table filter dependencies (only re-fetch when a stat card table is open)
    const tableFilterDeps = useMemo(
        () => ({
            ...dashboardDeps,
            search: debouncedTableSearch,
            city: state.cityFilter?.value ?? ALL_CITIES_OPTION.value,
            institution: state.institutionFilter?.value ?? ALL_INSTITUTIONS_OPTION.value,
            qualification: state.qualificationFilter?.value ?? ALL_QUALIFICATIONS_OPTION.value,
            stage: state.stageFilter?.value ?? ALL_STAGES_OPTION.value,
            sortStatus: state.tableSortStatus,
        }),
        [
            dashboardDeps,
            debouncedTableSearch,
            state.cityFilter,
            state.institutionFilter,
            state.qualificationFilter,
            state.stageFilter,
            state.tableSortStatus,
        ]
    );

    useEffect(() => {
        const serialized = JSON.stringify(tableFilterDeps);
        if (!selectedStatCard) {
            prevTableDeps.current = serialized;
            return;
        }
        if (prevTableDeps.current !== serialized) {
            prevTableDeps.current = serialized;
            fetchTableForCard(selectedStatCard, 1);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tableFilterDeps]);

    // =========================================================================
    // 6. DERIVE UI DATA FROM /dashboard RESPONSE
    // =========================================================================

    const selectedUserKey = String(state.userFilter?.value ?? 'all');
    const selectedRoleKey = String(state.roleFilter?.value ?? 'all');
    const isUserFiltered = selectedUserKey !== 'all';
    const isRoleFiltered = selectedRoleKey !== 'all';
    const hasActiveFilters = datePeriod !== 'All' || isUserFiltered || isRoleFiltered;

    // Stat Card Overview Metrics (driven by /dashboard data.summary & top-level fields)
    const overview = useMemo(() => {
        const apiData = state.dashboardResponse || {};
        const summary = apiData?.summary || {};
        const metric = (key: string) => Number(summary?.[key] ?? apiData?.[key] ?? 0);
        const teamTotals = apiData?.teamSnapshot?.totals || {};
        const summaryOrTeamMetric = (key: string) => Number(summary?.[key] ?? apiData?.[key] ?? teamTotals?.[key] ?? 0);
        const counsellingCount = Number(
            summary?.allocatedContacts ??
                apiData?.allocatedContacts ??
                teamTotals?.allocatedContacts ??
                summary?.counsellingAllocatedContacts ??
                apiData?.counsellingAllocatedContacts ??
                metric('counselling')
        );

        return {
            total_contacts: Number(summary?.totalContacts ?? summary?.allContacts ?? apiData?.totalContacts ?? apiData?.allContacts ?? 0),
            assigned: metric('assignedContacts'),
            unassigned: metric('unassignedContacts'),
            new_contacts: metric('newContacts'),
            overdue_followups: metric('overdueFollowUps'),
            due_today: metric('dueTodayFollowUps'),
            upcoming_followups: metric('upcomingFollowUps'),
            completed_followups: metric('completedFollowUps'),
            counselling: counsellingCount,
            counsellingActive: Number(summary?.counsellingActive ?? apiData?.counsellingActive ?? counsellingCount),
            counselling_appointments: Number(
                summary?.scheduledAppointments ??
                    apiData?.scheduledAppointments ??
                    apiData?.counsellingReport?.scheduledAppointments ??
                    teamTotals?.scheduledAppointments ??
                    0
            ),
            admitted: metric('admittedCount'),
            total_calls: metric('contactCounts'),
            scheduled_followups: summaryOrTeamMetric('followUpsScheduled'),
            whatsapp_sent: summaryOrTeamMetric('totalWhatsappSent'),
            email_sent: summaryOrTeamMetric('totalEmailSent'),
            assignedSubtitle: isUserFiltered
                ? `Assigned to ${state.userFilter.label}`
                : selectedRoleKey === 'counsellor'
                    ? 'In counsellor guidance queues'
                    : 'Allocated across active team',
            newContactsSubtitle: isUserFiltered
                ? `New / awaiting first call (${state.userFilter.label})`
                : 'Awaiting initial outreach call',
            unassignedSubtitle: 'Awaiting owner assignment',
        };
    }, [state.dashboardResponse, selectedRoleKey, isUserFiltered, state.userFilter.label]);

    // =========================================================================
    // 7. FILTER HANDLERS
    // =========================================================================

    const handlePeriodChange = (period: PeriodOption) => {
        setDatePeriod(period);
        if (period === 'Custom') {
            const today = moment().startOf('day').toDate();
            updateState({
                from_date: state.from_date || today,
                to_date: state.to_date || today,
                tablePage: 1,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        updateState({ from_date: from, to_date: to, tablePage: 1 });
    };

    const clearPeriodFilter = () => {
        setDatePeriod('All');
        updateState({ from_date: null, to_date: null, tablePage: 1 });
    };

    const clearUserFilter = () => {
        updateState({ userFilter: ALL_USERS_OPTION, tablePage: 1 });
    };

    const clearRoleFilter = () => {
        updateState({
            roleFilter: ALL_ROLES_OPTION,
            userFilter: ALL_USERS_OPTION,
            tablePage: 1,
        });
        loadUserList('all');
    };

    const handleRoleChange = (opt: SelectOption | null) => {
        const nextRole = opt ?? ALL_ROLES_OPTION;
        updateState({
            roleFilter: nextRole,
            userFilter: ALL_USERS_OPTION,
            tablePage: 1,
        });
        loadUserList(nextRole.value);
    };

    const clearAllFilters = () => {
        clearPeriodFilter();
        clearRoleFilter();
    };

    const clearTableFilters = () => {
        updateState({
            tableSearch: '',
            cityFilter: ALL_CITIES_OPTION,
            institutionFilter: ALL_INSTITUTIONS_OPTION,
            qualificationFilter: ALL_QUALIFICATIONS_OPTION,
            stageFilter: ALL_STAGES_OPTION,
            tablePage: 1,
        });
    };

    // =========================================================================
    // 8. STAT CARD TABLE COLUMNS
    // =========================================================================

    const { columns: layoutColumns, rowActionsMenu } = useOwnDashboardTableColumns({
        layout: selectedStatCard ? STAT_CARD_TABLE_LAYOUT[selectedStatCard] ?? null : null,
        rows: state.contactList,
        onView: handleViewContact,
        onChanged: () => {
            getDashboardData();
            if (selectedStatCard) fetchTableForCard(selectedStatCard, state.tablePage || 1);
        },
    });

    const defaultTableColumns: DataTableColumn<any>[] = [
        {
            accessor: 'student_name',
            title: 'Student Name',
            sortable: true,
            render: (row: any) => (
                <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-gray-900 dark:text-white">{row.student_name || '—'}</span>
                        {row.badge && (
                            <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-[10px] font-bold text-[#16a34a]">
                                {row.badge}
                            </span>
                        )}
                    </div>
                    <span className="mt-0.5 text-xs text-gray-400">
                        {row.enquiry_id} · {row.qualification}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'phone_number',
            title: 'Mobile & Parent',
            render: (row: any) => (
                <div className="flex min-w-[8.5rem] flex-col whitespace-nowrap">
                    <span className="font-semibold text-gray-900 dark:text-white">{row.phone_number || '—'}</span>
                    <span className="mt-0.5 text-xs text-gray-400">P: {row.parent_phone || '-'}</span>
                </div>
            ),
        },
        {
            accessor: 'city',
            title: 'City',
            sortable: true,
            render: (row: any) => {
                const cityStr =
                    typeof row.city === 'object' && row.city
                        ? row.city.city_name || row.city.name
                        : row.city;
                return <span className="font-medium text-gray-900 dark:text-white">{cityStr || '—'}</span>;
            },
        },
        {
            accessor: 'lead_source',
            title: 'Lead Source',
            render: (row: any) => <span className="lead-source-badge">{row.lead_source || '—'}</span>,
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            sortable: true,
            render: (row: any) => (
                <div className="flex max-w-[210px] flex-col">
                    <span className="truncate font-semibold text-gray-900 dark:text-white" title={row.target_course}>
                        {row.target_course || '—'}
                    </span>
                    <span className="mt-0.5 truncate text-xs text-gray-400">{row.institution || '—'}</span>
                </div>
            ),
        },
        {
            accessor: 'assigned_to',
            title: 'Assigned To',
            sortable: true,
            render: (row: any) => <AssignedToCell row={row} />,
        },
        {
            accessor: 'assigned_by',
            title: 'Assigned By',
            render: (row: any) => <AssignedByCell row={row} />,
        },
        {
            accessor: 'status',
            title: 'Stage',
            sortable: true,
            render: (row: any) => {
                const statusStr =
                    typeof row.status === 'object' && row.status
                        ? row.status.status || row.status.name || 'New'
                        : row.status || 'New';
                const cls = getStageBadgeClass(String(statusStr));
                return (
                    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${cls}`}>
                        {statusStr}
                    </span>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            render: (row: any) => (
                <div className="flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => updateState({ actionContact: row, isOpenCallUpdate: true })}
                        title="Call Student"
                        className="rounded-lg border border-gray-200 p-1.5 text-[#39854a] transition hover:bg-green-50 dark:border-gray-700 dark:hover:bg-gray-800"
                    >
                        <Phone className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => handleViewContact(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push(`/contacts/edit_contact/${row.id || row.enquiry_id}`)}
                        title="Edit Contact"
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 transition hover:bg-green-50 hover:text-[#39854a] dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                    </button>
                </div>
            ),
        },
    ];

    const isWhatsappCard = selectedStatCard === 'whatsapp_sent';
    const isEmailCard = selectedStatCard === 'email_sent';
    const isCallsCard = selectedStatCard === 'total_calls';
    const isCommCard = isWhatsappCard || isEmailCard || isCallsCard;
    const isAppointmentsTable = selectedStatCard === 'counselling_appointments';

    const whatsappTableColumns = buildWhatsappTableColumns({
        router,
        chatPath: '/apps/chat',
        onViewContact: handleViewContact,
    });

    const emailTableColumns = buildEmailTableColumns({
        router,
        emailPath: '/email',
        onViewContact: handleViewContact,
        onPreviewEmail: (email) => updateState({ previewEmail: email }),
    });

    const callEntriesTableColumns = buildCallEntriesTableColumns({
        onViewContact: handleViewContact,
    });

    const tableColumns = isWhatsappCard
        ? whatsappTableColumns
        : isEmailCard
          ? emailTableColumns
          : isCallsCard
            ? callEntriesTableColumns
            : layoutColumns ?? defaultTableColumns;

    const activeTableRecords = isWhatsappCard
        ? state.whatsappList
        : isEmailCard
          ? state.emailList
          : isCallsCard
            ? state.callEntryList
            : state.contactList;

    const activeTableFilters = (
        isCommCard
            ? [
                  state.tableSearch.trim() && {
                      key: 'search',
                      label: `Search: "${state.tableSearch.trim()}"`,
                      clear: () => updateState({ tableSearch: '', tablePage: 1 }),
                  },
              ]
            : [
                  state.tableSearch.trim() && {
                      key: 'search',
                      label: `Search: "${state.tableSearch.trim()}"`,
                      clear: () => updateState({ tableSearch: '', tablePage: 1 }),
                  },
                  !isAppointmentsTable && state.cityFilter?.value !== ALL_CITIES_OPTION.value && {
                      key: 'city',
                      label: `City: ${state.cityFilter?.label}`,
                      clear: () => updateState({ cityFilter: ALL_CITIES_OPTION, tablePage: 1 }),
                  },
                  state.institutionFilter?.value !== ALL_INSTITUTIONS_OPTION.value && {
                      key: 'institution',
                      label: `Institution: ${state.institutionFilter?.label}`,
                      clear: () => updateState({ institutionFilter: ALL_INSTITUTIONS_OPTION, tablePage: 1 }),
                  },
                  !isAppointmentsTable && state.qualificationFilter?.value !== ALL_QUALIFICATIONS_OPTION.value && {
                      key: 'qualification',
                      label: `Qualification: ${state.qualificationFilter?.label}`,
                      clear: () => updateState({ qualificationFilter: ALL_QUALIFICATIONS_OPTION, tablePage: 1 }),
                  },
                  !isAppointmentsTable && state.stageFilter?.value !== ALL_STAGES_OPTION.value && {
                      key: 'stage',
                      label: `Stage: ${state.stageFilter?.label}`,
                      clear: () => updateState({ stageFilter: ALL_STAGES_OPTION, tablePage: 1 }),
                  },
              ]
    ).filter(Boolean) as { key: string; label: string; clear: () => void }[];

    return (
        <div className="main-page">
            {rowActionsMenu}
            {/* PAGE HEADER */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-2">
                        <img src="/assets/images/tele-dash.png" alt="Admin Dashboard" className="h-20 w-20 rounded-2xl" />
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="page-title">Admin Dashboard</h1>
                                {state.dashboardLoading && (
                                    <Loader2 className="h-4 w-4 animate-spin text-[#39854a]" />
                                )}
                            </div>
                            <p className="page-subtitle">
                                Admissions Overview · {getActiveAcademicYearLabel() || 'AY 2027–28'}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() => updateState({ isOpenAddContact: true })}
                            className="btn-action-solid"
                        >
                            <Plus />
                            <span>Add Contact</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push('/contacts/bulk_import')}
                            className="btn-action-outline"
                        >
                            <FileSpreadsheet />
                            <span>Import Contacts</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push('/contacts/assign_contact')}
                            className="btn-action-outline"
                        >
                            <UserCheck />
                            <span>Assign Contacts</span>
                        </button>
                    </div>
                </div>

                <div className="flex flex-col gap-3 xl:flex-row lg:flex-wrap xl:items-center xl:justify-between">
                    {/* Period filter */}
                    <div className="contacts-category-tabs !p-1.5">
                        {PERIOD_OPTIONS.map((period) => (
                            <button
                                key={period}
                                type="button"
                                onClick={() => handlePeriodChange(period)}
                                className={`contacts-category-tab whitespace-nowrap !px-2.5 !text-[13px] ${datePeriod === period ? 'is-active' : ''}`}
                            >
                                {period === 'Custom' && <Calendar />}
                                <span>{period}</span>
                            </button>
                        ))}
                    </div>

                    {/* Role + User filters */}
                    <div className="flex flex-wrap items-center gap-3 ">
                        <div className="w-52">
                            <CustomSelect
                                options={ROLE_OPTIONS}
                                value={state.roleFilter}
                                onChange={handleRoleChange}
                                placeholder="All Roles"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                                size="lg"
                                rounded="2xl"
                            />
                        </div>
                        <div className="w-64">
                            <CustomSelect
                                options={state.userOptions}
                                value={state.userFilter}
                                onChange={(opt) =>
                                    updateState({
                                        userFilter: opt
                                            ? { value: opt.value, label: opt.label, role: (opt as SelectOption).role }
                                            : ALL_USERS_OPTION,
                                        tablePage: 1,
                                    })
                                }
                                placeholder="All Users"
                                isClearable={false}
                                isSearchable
                                loadMore={loadMoreUserList}
                                bgColor="#ffffff"
                                size="lg"
                                rounded="2xl"
                            />
                        </div>
                    </div>
                </div>

                {/* Custom date range — single pill: start to end */}
                {datePeriod === 'Custom' && (
                    <div className="inline-flex items-center gap-3 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 shadow-sm">
                        <DatePicker
                            selected={state.from_date}
                            onChange={(date: Date | null) =>
                                updateState({
                                    from_date: date,
                                    to_date:
                                        state.to_date && date && moment(state.to_date).isBefore(date)
                                            ? date
                                            : state.to_date,
                                    tablePage: 1,
                                })
                            }
                            selectsStart
                            startDate={state.from_date}
                            endDate={state.to_date}
                            dateFormat="dd/MM/yyyy"
                            customInput={<RangeDateButton date={state.from_date} />}
                            wrapperClassName="!w-auto"
                            shouldCloseOnSelect
                            portalId="root-portal"
                            popperClassName="z-[9999]"
                        />
                        <span className="font-inter text-sm font-medium text-gray-400">to</span>
                        <DatePicker
                            selected={state.to_date}
                            onChange={(date: Date | null) => updateState({ to_date: date, tablePage: 1 })}
                            selectsEnd
                            startDate={state.from_date}
                            endDate={state.to_date}
                            minDate={state.from_date || undefined}
                            dateFormat="dd/MM/yyyy"
                            customInput={<RangeDateButton date={state.to_date} />}
                            wrapperClassName="!w-auto"
                            shouldCloseOnSelect
                            portalId="root-portal"
                            popperClassName="z-[9999]"
                        />
                        <button
                            type="button"
                            onClick={clearPeriodFilter}
                            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                            aria-label="Clear custom dates"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {hasActiveFilters && (
                    <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                        <div className="contacts-filters__active !border-t-0 !pt-0">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            {datePeriod !== 'All' && (
                                <span className="filter-chip">
                                    {datePeriod === 'Custom'
                                        ? `Custom: ${state.from_date ? moment(state.from_date).format('DD/MM/YYYY') : '…'} – ${
                                              state.to_date ? moment(state.to_date).format('DD/MM/YYYY') : '…'
                                          }`
                                        : `Period: ${datePeriod}`}
                                    <button type="button" onClick={clearPeriodFilter}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {isRoleFiltered && (
                                <span className="filter-chip">
                                    Role: {state.roleFilter.label}
                                    <button type="button" onClick={clearRoleFilter}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {isUserFiltered && (
                                <span className="filter-chip">
                                    User: {state.userFilter.label}
                                    <button type="button" onClick={clearUserFilter}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            <button
                                type="button"
                                className="contacts-filters__clear"
                                onClick={clearAllFilters}
                            >
                                Clear all
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ============================================================== */}
            {/* CONTACTS OVERVIEW STAT CARDS (Click to load card-specific API) */}
            {/* ============================================================== */}
            <OverviewStatCards
                title="Contacts Overview"
                className="rounded-2xl"
                cols={6}
                selectedCard={selectedStatCard}
                onCardClick={(card) => {
                    const cardId = String(card.id) as StatCardId;
                    handleStatCardClick(cardId);
                }}
                cards={[
                    {
                        id: 'total_contacts',
                        title: 'Total Contacts',
                        value: overview.total_contacts,
                        subtitle: isUserFiltered
                            ? `Contacts for ${state.userFilter.label}`
                            : `All student records in ${getActiveAcademicYearLabel() || 'AY 2027–28'}`,
                        icon: <Users className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'assigned',
                        title: 'Assigned Contacts',
                        value: overview.assigned,
                        subtitle: overview.assignedSubtitle,
                        icon: <UserCheck className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'unassigned',
                        title: 'Unassigned Contacts',
                        value: overview.unassigned,
                        subtitle: overview.unassignedSubtitle,
                        valueClassName: 'text-[#EA580C]',
                        icon: <UserX className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'new_contacts',
                        title: 'New Contacts',
                        value: overview.new_contacts,
                        subtitle: overview.newContactsSubtitle,
                        valueClassName: 'text-dgreen',
                        icon: <UserPlus className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'total_calls',
                        title: 'Total Calls',
                        value: overview.total_calls,
                        subtitle: 'Total call entries logged',
                        valueClassName: 'text-dgreen',
                        icon: <PhoneCall className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'scheduled_followups',
                        title: 'Follow-ups Scheduled',
                        value: overview.scheduled_followups,
                        subtitle: 'Scheduled follow-up callbacks',
                        icon: <CalendarCheck className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'overdue_followups',
                        title: 'Overdue Follow-ups',
                        value: overview.overdue_followups,
                        subtitle: 'Missed scheduled callbacks',
                        valueClassName: 'text-[#B91C1C]',
                        icon: <AlertCircle className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'due_today',
                        title: 'Due Today',
                        value: overview.due_today,
                        subtitle: 'Scheduled for today',
                        valueClassName: 'text-[#92400E]',
                        icon: <CalendarClock className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'upcoming_followups',
                        title: 'Upcoming Follow-ups',
                        value: overview.upcoming_followups,
                        subtitle: 'Future scheduled callbacks',
                        icon: <Clock className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'completed_followups',
                        title: 'Completed Follow-ups',
                        value: overview.completed_followups,
                        subtitle: 'Follow-ups marked completed',
                        valueClassName: 'text-dgreen',
                        icon: <CheckCircle2 className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'counselling',
                        title: 'Counselling',
                        value: overview.counselling,
                        subtitle: `${overview.counsellingActive} active case${overview.counsellingActive === 1 ? '' : 's'}`,
                        valueClassName: 'text-[#92400E]',
                        icon: <ClipboardList className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'counselling_appointments',
                        title: 'Counselling Appointments',
                        value: overview.counselling_appointments,
                        subtitle: 'Scheduled counselling appointments',
                        icon: <Calendar className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'admitted',
                        title: 'Admission Process',
                        value: overview.admitted,
                        subtitle: 'Completed admissions',
                        valueClassName: 'text-dgreen',
                        icon: <GraduationCap className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    
                    {
                        id: 'whatsapp_sent',
                        title: 'Total WhatsApp Sent',
                        value: overview.whatsapp_sent,
                        subtitle: 'WhatsApp messages sent',
                        valueClassName: 'text-dgreen',
                        icon: <MessageCircle className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'email_sent',
                        title: 'Total Email Sent',
                        value: overview.email_sent,
                        subtitle: 'Emails sent to students',
                        icon: <Mail className="h-8 w-8" strokeWidth={1.5} />,
                    },
                ]}
            />

            {/* ============================================================== */}
            {/* LIVE CONTACTS TABLE (Shown when any stat card is clicked)      */}
            {/* ============================================================== */}
            {selectedStatCard && (
                <div className="space-y-4 transition-all duration-300">
                    {/* Table Search & Filter Bar */}
                    <div className="overview-panel space-y-4">
                        <div className="relative flex items-center">
                            <Search className="absolute left-4 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                value={state.tableSearch}
                                onChange={(e) => updateState({ tableSearch: e.target.value, tablePage: 1 })}
                                placeholder={
                                    isWhatsappCard
                                        ? 'Search student name, phone number, or enquiry ID...'
                                        : isEmailCard
                                          ? 'Search student name, email address, or subject...'
                                          : isCallsCard
                                            ? 'Search student name, phone number, enquiry ID, or caller...'
                                            : 'Search student name, phone number, enquiry ID, city, or course...'
                                }
                                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-11 pr-4 text-xs text-gray-800 placeholder-gray-400 shadow-sm transition focus:border-[#39854a] focus:outline-none focus:ring-1 focus:ring-[#39854a] dark:border-gray-800 dark:bg-[#121e32] dark:text-white dark:placeholder-gray-500 sm:text-sm"
                            />
                            {state.tableSearch && (
                                <button
                                    type="button"
                                    onClick={() => updateState({ tableSearch: '', tablePage: 1 })}
                                    className="absolute right-3 text-gray-400 hover:text-gray-600"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {!isCommCard && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <div className={isAppointmentsTable ? 'hidden' : undefined}>
                                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    CITY / AREA
                                </label>
                                <CustomSelect
                                    options={state.cityOptions}
                                    value={state.cityFilter}
                                    placeholder="All Cities / Districts"
                                    isClearable={false}
                                    isSearchable
                                    loadMore={loadMoreCityList}
                                    onChange={(opt) =>
                                        updateState({ cityFilter: opt ?? ALL_CITIES_OPTION, tablePage: 1 })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    INSTITUTION / COLLEGE
                                </label>
                                <CustomSelect
                                    options={state.institutionOptions}
                                    value={state.institutionFilter}
                                    placeholder="All Karpagam Institutions"
                                    isClearable={false}
                                    isSearchable
                                    loadMore={loadMoreInstitutionList}
                                    onChange={(opt) =>
                                        updateState({
                                            institutionFilter: opt ?? ALL_INSTITUTIONS_OPTION,
                                            tablePage: 1,
                                        })
                                    }
                                />
                            </div>
                            <div className={isAppointmentsTable ? 'hidden' : undefined}>
                                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    QUALIFICATION
                                </label>
                                <CustomSelect
                                    options={state.qualificationOptions}
                                    value={state.qualificationFilter}
                                    placeholder="All Qualifications"
                                    isClearable={false}
                                    isSearchable
                                    loadMore={loadMoreQualificationList}
                                    onChange={(opt) =>
                                        updateState({
                                            qualificationFilter: opt ?? ALL_QUALIFICATIONS_OPTION,
                                            tablePage: 1,
                                        })
                                    }
                                />
                            </div>
                            <div className={isAppointmentsTable ? 'hidden' : undefined}>
                                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    ADMISSION STAGE
                                </label>
                                <CustomSelect
                                    options={state.stageOptions}
                                    value={state.stageFilter}
                                    placeholder="All Admission Stages"
                                    isClearable={false}
                                    isSearchable
                                    loadMore={loadMoreStageList}
                                    onChange={(opt) =>
                                        updateState({ stageFilter: opt ?? ALL_STAGES_OPTION, tablePage: 1 })
                                    }
                                />
                            </div>
                        </div>
                        )}

                        {activeTableFilters.length > 0 && (
                            <div className="contacts-filters__active">
                                <span className="contacts-filters__active-label">Table filters:</span>
                                {activeTableFilters.map((f) => (
                                    <span key={f.key} className="filter-chip">
                                        {f.label}
                                        <button type="button" onClick={f.clear}>
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                ))}
                                <button
                                    type="button"
                                    onClick={clearTableFilters}
                                    className="contacts-filters__clear"
                                >
                                    Clear all
                                </button>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2 text-xs dark:border-gray-800">
                            <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-500">Filtered By:</span>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf5ed] px-3 py-1 text-xs font-bold text-[#39854a]">
                                    {STAT_CARD_TITLES[selectedStatCard]} · {state.tableTotalRecords} Records
                                </span>
                                {selectedStatCard !== 'total_contacts' && (
                                    <button
                                        type="button"
                                        onClick={() => handleStatCardClick('total_contacts')}
                                        className="text-xs text-gray-400 underline hover:text-gray-700 dark:hover:text-gray-200"
                                    >
                                        Show All
                                    </button>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedStatCard(null)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                            >
                                <X className="h-3.5 w-3.5 text-red-500" />
                                <span>Close Table</span>
                            </button>
                        </div>
                    </div>

                    {/* DataTable */}
                    <div className="overview-panel overflow-hidden !p-0">
                        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ed] text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac] [&>svg]:h-5 [&>svg]:w-5">
                                {STAT_CARD_TABLE_ICONS[selectedStatCard]}
                            </span>
                            <div className="min-w-0">
                                <h2 className="section-title !text-[16px]">{STAT_CARD_TITLES[selectedStatCard]}</h2>
                                <p className="mt-1 text-[12.5px] text-gray-500 dark:text-gray-400">
                                    {state.tableTotalRecords.toLocaleString()} {state.tableTotalRecords === 1 ? 'Record' : 'Records'}
                                </p>
                            </div>
                        </div>
                        <DataTable
                            key={selectedStatCard}
                            className="contacts-data-table table-responsive"
                            minHeight={240}
                            records={activeTableRecords}
                            columns={tableColumns}
                            fetching={state.tableLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText={
                                isWhatsappCard
                                    ? 'No WhatsApp chats found'
                                    : isEmailCard
                                      ? 'No emails found'
                                      : isCallsCard
                                        ? 'No call entries found'
                                        : isAppointmentsTable
                                          ? 'No appointments found'
                                          : 'No contacts found'
                            }
                            sortStatus={state.tableSortStatus}
                            onSortStatusChange={(s) => updateState({ tableSortStatus: s, tablePage: 1 })}
                            totalRecords={activeTableRecords.length}
                            recordsPerPage={state.tablePageSize}
                            page={null}
                            onPageChange={() => {}}
                            styles={{ pagination: { display: 'none' } }}
                            paginationText={() => ''}
                        />

                        {state.tableTotalRecords > 0 && (
                            <div className="contacts-data-table-footer border-t border-gray-100 p-4 dark:border-gray-800">
                                <Pagination
                                    totalPage={state.tableTotalRecords}
                                    pageSize={state.tablePageSize}
                                    currentPages={state.tablePage}
                                    activeNumber={(page: number) => {
                                        updateState({ tablePage: page });
                                        if (isWhatsappCard && state.whatsappAllList.length > (state.tablePageSize || 10)) {
                                            const startIdx = (page - 1) * (state.tablePageSize || 10);
                                            updateState({
                                                whatsappList: state.whatsappAllList.slice(
                                                    startIdx,
                                                    startIdx + (state.tablePageSize || 10)
                                                ),
                                            });
                                        } else {
                                            fetchTableForCard(selectedStatCard, page);
                                        }
                                    }}
                                    infoLabel={
                                        isWhatsappCard
                                            ? 'chats'
                                            : isEmailCard
                                              ? 'emails'
                                              : isCallsCard
                                                ? 'calls'
                                                : isAppointmentsTable
                                                  ? 'appointments'
                                                  : 'contacts'
                                    }
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}

            <OwnDashboardReports
                data={state.dashboardResponse}
                filteredUser={state.dashboardUser}
                fromDate={state.from_date}
                toDate={state.to_date}
                onViewContact={handleViewContact}
                activityQuery={dashboardBodyData()}
            />

            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => updateState({ isOpenAddContact: false })}
                mode="admin"
                onSave={handleCreateContact}
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={() => updateState({ isOpenCallUpdate: false })}
                contactId={state.actionContact?.id}
                studentName={state.actionContact?.student_name}
                recordNumber={state.actionContact?.record_number || state.actionContact?.enquiry_id}
                mobile={state.actionContact?.phone_number}
                qualification={state.actionContact?.qualification || state.actionContact?.currentQualification}
                qualificationId={
                    state.actionContact?.currentQualificationId ?? state.actionContact?.qualificationId ?? null
                }
                statusBadge={String(state.actionContact?.status || 'New')}
                institutionShort={state.actionContact?.institution || 'KAHE'}
                course={state.actionContact?.target_course}
                city={
                    typeof state.actionContact?.city === 'object'
                        ? state.actionContact?.city?.city_name
                        : state.actionContact?.city
                }
                onContactUpdated={() => {
                    getDashboardData();
                    if (selectedStatCard) {
                        fetchTableForCard(selectedStatCard, state.tablePage || 1);
                    }
                }}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() => updateState({ isOpenViewDetails: false })}
                contact={mapContactToSidebar(state.actionContact)}
                mode="admin"
                onEditContact={() => {
                    const id = state.actionContact?.id || state.actionContact?.enquiry_id;
                    if (id) router.push(`/contacts/edit_contact/${id}`);
                }}
                onContactUpdated={async (contactId) => {
                    await handleViewContact({ id: contactId });
                    getDashboardData();
                    if (selectedStatCard) {
                        fetchTableForCard(selectedStatCard, state.tablePage || 1);
                    }
                }}
            />

            <DashboardEmailPreviewModal
                email={state.previewEmail}
                emailPath="/email"
                router={router}
                onClose={() => updateState({ previewEmail: null })}
            />
        </div>
    );
}

export default PrivateRouter(DashboardCustomTabs);
