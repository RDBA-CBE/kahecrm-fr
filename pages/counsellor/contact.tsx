import React, { useEffect, useMemo, useRef } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import * as Yup from 'yup';
import { PrivateRouter, Validation } from '@/utils/imports.utils';
import {
    Search,
    Phone,
    X,
    MessageCircle,
    Calendar,
    Mail,
    Plus,
    LayoutGrid,
    BarChart3,
    Filter,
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
import { PipelineKanbanCardItem } from '@/components/KAHE/PipelineKanbanCard';
import {
    CONTACT_SORT_OPTIONS,
    DEFAULT_CONTACT_SORT,
} from '@/components/KAHE/ContactsFilterData';
import DatePicker from 'react-datepicker';

// =============================================================================
// CONSTANTS, BADGE MAPS & OPTION HELPERS
// =============================================================================
const toOpt = (v: string) => ({ value: v, label: v });

const PERIOD_OPTIONS = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'] as const;
type PeriodOption = (typeof PERIOD_OPTIONS)[number];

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
    { key: 'assigned', label: 'Assigned' },
    // { key: 'unassigned', label: 'Unassigned' },
    { key: 'overdue', label: 'Overdue Follow-ups' },
    { key: 'counselling', label: 'Counselling' },
] as const;

type ContactCategoryKey = (typeof CONTACT_CATEGORY_TABS)[number]['key'];

const normalizeOutcomeRows = (list: any[]) =>
    (list || []).map((item) => ({
        ...item,
        name: item?.name || item?.statusName || item?.status_name || item?.outcome_name || '',
    }));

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
// MAIN COMPONENT: CounsellorContactsPage
// =============================================================================
const CounsellorContactsPage = () => {
    const router = useRouter();

    // ── Unified State ────────────────────────────────────────────────────────
    const [state, setState] = useSetState({
        // UI: Table / Kanban, filters visibility, category tab
        viewMode: 'table' as 'table' | 'kanban',
        showFilters: true,
        activeCategory: 'all' as ContactCategoryKey,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        sortBy: DEFAULT_CONTACT_SORT,
        leadSourceFilter: null as any,
        outreachFilter: null as any,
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

        // Created vs assigned record type (scoped to telecaller's own contacts)
        recordType: 'All' as (typeof RecordType)[number],

        // Filters & Search
        search: '',
        cityFilter: null as any,
        institutionFilter: null as any,
        qualificationFilter: null as any,
        stageFilter: null as any,

        // Dropdown Lists & Pagination
        cityOptions: [{ value: 'All Cities', label: 'All Cities / Districts' }],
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

        stageOptions: [{ value: 'All Stages', label: 'All Admission Stages' }],
        stageHasNext: false,

        outcomeOptions: [{ value: 'All Call Status', label: 'All Call Status' }] as {
            value: string | number;
            label: string;
        }[],
        outcomePage: 1,
        outcomeHasNext: null as any,
        outcomeLoading: false,

        leadSourceOptions: [{ value: 'All Lead Sources', label: 'All Lead Sources' }],
        leadSourcePage: 1,
        leadSourceHasNext: false,
        leadSourceLoading: false,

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
        viewingContact: null as any | null,
        callingContact: null as any | null,
    });

    const debouncedSearch = useDebounce(state.search, 500);
    const prevDeps = useRef<string | null>(null);
    const isInitialLoad = useRef<boolean>(true);

    useEffect(() => {
        if (!router.isReady) return;
        const { outreach, stage, category, city, institution } = router.query;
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
            cityFilter: state.cityFilter,
            institutionFilter: state.institutionFilter,
            qualificationFilter: state.qualificationFilter,
            stageFilter: state.stageFilter,
            leadSourceFilter: state.leadSourceFilter,
            outreachFilter: state.outreachFilter,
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
            state.cityFilter,
            state.institutionFilter,
            state.qualificationFilter,
            state.stageFilter,
            state.leadSourceFilter,
            state.outreachFilter,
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
        loadCityList();
        loadInstitutionList();
        loadQualificationList();
        loadStageList();
        loadLeadSourceList();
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
    // ALL API FUNCTIONS & FUNCTIONALITY FUNCTIONS
    // =========================================================================

    // ── 1. City Dropdown API Functions ───────────────────────────────────────
    const loadCityList = async () => {
        try {
            setState({ cityLoading: true });
            const res: any = await Models.masters.city_list(1);
            const list = res?.data ?? [];
            const opts = [
                { value: 'All Cities', label: 'All Cities / Districts' },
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
            const res: any = await Models.masters.city_list(nextPage);
            const list = res?.data ?? [];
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

    // ── 4. Admission Stage Dropdown API Function ─────────────────────────────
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

    // ── 4b. Call Status (stage status) Dropdown ──────────────────────────────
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
            console.error('loadCallOutcomeList error:', error);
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
            console.error('loadMoreCallOutcomeList error:', error);
        }
    };

    // ── 5. Lead Source Dropdown API Functions ────────────────────────────────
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

    // ── 6. Filter Body Builder ───────────────────────────────────────────────
    const bodyData = () => {
        const body: any = {
            page_size: state.recordsPerPage || 10,
            pagination: state.viewMode !== 'kanban',
            own: true,
            team_filter_mode: state.recordType.toLowerCase(),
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

        if (state.cityFilter?.value && state.cityFilter.value !== 'All Cities') {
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

        if (state.sortStatus?.columnAccessor && state.sortStatus?.direction) {
            body.sort_field = state.sortStatus.columnAccessor;
            body.sort_dir = state.sortStatus.direction;
        }

        return body;
    };

    const extractContactRows = (res: any): any[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.data)) return res.data;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.items)) return res.items;
        if (Array.isArray(res?.contacts)) return res.contacts;
        if (Array.isArray(res?.data?.items)) return res.data.items;
        if (Array.isArray(res?.data?.results)) return res.data.results;
        if (Array.isArray(res?.data?.contacts)) return res.data.contacts;
        if (Array.isArray(res?.data?.rows)) return res.data.rows;
        return [];
    };

    // ── 7. Table Data Mapper ─────────────────────────────────────────────────
    const tableData = (res: any) => {
        const rawList = extractContactRows(res);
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
        const resolvedTotal = Number(meta.total ?? res?.count ?? data.length) || 0;
        setState({
            contactList: data,
            allData: res,
            totalRecords: resolvedTotal,
            count: resolvedTotal,
            next: meta.next || null,
            previous: meta.previous || null,
            currentPage: meta.page || 1,
        });
    };

    // ── 8. Get Contact List & Counts ─────────────────────────────────────────
    const getContactList = async (page = 1) => {
        try {
            setState({ isLoading: true });
            const body = bodyData();
            const fetchKanbanFallback = () => {
                const expectedCount = Number(
                    state.totalRecords || state.categoryCounts?.[state.activeCategory] || 0
                );
                const fallbackPageSize = Math.max(expectedCount, state.recordsPerPage || 10, 100);
                return Models.contacts.list(1, {
                    ...body,
                    pagination: true,
                    page_size: fallbackPageSize,
                });
            };

            let res: any;
            try {
                res = await Models.contacts.list(page, body);
            } catch (primaryError) {
                if (state.viewMode === 'kanban') {
                    res = await fetchKanbanFallback();
                } else {
                    throw primaryError;
                }
            }

            if (state.viewMode === 'kanban' && extractContactRows(res).length === 0) {
                const fallbackRes = await fetchKanbanFallback();
                if (extractContactRows(fallbackRes).length > 0) {
                    res = fallbackRes;
                }
            }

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
        const cityStr =
            typeof contact.city === 'object' && contact.city
                ? contact.city?.city_name || contact.city?.name
                : contact.city;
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
            // specializationId: contact.interestedSpecializationId ?? null,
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

    // ── 9. View Contact Details → ContactDetailSidebar ───────────────────────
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

    // ── 10. Open an in-app WhatsApp conversation ─────────────────────────────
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
            pathname: '/counsellor/chat',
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

    // ── 11. Call & Update / Stage Handlers ───────────────────────────────────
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

    // ── 12. Filter Reset Function ────────────────────────────────────────────
    const handleResetAllFilters = () => {
        setState({
            search: '',
            cityFilter: null,
            institutionFilter: null,
            qualificationFilter: null,
            stageFilter: null,
            leadSourceFilter: null,
            outreachFilter: null,
            outcomeOptions: [{ value: 'All Call Status', label: 'All Call Status' }],
            outcomePage: 1,
            outcomeHasNext: null,
            datePeriod: 'All',
            from_date: null,
            to_date: null,
            recordType: 'All',
            activeCategory: 'all',
            currentPage: 1,
        });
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

    // =========================================================================
    // DATA PROCESSING: FILTERING, SORTING & PAGINATION
    // =========================================================================
    const totalRecords = state.totalRecords ?? state.contactList?.length ?? 0;

    const hasActiveFilters =
        state.search.trim() !== '' ||
        !!state.cityFilter?.value ||
        !!state.institutionFilter?.value ||
        !!state.qualificationFilter?.value ||
        !!state.stageFilter?.value ||
        !!state.leadSourceFilter?.value ||
        !!state.outreachFilter?.value ||
        state.datePeriod !== 'All';

    const filteredCount = totalRecords || state.contactList?.length || 0;
    const pagedContactList = state.contactList || [];

    const kanbanItems = useMemo<PipelineKanbanCardItem[]>(() => {
        return (state.contactList || []).map((row, index) => {
            const id = String(row.id ?? row.enquiry_id ?? `row-${index}`);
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

    // ── DataTable Columns ────────────────────────────────────────────────────
    const columns: DataTableColumn<any>[] = [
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
                        {/* <button
                            type="button"
                            onClick={() => handleOpenLogCall(row)}
                            className="btn-sm-green"
                        >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Call &amp; Update</span>
                        </button> */}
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
                        pathname: '/counsellor/email',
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
                <title>Contacts - Counsellor CRM</title>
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

            {/* CATEGORY TABS */}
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
            </div>

            {/* FILTERS PANEL */}
            {state.showFilters && (
                <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                    <div className="contacts-filters__row contacts-filters__row--3 items-center">
                        <TextInput
                            value={state.search}
                            onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                            placeholder="Name, Record No., mobile"
                            bgColor="#f7f9f7"
                            icon={<Search />}
                            className="!font-medium"
                        />
                        <CustomSelect
                            options={state.cityOptions}
                            value={
                                state.cityFilter ??
                                state.cityOptions.find((o) => o.value === 'All Cities') ??
                                null
                            }
                            placeholder="All Cities / Districts"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(e) =>
                                setState({
                                    cityFilter: e?.value === 'All Cities' ? null : e,
                                    currentPage: 1,
                                })
                            }
                            loadMore={loadMoreCityList}
                        />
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
                    </div>

                    <div className="contacts-filters__row contacts-filters__row--3 items-center">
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

                    <div className="flex flex-wrap items-center gap-3 justify-between">
                        <div className="flex gap-3">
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
                    selectionEnabled={false}
                    onCall={(item) => handleOpenLogCall(item.raw)}
                    onMoveStage={(item) => handleOpenUpdateStage(item.raw)}
                    onDetails={(item) => handleViewContact(item.raw)}
                    onDropStage={(item, targetStage) => {
                        handleOpenUpdateStage(item.raw, targetStage);
                    }}
                />
            ) : (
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
                mode="counsellor"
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
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={handleCloseViewContact}
                contact={mapContactToSidebar(state.actionContact)}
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

export default PrivateRouter(CounsellorContactsPage);
