import React, { useEffect, useMemo, useRef } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import moment from 'moment';
import {
    Plus,
    Search,
    Calendar,
    CalendarClock,
    PhoneCall,
    ClipboardCheck,
    MoreHorizontal,
    MessageCircle,
    Mail,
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
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import ContactDetailSidebar, { ContactDetailData, ContactDetailTab } from '@/components/KAHE/ContactDetailSidebar';
import { AssignedByCell, AssignedToCell, resolveAssigneeDisplay } from '@/components/KAHE/AssignmentTableCells';
import {
    capitalizeFLetter,
    Dropdown,
    Failure,
    formatDisplayDate,
    getActiveAcademicYearLabel,
    getFollowUpBadgeClass,
    getStageBadgeClass,
    Success,
    useSetState,
} from '@/utils/functions.utils';
import Models from '@/imports/models.import';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type CounsellingTab = 'pending' | 'in_progress' | 'completed' | 'all';
type QueueViewTab = 'appointments' | 'cases';
type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';
type CounsellingStatus = 'Pending' | 'In Progress' | 'Completed';
type FollowUpStatus = string;
type QueueOption = { value: string; label: string };

const COUNSELLING_STATUS_BY_TAB: Record<CounsellingTab, CounsellingStatus | 'all'> = {
    all: 'all',
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
};

export interface QueueItem {
    id: string;
    enquiry_id: string;
    record_number: string;
    student_name: string;
    city: string;
    mobile: string;
    email?: string;
    institution: string;
    target_programme: string;
    referred_by: string;
    referred_by_staff_name?: string;
    last_outcome: string;
    call_count: number;
    last_call_when: string;
    last_call_by: string;
    called_today: boolean;
    counselling_status: CounsellingStatus;
    followup_status: FollowUpStatus;
    followup_date: string;
    followup_time?: string;
    next_action: string;
    current_stage: string;
    assigned_counsellor: string;
    assigned_to?: string;
    assigned_role?: string;
    assigned_by?: string;
    assigned_by_role?: string;
    assigned_to_id?: string | number | null;
    counsellor_id?: string | number | null;
    counsellor_name?: string;
    created_by_id?: string | number | null;
    allData?: any;
    notes?: string;
}

interface AppointmentItem {
    id: string;
    contact_id: string;
    counsellor_id: string;
    record_number: string;
    student_name: string;
    date_label: string;
    time: string;
    mode: string;
    course: string;
    institution: string;
    mobile: string;
    email: string;
    city: string;
    counsellor_name: string;
    referred_by_staff_name: string;
    status: string;
    notes: string;
    follow_up_date: string;
    follow_up_time: string;
    call_outcome: string;
    call_attempts: number;
    admission_stage: string;
    counselling_status: string;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];
const DATA_SCOPE_TABS = [
    { key: 'team', label: 'Team' },
    { key: 'own', label: 'Own' },
] as const;
type DataScope = (typeof DATA_SCOPE_TABS)[number]['key'];

const COUNSELLOR_DATA_TABS = [
    { key: 'created', label: 'Created' },
    { key: 'assigned', label: 'Assigned' },
    { key: 'counselling_allocated', label: 'Counselling Allocated' },
] as const;
type CounsellorDataTab = (typeof COUNSELLOR_DATA_TABS)[number]['key'];

const mapUserDropdownOptions = (list: any[]): { value: string | number; label: string }[] =>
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

const OUTCOME_TEXT_CLASS: Record<string, string> = {
    Interested: 'text-dgreen',
    'Counselling Needed': 'text-[#b45309]',
    Callback: 'text-blue-600',
    Busy: 'text-amber-600',
    'No Answer': 'text-gray-500',
    'Not Interested': 'text-red-600',
};

const COUNSELLING_STATUS_BADGE_CLASS: Record<CounsellingStatus, string> = {
    Pending: 'bg-[#fef3c7] text-[#b45309] dark:bg-amber-950/40 dark:text-amber-300',
    'In Progress': 'bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-950/40 dark:text-blue-400',
    Completed: 'bg-[#d1fae5] text-[#047857] dark:bg-emerald-950/40 dark:text-emerald-400',
};

const TODAY_STR = moment().format('YYYY-MM-DD');

// =============================================================================
// HELPERS
// =============================================================================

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

const normalizeCounsellingStatus = (value: unknown): CounsellingStatus => {
    const status = String(value || '').toLowerCase().replace(/[_-]/g, ' ');
    if (status.includes('complete')) return 'Completed';
    if (status.includes('progress')) return 'In Progress';
    return 'Pending';
};

const normalizeFollowUpStatus = (value: unknown, date: string): FollowUpStatus => {
    const statusText = String(value || '').trim();
    const status = statusText.toLowerCase().replace(/[_-]/g, ' ');
    if (status.includes('complete')) return 'Completed';
    if (status.includes('overdue')) return 'Overdue';
    if (status.includes('due')) return 'Due Today';
    if (status.includes('upcoming')) return 'Upcoming';
    if (statusText) return statusText;
    const followUpDate = moment(date, 'YYYY-MM-DD', true);
    if (!followUpDate.isValid()) return 'Not scheduled';
    if (followUpDate.isBefore(moment(), 'day')) return 'Overdue';
    if (followUpDate.isSame(moment(), 'day')) return 'Due Today';
    return 'Upcoming';
};

const mapContactToQueueItem = (item: any): QueueItem | null => {
    if (!item?.id) return null;
    const counsellingStatus = item.counsellingStatus || item.counselling_status;
    const admissionStage =
        item.admissionStage || item.current_stage || item.status?.status || item.status || '';
    const stageKey = String(admissionStage).trim().toLowerCase();
    const callCount = Number(item.callAttempts ?? item.callsAttempted ?? item.call_count ?? 0);
    const followUpDateRaw =
        item.nextFollowUpDate || item.follow_up_date || item.next_followup || '';
    const followUpDate = moment(followUpDateRaw).isValid()
        ? moment(followUpDateRaw).format('YYYY-MM-DD')
        : '';
    const lastCallAt =
        item.lastCallAt || item.last_call_at || item.lastContactedAt || item.last_contacted_at || '';
    const assignee = resolveAssigneeDisplay(item);
    const assignedCounsellor = assignee.name;
    const referredByStaffName = capitalizeFLetter(
        item.referredByStaffName || item.referred_by || ''
    );
    const counsellorId = item.counsellorId ?? item.counsellor_id ?? null;
    const counsellorName = capitalizeFLetter(
        item.counsellorName || item.counsellor_name || ''
    );

    if (
        !counsellingStatus &&
        !callCount &&
        !followUpDate &&
        !String(admissionStage).toLowerCase().includes('counselling')
    ) {
        return null;
    }

    return {
        id: String(item.id),
        enquiry_id: String(item.id),
        record_number:
            item.enquiryId || item.enquiry_id || item.record_number || item.record_no || String(item.id),
        student_name: capitalizeFLetter(item.studentName || item.student_name) || '',
        city: capitalizeFLetter(item.city?.city_name || item.city?.name || item.city) || '',
        mobile: String(item.mobile || item.phone_number || ''),
        email: item.email || '',
        institution: item.interestedInstitution || item.institution || '',
        target_programme: item.interestedCourse || item.target_course || item.course || '',
        referred_by: referredByStaffName || assignedCounsellor,
        referred_by_staff_name: referredByStaffName,
        last_outcome: item.callOutcome || item.lastOutcome || item.last_outcome || '',
        call_count: callCount,
        last_call_when: lastCallAt ? formatDisplayDate(lastCallAt) : '',
        last_call_by: item.lastCallBy || item.last_call_by || assignedCounsellor,
        called_today: Boolean(
            item.called_today ||
            (lastCallAt && moment(lastCallAt).isValid() && moment(lastCallAt).isSame(moment(), 'day'))
        ),
        counselling_status: normalizeCounsellingStatus(counsellingStatus),
        followup_status:
            ['applied', 'admitted', 'documents pending', 'fee pending'].includes(stageKey)
                ? 'Completed'
                : normalizeFollowUpStatus(
                    item.followUpStatus || item.follow_up_status,
                    followUpDate
                ),
        followup_date: followUpDate,
        followup_time: item.nextFollowUpTime || item.follow_up_time || '',
        next_action: item.nextActionText || item.next_action || '',
        current_stage: String(admissionStage || ''),
        assigned_counsellor: assignedCounsellor || referredByStaffName || '',
        assigned_to: assignedCounsellor || '',
        assigned_role: assignee.role || item.assignedToRole || item.assigned_role || '',
        assigned_by: capitalizeFLetter(item.assignedByName || item.createdByName || ''),
        assigned_by_role: item.assignedByRole || item.assignerRole || item.createdByRole || '',
        assigned_to_id: item.assignedToId ?? item.assigned_to_id ?? item.assigned_to?.id ?? item.assignedTo?.id ?? null,
        counsellor_id: counsellorId,
        counsellor_name: counsellorName,
        created_by_id: item.createdById ?? item.created_by_id ?? null,
        allData: item,
        notes: item.remarks || item.notes || '',
    };
};

const mapAppointment = (item: any): AppointmentItem => {
    const appointmentDate = item?.date || '';
    return {
        id: String(item?.id ?? ''),
        contact_id: String(item?.contactId ?? ''),
        counsellor_id: String(item?.counsellorId ?? ''),
        record_number: item?.contact?.enquiryId || '',
        student_name: capitalizeFLetter(item?.contact?.studentName) || '',
        date_label: moment(appointmentDate).isValid()
            ? moment(appointmentDate).format('YYYY-MM-DD')
            : '',
        time: item?.time || '',
        mode: item?.mode || '',
        course: capitalizeFLetter(item?.contact?.interestedCourse) || '',
        institution: item?.contact?.interestedInstitution || '',
        mobile: String(item?.contact?.mobile || ''),
        email: String(item?.contact?.email || ''),
        city: capitalizeFLetter(item?.contact?.city) || '',
        counsellor_name: item?.counsellorName || '',
        referred_by_staff_name: item?.contact?.referredByStaffName || '',
        status: String(item?.status || ''),
        notes: item?.notes || '',
        follow_up_date: item?.followUpDate || '',
        follow_up_time: item?.followUpTime || '',
        call_outcome: item?.contact?.callOutcome || '',
        call_attempts: Number(item?.contact?.callAttempts ?? 0),
        admission_stage: item?.contact?.admissionStage || '',
        counselling_status: item?.contact?.counsellingStatus || '',
    };
};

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
// PAGE COMPONENT
// =============================================================================

const CounsellorQueuePage = () => {
    const router = useRouter();
    const [state, setState] = useSetState({
        activeViewTab: 'cases' as QueueViewTab,
        counsellingTab: 'all' as CounsellingTab,
        dataScope: 'team' as DataScope,
        counsellorDataTab: 'created' as CounsellorDataTab,
        counsellingStageId: null as string | number | null,
        counsellingStageLoaded: false,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        search: '',
        institutionFilter: 'All Institutions',
        telecallerFilter: null as { value: string | number; label: string } | null,
        telecallerOptions: [{ value: 'All Telecallers', label: 'All Counsellors' }] as {
            value: string | number;
            label: string;
        }[],
        telecallerPage: 1,
        telecallerHasNext: null as any,
        telecallerLoading: false,
        currentPage: 1,
        recordsPerPage: 10,
        loading: false,
        items: [] as QueueItem[],
        appointments: [] as AppointmentItem[],
        appointmentsLoading: false,
        appointmentCounsellorFilter: null as { value: string | number; label: string } | null,
        appointmentPage: 1,
        appointmentRecordsPerPage: 10,
        counsellingCounts: {
            pending: 0,
            inProgress: 0,
            completed: 0,
            allCases: 0,
        },

        // Row dropdown menu
        openRowMenuId: null as string | null,
        rowMenuPos: null as { top: number; left: number; openUp: boolean } | null,

        // Shared modals & sidebar (reused from own_dashboard & contacts/all_contacts)
        isOpenAddContact: false,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        detailsInitialTab: 'overview' as ContactDetailTab,
        isOpenUpdateStage: false,
        isOpenSchedule: false,
        actionRow: null as QueueItem | null,

        // Schedule follow-up form
        scheduleDate: moment().add(1, 'day').toDate() as Date | null,
        scheduleTime: '',
        scheduleStaff: '',
        scheduleAgenda: '',
        scheduleSubmitting: false,
    });

    const debouncedSearch = useDebounce(state.search, 300);
    const institutionOptions = useMemo<QueueOption[]>(() => {
        const institutions = Array.from(
            new Set<string>(
                [
                    ...state.items.map((item) => item.institution),
                    ...state.appointments.map((appt) => appt.institution),
                ].filter(Boolean)
            )
        );
        return [
            { value: 'All Institutions', label: 'All Institutions' },
            ...institutions.map((institution) => ({ value: institution, label: institution })),
        ];
    }, [state.items, state.appointments]);
    const followupStaffOptions = useMemo<QueueOption[]>(() => {
        const staff = Array.from(
            new Set<string>(state.items.map((item) => item.assigned_counsellor).filter(Boolean))
        );
        return staff.map((name) => ({ value: name, label: name }));
    }, [state.items]);
    const appointmentCounsellorOptions = useMemo<QueueOption[]>(
        () => [
            { value: 'All Counsellors', label: 'All Counsellors' },
            ...state.telecallerOptions.filter((option) => option.value !== 'All Telecallers'),
        ],
        [state.telecallerOptions]
    );
    const filteredAppointments = useMemo(() => {
        let rows = [...state.appointments];
        if (state.activeViewTab !== 'appointments') return rows;
        const q = debouncedSearch.trim().toLowerCase();
        if (q) {
            rows = rows.filter(
                (appointment) =>
                    appointment.student_name.toLowerCase().includes(q) ||
                    appointment.record_number.toLowerCase().includes(q) ||
                    appointment.mobile.replace(/\D/g, '').includes(q.replace(/\D/g, '')) ||
                    appointment.course.toLowerCase().includes(q) ||
                    appointment.counsellor_name.toLowerCase().includes(q) ||
                    appointment.city.toLowerCase().includes(q)
            );
        }
        if (state.institutionFilter !== 'All Institutions') {
            rows = rows.filter((appointment) => appointment.institution === state.institutionFilter);
        }
        const selectedCounsellor = state.appointmentCounsellorFilter;
        if (selectedCounsellor) {
            const selectedId = String(selectedCounsellor.value);
            const selectedName = selectedCounsellor.label.trim().toLowerCase();
            rows = rows.filter(
                (appointment) =>
                    appointment.counsellor_id === selectedId ||
                    appointment.counsellor_name.trim().toLowerCase() === selectedName
            );
        }
        rows = rows.filter((appointment) => {
            const date = moment(appointment.date_label, 'YYYY-MM-DD', true);
            if (!date.isValid()) return false;
            if (state.from_date && date.isBefore(moment(state.from_date).startOf('day'))) {
                return false;
            }
            if (state.to_date && date.isAfter(moment(state.to_date).endOf('day'))) {
                return false;
            }
            return true;
        });
        return rows;
    }, [
        state.appointments,
        state.activeViewTab,
        debouncedSearch,
        state.institutionFilter,
        state.appointmentCounsellorFilter,
        state.from_date,
        state.to_date,
    ]);

    const paginatedAppointments = useMemo(() => {
        const start = (state.appointmentPage - 1) * state.appointmentRecordsPerPage;
        return filteredAppointments.slice(start, start + state.appointmentRecordsPerPage);
    }, [filteredAppointments, state.appointmentPage, state.appointmentRecordsPerPage]);

    const loadTelecallerList = async () => {
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.user.userList(1, { role: 'counsellor' });
            const list = res?.data ?? res?.results ?? [];
            const opts = [
                { value: 'All Telecallers', label: 'All Counsellors' },
                ...mapUserDropdownOptions(list),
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
        if (!state.telecallerHasNext || state.telecallerLoading) return;
        try {
            setState({ telecallerLoading: true });
            const nextPage = (state.telecallerPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: 'counsellor' });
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

    const getAppointmentDateRangePayload = () => {
        const range: {
            from_appointment_scheduled_date?: string;
            to_appointment_scheduled_date?: string;
        } = {};
        if (state.from_date) {
            range.from_appointment_scheduled_date = moment(state.from_date).format('YYYY-MM-DD');
        }
        if (state.to_date) {
            range.to_appointment_scheduled_date = moment(state.to_date).format('YYYY-MM-DD');
        }
        return range;
    };

    const getContactDateFilterPayload = () => {
        const payload: {
            date_field?: string;
            date_preset?: string;
            from_allocation_date?: string;
            to_allocation_date?: string;
        } = {
            date_field: 'allocation_date',
        };
        if (state.datePeriod && state.datePeriod !== 'All') {
            const periodMap: Record<Exclude<PeriodOption, 'All'>, string> = {
                Today: 'today',
                'This Week': 'this_week',
                'This Month': 'this_month',
                'This Year': 'this_year',
                Custom: 'custom',
            };
            payload.date_preset = periodMap[state.datePeriod];
            if (state.datePeriod === 'Custom') {
                if (state.from_date) {
                    payload.from_allocation_date = moment(state.from_date).format('YYYY-MM-DD');
                }
                if (state.to_date) {
                    payload.to_allocation_date = moment(state.to_date).format('YYYY-MM-DD');
                }
            }
        }
        return payload;
    };

    const selectedCounsellorId =
        state.dataScope === 'team' &&
        state.telecallerFilter?.value &&
        String(state.telecallerFilter.value) !== 'All Telecallers'
            ? state.telecallerFilter.value
            : null;
    const hasSelectedCounsellor = selectedCounsellorId != null;

    const applyCasesScopeFilters = (payload: Record<string, any>) => {
        if (state.dataScope === 'own') {
            payload.own = true;
            return;
        }

        // Team scope — all counselling-stage cases for team
        payload.team = true;

        if (!selectedCounsellorId) {
            return;
        }

        if (state.counsellorDataTab === 'created') {
            payload.staff_id = selectedCounsellorId;
            payload.team_filter_mode = 'created';
        } else if (state.counsellorDataTab === 'assigned') {
            payload.assigned_to_id = selectedCounsellorId;
        } else if (state.counsellorDataTab === 'counselling_allocated') {
            payload.counsellor_id = selectedCounsellorId;
            if (state.counsellingStageId != null && state.counsellingStageId !== '') {
                payload.admission_stage_id = state.counsellingStageId;
            }
        }
    };

    const getCounsellingCounts = async () => {
        try {
            const body: any = {
                quick_tab: 'counselling',
                ...getContactDateFilterPayload(),
            };
            applyCasesScopeFilters(body);
            const res: any = await Models.contacts.counts(body);
            const data = res?.data || {};
            setState({
                counsellingCounts: {
                    pending: data.counsellingPending ?? 0,
                    inProgress: data.counsellingInProgress ?? 0,
                    completed: data.counsellingCompleted ?? 0,
                    allCases: data.counsellingAllCases ?? 0,
                },
            });
        } catch (error) {
            console.log('getCounsellingCounts error:', error);
        }
    };

    useEffect(() => {
        let cancelled = false;
        const loadCounsellingStageId = async () => {
            try {
                const res: any = await Models.masters.stage_list(1, { pagination: false });
                const list: any[] = res?.data ?? [];
                const counsellingStage = list.find(
                    (stage: any) => String(stage?.name || '').trim().toLowerCase() === 'counselling'
                );
                if (!cancelled) {
                    setState({
                        counsellingStageId: counsellingStage?.id ?? null,
                        counsellingStageLoaded: true,
                    });
                }
            } catch (error) {
                console.log('loadCounsellingStageId error:', error);
                if (!cancelled) {
                    setState({ counsellingStageLoaded: true });
                }
            }
        };
        loadCounsellingStageId();
        loadTelecallerList();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const countsLoadedOnceRef = useRef(false);

    useEffect(() => {
        if (countsLoadedOnceRef.current && state.activeViewTab !== 'cases') return;
        countsLoadedOnceRef.current = true;
        getCounsellingCounts();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        state.dataScope,
        state.telecallerFilter,
        state.counsellorDataTab,
        state.counsellingStageLoaded,
        state.counsellingStageId,
        state.datePeriod,
        state.from_date,
        state.to_date,
        state.activeViewTab,
    ]);


    // Load appointments; the default date filter limits the view to the next five days.
    const appointmentsLoadedOnceRef = useRef(false);
    const casesLoadedOnceRef = useRef(false);

    useEffect(() => {
        if (appointmentsLoadedOnceRef.current && state.activeViewTab !== 'appointments') return;
        appointmentsLoadedOnceRef.current = true;
        let cancelled = false;
        const loadAppointments = async () => {
            setState({ appointmentsLoading: true });
            try {
                const body: {
                    pagination: boolean;
                    counsellor_id?: string | number;
                    search?: string;
                    institution?: string | number;
                    from_appointment_scheduled_date?: string;
                    to_appointment_scheduled_date?: string;
                } = {
                    pagination: false,
                    ...getAppointmentDateRangePayload(),
                };
                if (
                    state.appointmentCounsellorFilter?.value &&
                    String(state.appointmentCounsellorFilter.value) !== 'All Counsellors'
                ) {
                    body.counsellor_id = state.appointmentCounsellorFilter.value;
                }
                const searchQ = String(debouncedSearch || '').trim();
                if (searchQ) {
                    body.search = searchQ;
                }
                if (state.institutionFilter && state.institutionFilter !== 'All Institutions') {
                    body.institution = state.institutionFilter;
                }
                const res: any = await Models.contacts.counselling_appointments_list('', body, 1);
                if (cancelled) return;
                const raw = res?.data || res?.results || (Array.isArray(res) ? res : []);
                const appointments = (Array.isArray(raw) ? raw : [])
                    .map(mapAppointment)
                    .filter((appointment) =>
                        moment(appointment.date_label, 'YYYY-MM-DD', true).isValid()
                    );
                setState({ appointments });
            } catch (error) {
                console.log('counselling_appointments_list error:', error);
            } finally {
                if (!cancelled) setState({ appointmentsLoading: false });
            }
        };
        loadAppointments();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        state.appointmentCounsellorFilter,
        debouncedSearch,
        state.institutionFilter,
        state.datePeriod,
        state.from_date,
        state.to_date,
        state.activeViewTab,
    ]);

    // Load counselling cases using the same contacts list API as the contacts page.
    useEffect(() => {
        if (!state.counsellingStageLoaded) return;
        if (casesLoadedOnceRef.current && state.activeViewTab !== 'cases') return;
        casesLoadedOnceRef.current = true;
        let cancelled = false;
        const getContactList = async () => {
            setState({ loading: true });
            try {
                const params: any = {
                    pagination: false,
                    counselling_status: COUNSELLING_STATUS_BY_TAB[state.counsellingTab],
                    ...getContactDateFilterPayload(),
                };
                applyCasesScopeFilters(params);
                const res: any = await Models.contacts.list(1, params);
                if (cancelled) return;
                const raw = res?.data || res?.results || (Array.isArray(res) ? res : []);
                const contacts = Array.isArray(raw) ? raw : [];
                const items = contacts
                    .map(mapContactToQueueItem)
                    .filter((item: QueueItem | null): item is QueueItem => item !== null);
                setState({ items });
            } catch (error) {
                console.log('getContactList error:', error);
            } finally {
                if (!cancelled) setState({ loading: false });
            }
        };
        getContactList();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        state.dataScope,
        state.telecallerFilter,
        state.counsellingTab,
        state.counsellorDataTab,
        state.counsellingStageLoaded,
        state.counsellingStageId,
        state.datePeriod,
        state.from_date,
        state.to_date,
        state.activeViewTab,
    ]);

    // Counts for counselling tabs — from API
    const counts = state.counsellingCounts;

    // Filtered rows for table
    const filtered = useMemo(() => {
        let rows = [...state.items];

        if (state.counsellingTab === 'pending') {
            rows = rows.filter((r) => r.counselling_status === 'Pending');
        } else if (state.counsellingTab === 'in_progress') {
            rows = rows.filter((r) => r.counselling_status === 'In Progress');
        } else if (state.counsellingTab === 'completed') {
            rows = rows.filter((r) => r.counselling_status === 'Completed');
        }

        const q = debouncedSearch.trim().toLowerCase();
        if (q) {
            rows = rows.filter(
                (r) =>
                    r.student_name.toLowerCase().includes(q) ||
                    r.record_number.toLowerCase().includes(q) ||
                    r.mobile.replace(/\D/g, '').includes(q.replace(/\D/g, '')) ||
                    r.target_programme.toLowerCase().includes(q) ||
                    r.referred_by.toLowerCase().includes(q) ||
                    r.city.toLowerCase().includes(q)
            );
        }

        if (state.institutionFilter !== 'All Institutions') {
            rows = rows.filter((r) => r.institution === state.institutionFilter);
        }

        if (state.from_date || state.to_date) {
            rows = rows.filter((r) => {
                const d = moment(r.followup_date, 'YYYY-MM-DD', true);
                if (!d.isValid()) return true;
                if (state.from_date && d.isBefore(moment(state.from_date).startOf('day'))) return false;
                if (state.to_date && d.isAfter(moment(state.to_date).endOf('day'))) return false;
                return true;
            });
        }

        return rows;
    }, [
        state.items,
        state.counsellingTab,
        debouncedSearch,
        state.institutionFilter,
        state.from_date,
        state.to_date,
    ]);

    const totalFiltered = filtered.length;
    const paginated = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filtered.slice(start, start + state.recordsPerPage);
    }, [filtered, state.currentPage, state.recordsPerPage]);

    // Handlers

    const handleEditContact = () => {
        const target = state.viewingContact || state.actionRow?.allData || state.actionRow;
        if (!target?.id) {
            Failure('Contact not found');
            return;
        }
        setState({ editingContact: target, isOpenAddContact: true });
    };
    
    const handlePeriodChange = (period: PeriodOption) => {
        if (period === 'Custom') {
            const today = moment().startOf('day').toDate();
            setState({
                datePeriod: period,
                from_date: state.from_date || today,
                to_date: state.to_date || today,
                currentPage: 1,
                appointmentPage: 1,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        setState({
            datePeriod: period,
            from_date: from,
            to_date: to,
            currentPage: 1,
            appointmentPage: 1,
        });
    };

    const clearCustomDates = () => {
        setState({
            datePeriod: 'All',
            from_date: null,
            to_date: null,
            currentPage: 1,
            appointmentPage: 1,
        });
    };

    const handleResetAllFilters = () => {
        setState({
            search: '',
            institutionFilter: 'All Institutions',
            telecallerFilter: null,
            appointmentCounsellorFilter: null,
            dataScope: 'team',
            counsellorDataTab: 'created',
            datePeriod: 'All',
            from_date: null,
            to_date: null,
            currentPage: 1,
            appointmentPage: 1,
        });
    };

    const periodChipLabel =
        state.datePeriod === 'Custom'
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD/MM/YYYY') : '…'} – ${state.to_date ? moment(state.to_date).format('DD/MM/YYYY') : '…'
            }`
            : `Period: ${state.datePeriod}`;

    const findOrBuildItemFromAppointment = (appt: AppointmentItem): QueueItem => {
        const existing = state.items.find(
            (i) => i.enquiry_id === appt.contact_id || i.record_number === appt.record_number
        );
        if (existing) return existing;
        return {
            id: appt.contact_id,
            enquiry_id: appt.contact_id,
            record_number: appt.record_number,
            student_name: appt.student_name,
            city: appt.city,
            mobile: appt.mobile,
            email: appt.email,
            institution: appt.institution,
            target_programme: appt.course,
            referred_by: appt.counsellor_name,
            last_outcome: appt.call_outcome,
            call_count: appt.call_attempts,
            last_call_when: '',
            last_call_by: '',
            called_today: false,
            counselling_status: normalizeCounsellingStatus(appt.counselling_status || appt.status),
            followup_status: normalizeFollowUpStatus('', appt.follow_up_date || appt.date_label),
            followup_date: appt.follow_up_date || appt.date_label,
            followup_time: appt.follow_up_time || appt.time,
            next_action: appt.notes,
            current_stage: appt.admission_stage || 'Counselling',
            assigned_counsellor: appt.counsellor_name,
            notes: appt.notes,
        };
    };

    const openCallUpdate = (row: QueueItem) =>
        setState({ actionRow: row, isOpenCallUpdate: true, openRowMenuId: null, rowMenuPos: null });

    const openViewDetails = (row: QueueItem) =>
        setState({
            actionRow: row,
            detailsInitialTab: 'overview',
            isOpenViewDetails: true,
            openRowMenuId: null,
            rowMenuPos: null,
        });

    const openUpdateStage = (row: QueueItem) =>
        setState({
            actionRow: row,
            detailsInitialTab: 'counselling',
            isOpenViewDetails: true,
            openRowMenuId: null,
            rowMenuPos: null,
        });

    const openScheduleModal = (row: QueueItem) =>
        setState({
            actionRow: row,
            isOpenSchedule: true,
            openRowMenuId: null,
            rowMenuPos: null,
            scheduleDate: row.followup_date ? moment(row.followup_date).toDate() : moment().add(1, 'day').toDate(),
            scheduleTime: row.followup_time || '',
            scheduleStaff:
                followupStaffOptions.find((o) => o.value === row.assigned_counsellor)?.value || '',
            scheduleAgenda: '',
        });

    const handleWhatsApp = (row: QueueItem) => {
        navigateToContactChat(router, '/apps/chat', row, row.mobile);
    };

    const handleSendEmail = (row: QueueItem) => {
        requestSendEmail({
            contact: row,
            send: (email) => {
                navigateToContactEmail(router, '/email', email);
            },
            onUpdated: (email) => {
                setState({
                    items: state.items.map((item: QueueItem) =>
                        item.id === row.id ? { ...item, email } : item
                    ),
                });
            },
        });
    };

    const submitScheduleFollowup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!state.actionRow) return;
        if (!state.scheduleDate) {
            Failure('Please select a follow-up date');
            return;
        }
        try {
            setState({ scheduleSubmitting: true });
            const dateStr = moment(state.scheduleDate).format('YYYY-MM-DD');
            const staffName = String(state.scheduleStaff).split(' (')[0];
            const isToday = dateStr === TODAY_STR;
            const isPast = moment(dateStr).isBefore(TODAY_STR, 'day');
            const nextFollowupStatus: FollowUpStatus = isToday ? 'Due Today' : isPast ? 'Overdue' : 'Upcoming';

            await (Models.contact as any).counsellor
                ?.schedule_followup(state.actionRow.enquiry_id || state.actionRow.id, {
                    followup_date: dateStr,
                    followup_time: state.scheduleTime,
                    agenda_notes: state.scheduleAgenda.trim(),
                    student_name: state.actionRow.student_name,
                    target_programme: state.actionRow.target_programme,
                })
                .catch(() => null);

            setState({
                items: state.items.map((item) =>
                    item.id === state.actionRow?.id
                        ? {
                            ...item,
                            followup_date: dateStr,
                            followup_time: state.scheduleTime,
                            followup_status: nextFollowupStatus,
                            assigned_counsellor: staffName,
                            next_action: state.scheduleAgenda.trim() || item.next_action,
                        }
                        : item
                ),
                isOpenSchedule: false,
                scheduleSubmitting: false,
                actionRow: null,
            });
            Success('Follow-up scheduled');
        } catch {
            setState({ scheduleSubmitting: false });
            Failure('Failed to schedule follow-up');
        }
    };

    const mapToSidebar = (row: QueueItem | null): ContactDetailData | null => {
        if (!row) return null;
        return {
            id: String(row.id || (row as any).allData?.id || row.enquiry_id || ''),
            studentName: row.student_name,
            recordNumber: row.record_number,
            statusBadge: row.current_stage || row.counselling_status,
            mobile: row.mobile,
            email: row.email,
            city: row.city,
            schoolType:
                (row as any).allData?.schoolType ||
                (row as any).allData?.schoolTypeName ||
                undefined,
            schoolTypeId:
                (row as any).allData?.schoolTypeId ??
                (row as any).allData?.school_type_id ??
                null,
            institution: row.institution,
            course: row.target_programme,
            lastOutcome: row.last_outcome,
            nextAction: row.next_action,
            assignedOwner: row.assigned_counsellor,
            followUpOwner: row.referred_by,
            callsAttempted: row.call_count,
            callsConnected: Math.max(0, row.call_count - 1),
            followUpStatus:
                row.followup_status ||
                (row as any).allData?.followUpStatus ||
                (row as any).allData?.follow_up_status ||
                (row as any).followUpStatus ||
                null,
            nextFollowUpDate:
                row.followup_date ||
                (row as any).allData?.nextFollowUpDate ||
                (row as any).nextFollowUpDate ||
                null,
            nextFollowUpTime:
                row.followup_time ||
                (row as any).allData?.nextFollowUpTime ||
                (row as any).nextFollowUpTime ||
                null,
            academicYear: getActiveAcademicYearLabel(),
        };
    };

    const appointmentColumns = [
        {
            accessor: 'student_name',
            title: 'Student',
            render: (row: AppointmentItem) => (
                <button
                    type="button"
                    className="flex flex-col text-left"
                    onClick={() => openViewDetails(findOrBuildItemFromAppointment(row))}
                >
                    <span className="body-text font-semibold text-primary hover:text-green">
                        {row.student_name || '—'}
                    </span>
                    <span className="body-sub-text mt-0.5 text-secondary">
                        {row.record_number || '—'}
                    </span>
                </button>
            ),
        },
        {
            accessor: 'date_label',
            title: 'Date & Time',
            render: (row: AppointmentItem) => (
                <div className="flex flex-col">
                    <span className="body-text font-semibold text-primary">
                        {formatDisplayDate(row.date_label) || '—'}
                    </span>
                    <span className="body-sub-text mt-0.5 font-mono text-secondary">{row.time || '—'}</span>
                </div>
            ),
        },
        {
            accessor: 'course',
            title: 'Interested Course',
            render: (row: AppointmentItem) => (
                <div className="flex max-w-[220px] flex-col">
                    {/* <span className="body-text truncate font-semibold text-primary">
                        {row.institution || '—'}
                    </span> */}
                    <span className="body-text truncate text-primary" title={row.course}>
                        {row.course || '—'}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'referred_by_staff_name',
            title: 'Referred From',
            render: (row: AppointmentItem) => (
                <span className="body-text font-medium text-primary">
                    {row.referred_by_staff_name || '—'}
                </span>
            ),
        },
        // {
        //     accessor: 'mode',
        //     title: 'Mode',
        //     render: (row: AppointmentItem) => (
        //         <span className="body-text text-primary">{row.mode || '—'}</span>
        //     ),
        // },
        {
            accessor: 'status',
            title: 'Appointment Status',
            render: (row: AppointmentItem) =>
                row.status ? (
                    <span
                        className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                            row.status
                        )}`}
                    >
                        {row.status}
                    </span>
                ) : (
                    <span className="body-sub-text text-secondary">—</span>
                ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: AppointmentItem) => {
                const queueItem = findOrBuildItemFromAppointment(row);
                return (
                    <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                        {/* <button
                            type="button"
                            className="btn-sm-green"
                            onClick={() => openCallUpdate(queueItem)}
                        >
                            <PhoneCall />
                            <span>Call &amp; Update</span>
                        </button> */}
                        <button
                            type="button"
                            className="btn-sm-outline"
                            onClick={() => openViewDetails(queueItem)}
                        >
                            <span>Update & View</span>
                        </button>
                    </div>
                );
            },
        },
    ];

    const columns = [
        {
            accessor: 'record_number',
            title: 'Record Number',
            render: (row: QueueItem) => (
                <span className="record-number">{row.record_number}</span>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student Name',
            render: (row: QueueItem) => (
                <button
                    type="button"
                    className="flex flex-col text-left cursor-pointer"
                    onClick={() => openViewDetails(row)}
                >
                    <span className="body-text text-left font-semibold text-primary hover:text-green">
                        {row.student_name}
                    </span>
                    {/* <span className="body-sub-text mt-0.5 text-secondary">{row.city || '—'}</span> */}
                </button>
            ),
        },
        {
            accessor: 'city',
            title: 'City',
            render: (row: QueueItem) => (
                <span className="body-text whitespace-nowrap font-semibold text-primary">
                    {row.city || '—'}
                </span>
            ),
        },
        {
            accessor: 'mobile',
            title: 'Mobile',
            render: (row: QueueItem) => (
                <span className="body-text whitespace-nowrap font-semibold text-primary">
                    {row.mobile || '—'}
                </span>
            ),
        },
        {
            accessor: 'target_programme',
            title: 'Interested Course',
            render: (row: QueueItem) => (
                <div className="flex max-w-[200px] flex-col">
                    {/* <span className="body-text truncate font-semibold text-primary">
                        {row.institution || '—'}
                    </span> */}
                    <span className="body-text truncate font-normal text-primary" title={row.target_programme}>
                        {row.target_programme || '—'}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'assigned_to',
            title: 'Assigned To',
            render: (row: QueueItem) => <AssignedToCell row={row} />,
        },
        {
            accessor: 'counsellor_id',
            title: 'Counselling Allocated',
            render: (row: QueueItem) => {
                const matched =
                    row.counsellor_id != null && row.counsellor_id !== ''
                        ? state.telecallerOptions.find(
                              (opt) => String(opt.value) === String(row.counsellor_id)
                          )
                        : null;
                const display =
                    row.counsellor_name ||
                    (matched ? matched.label : '') ||
                    (row.counsellor_id != null && row.counsellor_id !== ''
                        ? `Counsellor #${row.counsellor_id}`
                        : '');
                return (
                    <span className="body-text whitespace-nowrap font-medium text-primary">
                        {display || '—'}
                    </span>
                );
            },
        },
        {
            accessor: 'assigned_by',
            title: 'Assigned By',
            render: (row: QueueItem) => <AssignedByCell row={row} />,
        },
        ...(hasSelectedCounsellor && state.counsellorDataTab === 'counselling_allocated'
            ? [
                {
                    accessor: 'referred_by_staff_name',
                    title: 'Referred From',
                    render: (row: QueueItem) => (
                        <span className="body-text font-medium text-primary">
                            {row.referred_by_staff_name || '—'}
                        </span>
                    ),
                },
            ]
            : []),
        {
            accessor: 'current_stage',
            title: 'Stage',
            render: (row: QueueItem) => {
                const stage = row.current_stage || 'New';
                return (
                    <span
                        className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${getStageBadgeClass(
                            stage
                        )}`}
                    >
                        {stage}
                    </span>
                );
            },
        },
        {
            accessor: 'last_outcome',
            title: 'Last Call & Outcome',
            render: (row: QueueItem) => (
                <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                        <span
                            className={`body-text font-semibold ${OUTCOME_TEXT_CLASS[row.last_outcome] || 'text-primary'
                                }`}
                        >
                            {row.last_outcome || '—'}
                        </span>
                        {/* <span className="body-sub-text font-medium text-muted">({row.call_count})</span> */}
                    </div>
                    {(row.last_call_when || row.last_call_by) && (
                        <span className="body-sub-text mt-0.5 line-clamp-2 max-w-[195px] text-secondary">
                            {[row.last_call_when, row.last_call_by].filter(Boolean).join(' · ')}
                        </span>
                    )}
                </div>
            ),
        },
        {
            accessor: 'counselling_status',
            title: 'Counselling Status',
            render: (row: QueueItem) => (
                <span
                    className={`body-sub-text inline-flex rounded-md px-2 py-0.5 font-semibold ${COUNSELLING_STATUS_BADGE_CLASS[row.counselling_status] ||
                        'bg-[#f3f4f6] text-[#4b5563] dark:bg-gray-800 dark:text-gray-300'
                        }`}
                >
                    {row.counselling_status || '—'}
                </span>
            ),
        },
        {
            accessor: 'followup_status',
            title: 'Scheduled Follow-up',
            render: (row: QueueItem) => {
                const hasFollowUpDate =
                    Boolean(row.followup_date) && moment(row.followup_date).isValid();
                return (
                    <div className="flex flex-col">
                        <span
                            className={`body-sub-text inline-flex w-fit rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                                row.followup_status
                            )}`}
                        >
                            {row.followup_status}
                        </span>
                        {hasFollowUpDate && (
                            <span className="body-sub-text mt-0.5 font-mono font-medium text-secondary">
                                {moment(row.followup_date).format('DD/MM/YYYY')}
                            </span>
                        )}
                        {row.next_action && (
                            <span className="body-sub-text mt-0.5 line-clamp-1 max-w-[205px] text-secondary">
                                {row.next_action}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: QueueItem) => {
                const menuOpen = state.openRowMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-center gap-2 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* <button type="button" className="btn-sm-green" onClick={() => openCallUpdate(row)}>
                            <PhoneCall />
                            <span>Call &amp; Update</span>
                        </button> */}
                        {/* <button type="button" className="btn-sm-outline" onClick={() => openScheduleModal(row)}>
                            <CalendarClock className="text-dgreen" />
                            <span>Schedule Follow-up</span>
                        </button> */}
                        <button type="button" className="btn-sm-outline" onClick={() => openViewDetails(row)}>
                            <span>Update & View</span>
                        </button>
                        <button
                            type="button"
                            className="btn-icon shrink-0"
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
                                        left: Math.max(8, rect.right - 208),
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
        ? state.items.find((r) => r.id === state.openRowMenuId) || null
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
                        className="fixed z-[100] w-52 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-[#0e1726]"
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
                            onClick={() => openUpdateStage(menuRow)}
                        >
                            <ClipboardCheck />
                            <span>Update Counselling</span>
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
                <title>Counselling Queue - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* Header — title | Add Contact */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between flex-wrap">
                <div>
                    <h1 className="page-title">Counselling Queue</h1>
                    <p className="page-subtitle">{getActiveAcademicYearLabel()}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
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

            {/* Tabs */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="contacts-category-tabs">
                    {(
                        [
                            { key: 'cases', label: 'Counselling Cases', count: counts.allCases },
                            { key: 'appointments', label: 'Scheduled Appointments', count: filteredAppointments.length },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            className={`contacts-category-tab ${state.activeViewTab === tab.key ? 'is-active' : ''
                                }`}
                            onClick={() => setState({ activeViewTab: tab.key, currentPage: 1, appointmentPage: 1 })}
                        >
                            <span>{tab.label}</span>
                            <span className="contacts-category-tab__count">{tab.count}</span>
                        </button>
                    ))}
                </div>

                {state.activeViewTab === 'cases' && (
                    <div className="contacts-category-tabs">
                        {DATA_SCOPE_TABS.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                className={`contacts-category-tab ${state.dataScope === tab.key ? 'is-active' : ''
                                    }`}
                                onClick={() => {
                                    if (state.dataScope === tab.key) return;
                                    setState({
                                        dataScope: tab.key,
                                        ...(tab.key === 'own'
                                            ? { telecallerFilter: null, counsellorDataTab: 'created' }
                                            : {}),
                                        currentPage: 1,
                                    });
                                }}
                            >
                                <span>{tab.label}</span>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Filters card (same UI as follow_ups page) */}
            <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                <div
                    className={`contacts-filters__row items-center ${
                        state.activeViewTab === 'cases' && state.dataScope === 'own'
                            ? ''
                            : 'contacts-filters__row--3'
                    }`}
                >
                    <TextInput
                        value={state.search}
                        onChange={(val: string) =>
                            setState({ search: val, currentPage: 1, appointmentPage: 1 })
                        }
                        placeholder="Search student, course, mobile..."
                        bgColor="#f7f9f7"
                        icon={<Search />}
                        className="!font-medium"
                    />
                    <CustomSelect
                        options={institutionOptions}
                        value={
                            institutionOptions.find((o) => o.value === state.institutionFilter) ||
                            institutionOptions[0]
                        }
                        onChange={(opt) =>
                            setState({
                                institutionFilter: opt ? String(opt.value) : 'All Institutions',
                                currentPage: 1,
                                appointmentPage: 1,
                            })
                        }
                        placeholder="All Institutions"
                        isClearable={false}
                        isSearchable={false}
                        bgColor="#f7f9f7"
                    />
                    {state.activeViewTab === 'appointments' ? (
                        <CustomSelect
                            options={appointmentCounsellorOptions}
                            value={
                                appointmentCounsellorOptions.find((option) =>
                                    state.appointmentCounsellorFilter
                                        ? String(option.value) ===
                                        String(state.appointmentCounsellorFilter.value)
                                        : option.value === 'All Counsellors'
                                ) || appointmentCounsellorOptions[0]
                            }
                            onChange={(option) =>
                                setState({
                                    appointmentCounsellorFilter:
                                        option?.value === 'All Counsellors' ? null : option,
                                    appointmentPage: 1,
                                })
                            }
                            loadMore={loadMoreTelecallerList}
                            loading={state.telecallerLoading}
                            placeholder="All Counsellors"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                        />
                    ) : state.dataScope === 'team' ? (
                        <CustomSelect
                            options={state.telecallerOptions}
                            value={state.telecallerFilter || state.telecallerOptions[0] || null}
                            onChange={(opt) => {
                                const nextFilter =
                                    opt?.value === 'All Telecallers' ? null : opt || null;
                                setState({
                                    telecallerFilter: nextFilter,
                                    counsellorDataTab: nextFilter ? state.counsellorDataTab : 'created',
                                    currentPage: 1,
                                });
                            }}
                            loadMore={loadMoreTelecallerList}
                            loading={state.telecallerLoading}
                            placeholder="All Counsellors"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                        />
                    ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        {state.activeViewTab === 'cases' && (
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
                        )}

                        {(state.activeViewTab === 'appointments' ||
                            state.datePeriod === 'Custom') && (
                                <div className="contacts-custom-range">
                                    <DatePicker
                                        selected={state.from_date}
                                        onChange={(date: Date | null) => {
                                            const nextTo =
                                                state.to_date &&
                                                    date &&
                                                    moment(state.to_date).isBefore(date)
                                                    ? date
                                                    : state.to_date;
                                            setState({
                                                from_date: date,
                                                to_date: nextTo,
                                                datePeriod: date || nextTo ? 'Custom' : 'All',
                                                currentPage: 1,
                                                appointmentPage: 1,
                                            });
                                        }}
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
                                            setState({
                                                to_date: date,
                                                datePeriod: state.from_date || date ? 'Custom' : 'All',
                                                currentPage: 1,
                                                appointmentPage: 1,
                                            })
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
                                    {(state.from_date || state.to_date || state.datePeriod === 'Custom') && (
                                        <button
                                            type="button"
                                            onClick={clearCustomDates}
                                            className="btn-icon-ghost"
                                            aria-label="Clear custom dates"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    )}
                                </div>
                            )}
                    </div>
                </div>

                {(state.search.trim() ||
                    state.institutionFilter !== 'All Institutions' ||
                    (state.activeViewTab === 'appointments' &&
                        state.appointmentCounsellorFilter?.value &&
                        String(state.appointmentCounsellorFilter.value) !== 'All Counsellors') ||
                    (state.activeViewTab === 'cases' && hasSelectedCounsellor) ||
                    (state.activeViewTab === 'cases' &&
                        hasSelectedCounsellor &&
                        state.counsellorDataTab !== 'created') ||
                    state.datePeriod !== 'All') && (
                        <div className="contacts-filters__active">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            {state.search.trim() && (
                                <span className="filter-chip">
                                    Search: &ldquo;{state.search.trim()}&rdquo;
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({ search: '', currentPage: 1, appointmentPage: 1 })
                                        }
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.institutionFilter !== 'All Institutions' && (
                                <span className="filter-chip">
                                    Institution: {state.institutionFilter}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                institutionFilter: 'All Institutions',
                                                currentPage: 1,
                                                appointmentPage: 1,
                                            })
                                        }
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.activeViewTab === 'appointments' &&
                                state.appointmentCounsellorFilter?.value &&
                                String(state.appointmentCounsellorFilter.value) !== 'All Counsellors' && (
                                    <span className="filter-chip">
                                        Counsellor: {state.appointmentCounsellorFilter.label}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({
                                                    appointmentCounsellorFilter: null,
                                                    appointmentPage: 1,
                                                })
                                            }
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </span>
                                )}
                            {state.activeViewTab === 'cases' && hasSelectedCounsellor && (
                                <span className="filter-chip">
                                    Counsellor: {state.telecallerFilter!.label}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                telecallerFilter: null,
                                                counsellorDataTab: 'created',
                                                currentPage: 1,
                                            })
                                        }
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {state.activeViewTab === 'cases' &&
                                hasSelectedCounsellor &&
                                state.counsellorDataTab !== 'created' && (
                                    <span className="filter-chip">
                                        View:{' '}
                                        {COUNSELLOR_DATA_TABS.find(
                                            (t) => t.key === state.counsellorDataTab
                                        )?.label || state.counsellorDataTab}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({
                                                    counsellorDataTab: 'created',
                                                    currentPage: 1,
                                                })
                                            }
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

            {/* ============================================================== */}
            {/* Upcoming Appointments                                         */}
            {/* ============================================================== */}
            {state.activeViewTab === 'appointments' && (
                <div className="overview-panel contacts-data-table-wrap">
                    <DataTable
                        className="contacts-data-table table-responsive"
                        minHeight={240}
                        records={paginatedAppointments}
                        columns={appointmentColumns}
                        fetching={state.appointmentsLoading}

                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No data found"
                    />

                    <div className="contacts-data-table-footer">
                        <Pagination
                            totalPage={filteredAppointments.length}
                            pageSize={state.appointmentRecordsPerPage}
                            currentPages={state.appointmentPage}
                            activeNumber={(page: number) => setState({ appointmentPage: page })}
                            infoLabel="appointments"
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
                                                value: String(state.appointmentRecordsPerPage),
                                                label: String(state.appointmentRecordsPerPage),
                                            }}
                                            onChange={(opt) =>
                                                setState({
                                                    appointmentRecordsPerPage: Number(opt?.value || 10),
                                                    appointmentPage: 1,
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

            {state.activeViewTab === 'cases' && (
                <>
                    {/* Counselling Sub-tabs */}
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="contacts-category-tabs">
                            {(
                                [
                                    { key: 'all', label: 'All Cases', count: counts.allCases },
                                    { key: 'pending', label: 'Pending', count: counts.pending },
                                    { key: 'in_progress', label: 'In Progress', count: counts.inProgress },
                                    { key: 'completed', label: 'Completed', count: counts.completed },
                                ] as const
                            ).map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    className={`contacts-category-tab ${state.counsellingTab === tab.key ? 'is-active' : ''
                                        }`}
                                    onClick={() => setState({ counsellingTab: tab.key, currentPage: 1 })}
                                >
                                    <span>{tab.label}</span>
                                    <span className="contacts-category-tab__count">{tab.count}</span>
                                </button>
                            ))}
                        </div>

                        {hasSelectedCounsellor && (
                            <div className="contacts-category-tabs">
                                {COUNSELLOR_DATA_TABS.map((tab) => (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        className={`contacts-category-tab ${state.counsellorDataTab === tab.key ? 'is-active' : ''
                                            }`}
                                        onClick={() =>
                                            setState({ counsellorDataTab: tab.key, currentPage: 1 })
                                        }
                                    >
                                        <span>{tab.label}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* ============================================================== */}
                    {/* Counselling data table                                        */}
                    {/* ============================================================== */}
                    <div
                        className={`overview-panel contacts-data-table-wrap ${state.openRowMenuId ? 'is-menu-open' : ''
                            }`}
                    >
                        <DataTable
                            className="contacts-data-table table-responsive"
                            minHeight={240}
                            records={paginated}
                            columns={columns as any}
                            fetching={state.loading}

                            withBorder={false}
                            highlightOnHover
                            noRecordsText="No data found"
                        />

                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={totalFiltered || 1}
                                pageSize={state.recordsPerPage}
                                currentPages={state.currentPage}
                                activeNumber={(page: number) => setState({ currentPage: page })}
                                infoLabel="cases"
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

            {/* ============================================================== */}
            {/* REUSABLE MODALS & DRAWERS (Same as own_dashboard & all_contacts) */}
            {/* ============================================================== */}
            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false })}
                onSave={() => {
                    Success('Contact added');
                    setState({ isOpenAddContact: false });
                }}
                mode="admin"
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={() => setState({ isOpenCallUpdate: false, actionRow: null })}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                mobile={state.actionRow?.mobile}
                statusBadge={state.actionRow?.current_stage || state.actionRow?.counselling_status}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                course={state.actionRow?.target_programme}
                city={state.actionRow?.city}
                callsAttempted={state.actionRow?.call_count ?? 1}
                callsConnected={Math.max(0, (state.actionRow?.call_count ?? 1) - 1)}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() => setState({ isOpenViewDetails: false, actionRow: null })}
                contact={mapToSidebar(state.actionRow)}
                initialTab={state.detailsInitialTab}
                mode="counsellor"
                onEditContact={handleEditContact}
                
            />

            <UpdateAdmissionStageModal
                open={state.isOpenUpdateStage}
                onClose={() => setState({ isOpenUpdateStage: false, actionRow: null })}
                contactId={state.actionRow?.id || state.actionRow?.enquiry_id}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                currentStage={state.actionRow?.current_stage || state.actionRow?.counselling_status}
                initialCounsellorId={
                    (state.actionRow as any)?.counsellor_id ||
                    (state.actionRow as any)?.assigned_to_id ||
                    null
                }
                initialCounsellorName={state.actionRow?.assigned_counsellor || null}
                onConfirm={({ stage }) => {
                    const label = String(stage.label || '');
                    const nextStatus: CounsellingStatus =
                        label === 'Admitted' || label === 'Not Interested'
                            ? 'Completed'
                            : label === 'Applied' || label === 'Documents Pending' || label === 'Fee Pending'
                                ? 'In Progress'
                                : 'Pending';
                    if (state.actionRow) {
                        setState({
                            items: state.items.map((item) =>
                                item.id === state.actionRow?.id || item.record_number === state.actionRow?.record_number
                                    ? {
                                        ...item,
                                        current_stage: label || item.current_stage,
                                        counselling_status: nextStatus,
                                    }
                                    : item
                            ),
                        });
                    }
                    Success('Status updated');
                }}
            />

            {/* Schedule Follow-up Modal */}
            <Modal
                open={state.isOpenSchedule}
                close={() => setState({ isOpenSchedule: false, actionRow: null })}
                maxWidth="max-w-lg"
                addHeader={
                    <div className="py-1">
                        <div className="section-title !text-[16px]">Schedule Counselling Follow-up</div>
                        <p className="page-subtitle !mt-0.5">
                            {state.actionRow?.student_name || 'Student'} · {state.actionRow?.record_number}
                        </p>
                    </div>
                }
                renderComponent={() => (
                    <form onSubmit={submitScheduleFollowup} className="space-y-4" noValidate>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label className="field-label">
                                    Follow-up Date <span className="text-red-500">*</span>
                                </label>
                                <div className="contacts-custom-range !w-full !justify-between">
                                    <DatePicker
                                        selected={state.scheduleDate}
                                        onChange={(date: Date | null) => setState({ scheduleDate: date })}
                                        dateFormat="dd/MM/yyyy"
                                        customInput={<RangeDateButton date={state.scheduleDate} />}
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
                                    value={state.scheduleTime}
                                    onChange={(v: string) => setState({ scheduleTime: v })}
                                    placeholder=""
                                    bgColor="#ffffff"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="field-label">Responsible Counsellor / Staff</label>
                            <CustomSelect
                                options={followupStaffOptions}
                                value={
                                    followupStaffOptions.find((o) => o.value === state.scheduleStaff) || null
                                }
                                onChange={(opt) =>
                                    setState({
                                        scheduleStaff: opt ? String(opt.value) : '',
                                    })
                                }
                                isClearable
                                isSearchable={false}
                                bgColor="#ffffff"
                            />
                        </div>

                        <TextArea
                            title="Agenda / Next Action"
                            value={state.scheduleAgenda}
                            onChange={(v: string) => setState({ scheduleAgenda: v })}
                            placeholder="e.g. Confirm hostel reservation & scholarship document checklist"
                            rows={3}
                        />

                        <div className="flex items-center justify-end gap-2.5 border-t border-gray-100 pt-4">
                            <button
                                type="button"
                                className="btn-action-outline !py-2 !text-[13px]"
                                onClick={() => setState({ isOpenSchedule: false, actionRow: null })}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={state.scheduleSubmitting}
                                className="btn-action-solid !py-2 !text-[13px] disabled:opacity-60"
                            >
                                {state.scheduleSubmitting ? 'Saving...' : 'Schedule Follow-up'}
                            </button>
                        </div>
                    </form>
                )}
            />
        </div>
    );
};

export default PrivateRouter(CounsellorQueuePage);
