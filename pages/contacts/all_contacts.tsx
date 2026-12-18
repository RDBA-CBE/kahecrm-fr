import React, { useEffect, useMemo, useRef } from 'react';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import * as Yup from 'yup';
import { PrivateRouter, Validation } from '@/utils/imports.utils';
import {
    UserPlus,
    CloudUpload,
    Users,
    Search,
    Phone,
    Eye,
    Pencil,
    X,
    RotateCcw,
    MessageCircle,
    Calendar,
    Clock,
    Send,
    GraduationCap,
    BookOpen,
    Building,
    Award,
    Star,
    Mail,
    MapPin,
    Loader2,
    Plus,
    LayoutGrid,
    BarChart3,
    Filter,
    ArrowRight,
    ArrowUpDown,
    MoreHorizontal,
    ArrowRightFromLine,
    Trash2,
} from 'lucide-react';
import { DataTable, type DataTableColumn, type DataTableSortStatus } from 'mantine-datatable';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import Models from '@/imports/models.import';
import {
    capitalizeFLetter,
    confirmAction,
    Dropdown,
    Failure,
    getActiveAcademicYearId,
    getActiveAcademicYearLabel,
    getFollowUpBadgeClass,
    getStageBadgeClass,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import { buildAcademicContactFields } from '@/utils/academicContact.utils';
import useDebounce from '@/common_component/useDebounce';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { AssignedByCell, AssignedToCell, resolveAssigneeDisplay } from '@/components/KAHE/AssignmentTableCells';
import TableRowActionsMenu, {
    getTableRowMenuPosition,
    type RowMenuPosition,
} from '@/components/KAHE/TableRowActionsMenu';
import PipelineKanbanBoard, { PipelineStageConfig } from '@/components/KAHE/PipelineKanbanBoard';
import WhatsAppSelectionBar from '@/components/KAHE/WhatsAppSelectionBar';
import type { AudienceStudentOption } from '@/components/KAHE/WhatsAppBroadcastPanel';
import { storeFilteredWhatsAppAudience } from '@/components/KAHE/WhatsAppBroadcastAudience';
import { PipelineKanbanCardItem } from '@/components/KAHE/PipelineKanbanCard';
import {
    CONTACT_SORT_OPTIONS,
    DEFAULT_CONTACT_SORT,
} from '@/components/KAHE/ContactsFilterData';
import DatePicker from 'react-datepicker';

type StudentDetailsTab = 'personal' | 'academic' | 'preferences' | 'assessment';

// =============================================================================
// CONSTANTS, BADGE MAPS & OPTION HELPERS
// =============================================================================
const toOpt = (v: string) => ({ value: v, label: v });

const PERIOD_OPTIONS = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'] as const;
type PeriodOption = (typeof PERIOD_OPTIONS)[number];

const ROLE_OPTIONS = [
    { value: 'all', label: 'All Users' },
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

const getPeriodDates = (period: PeriodOption): { from: Date | null; to: Date | null } => {
    const today = moment().endOf('day');
    switch (period) {
        case 'Today':
            return { from: moment().startOf('day').toDate(), to: today.toDate() };
        case 'This Week':
            return { from: moment().startOf('week').toDate(), to: today.toDate() };
        case 'This Month':
            return { from: moment().startOf('month').toDate(), to: today.toDate() };
        case 'This Year':
            return { from: moment().startOf('year').toDate(), to: today.toDate() };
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
            className="btn-date"
        >
            <span>{formatRangeDate(date ?? null)}</span>
            <Calendar />
        </button>
    )
);
RangeDateButton.displayName = 'RangeDateButton';

const RecordType = ['All', 'Created', 'Assigned'] as const;

const PIPELINE_STAGES: PipelineStageConfig[] = [
    { key: 'New', label: 'New' },
    { key: 'Contacted', label: 'Contacted' },
    { key: 'Interested', label: 'Interested' },
    { key: 'Counselling', label: 'Counselling' },
    { key: 'Applied', label: 'Applied' },
    { key: 'Admitted', label: 'Admitted' },
];

const normalizePipelineStage = (rawStatus: any): string => {
    const s = String(
        typeof rawStatus === 'object' && rawStatus
            ? rawStatus.status || rawStatus.name || 'New'
            : rawStatus || 'New'
    ).trim();
    const lower = s.toLowerCase();
    if (lower === 'new' || lower === 'new lead') return 'New';
    if (lower === 'contacted' || lower === 'no response' || lower === 'no answer' || lower === 'busy' || lower === 'call later')
        return 'Contacted';
    if (lower === 'interested') return 'Interested';
    if (lower === 'counselling' || lower === 'counselling needed') return 'Counselling';
    if (lower === 'applied' || lower === 'documents pending' || lower === 'fee pending') return 'Applied';
    if (lower === 'admitted') return 'Admitted';
    return 'New';
};

const deriveLevelLabel = (qual?: string): string => {
    const q = String(qual || '').toLowerCase();
    if (q.includes('pg') || q.includes('graduate') || q.includes('b.sc') || q.includes('b.e') || q.includes('b.tech') || q.includes('b.com'))
        return 'PG';
    if (q.includes('diploma')) return 'Diploma';
    return 'UG';
};

const CONTACT_CATEGORY_TABS = [
    { key: 'all', label: 'All Contacts' },
    { key: 'new', label: 'New' },
    { key: 'unassigned', label: 'Unassigned' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'overdue', label: 'Overdue Follow-ups' },
    { key: 'counselling', label: 'Counselling' },
] as const;

type ContactCategoryKey = (typeof CONTACT_CATEGORY_TABS)[number]['key'];

const SORT_OPTIONS = CONTACT_SORT_OPTIONS;

const normalizeOutcomeRows = (list: any[]) =>
    (list || []).map((item) => ({
        ...item,
        name: item?.name || item?.statusName || item?.status_name || item?.outcome_name || '',
    }));

const outcomeActions: Record<string, string> = {
    Interested: 'Save admission interest & follow-up',
    Callback: 'Schedule callback at student requested time',
    Busy: 'Schedule callback in evening slot',
    'No Answer': 'Retry call in afternoon slot',
    'Not Interested': 'Archive enquiry & update pipeline',
    'Wrong Number': 'Flag number for verification with master lead list',
};

const CALL_OUTCOMES = [
    'Interested',
    'Callback',
    'Busy',
    'No Answer',
    'Not Interested',
    'Wrong Number',
];


const DataType = [
    { key: 'own', label: 'Own' },
    { key: 'team', label: 'Team' },

] as const;

const DEFAULT_ADD_FORM = {
    student_name: '',
    phone_number: '',
    parent_phone: '',
    city: 'Coimbatore',
    area: '',
    qualification: toOpt('UG Enquiries (12th / HSC)'),
    target_course: 'B.E. Computer Science & Engineering',
    institution: toOpt('KAHE'),
    assigned_to: toOpt('Priya Nair'),
};

// =============================================================================
// MAIN COMPONENT: AllContactsPage
// =============================================================================
const AllContactsPage = () => {
    const router = useRouter();

    // ── Unified State ────────────────────────────────────────────────────────
    const [state, setState] = useSetState({
        // UI: Table / Kanban, filters visibility, WhatsApp menu, category tab
        viewMode: 'table' as 'table' | 'kanban',
        showFilters: true,
        showWhatsAppMenu: false,
        activeCategory: 'all' as ContactCategoryKey,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        sortBy: DEFAULT_CONTACT_SORT,
        leadSourceFilter: null as any,
        outreachFilter: null as any,
        selectedIds: [] as string[],
        targetStageForModal: undefined as string | undefined,

        // Contacts Table Data & API Loading
        contactList: [] as any[],
        allData: null as any,
        isLoading: false,
        totalRecords: 0,
        count: 0,
        next: null as string | null,
        previous: null as string | null,
        categoryCounts: {
            all: 0,
            new: 0,
            unassigned: 0,
            assigned: 0,
            overdue: 0,
            counselling: 0,
        } as Record<ContactCategoryKey, number>,

        // Own / team scope and created-vs-assigned record type
        dataScope: 'own' as 'own' | 'team',
        recordType: 'All' as (typeof RecordType)[number],

        // Filters & Search
        search: '',
        stateFilter: null as any,
        districtFilter: null as any,
        cityFilter: null as any,
        institutionFilter: null as any,
        qualificationFilter: null as any,
        roleFilter: ROLE_OPTIONS[0] as { value: string; label: string } | null,
        telecallerFilter: null as any,
        stageFilter: null as any,

        // Dropdown Lists & Pagination
        stateOptions: [{ value: 'All States', label: 'All States' }],
        statePage: 1,
        stateHasNext: false,
        stateLoading: false,

        districtOptions: [{ value: 'All Districts', label: 'All Districts' }],
        districtPage: 1,
        districtHasNext: false,
        districtLoading: false,

        cityOptions: [{ value: 'All Cities', label: 'All Cities' }],
        cityPage: 1,
        cityHasNext: false,
        cityLoading: false,

        institutionOptions: [{ value: 'All Institutions', label: 'All Karpagam Institutions' }],
        institutionPage: 1,
        institutionHasNext: false,
        institutionLoading: false,

        qualificationOptions: [
            { value: 'All Qualifications', label: 'All Qualifications (UG / PG / Diploma)' },
        ],
        qualificationPage: 1,
        qualificationHasNext: false,
        qualificationLoading: false,

        telecallerOptions: [{ value: 'All Telecallers', label: 'Select user' }],
        telecallerPage: 1,
        telecallerHasNext: false,
        telecallerLoading: false,

        stageOptions: [{ value: 'All Stages', label: 'All Admission Stages' }],
        stageHasNext: false,

        leadSourceOptions: [{ value: 'All Lead Sources', label: 'All Lead Sources' }],
        leadSourcePage: 1,
        leadSourceHasNext: false,
        leadSourceLoading: false,

        outcomeOptions: [{ value: 'All Call Status', label: 'All Call Status' }] as {
            value: string | number;
            label: string;
        }[],
        outcomePage: 1,
        outcomeHasNext: null as any,
        outcomeLoading: false,

        // Table Pagination & Sorting
        currentPage: 1,
        recordsPerPage: 10,
        sortStatus: { columnAccessor: 'enquiry_id', direction: 'desc' } as DataTableSortStatus,

        // Add / Edit Contact Modal State
        isOpenAddContact: false,
        editingContact: null as any | null,
        formData: DEFAULT_ADD_FORM,
        formErrors: {} as Record<string, any>,
        submitLoading: false,
        importLoading: false,

        // Row action modals / menu
        actionContact: null as any | null,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        isOpenUpdateStage: false,
        openRowMenuId: null as string | null,
        rowMenuPos: null as RowMenuPosition | null,

        // Student Details Modal State (legacy keep for now)
        viewingContact: null as any | null,
        loadingDetails: false,
        detailsActiveTab: 'personal' as StudentDetailsTab,

        // Log Call Modal State
        callingContact: null as any | null,
        callOutcome: 'Interested',
        callNotes: 'Student enquired about B.Tech CSE fee concessions and AI lab facilities. Parents willing to visit campus this Saturday.',
        callScheduleFollowUp: true,
        callCallbackDate: '2026-05-08',
        callCallbackTime: '11:00 AM',
        callReferCounsellor: true,
        callPriority: 'High' as 'Medium' | 'High' | 'Urgent',
        callReferralReason: 'Student waiting for 12th PCM results. Father enquired about merit scholarship cutoff.',
    });

    const debouncedSearch = useDebounce(state.search, 500);
    const prevDeps = useRef<string | null>(null);
    const isInitialLoad = useRef<boolean>(true);

    useEffect(() => {
        if (!router.isReady) return;
        const { outreach, stage, category, city, institution, staff } = router.query;
        const updates: Record<string, any> = {};
        if (typeof outreach === 'string' && outreach) updates.outreachFilter = { value: outreach, label: outreach };
        if (typeof stage === 'string' && stage) {
            updates.stageFilter = { value: stage, label: stage };
            loadCallOutcomeList(stage);
        }
        if (
            typeof category === 'string' &&
            ['all', 'new', 'unassigned', 'assigned', 'overdue', 'counselling'].includes(category)
        ) {
            updates.activeCategory = category;
        }
        if (typeof city === 'string' && city) updates.cityFilter = { value: city, label: city };
        if (typeof institution === 'string' && institution)
            updates.institutionFilter = { value: institution, label: institution };
        if (typeof staff === 'string' && staff) updates.telecallerFilter = { value: staff, label: staff };
        if (Object.keys(updates).length > 0) {
            setState({ ...updates, currentPage: 1 });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query]);

    const deps = useMemo(
        () => ({
            search: debouncedSearch,
            academicYear: state.academicYear?.value,
            activeCategory: state.activeCategory,
            stateFilter: state.stateFilter,
            districtFilter: state.districtFilter,
            cityFilter: state.cityFilter,
            institutionFilter: state.institutionFilter,
            qualificationFilter: state.qualificationFilter,
            roleFilter: state.roleFilter?.value,
            telecallerFilter: state.telecallerFilter,
            stageFilter: state.stageFilter,
            leadSourceFilter: state.leadSourceFilter,
            outreachFilter: state.outreachFilter,
            dataScope: state.dataScope,
            recordType: state.recordType,
            datePeriod: state.datePeriod,
            from_date: state.from_date ? moment(state.from_date).format('YYYY-MM-DD') : null,
            to_date: state.to_date ? moment(state.to_date).format('YYYY-MM-DD') : null,
            sortBy: state.sortBy?.value,
            sortStatus: state.sortStatus,
            recordsPerPage: state.recordsPerPage,
            viewMode: state.viewMode,
        }),
        [
            debouncedSearch,
            state.academicYear,
            state.activeCategory,
            state.stateFilter,
            state.districtFilter,
            state.cityFilter,
            state.institutionFilter,
            state.qualificationFilter,
            state.roleFilter,
            state.telecallerFilter,
            state.stageFilter,
            state.leadSourceFilter,
            state.outreachFilter,
            state.dataScope,
            state.recordType,
            state.datePeriod,
            state.from_date,
            state.to_date,
            state.sortBy,
            state.sortStatus,
            state.recordsPerPage,
            state.viewMode,
        ]
    );

    useEffect(() => {
        const currentDeps = JSON.stringify(deps);

        if (isInitialLoad.current) {
            getContactList(1);
            getContactCounts();
            isInitialLoad.current = false;
        } else if (prevDeps.current !== currentDeps) {
            getContactList(1);
            getContactCounts();
        }

        prevDeps.current = currentDeps;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deps]);

    // ── Mount: Load Master Dropdowns ─────────────────────────────────────────
    useEffect(() => {
        loadStateList();
        loadDistrictList();
        loadCityList();
        loadInstitutionList();
        loadQualificationList();
        loadTelecallerList();
        loadStageList();
        loadLeadSourceList();
        loadCallOutcomeList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── Body Scroll Lock for Modals ──────────────────────────────────────────
    useEffect(() => {
        const isAnyModalOpen =
            state.isOpenAddContact || Boolean(state.viewingContact) || Boolean(state.callingContact);
        document.body.style.overflow = isAnyModalOpen ? 'hidden' : '';
        return () => {
            document.body.style.overflow = '';
        };
    }, [state.isOpenAddContact, state.viewingContact, state.callingContact]);

    // =========================================================================
    // ALL API FUNCTIONS & FUNCTIONALITY FUNCTIONS (TOGETHER AT TOP BEFORE DOM)
    // =========================================================================

    // ── 1. State, District & City Dropdown API Functions ────────────────────
    const loadStateList = async () => {
        try {
            setState({ stateLoading: true });
            const res: any = await Models.masters.state_list(null, { pagination: false });
            const list = res?.data ?? res?.results ?? [];
            const opts = [
                { value: 'All States', label: 'All States' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ stateOptions: opts, statePage: 1, stateHasNext: hasNext, stateLoading: false });
        } catch (error) {
            setState({ stateLoading: false });
            console.log('loadStateList error:', error);
        }
    };

    const loadMoreStateList = async () => {
        try {
            setState({ stateLoading: true });
            const nextPage = (state.statePage || 1) + 1;
            const res: any = await Models.masters.state_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stateOptions: [...state.stateOptions, ...opts],
                statePage: nextPage,
                stateHasNext: hasNext,
                stateLoading: false,
            });
        } catch (error) {
            setState({ stateLoading: false });
            console.log('loadMoreStateList error:', error);
        }
    };

    const loadDistrictList = async (stateId?: string | number | null) => {
        try {
            setState({ districtLoading: true });
            const body = stateId ? { stateId } : undefined;
            const res: any = await Models.masters.district_list(1, body);
            const list = res?.data ?? res?.results ?? [];
            const opts = [
                { value: 'All Districts', label: 'All Districts' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                districtOptions: opts,
                districtPage: 1,
                districtHasNext: hasNext,
                districtLoading: false,
            });
        } catch (error) {
            setState({ districtLoading: false });
            console.log('loadDistrictList error:', error);
        }
    };

    const loadMoreDistrictList = async () => {
        try {
            setState({ districtLoading: true });
            const nextPage = (state.districtPage || 1) + 1;
            const body = state.stateFilter?.value ? { stateId: state.stateFilter.value } : undefined;
            const res: any = await Models.masters.district_list(nextPage, body);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                districtOptions: [...state.districtOptions, ...opts],
                districtPage: nextPage,
                districtHasNext: hasNext,
                districtLoading: false,
            });
        } catch (error) {
            setState({ districtLoading: false });
            console.log('loadMoreDistrictList error:', error);
        }
    };

    const loadCityList = async (
        districtId?: string | number | null,
        stateId?: string | number | null
    ) => {
        try {
            setState({ cityLoading: true });
            const body: Record<string, any> = {};
            if (stateId) body.stateId = stateId;
            if (districtId) body.districtId = districtId;
            const res: any = await Models.masters.city_list(
                1,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = [
                { value: 'All Cities', label: 'All Cities' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ cityOptions: opts, cityPage: 1, cityHasNext: hasNext, cityLoading: false });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadCityList error:', error);
        }
    };

    const loadMoreCityList = async () => {
        try {
            setState({ cityLoading: true });
            const nextPage = (state.cityPage || 1) + 1;
            const body: Record<string, any> = {};
            if (state.stateFilter?.value) body.stateId = state.stateFilter.value;
            if (state.districtFilter?.value) body.districtId = state.districtFilter.value;
            const res: any = await Models.masters.city_list(
                nextPage,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                cityOptions: [...state.cityOptions, ...opts],
                cityPage: nextPage,
                cityHasNext: hasNext,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadMoreCityList error:', error);
        }
    };

    // ── 2. Institution Dropdown API Functions ────────────────────────────────
    const loadInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? [];
            const opts = [
                { value: 'All Institutions', label: 'All Karpagam Institutions' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                institutionOptions: opts,
                institutionPage: 1,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.log('loadInstitutionList error:', error);
        }
    };

    const loadMoreInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const nextPage = (state.institutionPage || 1) + 1;
            const res: any = await Models.masters.institute_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                institutionOptions: [...state.institutionOptions, ...opts],
                institutionPage: nextPage,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.log('loadMoreInstitutionList error:', error);
        }
    };

    // ── 3. Qualification Dropdown API Functions ──────────────────────────────
    const loadQualificationList = async () => {
        try {
            setState({ qualificationLoading: true });
            const res: any = await Models.masters.qualification_list(1);
            const list = res?.data ?? [];
            const opts = [
                { value: 'All Qualifications', label: 'All Qualifications (UG / PG / Diploma)' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                qualificationOptions: opts,
                qualificationPage: 1,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.log('loadQualificationList error:', error);
        }
    };

    const loadMoreQualificationList = async () => {
        try {
            setState({ qualificationLoading: true });
            const nextPage = (state.qualificationPage || 1) + 1;
            const res: any = await Models.masters.qualification_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                qualificationOptions: [...state.qualificationOptions, ...opts],
                qualificationPage: nextPage,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.log('loadMoreQualificationList error:', error);
        }
    };

    // ── 4. Telecaller / Assigned Staff Dropdown API Functions ────────────────
    const loadTelecallerList = async (role?: string | null) => {
        const roleValue = role ?? state.roleFilter?.value ?? null;
        if (!roleValue) {
            setState({
                telecallerOptions: [{ value: 'All Telecallers', label: 'Select user' }],
                telecallerPage: 1,
                telecallerHasNext: false,
                telecallerLoading: false,
                telecallerFilter: null,
            });
            return;
        }
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.user.userList(1, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts = [
                { value: 'All Telecallers', label: 'Select user' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                telecallerOptions: opts,
                telecallerPage: 1,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.log('loadTelecallerList error:', error);
        }
    };

    const loadMoreTelecallerList = async () => {
        const roleValue = state.roleFilter?.value;
        if (!roleValue || !state.telecallerHasNext || state.telecallerLoading) return;
        try {
            setState({ telecallerLoading: true });
            const nextPage = (state.telecallerPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                telecallerOptions: [...state.telecallerOptions, ...opts],
                telecallerPage: nextPage,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.log('loadMoreTelecallerList error:', error);
        }
    };

    // ── 5. Admission Stage Dropdown API Function ─────────────────────────────
    const loadStageList = async () => {
        try {
            const res: any = await Models.masters.stage_list(1);
            const list = res?.data ?? [];
            const opts = [
                { value: 'All Stages', label: 'All Admission Stages' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ stageOptions: opts, stageHasNext: hasNext });
        } catch (error) {
            console.log('loadStageList error:', error);
        }
    };

    // ── 5b. Lead Source Dropdown API Functions ───────────────────────────────
    const loadLeadSourceList = async () => {
        try {
            setState({ leadSourceLoading: true });
            const res: any = await Models.masters.source_list(1);
            const list = res?.data ?? [];
            const opts = [
                { value: 'All Lead Sources', label: 'All Lead Sources' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                leadSourceOptions: opts,
                leadSourcePage: 1,
                leadSourceHasNext: hasNext,
                leadSourceLoading: false,
            });
        } catch (error) {
            setState({ leadSourceLoading: false });
            console.log('loadLeadSourceList error:', error);
        }
    };

    const loadCallOutcomeList = async (stageId?: string | number | null) => {
        const effectiveStageId =
            stageId !== undefined ? stageId : state.stageFilter?.value ?? null;
        if (!effectiveStageId || String(effectiveStageId) === 'All Stages') {
            setState({
                outcomeOptions: [{ value: 'All Call Status', label: 'All Call Status' }],
                outcomePage: 1,
                outcomeHasNext: null,
                outcomeLoading: false,
            });
            return;
        }
        try {
            setState({ outcomeLoading: true });
            const res: any = await Models.masters.stage_status_list(1, {
                stage_id: effectiveStageId,
            });
            const list = normalizeOutcomeRows(res?.data ?? res?.results ?? []);
            const opts = [
                { value: 'All Call Status', label: 'All Call Status' },
                ...Dropdown(list, 'name'),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                outcomeOptions: opts,
                outcomePage: 1,
                outcomeHasNext: hasNext,
                outcomeLoading: false,
            });
        } catch (error) {
            setState({ outcomeLoading: false });
            console.log('loadCallOutcomeList error:', error);
        }
    };

    const loadMoreCallOutcomeList = async () => {
        if (!state.outcomeHasNext || state.outcomeLoading) return;
        const effectiveStageId = state.stageFilter?.value ?? null;
        if (!effectiveStageId || String(effectiveStageId) === 'All Stages') return;
        try {
            setState({ outcomeLoading: true });
            const nextPage = (state.outcomePage || 1) + 1;
            const res: any = await Models.masters.stage_status_list(nextPage, {
                stage_id: effectiveStageId,
            });
            const list = normalizeOutcomeRows(res?.data ?? res?.results ?? []);
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                outcomeOptions: [...state.outcomeOptions, ...opts],
                outcomePage: nextPage,
                outcomeHasNext: hasNext,
                outcomeLoading: false,
            });
        } catch (error) {
            setState({ outcomeLoading: false });
            console.log('loadMoreCallOutcomeList error:', error);
        }
    };

    // ── 6. Filter Body Builder ───────────────────────────────────────────────
    const bodyData = () => {
        const body: any = {
            page_size: state.recordsPerPage || 10,
            pagination: state.viewMode !== 'kanban',
        };

        if (state.academicYear?.value) {
            body.academic_year = state.academicYear.value;
        }

        if (state.search?.trim()) {
            body.search = state.search.trim();
        }

        if (state.activeCategory && state.activeCategory !== 'all') {
            body.quick_tab = state.activeCategory;
        }

        if (state.outreachFilter?.value && state.outreachFilter.value !== 'All Call Status') {
            const outreachMap: Record<string, string> = {
                'Newly Assigned (Today)': 'newly_assigned',
                'Not Contacted': 'not_contacted',
                Contacted: 'contacted',
                'Follow-up Required': 'followup_required',
            };
            const key = String(state.outreachFilter.value);
            if (outreachMap[key]) {
                body.outreach_filter = outreachMap[key];
            } else {
                body.stage_status_id = state.outreachFilter.value;
            }
        }

        if (state.stateFilter?.value) {
            body.state_id = state.stateFilter.value;
        }

        if (state.districtFilter?.value) {
            body.district_id = state.districtFilter.value;
        }

        if (state.cityFilter?.value) {
            body.city_id = state.cityFilter.value;
        }

        if (state.institutionFilter?.value) {
            body.institution = state.institutionFilter.value;
        }

        if (state.qualificationFilter?.value) {
            const q = String(state.qualificationFilter.label || state.qualificationFilter.value).toLowerCase();
            if (q.includes('ug')) body.qualification_level = 'UG';
            else if (q.includes('pg')) body.qualification_level = 'PG';
            else if (q.includes('diploma')) body.qualification_level = 'Diploma';
            else body.qualification_level = state.qualificationFilter.value;
        }

        if (state.stageFilter?.value) {
            body.stage_id = state.stageFilter.value;
        }

        const selectedStaffId =
            state.telecallerFilter?.value &&
                String(state.telecallerFilter.value) !== 'All Telecallers'
                ? state.telecallerFilter.value
                : null;

        if (state.dataScope === 'team') {
            body.team = true;
            if (state.roleFilter?.value) {
                body.role = state.roleFilter.value;
            }
            if (selectedStaffId != null && selectedStaffId !== '') {
                body.staff_id = selectedStaffId;
            }
        } else {
            body.own = true;
        }

        body.team_filter_mode = state.recordType.toLowerCase();

        if (state.leadSourceFilter?.value) {
            body.source = state.leadSourceFilter.value;
        }

        if (state.datePeriod && state.datePeriod !== 'All') {
            const periodMap: Record<string, string> = {
                Today: 'today',
                'This Week': 'this_week',
                'This Month': 'this_month',
                'This Year': 'this_year',
                Custom: 'custom',
            };
            body.date_preset = periodMap[state.datePeriod] || 'all';
            if (state.datePeriod === 'Custom') {
                if (state.from_date) body.date_from = moment(state.from_date).format('YYYY-MM-DD');
                if (state.to_date) body.date_to = moment(state.to_date).format('YYYY-MM-DD');
            }
        }

        // if (state.sortBy?.value) {
        //     body.sort = state.sortBy.value;
        // }

        if (state.sortStatus?.columnAccessor && state.sortStatus?.direction) {
            body.sort_field = state.sortStatus.columnAccessor;
            body.sort_dir = state.sortStatus.direction;
        }

        return body;
    };

    // ── 7b. Table Data Mapper ────────────────────────────────────────────────
    const tableData = (res: any) => {
        const rawList = res?.data || res?.results || (Array.isArray(res) ? res : []);
        const data = rawList.map((item: any) => {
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
                enquiry_id: item?.enquiryId || item?.enquiry_id || (item?.id ? `KRP-2026-${String(item?.id).padStart(5, '0')}` : '—'),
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
                qualification_detail:
                    item?.qualification_detail ||
                    item?.result_status ||
                    (item?.resultPending || item?.result_pending ? 'Result Pending' : item?.streamOrDegree || item?.stream || ''),
                phone_number: item?.mobile || item?.phone_number || '',
                parent_phone: item?.parentMobile || item?.secondary_phone_number || item?.parent_phone || '-',
                parent_name: capitalizeFLetter(item?.parentName || item?.parent_name) || '',
                parent: item?.parentName
                    ? item?.parentMobile
                        ? `${capitalizeFLetter(item.parentName)} (${item.parentMobile})`
                        : capitalizeFLetter(item.parentName)
                    : item?.parentMobile || '-',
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
                    capitalizeFLetter(item?.institution),
                lead_source:
                    item?.enquirySource ||
                    capitalizeFLetter(item?.lead_source_category?.name) ||
                    capitalizeFLetter(item?.lead_source?.source) ||
                    capitalizeFLetter(item?.lead_source),
                outreach_status: item?.callOutcome || item?.outreach_status || '',
                assigned_to: assignedName || (assignedToId != null ? apiAssignedName || 'Assigned' : 'Unassigned'),
                assignedToName: apiAssignedName || assignedName,
                assignedToId,
                assigned_role: assignee.role || item?.assignedToRole || item?.assigned_role || '',
                assigned_by: capitalizeFLetter(item?.assignedByName || item?.createdByName || ''),
                assigned_by_role: item?.assignedByRole || item?.assignerRole || '',
                created_by_id: item?.createdById ?? item?.created_by_id ?? null,
                assigned_to_id: assignedToId,
                status:
                    item?.admissionStage ||
                    capitalizeFLetter(item?.status?.status) ||
                    capitalizeFLetter(item?.status),
                follow_up_status: item?.followUpStatus || item?.follow_up_status || null,
                follow_up_date: item?.nextFollowUpDate || item?.follow_up_date || item?.next_followup || '',
                next_followup: item?.nextFollowUpDate || item?.next_followup || '',
                counselling_status: item?.counsellingStatus || null,
                referred_counsellor: item?.referredByStaffName || item?.referred_counsellor || undefined,
                calls_count: item?.callAttempts ?? item?.callsCompleted ?? 0,
                calls_connected: item?.successfulContacts ?? 0,
                next_action: item?.nextActionText || '',
                created_at: item?.createdAt || item?.created_at || '',
                updated_at: item?.updatedAt || item?.updated_at || '',
                date: item?.createdAt || item?.created_at ? moment(item?.createdAt || item?.created_at).format('DD/MM/YYYY') : '',
                updated_on: item?.updatedAt || item?.updated_at ? moment(item?.updatedAt || item?.updated_at).format('DD/MM/YYYY') : '',
                remark: capitalizeFLetter(item?.remark) || '',
                personal_remarks: capitalizeFLetter(item?.personal_remarks) || '',
            };
        });

        const meta = res?.meta || {};
        setState({
            contactList: data,
            allData: res,
            totalRecords: meta.total || 0,
            count: meta.total || 0,
            next: meta.next || null,
            previous: meta.previous || null,
            currentPage: meta.page || 1,
        });
    };

    // ── 8. Get Contact List ──────────────────────────────────────────────────
    const getContactList = async (page = 1) => {
        try {
            setState({ isLoading: true });
            const body = bodyData();
            const res = await Models.contacts.list(page, body);
            tableData(res);
            setState({ isLoading: false });
        } catch (error) {
            setState({ isLoading: false });
            console.log('getContactList error:', error);
        }
    };

    const getContactCounts = async () => {
        try {
            const res: any = await Models.contacts.counts(bodyData());
            const data = res?.data || {};
            setState({
                categoryCounts: {
                    all: data.allContacts || 0,
                    new: data.new || 0,
                    unassigned: data.unassigned || 0,
                    assigned: data.assigned || data.allAssigned || 0,
                    overdue: data.overdueFollowUps || 0,
                    counselling: data.counselling || 0,
                },
            });
        } catch (error) {
            console.log('getContactCounts error:', error);
        }
    };

    const handleDeleteContact = (contact: any) => {
        const id = contact?.id;
        if (!id) {
            Failure('Contact id not found');
            return;
        }
        setState({ openRowMenuId: null, rowMenuPos: null });
        confirmAction({
            title: 'Delete this contact?',
            text: `Delete ${contact?.student_name || contact?.enquiry_id || 'this contact'}? This cannot be undone.`,
            confirmButtonText: 'Yes, Delete',
            onConfirm: async () => {
                try {
                    await Models.contacts.delete(id);
                    Success('Contact deleted successfully');
                    getContactList(state.currentPage || 1);
                    getContactCounts();
                } catch (error: any) {
                    Failure(typeof error === 'string' ? error : error?.message || 'Failed to delete contact');
                }
            },
        });
    };



    const dash = (value: any) => {
        if (value === null || value === undefined) return '-';
        if (typeof value === 'boolean') return value ? 'Yes' : 'No';
        const text = String(value).trim();
        return text ? text : '-';
    };

    const mapContactToSidebar = (contact: any | null): ContactDetailData | null => {
        if (!contact) return null;
        const countryStr =
            typeof contact.country === 'object' && contact.country
                ? contact.country?.name || contact.country?.country_name
                : contact.countryName ||
                (typeof contact.country === 'string' && !/^\d+$/.test(contact.country)
                    ? contact.country
                    : '');
        const countryId =
            contact.countryId ??
            contact.country_id ??
            (typeof contact.country === 'object' && contact.country ? contact.country?.id : null) ??
            null;
        const stateStr =
            typeof contact.state === 'object' && contact.state
                ? contact.state?.name || contact.state?.state_name
                : contact.stateName ||
                (typeof contact.state === 'string' && !/^\d+$/.test(contact.state)
                    ? contact.state
                    : '');
        const stateId =
            contact.stateId ??
            contact.state_id ??
            (typeof contact.state === 'object' && contact.state ? contact.state?.id : null) ??
            null;
        const districtStr =
            typeof contact.district === 'object' && contact.district
                ? contact.district?.name || contact.district?.district_name
                : contact.districtName ||
                (typeof contact.district === 'string' && !/^\d+$/.test(contact.district)
                    ? contact.district
                    : '');
        const districtId =
            contact.districtId ??
            contact.district_id ??
            (typeof contact.district === 'object' && contact.district ? contact.district?.id : null) ??
            null;
        const cityStr =
            typeof contact.city === 'object' && contact.city
                ? contact.city?.city_name || contact.city?.name
                : contact.cityName || contact.city;
        const cityId =
            contact.cityId ??
            contact.city_id ??
            (typeof contact.city === 'object' && contact.city ? contact.city?.id : null) ??
            null;
        const assigned =
            contact.assigned_to ||
            contact.assignedToName ||
            contact.assignedByName ||
            contact.assignmentStatus ||
            '';

        return {
            id: contact.id,
            studentName: dash(contact.student_name || contact.studentName),
            statusBadge: dash(contact.status || contact.admissionStage),
            recordNumber: dash(contact.record_number || contact.enquiry_id || contact.enquiryId),
            academicYear: dash(contact.academicYear || contact.academic_year),
            academicYearId: contact.academicYearId ?? contact.academic_year_id ?? null,
            leadSource: dash(contact.lead_source || contact.enquirySource),
            assignedOwner: dash(assigned),
            assignedToId: contact.assignedToId ?? contact.assigned_to_id ?? null,
            assignedToRole: contact.assignedToRole || contact.assigned_role || null,
            followUpOwner: dash(assigned),
            owner: dash(assigned),
            createdByName:
                contact.createdByName ||
                contact.created_by_name ||
                (typeof contact.createdBy === 'string'
                    ? contact.createdBy
                    : contact.createdBy?.name ||
                    `${contact.createdBy?.first_name || ''} ${contact.createdBy?.last_name || ''}`.trim() ||
                    contact.createdBy?.username) ||
                (typeof contact.created_by === 'string'
                    ? contact.created_by
                    : contact.created_by?.name ||
                    `${contact.created_by?.first_name || ''} ${contact.created_by?.last_name || ''}`.trim() ||
                    contact.created_by?.username) ||
                null,
            assignedDate: contact.assignedDateTime
                ? moment(contact.assignedDateTime).format('DD/MM/YYYY')
                : dash(contact.assignedDate),
            assignedDateTime: contact.assignedDateTime || '',
            createdDate: dash(
                contact.createdAt || contact.created_at
                    ? moment(contact.createdAt || contact.created_at).format('DD/MM/YYYY')
                    : ''
            ),
            mobile: dash(contact.phone_number || contact.mobile),
            email: dash(contact.email),
            country: dash(countryStr),
            countryId,
            state: dash(stateStr),
            stateId,
            district: dash(districtStr),
            districtId,
            city: dash(cityStr),
            cityId,
            parentName: dash(contact.parent_name || contact.parentName),
            parentRelation: dash(contact.parentRelation || contact.parent_relation),
            parentMobile: dash(
                contact.parent_phone === '-'
                    ? ''
                    : contact.parent_phone || contact.parentMobile
            ),
            address: dash(contact.address),
            qualification: dash(
                contact.qualification ||
                contact.currentQualification ||
                contact.educationLevel
            ),
            qualificationId:
                contact.currentQualificationId ??
                contact.qualificationId ??
                contact.qualification_id ??
                null,
            educationLevel: contact.educationLevel || '',
            twelfthPercentage: String(contact.twelfthPercentage || contact.twelfthMarks || '').trim(),
            marksPercentage: String(contact.marksPercentage || '').trim(),
            cutoffScore: String(contact.cutoffScore || '').trim(),
            admissionEntryType: contact.admissionEntryType || '',
            resultMarks: dash(
                contact.resultPending || contact.result_pending ? 'Result Pending' : contact.resultMarks
            ),
            batch: dash(contact.passingYear || contact.passing_year || contact.batch),
            school: dash(contact.schoolOrCollege || contact.school),
            board: dash(contact.boardOrUniversity || contact.board),
            stream: dash(contact.streamOrDegree || contact.stream),
            marks10th: dash(contact.tenthPercentage || contact.marks10th),
            specialization: dash(contact.interestedSpecialization || contact.specialization),
            institution: dash(contact.institution || contact.interestedInstitution),
            institutionId: contact.interestedInstitutionId ?? null,
            interestStream: dash(contact.interestedStream || contact.streamName),
            interestStreamId: contact.interestedStreamId ?? contact.streamId ?? null,
            degreeLevel: dash(contact.interestedDegreeLevel || contact.degreeLevelName || contact.degreeLevel),
            degreeLevelId: contact.interestedDegreeLevelId ?? contact.degreeLevelId ?? null,
            course: dash(contact.target_course || contact.interestedCourse),
            courseId: contact.interestedCourseId ?? null,
            leadSourceId: contact.enquirySourceId ?? null,
            applicationNo: dash(contact.applicationNumber || contact.application_no),
            hostel: dash(
                contact.hostelRequired === undefined && contact.hostel === undefined
                    ? ''
                    : contact.hostel ?? contact.hostelRequired
            ),
            transport: dash(
                contact.transportRequired === undefined && contact.transport === undefined
                    ? ''
                    : contact.transport ?? contact.transportRequired
            ),
            scholarship: dash(
                contact.scholarshipInterest === undefined && contact.scholarship === undefined
                    ? ''
                    : contact.scholarship ?? contact.scholarshipInterest
            ),
            referenceType: dash(contact.refSourceType || contact.referenceType),
            callsAttempted: contact.callAttempts ?? contact.calls_count ?? contact.callsAttempted ?? 0,
            callsConnected:
                contact.successfulContacts ?? contact.calls_connected ?? contact.callsConnected ?? 0,
            callsCompleted: contact.callsCompleted ?? contact.calls_completed ?? null,
            lastOutcome: contact.callOutcome || contact.outreach_status || contact.lastOutcome || '',
            nextAction: contact.nextActionText || contact.next_action || contact.nextAction || '',
            remarks: contact.remarks ?? contact.remark ?? null,
            followUpStatus: contact.followUpStatus ?? contact.follow_up_status ?? null,
            nextFollowUpDate:
                contact.nextFollowUpDate ||
                contact.next_follow_up_date ||
                contact.follow_up_date ||
                contact.next_followup ||
                null,
            nextFollowUpTime:
                contact.nextFollowUpTime ||
                contact.next_follow_up_time ||
                contact.follow_up_time ||
                null,
            counsellingStatus: contact.counsellingStatus ?? contact.counselling_status ?? null,
            counsellingRemark:
                contact.counselling_remark ?? contact.counsellingRemark ?? null,
            counsellingFollowUpDate:
                contact.counselling_followUpDate ?? contact.counsellingFollowUpDate ?? null,
            counsellingFollowUpTime:
                contact.counselling_followUpTime ?? contact.counsellingFollowUpTime ?? null,
            referredByStaffName:
                contact.referredByStaffName ?? contact.referred_by_staff_name ?? null,
            referralReason: contact.referralReason ?? contact.referral_reason ?? null,
            upcomingCounsellingAppointment:
                contact.upcomingCounsellingAppointment ??
                contact.upcoming_counselling_appointment ??
                null,
            admissionStage: contact.admissionStage || contact.status || null,
            admissionStageId: contact.admissionStageId ?? contact.admission_stage_id ?? null,
            resultPending: Boolean(contact.resultPending ?? contact.result_pending),
        };
    };

    // ── 8. View Contact Details → ContactDetailSidebar ───────────────────────
    const handleViewContact = async (contact: any) => {
        setState({
            actionContact: contact,
            isOpenViewDetails: true,
            openRowMenuId: null,
            rowMenuPos: null,
            viewingContact: contact,
        });

        if (!contact?.id) return;
        try {
            const res: any = await Models.contacts.details(contact.id);
            const d = res?.data;
            if (!d) return;

            const assignedName =
                d.assignedToName ||
                d.assignedByName ||
                (d.assignmentStatus && String(d.assignmentStatus).trim()) ||
                '';

            const detailedContact: any = {
                ...d,
                id: d.id,
                student_name: d.studentName || '',
                studentName: d.studentName || '',
                enquiry_id: d.enquiryId || '',
                enquiryId: d.enquiryId || '',
                record_number: d.enquiryId || '',
                phone_number: d.mobile || '',
                mobile: d.mobile || '',
                email: d.email || '',
                parent_name: d.parentName || '',
                parentName: d.parentName || '',
                parent_phone: d.parentMobile || '',
                parentMobile: d.parentMobile || '',
                parentRelation: d.parentRelation || '',
                country: d.country || '',
                countryId:
                    d.countryId ??
                    (typeof d.country === 'object' && d.country ? d.country?.id : null) ??
                    null,
                state: d.state || '',
                stateId:
                    d.stateId ??
                    (typeof d.state === 'object' && d.state ? d.state?.id : null) ??
                    null,
                district: d.district || '',
                districtId:
                    d.districtId ??
                    (typeof d.district === 'object' && d.district ? d.district?.id : null) ??
                    null,
                city: d.city || '',
                cityId:
                    d.cityId ??
                    (typeof d.city === 'object' && d.city ? d.city?.id : null) ??
                    null,
                qualification: d.currentQualification || d.educationLevel || '',
                currentQualification: d.currentQualification || '',
                currentQualificationId: d.currentQualificationId ?? d.qualificationId ?? null,
                educationLevel: d.educationLevel || '',
                schoolOrCollege: d.schoolOrCollege || '',
                boardOrUniversity: d.boardOrUniversity || '',
                streamOrDegree: d.streamOrDegree || '',
                tenthPercentage: d.tenthPercentage || '',
                twelfthPercentage: d.twelfthPercentage || '',
                marksPercentage: d.marksPercentage || '',
                cutoffScore: d.cutoffScore || '',
                admissionEntryType: d.admissionEntryType || '',
                passingYear: d.passingYear || '',
                resultPending: Boolean(d.resultPending),
                institution: d.interestedInstitution || '',
                interestedInstitution: d.interestedInstitution || '',
                interestedInstitutionId: d.interestedInstitutionId ?? null,
                interestedStream: d.interestedStream || '',
                interestedStreamId: d.interestedStreamId ?? null,
                interestedDegreeLevel: d.interestedDegreeLevel || '',
                interestedDegreeLevelId: d.interestedDegreeLevelId ?? null,
                target_course: d.interestedCourse || '',
                interestedCourse: d.interestedCourse || '',
                interestedCourseId: d.interestedCourseId ?? null,
                interestedSpecialization: d.interestedSpecialization || '',
                interestedSpecializationId: d.interestedSpecializationId ?? null,
                lead_source: d.enquirySource || '',
                enquirySource: d.enquirySource || '',
                enquirySourceId: d.enquirySourceId ?? null,
                refSourceType: d.refSourceType || '',
                status: d.admissionStage || '',
                admissionStage: d.admissionStage || '',
                admissionStageId: d.admissionStageId ?? null,
                assigned_to: assignedName,
                assignedToName: assignedName,
                assignedToId: d.assignedToId ?? null,
                assigned_to_id: d.assignedToId ?? null,
                assignedToRole: d.assignedToRole || d.assigned_role || '',
                assigned_role: d.assignedToRole || d.assigned_role || '',
                assignmentStatus: d.assignmentStatus || '',
                assignedDate: d.assignedDateTime
                    ? moment(d.assignedDateTime).format('DD/MM/YYYY')
                    : '',
                assignedDateTime: d.assignedDateTime || '',
                follow_up_status: d.followUpStatus ?? null,
                followUpStatus: d.followUpStatus ?? null,
                follow_up_date: d.nextFollowUpDate || d.next_follow_up_date || '',
                nextFollowUpDate: d.nextFollowUpDate || d.next_follow_up_date || '',
                nextFollowUpTime: d.nextFollowUpTime || d.next_follow_up_time || null,
                next_follow_up_time: d.nextFollowUpTime || d.next_follow_up_time || null,
                nextActionText: d.nextActionText || '',
                remarks: d.remarks ?? null,
                counselling_status: d.counsellingStatus ?? null,
                counsellingStatus: d.counsellingStatus ?? null,
                counselling_remark: d.counselling_remark ?? d.counsellingRemark ?? null,
                counsellingRemark: d.counselling_remark ?? d.counsellingRemark ?? null,
                counselling_followUpDate:
                    d.counselling_followUpDate ?? d.counsellingFollowUpDate ?? null,
                counsellingFollowUpDate:
                    d.counselling_followUpDate ?? d.counsellingFollowUpDate ?? null,
                counselling_followUpTime:
                    d.counselling_followUpTime ?? d.counsellingFollowUpTime ?? null,
                counsellingFollowUpTime:
                    d.counselling_followUpTime ?? d.counsellingFollowUpTime ?? null,
                referredByStaffName: d.referredByStaffName ?? null,
                referralReason: d.referralReason ?? null,
                upcomingCounsellingAppointment: d.upcomingCounsellingAppointment ?? null,
                callOutcome: d.callOutcome ?? null,
                callAttempts: d.callAttempts ?? 0,
                callsCompleted: d.callsCompleted ?? 0,
                successfulContacts: d.successfulContacts ?? 0,
                hostelRequired: Boolean(d.hostelRequired),
                transportRequired: Boolean(d.transportRequired),
                scholarshipInterest: Boolean(d.scholarshipInterest),
                whatsappOptIn: d.whatsappOptIn ?? true,
                applicationNumber: d.applicationNumber || '',
                academicYear: d.academicYear || getActiveAcademicYearLabel() || '',
                academicYearId: d.academicYearId ?? getActiveAcademicYearId(),
                address: d.address || '',
                createdAt: d.createdAt || '',
                updatedAt: d.updatedAt || '',
            };

            setState({
                actionContact: detailedContact,
                viewingContact: detailedContact,
            });
        } catch (error) {
            console.log('contacts.details error:', error);
        }
    };

    const buildContactPayload = (payload: Record<string, any>) => {
        const track = payload.academicTrack ? String(payload.academicTrack) : '';
        let educationLevel: string | null = payload.educationLevel || null;
        if (!educationLevel && track) {
            if (track.includes('PG')) educationLevel = 'PG';
            else if (track.includes('Diploma')) educationLevel = 'Diploma';
            else if (track.includes('UG') || track.includes('12th')) educationLevel = 'UG';
        }

        return {
            academicYearId:
                payload.academicYearId ??
                state.academicYear?.value ??
                getActiveAcademicYearId(),
            academicYear:
                payload.academicYear ||
                state.academicYear?.label ||
                getActiveAcademicYearLabel() ||
                null,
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
                schoolOrCollege: payload.schoolName,
                boardOrUniversity: payload.board,
                streamOrDegree: payload.stream,
                tenthPercentage: payload.tenthMarks,
                twelfthPercentage: payload.twelfthMarks,
                passingYear: payload.passingYear,
                cutoffScore: payload.cutoffScore,
                degreeMarks: payload.degreeMarks,
                entranceScore: payload.entranceScore,
                admissionEntryType: payload.admissionEntryType,
            }),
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
            getContactList(1);
            getContactCounts();
        } catch (error: any) {
            if (error instanceof Yup.ValidationError) {
                const validationErrors: Record<string, string> = {};
                error.inner.forEach((err) => {
                    if (err.path) validationErrors[err.path] = err.message;
                });
                Failure(Object.values(validationErrors)[0] || 'Please enter all required fields');
                throw error;
            }
            Failure(typeof error === 'string' ? error : error?.message || 'Failed to create contact');
            throw error;
        }
    };

    const handleUpdateContact = async (id: string | number, payload: Record<string, any>) => {
        try {
            const body = buildContactPayload(payload);
            await Validation.createStudentContactValidation.validate(body, { abortEarly: false });
            await Models.contacts.update(body, id);

            if (payload.documentFile instanceof File) {
                const file: File = payload.documentFile;
                const documentBody = {
                    contactId: id,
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

            Success('Contact updated successfully');
            getContactList(state.currentPage || 1);
            getContactCounts();
            if (state.isOpenViewDetails) {
                await handleViewContact({ id });
            }
        } catch (error: any) {
            if (error instanceof Yup.ValidationError) {
                const validationErrors: Record<string, string> = {};
                error.inner.forEach((err) => {
                    if (err.path) validationErrors[err.path] = err.message;
                });
                Failure(Object.values(validationErrors)[0] || 'Please enter all required fields');
                throw error;
            }
            Failure(typeof error === 'string' ? error : error?.message || 'Failed to update contact');
            throw error;
        }
    };

    const handleEditContact = (contact?: any) => {
        const target = contact || state.actionContact || state.viewingContact;
        if (!target?.id) {
            Failure('Contact not found');
            return;
        }
        setState({
            editingContact: target,
            isOpenAddContact: true,
            openRowMenuId: null,
            rowMenuPos: null,
        });
    };

    const handleCloseViewContact = () => {
        setState({ isOpenViewDetails: false, viewingContact: null });
    };

    // ── 9. Open an in-app WhatsApp conversation ──────────────────────────────
    const handleWhatsAppClick = (phoneNum?: string, selectedContact?: any) => {
        const contact = selectedContact || state.actionContact || state.viewingContact;
        const cleanPhone = String(
            phoneNum || contact?.phone_number || ''
        ).replace(/[^0-9]/g, '');
        if (!cleanPhone) {
            Failure('No valid phone number found for WhatsApp');
            return;
        }

        const assignedTo = contact?.assigned_to;
        const city =
            typeof contact?.city === 'object' ? contact.city?.city_name || '' : contact?.city || '';
        const institution =
            typeof contact?.institution === 'object'
                ? contact.institution?.name || ''
                : contact?.institution || '';

        router.push({
            pathname: '/apps/chat',
            query: {
                contactId: String(contact?.id || contact?.enquiry_id || ''),
                phone: cleanPhone,
                contactName: contact?.student_name || '',
                recordNumber: contact?.record_number || contact?.record_no || contact?.enquiry_id || '',
                email: contact?.email || contact?.student_email || contact?.email_id || '',
                city,
                institution,
                course: contact?.target_course || '',
                stage:
                    typeof contact?.status === 'object'
                        ? contact.status?.status || ''
                        : contact?.status || '',
                owner:
                    typeof assignedTo === 'object'
                        ? `${assignedTo?.first_name || ''} ${assignedTo?.last_name || ''}`.trim()
                        : assignedTo || '',
            },
        });
    };

    // ── 10. Call & Update → CallAndUpdateModal ───────────────────────────────
    const handleOpenLogCall = (contact: any) => {
        setState({
            actionContact: contact,
            isOpenCallUpdate: true,
            openRowMenuId: null,
            rowMenuPos: null,
            callingContact: contact,
        });
    };

    const handleCloseLogCall = () => {
        setState({ isOpenCallUpdate: false, callingContact: null });
    };

    const handleOpenUpdateStage = (contact: any, targetStage?: string) => {
        setState({
            actionContact: contact,
            isOpenUpdateStage: true,
            targetStageForModal: targetStage,
            openRowMenuId: null,
            rowMenuPos: null,
        });
    };

    const handleSaveCallSubmit = () => {
        if (!state.callingContact) return;
        const payload = {
            contactId: state.callingContact.id || state.callingContact.enquiry_id,
            outcome: state.callOutcome,
            notes: state.callNotes,
            scheduleFollowUp: state.callScheduleFollowUp,
            callbackDate: state.callScheduleFollowUp ? state.callCallbackDate : null,
            callbackTime: state.callScheduleFollowUp ? state.callCallbackTime : null,
            referCounsellor: state.callReferCounsellor,
            priority: state.callReferCounsellor ? state.callPriority : null,
            referralReason: state.callReferCounsellor ? state.callReferralReason : null,
        };
        console.log('Call update payload:', payload);
        Success('Call update logged & CRM updated successfully');
        setState({ callingContact: null });
    };

    // ── 11. Filter Reset Function ────────────────────────────────────────────
    const handleResetAllFilters = () => {
        setState({
            search: '',
            stateFilter: null,
            districtFilter: null,
            cityFilter: null,
            institutionFilter: null,
            qualificationFilter: null,
            roleFilter: ROLE_OPTIONS[0],
            telecallerFilter: null,
            stageFilter: null,
            leadSourceFilter: null,
            outreachFilter: null,
            datePeriod: 'All',
            from_date: null,
            to_date: null,
            dataScope: 'own',
            recordType: 'All',
            activeCategory: 'all',
            currentPage: 1,
        });
        loadTelecallerList(ROLE_OPTIONS[0].value);
        loadDistrictList();
        loadCityList();
        loadCallOutcomeList(null);
    };

    const handlePeriodChange = (period: PeriodOption) => {
        if (period === 'Custom') {
            setState({
                datePeriod: period,
                from_date: null,
                to_date: null,
                currentPage: 1,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        setState({ datePeriod: period, from_date: from, to_date: to, currentPage: 1 });
    };

    const periodChipLabel =
        state.datePeriod === 'Custom'
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD/MM/YYYY') : '…'} – ${state.to_date ? moment(state.to_date).format('DD/MM/YYYY') : '…'
            }`
            : `Period: ${state.datePeriod}`;

    const clearCustomDates = () => {
        setState({ datePeriod: 'All', from_date: null, to_date: null, currentPage: 1 });
    };

    const toggleRowSelection = (id: string) => {
        const exists = state.selectedIds.includes(id);
        setState({
            selectedIds: exists ? state.selectedIds.filter((x) => x !== id) : [...state.selectedIds, id],
        });
    };

    const selectCurrentPageRows = () => {
        const ids = (state.contactList || []).map((r) => String(r.id || r.enquiry_id));
        setState({ selectedIds: ids, showWhatsAppMenu: false });
    };

    const selectAllMatchingRows = () => {
        const ids = (state.contactList || []).map((row) => String(row.id || row.enquiry_id));
        setState({ selectedIds: Array.from(new Set(ids)) });
    };

    const mapContactToAudienceOption = (contact: any): AudienceStudentOption => {
        const phone = String(contact.phone_number || contact.mobile || '');
        const city =
            typeof contact.city === 'object' && contact.city
                ? contact.city.city_name || contact.city.name || '—'
                : contact.city || '—';
        const institution =
            typeof contact.institution === 'object' && contact.institution
                ? contact.institution.name || 'KAHE'
                : contact.interestedInstitution || contact.institution || 'KAHE';

        return {
            id: String(contact.id || contact.enquiry_id || contact.enquiryId || ''),
            recordNumber:
                contact.record_number ||
                contact.record_no ||
                contact.enquiry_id ||
                contact.enquiryId ||
                '—',
            studentName:
                contact.student_name || contact.studentName || 'Contact',
            mobile: phone,
            city: String(city),
            institution: String(institution || 'KAHE'),
            course:
                contact.target_course ||
                contact.interestedCourse ||
                'Course not collected',
            qualification:
                contact.qualification ||
                contact.currentQualification ||
                contact.educationLevel ||
                '—',
            stage: contact.status || contact.admissionStage || 'New',
            source:
                contact.lead_source || contact.enquirySource || 'Website',
            academicYear:
                contact.academic_year ||
                contact.academicYear ||
                getActiveAcademicYearLabel(),
            consent: phone.replace(/\D/g, '') ? 'Opted In' : 'Opted Out',
        };
    };

    /** Open broadcasts with contactIds preselected (full table still loads). */
    const openBroadcastWithContactIds = (
        contacts: any[],
        emptyMessage = 'No WhatsApp-eligible contacts to open.'
    ) => {
        const audience = contacts
            .map(mapContactToAudienceOption)
            .filter(
                (c) =>
                    Boolean(String(c.id || '').trim()) &&
                    c.consent === 'Opted In' &&
                    Boolean(String(c.mobile || '').replace(/\D/g, ''))
            );

        const contactIds = (
            audience.length > 0
                ? audience.map((c) => c.id)
                : contacts
                    .map((c) => String(c.id || c.enquiry_id || c.enquiryId || ''))
                    .filter(Boolean)
        ).join(',');

        if (!contactIds) {
            Failure(emptyMessage);
            return;
        }

        if (audience.length > 0) {
            try {
                storeFilteredWhatsAppAudience(audience);
            } catch (error) {
                console.log('Failed to store WhatsApp audience:', error);
            }
        }

        setState({ showWhatsAppMenu: false });
        router.push({
            pathname: '/apps/chat',
            query: {
                view: 'broadcasts',
                audience: 'selected',
                contactIds,
            },
        });
    };

    /** Fetch all contacts matching current filters (not just current page). */
    const fetchAllFilteredContacts = async () => {
        const total =
            Number(state.totalRecords || state.categoryCounts?.[state.activeCategory] || 0) ||
            0;
        const pageSize = Math.max(total, state.recordsPerPage || 10, 1);
        const body = {
            ...bodyData(),
            page_size: pageSize,
            pagination: true,
        };
        const res: any = await Models.contacts.list(1, body);
        const rawList = res?.data || res?.results || (Array.isArray(res) ? res : []);
        return Array.isArray(rawList) ? rawList : [];
    };

    /** Menu 1: filtered/matching contacts → pass ALL matching contactIds */
    const handleBroadcastFilteredContacts = async () => {
        try {
            setState({ showWhatsAppMenu: false });
            const allFiltered = await fetchAllFilteredContacts();
            openBroadcastWithContactIds(
                allFiltered,
                'No filtered WhatsApp-eligible contacts to open.'
            );
        } catch (error) {
            console.log('fetchAllFilteredContacts error:', error);
            // Failure('Unable to load filtered contacts for WhatsApp bulk message.');
        }
    };

    /** Menu 2: current page rows → pass contactIds */
    const handleBroadcastCurrentPageContacts = () => {
        const pageRows = state.contactList || [];
        const ids = pageRows.map((r) => String(r.id || r.enquiry_id));
        setState({ selectedIds: ids, showWhatsAppMenu: false });
        openBroadcastWithContactIds(
            pageRows,
            'No WhatsApp-eligible contacts on this page.'
        );
    };

    /** Selection bar / kanban: checked rows → pass contactIds */
    const handleBroadcastSelectedContacts = () => {
        const selectedRows = (state.contactList || []).filter((contact) => {
            const id = String(contact.id || contact.enquiry_id);
            return state.selectedIds.includes(id);
        });
        openBroadcastWithContactIds(
            selectedRows,
            'Select at least one WhatsApp-eligible contact.'
        );
    };

    // =========================================================================
    // DATA PROCESSING: FILTERING, SORTING & PAGINATION
    // =========================================================================
    const totalRecords = state.totalRecords ?? state.contactList?.length ?? 0;
    const totalPages = Math.ceil(totalRecords / state.recordsPerPage) || 1;
    const startIndex = (state.currentPage - 1) * state.recordsPerPage;
    const endIndex = Math.min(startIndex + (state.contactList?.length || 0), totalRecords);

    const hasActiveFilters =
        state.search.trim() !== '' ||
        !!state.stateFilter?.value ||
        !!state.districtFilter?.value ||
        !!state.cityFilter?.value ||
        !!state.institutionFilter?.value ||
        !!state.qualificationFilter?.value ||
        (state.dataScope === 'team' &&
            !!state.roleFilter?.value &&
            state.roleFilter.value !== ROLE_OPTIONS[0].value) ||
        (state.dataScope === 'team' && !!state.telecallerFilter?.value) ||
        !!state.stageFilter?.value ||
        !!state.leadSourceFilter?.value ||
        !!state.outreachFilter?.value ||
        state.datePeriod !== 'All';

    const filteredCount = totalRecords || state.contactList?.length || 0;
    // API already returns the current page sorted by `sort` — do not re-sort client-side
    const pagedContactList = state.contactList || [];
    const pageRowCount = pagedContactList.length;
    const selectedWhatsAppEligibleCount = (state.contactList || []).filter((row) => {
        const id = String(row.id || row.enquiry_id);
        return state.selectedIds.includes(id) && Boolean(String(row.phone_number || '').replace(/\D/g, ''));
    }).length;
    const allPageSelected =
        pageRowCount > 0 &&
        state.contactList.every((r) => state.selectedIds.includes(String(r.id || r.enquiry_id)));

    const kanbanItems = useMemo<PipelineKanbanCardItem[]>(() => {
        return (state.contactList || []).map((row) => {
            const id = String(row.id || row.enquiry_id);
            const recordNo = (row as any).record_number || row.enquiry_id || id;
            const cityStr =
                typeof row.city === 'object' && row.city
                    ? (row.city as any).city_name || (row.city as any).name || '—'
                    : row.city || '—';
            let assignedStr = row.assigned_to as any;
            if (typeof assignedStr === 'object' && assignedStr) {
                assignedStr =
                    `${assignedStr.first_name || ''} ${assignedStr.last_name || ''}`.trim() ||
                    assignedStr.username ||
                    'Unassigned';
            }
            const followDateRaw =
                (row as any).follow_up_date ||
                (row as any).next_follow_up ||
                (row as any).callback_date ||
                '';
            const parsedFollow = followDateRaw && moment(followDateRaw).isValid()
                ? moment(followDateRaw).format('YYYY-MM-DD')
                : followDateRaw
                    ? String(followDateRaw)
                    : '';
            let followupBadge: PipelineKanbanCardItem['followup_badge'];
            if (parsedFollow) {
                const today = moment().format('YYYY-MM-DD');
                if (parsedFollow === today) followupBadge = 'Due Today';
                else if (moment(parsedFollow).isBefore(today, 'day')) followupBadge = 'Overdue';
                else followupBadge = 'Upcoming';
            }
            const stage = normalizePipelineStage(row.status);
            const callsCount = Number(
                (row as any).calls_count ??
                (row as any).call_attempts ??
                (row as any).attempts ??
                (stage === 'New' ? 0 : 1)
            );

            return {
                id,
                student_name: row.student_name || 'Candidate',
                record_number: String(recordNo),
                city: String(cityStr),
                target_course:
                    row.target_course && row.target_course !== '—'
                        ? row.target_course
                        : row.qualification || 'Pending',
                institution: row.institution || 'KAHE',
                level: deriveLevelLabel(row.qualification),
                assigned_to: assignedStr || 'Unassigned',
                calls_count: callsCount,
                followup_badge: followupBadge,
                followup_date: parsedFollow || undefined,
                stage,
                raw: row,
            };
        });
    }, [state.contactList]);

    // ── DataTable Columns (Student Contacts screenshot layout) ───────────────
    const columns: DataTableColumn<any>[] = [
        {
            accessor: 'select',
            title: (
                <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={() => {
                        if (allPageSelected) {
                            setState({ selectedIds: [] });
                        } else {
                            selectCurrentPageRows();
                        }
                    }}
                    className="h-3.5 w-3.5 rounded border-gray-300"
                    aria-label="Select all rows on page"
                />
            ),
            render: (row: any) => {
                const id = String(row.id || row.enquiry_id);
                return (
                    <input
                        type="checkbox"
                        checked={state.selectedIds.includes(id)}
                        onChange={() => toggleRowSelection(id)}
                        onClick={(event) => event.stopPropagation()}
                        className="h-3.5 w-3.5 rounded border-gray-300"
                        aria-label={`Select ${row.student_name}`}
                    />
                );
            },
        },
        {
            accessor: 'enquiry_id',
            title: 'Record Number',
            sortable: true,
            render: (row: any) => (
                <button
                    type="button"
                    onClick={() => handleViewContact(row)}
                    className="record-number hover:underline"
                >
                    {(row as any).record_number || row.enquiry_id || '—'}
                </button>
            ),
        },
        {
            accessor: 'student_name',
            title: (
                <span className="inline-flex items-center gap-1">
                    Student Name
                    {/* <ArrowUpDown className="h-3 w-3 text-muted" /> */}
                </span>
            ),
            sortable: true,
            render: (row: any) => (
                <button
                    type="button"
                    onClick={() => handleViewContact(row)}
                    className="body-text text-left font-semibold text-primary hover:text-green"
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'phone_number',
            title: 'Mobile',
            noWrap: true,
            render: (row: any) => {
                const parentPhone =
                    row.parent_phone && row.parent_phone !== '-'
                        ? row.parent_phone
                        : '';
                return (
                    <div className="flex min-w-[8.5rem] flex-col whitespace-nowrap">
                        <span className="body-text font-semibold text-primary">
                            {row.phone_number || '—'}
                        </span>
                        {parentPhone && (
                            <span className="body-sub-text mt-0.5 font-normal text-secondary">
                                P: {parentPhone}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            accessor: 'city',
            title: 'City',
            sortable: true,
            render: (row: any) => {
                const cityStr =
                    typeof row.city === 'object' && row.city
                        ? (row.city as any).city_name || (row.city as any).name
                        : row.city;
                return (
                    <span className="body-text font-medium text-primary">
                        {cityStr || '—'}
                    </span>
                );
            },
        },
        {
            accessor: 'lead_source',
            title: 'Lead Source',
            render: (row: any) => (
                <span className="lead-source-badge">
                    {(row as any).lead_source || 'Website'}
                </span>
            ),
        },
        {
            accessor: 'qualification',
            title: 'Qualification',
            render: (row: any) => {
                const main =
                    row.qualification && row.qualification !== '—'
                        ? row.qualification
                        : '—';
                const detail = String((row as any).qualification_detail || '').trim();
                const showDetail = detail && detail.toLowerCase() !== String(main).toLowerCase();
                return (
                    <div className="flex max-w-[200px] flex-col">
                        <span className="body-text truncate font-semibold text-primary">
                            {main}
                        </span>
                        {showDetail ? (
                            <span
                                className={`body-sub-text mt-0.5 truncate ${detail.toLowerCase().includes('pending')
                                    ? 'italic text-secondary'
                                    : 'font-normal text-secondary'
                                    }`}
                            >
                                {detail}
                            </span>
                        ) : null}
                    </div>
                );
            },
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            sortable: true,
            render: (row: any) => {
                const inst = row.institution || 'KAHE';
                const course = row.target_course && row.target_course !== '—' ? row.target_course : 'Pending';
                const isPending = String(course).toLowerCase() === 'pending';
                return (
                    <div className="flex max-w-[200px] flex-col">
                        <span className="body-text truncate font-semibold text-primary">
                            {inst}
                        </span>
                        <span
                            className={`body-sub-text mt-0.5 truncate ${isPending ? 'italic text-secondary' : 'font-normal text-secondary'
                                }`}
                        >
                            {course}
                        </span>
                    </div>
                );
            },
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
            sortable: false,
            render: (row: any) => <AssignedByCell row={row} />,
        },
        {
            accessor: 'status',
            title: (
                <span className="inline-flex items-center gap-1">
                    Stage
                    {/* <ArrowUpDown className="h-3 w-3 text-secondary" /> */}
                </span>
            ),
            sortable: true,
            render: (row: any) => {
                const statusStr =
                    typeof row.status === 'object' && row.status
                        ? (row.status as any).status || (row.status as any).name || 'New'
                        : row.status || 'New';
                const cls = getStageBadgeClass(String(statusStr));
                return (
                    <span className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${cls}`}>
                        {statusStr}
                    </span>
                );
            },
        },
        {
            accessor: 'follow_up',
            title: (
                <span className="inline-flex items-center gap-1">
                   Scheduled Follow-up
                    {/* <ArrowUpDown className="h-3 w-3 text-muted" /> */}
                </span>
            ),
            render: (row: any) => {
                const stage = normalizePipelineStage(row.status);
                if (stage === 'Applied' || stage === 'Admitted') {
                    return (
                        <div className="flex flex-col">
                            <span
                                className={`body-sub-text inline-flex w-fit rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                                    'Completed'
                                )}`}
                            >
                                Completed
                            </span>
                        </div>
                    );
                }
                const apiFollowStatus = String(
                    (row as any).follow_up_status || (row as any).followUpStatus || ''
                ).trim();
                const followDate =
                    (row as any).follow_up_date ||
                    (row as any).next_follow_up ||
                    (row as any).next_followup ||
                    (row as any).callback_date ||
                    '';
                if (!followDate || !moment(followDate).isValid()) {
                    const label = apiFollowStatus || 'Not scheduled';
                    return (
                        <span
                            className={`body-sub-text inline-flex w-fit rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                                label
                            )}`}
                        >
                            {label}
                        </span>
                    );
                }
                const today = moment().startOf('day');
                const follow = moment(followDate).startOf('day');
                const derivedLabel = follow.isBefore(today, 'day')
                    ? 'Overdue'
                    : follow.isSame(today, 'day')
                        ? 'Due Today'
                        : 'Upcoming';
                const label = apiFollowStatus || derivedLabel;
                return (
                    <div className="flex flex-col">
                        <span
                            className={`body-sub-text inline-flex w-fit rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                                label
                            )}`}
                        >
                            {label}
                        </span>
                        <span className="body-sub-text mt-0.5 font-mono font-medium text-secondary">
                            {moment(followDate).format('DD/MM/YYYY')}
                        </span>
                    </div>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right',
            render: (row: any) => {
                const rowId = String(row.id || row.enquiry_id);
                const menuOpen = state.openRowMenuId === rowId;
                return (
                    <div
                        className="relative flex items-center justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => handleOpenLogCall(row)}
                            className="btn-sm-green"
                        >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Call &amp; Update</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleViewContact(row)}
                            className="btn-sm-outline"
                        >
                            <span>View Details</span>
                        </button>
                        <button
                            type="button"
                            className="btn-icon"
                            aria-label="More actions"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (menuOpen) {
                                    setState({ openRowMenuId: null, rowMenuPos: null });
                                    return;
                                }
                                setState({
                                    openRowMenuId: rowId,
                                    rowMenuPos: getTableRowMenuPosition(
                                        e.currentTarget as HTMLElement,
                                        192,
                                        200
                                    ),
                                });
                            }}
                        >
                            <MoreHorizontal className="h-4 w-4" />
                        </button>
                    </div>
                );
            },
        },
    ];

    const menuRow = state.openRowMenuId
        ? pagedContactList.find((r: any) => String(r.id || r.enquiry_id) === state.openRowMenuId) ||
        state.contactList.find((r: any) => String(r.id || r.enquiry_id) === state.openRowMenuId) ||
        null
        : null;

    const closeRowMenu = () => setState({ openRowMenuId: null, rowMenuPos: null });

    const rowActionsMenu = (
        <TableRowActionsMenu
            open={Boolean(menuRow && state.rowMenuPos)}
            position={state.rowMenuPos}
            onClose={closeRowMenu}
            width={192}
        >
            <button
                type="button"
                className="btn-menu-item"
                onClick={() => {
                    closeRowMenu();
                    handleOpenUpdateStage(menuRow);
                }}
            >
                <ArrowRightFromLine />
                <span>Update Stage</span>
            </button>
            <button
                type="button"
                className="btn-menu-item"
                onClick={() => {
                    closeRowMenu();
                    handleWhatsAppClick(menuRow?.phone_number, menuRow);
                }}
            >
                <MessageCircle />
                <span>WhatsApp Chat</span>
            </button>
            <button
                type="button"
                className="btn-menu-item"
                onClick={() => {
                    closeRowMenu();
                    const email =
                        menuRow?.email || menuRow?.student_email || menuRow?.email_id || '';
                    router.push({
                        pathname: '/email',
                        query: { tab: 'compose', to: email },
                    });
                }}
            >
                <Mail />
                <span>Send Email</span>
            </button>
            <button
                type="button"
                className="btn-menu-item !text-red-600 hover:!bg-red-50 hover:!text-red-700 [&>svg]:!text-red-600 hover:[&>svg]:!text-red-700"
                onClick={() => {
                    closeRowMenu();
                    handleDeleteContact(menuRow);
                }}
            >
                <Trash2 />
                <span>Delete</span>
            </button>
        </TableRowActionsMenu>
    );

    // =========================================================================
    // MAIN PAGE DOM (RETURN)
    // =========================================================================
    return (
        <div className="main-page">
            <Head>
                <title>Student Contacts - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* PAGE HEADER */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between flex-wrap">
                <div>
                    <h1 className="page-title">Student Contacts</h1>
                    <p className="page-subtitle">
                        {(state.categoryCounts[state.activeCategory] ?? filteredCount)} of{' '}
                        {state.categoryCounts.all || filteredCount} contacts
                        {getActiveAcademicYearLabel()
                            ? ` · ${getActiveAcademicYearLabel()}`
                            : ''}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-view-toggle">
                        <button
                            type="button"
                            className={`contacts-view-toggle__btn ${state.viewMode === 'table' ? 'is-active' : ''}`}
                            onClick={() => setState({ viewMode: 'table' })}
                        >
                            <LayoutGrid />
                            <span>Table</span>
                        </button>
                        <button
                            type="button"
                            className={`contacts-view-toggle__btn ${state.viewMode === 'kanban' ? 'is-active' : ''}`}
                            onClick={() => setState({ viewMode: 'kanban' })}
                        >
                            <BarChart3 />
                            <span>Pipeline Kanban</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        className="btn-action-outline"
                        onClick={() => setState({ showFilters: !state.showFilters })}
                    >
                        <Filter />
                        <span>{state.showFilters ? 'Hide Filters' : 'Show Filters'}</span>
                    </button>

                    <div className="relative">
                        <button
                            type="button"
                            className="btn-action-outline"
                            onClick={() => setState({ showWhatsAppMenu: !state.showWhatsAppMenu })}
                        >
                            <MessageCircle />
                            <span>WhatsApp</span>
                        </button>

                        {state.showWhatsAppMenu && (
                            <>
                                <button
                                    type="button"
                                    className="fixed inset-0 z-30 cursor-default"
                                    aria-label="Close WhatsApp menu"
                                    onClick={() => setState({ showWhatsAppMenu: false })}
                                />
                                <div className="wa-actions-menu">
                                    <div className="wa-actions-menu__hint">
                                        Select rows with checkboxes below or choose a quick group action:
                                    </div>
                                    <button
                                        type="button"
                                        className="wa-actions-menu__item"
                                        onClick={handleBroadcastFilteredContacts}
                                    >
                                        <span>Bulk Message to Filtered Contacts</span>
                                        <span className="wa-actions-menu__count">{filteredCount || 7}</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="wa-actions-menu__item"
                                        onClick={handleBroadcastCurrentPageContacts}
                                    >
                                        <span>Select Current Page Rows</span>
                                        <span className="wa-actions-menu__count wa-actions-menu__count--muted">
                                            {pageRowCount || 7}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        className="wa-actions-menu__link"
                                        onClick={() => {
                                            setState({ showWhatsAppMenu: false });
                                            router.push('/apps/chat?view=broadcasts');
                                        }}
                                    >
                                        <span>Open WhatsApp Bulk Messages</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        className="btn-action-solid"
                        onClick={() => setState({ isOpenAddContact: true, editingContact: null })}
                    >
                        <Plus />
                        <span>Add Contact</span>
                    </button>
                </div>
            </div>

            {/* CATEGORY TABS + SORT */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="contacts-category-tabs">
                    {CONTACT_CATEGORY_TABS.map((tab) => {
                        const isActive = state.activeCategory === tab.key;
                        const tabCount = state.categoryCounts[tab.key] ?? 0;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                className={`contacts-category-tab ${isActive ? 'is-active' : ''}`}
                                onClick={() =>
                                    setState({
                                        activeCategory: tab.key,
                                        currentPage: 1,
                                    })
                                }
                            >
                                <span>{tab.label}</span>
                                <span className="contacts-category-tab__count">{tabCount}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="contacts-category-tabs">
                    {DataType.map((tab) => {
                        const isActive = state.dataScope === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                className={`contacts-category-tab ${isActive ? 'is-active' : ''}`}
                                onClick={() => {
                                    if (state.dataScope === tab.key) return;
                                    setState({
                                        dataScope: tab.key,
                                        recordType: 'All',
                                        currentPage: 1,
                                    });
                                }}
                            >
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* <div className="flex items-center gap-2 self-start lg:self-auto">
                    <span className="detail-field-label !mt-0 whitespace-nowrap">Sort by</span>
                    <div className="min-w-[180px]">
                        <CustomSelect
                            options={SORT_OPTIONS}
                            value={state.sortBy}
                            onChange={(opt) =>
                                setState({
                                    sortBy: opt || DEFAULT_CONTACT_SORT,
                                    currentPage: 1,
                                })
                            }
                            placeholder="Newest Enquiry"
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                        />
                    </div>
                </div> */}
            </div>

            {/* FILTERS PANEL */}
            {state.showFilters && (
                <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                    <div className="contacts-filters__row contacts-filters__row--4 items-center">
                        <TextInput
                            value={state.search}
                            onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                            placeholder="Name, Record No., mobile"
                            bgColor="#f7f9f7"
                            icon={<Search />}
                            className="!font-medium"
                        />
                        <CustomSelect
                            options={state.stateOptions}
                            value={
                                state.stateFilter ??
                                state.stateOptions.find((o) => o.value === 'All States') ??
                                null
                            }
                            placeholder="All States"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            loading={state.stateLoading}
                            onChange={(e) => {
                                const nextState = e?.value === 'All States' ? null : e;
                                setState({
                                    stateFilter: nextState,
                                    districtFilter: null,
                                    cityFilter: null,
                                    currentPage: 1,
                                });
                                const nextStateId = nextState?.value ?? null;
                                loadDistrictList(nextStateId);
                                loadCityList(null, nextStateId);
                            }}
                            loadMore={loadMoreStateList}
                        />
                        <CustomSelect
                            options={state.districtOptions}
                            value={
                                state.districtFilter ??
                                state.districtOptions.find((o) => o.value === 'All Districts') ??
                                null
                            }
                            placeholder="All Districts"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            loading={state.districtLoading}
                            onChange={(e) => {
                                const nextDistrict = e?.value === 'All Districts' ? null : e;
                                setState({
                                    districtFilter: nextDistrict,
                                    cityFilter: null,
                                    currentPage: 1,
                                });
                                loadCityList(
                                    nextDistrict?.value ?? null,
                                    state.stateFilter?.value ?? null
                                );
                            }}
                            loadMore={loadMoreDistrictList}
                        />
                        <CustomSelect
                            options={state.cityOptions}
                            value={
                                state.cityFilter ??
                                state.cityOptions.find((o) => o.value === 'All Cities') ??
                                null
                            }
                            placeholder="All Cities"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            loading={state.cityLoading}
                            onChange={(e) =>
                                setState({
                                    cityFilter: e?.value === 'All Cities' ? null : e,
                                    currentPage: 1,
                                })
                            }
                            loadMore={loadMoreCityList}
                        />
                    </div>

                    <div className="contacts-filters__row contacts-filters__row--4 items-center">
                        <CustomSelect
                            options={state.institutionOptions}
                            value={
                                state.institutionFilter ??
                                state.institutionOptions.find((o) => o.value === 'All Institutions') ??
                                null
                            }
                            placeholder="All Karpagam Institutions"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(e) =>
                                setState({
                                    institutionFilter: e?.value === 'All Institutions' ? null : e,
                                    currentPage: 1,
                                })
                            }
                            loadMore={loadMoreInstitutionList}
                        />
                        {/* <CustomSelect
                            options={state.qualificationOptions}
                            value={
                                state.qualificationFilter ??
                                state.qualificationOptions.find((o) => o.value === 'All Qualifications') ??
                                null
                            }
                            placeholder="All Qualifications (UG / PG / Diploma)"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(e) =>
                                setState({
                                    qualificationFilter: e?.value === 'All Qualifications' ? null : e,
                                    currentPage: 1,
                                })
                            }
                            loadMore={loadMoreQualificationList}
                        /> */}
                        <CustomSelect
                            options={state.stageOptions}
                            value={
                                state.stageFilter ??
                                state.stageOptions.find((o) => o.value === 'All Stages') ??
                                null
                            }
                            placeholder="All Admission Stages"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(e) => {
                                const nextStage = e?.value === 'All Stages' ? null : e;
                                setState({
                                    stageFilter: nextStage,
                                    outreachFilter: null,
                                    currentPage: 1,
                                });
                                loadCallOutcomeList(nextStage?.value ?? null);
                            }}
                        />
                        <CustomSelect
                            options={state.outcomeOptions}
                            value={state.outreachFilter ?? state.outcomeOptions[0]}
                            loadMore={loadMoreCallOutcomeList}
                            loading={state.outcomeLoading}
                            placeholder="All Call Status"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            disabled={!state.stageFilter?.value}
                            onChange={(e) =>
                                setState({
                                    outreachFilter: e?.value === 'All Call Status' ? null : e,
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={state.leadSourceOptions}
                            value={
                                state.leadSourceFilter ??
                                state.leadSourceOptions.find((o) => o.value === 'All Lead Sources') ??
                                null
                            }
                            placeholder="All Lead Sources"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(e) =>
                                setState({
                                    leadSourceFilter: e?.value === 'All Lead Sources' ? null : e,
                                    currentPage: 1,
                                })
                            }
                        />
                    </div>

                    {state.dataScope === 'team' && (
                        <div className="contacts-filters__row contacts-filters__row--3 items-center">
                            <CustomSelect
                                options={ROLE_OPTIONS}
                                value={state.roleFilter}
                                onChange={(e) => {
                                    const nextRole = e
                                        ? { value: String(e.value), label: String(e.label || '') }
                                        : null;
                                    setState({
                                        roleFilter: nextRole,
                                        telecallerFilter: null,
                                        currentPage: 1,
                                    });
                                    loadTelecallerList(nextRole?.value ?? null);
                                }}
                                placeholder="Choose Role"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#f7f9f7"
                            />
                            <CustomSelect
                                options={state.telecallerOptions}
                                value={
                                    state.telecallerFilter ??
                                    state.telecallerOptions.find((o) => o.value === 'All Telecallers') ??
                                    null
                                }
                                placeholder="Select user"
                                isClearable={false}
                                isSearchable
                                bgColor="#f7f9f7"
                                onChange={(e) =>
                                    setState({
                                        telecallerFilter: e?.value === 'All Telecallers' ? null : e,
                                        currentPage: 1,
                                    })
                                }
                                loadMore={loadMoreTelecallerList}
                                loading={state.telecallerLoading}
                            />
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 justify-between">
                        <div className='flex  gap-3'>
                            <div className="contacts-period" style={{ backgroundColor: '#F1F5F3' }}>
                                {PERIOD_OPTIONS.map((period) => (
                                    <button
                                        key={period}
                                        type="button"
                                        onClick={() => handlePeriodChange(period)}
                                        className={`contacts-period__btn ${state.datePeriod === period ? 'is-active' : ''}`}
                                        style={
                                            state.datePeriod === period
                                                ? { backgroundColor: '#ffffff' }
                                                : undefined
                                        }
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
                                            setState({
                                                from_date: date,
                                                to_date:
                                                    state.to_date && date && moment(state.to_date).isBefore(date)
                                                        ? date
                                                        : state.to_date,
                                                currentPage: 1,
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
                                    <span className="body-text font-inter font-medium text-muted">to</span>
                                    <DatePicker
                                        selected={state.to_date}
                                        onChange={(date: Date | null) => setState({ to_date: date, currentPage: 1 })}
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
                                        onClick={clearCustomDates}
                                        className="btn-icon-ghost"
                                        aria-label="Clear custom dates"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>


                        <div className="contacts-period" style={{ backgroundColor: '#F1F5F3' }}>
                            {RecordType.map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => setState({ recordType: type, currentPage: 1 })}
                                    className={`contacts-period__btn ${state.recordType === type ? 'is-active' : ''}`}
                                    style={
                                        state.recordType === type
                                            ? { backgroundColor: '#ffffff' }
                                            : undefined
                                    }
                                >
                                    <span>{type}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {(hasActiveFilters || state.activeCategory !== 'all') && (
                <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                    <div className="contacts-filters__active !border-t-0 !pt-0">
                        <span className="contacts-filters__active-label">Active filters:</span>
                        {state.activeCategory !== 'all' && (
                            <span className="filter-chip">
                                View: {state.activeCategory}
                                <button
                                    type="button"
                                    onClick={() => setState({ activeCategory: 'all', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.search.trim() && (
                            <span className="filter-chip">
                                Search: &ldquo;{state.search.trim()}&rdquo;
                                <button type="button" onClick={() => setState({ search: '', currentPage: 1 })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.stateFilter?.value && (
                            <span className="filter-chip">
                                State: {state.stateFilter.label}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setState({
                                            stateFilter: null,
                                            districtFilter: null,
                                            cityFilter: null,
                                            currentPage: 1,
                                        });
                                        loadDistrictList(null);
                                        loadCityList(null, null);
                                    }}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.districtFilter?.value && (
                            <span className="filter-chip">
                                District: {state.districtFilter.label}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setState({
                                            districtFilter: null,
                                            cityFilter: null,
                                            currentPage: 1,
                                        });
                                        loadCityList(null, state.stateFilter?.value ?? null);
                                    }}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.cityFilter?.value && (
                            <span className="filter-chip">
                                City: {state.cityFilter.label}
                                <button type="button" onClick={() => setState({ cityFilter: null, currentPage: 1 })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.institutionFilter?.value && (
                            <span className="filter-chip">
                                Institution: {state.institutionFilter.label}
                                <button
                                    type="button"
                                    onClick={() => setState({ institutionFilter: null, currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {/* {state.qualificationFilter?.value && (
                            <span className="filter-chip">
                                Qualification: {state.qualificationFilter.label}
                                <button
                                    type="button"
                                    onClick={() => setState({ qualificationFilter: null, currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )} */}
                        {state.dataScope === 'team' &&
                            state.roleFilter?.value &&
                            state.roleFilter.value !== ROLE_OPTIONS[0].value && (
                                <span className="filter-chip">
                                    Role: {state.roleFilter.label}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setState({
                                                roleFilter: ROLE_OPTIONS[0],
                                                telecallerFilter: null,
                                                currentPage: 1,
                                            });
                                            loadTelecallerList(ROLE_OPTIONS[0].value);
                                        }}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                        {state.dataScope === 'team' && state.telecallerFilter?.value && (
                            <span className="filter-chip">
                                Staff: {state.telecallerFilter.label}
                                <button
                                    type="button"
                                    onClick={() => setState({ telecallerFilter: null, currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.stageFilter?.value && (
                            <span className="filter-chip">
                                Stage: {state.stageFilter.label}
                                <button type="button" onClick={() => setState({ stageFilter: null, currentPage: 1 })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.leadSourceFilter?.value && (
                            <span className="filter-chip">
                                Lead Source: {state.leadSourceFilter.label}
                                <button
                                    type="button"
                                    onClick={() => setState({ leadSourceFilter: null, currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.outreachFilter?.value && (
                            <span className="filter-chip">
                                Outreach: {state.outreachFilter.label}
                                <button
                                    type="button"
                                    onClick={() => setState({ outreachFilter: null, currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.datePeriod !== 'All' && (
                            <span className="filter-chip">
                                {periodChipLabel}
                                <button type="button" onClick={clearCustomDates}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={handleResetAllFilters}
                            className="contacts-filters__clear"
                        >
                            Clear all
                        </button>
                    </div>
                </div>
            )}

            {/* TABLE / KANBAN */}
            {state.viewMode === 'kanban' ? (
                <PipelineKanbanBoard
                    stages={PIPELINE_STAGES}
                    items={kanbanItems}
                    selectedIds={state.selectedIds}
                    totalMatchingCount={filteredCount}
                    onToggleSelect={toggleRowSelection}
                    onSelectAllMatching={() =>
                        setState({ selectedIds: kanbanItems.map((i) => i.id) })
                    }
                    onClearSelection={() => setState({ selectedIds: [] })}
                    onOpenChat={() => {
                        const firstSelected = state.contactList.find((c) =>
                            state.selectedIds.includes(String(c.id || c.enquiry_id))
                        );
                        if (firstSelected?.phone_number) {
                            handleWhatsAppClick(firstSelected.phone_number, firstSelected);
                        } else {
                            router.push('/apps/chat');
                        }
                    }}
                    onWhatsAppBroadcast={handleBroadcastSelectedContacts}
                    onCall={(item) => handleOpenLogCall(item.raw)}
                    onMoveStage={(item) => handleOpenUpdateStage(item.raw)}
                    onDetails={(item) => handleViewContact(item.raw)}
                    onDropStage={(item, targetStage) => {
                        handleOpenUpdateStage(item.raw, targetStage);
                    }}
                />
            ) : (
                <>
                    {state.selectedIds.length > 0 && (
                        <div className="mt-3 mb-4">
                            <WhatsAppSelectionBar
                                selectedCount={state.selectedIds.length}
                                whatsappEligibleCount={selectedWhatsAppEligibleCount}
                                matchingCount={filteredCount}
                                onSelectAllMatching={selectAllMatchingRows}
                                onClearSelection={() => setState({ selectedIds: [] })}
                                onWhatsAppBroadcast={handleBroadcastSelectedContacts}
                            />
                        </div>
                    )}
                    <div className="overview-panel contacts-data-table-wrap">
                        <DataTable
                            className="contacts-data-table table-responsive"
                            minHeight={240}
                            records={pagedContactList}
                            columns={columns}
                            fetching={state.isLoading}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                            sortStatus={state.sortStatus}
                            onSortStatusChange={(s) => setState({ sortStatus: s })}
                        />

                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={state.totalRecords}
                                pageSize={state.recordsPerPage}
                                currentPages={state.currentPage}
                                activeNumber={getContactList}
                                infoLabel="contacts"
                                showInfo
                                leftExtra={
                                    <div className="pagination__rows">
                                        <span className="pagination__rows-label">Rows:</span>
                                        <div className="pagination__rows-select">
                                            <CustomSelect
                                                options={[10, 20, 50, 100].map((n) => ({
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
                    </div>
                </>
            )}

            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false, editingContact: null })}
                editContact={state.editingContact}
                onSave={async (payload) => {
                    if (state.editingContact?.id) {
                        await handleUpdateContact(state.editingContact.id, payload);
                    } else {
                        await handleCreateContact(payload);
                    }
                }}
                mode="admin"
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={handleCloseLogCall}
                contactId={state.actionContact?.id}
                studentName={state.actionContact?.student_name}
                recordNumber={
                    (state.actionContact as any)?.record_number || state.actionContact?.enquiry_id
                }
                mobile={state.actionContact?.phone_number}
                qualification={state.actionContact?.qualification || state.actionContact?.currentQualification}
                qualificationId={
                    state.actionContact?.currentQualificationId ??
                    state.actionContact?.qualificationId ??
                    null
                }
                statusBadge={String(state.actionContact?.status || 'New')}
                institutionShort={state.actionContact?.institution || 'KAHE'}
                course={state.actionContact?.target_course}
                city={
                    typeof state.actionContact?.city === 'object'
                        ? (state.actionContact?.city as any)?.city_name
                        : state.actionContact?.city
                }
                referredCounsellor={
                    (state.actionContact as any)?.referred_counsellor ||
                    (normalizePipelineStage(state.actionContact?.status) === 'Counselling'
                        ? 'Prof. Rajesh Kumar'
                        : undefined)
                }
                onSave={(payload) => {
                    const targetId = String(state.actionContact?.id || state.actionContact?.enquiry_id || '');
                    if (!targetId) return;
                    setState({
                        contactList: state.contactList.map((c) => {
                            if (String(c.id || c.enquiry_id) !== targetId) return c;
                            return {
                                ...c,
                                ...(payload.nextAction === 'refer'
                                    ? {
                                        status: 'Counselling',
                                        referred_counsellor: payload.referredCounsellor || 'Prof. Rajesh Kumar',
                                    }
                                    : {}),
                                ...(payload.nextAction === 'schedule' && payload.followUpDate
                                    ? { follow_up_date: moment(payload.followUpDate).format('YYYY-MM-DD') }
                                    : {}),
                            };
                        }),
                    });
                    getContactCounts();
                }}
                onContactUpdated={async () => {
                    if (state.actionContact?.id) {
                        await handleViewContact({ id: state.actionContact.id });
                    }
                    getContactList(state.currentPage || 1);
                    getContactCounts();
                }}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={handleCloseViewContact}
                contact={mapContactToSidebar(state.actionContact)}
                mode="admin"
                onEditContact={() => handleEditContact(state.actionContact)}
                onContactUpdated={async (contactId) => {
                    await handleViewContact({ id: contactId });
                    getContactList(state.currentPage || 1);
                    getContactCounts();
                }}
            />

            <UpdateAdmissionStageModal
                open={state.isOpenUpdateStage}
                onClose={() => setState({ isOpenUpdateStage: false, targetStageForModal: undefined })}
                contactId={state.actionContact?.id}
                studentName={state.actionContact?.student_name}
                recordNumber={
                    (state.actionContact as any)?.record_number || state.actionContact?.enquiry_id
                }
                institutionShort={state.actionContact?.institution || 'KAHE'}
                currentStage={String(state.actionContact?.status || 'New')}
                currentStageId={(state.actionContact as any)?.admissionStageId}
                initialTargetStage={state.targetStageForModal}
                mode="admin"
                onConfirm={({ stage }) => {
                    const nextLabel = String(stage.label || '');
                    const targetId = String(state.actionContact?.id || state.actionContact?.enquiry_id || '');
                    if (targetId && nextLabel) {
                        setState({
                            contactList: state.contactList.map((c) =>
                                String(c.id || c.enquiry_id) === targetId ? { ...c, status: nextLabel } : c
                            ),
                            targetStageForModal: undefined,
                        });
                    }
                    getContactCounts();
                }}
            />
        </div>
    );
};

export default PrivateRouter(AllContactsPage);

// =============================================================================
// SEPARATE MODAL & HELPER DOM FUNCTIONS (BELOW AFTER AllContactsPage)
// =============================================================================

// ── 1. Student Details Modal DOM Function ─────────────────────────────────────
interface StudentDetailsModalRenderProps {
    contact: any | any | null;
    loadingDetails: boolean;
    activeTab: StudentDetailsTab;
    onTabChange: (tab: StudentDetailsTab) => void;
    onClose: () => void;
    onLogCall: (contact: any) => void;
    onWhatsApp: (phone?: string) => void;
    onEditContact: (id: string) => void;
}

const renderStudentDetailsModal = ({
    contact,
    loadingDetails,
    activeTab,
    onTabChange,
    onClose,
    onLogCall,
    onWhatsApp,
    onEditContact,
}: StudentDetailsModalRenderProps) => {
    if (!contact) return null;

    const c = contact as any;
    const studentName = c.student_name || 'Student';
    const enquiryId = c.enquiry_id || c.id || '—';
    const phone = c.phone_number || '';
    const city = c.city?.city_name || c.city || '—';
    const area = c.area || c.address || '';
    const targetCourse =
        c.course_specialization?.name || c.target_course || 'Academic Course';
    const currentStage = c.status?.status || c.status || 'Contacted';
    const assignedStaff =
        typeof c.assigned_to === 'object' && c.assigned_to
            ? `${c.assigned_to.first_name || ''} ${c.assigned_to.last_name || ''}`.trim() ||
            c.assigned_to.username
            : c.assigned_to || 'Unassigned';

    const initials = studentName
        .split(' ')
        .map((w: string) => w.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const modal = (
        <div className="fixed inset-0 z-[999] flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-6">
            <div className="relative my-6 w-full max-w-4xl rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-[#0e1726]">
                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="btn-icon-round absolute right-4 top-4 z-20 sm:right-6 sm:top-6"
                >
                    <X className="h-5 w-5" />
                </button>

                {/* Modal Header */}
                <div className="flex flex-col gap-4 border-b border-gray-200 p-5 pr-14 dark:border-gray-800 sm:p-6 sm:pr-16">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f0f4f1] body-text font-bold tracking-wider text-green dark:bg-green-950/40">
                                {initials}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="truncate text-xl font-black text-primary sm:text-2xl">
                                        {studentName}
                                    </h2>
                                    <span className="body-sub-text rounded-md border border-gray-300 bg-gray-100 px-2.5 py-1 font-mono font-bold text-primary dark:border-gray-600 dark:bg-gray-800">
                                        {enquiryId}
                                    </span>
                                    {loadingDetails && (
                                        <span className="body-sub-text inline-flex items-center gap-1.5 font-medium text-muted">
                                            <Loader2 className="h-3.5 w-3.5 animate-spin text-green" /> Loading details...
                                        </span>
                                    )}
                                </div>
                                <p className="body-text mt-1 font-medium text-secondary">
                                    {city}
                                    {area ? `, ${area}` : ''} · Preferred:{' '}
                                    <span className="font-bold text-green">{targetCourse}</span>
                                    {getActiveAcademicYearLabel()
                                        ? ` · ${getActiveAcademicYearLabel()}`
                                        : ''}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 sm:self-center">
                            <button
                                type="button"
                                onClick={() => onLogCall(contact)}
                                className="btn-action-solid body-sub-text rounded-xl px-3.5 py-2"
                            >
                                <Phone className="h-3.5 w-3.5" />
                                <span>Log Call</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onWhatsApp(phone)}
                                className="btn-soft-green body-sub-text rounded-xl px-3.5 py-2"
                            >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>WhatsApp</span>
                            </button>
                        </div>
                    </div>

                    {/* Status & Staff Banner */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-3.5 dark:border-gray-800">
                        <div className="flex items-center gap-2.5">
                            <span className="body-text font-bold text-secondary">Admission Stage:</span>
                            <span className="badge-soft-green body-sub-text inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-bold">
                                <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                                {currentStage}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="body-text font-bold text-secondary">Assigned Staff:</span>
                            <span className="body-text rounded-lg border border-gray-300 bg-white px-3.5 py-1 font-bold text-primary shadow-sm dark:border-gray-600 dark:bg-gray-800">
                                {assignedStaff}
                            </span>
                        </div>
                    </div>

                    {/* Summary Strip */}
                    <div className="rounded-2xl border border-gray-200 bg-[#f3f7f4] p-4 dark:border-gray-700 dark:bg-[#132238]">
                        <div className="body-sub-text grid grid-cols-2 gap-4 sm:grid-cols-4">
                            <div>
                                <span className="body-sub-text block font-bold uppercase tracking-wider text-secondary">
                                    PHONE NUMBER
                                </span>
                                <span className="body-text mt-1 inline-block font-bold text-primary">
                                    {phone || '—'}
                                </span>
                            </div>
                            <div>
                                <span className="body-sub-text block font-bold uppercase tracking-wider text-secondary">
                                    EMAIL ID
                                </span>
                                <span className="body-text mt-1 inline-block truncate font-bold text-primary">
                                    {contact.email || '—'}
                                </span>
                            </div>
                            <div>
                                <span className="body-sub-text block font-bold uppercase tracking-wider text-secondary">
                                    QUALIFICATION
                                </span>
                                <span className="body-text mt-1 inline-block font-bold text-primary">
                                    {contact.qualification || '12th Standard'}
                                </span>
                            </div>
                            <div>
                                <span className="body-sub-text block font-bold uppercase tracking-wider text-secondary">
                                    INTEREST LEVEL
                                </span>
                                <span className="body-text mt-1 inline-block font-bold text-green">
                                    {contact.student_interest_level || 'High'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Tab Navigation */}
                    <div className="flex gap-2 border-b border-gray-200 dark:border-gray-800">
                        {(
                            [
                                { key: 'personal', label: 'Personal Information', icon: Users },
                                { key: 'academic', label: 'Academic Background', icon: BookOpen },
                                { key: 'preferences', label: 'Admission Preferences', icon: GraduationCap },
                                { key: 'assessment', label: 'Internal Assessment', icon: Award },
                            ] as const
                        ).map(({ key, label, icon: Icon }) => {
                            const isSelected = activeTab === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => onTabChange(key)}
                                    className={`btn-tab ${isSelected ? 'is-active' : ''}`}
                                >
                                    <Icon className="h-4 w-4" />
                                    <span>{label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Tab Body */}
                <div className="custom-scroll max-h-[55vh] overflow-y-auto p-5 sm:p-6">
                    {activeTab === 'personal' && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <InfoItem label="Enquiry ID" value={enquiryId} icon={Award} />
                            <InfoItem label="Full Name" value={studentName} icon={Users} />
                            <InfoItem label="Mobile Number" value={phone} icon={Phone} />
                            <InfoItem label="Parent Mobile" value={c.parent_mobile || c.parent_phone} icon={Phone} />
                            <InfoItem label="Email" value={c.email} icon={Mail} />
                            <InfoItem label="Alternate Email" value={c.alternate_email} icon={Mail} />
                            <InfoItem label="Date of Birth" value={c.dob} icon={Calendar} />
                            <InfoItem label="Gender" value={c.gender || '—'} icon={Users} />
                            <InfoItem label="City / District" value={city} icon={MapPin} />
                            <InfoItem label="Area / Locality" value={area} icon={MapPin} />
                            <InfoItem label="Address" value={c.address} icon={MapPin} />
                            <InfoItem label="Pincode" value={c.pincode} icon={MapPin} />
                        </div>
                    )}

                    {activeTab === 'academic' && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <InfoItem label="Current Qualification" value={c.qualification} icon={GraduationCap} />
                            <InfoItem label="12th School Name" value={c.twelfth_school_name} icon={Building} />
                            <InfoItem label="12th Group" value={c.twelfth_group} icon={BookOpen} />
                            <InfoItem label="12th Board Result" value={c.twelfth_board_result} icon={Award} />
                            <InfoItem label="12th Percentage / Marks" value={c.twelfth_marks ? `${c.twelfth_marks}%` : ''} icon={Star} />
                            <InfoItem label="10th School Name" value={c.tenth_school_name} icon={Building} />
                            <InfoItem label="10th Board Result" value={c.tenth_board_result} icon={Award} />
                            <InfoItem label="10th Percentage / Marks" value={c.tenth_marks ? `${c.tenth_marks}%` : ''} icon={Star} />
                            <InfoItem label="UG College Name" value={c.school_name} icon={Building} />
                            <InfoItem label="UG Marks / CGPA" value={c.ug_marks} icon={Star} />
                            <InfoItem label="Entrance Exam Score" value={c.entrance_exam_score} icon={Award} />
                        </div>
                    )}

                    {activeTab === 'preferences' && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <InfoItem label="Preferred Institution" value={c.preferred_institution?.name || c.institution} icon={Building} />
                            <InfoItem label="Target Course" value={targetCourse} icon={GraduationCap} />
                            <InfoItem label="Degree Type" value={c.degree_type || 'B.Tech'} icon={Award} />
                            <InfoItem label="Student Interest Level" value={c.student_interest_level || 'High'} icon={Star} />
                            <InfoItem label="Preferred Location" value={c.preferred_location} icon={MapPin} />
                            <InfoItem label="Best Time to Contact" value={c.best_time_to_contact} icon={Clock} />
                            <InfoItem label="Lead Source Category" value={c.lead_source_category?.name || c.lead_source_category} icon={Building} />
                        </div>
                    )}

                    {activeTab === 'assessment' && (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <InfoItem label="Assigned Staff" value={assignedStaff} icon={Users} />
                            <InfoItem label="Interview Rating" value={c.interview_rating ? `${c.interview_rating} / 5` : ''} icon={Star} />
                            <InfoItem label="Internal Rating" value={c.internal_rating ? `${c.internal_rating} / 5` : ''} icon={Star} />
                            <InfoItem label="Reference Type" value={c.reference_type?.name || c.reference_type} icon={Building} />
                            <InfoItem label="Internal Remark" value={c.remark} icon={Award} />
                            <InfoItem label="Personal Remarks" value={c.personal_remarks} icon={Award} />
                        </div>
                    )}
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-between rounded-b-3xl border-t border-gray-200 bg-gray-50/80 p-4 px-6 dark:border-gray-800 dark:bg-[#121e32]">
                    <span className="body-text font-semibold text-secondary">
                        Contact Record
                        {getActiveAcademicYearLabel()
                            ? ` · ${getActiveAcademicYearLabel()}`
                            : ''}
                    </span>
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => onEditContact(contact.id || contact.enquiry_id)}
                            className="btn-soft-green body-text rounded-xl px-4 py-2 font-bold"
                        >
                            <Pencil className="h-4 w-4" />
                            <span>Edit Contact</span>
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-modal-outline"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );

    return typeof window !== 'undefined'
        ? ReactDOM.createPortal(modal, document.getElementById('modal-portal') || document.body)
        : null;
};

// ── 2. Log Call Modal DOM Function ────────────────────────────────────────────
interface LogCallModalRenderProps {
    contact: any | null;
    outcome: string;
    notes: string;
    scheduleFollowUp: boolean;
    callbackDate: string;
    callbackTime: string;
    referCounsellor: boolean;
    priority: 'Medium' | 'High' | 'Urgent';
    referralReason: string;
    onOutcomeChange: (val: string) => void;
    onNotesChange: (val: string) => void;
    onScheduleFollowUpChange: (val: boolean) => void;
    onCallbackDateChange: (val: string) => void;
    onCallbackTimeChange: (val: string) => void;
    onReferCounsellorChange: (val: boolean) => void;
    onPriorityChange: (val: 'Medium' | 'High' | 'Urgent') => void;
    onReferralReasonChange: (val: string) => void;
    onClose: () => void;
    onSave: () => void;
}

const renderLogCallModal = ({
    contact,
    outcome,
    notes,
    scheduleFollowUp,
    callbackDate,
    callbackTime,
    referCounsellor,
    priority,
    referralReason,
    onOutcomeChange,
    onNotesChange,
    onScheduleFollowUpChange,
    onCallbackDateChange,
    onCallbackTimeChange,
    onReferCounsellorChange,
    onPriorityChange,
    onReferralReasonChange,
    onClose,
    onSave,
}: LogCallModalRenderProps) => {
    if (!contact) return null;

    const modal = (
        <div className="fixed inset-0 z-[999] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
            <div className="relative my-8 w-full max-w-lg rounded-2xl border border-gray-100 bg-white shadow-2xl dark:border-gray-800 dark:bg-[#0e1726]">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-gray-100 p-5 dark:border-gray-800">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green dark:bg-green-950/40">
                            <Phone className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-primary">
                                Call Update: {contact.student_name}
                            </h3>
                            <p className="body-sub-text mt-0.5 text-muted">
                                {contact.phone_number} · {contact.city} · {contact.target_course}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-icon-ghost"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Body */}
                <div className="custom-scroll max-h-[75vh] space-y-4 overflow-y-auto p-5">
                    {/* Call Status */}
                    <div>
                        <label className="body-sub-text mb-2 block font-bold text-primary">
                            Call Status <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {CALL_OUTCOMES.map((item) => {
                                const isSelected = outcome === item;
                                return (
                                    <button
                                        key={item}
                                        type="button"
                                        onClick={() => onOutcomeChange(item)}
                                        className={`btn-choice ${isSelected ? 'is-selected' : ''}`}
                                    >
                                        {item}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Next Action Banner */}
                    <div className="body-sub-text flex items-center justify-between rounded-xl bg-gray-50 px-3.5 py-2.5 dark:bg-gray-800/50">
                        <span className="font-semibold text-secondary">Next Action:</span>
                        <span className="font-bold text-green">
                            {outcomeActions[outcome] || 'Follow-up as required'}
                        </span>
                    </div>

                    {/* Call Notes */}
                    <div>
                        <label className="body-sub-text mb-1.5 block font-bold text-primary">
                            Call Notes / Student Feedback <span className="text-red-500">*</span>
                        </label>
                        <textarea
                            rows={3}
                            value={notes}
                            onChange={(e) => onNotesChange(e.target.value)}
                            placeholder="e.g. Student enquired about B.Tech CSE fee concessions and hostel facilities."
                            className="body-text w-full rounded-xl border border-gray-200 p-3 text-primary placeholder:text-muted focus:border-[#39854a] focus:outline-none focus:ring-1 focus:ring-[#39854a] dark:border-gray-700 dark:bg-gray-800"
                        />
                    </div>

                    {/* Follow-up Section */}
                    <div className="space-y-3 rounded-xl border border-gray-200 p-3.5 dark:border-gray-800">
                        <div className="flex items-center justify-between">
                            <label className="body-sub-text flex cursor-pointer items-center gap-2 font-bold text-primary">
                                <input
                                    type="checkbox"
                                    checked={scheduleFollowUp}
                                    onChange={(e) => onScheduleFollowUpChange(e.target.checked)}
                                    className="h-4 w-4 cursor-pointer rounded border-gray-300"
                                />
                                <span>Schedule Next Follow-up Callback</span>
                            </label>
                            {scheduleFollowUp && (
                                <span className="badge-soft-green body-sub-text font-bold">
                                    Callback Required
                                </span>
                            )}
                        </div>
                        {scheduleFollowUp && (
                            <div className="grid grid-cols-2 gap-3 pt-1">
                                <div>
                                    <label className="body-sub-text mb-1 block font-medium text-muted">
                                        Callback Date
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={callbackDate}
                                            onChange={(e) => onCallbackDateChange(e.target.value)}
                                            placeholder="DD/MM/YYYY"
                                            className="body-sub-text w-full rounded-xl border border-gray-200 py-1.5 pl-3 pr-8 font-semibold text-primary focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800"
                                        />
                                        <Calendar className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
                                    </div>
                                </div>
                                <div>
                                    <label className="body-sub-text mb-1 block font-medium text-muted">
                                        Callback Time
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={callbackTime}
                                            onChange={(e) => onCallbackTimeChange(e.target.value)}
                                            placeholder="HH:MM AM/PM"
                                            className="body-sub-text w-full rounded-xl border border-gray-200 py-1.5 pl-3 pr-8 font-semibold text-primary focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800"
                                        />
                                        <Clock className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Refer to Senior Counsellor Section */}
                    <div className="space-y-3 rounded-xl border border-gray-200 p-3.5 dark:border-gray-800">
                        <div className="flex items-center justify-between">
                            <label className="body-sub-text flex cursor-pointer items-center gap-2 font-bold text-primary">
                                <input
                                    type="checkbox"
                                    checked={referCounsellor}
                                    onChange={(e) => onReferCounsellorChange(e.target.checked)}
                                    className="h-4 w-4 cursor-pointer rounded border-gray-300"
                                />
                                <span className="flex items-center gap-1.5">
                                    <GraduationCap className="h-4 w-4 text-green" />
                                    Refer to Senior Academic Counsellor
                                </span>
                            </label>
                            {referCounsellor && (
                                <span className="badge-soft-warning body-sub-text font-bold">
                                    Escalation
                                </span>
                            )}
                        </div>
                        {referCounsellor && (
                            <div className="space-y-3 pt-1">
                                <div>
                                    <label className="body-sub-text mb-1.5 block font-medium text-muted">
                                        Referral Priority
                                    </label>
                                    <div className="flex items-center gap-2">
                                        {(['Medium', 'High', 'Urgent'] as const).map((p) => {
                                            const isSelected = priority === p;
                                            return (
                                                <button
                                                    key={p}
                                                    type="button"
                                                    onClick={() => onPriorityChange(p)}
                                                    className={`btn-choice ${isSelected ? 'is-selected-dark' : ''}`}
                                                >
                                                    {p}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                <div>
                                    <label className="body-sub-text mb-1 block font-medium text-muted">
                                        Specific Reason for Referral
                                    </label>
                                    <input
                                        type="text"
                                        value={referralReason}
                                        onChange={(e) => onReferralReasonChange(e.target.value)}
                                        placeholder="e.g. Student enquired about merit scholarship cutoff..."
                                        className="body-sub-text w-full rounded-xl border border-gray-200 px-3 py-1.5 font-semibold text-primary focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800"
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 rounded-b-2xl border-t border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-[#121e32]/50">
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-modal-outline"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onSave}
                        className="btn-action-solid body-sub-text flex items-center gap-1.5 px-4 py-2 font-bold"
                    >
                        <Send className="h-3.5 w-3.5" />
                        <span>Save Call & Update CRM</span>
                    </button>
                </div>
            </div>
        </div>
    );

    return typeof window !== 'undefined'
        ? ReactDOM.createPortal(modal, document.getElementById('modal-portal') || document.body)
        : null;
};

// ── 3. Add Contact Modal DOM Function ─────────────────────────────────────────
interface AddContactModalRenderProps {
    isOpen: boolean;
    formData: typeof DEFAULT_ADD_FORM;
    formErrors: Record<string, any>;
    submitLoading: boolean;
    onFieldChange: (key: keyof typeof DEFAULT_ADD_FORM) => (val: any) => void;
    onSubmit: (e: React.FormEvent) => void;
    onClose: () => void;
    institutionOptions: { value: string; label: string }[];
    telecallerOptions: { value: string; label: string }[];
    qualificationOptions: { value: string; label: string }[];
}



// ── 4. InfoItem Helper Component ──────────────────────────────────────────────
interface InfoItemProps {
    label: string;
    value?: React.ReactNode;
    icon?: any;
    badge?: React.ReactNode;
}

const InfoItem: React.FC<InfoItemProps> = ({ label, value, icon: Icon, badge }) => (
    <div className="rounded-xl border border-gray-200/90 bg-[#f8faf9] p-3.5 transition dark:border-gray-700/80 dark:bg-[#152033]">
        <div className="mb-1.5 flex items-center justify-between">
            <span className="body-sub-text flex items-center gap-1.5 font-bold uppercase tracking-wide text-secondary">
                {Icon && <Icon className="h-3.5 w-3.5 text-green" />}
                {label}
            </span>
            {badge}
        </div>
        <div className="body-text break-words font-bold text-primary">
            {value != null && value !== '' ? (
                value
            ) : (
                <span className="font-medium text-muted">Not specified</span>
            )}
        </div>
    </div>
);
