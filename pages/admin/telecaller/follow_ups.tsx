import React, { useEffect, useMemo } from 'react';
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
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import {
    CONTACT_FOLLOWUP_OUTCOME_OPTIONS,
    CONTACT_FOLLOWUP_STAFF_FILTER_OPTIONS,
    CONTACT_INSTITUTION_OPTIONS,
    CONTACT_STAFF_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';
import Models from '@/imports/models.import';
import { capitalizeFLetter, Failure, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type FollowUpTab = 'overdue' | 'due_today' | 'upcoming' | 'retry' | 'completed';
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
    target_course: string;
    outcome: string;
    attempts: number;
    connections: number;
    next_action: string;
    scheduled_date: string;
    scheduled_time: string;
    assigned_telecaller: string;
    status: FollowUpTab;
    last_call_notes?: string;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const TAB_META: { key: FollowUpTab; label: string; count: number; countClass?: string }[] = [
    { key: 'overdue', label: 'Overdue', count: 3, countClass: 'text-red-600' },
    { key: 'due_today', label: 'Due Today', count: 5, countClass: 'text-amber-600' },
    { key: 'upcoming', label: 'Upcoming', count: 6, countClass: 'text-emerald-700' },
    { key: 'retry', label: 'Retry / New Calls', count: 7 },
    { key: 'completed', label: 'Completed', count: 11 },
];

const INSTITUTION_OPTIONS = CONTACT_INSTITUTION_OPTIONS;
const OUTCOME_OPTIONS = CONTACT_FOLLOWUP_OUTCOME_OPTIONS;
const STAFF_OPTIONS = CONTACT_FOLLOWUP_STAFF_FILTER_OPTIONS;
const RESCHEDULE_STAFF = CONTACT_STAFF_OPTIONS.filter(
    (o) => o.value !== 'All Telecallers' && o.value !== 'Unassigned'
).map((o) => ({ value: o.value, label: o.value }));

const OUTCOME_COLOR: Record<string, string> = {
    Interested: 'text-emerald-700',
    Busy: 'text-amber-600',
    'No Answer': 'text-gray-500',
    'Call Later': 'text-blue-600',
    'Not Interested': 'text-red-600',
};

const SAMPLE_FOLLOWUPS: FollowUpRecord[] = [
    {
        id: 'FLW-001',
        contact_id: 'c-f1',
        record_number: 'REC-2026-00301',
        student_name: 'Arvind Krishnan',
        city: 'Coimbatore',
        contact_number: '9842210111',
        email: 'arvind.k@example.com',
        institution: 'KAHE',
        target_course: 'B.E. Computer Science & Engineering',
        outcome: 'Interested',
        attempts: 2,
        connections: 2,
        next_action: 'Confirm KAHE CSE counselling slot & fee slab',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '10:30 AM',
        assigned_telecaller: 'Priya Nair',
        status: 'overdue',
        last_call_notes: 'Student interested in KAHE CSE.',
    },
    {
        id: 'FLW-002',
        contact_id: 'c-f2',
        record_number: 'REC-2026-00302',
        student_name: 'Keerthana Balasubramanian',
        city: 'Coimbatore',
        contact_number: '9842210211',
        email: 'keerthana.b@example.com',
        institution: 'KAHE',
        target_course: 'B.Sc. Computer Science',
        outcome: 'Interested',
        attempts: 1,
        connections: 1,
        next_action: 'Share KAHE B.Sc. brochure & scholarship eligibility',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '11:15 AM',
        assigned_telecaller: 'Priya Nair',
        status: 'overdue',
        last_call_notes: 'Parent requested fee structure.',
    },
    {
        id: 'FLW-003',
        contact_id: 'c-f3',
        record_number: 'REC-2026-00303',
        student_name: 'Surya Prakash',
        city: 'Coimbatore',
        contact_number: '9842210311',
        email: 'surya.p@example.com',
        institution: 'KAHE',
        target_course: 'B.Tech. Artificial Intelligence & Data Science',
        outcome: 'Interested',
        attempts: 2,
        connections: 2,
        next_action: 'Follow up on campus visit confirmation',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '12:00 PM',
        assigned_telecaller: 'Priya Nair',
        status: 'overdue',
        last_call_notes: 'Keen on AI & DS stream.',
    },
    {
        id: 'FLW-004',
        contact_id: 'c-f4',
        record_number: 'REC-2026-00304',
        student_name: 'Nivetha Senthil',
        city: 'Coimbatore',
        contact_number: '9842210411',
        email: 'nivetha.s@example.com',
        institution: 'KAHE',
        target_course: 'B.Com. Professional Accounting',
        outcome: 'Interested',
        attempts: 1,
        connections: 1,
        next_action: 'Verify 12th marksheet and merit scholarship',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '02:00 PM',
        assigned_telecaller: 'Priya Nair',
        status: 'overdue',
        last_call_notes: 'Interested in B.Com PA.',
    },
    {
        id: 'FLW-005',
        contact_id: 'c-f5',
        record_number: 'REC-2026-00305',
        student_name: 'Deepak Rajendran',
        city: 'Coimbatore',
        contact_number: '9842210511',
        email: 'deepak.r@example.com',
        institution: 'KAHE',
        target_course: 'BBA Business Administration',
        outcome: 'Interested',
        attempts: 2,
        connections: 1,
        next_action: 'Confirm hostel availability and admission dates',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '03:30 PM',
        assigned_telecaller: 'Priya Nair',
        status: 'overdue',
        last_call_notes: 'Parent asked for callback.',
    },
    {
        id: 'FLW-101',
        contact_id: 'c1',
        record_number: 'REC-2026-00102',
        student_name: 'Nandhini Selvaraj',
        city: 'Pollachi',
        contact_number: '9789422109',
        email: 'nandhini@example.com',
        institution: 'KCP',
        target_course: 'Pharm.D Doctor of Pharmacy',
        outcome: 'Interested',
        attempts: 2,
        connections: 2,
        next_action: 'Overdue callback: confirm hostel allotment & fee slab',
        scheduled_date: '2026-12-06',
        scheduled_time: '04:00 PM',
        assigned_telecaller: 'Arunachalam S.',
        status: 'overdue',
        last_call_notes: 'Parent asked about hostel fees.',
    },
    {
        id: 'FLW-102',
        contact_id: 'c2',
        record_number: 'REC-2026-00088',
        student_name: 'Karthik Subramanian',
        city: 'Coimbatore',
        contact_number: '9842198210',
        email: 'karthik@example.com',
        institution: 'KCE',
        target_course: 'B.E. Computer Science & Engineering',
        outcome: 'Busy',
        attempts: 3,
        connections: 1,
        next_action: 'Overdue retry: call parent mobile after 6 PM',
        scheduled_date: '2026-12-05',
        scheduled_time: '06:30 PM',
        assigned_telecaller: 'Priya Nair',
        status: 'overdue',
        last_call_notes: 'Line busy twice yesterday.',
    },
    {
        id: 'FLW-103',
        contact_id: 'c3',
        record_number: 'REC-2026-00115',
        student_name: 'Meena Ramesh',
        city: 'Erode',
        contact_number: '9629155020',
        email: 'meena@example.com',
        institution: 'KAHE',
        target_course: 'B.Tech Information Technology',
        outcome: 'No Answer',
        attempts: 2,
        connections: 0,
        next_action: 'Overdue callback: confirm scholarship documents',
        scheduled_date: '2026-12-06',
        scheduled_time: '11:00 AM',
        assigned_telecaller: 'P. Malathi',
        status: 'overdue',
        last_call_notes: 'No answer on primary number.',
    },
    {
        id: 'FLW-201',
        contact_id: 'c4',
        record_number: 'REC-2026-00120',
        student_name: 'S. Priya',
        city: 'Tiruppur',
        contact_number: '9789023412',
        institution: 'KAHE',
        target_course: 'B.Pharm',
        outcome: 'Call Later',
        attempts: 1,
        connections: 1,
        next_action: 'Due today: share hostel brochure on WhatsApp',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '11:45 AM',
        assigned_telecaller: 'S. Ramesh Kumar',
        status: 'due_today',
    },
    {
        id: 'FLW-202',
        contact_id: 'c5',
        record_number: 'REC-2026-00121',
        student_name: 'K. Vignesh',
        city: 'Coimbatore',
        contact_number: '9842198211',
        institution: 'KCE',
        target_course: 'B.E. ECE',
        outcome: 'Interested',
        attempts: 2,
        connections: 2,
        next_action: 'Due today: confirm campus visit slot',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '03:00 PM',
        assigned_telecaller: 'Arunachalam S.',
        status: 'due_today',
    },
    {
        id: 'FLW-301',
        contact_id: 'c6',
        record_number: 'REC-2026-00130',
        student_name: 'R. Keerthana',
        city: 'Pollachi',
        contact_number: '9843241180',
        institution: 'KIT',
        target_course: 'B.E. Mechanical',
        outcome: 'Interested',
        attempts: 1,
        connections: 1,
        next_action: 'Upcoming: scholarship counselling brief',
        scheduled_date: moment().add(2, 'day').format('YYYY-MM-DD'),
        scheduled_time: '10:00 AM',
        assigned_telecaller: 'K. Kavitha',
        status: 'upcoming',
    },
    {
        id: 'FLW-401',
        contact_id: 'c7',
        record_number: 'REC-2026-00140',
        student_name: 'M. Karthik',
        city: 'Erode',
        contact_number: '9789155670',
        institution: 'KCE',
        target_course: 'B.E. CSE',
        outcome: 'No Answer',
        attempts: 4,
        connections: 0,
        next_action: 'Retry new call from alternate number',
        scheduled_date: moment().format('YYYY-MM-DD'),
        scheduled_time: '05:00 PM',
        assigned_telecaller: 'Priya Nair',
        status: 'retry',
    },
    {
        id: 'FLW-501',
        contact_id: 'c8',
        record_number: 'REC-2026-00150',
        student_name: 'A. Divya',
        city: 'Salem',
        contact_number: '9000012345',
        institution: 'KAHE',
        target_course: 'MBA',
        outcome: 'Interested',
        attempts: 2,
        connections: 2,
        next_action: 'Completed — counselling booked',
        scheduled_date: moment().subtract(1, 'day').format('YYYY-MM-DD'),
        scheduled_time: '02:00 PM',
        assigned_telecaller: 'P. Malathi',
        status: 'completed',
    },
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

const formatPhone = (phone: string) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
    if (digits.length > 10) return `${digits.slice(-10, -5)} ${digits.slice(-5)}`;
    return phone || '—';
};

const apiTabFor = (tab: FollowUpTab): string => {
    if (tab === 'due_today') return 'today';
    if (tab === 'retry' || tab === 'completed') return 'upcoming';
    return tab;
};

const mapApiItem = (item: any, idx: number, fallbackTab: FollowUpTab): FollowUpRecord => {
    const rawStatus = String(item.status || fallbackTab).toLowerCase();
    let status: FollowUpTab = fallbackTab;
    if (rawStatus === 'today' || rawStatus === 'due_today') status = 'due_today';
    else if (rawStatus === 'overdue') status = 'overdue';
    else if (rawStatus === 'upcoming') status = 'upcoming';
    else if (rawStatus === 'retry' || rawStatus.includes('retry')) status = 'retry';
    else if (rawStatus === 'completed') status = 'completed';

    return {
        id: String(item.id || `FLW-${idx + 1}`),
        contact_id: String(item.contact_id || item.enquiry_id || item.id || idx),
        record_number: item.record_number || item.enquiry_id || `REC-2026-${String(idx + 1).padStart(5, '0')}`,
        student_name: capitalizeFLetter(item.student_name) || item.student_name || 'Candidate',
        city: capitalizeFLetter(item.city) || item.city || 'Coimbatore',
        contact_number: item.contact_number || item.phone || item.mobile || '',
        email: item.email,
        institution: item.institution || item.college || 'KAHE',
        target_course: item.target_course || item.course_interest || 'Academic Course',
        outcome: item.outcome || item.last_outcome || 'Call Later',
        attempts: Number(item.attempts ?? item.call_attempts ?? 1),
        connections: Number(item.connections ?? item.successful_contacts ?? 0),
        next_action:
            item.next_action ||
            item.last_call_notes ||
            item.notes ||
            'Follow-up callback pending',
        scheduled_date:
            item.scheduled_date ||
            (item.scheduled_date_time ? String(item.scheduled_date_time).split('@')[0].trim() : moment().format('YYYY-MM-DD')),
        scheduled_time:
            item.scheduled_time ||
            (item.scheduled_date_time ? String(item.scheduled_date_time).split('@')[1]?.trim() : '11:00 AM'),
        assigned_telecaller: item.assigned_telecaller || item.assigned_to || 'Priya Nair',
        status,
        last_call_notes: item.last_call_notes || item.notes,
    };
};

const RangeDateButton = React.forwardRef<HTMLButtonElement, { date?: Date | null; onClick?: () => void }>(
    ({ onClick, date }, ref) => (
        <button type="button" ref={ref} onClick={onClick} className="btn-date">
            <span>{date ? moment(date).format('DD / MM / YYYY') : 'DD / MM / YYYY'}</span>
            <Calendar />
        </button>
    )
);
RangeDateButton.displayName = 'RangeDateButton';

// =============================================================================
// PAGE
// =============================================================================

const FollowUpsPage = () => {
    const [state, setState] = useSetState({
        activeTab: 'overdue' as FollowUpTab,
        search: '',
        institutionFilter: 'All Institutions',
        outcomeFilter: 'All Outcomes',
        staffFilter: 'All Responsible Staff',
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        currentPage: 1,
        recordsPerPage: 10,
        openRowMenuId: null as string | null,
        rowMenuPos: null as { top: number; left: number; openUp: boolean } | null,
        followups: SAMPLE_FOLLOWUPS as FollowUpRecord[],
        isLoading: false,
        isOpenAddContact: false,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        isOpenReschedule: false,
        actionRow: null as FollowUpRecord | null,
        rescheduleDate: null as Date | null,
        rescheduleTime: '04:00 PM',
        rescheduleStaff: RESCHEDULE_STAFF[0].value,
        rescheduleNote: '',
    });

    const debouncedSearch = useDebounce(state.search, 300);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                setState({ isLoading: true });
                const res: any = await Models.contact.telecaller
                    .followups({
                        tab: apiTabFor(state.activeTab),
                        page: 1,
                        page_size: 50,
                    })
                    .catch(() => null);
                if (cancelled) return;
                const raw = res?.data || res?.results;
                if (Array.isArray(raw) && raw.length > 0) {
                    const mapped = raw.map((item: any, idx: number) =>
                        mapApiItem(item, idx, state.activeTab)
                    );
                    setState({ followups: mapped, isLoading: false });
                } else {
                    setState({ followups: SAMPLE_FOLLOWUPS, isLoading: false });
                }
            } catch {
                if (!cancelled) setState({ followups: SAMPLE_FOLLOWUPS, isLoading: false });
            }
        };
        load();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.activeTab]);

    const tabCounts = useMemo(() => {
        const counts = Object.fromEntries(TAB_META.map((t) => [t.key, t.count])) as Record<
            FollowUpTab,
            number
        >;
        const live = Object.fromEntries(TAB_META.map((t) => [t.key, 0])) as Record<FollowUpTab, number>;
        state.followups.forEach((row) => {
            live[row.status] = (live[row.status] || 0) + 1;
        });
        // Prefer live counts when API returned a fuller set; keep design counts for sample
        const usingSample = state.followups.length <= SAMPLE_FOLLOWUPS.length;
        if (!usingSample) {
            TAB_META.forEach((t) => {
                counts[t.key] = live[t.key];
            });
        }
        return counts;
    }, [state.followups]);

    const filtered = useMemo(() => {
        let rows = state.followups.filter((r) => r.status === state.activeTab);

        const q = debouncedSearch.trim().toLowerCase();
        if (q) {
            rows = rows.filter(
                (r) =>
                    r.student_name.toLowerCase().includes(q) ||
                    r.contact_number.replace(/\D/g, '').includes(q.replace(/\D/g, '')) ||
                    r.record_number.toLowerCase().includes(q) ||
                    r.city.toLowerCase().includes(q)
            );
        }
        if (state.institutionFilter !== 'All Institutions') {
            rows = rows.filter((r) => r.institution === state.institutionFilter);
        }
        if (state.outcomeFilter !== 'All Outcomes') {
            rows = rows.filter((r) => r.outcome === state.outcomeFilter);
        }
        if (state.staffFilter !== 'All Responsible Staff') {
            rows = rows.filter((r) => r.assigned_telecaller === state.staffFilter);
        }
        if (state.from_date || state.to_date) {
            rows = rows.filter((r) => {
                const d = moment(r.scheduled_date, 'YYYY-MM-DD', true);
                if (!d.isValid()) return true;
                if (state.from_date && d.isBefore(moment(state.from_date).startOf('day'))) return false;
                if (state.to_date && d.isAfter(moment(state.to_date).endOf('day'))) return false;
                return true;
            });
        }
        return rows;
    }, [
        state.followups,
        state.activeTab,
        debouncedSearch,
        state.institutionFilter,
        state.outcomeFilter,
        state.staffFilter,
        state.from_date,
        state.to_date,
    ]);

    const totalFiltered = filtered.length;
    const paginated = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filtered.slice(start, start + state.recordsPerPage);
    }, [filtered, state.currentPage, state.recordsPerPage]);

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
        setState({ from_date: null, to_date: null, datePeriod: 'All', currentPage: 1 });
    };

    const handleWhatsApp = (phone?: string) => {
        const clean = String(phone || '').replace(/\D/g, '');
        if (clean) window.open(`https://wa.me/${clean}`, '_blank');
        else Failure('No valid phone number found for WhatsApp');
    };

    const handleSendEmail = (row: FollowUpRecord) => {
        if (row.email) {
            window.open(`mailto:${row.email}`, '_blank');
            Success('Email client opened');
        } else Failure('No email found for this contact');
    };

    const openCallUpdate = (row: FollowUpRecord) =>
        setState({ actionRow: row, isOpenCallUpdate: true, openRowMenuId: null, rowMenuPos: null });

    const openViewDetails = (row: FollowUpRecord) =>
        setState({ actionRow: row, isOpenViewDetails: true, openRowMenuId: null, rowMenuPos: null });

    const openReschedule = (row: FollowUpRecord) =>
        setState({
            actionRow: row,
            isOpenReschedule: true,
            openRowMenuId: null,
            rowMenuPos: null,
            rescheduleDate: row.scheduled_date ? moment(row.scheduled_date).toDate() : moment().add(1, 'day').toDate(),
            rescheduleTime: row.scheduled_time || '04:00 PM',
            rescheduleStaff:
                RESCHEDULE_STAFF.find((s) => s.value.startsWith(row.assigned_telecaller))?.value ||
                RESCHEDULE_STAFF[0].value,
            rescheduleNote: '',
        });

    const submitReschedule = (e: React.FormEvent) => {
        e.preventDefault();
        if (!state.actionRow) return;
        if (!state.rescheduleDate) {
            Failure('Please select a new date');
            return;
        }
        const staffName = String(state.rescheduleStaff).split(' (')[0];
        const dateStr = moment(state.rescheduleDate).format('YYYY-MM-DD');
        setState({
            followups: state.followups.map((r) =>
                r.id === state.actionRow?.id
                    ? {
                          ...r,
                          scheduled_date: dateStr,
                          scheduled_time: state.rescheduleTime,
                          assigned_telecaller: staffName,
                          next_action: state.rescheduleNote
                              ? `Rescheduled: ${state.rescheduleNote}`
                              : r.next_action,
                      }
                    : r
            ),
            isOpenReschedule: false,
            actionRow: null,
        });
        Success('Follow-up updated');
    };

    const mapToSidebar = (row: FollowUpRecord | null): ContactDetailData | null => {
        if (!row) return null;
        return {
            id: row.contact_id,
            studentName: row.student_name,
            recordNumber: row.record_number,
            statusBadge: row.outcome,
            mobile: row.contact_number,
            email: row.email,
            city: row.city,
            institution: row.institution,
            course: row.target_course,
            lastOutcome: row.outcome,
            nextAction: row.next_action,
            assignedOwner: row.assigned_telecaller,
            followUpOwner: row.assigned_telecaller,
            callsAttempted: row.attempts,
            callsConnected: row.connections,
            academicYear: 'AY 2026–27',
        };
    };

    const columns = [
        {
            accessor: 'record_number',
            title: 'Record Number',
            width: 140,
            render: (row: FollowUpRecord) => (
                <button
                    type="button"
                    className="record-number"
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
                <button type="button" className="flex flex-col text-left" onClick={() => openViewDetails(row)}>
                    <span className="text-[13px] font-bold text-gray-900 hover:text-[#246B45]">
                        {row.student_name}
                    </span>
                    <span className="mt-0.5 text-[12px] text-gray-500">{row.city}</span>
                </button>
            ),
        },
        {
            accessor: 'contact_number',
            title: 'Mobile',
            width: 120,
            render: (row: FollowUpRecord) => (
                <span className="text-[13px] font-medium text-gray-800">{formatPhone(row.contact_number)}</span>
            ),
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            render: (row: FollowUpRecord) => (
                <div className="flex flex-col">
                    <span className="text-[13px] font-bold text-gray-900">{row.institution}</span>
                    <span className="mt-0.5 text-[12px] text-gray-500">{row.target_course}</span>
                </div>
            ),
        },
        {
            accessor: 'outcome',
            title: 'Last Call Outcome',
            render: (row: FollowUpRecord) => (
                <div className="flex flex-col">
                    <span className={`text-[13px] font-semibold ${OUTCOME_COLOR[row.outcome] || 'text-gray-700'}`}>
                        {row.outcome}
                    </span>
                    <span className="mt-0.5 text-[12px] text-gray-500">
                        {row.attempts} att · {row.connections} conn
                    </span>
                </div>
            ),
        },
        {
            accessor: 'next_action',
            title: 'Next Action',
            render: (row: FollowUpRecord) => (
                <span className="line-clamp-2 max-w-[200px] text-[12px] font-medium text-gray-600">
                    {row.next_action}
                </span>
            ),
        },
        {
            accessor: 'scheduled_date',
            title: 'Scheduled',
            render: (row: FollowUpRecord) => (
                <div className="flex flex-col">
                    <span className="text-[12px] font-semibold text-gray-800">
                        {row.scheduled_date}
                        {row.scheduled_time ? ` · ${row.scheduled_time}` : ''}
                    </span>
                    <span className="mt-0.5 text-[12px] text-gray-500">{row.assigned_telecaller}</span>
                </div>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 300,
            render: (row: FollowUpRecord) => {
                const menuOpen = state.openRowMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button type="button" className="btn-sm-solid" onClick={() => openCallUpdate(row)}>
                            <PhoneCall className="h-3.5 w-3.5" />
                            <span>Call &amp; Update</span>
                        </button>
                        <button type="button" className="btn-sm-outline" onClick={() => openViewDetails(row)}>
                            <span>View Details</span>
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
                          <button
                              type="button"
                              className="btn-menu-item"
                              onClick={() => openReschedule(menuRow)}
                          >
                              <Calendar />
                              <span>Schedule Follow-up</span>
                          </button>
                          <button
                              type="button"
                              className="btn-menu-item"
                              onClick={() => {
                                  setState({ openRowMenuId: null, rowMenuPos: null });
                                  handleWhatsApp(menuRow.contact_number);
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
        <div className="min-h-screen space-y-5 bg-[#f7faf8] p-4 sm:p-6 dark:bg-[#060818]">
            <Head>
                <title>Follow-ups - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* Header — title | stats + Add Contact */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <h1 className="page-title">Follow-ups</h1>
                    <p className="page-subtitle">Calling &amp; callback queue · AY 2026–27</p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium text-gray-700">
                        <span>
                            Overdue:{' '}
                            <span className="font-bold text-red-600">{tabCounts.overdue}</span>
                        </span>
                        <span>
                            Due Today:{' '}
                            <span className="font-bold text-amber-700">{tabCounts.due_today}</span>
                        </span>
                        <span>
                            Upcoming:{' '}
                            <span className="font-bold text-emerald-700">{tabCounts.upcoming}</span>
                        </span>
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

            {/* Tabs — outside filter card (3rd image layout) */}
            <div className="contacts-category-tabs">
                {TAB_META.map((tab) => {
                    const isActive = state.activeTab === tab.key;
                    const count = tabCounts[tab.key] || tab.count;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            className={`contacts-category-tab ${isActive ? 'is-active' : ''}`}
                            onClick={() => setState({ activeTab: tab.key, currentPage: 1 })}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`contacts-category-tab__count ${
                                    isActive && tab.countClass ? tab.countClass : ''
                                }`}
                            >
                                {count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Filters card */}
            <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                <div className="contacts-filters__row contacts-filters__row--4 items-center">
                    <TextInput
                        value={state.search}
                        onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                        placeholder="Search name or mobile..."
                        bgColor="#f7f9f7"
                        icon={<Search />}
                        className="!font-medium"
                    />
                    <CustomSelect
                        options={INSTITUTION_OPTIONS}
                        value={
                            INSTITUTION_OPTIONS.find((o) => o.value === state.institutionFilter) ||
                            INSTITUTION_OPTIONS[0]
                        }
                        onChange={(opt) =>
                            setState({
                                institutionFilter: opt ? String(opt.value) : 'All Institutions',
                                currentPage: 1,
                            })
                        }
                        placeholder="All Institutions"
                        isClearable={false}
                        isSearchable
                        bgColor="#f7f9f7"
                    />
                    <CustomSelect
                        options={OUTCOME_OPTIONS}
                        value={
                            OUTCOME_OPTIONS.find((o) => o.value === state.outcomeFilter) ||
                            OUTCOME_OPTIONS[0]
                        }
                        onChange={(opt) =>
                            setState({
                                outcomeFilter: opt ? String(opt.value) : 'All Outcomes',
                                currentPage: 1,
                            })
                        }
                        placeholder="All Outcomes"
                        isClearable={false}
                        isSearchable={false}
                        bgColor="#f7f9f7"
                    />
                    <CustomSelect
                        options={STAFF_OPTIONS}
                        value={STAFF_OPTIONS.find((o) => o.value === state.staffFilter) || STAFF_OPTIONS[0]}
                        onChange={(opt) =>
                            setState({
                                staffFilter: opt ? String(opt.value) : 'All Responsible Staff',
                                currentPage: 1,
                            })
                        }
                        placeholder="All Responsible Staff"
                        isClearable={false}
                        isSearchable
                        bgColor="#f7f9f7"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="contacts-period" style={{ backgroundColor: '#F1F5F3' }}>
                        {PERIOD_OPTIONS.map((period) => (
                            <button
                                key={period}
                                type="button"
                                onClick={() => handlePeriodChange(period)}
                                className={`contacts-period__btn ${
                                    state.datePeriod === period ? 'is-active' : ''
                                }`}
                                style={
                                    state.datePeriod === period ? { backgroundColor: '#ffffff' } : undefined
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
                                dateFormat="dd / MM / yyyy"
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

                {(state.search.trim() ||
                    state.institutionFilter !== 'All Institutions' ||
                    state.outcomeFilter !== 'All Outcomes' ||
                    state.staffFilter !== 'All Responsible Staff' ||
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
                        {state.outcomeFilter !== 'All Outcomes' && (
                            <span className="filter-chip">
                                Outcome: {state.outcomeFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ outcomeFilter: 'All Outcomes', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.staffFilter !== 'All Responsible Staff' && (
                            <span className="filter-chip">
                                Staff: {state.staffFilter}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setState({ staffFilter: 'All Responsible Staff', currentPage: 1 })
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
                            onClick={() =>
                                setState({
                                    search: '',
                                    institutionFilter: 'All Institutions',
                                    outcomeFilter: 'All Outcomes',
                                    staffFilter: 'All Responsible Staff',
                                    datePeriod: 'All',
                                    from_date: null,
                                    to_date: null,
                                    currentPage: 1,
                                })
                            }
                        >
                            Clear all
                        </button>
                    </div>
                )}
            </div>

            {/* Table */}
            <div
                className={`overview-panel contacts-data-table-wrap ${
                    state.openRowMenuId ? 'is-menu-open' : ''
                }`}
            >
                <DataTable
                    className="contacts-data-table table-responsive"
                    records={paginated}
                    columns={columns as any}
                    fetching={state.isLoading}
                    minHeight={280}
                    withBorder={false}
                    highlightOnHover
                    noRecordsText="No follow-ups match your filters."
                    onRowClick={(row: any) => openViewDetails((row?.record || row) as FollowUpRecord)}
                />

                <div className="contacts-data-table-footer">
                    <Pagination
                        totalPage={totalFiltered || 1}
                        pageSize={state.recordsPerPage}
                        currentPages={state.currentPage}
                        activeNumber={(page: number) => setState({ currentPage: page })}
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
                mobile={state.actionRow?.contact_number}
                statusBadge={state.actionRow?.outcome || 'New'}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                course={state.actionRow?.target_course}
                city={state.actionRow?.city}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() => setState({ isOpenViewDetails: false, actionRow: null })}
                contact={mapToSidebar(state.actionRow)}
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
                                options={RESCHEDULE_STAFF}
                                value={
                                    RESCHEDULE_STAFF.find((o) => o.value === state.rescheduleStaff) ||
                                    RESCHEDULE_STAFF[0]
                                }
                                onChange={(opt) =>
                                    setState({
                                        rescheduleStaff: opt
                                            ? String(opt.value)
                                            : RESCHEDULE_STAFF[0].value,
                                    })
                                }
                                isClearable={false}
                                isSearchable={false}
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
                            <button type="submit" className="btn-action-solid !py-2 !text-[13px]">
                                Update Follow-up
                            </button>
                        </div>
                    </form>
                )}
            />
        </div>
    );
};

export default FollowUpsPage;
