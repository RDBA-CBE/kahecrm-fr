import React, { useEffect, useMemo, useRef } from 'react';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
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
} from 'lucide-react';
import { DataTable, type DataTableColumn, type DataTableSortStatus } from 'mantine-datatable';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import Models from '@/imports/models.import';
import { capitalizeFLetter, Dropdown, Failure, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import PipelineKanbanBoard, { PipelineStageConfig } from '@/components/KAHE/PipelineKanbanBoard';
import WhatsAppSelectionBar from '@/components/KAHE/WhatsAppSelectionBar';
import type { AudienceStudentOption } from '@/components/KAHE/WhatsAppBroadcastPanel';
import { storeFilteredWhatsAppAudience } from '@/components/KAHE/WhatsAppBroadcastAudience';
import { PipelineKanbanCardItem } from '@/components/KAHE/PipelineKanbanCard';
import {
    CONTACT_CITY_OPTIONS,
    CONTACT_LEAD_SOURCE_OPTIONS,
    CONTACT_OUTREACH_OPTIONS,
    CONTACT_QUALIFICATION_OPTIONS,
    CONTACT_SORT_OPTIONS,
    sortContactsList,
    CONTACT_STAGE_OPTIONS,
    CONTACT_INSTITUTION_OPTIONS,
    CONTACT_STAFF_OPTIONS,
    CONTACTS_SAMPLE_LIST,
} from '@/components/KAHE/ContactsFilterData';
import DatePicker from 'react-datepicker';

// =============================================================================
// TYPES & DATA INTERFACES
// =============================================================================
export interface AdmissionContact {
    id: string;
    student_name: string;
    badge?: string;
    enquiry_id: string;
    qualification: string;
    phone_number: string;
    parent_phone: string;
    city: string;
    area: string;
    target_course: string;
    institution: string;
    assigned_to: string;
    assigned_role?: string;
    status: string;
    categories?: string[];
    [key: string]: any;
}

type StudentDetailsTab = 'personal' | 'academic' | 'preferences' | 'assessment';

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

const formatRangeDate = (date: Date | null) => (date ? moment(date).format('DD / MM / YYYY') : 'DD / MM / YYYY');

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
    { key: 'all', label: 'All Contacts', count: 32 },
    { key: 'new', label: 'New', count: 7 },
    { key: 'unassigned', label: 'Unassigned', count: 5 },
    { key: 'overdue', label: 'Overdue Follow-ups', count: 3 },
    { key: 'counselling', label: 'Counselling', count: 13 },
] as const;

const SORT_OPTIONS = CONTACT_SORT_OPTIONS;
const LEAD_SOURCE_OPTIONS = CONTACT_LEAD_SOURCE_OPTIONS;
const OUTREACH_OPTIONS = CONTACT_OUTREACH_OPTIONS;

const statusBadgeClasses: Record<string, string> = {
    contacted: 'bg-gray-100 text-secondary dark:bg-gray-800',
    interested: 'bg-[#dcfce7] text-green dark:bg-green-950/40 dark:text-green-400',
    applied: 'bg-[#dbeafe] text-blue-600 dark:bg-blue-950/40 dark:text-blue-400',
    admitted: 'bg-[#d1fae5] text-green dark:bg-emerald-950/40 dark:text-emerald-400',
    new: 'bg-[#fef3c7] text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
    'not interested': 'bg-[#fee2e2] text-red-600 dark:bg-red-950/40 dark:text-red-400',
    'no response': 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
    'no answer': 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
    busy: 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400',
    'call later': 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400',
};

const outcomeActions: Record<string, string> = {
    Interested: 'Save admission interest & follow-up',
    'Call Later': 'Schedule callback at student requested time',
    'No Answer': 'Retry call in afternoon slot',
    Busy: 'Schedule callback in evening slot',
    'Not Interested': 'Archive enquiry & update pipeline',
    'Wrong Number': 'Flag number for verification with master lead list',
    'Counselling Needed': 'Escalate to Senior Academic Counsellor',
};

const CALL_OUTCOMES = [
    'Interested',
    'Call Later',
    'No Answer',
    'Busy',
    'Not Interested',
    'Wrong Number',
    'Counselling Needed',
];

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
        // Contact View Toggle: 'created' vs 'assigned' (kept for API body)
        contactType: 'assigned' as 'created' | 'assigned',

        // UI: Table / Kanban, filters visibility, WhatsApp menu, category tab
        viewMode: 'table' as 'table' | 'kanban',
        showFilters: true,
        showWhatsAppMenu: false,
        activeCategory: 'all' as 'all' | 'new' | 'unassigned' | 'overdue' | 'counselling',
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        sortBy: toOpt('Newest Enquiry'),
        leadSourceFilter: 'All Lead Sources',
        outreachFilter: 'All Outreach Statuses',
        selectedIds: [] as string[],
        targetStageForModal: undefined as string | undefined,

        // Contacts Table Data & API Loading
        contactList: [] as AdmissionContact[],
        allData: null as any,
        isLoading: false,
        totalRecords: 0,
        count: 0,
        next: null as string | null,
        previous: null as string | null,

        // Filters & Search
        search: '',
        cityFilter: 'All Cities',
        institutionFilter: 'All Institutions',
        qualificationFilter: 'All Qualifications',
        telecallerFilter: 'All Telecallers',
        stageFilter: 'All Stages',

        // Dropdown Lists & Pagination
        cityOptions: [toOpt('All Cities')],
        cityPage: 1,
        cityHasNext: false,
        cityLoading: false,

        institutionOptions: [toOpt('All Institutions')],
        institutionPage: 1,
        institutionHasNext: false,
        institutionLoading: false,

        qualificationOptions: [toOpt('All Qualifications')],
        qualificationPage: 1,
        qualificationHasNext: false,
        qualificationLoading: false,

        telecallerOptions: [toOpt('All Telecallers')],
        telecallerPage: 1,
        telecallerHasNext: false,
        telecallerLoading: false,

        stageOptions: [toOpt('All Stages')],
        stageHasNext: false,

        // Table Pagination & Sorting
        currentPage: 1,
        recordsPerPage: 10,
        sortStatus: { columnAccessor: 'student_name', direction: 'asc' } as DataTableSortStatus,

        // Add Contact Modal State
        isOpenAddContact: false,
        formData: DEFAULT_ADD_FORM,
        formErrors: {} as Record<string, any>,
        submitLoading: false,
        importLoading: false,

        // Row action modals / menu
        actionContact: null as AdmissionContact | null,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        isOpenUpdateStage: false,
        openRowMenuId: null as string | null,

        // Student Details Modal State (legacy keep for now)
        viewingContact: null as AdmissionContact | null,
        loadingDetails: false,
        detailsActiveTab: 'personal' as StudentDetailsTab,

        // Log Call Modal State
        callingContact: null as AdmissionContact | null,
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
        if (typeof outreach === 'string' && outreach) updates.outreachFilter = outreach;
        if (typeof stage === 'string' && stage) updates.stageFilter = stage;
        if (
            typeof category === 'string' &&
            ['all', 'new', 'unassigned', 'overdue', 'counselling'].includes(category)
        ) {
            updates.activeCategory = category;
        }
        if (typeof city === 'string' && city) updates.cityFilter = city;
        if (typeof institution === 'string' && institution) updates.institutionFilter = institution;
        if (typeof staff === 'string' && staff) updates.telecallerFilter = staff;
        if (Object.keys(updates).length > 0) {
            setState({ ...updates, currentPage: 1 });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query]);

    const deps = useMemo(
        () => ({
            search: debouncedSearch,
            contactType: state.contactType,
            activeCategory: state.activeCategory,
            cityFilter: state.cityFilter,
            institutionFilter: state.institutionFilter,
            qualificationFilter: state.qualificationFilter,
            telecallerFilter: state.telecallerFilter,
            stageFilter: state.stageFilter,
            leadSourceFilter: state.leadSourceFilter,
            outreachFilter: state.outreachFilter,
            datePeriod: state.datePeriod,
            from_date: state.from_date ? moment(state.from_date).format('YYYY-MM-DD') : null,
            to_date: state.to_date ? moment(state.to_date).format('YYYY-MM-DD') : null,
            sortStatus: state.sortStatus,
            recordsPerPage: state.recordsPerPage,
        }),
        [
            debouncedSearch,
            state.contactType,
            state.activeCategory,
            state.cityFilter,
            state.institutionFilter,
            state.qualificationFilter,
            state.telecallerFilter,
            state.stageFilter,
            state.leadSourceFilter,
            state.outreachFilter,
            state.datePeriod,
            state.from_date,
            state.to_date,
            state.sortStatus,
            state.recordsPerPage,
        ]
    );

    useEffect(() => {
        const currentDeps = JSON.stringify(deps);

        if (isInitialLoad.current) {
            getContactList(1);
            isInitialLoad.current = false;
        } else if (prevDeps.current !== currentDeps) {
            getContactList(1);
        }

        prevDeps.current = currentDeps;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deps]);

    // ── Mount: Load Master Dropdowns ─────────────────────────────────────────
    useEffect(() => {
        loadCityList();
        loadInstitutionList();
        loadQualificationList();
        loadTelecallerList();
        loadStageList();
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

    // ── 1. City Dropdown API Functions ───────────────────────────────────────
    const loadCityList = async () => {
        try {
            setState({ cityLoading: true });
            const res: any = await Models.contact.dropdowns('city');
            const opts = [toOpt('All Cities'), ...Dropdown(res?.results ?? res, 'name')];
            setState({ cityOptions: opts, cityPage: 1, cityHasNext: !!res?.next, cityLoading: false });
        } catch (error) {
            setState({ cityLoading: false });
            console.error('loadCityList error:', error);
        }
    };

    const loadMoreCityList = async () => {
        try {
            setState({ cityLoading: true });
            const res: any = await Models.contact.dropdowns('city');
            const opts = Dropdown(res?.results ?? res, 'name');
            setState({
                cityOptions: [...state.cityOptions, ...opts],
                cityPage: state.cityPage + 1,
                cityHasNext: !!res?.next,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.error('loadMoreCityList error:', error);
        }
    };

    // ── 2. Institution Dropdown API Functions ────────────────────────────────
    const loadInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.contact.dropdowns('institution');
            const opts = [toOpt('All Institutions'), ...Dropdown(res?.results ?? res, 'name')];
            setState({ institutionOptions: opts, institutionPage: 1, institutionHasNext: !!res?.next, institutionLoading: false });
        } catch (error) {
            setState({ institutionLoading: false });
            console.error('loadInstitutionList error:', error);
        }
    };

    const loadMoreInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.contact.dropdowns('institution');
            const opts = Dropdown(res?.results ?? res, 'name');
            setState({
                institutionOptions: [...state.institutionOptions, ...opts],
                institutionPage: state.institutionPage + 1,
                institutionHasNext: !!res?.next,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.error('loadMoreInstitutionList error:', error);
        }
    };

    // ── 3. Qualification Dropdown API Functions ──────────────────────────────
    const loadQualificationList = async () => {
        try {
            setState({ qualificationLoading: true });
            const res: any = await Models.contact.dropdowns('qualification');
            const opts = [toOpt('All Qualifications'), ...Dropdown(res?.results ?? res, 'name')];
            setState({ qualificationOptions: opts, qualificationPage: 1, qualificationHasNext: !!res?.next, qualificationLoading: false });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.error('loadQualificationList error:', error);
        }
    };

    const loadMoreQualificationList = async () => {
        try {
            setState({ qualificationLoading: true });
            const res: any = await Models.contact.dropdowns('qualification');
            const opts = Dropdown(res?.results ?? res, 'name');
            setState({
                qualificationOptions: [...state.qualificationOptions, ...opts],
                qualificationPage: state.qualificationPage + 1,
                qualificationHasNext: !!res?.next,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.error('loadMoreQualificationList error:', error);
        }
    };

    // ── 4. Telecaller Dropdown API Functions ─────────────────────────────────
    const loadTelecallerList = async () => {
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.contact.dropdowns('telecaller');
            const opts = [toOpt('All Telecallers'), ...Dropdown(res?.results ?? res, 'name')];
            setState({ telecallerOptions: opts, telecallerPage: 1, telecallerHasNext: !!res?.next, telecallerLoading: false });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.error('loadTelecallerList error:', error);
        }
    };

    const loadMoreTelecallerList = async () => {
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.contact.dropdowns('telecaller');
            const opts = Dropdown(res?.results ?? res, 'name');
            setState({
                telecallerOptions: [...state.telecallerOptions, ...opts],
                telecallerPage: state.telecallerPage + 1,
                telecallerHasNext: !!res?.next,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.error('loadMoreTelecallerList error:', error);
        }
    };

    // ── 5. Admission Stage Dropdown API Function ─────────────────────────────
    const loadStageList = async () => {
        try {
            const res: any = await Models.contact.status();
            const opts = [
                toOpt('All Stages'),
                ...(res ?? []).map((item: any) => ({
                    value: item?.name ?? item?.id,
                    label: capitalizeFLetter(item?.name ?? item?.label ?? ''),
                })),
            ];
            setState({ stageOptions: opts, stageHasNext: false });
        } catch (error) {
            console.error('loadStageList error:', error);
        }
    };


    // ── 6. Filter Body Builder (Same pattern as /leads bodyData) ────────────
    const bodyData = () => {
        const body: any = {};

        // Toggle Filter: Created Contacts vs Assigned Contacts
        body.contact_type = state.contactType;
        body.filter_type = state.contactType;

        if (state.contactType === 'created') {
            body.created_contacts = 'Yes';
            body.my_contacts = 'Yes';
            body.my_leads = 'Yes';
            try {
                const userString = typeof window !== 'undefined' ? localStorage.getItem('crmUser') : null;
                const user = userString ? JSON.parse(userString) : null;
                if (user?.id) {
                    body.created_by = user.id;
                }
            } catch (e) {
                // Ignore parse errors
            }
        } else if (state.contactType === 'assigned') {
            body.assigned_contacts = 'Yes';
            body.assigned_leads = 'Yes';
            try {
                const userString = typeof window !== 'undefined' ? localStorage.getItem('crmUser') : null;
                const user = userString ? JSON.parse(userString) : null;
                if (user?.id) {
                    body.assigned_to_user = user.id;
                }
            } catch (e) {
                // Ignore parse errors
            }
        }

        if (state.search?.trim()) {
            body.search = state.search.trim();
        }

        if (state.stageFilter && state.stageFilter !== 'All Stages') {
            body.status = state.stageFilter;
        }

        if (state.cityFilter && state.cityFilter !== 'All Cities') {
            body.city = state.cityFilter;
        }

        if (state.telecallerFilter && state.telecallerFilter !== 'All Telecallers') {
            body.userId = state.telecallerFilter;
            body.assigned_to = state.telecallerFilter;
        }

        if (state.sortStatus?.columnAccessor && state.sortStatus?.direction) {
            const prefix = state.sortStatus.direction === 'desc' ? '-' : '';
            const columnMapping: Record<string, string> = {
                student_name: 'student_name',
                phone_number: 'phone_number',
                city: 'city__city_name',
                target_course: 'target_course',
                assigned_to: 'assigned_to__first_name',
                status: 'status__status',
            };
            const field = columnMapping[state.sortStatus.columnAccessor] || state.sortStatus.columnAccessor;
            body.ordering = `${prefix}${field}`;
        }

        return body;
    };

    // ── 7. Client-side Search & Param Filter Fallback ────────────────────────
    const filterContactListByParams = (list: any[]) => {
        let result = [...list];
        const query = (state.search || '').trim().toLowerCase();
        if (query) {
            result = result.filter((item: any) => {
                const sName = String(item?.student_name || '').toLowerCase();
                const pName = String(item?.parent_name || item?.father_name || item?.mother_name || item?.name || item?.contact_person || '').toLowerCase();
                const phone = String(item?.phone_number || item?.mobile || item?.contact_number || '').toLowerCase();
                const pPhone = String(item?.secondary_phone_number || item?.parent_phone || '').toLowerCase();
                const enqId = String(item?.enquiry_id || item?.id || '').toLowerCase();
                const course = String(item?.target_course || item?.course || item?.education_qualification?.qualification || '').toLowerCase();
                const city = String(item?.city?.city_name || item?.city || '').toLowerCase();
                const area = String(item?.preferred_location || item?.address || item?.location || item?.area || item?.batch || '').toLowerCase();
                const assigned = String(
                    item?.assigned_to?.first_name ? `${item.assigned_to.first_name} ${item.assigned_to.last_name || ''}` : (item?.assigned_to || '')
                ).toLowerCase();

                return (
                    sName.includes(query) ||
                    pName.includes(query) ||
                    phone.includes(query) ||
                    pPhone.includes(query) ||
                    enqId.includes(query) ||
                    course.includes(query) ||
                    city.includes(query) ||
                    area.includes(query) ||
                    assigned.includes(query)
                );
            });
        }

        if (state.cityFilter && state.cityFilter !== 'All Cities') {
            const cFilter = state.cityFilter.toLowerCase();
            result = result.filter((item: any) => {
                const c = String(item?.city?.city_name || item?.city || '').toLowerCase();
                return c.includes(cFilter);
            });
        }

        if (state.institutionFilter && state.institutionFilter !== 'All Institutions') {
            const instFilter = state.institutionFilter.toLowerCase();
            result = result.filter((item: any) => {
                const inst = String(item?.preferred_institution?.name || item?.institution || '').toLowerCase();
                return inst.includes(instFilter);
            });
        }

        if (state.qualificationFilter && state.qualificationFilter !== 'All Qualifications') {
            const qFilter = state.qualificationFilter.toLowerCase();
            result = result.filter((item: any) => {
                const q = String(item?.education_qualification?.qualification || item?.qualification || '').toLowerCase();
                return q.includes(qFilter);
            });
        }

        if (state.telecallerFilter && state.telecallerFilter !== 'All Telecallers') {
            const tFilter = state.telecallerFilter.toLowerCase();
            result = result.filter((item: any) => {
                const t = String(
                    item?.assigned_to?.first_name
                        ? `${item.assigned_to.first_name} ${item.assigned_to.last_name || ''}`
                        : item?.assigned_to || ''
                ).toLowerCase();
                if (tFilter === 'unassigned') {
                    return !t || t === 'unassigned';
                }
                return t.includes(tFilter);
            });
        }

        if (state.stageFilter && state.stageFilter !== 'All Stages') {
            const sFilter = state.stageFilter.toLowerCase();
            result = result.filter((item: any) => {
                const s = String(item?.status?.status || item?.status || '').toLowerCase();
                return s.includes(sFilter);
            });
        }

        if (state.leadSourceFilter && state.leadSourceFilter !== 'All Lead Sources') {
            const lsFilter = state.leadSourceFilter.toLowerCase();
            result = result.filter((item: any) => {
                const ls = String(
                    item?.lead_source_category?.name || item?.lead_source?.source || item?.lead_source || ''
                ).toLowerCase();
                return ls.includes(lsFilter);
            });
        }

        if (state.outreachFilter && state.outreachFilter !== 'All Outreach Statuses') {
            const oFilter = state.outreachFilter.toLowerCase();
            result = result.filter((item: any) => {
                const o = String(item?.outreach_status || item?.status?.status || item?.status || '').toLowerCase();
                return o === oFilter;
            });
        }

        if (state.datePeriod !== 'All' && (state.from_date || state.to_date)) {
            result = result.filter((item: any) => {
                const raw =
                    item?.created_at ||
                    item?.assigned_date ||
                    item?.updated_at ||
                    item?.enquiry_date ||
                    item?.date ||
                    '';
                const d = moment(raw);
                if (!d.isValid()) return true;
                if (state.from_date && d.isBefore(moment(state.from_date).startOf('day'))) return false;
                if (state.to_date && d.isAfter(moment(state.to_date).endOf('day'))) return false;
                return true;
            });
        }

        return result;
    };

    // ── 7b. Table Data Mapper (Same pattern as /leads tableData) ──────────────
    const tableData = (res: any) => {
        const rawList = res?.results || res?.data || (Array.isArray(res) ? res : []);
        const filteredList = filterContactListByParams(rawList);
        const data = filteredList.map((item: any) => {
            return {
                ...item,
                allData: item,
                student_name: capitalizeFLetter(item?.student_name) || '',
                badge: item?.siblings_count && Number(item?.siblings_count) > 0 ? 'Sibling' : item?.badge || '',
                enquiry_id: item?.enquiry_id || (item?.id ? `ENQ-${String(item?.id).padStart(4, '0')}` : '—'),
                record_number:
                    item?.record_number ||
                    item?.record_no ||
                    item?.enquiry_id ||
                    (item?.id ? `REC-2026-${String(item?.id).replace(/\D/g, '').padStart(5, '0') || '00000'}` : '—'),
                qualification: capitalizeFLetter(item?.education_qualification?.qualification) || capitalizeFLetter(item?.qualification) || '—',
                qualification_detail:
                    item?.qualification_detail ||
                    item?.result_status ||
                    (item?.result_pending ? 'Result Pending' : item?.stream || ''),
                phone_number: item?.phone_number || '',
                parent_phone: item?.secondary_phone_number || item?.parent_phone || '-',
                parent_name: capitalizeFLetter(item?.parent_name) || capitalizeFLetter(item?.father_name) || capitalizeFLetter(item?.mother_name) || '',
                parent: item?.parent_name ? (item?.secondary_phone_number ? capitalizeFLetter(item?.parent_name) + ' (' + item?.secondary_phone_number + ')' : capitalizeFLetter(item?.parent_name)) : (item?.secondary_phone_number || '-'),
                city: capitalizeFLetter(item?.city?.city_name) || capitalizeFLetter(item?.city) || '—',
                area:
                    capitalizeFLetter(item?.preferred_location) ||
                    capitalizeFLetter(item?.address) ||
                    capitalizeFLetter(item?.location) ||
                    capitalizeFLetter(item?.area) ||
                    '',
                target_course: capitalizeFLetter(item?.target_course) || capitalizeFLetter(item?.course_specialization?.name) || capitalizeFLetter(item?.education_qualification?.qualification) || '—',
                institution: capitalizeFLetter(item?.preferred_institution?.name) || capitalizeFLetter(item?.school_name) || capitalizeFLetter(item?.institution) || 'KAHE',
                lead_source:
                    capitalizeFLetter(item?.lead_source_category?.name) ||
                    capitalizeFLetter(item?.lead_source?.source) ||
                    capitalizeFLetter(item?.lead_source) ||
                    'Website',
                outreach_status: item?.outreach_status || '',
                assigned_to:
                    typeof item?.assigned_to === 'object' && item?.assigned_to
                        ? (
                              capitalizeFLetter(item.assigned_to.first_name) +
                              ' ' +
                              capitalizeFLetter(item.assigned_to.last_name)
                          ).trim() ||
                          capitalizeFLetter(item.assigned_to.username) ||
                          'Unassigned'
                        : capitalizeFLetter(item?.assigned_to) || 'Unassigned',
                assigned_role:
                    typeof item?.assigned_to === 'object' && item?.assigned_to?.groups?.includes(1)
                        ? 'Admin'
                        : typeof item?.assigned_to === 'object' && item?.assigned_to?.groups?.includes(2)
                          ? 'Telecaller'
                          : item?.assigned_role || 'Telecaller',
                status: capitalizeFLetter(item?.status?.status) || capitalizeFLetter(item?.status) || 'Contacted',
                date: item?.created_at ? moment(item?.created_at).format('DD-MM-YYYY') : '',
                updated_on: item?.updated_at ? moment(item?.updated_at).format('DD-MM-YYYY') : '',
                created_by: item?.created_by ? capitalizeFLetter(item?.created_by?.first_name) + ' ' + capitalizeFLetter(item?.created_by?.last_name) : (item?.created_by || ''),
                updated_by: item?.updated_by ? capitalizeFLetter(item?.updated_by?.first_name) + ' ' + capitalizeFLetter(item?.updated_by?.last_name) : '',
                remark: capitalizeFLetter(item?.remark) || '',
                personal_remarks: capitalizeFLetter(item?.personal_remarks) || '',
            };
        });
        console.log('✌️data --->', data);

        setState({
            contactList: data,
            allData: res,
            totalRecords: (
                state.search?.trim() ||
                state.cityFilter !== 'All Cities' ||
                state.institutionFilter !== 'All Institutions' ||
                state.qualificationFilter !== 'All Qualifications' ||
                state.telecallerFilter !== 'All Telecallers' ||
                state.stageFilter !== 'All Stages' ||
                state.leadSourceFilter !== 'All Lead Sources' ||
                state.outreachFilter !== 'All Outreach Statuses' ||
                state.datePeriod !== 'All'
            )
                ? data.length
                : (res?.count ?? data.length),
            count: (
                state.search?.trim() ||
                state.cityFilter !== 'All Cities' ||
                state.institutionFilter !== 'All Institutions' ||
                state.qualificationFilter !== 'All Qualifications' ||
                state.telecallerFilter !== 'All Telecallers' ||
                state.stageFilter !== 'All Stages' ||
                state.leadSourceFilter !== 'All Lead Sources' ||
                state.outreachFilter !== 'All Outreach Statuses' ||
                state.datePeriod !== 'All'
            )
                ? data.length
                : (res?.count ?? data.length),
        });
    };

    // ── 8. Get Contact List (static sample data for now) ─────────────────────
    const getContactList = async (page = 1) => {
        try {
            setState({ isLoading: true });
            let rows = [...CONTACTS_SAMPLE_LIST];
            if (state.activeCategory === 'unassigned' || state.contactType === 'created') {
                rows = rows.filter(
                    (r) =>
                        !r.assigned_to ||
                        r.assigned_to.toLowerCase() === 'unassigned' ||
                        r.categories?.includes('unassigned')
                );
            } else if (state.activeCategory === 'new') {
                rows = rows.filter((r) => {
                    const s = String(r.status || '').toLowerCase();
                    return s === 'new' || s === 'new lead';
                });
            } else if (state.activeCategory === 'overdue') {
                const today = moment().startOf('day');
                rows = rows.filter((r) => {
                    const stage = normalizePipelineStage(r.status);
                    if (stage === 'Applied' || stage === 'Admitted') return false;
                    const followDate =
                        (r as any).follow_up_date ||
                        (r as any).next_follow_up ||
                        (r as any).next_followup ||
                        (r as any).callback_date ||
                        '';
                    return Boolean(followDate) && moment(followDate).isValid() && moment(followDate).startOf('day').isBefore(today, 'day');
                });
            } else if (state.activeCategory === 'counselling') {
                rows = rows.filter((r) => normalizePipelineStage(r.status) === 'Counselling');
            } else if (state.activeCategory !== 'all') {
                rows = rows.filter((r) => r.categories?.includes(state.activeCategory));
            }
            const res = { results: rows, count: rows.length, next: null, previous: null };
            tableData(res);
            setState({ isLoading: false, next: null, previous: null, currentPage: page });
        } catch (error) {
            setState({ isLoading: false });
            console.error('getContactList error:', error);
        }
    };

    // ── 8b. Toggle Handler for Created vs Assigned Contacts ──────────────────
    const handleToggleContactType = (type: 'created' | 'assigned') => {
        if (state.contactType === type) return;
        setState({ contactType: type, currentPage: 1 });
    };



    const mapContactToSidebar = (contact: AdmissionContact | null): ContactDetailData | null => {
        if (!contact) return null;
        const cityStr =
            typeof contact.city === 'object' && contact.city
                ? (contact.city as any).city_name || (contact.city as any).name
                : contact.city;
        return {
            id: contact.id,
            studentName: contact.student_name,
            statusBadge: String(contact.status || 'New'),
            recordNumber: (contact as any).record_number || contact.enquiry_id || '—',
            leadSource: (contact as any).lead_source || 'Website',
            assignedOwner: String(contact.assigned_to || 'Unassigned'),
            followUpOwner: String(contact.assigned_to || 'Unassigned'),
            owner: String(contact.assigned_to || 'Unassigned'),
            mobile: contact.phone_number,
            city: cityStr || '—',
            qualification: contact.qualification,
            institution: contact.institution,
            course: contact.target_course,
            parentMobile: contact.parent_phone !== '-' ? contact.parent_phone : undefined,
            parentName: (contact as any).parent_name,
        };
    };

    // ── 8. View Contact Details → ContactDetailSidebar ───────────────────────
    const handleViewContact = (contact: AdmissionContact) => {
        setState({
            actionContact: contact,
            isOpenViewDetails: true,
            openRowMenuId: null,
            viewingContact: contact,
        });
    };

    const handleCloseViewContact = () => {
        setState({ isOpenViewDetails: false, viewingContact: null });
    };

    // ── 9. Open an in-app WhatsApp conversation ──────────────────────────────
    const handleWhatsAppClick = (phoneNum?: string, selectedContact?: AdmissionContact) => {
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
    const handleOpenLogCall = (contact: AdmissionContact) => {
        setState({
            actionContact: contact,
            isOpenCallUpdate: true,
            openRowMenuId: null,
            callingContact: contact,
        });
    };

    const handleCloseLogCall = () => {
        setState({ isOpenCallUpdate: false, callingContact: null });
    };

    const handleOpenUpdateStage = (contact: AdmissionContact, targetStage?: string) => {
        setState({
            actionContact: contact,
            isOpenUpdateStage: true,
            targetStageForModal: targetStage,
            openRowMenuId: null,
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
            cityFilter: 'All Cities',
            institutionFilter: 'All Institutions',
            qualificationFilter: 'All Qualifications',
            telecallerFilter: 'All Telecallers',
            stageFilter: 'All Stages',
            leadSourceFilter: 'All Lead Sources',
            outreachFilter: 'All Outreach Statuses',
            datePeriod: 'All',
            from_date: null,
            to_date: null,
            activeCategory: 'all',
            currentPage: 1,
        });
        getContactList(1);
    };

    const handlePeriodChange = (period: PeriodOption) => {
        if (period === 'Custom') {
            const today = moment().startOf('day').toDate();
            setState({
                datePeriod: period,
                from_date: state.from_date || today,
                to_date: state.to_date || today,
                currentPage: 1,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        setState({ datePeriod: period, from_date: from, to_date: to, currentPage: 1 });
    };

    const periodChipLabel =
        state.datePeriod === 'Custom'
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD / MM / YYYY') : '…'} – ${
                  state.to_date ? moment(state.to_date).format('DD / MM / YYYY') : '…'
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

    const handleBroadcastFilteredContacts = () => {
        const audience: AudienceStudentOption[] = (state.contactList || []).map((contact) => {
            const phone = String(contact.phone_number || '');
            const city =
                typeof contact.city === 'object' && contact.city
                    ? contact.city.city_name || contact.city.name || '—'
                    : contact.city || '—';

            return {
                id: String(contact.id || contact.enquiry_id),
                recordNumber: contact.record_number || contact.record_no || contact.enquiry_id || '—',
                studentName: contact.student_name || 'Contact',
                mobile: phone,
                city: String(city),
                institution: String(contact.institution || 'KAHE'),
                course: contact.target_course || 'Course not collected',
                qualification: contact.qualification || '—',
                stage: contact.status || 'New',
                source: contact.lead_source || 'Website',
                academicYear: contact.academic_year || 'AY 2026–27',
                consent: phone.replace(/\D/g, '') ? 'Opted In' : 'Opted Out',
            };
        });

        try {
            storeFilteredWhatsAppAudience(audience);
        } catch (error) {
            console.error('Failed to store filtered WhatsApp audience:', error);
            Failure('Unable to open WhatsApp Broadcasts for the filtered contacts.');
            return;
        }

        setState({ showWhatsAppMenu: false });
        router.push('/apps/chat?view=broadcasts&audience=filtered');
    };

    // =========================================================================
    // DATA PROCESSING: FILTERING, SORTING & PAGINATION
    // =========================================================================
    const citySelectOptions = CONTACT_CITY_OPTIONS;
    const qualificationSelectOptions = CONTACT_QUALIFICATION_OPTIONS;
    const telecallerSelectOptions = CONTACT_STAFF_OPTIONS;
    const stageSelectOptions = CONTACT_STAGE_OPTIONS;

    const totalRecords = state.totalRecords ?? state.contactList?.length ?? 0;
    const totalPages = Math.ceil(totalRecords / state.recordsPerPage) || 1;
    const startIndex = (state.currentPage - 1) * state.recordsPerPage;
    const endIndex = Math.min(startIndex + (state.contactList?.length || 0), totalRecords);

    const hasActiveFilters =
        state.search.trim() !== '' ||
        state.cityFilter !== 'All Cities' ||
        state.institutionFilter !== 'All Institutions' ||
        state.qualificationFilter !== 'All Qualifications' ||
        state.telecallerFilter !== 'All Telecallers' ||
        state.stageFilter !== 'All Stages' ||
        state.leadSourceFilter !== 'All Lead Sources' ||
        state.outreachFilter !== 'All Outreach Statuses' ||
        state.datePeriod !== 'All';

    const filteredCount = totalRecords || state.contactList?.length || 0;
    const sortedContactList = useMemo(
        () => sortContactsList(state.contactList || [], state.sortBy?.value),
        [state.contactList, state.sortBy]
    );
    const pagedContactList = sortedContactList.slice(
        (state.currentPage - 1) * state.recordsPerPage,
        state.currentPage * state.recordsPerPage
    );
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
                else followupBadge = 'Scheduled';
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
    const columns: DataTableColumn<AdmissionContact>[] = [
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
            width: 44,
            render: (row: AdmissionContact) => {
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
            accessor: 'record_number',
            title: 'Record Number',
            sortable: true,
            render: (row: AdmissionContact) => (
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
            render: (row: AdmissionContact) => (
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
            width: 150,
            noWrap: true,
            render: (row: AdmissionContact) => {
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
            render: (row: AdmissionContact) => {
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
            render: (row: AdmissionContact) => (
                <span className="lead-source-badge">
                    {(row as any).lead_source || 'Website'}
                </span>
            ),
        },
        {
            accessor: 'qualification',
            title: 'Qualification',
            render: (row: AdmissionContact) => {
                const main =
                    row.target_course && row.target_course !== '—'
                        ? row.target_course
                        : row.qualification || '—';
                const detail = (row as any).qualification_detail;
                const level =
                    detail ||
                    (String(row.qualification || '').toLowerCase().includes('ug') ||
                        String(row.qualification || '').toLowerCase().includes('graduate')
                        ? 'PG - Result Pending'
                        : String(row.qualification || '').includes('12')
                            ? 'UG - 12th / HSC'
                            : row.qualification);
                return (
                    <div className="flex max-w-[200px] flex-col">
                        <span className="body-text truncate font-semibold text-primary">
                            {main}
                        </span>
                        <span
                            className={`body-sub-text mt-0.5 truncate ${String(level).toLowerCase().includes('pending')
                                    ? 'italic text-secondary'
                                    : 'font-normal text-secondary'
                                }`}
                        >
                            {level}
                        </span>
                    </div>
                );
            },
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            sortable: true,
            render: (row: AdmissionContact) => {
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
            render: (row: AdmissionContact) => {
                let nameStr = row.assigned_to;
                if (typeof row.assigned_to === 'object' && row.assigned_to) {
                    const a = row.assigned_to as any;
                    nameStr =
                        `${a.first_name || ''} ${a.last_name || ''}`.trim() ||
                        a.username ||
                        'Unassigned';
                }
                const isUnassigned = !nameStr || String(nameStr).toLowerCase() === 'unassigned';
                return (
                    <span
                        className={`body-text font-semibold ${isUnassigned ? 'detail-field-value--warning' : 'text-primary'
                            }`}
                    >
                        {isUnassigned ? 'Unassigned' : nameStr}
                    </span>
                );
            },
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
            render: (row: AdmissionContact) => {
                const statusStr =
                    typeof row.status === 'object' && row.status
                        ? (row.status as any).status || (row.status as any).name || 'New'
                        : row.status || 'New';
                const key = String(statusStr).toLowerCase();
                const cls =
                    key === 'interested'
                        ? 'badge-soft-green'
                        : key === 'new'
                            ? 'bg-gray-100 text-secondary'
                            : statusBadgeClasses[key] || 'bg-gray-100 text-secondary';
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
                    Follow-up
                    {/* <ArrowUpDown className="h-3 w-3 text-muted" /> */}
                </span>
            ),
            render: (row: AdmissionContact) => {
                const stage = normalizePipelineStage(row.status);
                if (stage === 'Applied' || stage === 'Admitted') {
                    return (
                        <div className="flex flex-col">
                            <span className="badge-soft-green body-sub-text w-fit font-semibold">
                                Completed
                            </span>
                        </div>
                    );
                }
                const followDate =
                    (row as any).follow_up_date ||
                    (row as any).next_follow_up ||
                    (row as any).next_followup ||
                    (row as any).callback_date ||
                    '';
                if (!followDate || !moment(followDate).isValid()) {
                    return <span className="body-text font-medium text-secondary">Not scheduled</span>;
                }
                const today = moment().startOf('day');
                const follow = moment(followDate).startOf('day');
                const label = follow.isBefore(today, 'day')
                    ? 'Overdue'
                    : follow.isSame(today, 'day')
                      ? 'Due Today'
                      : 'Scheduled';
                const badgeCls =
                    label === 'Overdue'
                        ? 'badge-soft-danger body-sub-text w-fit font-semibold'
                        : label === 'Due Today'
                          ? 'badge-stage-warning badge-stage-warning--compact w-fit'
                          : 'inline-flex w-fit items-center rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-2.5 py-0.5 body-sub-text font-semibold text-secondary';
                return (
                    <div className="flex flex-col">
                        <span className={badgeCls}>{label}</span>
                        <span className="body-sub-text mt-0.5 font-mono font-medium text-secondary">
                            {moment(followDate).format('YYYY-MM-DD')}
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
            width: 320,
            render: (row: AdmissionContact) => {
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
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() =>
                                    setState({ openRowMenuId: menuOpen ? null : rowId })
                                }
                                className="btn-icon"
                                aria-label="More actions"
                            >
                                <MoreHorizontal className="h-4 w-4" />
                            </button>
                            {menuOpen && (
                                <>
                                    <button
                                        type="button"
                                        className="fixed inset-0 z-30 cursor-default"
                                        aria-label="Close row menu"
                                        onClick={() => setState({ openRowMenuId: null })}
                                    />
                                    <div className="absolute right-0 top-[calc(100%+0.35rem)] z-40 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                                        <button
                                            type="button"
                                            className="btn-menu-item"
                                            onClick={() => handleOpenUpdateStage(row)}
                                        >
                                            <ArrowRightFromLine />
                                            <span>Update Stage</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-menu-item"
                                            onClick={() => {
                                                setState({ openRowMenuId: null });
                                                handleWhatsAppClick(row.phone_number, row);
                                            }}
                                        >
                                            <MessageCircle />
                                            <span>WhatsApp Chat</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-menu-item"
                                            onClick={() => {
                                                setState({ openRowMenuId: null });
                                                const email =
                                                    (row as any).email ||
                                                    (row as any).student_email ||
                                                    (row as any).email_id ||
                                                    '';
                                                router.push({
                                                    pathname: '/email',
                                                    query: { tab: 'compose', to: email },
                                                });
                                            }}
                                        >
                                            <Mail />
                                            <span>Send Email</span>
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                );
            },
        },
    ];

    // =========================================================================
    // MAIN PAGE DOM (RETURN)
    // =========================================================================
    return (
        <div className="main-page">
            <Head>
                <title>Student Contacts - KAHE CRM</title>
            </Head>

            {/* PAGE HEADER */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <h1 className="page-title">Student Contacts</h1>
                    <p className="page-subtitle">
                        {(CONTACT_CATEGORY_TABS.find((t) => t.key === state.activeCategory)?.count ?? filteredCount)} of{' '}
                        {CONTACT_CATEGORY_TABS[0].count} contacts · AY 2026–27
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
                                        onClick={() => {
                                            handleBroadcastFilteredContacts();
                                        }}
                                    >
                                        <span>Broadcast to Filtered Contacts</span>
                                        <span className="wa-actions-menu__count">{filteredCount || 7}</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="wa-actions-menu__item"
                                        onClick={selectCurrentPageRows}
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
                                        <span>Open WhatsApp Broadcasts</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        className="btn-action-solid"
                        onClick={() => setState({ isOpenAddContact: true })}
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
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                className={`contacts-category-tab ${isActive ? 'is-active' : ''}`}
                                onClick={() =>
                                    setState({
                                        activeCategory: tab.key,
                                        currentPage: 1,
                                        contactType: tab.key === 'unassigned' ? 'created' : 'assigned',
                                    })
                                }
                            >
                                <span>{tab.label}</span>
                                <span className="contacts-category-tab__count">{tab.count}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2 self-start lg:self-auto">
                    <span className="detail-field-label !mt-0 whitespace-nowrap">Sort by</span>
                    <div className="min-w-[180px]">
                        <CustomSelect
                            options={SORT_OPTIONS}
                            value={state.sortBy}
                            onChange={(opt) => setState({ sortBy: opt || toOpt('Newest Enquiry') })}
                            placeholder="Newest Enquiry"
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                        />
                    </div>
                </div>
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
                            options={citySelectOptions}
                            value={
                                citySelectOptions.find((o) => o.value === state.cityFilter) ?? citySelectOptions[0]
                            }
                            placeholder="All Cities / Districts"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    cityFilter: opt ? String(opt.value) : 'All Cities',
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={CONTACT_INSTITUTION_OPTIONS}
                            value={
                                CONTACT_INSTITUTION_OPTIONS.find((o) => o.value === state.institutionFilter) ??
                                CONTACT_INSTITUTION_OPTIONS[0]
                            }
                            placeholder="All Karpagam Institutions"
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    institutionFilter: opt ? String(opt.value) : 'All Institutions',
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={qualificationSelectOptions}
                            value={
                                qualificationSelectOptions.find((o) => o.value === state.qualificationFilter) ??
                                qualificationSelectOptions[0]
                            }
                            placeholder="All Qualifications (UG / PG / Diploma)"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    qualificationFilter: opt ? String(opt.value) : 'All Qualifications',
                                    currentPage: 1,
                                })
                            }
                        />
                       
                    </div>

                    <div className="contacts-filters__row contacts-filters__row--4 items-center">
                    <CustomSelect
                            options={stageSelectOptions}
                            value={
                                stageSelectOptions.find((o) => o.value === state.stageFilter) ?? stageSelectOptions[0]
                            }
                            placeholder="All Admission Stages"
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    stageFilter: opt ? String(opt.value) : 'All Stages',
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={telecallerSelectOptions}
                            value={
                                telecallerSelectOptions.find((o) => o.value === state.telecallerFilter) ??
                                telecallerSelectOptions[0]
                            }
                            placeholder="All Assigned Staff"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    telecallerFilter: opt ? String(opt.value) : 'All Telecallers',
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={LEAD_SOURCE_OPTIONS}
                            value={
                                LEAD_SOURCE_OPTIONS.find((o) => o.value === state.leadSourceFilter) ??
                                LEAD_SOURCE_OPTIONS[0]
                            }
                            placeholder="All Lead Sources"
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    leadSourceFilter: opt ? String(opt.value) : 'All Lead Sources',
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={OUTREACH_OPTIONS}
                            value={
                                OUTREACH_OPTIONS.find((o) => o.value === state.outreachFilter) ?? OUTREACH_OPTIONS[0]
                            }
                            placeholder="All Outreach Statuses"
                            isClearable={false}
                            isSearchable={false}
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    outreachFilter: opt ? String(opt.value) : 'All Outreach Statuses',
                                    currentPage: 1,
                                })
                            }
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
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
                                    dateFormat="dd / MM / yyyy"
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
                                    dateFormat="dd / MM / yyyy"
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
                        {state.cityFilter !== 'All Cities' && (
                            <span className="filter-chip">
                                City: {state.cityFilter}
                                <button type="button" onClick={() => setState({ cityFilter: 'All Cities', currentPage: 1 })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.institutionFilter !== 'All Institutions' && (
                            <span className="filter-chip">
                                Institution: {state.institutionFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ institutionFilter: 'All Institutions', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.qualificationFilter !== 'All Qualifications' && (
                            <span className="filter-chip">
                                Qualification: {state.qualificationFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ qualificationFilter: 'All Qualifications', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.telecallerFilter !== 'All Telecallers' && (
                            <span className="filter-chip">
                                Staff: {state.telecallerFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ telecallerFilter: 'All Telecallers', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.stageFilter !== 'All Stages' && (
                            <span className="filter-chip">
                                Stage: {state.stageFilter}
                                <button type="button" onClick={() => setState({ stageFilter: 'All Stages', currentPage: 1 })}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.leadSourceFilter !== 'All Lead Sources' && (
                            <span className="filter-chip">
                                Lead Source: {state.leadSourceFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ leadSourceFilter: 'All Lead Sources', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.outreachFilter !== 'All Outreach Statuses' && (
                            <span className="filter-chip">
                                Outreach: {state.outreachFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ outreachFilter: 'All Outreach Statuses', currentPage: 1 })}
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
                    onWhatsAppBroadcast={() => {
                        Success(`WhatsApp broadcast queued for ${state.selectedIds.length} selected contact(s)`);
                    }}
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
                                onWhatsAppBroadcast={() => router.push('/apps/chat?view=broadcasts')}
                            />
                        </div>
                    )}
                    <div className="overview-panel contacts-data-table-wrap">
                        <DataTable
                            className="contacts-data-table table-responsive"
                            records={pagedContactList}
                            columns={columns}
                            fetching={state.isLoading}
                            minHeight={280}
                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No contacts found matching criteria."
                            sortStatus={state.sortStatus}
                            onSortStatusChange={(s) => setState({ sortStatus: s })}
                            onRowClick={(row: any) =>
                                handleViewContact((row?.record || row) as AdmissionContact)
                            }
                        />

                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={filteredCount}
                                pageSize={state.recordsPerPage}
                                currentPages={state.currentPage || 1}
                                activeNumber={(page: number) => setState({ currentPage: page })}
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
                onClose={() => setState({ isOpenAddContact: false })}
                mode="admin"
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={handleCloseLogCall}
                studentName={state.actionContact?.student_name}
                recordNumber={
                    (state.actionContact as any)?.record_number || state.actionContact?.enquiry_id
                }
                mobile={state.actionContact?.phone_number}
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
                }}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={handleCloseViewContact}
                contact={mapContactToSidebar(state.actionContact)}
                mode="admin"
            />

            <UpdateAdmissionStageModal
                open={state.isOpenUpdateStage}
                onClose={() => setState({ isOpenUpdateStage: false, targetStageForModal: undefined })}
                studentName={state.actionContact?.student_name}
                recordNumber={
                    (state.actionContact as any)?.record_number || state.actionContact?.enquiry_id
                }
                institutionShort={state.actionContact?.institution || 'KAHE'}
                currentStage={String(state.actionContact?.status || 'New')}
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
                    Success('Admission stage updated');
                }}
            />
        </div>
    );
};

export default AllContactsPage;

// =============================================================================
// SEPARATE MODAL & HELPER DOM FUNCTIONS (BELOW AFTER AllContactsPage)
// =============================================================================

// ── 1. Student Details Modal DOM Function ─────────────────────────────────────
interface StudentDetailsModalRenderProps {
    contact: AdmissionContact | any | null;
    loadingDetails: boolean;
    activeTab: StudentDetailsTab;
    onTabChange: (tab: StudentDetailsTab) => void;
    onClose: () => void;
    onLogCall: (contact: AdmissionContact) => void;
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
                                    <span className="font-bold text-green">{targetCourse}</span> · AY 2026–27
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
                        Contact Record · Academic Year 2026–27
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
    contact: AdmissionContact | null;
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
                    {/* Call Outcome */}
                    <div>
                        <label className="body-sub-text mb-2 block font-bold text-primary">
                            Call Outcome <span className="text-red-500">*</span>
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
