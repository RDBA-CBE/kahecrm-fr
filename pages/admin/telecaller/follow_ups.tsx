import React, { useEffect, useMemo, useRef } from 'react';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import moment from 'moment';
import {
    Plus,
    Search,
    Calendar,
    PhoneCall,
    MoreHorizontal,
    MessageCircle,
    Mail,
    CheckCircle2,
    X,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import DatePicker from 'react-datepicker';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import TextArea from '@/components/TextArea';
import Pagination from '@/common_component/pagination';
import Modal from '@/common_component/modal';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import { requestSendEmail } from '@/components/KAHE/MissingEmailPopup';
import { navigateToContactChat, navigateToContactEmail } from '@/utils/contactCommunication.utils';
import { useRouter } from 'next/router';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import ContactDetailSidebar, { ContactDetailData, ContactDetailTab } from '@/components/KAHE/ContactDetailSidebar';
import { AssignedByCell, AssignedToCell, resolveAssigneeDisplay } from '@/components/KAHE/AssignmentTableCells';
import * as Yup from 'yup';
import Models from '@/imports/models.import';
import { PrivateRouter, Validation } from '@/utils/imports.utils';
import { buildAcademicContactFields, extractMajorGroup, extractSchoolType } from '@/utils/academicContact.utils';
import {
    capitalizeFLetter,
    confirmAction,
    Dropdown,
    Failure,
    formatDisplayDate,
    getActiveAcademicYearId,
    getActiveAcademicYearLabel,
    getFollowUpBadgeClass,
    getStageBadgeClass,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import { isSiblingConflictError } from '@/utils/siblingConflict.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type FollowUpTab = 'all' | 'overdue' | 'due_today' | 'upcoming' | 'retry_new' | 'completed';
type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';

export interface FollowUpRecord {
    id: string;
    contact_id: string;
    record_number: string;
    student_name: string;
    city: string;
    contact_number: string;
    email?: string;
    institution: string;
    interestedInstitutionId?: string | number | null;
    target_course: string;
    interestedCourseId?: string | number | null;
    qualification?: string;
    qualificationId?: string | number | null;
    outcome: string;
    attempts: number;
    connections: number;
    next_action: string;
    scheduled_date: string;
    scheduled_time: string;
    assigned_telecaller: string;
    assigned_to?: string;
    assigned_role?: string;
    assigned_to_role?: string;
    assigned_to_id?: string | number | null;
    assigned_by?: string;
    assigned_by_role?: string;
    created_by_id?: string | number | null;
    status: FollowUpTab;
    stage?: string;
    follow_up_status?: string | null;
    last_call_notes?: string;
    academicYear?: string;
    allData?: any;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const ROLE_OPTIONS = [
    { value: 'all', label: 'All Users' },
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

const DataType = [
    { key: 'team', label: 'Team' },
    { key: 'own', label: 'Own' },
] as const;

const RecordType = ['All', 'Created', 'Assigned'] as const;

type SelectOption = { value: string | number; label: string };

const toOpt = (label: string, value?: string | number): SelectOption => ({
    value: value ?? label,
    label,
});

const TAB_META: { key: FollowUpTab; label: string; countClass?: string }[] = [
    { key: 'all', label: 'All' },

    { key: 'due_today', label: 'Due Today' },
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'overdue', label: 'Overdue' },
    // { key: 'retry_new', label: 'Retry / New Calls' },
    { key: 'completed', label: 'Completed' },
];

const OUTCOME_COLOR: Record<string, string> = {
    Interested: 'text-emerald-700',
    Busy: 'text-amber-600',
    'No Answer': 'text-gray-500',
    'Call Later': 'text-blue-600',
    'Not Interested': 'text-red-600',
};

const getPeriodDates = (period: PeriodOption): { from: Date | null; to: Date | null } => {
    switch (period) {
        case 'Today':
            return { from: moment().startOf('day').toDate(), to: moment().endOf('day').toDate() };
        case 'This Week':
            return { from: moment().startOf('week').toDate(), to: moment().endOf('week').toDate() };
        case 'This Month':
            return { from: moment().startOf('month').toDate(), to: moment().endOf('month').toDate() };
        case 'This Year':
            return { from: moment().startOf('year').toDate(), to: moment().endOf('year').toDate() };
        default:
            return { from: null, to: null };
    }
};

const formatPhone = (phone: string) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
    if (digits.length > 10) return `${digits.slice(-10, -5)} ${digits.slice(-5)}`;
    return phone || '—';
};

const normalizeOutcomeRows = (list: any[]) =>
    (list || []).map((item) => ({
        ...item,
        name: item?.name || item?.outcome_name || '',
    }));

const mapUserDropdownOptions = (list: any[]): SelectOption[] =>
    Dropdown(
        (list || []).map((u: any) => ({
            ...u,
            name:
                u?.name ||
                [u?.first_name, u?.last_name].filter(Boolean).join(' ') ||
                u?.username ||
                `User #${u?.id}`,
        })),
        'name'
    );

const RangeDateButton = React.forwardRef<HTMLButtonElement, { date?: Date | null; onClick?: () => void }>(
    ({ onClick, date }, ref) => (
        <button type="button" ref={ref} onClick={onClick} className="btn-date">
            <span>{date ? moment(date).format('DD/MM/YYYY') : 'DD/MM/YYYY'}</span>
            <Calendar />
        </button>
    )
);
RangeDateButton.displayName = 'RangeDateButton';

// =============================================================================
// PAGE
// =============================================================================

const FollowUpsPage = () => {
    const router = useRouter();
    const [state, setState] = useSetState({
        activeTab: 'all' as FollowUpTab,
        dataScope: 'team' as 'own' | 'team',
        recordType: 'All' as (typeof RecordType)[number],
        search: '',
        institutionFilter: null as SelectOption | null,
        outcomeFilter: null as SelectOption | null,
        roleFilter: ROLE_OPTIONS[0] as { value: string; label: string } | null,
        telecallerFilter: null as SelectOption | null,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        currentPage: 1,
        recordsPerPage: 10,
        totalRecords: 0,
        tabCounts: {
            all: 0,
            overdue: 0,
            due_today: 0,
            upcoming: 0,
            retry_new: 0,
            completed: 0,
        } as Record<FollowUpTab, number>,

        // Master / User dropdown states (matching all_contacts)
        institutionOptions: [toOpt('All Institutions')] as SelectOption[],
        institutionPage: 1,
        institutionHasNext: null as any,
        institutionLoading: false,

        outcomeOptions: [toOpt('All Outcomes')] as SelectOption[],
        outcomePage: 1,
        outcomeHasNext: null as any,
        outcomeLoading: false,

        telecallerOptions: [toOpt('Select users', 'All Telecallers')] as SelectOption[],
        telecallerPage: 1,
        telecallerHasNext: null as any,
        telecallerLoading: false,

        openRowMenuId: null as string | null,
        rowMenuPos: null as { top: number; left: number; openUp: boolean } | null,
        followups: [] as FollowUpRecord[],
        isLoading: false,
        isOpenAddContact: false,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        isOpenReschedule: false,
        isSubmittingReschedule: false,
        completingFollowUpId: null as string | null,
        actionRow: null as FollowUpRecord | null,
        viewingContact: null as any,
        editingContact: null as Record<string, any> | null,
        detailsInitialTab: 'overview' as ContactDetailTab,
        rescheduleDate: null as Date | null,
        rescheduleTime: '04:00 PM',
        rescheduleStaff: null as SelectOption | null,
        rescheduleNote: '',
    });

    const debouncedSearch = useDebounce(state.search, 500);
    const prevDeps = useRef<string | null>(null);
    const isInitialLoad = useRef(true);

    // =========================================================================
    // REACTIVE FILTER WATCHER (matching all_contacts)
    // =========================================================================
    const deps = useMemo(
        () => ({
            search: debouncedSearch,
            activeTab: state.activeTab,
            dataScope: state.dataScope,
            recordType: state.recordType,
            institutionFilter: state.institutionFilter?.value,
            outcomeFilter: state.outcomeFilter?.value,
            roleFilter: state.roleFilter?.value,
            telecallerFilter: state.telecallerFilter?.value,
            datePeriod: state.datePeriod,
            from_date: state.from_date ? moment(state.from_date).format('YYYY-MM-DD') : null,
            to_date: state.to_date ? moment(state.to_date).format('YYYY-MM-DD') : null,
            recordsPerPage: state.recordsPerPage,
        }),
        [
            debouncedSearch,
            state.activeTab,
            state.dataScope,
            state.recordType,
            state.institutionFilter,
            state.outcomeFilter,
            state.roleFilter,
            state.telecallerFilter,
            state.datePeriod,
            state.from_date,
            state.to_date,
            state.recordsPerPage,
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

    // ── Mount: Load Master & Telecaller User Dropdowns ───────────────────────
    useEffect(() => {
        loadInstitutionList();
        loadOutcomeList();
        loadTelecallerList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // =========================================================================
    // API FUNCTIONS (Structured same as pages/contacts/all_contacts.tsx)
    // =========================================================================

    // ── 1. Institution Dropdown API Functions ────────────────────────────────
    const loadInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? res?.results ?? [];
            const opts = [toOpt('All Institutions'), ...Dropdown(list, 'name')];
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
        if (!state.institutionHasNext || state.institutionLoading) return;
        try {
            setState({ institutionLoading: true });
            const nextPage = (state.institutionPage || 1) + 1;
            const res: any = await Models.masters.institute_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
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

    // ── 2. Call Outcome Dropdown API Functions ───────────────────────────────
    const loadOutcomeList = async () => {
        try {
            setState({ outcomeLoading: true });
            const res: any = await Models.masters.call_outcome_list(1);
            const list = normalizeOutcomeRows(res?.data ?? res?.results ?? []);
            const opts = [toOpt('All Outcomes'), ...Dropdown(list, 'name')];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                outcomeOptions: opts,
                outcomePage: 1,
                outcomeHasNext: hasNext,
                outcomeLoading: false,
            });
        } catch (error) {
            setState({ outcomeLoading: false });
            console.log('loadOutcomeList error:', error);
        }
    };

    const loadMoreOutcomeList = async () => {
        if (!state.outcomeHasNext || state.outcomeLoading) return;
        try {
            setState({ outcomeLoading: true });
            const nextPage = (state.outcomePage || 1) + 1;
            const res: any = await Models.masters.call_outcome_list(nextPage);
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
            console.log('loadMoreOutcomeList error:', error);
        }
    };

    // ── 3. Telecaller / User Dropdown API Functions ──────────────────────────
    const loadTelecallerList = async (role?: string | null) => {
        const roleValue = role ?? state.roleFilter?.value ?? null;
        if (!roleValue) {
            setState({
                telecallerOptions: [toOpt('Select users', 'All Telecallers')],
                telecallerPage: 1,
                telecallerHasNext: null,
                telecallerLoading: false,
                telecallerFilter: null,
            });
            return;
        }
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.user.userList(1, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts = [toOpt('Select users', 'All Telecallers'), ...mapUserDropdownOptions(list)];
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
            const opts = mapUserDropdownOptions(list);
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

    // ── 4. Contacts List / Follow-ups Table Data & Counts (matching all_contacts)
    const bodyData = (includeTab = true) => {
        const body: any = {
            page_size: state.recordsPerPage || 10,
            pagination: true,
        };

        if (includeTab) {
            body.followup_tab = state.activeTab || 'all';
        } else {
            body.followup_tab = 'all';
        }

        if (state.search?.trim()) {
            body.search = state.search.trim();
        }

        if (
            state.institutionFilter?.value &&
            state.institutionFilter.value !== 'All Institutions'
        ) {
            body.institution = state.institutionFilter.value;
        }

        if (state.outcomeFilter?.value && state.outcomeFilter.value !== 'All Outcomes') {
            body.call_outcome = state.outcomeFilter.value;
        }

        if (state.dataScope === 'team') {
            body.team = true;
            if (state.roleFilter?.value) {
                body.role = state.roleFilter.value;
            }
            if (
                state.telecallerFilter?.value &&
                state.telecallerFilter.value !== 'All Telecallers'
            ) {
                body.staff_id = state.telecallerFilter.value;
            }
        } else {
            body.own = true;
        }

        body.team_filter_mode = state.recordType.toLowerCase();

        if (state.datePeriod && state.datePeriod !== 'All') {
            if (state.from_date) {
                body.from_follow_up_scheduled_date = moment(state.from_date).format('YYYY-MM-DD');
            }
            if (state.to_date) {
                body.to_follow_up_scheduled_date = moment(state.to_date).format('YYYY-MM-DD');
            }
        }

        return body;
    };

    const tableData = (res: any) => {
        const rawList = res?.data || [];
        const data: FollowUpRecord[] = rawList.map((item: any) => ({
            allData: item,
            id: String(item?.id ?? ''),
            contact_id: String(item?.id ?? ''),
            record_number: item?.enquiryId || '—',
            student_name: capitalizeFLetter(item?.studentName) || '—',
            city: capitalizeFLetter(item?.city) || '—',
            contact_number: String(item?.mobile || ''),
            email: item?.email || '',
            institution: item?.interestedInstitution || '—',
            interestedInstitutionId: item?.interestedInstitutionId ?? null,
            target_course: capitalizeFLetter(item?.interestedCourse) || '—',
            interestedCourseId: item?.interestedCourseId ?? null,
            qualification: item?.currentQualification || '',
            qualificationId: item?.currentQualificationId ?? null,
            outcome: capitalizeFLetter(item?.callOutcome) || '—',
            attempts: Number(item?.callAttempts ?? 0),
            connections: Number(item?.successfulContacts ?? 0),
            next_action: item?.nextActionText || '—',
            scheduled_date: item?.nextFollowUpDate || '',
            scheduled_time: item?.nextFollowUpTime || '',
            ...(() => {
                const assignee = resolveAssigneeDisplay(item);
                const apiAssignedName = String(item?.assignedToName || '').trim();
                const assignedName = assignee.name || apiAssignedName;
                const assignedToId = item?.assignedToId ?? item?.assigned_to?.id ?? item?.assignedTo?.id ?? null;
                return {
                    assigned_telecaller: assignedName || (assignedToId != null ? apiAssignedName || 'Assigned' : 'Unassigned'),
                    assigned_to: assignedName || (assignedToId != null ? apiAssignedName || 'Assigned' : 'Unassigned'),
                    assignedToName: apiAssignedName || assignedName,
                    assignedToId,
                    assigned_to_role: assignee.role || item?.assignedToRole || item?.assigned_role || '',
                    assigned_role: assignee.role || item?.assignedToRole || item?.assigned_role || '',
                    assigned_to_id: assignedToId,
                };
            })(),
            assigned_by: capitalizeFLetter(item?.assignedByName || item?.createdByName || ''),
            assigned_by_role: item?.assignedByRole || item?.assignerRole || '',
            created_by_id: item?.createdById ?? item?.created_by_id ?? null,
            status: state.activeTab,
            stage:
                item?.admissionStage ||
                capitalizeFLetter(item?.status?.status) ||
                (typeof item?.status === 'string' ? capitalizeFLetter(item?.status) : '') ||
                'New',
            follow_up_status: item?.followUpStatus || null,
            last_call_notes: item?.remarks || '',
            academicYear: item?.academicYear || '',
        }));

        const meta = res?.meta || {};
        setState({
            followups: data,
            totalRecords: meta.total || 0,
            currentPage: meta.page || 1,
        });
    };

    const getContactList = async (page = 1) => {
        try {
            setState({ isLoading: true });
            const res = await Models.contacts.list(page, bodyData(true));
            tableData(res);
            setState({ isLoading: false });
        } catch (error) {
            setState({ isLoading: false });
            console.log('getContactList error:', error);
            Failure('Failed to load follow-ups');
        }
    };

    const getContactCounts = async () => {
        try {
            const res: any = await Models.contacts.counts(bodyData(false));
            const data = res?.data || {};
            const overdue = Number(
                data.overdueFollowUps ?? data.overdue_followups ?? data.overdue ?? 0
            );
            const due_today = Number(
                data.dueTodayFollowUps ??
                data.due_today_followups ??
                data.dueToday ??
                data.due_today ??
                0
            );
            const upcoming = Number(
                data.upcomingFollowUps ?? data.upcoming_followups ?? data.upcoming ?? 0
            );
            const retry = Number(
                data.retryFollowUps ??
                data.retry_followups ??
                data.retryNewFollowUps ??
                data.retry_new_followups ??
                data.retryNewCalls ??
                data.retry_new_calls ??
                data.retryCalls ??
                data.newCalls ??
                data.retryNew ??
                data.retry_new ??
                data.retry ??
                data.new ??
                0
            );
            const completed = Number(
                data.completedFollowUps ??
                data.completed_followups ??
                data.completedTasks ??
                data.completed ??
                0
            );
            const all = Number(
                data.allFollowUps ??
                data.all_followups ??
                data.allFollowUp ??
                data.totalFollowUps ??
                data.all ??
                overdue + due_today + upcoming + retry + completed
            );
            setState({
                tabCounts: {
                    all,
                    overdue,
                    due_today,
                    upcoming,
                    retry_new: retry,
                    completed,
                },
            });
        } catch (error) {
            console.log('getContactCounts error:', error);
        }
    };

    // ── 5. View Contact Details, Create & Update (matching all_contacts) ──────
    const handleViewContact = async (rowOrContact: any, initialTab: ContactDetailTab = 'overview') => {
        const contactId = rowOrContact?.contact_id ?? rowOrContact?.id;
        setState({
            actionRow: rowOrContact?.contact_id ? rowOrContact : state.actionRow,
            isOpenViewDetails: true,
            detailsInitialTab: initialTab,
            openRowMenuId: null,
            rowMenuPos: null,
            viewingContact: rowOrContact?.allData || rowOrContact,
        });

        if (!contactId) return;
        try {
            const res: any = await Models.contacts.details(contactId);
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
                marksPercentage: d.marksPercentage || '',
                marks_12th: d.twelfthPercentage || d.marksPercentage || '',
                tenthPercentage: d.tenthPercentage || '',
                twelfthPercentage: d.twelfthPercentage || '',
                cutoffScore: d.cutoffScore || '',
                admissionEntryType: d.admissionEntryType || '',
                resultPending: Boolean(d.resultPending),
                passingYear: d.passingYear || '',
                institution: d.interestedInstitution || '',
                interestedInstitution: d.interestedInstitution || '',
                interestedInstitutionId: d.interestedInstitutionId ?? null,
                target_course: d.interestedCourse || '',
                interestedCourse: d.interestedCourse || '',
                interestedCourseId: d.interestedCourseId ?? null,
                specialization: d.interestedSpecialization || '',
                interestedSpecialization: d.interestedSpecialization || '',
                interestedSpecializationId: d.interestedSpecializationId ?? null,
                lead_source: d.enquirySource || '',
                enquirySource: d.enquirySource || '',
                enquirySourceId: d.enquirySourceId ?? null,
                refSourceType: d.refSourceType || '',
                refSourceTypeId: d.refSourceTypeId ?? null,
                referenceName: d.referenceName || '',
                referenceMobile: d.referenceMobile || '',
                referenceNotes: d.referenceNotes || '',
                stage: d.admissionStage || '',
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
                counsellingStatus: d.counsellingStatus ?? null,
                counsellingRemark: d.counsellingRemark ?? null,
                counsellingFollowUpDate: d.counsellingFollowUpDate ?? null,
                counsellingFollowUpTime: d.counsellingFollowUpTime ?? null,
                referredByStaffName: d.referredByStaffName ?? null,
                referralReason: d.referralReason ?? null,
                upcomingCounsellingAppointment: d.upcomingCounsellingAppointment ?? null,
                remarks: d.remarks ?? null,
                dob: d.dob || null,
                gender: d.gender || '',
                address: d.address || '',
                academicYear: d.academicYear || '',
                applicationNo: d.applicationNumber || '',
                hostel: d.hostelRequired ?? '',
                transport: d.transportRequired ?? '',
                scholarship: d.scholarshipInterested ?? '',
                admissionNotes: d.admissionNotes || '',
                callOutcome: d.callOutcome ?? null,
                callAttempts: d.callAttempts ?? 0,
                successfulContacts: d.successfulContacts ?? 0,
                documents: Array.isArray(d.documents) ? d.documents : [],
                createdAt: d.createdAt || '',
            };
            setState({ viewingContact: detailedContact });
        } catch (error) {
            console.log('handleViewContact error:', error);
        }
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
            (contact.assignedToId ? `Staff #${contact.assignedToId}` : '');
        const dash = (v: any) => (v && v !== '—' && v !== '-' ? String(v) : undefined);

        return {
            id: contact.id ?? contact.contact_id,
            studentName: dash(contact.student_name || contact.studentName) || 'Student',
            recordNumber: dash(contact.record_number || contact.enquiry_id || contact.enquiryId),
            academicYear: dash(contact.academicYear) || getActiveAcademicYearLabel() || 'AY 2027–28',
            statusBadge: dash(contact.outreach_status || contact.callOutcome || contact.outcome) || 'New',
            admissionStage: dash(contact.admissionStage || contact.stage),
            admissionStageId: contact.admissionStageId ?? null,
            resultPending: Boolean(contact.resultPending),
            assignedOwner: dash(assigned),
            assignedToId: contact.assignedToId ?? contact.assigned_to_id ?? null,
            assignedToRole: contact.assignedToRole || contact.assigned_role || null,
            followUpOwner: dash(assigned),
            assignedDate: dash(contact.assigned_date || contact.assignedDate),
            assignedDateTime: dash(contact.assignedDateTime),
            createdDate: dash(contact.created_at) || (contact.createdAt ? moment(contact.createdAt).format('DD/MM/YYYY') : undefined),
            mobile: dash(contact.phone_number || contact.mobile || contact.contact_number),
            email: dash(contact.email),
            city: dash(cityStr),
            cityId,
            dob: contact.dob ?? null,
            gender: dash(contact.gender),
            parentName: dash(contact.parent_name || contact.parentName),
            parentRelation: dash(contact.parentRelation),
            parentMobile: dash(contact.parent_phone || contact.parentMobile),
            address: dash(contact.address),
            qualification: dash(contact.qualification || contact.currentQualification),
            qualificationId: contact.currentQualificationId ?? contact.qualificationId ?? null,
            educationLevel: dash(contact.educationLevel),
            twelfthPercentage: dash(contact.twelfthPercentage || contact.marks_12th),
            marksPercentage: dash(contact.marksPercentage),
            cutoffScore: dash(contact.cutoffScore),
            admissionEntryType: dash(contact.admissionEntryType),
            resultMarks: dash(contact.marks_12th || contact.marksPercentage),
            batch: dash(contact.passingYear),
            school: dash(contact.schoolOrCollege || contact.school),
            board: dash(contact.boardOrUniversity || contact.board),
            stream: dash(contact.streamOrDegree || contact.stream),
            majorGroup: dash(extractMajorGroup(contact).name),
            majorGroupId: extractMajorGroup(contact).id,
            marks10th: dash(contact.tenthPercentage),
            schoolType: dash(extractSchoolType(contact).name),
            schoolTypeId: extractSchoolType(contact).id,
            institution: dash(contact.institution || contact.interestedInstitution),
            institutionId: contact.interestedInstitutionId ?? null,
            course: dash(contact.target_course || contact.interestedCourse),
            courseId: contact.interestedCourseId ?? null,
            specialization: dash(contact.specialization || contact.interestedSpecialization),
            // specializationId: contact.interestedSpecializationId ?? null,
            applicationNo: dash(contact.applicationNo || contact.applicationNumber),
            hostel: contact.hostel,
            transport: contact.transport,
            scholarship: contact.scholarship,
            admissionNotes: dash(contact.admissionNotes),
            callsAttempted: contact.callAttempts ?? contact.callsAttempted ?? contact.attempts ?? 0,
            callsConnected:
                contact.successfulContacts ?? contact.callsConnected ?? contact.connections ?? 0,
            lastOutcome: dash(contact.callOutcome || contact.outreach_status || contact.outcome),
            nextAction: dash(contact.nextActionText || contact.next_action),
            remarks: contact.remarks ?? contact.last_call_notes ?? null,
            followUpStatus: contact.followUpStatus ?? contact.follow_up_status ?? null,
            nextFollowUpDate:
                contact.nextFollowUpDate ||
                contact.follow_up_date ||
                contact.next_followup ||
                contact.scheduled_date ||
                null,
            nextFollowUpTime:
                contact.nextFollowUpTime ||
                contact.next_follow_up_time ||
                contact.scheduled_time ||
                null,
            counsellingStatus: contact.counsellingStatus ?? null,
            counsellingRemark: contact.counsellingRemark ?? null,
            counsellingFollowUpDate: contact.counsellingFollowUpDate ?? null,
            counsellingFollowUpTime: contact.counsellingFollowUpTime ?? null,
            referredByStaffName: contact.referredByStaffName ?? null,
            referralReason: contact.referralReason ?? null,
            upcomingCounsellingAppointment: contact.upcomingCounsellingAppointment ?? null,
            referenceType: dash(contact.refSourceType || contact.enquirySource),
            referrerName: dash(contact.referenceName),
            referrerContact: dash(contact.referenceMobile),
            referenceNotes: dash(contact.referenceNotes),
            documents: Array.isArray(contact.documents) ? contact.documents : undefined,
        };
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
            academicYearId: payload.academicYearId ?? getActiveAcademicYearId(),
            academicYear: payload.academicYear || getActiveAcademicYearLabel() || null,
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
            if (!isSiblingConflictError(error)) {
                Failure(typeof error === 'string' ? error : error?.message || 'Failed to create contact');
            }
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
            if (!isSiblingConflictError(error)) {
                Failure(typeof error === 'string' ? error : error?.message || 'Failed to update contact');
            }
            throw error;
        }
    };

    const handleEditContact = () => {
        const target = state.viewingContact || state.actionRow?.allData || state.actionRow;
        if (!target?.id) {
            Failure('Contact not found');
            return;
        }
        setState({
            editingContact: target,
            isOpenAddContact: true,
        });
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
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD/MM/YYYY') : '…'} – ${state.to_date ? moment(state.to_date).format('DD/MM/YYYY') : '…'
            }`
            : `Period: ${state.datePeriod}`;

    const clearCustomDates = () => {
        setState({ from_date: null, to_date: null, datePeriod: 'All', currentPage: 1 });
    };

    const handleResetAllFilters = () => {
        setState({
            search: '',
            institutionFilter: null,
            outcomeFilter: null,
            roleFilter: ROLE_OPTIONS[0],
            telecallerFilter: null,
            dataScope: 'team',
            recordType: 'All',
            datePeriod: 'All',
            from_date: null,
            to_date: null,
            currentPage: 1,
        });
        loadTelecallerList(ROLE_OPTIONS[0].value);
    };

    const handleWhatsApp = (row: FollowUpRecord) => {
        navigateToContactChat(router, '/apps/chat', row, row.contact_number);
    };

    const handleSendEmail = (row: FollowUpRecord) => {
        requestSendEmail({
            contact: row,
            send: (email) => {
                navigateToContactEmail(router, '/email', email);
            },
            onUpdated: () => getContactList(state.currentPage || 1),
        });
    };

    const openCallUpdate = (row: FollowUpRecord) =>
        setState({ actionRow: row, isOpenCallUpdate: true, openRowMenuId: null, rowMenuPos: null });

    const openViewDetails = (row: FollowUpRecord) => handleViewContact(row, 'overview');

    const rescheduleStaffOptions = useMemo(
        () => state.telecallerOptions.filter((o: SelectOption) => String(o.value) !== 'All Telecallers'),
        [state.telecallerOptions]
    );

    const openReschedule = (row: FollowUpRecord) => {
        const matchedStaff =
            rescheduleStaffOptions.find(
                (s: SelectOption) =>
                    (row.assigned_to_id != null && String(s.value) === String(row.assigned_to_id)) ||
                    String(s.label).toLowerCase() === String(row.assigned_telecaller || '').toLowerCase()
            ) || null;
        setState({
            actionRow: row,
            isOpenReschedule: true,
            openRowMenuId: null,
            rowMenuPos: null,
            rescheduleDate: row.scheduled_date
                ? moment(row.scheduled_date).toDate()
                : moment().add(1, 'day').toDate(),
            rescheduleTime: row.scheduled_time || '04:00 PM',
            rescheduleStaff: matchedStaff,
            rescheduleNote: '',
        });
    };

    const submitReschedule = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!state.actionRow) return;
        if (!state.rescheduleDate) {
            Failure('Please select a new date');
            return;
        }
        const contactId = state.actionRow.contact_id || state.actionRow.id;
        if (!contactId) {
            Failure('Contact id not found');
            return;
        }

        try {
            setState({ isSubmittingReschedule: true });
            const next_follow_up_date = moment(state.rescheduleDate).format('YYYY-MM-DD');
            const next_follow_up_time = state.rescheduleTime?.trim() || '04:00 PM';
            const body: Record<string, any> = {
                next_follow_up_date,
                next_follow_up_time,
                follow_up_status: 'Scheduled',
            };
            if (state.rescheduleNote?.trim()) {
                body.next_action_text = state.rescheduleNote.trim();
            }
            if (state.rescheduleStaff?.value) {
                body.assignedToId = Number(state.rescheduleStaff.value) || state.rescheduleStaff.value;
            }

            await Models.contacts.update(body, contactId);
            setState({
                isSubmittingReschedule: false,
                isOpenReschedule: false,
                actionRow: null,
            });
            Success('Follow-up updated');
            await getContactList(state.currentPage || 1);
            await getContactCounts();
        } catch (error: any) {
            setState({ isSubmittingReschedule: false });
            console.log('submitReschedule error:', error);
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to update follow-up'
            );
        }
    };

    const completeFollowUp = async (row: FollowUpRecord) => {
        const contactId = row.contact_id || row.id;
        if (!contactId) {
            Failure('Contact id not found');
            return;
        }
        if (String(row.follow_up_status || '').toLowerCase() === 'completed') return;

        try {
            setState({ completingFollowUpId: row.id });
            await Models.contacts.update(
                {
                    follow_up_status: 'Completed',
                    followUpStatus: 'Completed',
                },
                contactId
            );
            setState({ completingFollowUpId: null });
            Success('Follow-up marked as completed');
            await getContactList(state.currentPage || 1);
            await getContactCounts();
        } catch (error: any) {
            setState({ completingFollowUpId: null });
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to mark follow-up completed'
            );
        }
    };

    const requestCompleteFollowUp = (row: FollowUpRecord) => {
        if (String(row.follow_up_status || '').toLowerCase() === 'completed') return;
        confirmAction({
            title: 'Mark follow-up as completed?',
            text: `Complete the follow-up for ${row.student_name || 'this contact'}?`,
            confirmButtonText: 'Complete',
            cancelButtonText: 'Cancel',
            onConfirm: () => {
                void completeFollowUp(row);
            },
        });
    };

    const columns = [
        {
            accessor: 'record_number',
            title: 'Record Number',
            render: (row: FollowUpRecord) => (
                <button
                    type="button"
                    className="record-number text-left hover:underline"
                    onClick={() => openViewDetails(row)}
                >
                    {row.record_number}
                </button>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student',
            render: (row: FollowUpRecord) => (
                <button type="button" className="text-left" onClick={() => openViewDetails(row)}>
                    <span className="body-text font-semibold text-primary hover:text-green">
                        {row.student_name}
                    </span>
                </button>
            ),
        },
        {
            accessor: 'contact_number',
            title: 'Mobile',
            noWrap: true,
            render: (row: FollowUpRecord) => (
                <span className="body-text font-semibold text-primary">{formatPhone(row.contact_number)}</span>
            ),
        },
        {
            accessor: 'city',
            title: 'City',
            render: (row: FollowUpRecord) => (
                <span className="body-text font-medium text-primary">{row.city || '—'}</span>
            ),
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            render: (row: FollowUpRecord) => (
                <div className="flex max-w-[200px] flex-col">
                    {/* <span className="body-text truncate font-semibold text-primary">{row.institution}</span> */}
                    <span className="body-text truncate text-primary" title={row.target_course}>{row.target_course || '—'}</span>
                </div>
            ),
        },
        {
            accessor: 'outcome',
            title: 'Last Call',
            render: (row: FollowUpRecord) => (
                <div className="flex flex-col">
                    <span className={`body-text font-semibold ${OUTCOME_COLOR[row.outcome] || 'text-primary'}`}>
                        {row.outcome}
                    </span>
                    <span className="body-sub-text mt-0.5 text-secondary">
                        Attempts: {row.attempts} · Connected: {row.connections}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'scheduled_date',
            title: 'Scheduled Follow-up',
            render: (row: FollowUpRecord) => {
                const hasDate = Boolean(row.scheduled_date) && moment(row.scheduled_date).isValid();
                const status = row.follow_up_status || (hasDate ? 'Scheduled' : 'Not scheduled');
                return (
                    <div className="flex flex-col">
                        <span
                            className={`body-sub-text inline-flex w-fit rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                                status
                            )}`}
                        >
                            {status}
                        </span>
                        {hasDate && (
                            <span className="body-sub-text mt-0.5 font-mono font-medium text-secondary">
                                {formatDisplayDate(row.scheduled_date)}
                                {/* {row.scheduled_time ? ` · ${row.scheduled_time}` : ''} */}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            accessor: 'assigned_telecaller',
            title: 'Assigned To',
            render: (row: FollowUpRecord) => (
                <AssignedToCell row={row} />
            ),
        },
        {
            accessor: 'assigned_by',
            title: 'Assigned By',
            render: (row: FollowUpRecord) => <AssignedByCell row={row} />,
        },
        {
            accessor: 'stage',
            title: 'Stage',
            render: (row: FollowUpRecord) => {
                const statusStr = row.stage || 'New';
                const cls = getStageBadgeClass(String(statusStr));
                return (
                    <span className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${cls}`}>
                        {statusStr}
                    </span>
                );
            },
        },
        {
            accessor: 'complete_follow_up',
            title: 'Complete Follow-up',
            render: (row: FollowUpRecord) => {
                const completed = String(row.follow_up_status || '').toLowerCase() === 'completed';
                const saving = state.completingFollowUpId === row.id;
                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            className={`btn-sm-outline inline-flex items-center gap-1.5 ${
                                completed ? '!border-emerald-200 !bg-emerald-50 !text-emerald-700' : ''
                            }`}
                            disabled={completed || saving}
                            onClick={() => requestCompleteFollowUp(row)}
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{completed ? 'Completed' : saving ? 'Saving…' : 'Complete'}</span>
                        </button>
                    </div>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: FollowUpRecord) => {
                const menuOpen = state.openRowMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* <button type="button" className="btn-sm-green" onClick={() => openCallUpdate(row)}>
                            <PhoneCall className="h-3.5 w-3.5" />
                            <span>Call &amp; Update</span>
                        </button> */}
                        <button type="button" className="btn-sm-outline" onClick={() => openViewDetails(row)}>
                            <span> Update & View </span>
                        </button>
                        <button
                            type="button"
                            className="btn-icon"
                            aria-label="More actions"
                            onClick={(e) => {
                                if (menuOpen) {
                                    setState({ openRowMenuId: null, rowMenuPos: null });
                                    return;
                                }
                                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                                const menuHeight = 140;
                                const openUp = rect.bottom + menuHeight > window.innerHeight - 12;
                                setState({
                                    openRowMenuId: row.id,
                                    rowMenuPos: {
                                        top: openUp ? rect.top - 6 : rect.bottom + 6,
                                        left: Math.max(8, rect.right - 192),
                                        openUp,
                                    },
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
        ? state.followups.find((r) => r.id === state.openRowMenuId) || null
        : null;

    const rowActionsMenu =
        typeof window !== 'undefined' && menuRow && state.rowMenuPos
            ? ReactDOM.createPortal(
                <>
                    <button
                        type="button"
                        className="fixed inset-0 z-[90] cursor-default"
                        aria-label="Close row menu"
                        onClick={() => setState({ openRowMenuId: null, rowMenuPos: null })}
                    />
                    <div
                        className="fixed z-[100] w-48 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
                        style={{
                            top: state.rowMenuPos.openUp ? undefined : state.rowMenuPos.top,
                            bottom: state.rowMenuPos.openUp
                                ? window.innerHeight - state.rowMenuPos.top
                                : undefined,
                            left: state.rowMenuPos.left,
                        }}
                    >
                        {/* <button
                            type="button"
                            className="btn-menu-item"
                            onClick={() => openReschedule(menuRow)}
                        >
                            <Calendar />
                            <span>Schedule Follow-up</span>
                        </button> */}
                        <button
                            type="button"
                            className="btn-menu-item"
                            onClick={() => {
                                setState({ openRowMenuId: null, rowMenuPos: null });
                                handleWhatsApp(menuRow);
                            }}
                        >
                            <MessageCircle />
                            <span>WhatsApp Chat</span>
                        </button>
                        <button
                            type="button"
                            className="btn-menu-item"
                            onClick={() => {
                                setState({ openRowMenuId: null, rowMenuPos: null });
                                handleSendEmail(menuRow);
                            }}
                        >
                            <Mail />
                            <span>Send Email</span>
                        </button>
                    </div>
                </>,
                document.body
            )
            : null;

    return (
        <div className="main-page">
            <Head>
                <title>Scheduled Follow-ups - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* Header — title | stats + Add Contact */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between flex-wrap">
                <div>
                    <h1 className="page-title">Scheduled Follow-ups</h1>
                    <p className="page-subtitle">Calling &amp; callback queue · AY 2026–27</p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    {/* <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium text-gray-700">
                        <span>
                            Overdue:{' '}
                            <span className="font-bold text-red-600">{state.tabCounts.overdue}</span>
                        </span>
                        <span>
                            Due Today:{' '}
                            <span className="font-bold text-amber-700">{state.tabCounts.due_today}</span>
                        </span>
                        <span>
                            Upcoming:{' '}
                            <span className="font-bold text-emerald-700">{state.tabCounts.upcoming}</span>
                        </span>
                    </div> */}
                    <button
                        type="button"
                        className="btn-action-solid"
                        onClick={() => setState({ editingContact: null, isOpenAddContact: true })}
                    >
                        <Plus />
                        <span>Add Contact</span>
                    </button>
                </div>
            </div>

            {/* Tabs — outside filter card (3rd image layout) */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="contacts-category-tabs">
                    {TAB_META.map((tab) => {
                        const isActive = state.activeTab === tab.key;
                        const count = state.tabCounts[tab.key] ?? 0;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                className={`contacts-category-tab ${isActive ? 'is-active' : ''}`}
                                onClick={() => setState({ activeTab: tab.key, currentPage: 1 })}
                            >
                                <span>{tab.label}</span>
                                <span
                                    className={`contacts-category-tab__count ${isActive && tab.countClass ? tab.countClass : ''
                                        }`}
                                >
                                    {count}
                                </span>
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
            </div>

            {/* Filters card */}
            <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                <div
                    className={`contacts-filters__row items-center ${
                        state.dataScope === 'team'
                            ? 'contacts-filters__row--5'
                            : 'contacts-filters__row--3'
                    }`}
                >
                    <TextInput
                        value={state.search}
                        onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                        placeholder="Search name or mobile..."
                        bgColor="#f7f9f7"
                        icon={<Search />}
                        className="!font-medium"
                    />
                    <CustomSelect
                        options={state.institutionOptions}
                        value={state.institutionFilter || state.institutionOptions[0] || null}
                        onChange={(opt) =>
                            setState({
                                institutionFilter: opt || null,
                                currentPage: 1,
                            })
                        }
                        loadMore={loadMoreInstitutionList}
                        loading={state.institutionLoading}
                        placeholder="All Institutions"
                        isClearable={false}
                        isSearchable
                        bgColor="#f7f9f7"
                    />
                    <CustomSelect
                        options={state.outcomeOptions}
                        value={state.outcomeFilter || state.outcomeOptions[0] || null}
                        onChange={(opt) =>
                            setState({
                                outcomeFilter: opt || null,
                                currentPage: 1,
                            })
                        }
                        loadMore={loadMoreOutcomeList}
                        loading={state.outcomeLoading}
                        placeholder="All Outcomes"
                        isClearable={false}
                        isSearchable
                        bgColor="#f7f9f7"
                    />
                    {state.dataScope === 'team' && (
                        <>
                            <CustomSelect
                                options={ROLE_OPTIONS}
                                value={state.roleFilter}
                                onChange={(opt) => {
                                    const nextRole = opt
                                        ? { value: String(opt.value), label: String(opt.label || '') }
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
                                value={state.telecallerFilter || state.telecallerOptions[0] || null}
                                onChange={(opt) =>
                                    setState({
                                        telecallerFilter:
                                            opt?.value === 'All Telecallers' ? null : opt || null,
                                        currentPage: 1,
                                    })
                                }
                                loadMore={loadMoreTelecallerList}
                                loading={state.telecallerLoading}
                                placeholder="Select users"
                                isClearable={false}
                                isSearchable
                                bgColor="#f7f9f7"
                            />
                        </>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="contacts-period" style={{ backgroundColor: '#F1F5F3' }}>
                            {PERIOD_OPTIONS.map((period) => (
                                <button
                                    key={period}
                                    type="button"
                                    onClick={() => handlePeriodChange(period)}
                                    className={`contacts-period__btn ${state.datePeriod === period ? 'is-active' : ''
                                        }`}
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
                                                state.to_date &&
                                                    date &&
                                                    moment(state.to_date).isBefore(date)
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
                                <span className="contacts-custom-range__sep">to</span>
                                <DatePicker
                                    selected={state.to_date}
                                    onChange={(date: Date | null) =>
                                        setState({ to_date: date, currentPage: 1 })
                                    }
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
                                className={`contacts-period__btn ${state.recordType === type ? 'is-active' : ''
                                    }`}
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

                {(state.search.trim() ||
                    (state.institutionFilter?.value &&
                        state.institutionFilter.value !== 'All Institutions') ||
                    (state.outcomeFilter?.value && state.outcomeFilter.value !== 'All Outcomes') ||
                    (state.dataScope === 'team' &&
                        state.roleFilter?.value &&
                        state.roleFilter.value !== ROLE_OPTIONS[0].value) ||
                    (state.dataScope === 'team' &&
                        state.telecallerFilter?.value &&
                        state.telecallerFilter.value !== 'All Telecallers') ||
                    state.recordType !== 'All' ||
                    state.datePeriod !== 'All') && (
                        <div className="contacts-filters__active">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            {state.search.trim() && (
                                <span className="filter-chip">
                                    Search: &ldquo;{state.search.trim()}&rdquo;
                                    <button type="button" onClick={() => setState({ search: '', currentPage: 1 })}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.institutionFilter?.value &&
                                state.institutionFilter.value !== 'All Institutions' && (
                                    <span className="filter-chip">
                                        Institution: {state.institutionFilter.label}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({ institutionFilter: null, currentPage: 1 })
                                            }
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                )}
                            {state.outcomeFilter?.value && state.outcomeFilter.value !== 'All Outcomes' && (
                                <span className="filter-chip">
                                    Outcome: {state.outcomeFilter.label}
                                    <button
                                        type="button"
                                        onClick={() => setState({ outcomeFilter: null, currentPage: 1 })}
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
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
                            {state.dataScope === 'team' &&
                                state.telecallerFilter?.value &&
                                state.telecallerFilter.value !== 'All Telecallers' && (
                                    <span className="filter-chip">
                                        User: {state.telecallerFilter.label}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({ telecallerFilter: null, currentPage: 1 })
                                            }
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                )}
                            {state.recordType !== 'All' && (
                                <span className="filter-chip">
                                    Type: {state.recordType}
                                    <button
                                        type="button"
                                        onClick={() => setState({ recordType: 'All', currentPage: 1 })}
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
                                className="contacts-filters__clear"
                                onClick={handleResetAllFilters}
                            >
                                Clear all
                            </button>
                        </div>
                    )}
            </div>

            {/* Table */}
            <div
                className={`overview-panel contacts-data-table-wrap ${state.openRowMenuId ? 'is-menu-open' : ''
                    }`}
            >
                <DataTable
                    className="contacts-data-table table-responsive"
                    minHeight={240}
                    records={state.followups}
                    columns={columns as any}
                    fetching={state.isLoading}

                    withBorder={false}
                    highlightOnHover
                    noRecordsText="No data found"
                />

                <div className="contacts-data-table-footer">
                    <Pagination
                        totalPage={state.totalRecords}
                        pageSize={state.recordsPerPage}
                        currentPages={state.currentPage}
                        activeNumber={getContactList}
                        infoLabel="follow-ups"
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

            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false, editingContact: null })}
                editContact={state.editingContact}
                mode="admin"
                onSave={async (payload) => {
                    if (state.editingContact?.id) {
                        await handleUpdateContact(state.editingContact.id, payload);
                    } else {
                        await handleCreateContact(payload);
                    }
                    setState({ isOpenAddContact: false, editingContact: null });
                }}
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={() => setState({ isOpenCallUpdate: false, actionRow: null })}
                contactId={state.actionRow?.contact_id || state.actionRow?.id}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                mobile={state.actionRow?.contact_number}
                qualification={state.actionRow?.qualification}
                qualificationId={state.actionRow?.qualificationId}
                statusBadge={state.actionRow?.outcome || 'New'}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                course={state.actionRow?.target_course}
                city={state.actionRow?.city}
                callsAttempted={state.actionRow?.attempts}
                callsConnected={state.actionRow?.connections}
                scheduledAt={
                    state.actionRow?.scheduled_date
                        ? formatDisplayDate(state.actionRow.scheduled_date)
                        : undefined
                }
                onContactUpdated={async () => {
                    await getContactList(state.currentPage || 1);
                    await getContactCounts();
                }}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() =>
                    setState({ isOpenViewDetails: false, actionRow: null, viewingContact: null })
                }
                contact={mapContactToSidebar(state.viewingContact)}
                initialTab={state.detailsInitialTab}
                mode="admin"
                onEditContact={handleEditContact}
                onContactUpdated={async () => {
                    await getContactList(state.currentPage || 1);
                    await getContactCounts();
                    if (state.viewingContact?.id) {
                        await handleViewContact({ id: state.viewingContact.id }, state.detailsInitialTab);
                    }
                }}
            />

            {/* Reschedule / Reassign modal */}
            <Modal
                open={state.isOpenReschedule}
                close={() => setState({ isOpenReschedule: false, actionRow: null })}
                maxWidth="max-w-lg"
                addHeader={
                    <div className="py-1">
                        <div className="section-title !text-[16px]">Reschedule / Reassign Callback Task</div>
                        <p className="page-subtitle !mt-0.5">
                            {state.actionRow?.student_name || 'Student'} · Updates active slot without
                            duplicating tasks
                        </p>
                    </div>
                }
                renderComponent={() => (
                    <form onSubmit={submitReschedule} className="space-y-4" noValidate>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="field-label">
                                    New Date <span className="text-red-500">*</span>
                                </label>
                                <div className="contacts-custom-range !w-full !justify-between">
                                    <DatePicker
                                        selected={state.rescheduleDate}
                                        onChange={(date: Date | null) => setState({ rescheduleDate: date })}
                                        dateFormat="dd/MM/yyyy"
                                        customInput={<RangeDateButton date={state.rescheduleDate} />}
                                        wrapperClassName="!w-auto"
                                        shouldCloseOnSelect
                                        portalId="root-portal"
                                        popperClassName="z-[9999]"
                                    />
                                </div>
                            </div>
                            <div>
                                <TextInput
                                    title="Preferred Time"
                                    required
                                    value={state.rescheduleTime}
                                    onChange={(v: string) => setState({ rescheduleTime: v })}
                                    placeholder="04:00 PM"
                                    bgColor="#ffffff"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="field-label">Responsible Staff for Callback Task</label>
                            <CustomSelect
                                options={rescheduleStaffOptions}
                                value={state.rescheduleStaff}
                                onChange={(opt) =>
                                    setState({
                                        rescheduleStaff: opt || null,
                                    })
                                }
                                loadMore={loadMoreTelecallerList}
                                loading={state.telecallerLoading}
                                placeholder="Select Telecaller"
                                isClearable
                                isSearchable
                                bgColor="#ffffff"
                            />
                            <p className="mt-1.5 text-[12px] font-medium text-gray-500">
                                Reassigns only this callback task while keeping original contact ownership
                                intact.
                            </p>
                        </div>

                        <TextArea
                            title="Reason / Note (optional)"
                            value={state.rescheduleNote}
                            onChange={(v: string) => setState({ rescheduleNote: v })}
                            placeholder="e.g. Parent available after 4 PM"
                            rows={3}
                        />

                        <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
                            <button
                                type="button"
                                className="btn-action-outline !py-2 !text-[13px]"
                                onClick={() => setState({ isOpenReschedule: false, actionRow: null })}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="btn-action-solid !py-2 !text-[13px]"
                                disabled={state.isSubmittingReschedule}
                            >
                                {state.isSubmittingReschedule ? 'Updating...' : 'Update Follow-up'}
                            </button>
                        </div>
                    </form>
                )}
            />
        </div>
    );
};

export default PrivateRouter(FollowUpsPage);
