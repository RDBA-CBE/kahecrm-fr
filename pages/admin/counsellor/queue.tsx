import React, { useEffect, useMemo } from 'react';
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
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import ContactDetailSidebar, { ContactDetailData, ContactDetailTab } from '@/components/KAHE/ContactDetailSidebar';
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
type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';
type CounsellingStatus = 'Pending' | 'In Progress' | 'Completed';
type FollowUpStatus = string;
type QueueOption = { value: string; label: string };

const COUNSELLING_STATUS_BY_TAB: Record<CounsellingTab, CounsellingStatus | 'all'> = {
    pending: 'Pending',
    in_progress: 'In Progress',
    completed: 'Completed',
    all: 'all',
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
    notes?: string;
}

interface AppointmentItem {
    id: string;
    contact_id: string;
    record_number: string;
    student_name: string;
    date_label: string;
    time: string;
    mode: string;
    course: string;
    institution: string;
    mobile: string;
    city: string;
    counsellor_name: string;
    status: string;
    notes: string;
    follow_up_date: string;
    follow_up_time: string;
}

interface AppointmentContact {
    student_name: string;
    record_number: string;
    course: string;
    institution: string;
    mobile: string;
    city: string;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const ROLE_OPTIONS = [
    { value: 'all', label: 'All Users' },
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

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

const TODAY_STR = moment().format('YYYY-MM-DD');

// =============================================================================
// HELPERS
// =============================================================================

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
    const assignedTo =
        typeof item.assigned_to === 'object' && item.assigned_to
            ? `${item.assigned_to.first_name || ''} ${item.assigned_to.last_name || ''}`.trim() ||
              item.assigned_to.username ||
              ''
            : item.assigned_to || '';
    const assignedCounsellor =
        item.referredByStaffName || item.referred_by || item.assignedToName || assignedTo || '';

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
        referred_by: assignedCounsellor,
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
        assigned_counsellor: assignedCounsellor,
        notes: item.remarks || item.notes || '',
    };
};

const mapAppointment = (item: any): AppointmentItem => {
    const contact = item.contact && typeof item.contact === 'object' ? item.contact : {};
    const appointmentDate = item.date || item.appointment_date || item.scheduled_date || '';
    return {
        id: String(item.id || item.appointment_id || ''),
        contact_id: String(
            item.contactId ||
                item.contact_id ||
                item.studentId ||
                item.student_id ||
                contact.id ||
                ''
        ),
        record_number:
            item.record_number ||
            item.enquiry_id ||
            item.enquiryId ||
            contact.enquiryId ||
            contact.enquiry_id ||
            '',
        student_name:
            capitalizeFLetter(
                item.studentName ||
                    item.student_name ||
                    contact.studentName ||
                    contact.student_name ||
                    ''
            ) || '',
        date_label: moment(appointmentDate).isValid()
            ? moment(appointmentDate).format('YYYY-MM-DD')
            : '',
        time: item.time || item.appointment_time || '',
        mode: item.mode || item.appointment_mode || '',
        course:
            item.course ||
            item.interestedCourse ||
            item.target_course ||
            contact.interestedCourse ||
            contact.target_course ||
            '',
        institution:
            item.institution ||
            item.interestedInstitution ||
            contact.interestedInstitution ||
            contact.institution ||
            '',
        mobile: String(item.mobile || item.contact_number || contact.mobile || ''),
        city: capitalizeFLetter(item.city?.city_name || item.city || contact.city?.city_name || contact.city) || '',
        counsellor_name: item.counsellorName || item.counsellor_name || '',
        status: String(item.status || item.appointment_status || ''),
        notes: item.notes || '',
        follow_up_date: item.followUpDate || item.follow_up_date || '',
        follow_up_time: item.followUpTime || item.follow_up_time || '',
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
    const [state, setState] = useSetState({
        counsellingTab: 'pending' as CounsellingTab,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        search: '',
        institutionFilter: 'All Institutions',
        roleFilter: ROLE_OPTIONS[0] as { value: string; label: string } | null,
        telecallerFilter: null as { value: string | number; label: string } | null,
        telecallerOptions: [{ value: 'All Telecallers', label: 'Select users' }] as {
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
        appointmentContacts: {} as Record<string, AppointmentContact>,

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
            new Set<string>(state.items.map((item) => item.institution).filter(Boolean))
        );
        return [
            { value: 'All Institutions', label: 'All Institutions' },
            ...institutions.map((institution) => ({ value: institution, label: institution })),
        ];
    }, [state.items]);
    const followupStaffOptions = useMemo<QueueOption[]>(() => {
        const staff = Array.from(
            new Set<string>(state.items.map((item) => item.assigned_counsellor).filter(Boolean))
        );
        return staff.map((name) => ({ value: name, label: name }));
    }, [state.items]);

    const loadTelecallerList = async (role?: string | null) => {
        const roleValue = role ?? state.roleFilter?.value ?? null;
        if (!roleValue) {
            setState({
                telecallerOptions: [{ value: 'All Telecallers', label: 'Select users' }],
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
            const opts = [
                { value: 'All Telecallers', label: 'Select users' },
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
            console.error('loadTelecallerList error:', error);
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
            console.error('loadMoreTelecallerList error:', error);
        }
    };

    useEffect(() => {
        loadTelecallerList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Load upcoming appointments for the next five days.
    useEffect(() => {
        let cancelled = false;
        const loadAppointments = async () => {
            try {
                const dateFrom = moment().startOf('day');
                const dateTo = moment().add(4, 'days').endOf('day');
                const res: any = await Models.contacts.counselling_appointments_list(
                    '',
                    { pagination: false },
                    1
                );
                if (cancelled) return;
                const raw = res?.data || res?.results || (Array.isArray(res) ? res : []);
                const appointments = (Array.isArray(raw) ? raw : [])
                    .map(mapAppointment)
                    .filter((appointment) => {
                        const date = moment(appointment.date_label, 'YYYY-MM-DD', true);
                        return (
                            date.isValid() &&
                            !date.isBefore(dateFrom, 'day') &&
                            !date.isAfter(dateTo, 'day')
                        );
                    });
                setState({ appointments });
            } catch (error) {
                console.error('counselling_appointments_list error:', error);
            }
        };
        loadAppointments();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Load counselling cases using the same contacts list API as the contacts page.
    useEffect(() => {
        let cancelled = false;
        const getContactList = async () => {
            setState({ loading: true });
            try {
                const params: any = { pagination: false };
                if (state.roleFilter?.value) {
                    params.role = state.roleFilter.value;
                }
                if (
                    state.telecallerFilter?.value &&
                    String(state.telecallerFilter.value) !== 'All Telecallers'
                ) {
                    params.staff_id = state.telecallerFilter.value;
                }
                params.counselling_status = COUNSELLING_STATUS_BY_TAB[state.counsellingTab];
                const res: any = await Models.contacts.list(1, params);
                if (cancelled) return;
                const raw = res?.data || res?.results || (Array.isArray(res) ? res : []);
                const contacts = Array.isArray(raw) ? raw : [];
                const appointmentContacts = contacts.reduce(
                    (lookup: Record<string, AppointmentContact>, contact: any) => {
                        if (!contact?.id) return lookup;
                        lookup[String(contact.id)] = {
                            student_name: capitalizeFLetter(contact.studentName || contact.student_name) || '',
                            record_number:
                                contact.enquiryId ||
                                contact.enquiry_id ||
                                contact.record_number ||
                                contact.record_no ||
                                '',
                            course:
                                contact.interestedCourse ||
                                contact.target_course ||
                                contact.course ||
                                '',
                            institution:
                                contact.interestedInstitution ||
                                contact.institution ||
                                '',
                            mobile: String(contact.mobile || contact.phone_number || ''),
                            city: capitalizeFLetter(
                                contact.city?.city_name || contact.city?.name || contact.city
                            ) || '',
                        };
                        return lookup;
                    },
                    {}
                );
                const items = contacts
                    .map(mapContactToQueueItem)
                    .filter((item: QueueItem | null): item is QueueItem => item !== null);
                setState({ items, appointmentContacts });
            } catch (error) {
                console.error('getContactList error:', error);
            } finally {
                if (!cancelled) setState({ loading: false });
            }
        };
        getContactList();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.roleFilter, state.telecallerFilter, state.counsellingTab]);

    // Counts for counselling tabs
    const counts = useMemo(() => {
        const pending = state.items.filter((i) => i.counselling_status === 'Pending').length;
        const inProgress = state.items.filter((i) => i.counselling_status === 'In Progress').length;
        const completed = state.items.filter((i) => i.counselling_status === 'Completed').length;
        const allCases = state.items.length;

        return {
            pending,
            inProgress,
            completed,
            allCases,
        };
    }, [state.items]);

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

    const clearCustomDates = () => {
        setState({ datePeriod: 'All', from_date: null, to_date: null, currentPage: 1 });
    };

    const periodChipLabel =
        state.datePeriod === 'Custom'
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD/MM/YYYY') : '…'} – ${
                  state.to_date ? moment(state.to_date).format('DD/MM/YYYY') : '…'
              }`
            : `Period: ${state.datePeriod}`;

    const findOrBuildItemFromAppointment = (appt: AppointmentItem): QueueItem => {
        const existing = state.items.find(
            (i) => i.enquiry_id === appt.contact_id || i.record_number === appt.record_number
        );
        if (existing) return existing;
        const contact = state.appointmentContacts[appt.contact_id];
        return {
            id: appt.contact_id,
            enquiry_id: appt.contact_id,
            record_number: appt.record_number || contact?.record_number || appt.contact_id,
            student_name: appt.student_name || contact?.student_name || '',
            city: appt.city || contact?.city || '',
            mobile: appt.mobile || contact?.mobile || '',
            institution: appt.institution || contact?.institution || '',
            target_programme: appt.course || contact?.course || '',
            referred_by: appt.counsellor_name,
            last_outcome: '',
            call_count: 0,
            last_call_when: '',
            last_call_by: '',
            called_today: false,
            counselling_status: normalizeCounsellingStatus(appt.status),
            followup_status: normalizeFollowUpStatus('', appt.date_label),
            followup_date: appt.date_label,
            followup_time: appt.time,
            next_action: appt.notes,
            current_stage: 'Counselling',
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

    const handleWhatsApp = (phone?: string) => {
        const clean = String(phone || '').replace(/\D/g, '');
        if (clean) window.open(`https://wa.me/${clean}`, '_blank');
        else Failure('No valid mobile number found for WhatsApp');
    };

    const handleSendEmail = (row: QueueItem) => {
        if (row.email) {
            window.open(`mailto:${row.email}`, '_blank');
            Success('Email client opened');
        } else {
            Failure('No email found for this contact');
        }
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
            id: row.enquiry_id,
            studentName: row.student_name,
            recordNumber: row.record_number,
            statusBadge: row.current_stage || row.counselling_status,
            mobile: row.mobile,
            email: row.email,
            city: row.city,
            institution: row.institution,
            course: row.target_programme,
            lastOutcome: row.last_outcome,
            nextAction: row.next_action,
            assignedOwner: row.assigned_counsellor,
            followUpOwner: row.referred_by,
            callsAttempted: row.call_count,
            callsConnected: Math.max(0, row.call_count - 1),
            academicYear: getActiveAcademicYearLabel(),
        };
    };

    const columns = [
        {
            accessor: 'record_number',
            title: 'Record Number',
            width: 145,
            render: (row: QueueItem) => (
                <button type="button" className="record-number" onClick={() => openViewDetails(row)}>
                    {row.record_number}
                </button>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student Name',
            width: 215,
            render: (row: QueueItem) => (
                <button
                    type="button"
                    className="flex flex-col text-left"
                    onClick={() => openViewDetails(row)}
                >
                    <span className="body-text text-left font-semibold text-primary hover:text-green">
                        {row.student_name}
                    </span>
                    <span className="body-sub-text mt-0.5 text-secondary">{row.city || '—'}</span>
                </button>
            ),
        },
        {
            accessor: 'mobile',
            title: 'Mobile',
            width: 130,
            render: (row: QueueItem) => (
                <span className="body-text whitespace-nowrap font-semibold text-primary">
                    {row.mobile || '—'}
                </span>
            ),
        },
        {
            accessor: 'target_programme',
            title: 'Interested Course',
            width: 230,
            render: (row: QueueItem) => (
                <div className="flex max-w-[200px] flex-col">
                    <span className="body-text truncate font-semibold text-primary">
                        {row.institution || '—'}
                    </span>
                    <span className="body-sub-text mt-0.5 truncate font-normal text-secondary">
                        {row.target_programme || '—'}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'last_outcome',
            title: 'Last Call & Outcome',
            width: 205,
            render: (row: QueueItem) => (
                <div className="flex flex-col">
                    <div className="flex items-center gap-1.5">
                        <span
                            className={`body-text font-semibold ${
                                OUTCOME_TEXT_CLASS[row.last_outcome] || 'text-primary'
                            }`}
                        >
                            {row.last_outcome || '—'}
                        </span>
                        <span className="body-sub-text font-medium text-muted">({row.call_count})</span>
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
            accessor: 'current_stage',
            title: 'Stage',
            width: 140,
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
            accessor: 'followup_status',
            title: 'Follow-up',
            width: 215,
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
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 465,
            render: (row: QueueItem) => {
                const menuOpen = state.openRowMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-end gap-2 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button type="button" className="btn-sm-green" onClick={() => openCallUpdate(row)}>
                            <PhoneCall />
                            <span>Call &amp; Update</span>
                        </button>
                        <button type="button" className="btn-sm-outline" onClick={() => openScheduleModal(row)}>
                            <CalendarClock className="text-dgreen" />
                            <span>Schedule Follow-up</span>
                        </button>
                        <button type="button" className="btn-sm-outline" onClick={() => openViewDetails(row)}>
                            <span>View Details</span>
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
                          <button
                              type="button"
                              className="btn-menu-item"
                              onClick={() => openUpdateStage(menuRow)}
                          >
                              <ClipboardCheck />
                              <span>Update Counselling</span>
                          </button>
                          <button
                              type="button"
                              className="btn-menu-item"
                              onClick={() => {
                                  setState({ openRowMenuId: null, rowMenuPos: null });
                                  handleWhatsApp(menuRow.mobile);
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

    const periodSelector = (
        <div className="contacts-period border border-gray-200 bg-white dark:border-gray-700">
            {PERIOD_OPTIONS.map((period) => (
                <button
                    key={period}
                    type="button"
                    onClick={() => handlePeriodChange(period)}
                    className={`contacts-period__btn !px-2.5 whitespace-nowrap ${
                        state.datePeriod === period ? 'is-active' : ''
                    }`}
                >
                    {period === 'Custom' && <Calendar />}
                    <span>{period}</span>
                </button>
            ))}
        </div>
    );

    return (
        <div className="main-page">
            <Head>
                <title>Counselling Queue - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* ============================================================== */}
            {/* HEADER ROW — Title | Period Pills | Add Contact */}
            {/* ============================================================== */}
            <div className="space-y-3">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                    <div className="shrink-0">
                        <h1 className="page-title whitespace-nowrap">Counselling Queue</h1>
                        <p className="page-subtitle !mt-1.5">{getActiveAcademicYearLabel()}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 xl:flex-nowrap">
                        {/* Period Filter Pills (stays on row 1 unless Custom range is open) */}
                        {state.datePeriod !== 'Custom' && periodSelector}

                        {/* Primary CTA */}
                        <button
                            type="button"
                            className="btn-action-solid !h-9 shrink-0 whitespace-nowrap !px-3.5 !py-0"
                            onClick={() => setState({ isOpenAddContact: true })}
                        >
                            <Plus />
                            <span>Add Contact</span>
                        </button>
                    </div>
                </div>

                {/* Row 2 when Custom is selected: Period Pills + Custom Date Range */}
                {state.datePeriod === 'Custom' && (
                    <div className="flex flex-wrap items-center justify-start gap-3">
                        {periodSelector}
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
                            <span className="contacts-custom-range__sep">to</span>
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
                    </div>
                )}
            </div>

            {/* ============================================================== */}
            {/* Upcoming Appointments + Counselling Sub-tabs & Filters         */}
            {/* ============================================================== */}
            {/* Upcoming Appointments 2-Column Panel */}
            <div className="overview-panel overflow-hidden !p-0">
                        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                            <h2 className="section-title !text-[15px]">Upcoming Appointments</h2>
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-secondary">
                                <Calendar className="h-3.5 w-3.5 text-dgreen" />
                                <span>{state.appointments.length} scheduled</span>
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-[1.5px] bg-gray lg:grid-cols-2 dark:bg-gray-800">
                            {state.appointments.map((appt) => {
                                const contact = state.appointmentContacts[appt.contact_id];
                                const studentName = appt.student_name || contact?.student_name || '';
                                const course = appt.course || contact?.course || '';
                                return (
                                    <div
                                        key={appt.id}
                                        className="flex flex-wrap items-center justify-between gap-3  bg-white px-5 py-4 sm:flex-nowrap dark:bg-[#0e1726]"
                                    >
                                        <button
                                            type="button"
                                            className="min-w-0 flex-1 text-left"
                                            onClick={() => openViewDetails(findOrBuildItemFromAppointment(appt))}
                                        >
                                            <div className="truncate text-[14px] font-semibold leading-snug text-primary hover:text-dgreen dark:text-white">
                                                {studentName}
                                            </div>
                                            <div className="mt-1 truncate text-[12px] leading-snug text-secondary">
                                                <span
                                                    className={
                                                        moment(appt.date_label, 'YYYY-MM-DD', true).isSame(moment(), 'day')
                                                            ? ''
                                                            : 'font-mono'
                                                    }
                                                >
                                                    {formatDisplayDate(appt.date_label)}
                                                </span>
                                                {appt.time && (
                                                    <>
                                                        <span> · </span>
                                                        <span className="font-mono">{appt.time}</span>
                                                    </>
                                                )}
                                                {[appt.mode, course, appt.counsellor_name]
                                                    .filter(Boolean)
                                                    .map((detail, index) => (
                                                        <span key={`${appt.id}-detail-${index}`}> · {detail}</span>
                                                    ))}
                                                {appt.status && (
                                                    <span
                                                        className={`body-sub-text ml-1 inline-flex rounded-md px-2 py-0.5 font-semibold ${getFollowUpBadgeClass(
                                                            appt.status
                                                        )}`}
                                                    >
                                                        {appt.status}
                                                    </span>
                                                )}
                                                {appt.follow_up_date && (
                                                    <span>
                                                        {' '}
                                                        · Follow-up {formatDisplayDate(appt.follow_up_date)}
                                                        {appt.follow_up_time ? ` ${appt.follow_up_time}` : ''}
                                                    </span>
                                                )}
                                                {appt.notes && <span> · {appt.notes}</span>}
                                            </div>
                                        </button>
                                        <div className="flex shrink-0 items-center gap-2">
                                            <button
                                                type="button"
                                                className="btn-sm-green"
                                                onClick={() => openCallUpdate(findOrBuildItemFromAppointment(appt))}
                                            >
                                                <span>Call &amp; Update</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-sm-outline"
                                                onClick={() => openViewDetails(findOrBuildItemFromAppointment(appt))}
                                            >
                                                <span>View Details</span>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                            {state.appointments.length % 2 === 1 && (
                                <div className="hidden bg-white lg:block dark:bg-[#111b2c]" />
                            )}
                        </div>
            </div>

            {/* Counselling Sub-tabs + Search & Institution Filter */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="contacts-category-tabs">
                            {(
                                [
                                    { key: 'pending', label: 'Pending', count: counts.pending },
                                    { key: 'in_progress', label: 'In Progress', count: counts.inProgress },
                                    { key: 'completed', label: 'Completed', count: counts.completed },
                                    { key: 'all', label: 'All Cases', count: counts.allCases },
                                ] as const
                            ).map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    className={`contacts-category-tab ${
                                        state.counsellingTab === tab.key ? 'is-active' : ''
                                    }`}
                                    onClick={() => setState({ counsellingTab: tab.key, currentPage: 1 })}
                                >
                                    <span>{tab.label}</span>
                                    <span className="contacts-category-tab__count">{tab.count}</span>
                                </button>
                            ))}
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                                    placeholder="Search student, course, referrer..."
                                    bgColor="#ffffff"
                                    icon={<Search />}
                                    className="!font-medium"
                                />
                            </div>
                            <div className="w-full sm:w-44">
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
                                        })
                                    }
                                    placeholder="All Institutions"
                                    isClearable={false}
                                    isSearchable={false}
                                    bgColor="#ffffff"
                                />
                            </div>
                            <div className="w-full sm:w-40">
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
                                    bgColor="#ffffff"
                                />
                            </div>
                            <div className="w-full sm:w-48">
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
                                    bgColor="#ffffff"
                                />
                            </div>
                        </div>
            </div>

            {(state.search.trim() ||
                state.institutionFilter !== 'All Institutions' ||
                (state.roleFilter?.value && state.roleFilter.value !== ROLE_OPTIONS[0].value) ||
                (state.telecallerFilter?.value &&
                    String(state.telecallerFilter.value) !== 'All Telecallers') ||
                state.datePeriod !== 'All') && (
                <div className="contacts-filters contacts-filters--chips-only" style={{ backgroundColor: '#ffffff' }}>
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
                        {state.institutionFilter !== 'All Institutions' && (
                            <span className="filter-chip">
                                Institution: {state.institutionFilter}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setState({ institutionFilter: 'All Institutions', currentPage: 1 })
                                    }
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.roleFilter?.value && state.roleFilter.value !== ROLE_OPTIONS[0].value && (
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
                        {state.telecallerFilter?.value &&
                            String(state.telecallerFilter.value) !== 'All Telecallers' && (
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
                                    search: '',
                                    institutionFilter: 'All Institutions',
                                    roleFilter: ROLE_OPTIONS[0],
                                    telecallerFilter: null,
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
                </div>
            )}

            {/* ============================================================== */}
            {/* Counselling data table                                        */}
            {/* ============================================================== */}
            <div
                className={`overview-panel contacts-data-table-wrap ${
                    state.openRowMenuId ? 'is-menu-open' : ''
                }`}
            >
                <DataTable
                    className="contacts-data-table table-responsive"
                    records={paginated}
                    columns={columns as any}
                    fetching={state.loading}
                    minHeight={280}
                    withBorder={false}
                    highlightOnHover
                    noRecordsText="No records match your current filters."
                    onRowClick={(row: any) => openViewDetails((row?.record || row) as QueueItem)}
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
            />

            <UpdateAdmissionStageModal
                open={state.isOpenUpdateStage}
                onClose={() => setState({ isOpenUpdateStage: false, actionRow: null })}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                currentStage={state.actionRow?.current_stage || state.actionRow?.counselling_status}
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

export default CounsellorQueuePage;
