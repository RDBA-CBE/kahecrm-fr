import React, { useEffect, useMemo, useRef } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    Plus,
    Users,
    UserCheck,
    Search,
    Calendar,
    MoreHorizontal,
    Eye,
    MessageCircle,
    Mail,
    X,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import DatePicker from 'react-datepicker';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import { requestSendEmail } from '@/components/KAHE/MissingEmailPopup';
import { navigateToContactChat, navigateToContactEmail } from '@/utils/contactCommunication.utils';
import AssignContactsModal from '@/components/KAHE/AssignContactsModal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { AssignedByCell, AssignedToCell } from '@/components/KAHE/AssignmentTableCells';
import TableRowActionsMenu, {
    getTableRowMenuPosition,
    type RowMenuPosition,
} from '@/components/KAHE/TableRowActionsMenu';
import Models from '@/imports/models.import';
import {
    capitalizeFLetter,
    confirmAction,
    Failure,
    getActiveAcademicYearId,
    getActiveAcademicYearLabel,
    getFollowUpBadgeClass,
    getStageBadgeClass,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import { isSiblingConflictError } from '@/utils/siblingConflict.utils';
import { buildAcademicContactFields, extractMajorGroup, extractSchoolType } from '@/utils/academicContact.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type AssignmentCategory = 'all' | 'newly_imported' | 'unassigned' | 'assigned_today' | 'all_assigned';
type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';

export interface StaffSummary {
    id: string;
    name: string;
    desk: string;
    total: number;
    today: number;
    notContacted: number;
    overdue: number;
}

export interface AssignmentContact {
    id: string;
    student_name: string;
    record_number: string;
    phone_number: string;
    email?: string;
    city: string;
    institution: string;
    target_course: string;
    assignment_status: 'Assigned' | 'Unassigned';
    assigned_to: string;
    assigned_to_id?: string | number | null;
    assigned_by: string;
    assigned_by_role?: string;
    created_by_id?: string | number | null;
    assigned_role?: string;
    assignment_date: string;
    stage: string;
    newly_imported?: boolean;
    assigned_today?: boolean;
    [key: string]: any;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const ROLE_OPTIONS = [
    { value: 'all', label: 'All Users' },
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

const BULK_ROLE_OPTIONS = [
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

const DataType = [
    { key: 'team', label: 'Team' },
    { key: 'own', label: 'Own' },
] as const;

const RecordType = ['All', 'Created', 'Assigned'] as const;

const SELECT_USER_VALUE = 'Select User';
const SELECT_USER_OPTION = { value: SELECT_USER_VALUE, label: 'Select User' };

const isSelectUserValue = (value: unknown) =>
    String(value) === SELECT_USER_VALUE ||
    String(value) === 'All Staff' ||
    String(value) === 'All Telecallers';

const CATEGORY_TABS: { key: AssignmentCategory; label: string }[] = [
    { key: 'all', label: 'All Contacts' },
    // { key: 'newly_imported', label: 'Newly Imported' },
    { key: 'unassigned', label: 'Unassigned' },
    { key: 'assigned_today', label: 'Assigned Today' },
    { key: 'all_assigned', label: 'All Assigned' },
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
        default:
            return { from: null, to: null };
    }
};

const formatRangeDate = (date: Date | null) => (date ? moment(date).format('DD/MM/YYYY') : 'DD/MM/YYYY');

const RangeDateButton = React.forwardRef<HTMLButtonElement, { date?: Date | null; onClick?: () => void }>(
    ({ onClick, date }, ref) => (
        <button type="button" ref={ref} onClick={onClick} className="btn-date">
            <span>{formatRangeDate(date ?? null)}</span>
            <Calendar />
        </button>
    )
);
RangeDateButton.displayName = 'RangeDateButton';

const mapStage = (status: string): string => {
    const s = String(status || '').toLowerCase();
    if (s.includes('counsel')) return 'Counselling';
    if (s.includes('interest')) return 'Interested';
    if (s.includes('contact')) return 'Contacted';
    if (s.includes('admit')) return 'Admitted';
    if (s.includes('appl')) return 'Applied';
    if (s) return capitalizeFLetter(status);
    return 'New';
};

const formatStaffLabel = (item: any) =>
    capitalizeFLetter(
        item?.name ||
        `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
        item?.username ||
        (item?.id != null ? `Staff #${item.id}` : '')
    );

const mapContactToSidebar = (contact: AssignmentContact | null): ContactDetailData | null => {
    if (!contact) return null;
    const institution =
        contact.institution && contact.institution !== '—' ? contact.institution : undefined;
    const course =
        contact.target_course && contact.target_course !== '—' ? contact.target_course : undefined;
    return {
        id: contact.id,
        studentName: contact.student_name,
        statusBadge: contact.stage,
        recordNumber: contact.record_number,
        assignedOwner: contact.assigned_to !== '—' ? contact.assigned_to : 'Unassigned',
        assignedToId: contact.assigned_to_id ?? null,
        assignedToRole: (contact as any).assigned_role || null,
        followUpOwner: contact.assigned_to !== '—' ? contact.assigned_to : 'Unassigned',
        owner: contact.assigned_to !== '—' ? contact.assigned_to : 'Unassigned',
        mobile: contact.phone_number,
        email: contact.email,
        city: contact.city,
        institution,
        schoolType: extractSchoolType(contact).name || extractSchoolType(contact.allData).name || undefined,
        schoolTypeId:
            extractSchoolType(contact).id ??
            extractSchoolType(contact.allData).id ??
            null,
        institutionId:
            contact.interestedInstitutionId ??
            contact.allData?.interestedInstitutionId ??
            null,
        course,
        courseId: contact.interestedCourseId ?? contact.allData?.interestedCourseId ?? null,
        assignedDate: contact.assignedDateTime
            ? moment(contact.assignedDateTime).format('DD/MM/YYYY')
            : contact.assignment_date || '—',
        assignedDateTime: contact.assignedDateTime || '',
    };
};

// =============================================================================
// PAGE
// =============================================================================

const AssignContactPage = () => {
    const router = useRouter();
    const activeYearLabel = getActiveAcademicYearLabel() || 'AY 2027–28';

    const [state, setState] = useSetState({
        selectedStaffCardId: null as string | null,
        activeCategory: 'all' as AssignmentCategory,
        dataScope: 'own' as 'own' | 'team',
        recordType: 'All' as (typeof RecordType)[number],
        search: '',
        roleFilter: ROLE_OPTIONS[0] as { value: string; label: string } | null,
        staffFilter: null as { value: string | number; label: string } | null,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        currentPage: 1,
        recordsPerPage: 10,
        selectedIds: [] as string[],
        bulkAssignRole: BULK_ROLE_OPTIONS[0] as { value: string; label: string },
        bulkAssignStaff: null as { value: string | number; label: string } | null,
        bulkStaffOptions: [SELECT_USER_OPTION] as {
            value: string | number;
            label: string;
        }[],
        bulkStaffPage: 1,
        bulkStaffHasNext: null as any,
        bulkStaffLoading: false,
        openRowMenuId: null as string | null,
        rowMenuPos: null as RowMenuPosition | null,
        reassignByRow: {} as Record<string, string | number>,
        isOpenAddContact: false,
        isOpenAssignContacts: false,
        isOpenViewDetails: false,
        detailContact: null as AssignmentContact | null,
        assignments: [] as AssignmentContact[],
        isLoading: false,
        totalRecords: 0,
        categoryCounts: {
            all: 0,
            newly_imported: 0,
            unassigned: 0,
            assigned_today: 0,
            all_assigned: 0,
        } as Record<AssignmentCategory, number>,
        telecallerOptions: [SELECT_USER_OPTION] as {
            value: string | number;
            label: string;
        }[],
        telecallerPage: 1,
        telecallerHasNext: null as any,
        telecallerLoading: false,
        isAssigning: false,
    });

    const debouncedSearch = useDebounce(state.search, 500);
    const prevDeps = useRef<string | null>(null);
    const isInitialLoad = useRef(true);

    const staffSelectOptions = state.telecallerOptions;
    const staffUserOptions = useMemo(
        () => staffSelectOptions.filter((o) => !isSelectUserValue(o.value)),
        [staffSelectOptions]
    );
    const reassignOptions = useMemo(
        () => [SELECT_USER_OPTION, ...staffUserOptions],
        [staffUserOptions]
    );
    const bulkUserOptions = useMemo(
        () => state.bulkStaffOptions.filter((o) => !isSelectUserValue(o.value)),
        [state.bulkStaffOptions]
    );
    const bulkAssignOptions = useMemo(
        () => [SELECT_USER_OPTION, ...bulkUserOptions],
        [bulkUserOptions]
    );

    const staffFilterValue =
        state.staffFilter && !isSelectUserValue(state.staffFilter.value)
            ? state.staffFilter
            : staffSelectOptions.find((o) => isSelectUserValue(o.value)) || SELECT_USER_OPTION;

    const deps = useMemo(
        () => ({
            search: debouncedSearch,
            activeCategory: state.activeCategory,
            dataScope: state.dataScope,
            recordType: state.recordType,
            roleFilter: state.roleFilter?.value,
            staffFilter: state.staffFilter?.value,
            datePeriod: state.datePeriod,
            from_date: state.from_date ? moment(state.from_date).format('YYYY-MM-DD') : null,
            to_date: state.to_date ? moment(state.to_date).format('YYYY-MM-DD') : null,
            recordsPerPage: state.recordsPerPage,
        }),
        [
            debouncedSearch,
            state.activeCategory,
            state.dataScope,
            state.recordType,
            state.roleFilter,
            state.staffFilter,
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
            // Filter/search/page-size changes reload page 1; page clicks call getContactList directly
            getContactList(1);
            getContactCounts();
        }
        prevDeps.current = currentDeps;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [deps]);

    useEffect(() => {
        loadTelecallerList();
        loadBulkStaffList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── API: staff dropdown (filtered by role) ───────────────────────────────
    const loadTelecallerList = async (role?: string | null) => {
        const roleValue = role ?? state.roleFilter?.value ?? null;
        if (!roleValue) {
            setState({
                telecallerOptions: [SELECT_USER_OPTION],
                telecallerPage: 1,
                telecallerHasNext: null,
                telecallerLoading: false,
                staffFilter: null,
            });
            return;
        }
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.user.userList(1, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts = [
                SELECT_USER_OPTION,
                ...(list || []).map((item: any) => ({
                    value: item?.id,
                    label: formatStaffLabel(item),
                })),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                telecallerOptions: opts,
                telecallerPage: 1,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
                staffFilter: null,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.log('loadTelecallerList error:', error);
        }
    };

    const loadMoreTelecallerList = async () => {
        if (!state.telecallerHasNext || state.telecallerLoading) return;
        const roleValue = state.roleFilter?.value;
        if (!roleValue) return;
        try {
            setState({ telecallerLoading: true });
            const nextPage = (state.telecallerPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts = (list || []).map((item: any) => ({
                value: item?.id,
                label: formatStaffLabel(item),
            }));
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

    const loadBulkStaffList = async (role?: string | null) => {
        const roleValue = role ?? state.bulkAssignRole?.value ?? BULK_ROLE_OPTIONS[0].value;
        try {
            setState({ bulkStaffLoading: true });
            const res: any = await Models.user.userList(1, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts = [
                SELECT_USER_OPTION,
                ...(list || []).map((item: any) => ({
                    value: item?.id,
                    label: formatStaffLabel(item),
                })),
            ];
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                bulkStaffOptions: opts,
                bulkStaffPage: 1,
                bulkStaffHasNext: hasNext,
                bulkStaffLoading: false,
                bulkAssignStaff: null,
            });
        } catch (error) {
            setState({ bulkStaffLoading: false });
            console.log('loadBulkStaffList error:', error);
        }
    };

    const loadMoreBulkStaffList = async () => {
        if (!state.bulkStaffHasNext || state.bulkStaffLoading) return;
        const roleValue = state.bulkAssignRole?.value;
        if (!roleValue) return;
        try {
            setState({ bulkStaffLoading: true });
            const nextPage = (state.bulkStaffPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: roleValue });
            const list = res?.data ?? res?.results ?? [];
            const opts = (list || []).map((item: any) => ({
                value: item?.id,
                label: formatStaffLabel(item),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                bulkStaffOptions: [...state.bulkStaffOptions, ...opts],
                bulkStaffPage: nextPage,
                bulkStaffHasNext: hasNext,
                bulkStaffLoading: false,
            });
        } catch (error) {
            setState({ bulkStaffLoading: false });
            console.log('loadMoreBulkStaffList error:', error);
        }
    };

    // ── Filter body (assignment page subset of all_contacts bodyData) ────────
    const bodyData = () => {
        const body: any = {
            page_size: state.recordsPerPage || 10,
            pagination: true,
            sort_field: 'enquiry_id',
            sort_dir: 'desc',
        };

        if (state.search?.trim()) {
            body.search = state.search.trim();
        }

        if (state.activeCategory && state.activeCategory !== 'all') {
            body.assignment_bucket = state.activeCategory;
        }

        if (state.dataScope === 'team') {
            body.team = true;
            if (state.roleFilter?.value) {
                body.role = state.roleFilter.value;
            }
            if (state.staffFilter?.value && !isSelectUserValue(state.staffFilter.value)) {
                body.assigned_to_id = state.staffFilter.value;
            }
        } else {
            body.own = true;
        }

        body.team_filter_mode = state.recordType.toLowerCase();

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

        return body;
    };

    const tableData = (res: any) => {
        const rawList = res?.data || res?.results || (Array.isArray(res) ? res : []);
        const data: AssignmentContact[] = rawList.map((item: any) => {
            const assignedName =
                item?.assignedToName ||
                (typeof item?.assigned_to === 'object' && item?.assigned_to
                    ? (
                        capitalizeFLetter(item.assigned_to.first_name) +
                        ' ' +
                        capitalizeFLetter(item.assigned_to.last_name)
                    ).trim() ||
                    capitalizeFLetter(item.assigned_to.username)
                    : item?.assigned_to) ||
                '';
            const assignedToId = item?.assignedToId ?? item?.assigned_to_id ?? null;
            const isUnassigned =
                item?.assignmentStatus === 'Unassigned' ||
                (!assignedToId && (!assignedName || assignedName === 'Unassigned'));

            return {
                ...item,
                allData: item,
                id: String(item?.id ?? ''),
                student_name: capitalizeFLetter(item?.studentName || item?.student_name) || '',
                record_number:
                    item?.enquiryId ||
                    item?.record_number ||
                    item?.enquiry_id ||
                    (item?.id ? `KRP-2026-${String(item.id).padStart(5, '0')}` : '—'),
                phone_number: item?.mobile || item?.phone_number || '',
                email: item?.email || '',
                city: capitalizeFLetter(item?.city?.city_name || item?.city) || '—',
                institution:
                    item?.interestedInstitution ||
                    capitalizeFLetter(item?.preferred_institution?.name) ||
                    capitalizeFLetter(item?.institution) ||
                    '—',
                target_course:
                    capitalizeFLetter(item?.interestedCourse) ||
                    capitalizeFLetter(item?.target_course) ||
                    '—',
                assignment_status: (isUnassigned ? 'Unassigned' : 'Assigned') as
                    | 'Assigned'
                    | 'Unassigned',
                assigned_to: isUnassigned ? '—' : assignedName || '—',
                assigned_to_id: assignedToId,
                assigned_by:
                    item?.assignedByName ||
                    item?.assigned_by ||
                    item?.assignedBy ||
                    '',
                assigned_by_role: item?.assignedByRole || item?.assignerRole || '',
                assigned_role: item?.assignedToRole || item?.assigned_role || '',
                created_by_id: item?.createdById ?? item?.created_by_id ?? item?.created_by?.id ?? null,
                assignedDateTime: item?.assignedDateTime || '',
                assignment_date: item?.assignedDateTime
                    ? moment(item.assignedDateTime).format('DD/MM/YYYY')
                    : '—',
                stage: mapStage(
                    item?.admissionStage ||
                    item?.status?.status ||
                    item?.status ||
                    item?.stage ||
                    ''
                ),
                newly_imported: Boolean(item?.newlyImported || item?.newly_imported),
                assigned_today: Boolean(item?.assignedToday || item?.assigned_today),
            };
        });

        const meta = res?.meta || {};
        setState({
            assignments: data,
            totalRecords: meta.total || 0,
            currentPage: meta.page || 1,
        });
    };

    const getContactList = async (page = 1) => {
        try {
            setState({ isLoading: true });
            const res = await Models.contacts.list(page, bodyData());
            tableData(res);
            setState({ isLoading: false });
        } catch (error) {
            setState({ isLoading: false });
            console.log('getContactList error:', error);
            Failure('Failed to load contacts');
        }
    };

    const getContactCounts = async () => {
        try {
            const res: any = await Models.contacts.counts(bodyData());
            const data = res?.data || {};
            setState({
                categoryCounts: {
                    all: data.allContacts ?? data.all ?? 0,
                    newly_imported: data.newlyImported ?? data.newly_imported ?? 0,
                    unassigned: data.unassigned ?? 0,
                    assigned_today: data.assignedToday ?? data.assigned_today ?? 0,
                    all_assigned: data.allAssigned ?? data.all_assigned ?? data.assigned ?? 0,
                },
            });
        } catch (error) {
            console.log('getContactCounts error:', error);
        }
    };

    const refreshLists = async (page = state.currentPage || 1) => {
        await getContactList(page);
        await getContactCounts();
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
        setState({
            datePeriod: period,
            from_date: from,
            to_date: to,
            currentPage: 1,
        });
    };

    const periodChipLabel =
        state.datePeriod === 'Custom'
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD/MM/YYYY') : '…'} – ${state.to_date ? moment(state.to_date).format('DD/MM/YYYY') : '…'
            }`
            : `Period: ${state.datePeriod}`;

    const clearCustomDates = () => {
        setState({ from_date: null, to_date: null, datePeriod: 'All', currentPage: 1 });
    };

    const totalFiltered = state.totalRecords;
    const pageRecords = state.assignments;

    const allPageSelected =
        pageRecords.length > 0 && pageRecords.every((r) => state.selectedIds.includes(String(r.id)));

    const toggleRowSelection = (id: string) => {
        setState({
            selectedIds: state.selectedIds.includes(id)
                ? state.selectedIds.filter((x) => x !== id)
                : [...state.selectedIds, id],
        });
    };

    const selectCurrentPageRows = () => {
        setState({ selectedIds: pageRecords.map((r) => String(r.id)) });
    };

    const handleWhatsAppClick = (phone?: string, contact?: AssignmentContact | null) => {
        const cleanPhone = String(phone || contact?.phone_number || '').replace(/[^0-9]/g, '');
        if (!cleanPhone) {
            Failure('No valid phone number found for WhatsApp');
            return;
        }

        navigateToContactChat(router, '/apps/chat', contact, cleanPhone);
    };

    const handleSendEmail = (contact: AssignmentContact) => {
        requestSendEmail({
            contact,
            send: (email) => {
                navigateToContactEmail(router, '/email', email);
            },
            onUpdated: () => refreshLists(state.currentPage || 1),
        });
    };

    const handleViewContact = async (contact: AssignmentContact) => {
        setState({
            detailContact: contact,
            isOpenViewDetails: true,
            openRowMenuId: null,
            rowMenuPos: null,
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
                contact.assigned_to ||
                '';
            const assignedToId = d.assignedToId ?? contact.assigned_to_id ?? null;
            const isUnassigned =
                d.assignmentStatus === 'Unassigned' ||
                (!assignedToId && (!assignedName || assignedName === 'Unassigned'));

            setState({
                detailContact: {
                    ...contact,
                    ...d,
                    id: String(d.id ?? contact.id),
                    student_name: d.studentName || contact.student_name,
                    record_number: d.enquiryId || contact.record_number,
                    phone_number: d.mobile || contact.phone_number,
                    email: d.email || contact.email,
                    city: capitalizeFLetter(d.city?.city_name || d.city) || contact.city,
                    institution: d.interestedInstitution || contact.institution,
                    interestedInstitutionId:
                        d.interestedInstitutionId ?? contact.interestedInstitutionId ?? null,
                    target_course: d.interestedCourse || contact.target_course,
                    interestedCourseId: d.interestedCourseId ?? contact.interestedCourseId ?? null,
                    assignment_status: (isUnassigned ? 'Unassigned' : 'Assigned') as
                        | 'Assigned'
                        | 'Unassigned',
                    assigned_to: isUnassigned ? '—' : assignedName || '—',
                    assigned_to_id: assignedToId,
                    assigned_by: d.assignedByName || contact.assigned_by,
                    assignedDateTime: d.assignedDateTime || contact.assignedDateTime || '',
                    assignment_date: d.assignedDateTime
                        ? moment(d.assignedDateTime).format('DD/MM/YYYY')
                        : contact.assignment_date,
                    stage: mapStage(d.admissionStage || contact.stage),
                },
            });
        } catch (error) {
            console.log('contacts.details error:', error);
        }
    };

    const assignContactsToStaff = async (
        contactIds: Array<string | number>,
        staffId: string | number,
        staffName: string,
        note = ''
    ) => {
        if (!contactIds.length) {
            Failure('Select at least one contact to assign');
            return;
        }
        if (staffId == null || staffId === '' || isSelectUserValue(staffId)) {
            Failure('Select a staff member');
            return;
        }

        const normalizedIds = contactIds.map((id) => {
            const n = Number(id);
            return Number.isFinite(n) && String(n) === String(id) ? n : id;
        });
        const assigneeId =
            typeof staffId === 'string' && /^\d+$/.test(staffId) ? Number(staffId) : staffId;

        try {
            setState({ isAssigning: true });
            await Models.contacts.assignBulk({
                contactIds: normalizedIds,
                assigneeId,
                note: note || '',
            });
            setState({
                isAssigning: false,
                selectedIds: [],
                isOpenAssignContacts: false,
                reassignByRow: {
                    ...state.reassignByRow,
                    ...Object.fromEntries(contactIds.map((id) => [String(id), staffId])),
                },
            });
            Success(
                `Assigned ${contactIds.length} contact${contactIds.length === 1 ? '' : 's'} to ${staffName}`
            );
            await refreshLists(state.currentPage || 1);
        } catch (error: any) {
            setState({ isAssigning: false });
            Failure(error?.message || error?.error || 'Failed to assign contacts');
            throw error;
        }
    };

    const handleReassign = (rowId: string, staffId: string | number, staffName: string) => {
        assignContactsToStaff([rowId], staffId, staffName);
    };

    const unassignContacts = async (contactIds: Array<string | number>) => {
        if (!contactIds.length) {
            Failure('Select at least one contact to unassign');
            return;
        }

        const normalizedIds = contactIds.map((id) => {
            const n = Number(id);
            return Number.isFinite(n) && String(n) === String(id) ? n : id;
        });

        try {
            setState({ isAssigning: true });
            await Models.contacts.assignBulk({
                contactIds: normalizedIds,
                assigneeId: null,
                note: '',
            });
            const nextReassignByRow = { ...state.reassignByRow };
            contactIds.forEach((id) => {
                delete nextReassignByRow[String(id)];
            });
            setState({
                isAssigning: false,
                selectedIds: [],
                reassignByRow: nextReassignByRow,
            });
            Success(
                `Unassigned ${contactIds.length} contact${contactIds.length === 1 ? '' : 's'}`
            );
            await refreshLists(state.currentPage || 1);
        } catch (error: any) {
            try {
                await Promise.all(
                    normalizedIds.map((id) =>
                        Models.contacts.update({ assignedToId: null }, id)
                    )
                );
                const nextReassignByRow = { ...state.reassignByRow };
                contactIds.forEach((id) => {
                    delete nextReassignByRow[String(id)];
                });
                setState({
                    isAssigning: false,
                    selectedIds: [],
                    reassignByRow: nextReassignByRow,
                });
                Success(
                    `Unassigned ${contactIds.length} contact${contactIds.length === 1 ? '' : 's'}`
                );
                await refreshLists(state.currentPage || 1);
            } catch (updateError: any) {
                setState({ isAssigning: false });
                Failure(
                    updateError?.message ||
                        updateError?.error ||
                        error?.message ||
                        error?.error ||
                        'Failed to unassign contacts'
                );
                throw updateError;
            }
        }
    };

    const requestReassign = (row: AssignmentContact, staffId: string | number, staffName: string) => {
        const currentId = state.reassignByRow[row.id] ?? row.assigned_to_id;
        if (isSelectUserValue(staffId)) {
            if (currentId == null || currentId === '') return;
            confirmAction({
                title: 'Confirm unassignment?',
                text: 'Are you sure to unassign this contact?',
                confirmButtonText: 'Yes, unassign',
                cancelButtonText: 'Cancel',
                onConfirm: () => unassignContacts([row.id]),
            });
            return;
        }
        if (currentId != null && String(currentId) === String(staffId)) return;

        confirmAction({
            title: 'Confirm reassignment?',
            text: `Are you sure to assign ${staffName}?`,
            confirmButtonText: 'Yes, assign',
            cancelButtonText: 'Cancel',
            onConfirm: () => handleReassign(row.id, staffId, staffName),
        });
    };

    const handleBulkAssign = () => {
        const count = state.selectedIds.length;
        if (count === 0) {
            Failure('Select at least one contact to assign');
            return;
        }
        const staff = state.bulkAssignStaff;
        const contactLabel = `${count} contact${count === 1 ? '' : 's'}`;

        if (!staff || isSelectUserValue(staff.value)) {
            confirmAction({
                title: 'Confirm unassignment?',
                text: `Are you sure to unassign ${contactLabel}?`,
                confirmButtonText: 'Yes, unassign',
                cancelButtonText: 'Cancel',
                onConfirm: () => unassignContacts(state.selectedIds),
            });
            return;
        }

        confirmAction({
            title: 'Confirm assignment?',
            text: `Are you sure to assign ${contactLabel} to ${staff.label}?`,
            confirmButtonText: 'Yes, assign',
            cancelButtonText: 'Cancel',
            onConfirm: () => assignContactsToStaff(state.selectedIds, staff.value, staff.label),
        });
    };

    const clearSelection = () => setState({ selectedIds: [] });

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

    const handleCreateContact = async (payload: Record<string, any>) => {
        try {
            const body = buildContactPayload(payload);
            await Models.contacts.create(body);
            Success('Contact added and queued for assignment');
            setState({ isOpenAddContact: false, currentPage: 1 });
            await refreshLists(1);
        } catch (error: any) {
            if (!isSiblingConflictError(error)) {
                Failure(
                    typeof error === 'string' ? error : error?.message || 'Failed to create contact'
                );
            }
            throw error;
        }
    };

    const columns = [
        {
            accessor: 'select',
            title: (
                <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={() => {
                        if (allPageSelected) setState({ selectedIds: [] });
                        else selectCurrentPageRows();
                    }}
                    className="h-3.5 w-3.5 rounded border-[#e5e7eb] text-green focus:ring-[#246B45]"
                    aria-label="Select all rows on page"
                />
            ),
            render: (row: AssignmentContact) => (
                <input
                    type="checkbox"
                    checked={state.selectedIds.includes(String(row.id))}
                    onChange={() => toggleRowSelection(String(row.id))}
                    onClick={(e) => e.stopPropagation()}
                    className="h-3.5 w-3.5 rounded border-[#e5e7eb] text-green focus:ring-[#246B45]"
                    aria-label={`Select ${row.student_name}`}
                />
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student & Record No.',
            render: (row: AssignmentContact) => (
                <StudentCell row={row} onView={() => handleViewContact(row)} />
            ),
        },

        {
            accessor: 'phone_number',
            title: 'Phone Number',
            render: (row: AssignmentContact) => (
                <span className="body-text truncate font-semibold text-primary">
               {row.phone_number || "—"} 
            </span>
            ),
        },
        {
            accessor: 'city',
            title: 'City',
            render: (row: AssignmentContact) => {
                const course =
                    row.target_course && row.target_course !== '—' ? row.target_course : 'Pending';
                const isPending = String(course).toLowerCase() === 'pending';
                return (
                    <div className="flex max-w-[220px] flex-col">
                        <span className="body-text truncate font-semibold text-primary">
                            {row.city} 
                        </span>
                        
                    </div>
                );
            },
        },
        {
            accessor: 'course',
            title: 'Course',
            render: (row: AssignmentContact) => (
                <span className="body-text truncate font-semibold text-primary" title={row.target_course}> 
                {row.target_course || "—"} 
            </span>
            ),
        },
        {
            accessor: 'assignment_status',
            title: 'Assignment Status',
            render: (row: AssignmentContact) => {
                const label = row.assignment_status === 'Assigned' ? 'Assigned' : 'Unassigned';
                return (
                    <span
                        className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                            label === 'Assigned' ? 'Completed' : 'Not scheduled'
                        )}`}
                    >
                        {label}
                    </span>
                );
            },
        },
        {
            accessor: 'assigned_to',
            title: 'Assigned To',
            render: (row: AssignmentContact) => {
                return <AssignedToCell row={row} />;
            },
        },
        {
            accessor: 'assigned_by',
            title: 'Assigned By',
            render: (row: AssignmentContact) => <AssignedByCell row={row} />,
        },
        {
            accessor: 'assignment_date',
            title: 'Assignment Date',
            render: (row: AssignmentContact) => (
                <span className="body-text font-medium text-primary">{row.assignment_date}</span>
            ),
        },
        {
            accessor: 'stage',
            title: 'Stage',
            render: (row: AssignmentContact) => (
                <span
                    className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${getStageBadgeClass(
                        row.stage
                    )}`}
                >
                    {row.stage}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: AssignmentContact) => {
                const menuOpen = state.openRowMenuId === String(row.id);
                const isUnassigned =
                    row.assignment_status === 'Unassigned' ||
                    !row.assigned_to ||
                    row.assigned_to === '—' ||
                    row.assigned_to === 'Unassigned';
                const pendingStaffId = state.reassignByRow[row.id];
                const assignedLabel =
                    !isUnassigned && row.assigned_to && row.assigned_to !== '—'
                        ? row.assigned_to
                        : '';
                const reassignValue = pendingStaffId != null
                    ? isSelectUserValue(pendingStaffId)
                        ? SELECT_USER_OPTION
                        : reassignOptions.find((o) => String(o.value) === String(pendingStaffId)) || {
                            value: pendingStaffId,
                            label: assignedLabel || 'Selected',
                        }
                    : !isUnassigned
                        ? reassignOptions.find(
                            (o) =>
                                row.assigned_to_id != null &&
                                String(o.value) === String(row.assigned_to_id)
                        ) ||
                        reassignOptions.find((o) => assignedLabel && o.label === assignedLabel) ||
                        (assignedLabel
                            ? { value: row.assigned_to_id ?? assignedLabel, label: assignedLabel }
                            : null)
                        : null;

                return (
                    <div
                        className="relative flex items-center justify-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-[148px]">
                            <CustomSelect
                                options={reassignOptions}
                                value={reassignValue}
                                onChange={(opt) => {
                                    if (opt?.value != null) {
                                        requestReassign(row, opt.value, String(opt.label || ''));
                                    }
                                }}
                                placeholder={isUnassigned ? 'Assign' : 'Reassign'}
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#f7f9f7"
                                compact
                                loadMore={loadMoreTelecallerList}
                            />
                        </div>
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
                                    openRowMenuId: String(row.id),
                                    rowMenuPos: getTableRowMenuPosition(
                                        e.currentTarget as HTMLElement,
                                        192,
                                        140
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
        ? pageRecords.find((r) => String(r.id) === state.openRowMenuId) ||
        state.assignments.find((r) => String(r.id) === state.openRowMenuId) ||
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
                    if (menuRow) handleViewContact(menuRow);
                }}
            >
                <Eye />
                <span>Update & View</span>
            </button>
            <button
                type="button"
                className="btn-menu-item"
                onClick={() => {
                    closeRowMenu();
                    if (menuRow) handleWhatsAppClick(menuRow.phone_number, menuRow);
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
                    if (menuRow) handleSendEmail(menuRow);
                }}
            >
                <Mail />
                <span>Send Email</span>
            </button>
        </TableRowActionsMenu>
    );

    return (
        <div className="main-page">
            <Head>
                <title>Contact Assignments - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* Header */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between flex-wrap">
                <div>
                    <h1 className="page-title">Contact Assignments</h1>
                    <p className="page-subtitle">{activeYearLabel}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        className="btn-action-outline"
                        onClick={() => setState({ isOpenAddContact: true })}
                    >
                        <Plus />
                        <span>Add &amp; Assign Contact</span>
                    </button>
                    <button
                        type="button"
                        className="btn-action-solid"
                        onClick={() => setState({ isOpenAssignContacts: true })}
                    >
                        <Users />
                        <span>Quick Assign</span>
                    </button>
                </div>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="contacts-category-tabs">
                    {CATEGORY_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            className={`contacts-category-tab ${state.activeCategory === tab.key ? 'is-active' : ''
                                }`}
                            onClick={() => setState({ activeCategory: tab.key, currentPage: 1 })}
                        >
                            <span>{tab.label}</span>
                            <span className="contacts-category-tab__count">
                                {state.categoryCounts[tab.key] ?? 0}
                            </span>
                        </button>
                    ))}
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

            {/* Filters */}
            <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                <div
                    className={`contacts-filters__row items-center ${
                        state.dataScope === 'team' ? 'contacts-filters__row--4' : ''
                    }`}
                >
                    <TextInput
                        value={state.search}
                        onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                        placeholder="Search student, Record No"
                        bgColor="#f7f9f7"
                        icon={<Search />}
                        className="!font-medium"
                    />
                    {state.dataScope === 'team' && (
                        <>
                            <CustomSelect
                                options={ROLE_OPTIONS}
                                value={state.roleFilter}
                                onChange={(opt) => {
                                    const nextRole = opt
                                        ? { value: String(opt.value), label: String(opt.label || '') }
                                        : ROLE_OPTIONS[0];
                                    setState({
                                        roleFilter: nextRole,
                                        staffFilter: null,
                                        selectedStaffCardId: null,
                                        bulkAssignStaff: null,
                                        currentPage: 1,
                                    });
                                    loadTelecallerList(nextRole.value);
                                }}
                                placeholder="Choose Role"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#f7f9f7"
                            />
                            <CustomSelect
                                options={staffSelectOptions}
                                value={staffFilterValue}
                                onChange={(opt) =>
                                    setState({
                                        staffFilter:
                                            opt && !isSelectUserValue(opt.value)
                                                ? { value: opt.value, label: String(opt.label || '') }
                                                : null,
                                        selectedStaffCardId: null,
                                        currentPage: 1,
                                    })
                                }
                                placeholder="Select User"
                                isClearable={false}
                                isSearchable
                                bgColor="#f7f9f7"
                                loadMore={loadMoreTelecallerList}
                                loading={state.telecallerLoading}
                            />
                        </>
                    )}
                    <FilterRowSpacer />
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
                                <span className="body-text font-inter font-medium text-muted">to</span>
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
                    <div className="flex flex-wrap items-center gap-3">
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
                 {/*   <p className="body-sub-text font-medium text-secondary">
                            Showing {pageRecords.length} of {state.categoryCounts.all || totalFiltered}{' '}
                            contacts
                        </p>*/}
                    </div>
                </div>

                {(state.search.trim() ||
                    (state.dataScope === 'team' &&
                        state.roleFilter &&
                        state.roleFilter.value !== ROLE_OPTIONS[0].value) ||
                    (state.dataScope === 'team' &&
                        state.staffFilter &&
                        !isSelectUserValue(state.staffFilter.value)) ||
                    state.recordType !== 'All' ||
                    state.datePeriod !== 'All' ||
                    state.activeCategory !== 'all') && (
                        <div className="contacts-filters__active">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            {state.activeCategory !== 'all' && (
                                <span className="filter-chip">
                                    View:{' '}
                                    {CATEGORY_TABS.find((t) => t.key === state.activeCategory)?.label ||
                                        state.activeCategory}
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
                            {state.dataScope === 'team' &&
                                state.roleFilter &&
                                state.roleFilter.value !== ROLE_OPTIONS[0].value && (
                                <span className="filter-chip">
                                    Role: {state.roleFilter.label}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setState({
                                                roleFilter: ROLE_OPTIONS[0],
                                                staffFilter: null,
                                                selectedStaffCardId: null,
                                                bulkAssignStaff: null,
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
                                state.staffFilter &&
                                !isSelectUserValue(state.staffFilter.value) && (
                                <span className="filter-chip">
                                    Staff: {state.staffFilter.label}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                staffFilter: null,
                                                selectedStaffCardId: null,
                                                currentPage: 1,
                                            })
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
                                onClick={() => {
                                    setState({
                                        activeCategory: 'all',
                                        dataScope: 'team',
                                        recordType: 'All',
                                        search: '',
                                        roleFilter: ROLE_OPTIONS[0],
                                        staffFilter: null,
                                        selectedStaffCardId: null,
                                        bulkAssignStaff: null,
                                        datePeriod: 'All',
                                        from_date: null,
                                        to_date: null,
                                        currentPage: 1,
                                    });
                                    loadTelecallerList(ROLE_OPTIONS[0].value);
                                }}
                            >
                                Clear all
                            </button>
                        </div>
                    )}
            </div>

            {/* Multi-select assign bar — above table */}
            {state.selectedIds.length > 0 && (
                <div className="flex flex-col gap-3 rounded-lg border border-[#cce5d5] bg-[#eaf5ed] px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-[#246B45]/40 dark:bg-[#132a1d]">
                    <p className="m-0 body-text font-semibold text-primary">
                        {state.selectedIds.length} student contact
                        {state.selectedIds.length === 1 ? '' : 's'} selected
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="assign-bulk-select w-[148px] shrink-0">
                            <CustomSelect
                                options={BULK_ROLE_OPTIONS}
                                value={state.bulkAssignRole}
                                onChange={(opt) => {
                                    const nextRole = opt
                                        ? { value: String(opt.value), label: String(opt.label || '') }
                                        : BULK_ROLE_OPTIONS[0];
                                    setState({
                                        bulkAssignRole: nextRole,
                                        bulkAssignStaff: null,
                                    });
                                    loadBulkStaffList(nextRole.value);
                                }}
                                placeholder="Choose Role"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                            />
                        </div>
                        <div className="assign-bulk-select w-[168px] shrink-0">
                            <CustomSelect
                                options={bulkAssignOptions}
                                value={state.bulkAssignStaff || SELECT_USER_OPTION}
                                onChange={(opt) =>
                                    setState({
                                        bulkAssignStaff:
                                            opt && !isSelectUserValue(opt.value)
                                                ? { value: opt.value, label: String(opt.label || '') }
                                                : null,
                                    })
                                }
                                placeholder="Select User"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                                loadMore={loadMoreBulkStaffList}
                                loading={state.bulkStaffLoading}
                            />
                        </div>
                        <button
                            type="button"
                            className="btn-action-solid assign-bulk-assign-btn"
                            onClick={handleBulkAssign}
                            disabled={state.isAssigning}
                        >
                            <UserCheck />
                            <span>Assign Selected</span>
                        </button>
                        <button
                            type="button"
                            onClick={clearSelection}
                            className="body-sub-text font-medium text-secondary transition hover:text-primary"
                        >
                            Clear
                        </button>
                    </div>
                </div>
            )}

            {/* Table */}
            <div className="overview-panel contacts-data-table-wrap">
                <DataTable
                    className="contacts-data-table table-responsive"
                    minHeight={240}
                    records={pageRecords}
                    columns={columns}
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

            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false })}
                onSave={async (payload) => {
                    await handleCreateContact(payload);
                }}
                mode="admin"
            />

            <AssignContactsModal
                open={state.isOpenAssignContacts}
                onClose={() => setState({ isOpenAssignContacts: false })}
                initialSelectedIds={state.selectedIds}
                initialAssigneeId={state.bulkAssignStaff?.value ?? null}
                initialStaffName={state.bulkAssignStaff?.label}
                initialRole={
                    state.bulkAssignRole?.value ||
                    (state.roleFilter?.value && state.roleFilter.value !== 'all'
                        ? state.roleFilter.value
                        : 'telecaller')
                }
                onSuccess={async () => {
                    setState({ selectedIds: [], isOpenAssignContacts: false });
                    await refreshLists(state.currentPage || 1);
                }}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() => setState({ isOpenViewDetails: false, detailContact: null })}
                contact={mapContactToSidebar(state.detailContact)}
            />
        </div>
    );
};

/** Empty grid cell for responsive filter row alignment */
const FilterRowSpacer = () => <div className="hidden lg:block" aria-hidden />;

const StudentCell = ({ row, onView }: { row: AssignmentContact; onView: () => void }) => (
    <div className="flex flex-col text-left">
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation();
                onView();
            }}
            className="body-text w-fit text-left font-semibold text-primary hover:text-green"
        >
            {row.student_name}
        </button>
        <span className="body-sub-text mt-0.5 font-normal text-secondary">
            {row.record_number} 
        </span>
    </div>
);

export default PrivateRouter(AssignContactPage);
