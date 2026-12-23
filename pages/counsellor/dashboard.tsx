import React, { useEffect, useMemo } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    Calendar,
    CalendarClock,
    ClipboardCheck,
    Mail,
    MessageCircle,
    MoreHorizontal,
    PhoneCall,
    Plus,
    X,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import DatePicker from 'react-datepicker';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import TextArea from '@/components/TextArea';
import Modal from '@/common_component/modal';
import OverviewStatCards from '@/components/KAHE/OverviewStatCards';
import TelecallerTeamActivity from '@/components/KAHE/TelecallerTeamActivity';
import {
    ChartTableToggle,
    ComboActivityChart,
    CounsellorDashboardCharts,
} from '@/components/KAHE/DashboardCharts';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import { requestSendEmail } from '@/components/KAHE/MissingEmailPopup';
import { navigateToContactChat, navigateToContactEmail } from '@/utils/contactCommunication.utils';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import ContactDetailSidebar, {
    ContactDetailData,
    ContactDetailTab,
} from '@/components/KAHE/ContactDetailSidebar';
import { CONTACT_STAFF_OPTIONS } from '@/components/KAHE/ContactsFilterData';
import Models from '@/imports/models.import';
import {
    capitalizeFLetter,
    Failure,
    formatDisplayDate,
    getStageBadgeClass,
    Success,
    useSetState,
} from '@/utils/functions.utils';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';
type CounsellingStatus = 'Pending' | 'In Progress' | 'Completed';

interface QueueRow {
    id: string;
    record_number: string;
    student_name: string;
    mobile: string;
    email?: string;
    city: string;
    qualification: string;
    qualification_note: string;
    institution: string;
    course: string;
    counselling_status: CounsellingStatus;
    admission_stage: string;
    calls_attempted: number;
    calls_connected: number;
    last_outcome: string;
    next_action: string;
    lead_source: string;
    owner: string;
    date: string;
    allData?: any;
}

interface TodayCallRow {
    id: string;
    record_number: string;
    student_name: string;
    time: string;
    outcome: string;
    outcomeClass: string;
    next_action: string;
    showInlineRecord?: boolean;
    mobile: string;
    city: string;
    institution: string;
    course: string;
}

interface AppointmentRow {
    id: string;
    record_number: string;
    student_name: string;
    mode: 'On-Campus' | 'Video Call' | 'Phone';
    date_label: string;
    time: string;
    course: string;
    institution: string;
    city: string;
    mobile: string;
    modeInlineWithTitle?: boolean;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const TODAY_STR = moment().format('YYYY-MM-DD');

const FOLLOWUP_STAFF_OPTIONS = CONTACT_STAFF_OPTIONS.filter(
    (o) => o.value !== 'All Telecallers' && o.value !== 'Unassigned'
).map((o) => ({ value: o.value, label: o.value }));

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

const formatRangeDate = (date: Date | null) =>
    date ? moment(date).format('DD/MM/YYYY') : 'DD/MM/YYYY';

const RangeDateButton = React.forwardRef<
    HTMLButtonElement,
    { value?: string; onClick?: () => void; date?: Date | null }
>(({ onClick, date }, ref) => (
    <button
        type="button"
        ref={ref}
        onClick={onClick}
        className="inline-flex items-center gap-2 font-inter text-sm font-medium text-gray-900 dark:text-white"
    >
        <span>{formatRangeDate(date ?? null)}</span>
        <Calendar className="h-4 w-4 text-gray-700 dark:text-gray-300" />
    </button>
));
RangeDateButton.displayName = 'RangeDateButton';

// =============================================================================
// SAMPLE DATA (Matches Counsellor Dashboard Workspace)
// =============================================================================

const SAMPLE_QUEUE_ROWS: QueueRow[] = [
    {
        id: 'cq-101',
        record_number: 'REC-2026-00101',
        student_name: 'Harishankar Balasubramanian',
        mobile: '98431 55210',
        email: 'harishankar.b@gmail.com',
        city: 'Coimbatore',
        qualification: '12th / HSC',
        qualification_note: 'Result Pending',
        institution: 'KCE',
        course: 'B.E. Computer Science & Engineering',
        counselling_status: 'Pending',
        admission_stage: 'Counselling',
        calls_attempted: 4,
        calls_connected: 3,
        last_outcome: 'Callback',
        next_action: 'Campus counselling appointment today at 11:00 AM',
        lead_source: 'Website',
        owner: 'Prof. Rajesh Kumar',
        date: TODAY_STR,
    },
    {
        id: 'cq-103',
        record_number: 'REC-2026-00103',
        student_name: 'Praveen Kumar Venkatesh',
        mobile: '90037 64812',
        email: 'praveen.kv@yahoo.com',
        city: 'Erode',
        qualification: 'B.Com. Corporate Secretaryship',
        qualification_note: '81.4%',
        institution: 'KAHE',
        course: 'MBA Finance & Analytics',
        counselling_status: 'In Progress',
        admission_stage: 'Counselling',
        calls_attempted: 4,
        calls_connected: 3,
        last_outcome: 'Interested',
        next_action: 'TANCET score review & MBA specialisation counselling',
        lead_source: 'Digital Marketing',
        owner: 'Prof. Rajesh Kumar',
        date: TODAY_STR,
    },
    {
        id: 'cq-110',
        record_number: 'REC-2026-00110',
        student_name: 'Sanjay Vigneshwar',
        mobile: '97890 11234',
        email: 'sanjay.v@gmail.com',
        city: 'Salem',
        qualification: 'Diploma in Mechanical Engineering',
        qualification_note: '75%',
        institution: 'KCE',
        course: 'B.E. Mechanical Engineering',
        counselling_status: 'Pending',
        admission_stage: 'Counselling',
        calls_attempted: 2,
        calls_connected: 1,
        last_outcome: 'No Answer',
        next_action: 'Re-confirm lateral entry credit transfer requirements',
        lead_source: 'Education Expo / Fair',
        owner: 'Prof. Rajesh Kumar',
        date: moment().subtract(1, 'day').format('YYYY-MM-DD'),
    },
    {
        id: 'cq-117',
        record_number: 'REC-2026-00117',
        student_name: 'Yogeshwaran K.',
        mobile: '98421 98211',
        email: 'yogesh.k@gmail.com',
        city: 'Tiruppur',
        qualification: '12th / HSC',
        qualification_note: 'Result Pending',
        institution: 'KCE',
        course: 'B.E. Computer Science & Engineering',
        counselling_status: 'Pending',
        admission_stage: 'Counselling',
        calls_attempted: 2,
        calls_connected: 2,
        last_outcome: 'Interested',
        next_action: 'Phone counselling scheduled today at 04:15 PM',
        lead_source: 'School Outreach',
        owner: 'Prof. Rajesh Kumar',
        date: TODAY_STR,
    },
    {
        id: 'cq-106',
        record_number: 'REC-2026-00106',
        student_name: 'Sneha Parameswaran',
        mobile: '98940 71235',
        email: 'sneha.p@gmail.com',
        city: 'Palakkad',
        qualification: '12th / HSC',
        qualification_note: '91.5%',
        institution: 'KSA',
        course: 'B.Arch. Bachelor of Architecture',
        counselling_status: 'In Progress',
        admission_stage: 'Counselling',
        calls_attempted: 3,
        calls_connected: 3,
        last_outcome: 'Interested',
        next_action: 'Verify NATA scorecard & issue application link',
        lead_source: 'Website',
        owner: 'Prof. Rajesh Kumar',
        date: moment().subtract(2, 'days').format('YYYY-MM-DD'),
    },
];

const SAMPLE_TODAY_CALLS: TodayCallRow[] = [
    {
        id: 'tc-1',
        record_number: 'REC-2026-00110',
        student_name: 'Sanjay Vigneshwar',
        time: '10:05 AM',
        outcome: 'No Answer',
        outcomeClass: 'text-secondary',
        next_action: 'Re-confirm lateral entry credit transfer details.',
        mobile: '97890 11234',
        city: 'Salem',
        institution: 'KCE',
        course: 'B.E. Mechanical Engineering',
    },
    {
        id: 'tc-2',
        record_number: 'REC-2026-00106',
        student_name: 'Sneha Parameswaran',
        time: '9:30 AM',
        outcome: 'Interested',
        outcomeClass: 'text-dgreen',
        next_action: 'Verify NATA scorecard & issue application link.',
        mobile: '98940 71235',
        city: 'Palakkad',
        institution: 'KSA',
        course: 'B.Arch. Bachelor of Architecture',
    },
    {
        id: 'tc-3',
        record_number: 'REC-2026-00101',
        student_name: 'Harishankar Balasubramanian',
        time: '9:20 AM',
        outcome: 'Callback',
        outcomeClass: 'text-blue-600',
        next_action: 'Campus counselling appointment today at 11:00 AM.',
        showInlineRecord: true,
        mobile: '98431 55210',
        city: 'Coimbatore',
        institution: 'KCE',
        course: 'B.E. Computer Science & Engineering',
    },
];

const SAMPLE_APPOINTMENTS: AppointmentRow[] = [
    {
        id: 'apt-1',
        record_number: 'REC-2026-00092',
        student_name: 'Preethi Anand',
        mode: 'On-Campus',
        date_label: '2026-11-26',
        time: '04:00 PM',
        course: 'B.Arch. Bachelor of Architecture',
        institution: 'KSA',
        city: 'Coimbatore',
        mobile: '98941 22310',
        modeInlineWithTitle: true,
    },
    {
        id: 'apt-2',
        record_number: 'REC-2026-00101',
        student_name: 'Harishankar Balasubramanian',
        mode: 'On-Campus',
        date_label: 'Today',
        time: '11:00 AM',
        course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        city: 'Coimbatore',
        mobile: '98431 55210',
        modeInlineWithTitle: true,
    },
    {
        id: 'apt-3',
        record_number: 'REC-2026-00103',
        student_name: 'Praveen Kumar Venkatesh',
        mode: 'Video Call',
        date_label: 'Today',
        time: '02:30 PM',
        course: 'MBA Finance & Analytics',
        institution: 'KAHE',
        city: 'Erode',
        mobile: '90037 64812',
    },
    {
        id: 'apt-4',
        record_number: 'REC-2026-00117',
        student_name: 'Yogeshwaran K.',
        mode: 'Phone',
        date_label: 'Today',
        time: '04:15 PM',
        course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        city: 'Tiruppur',
        mobile: '98421 98211',
        modeInlineWithTitle: true,
    },
    {
        id: 'apt-5',
        record_number: 'REC-2026-00110',
        student_name: 'Sanjay Vigneshwar',
        mode: 'On-Campus',
        date_label: '2026-12-09',
        time: '10:30 AM',
        course: 'B.E. Mechanical Engineering',
        institution: 'KCE',
        city: 'Salem',
        mobile: '97890 11234',
    },
];

// =============================================================================
// PAGE COMPONENT
// =============================================================================

function CounsellorDashboard() {
    const router = useRouter();
    const [counsellorActivityView, setCounsellorActivityView] = React.useState<'chart' | 'table'>('chart');

    const [state, setState] = useSetState({
        counsellorName: 'Prof. Rajesh Kumar',
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        selectedStatCard: null as string | null,

        queueRows: SAMPLE_QUEUE_ROWS as QueueRow[],
        todayCalls: SAMPLE_TODAY_CALLS as TodayCallRow[],
        appointments: SAMPLE_APPOINTMENTS as AppointmentRow[],

        // Row dropdown menu
        openRowMenuId: null as string | null,
        rowMenuPos: null as { top: number; left: number; openUp: boolean } | null,

        // Shared modals (same as own_dashboard / all_contacts)
        isOpenAddContact: false,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        detailsInitialTab: 'overview' as ContactDetailTab,
        isOpenSchedule: false,
        isOpenUpdateStage: false,
        actionRow: null as QueueRow | null,

        // Schedule follow-up form
        scheduleDate: moment().add(1, 'day').toDate() as Date | null,
        scheduleTime: '11:00 AM',
        scheduleStaff: FOLLOWUP_STAFF_OPTIONS[0].value,
        scheduleAgenda: '',
        scheduleSubmitting: false,
    });

    useEffect(() => {
        try {
            const raw = localStorage.getItem('crmUser');
            if (raw) {
                const parsed = JSON.parse(raw);
                const fullName = [parsed?.first_name, parsed?.last_name]
                    .filter(Boolean)
                    .join(' ')
                    .trim();
                if (fullName) {
                    setState({ counsellorName: fullName });
                }
            }
        } catch {
            // Keep default sample counsellor name
        }

        let cancelled = false;
        const loadLive = async () => {
            try {
                const res: any = await (Models.contact as any).counsellor?.dashboard?.().catch(() => null);
                if (cancelled || !res?.success) return;
                if (res?.counsellor?.name) {
                    setState({ counsellorName: res.counsellor.name });
                }
            } catch {
                // Keep rich sample data if backend returns unavailable
            }
        };
        loadLive();
        return () => {
            cancelled = true;
        };
    }, []);

    const handlePeriodChange = (period: PeriodOption) => {
        if (period === 'Custom') {
            const today = moment().startOf('day').toDate();
            setState({
                datePeriod: period,
                from_date: state.from_date || today,
                to_date: state.to_date || today,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        setState({ datePeriod: period, from_date: from, to_date: to });
    };

    const clearCustomDates = () => {
        setState({ datePeriod: 'All', from_date: null, to_date: null });
    };

    const filteredQueueRows = useMemo(() => {
        const rows = state.queueRows as QueueRow[];
        if (state.datePeriod === 'All') return rows;
        const now = moment();
        return rows.filter((row) => {
            const m = moment(row.date, 'YYYY-MM-DD');
            if (state.datePeriod === 'Today') return m.isSame(now, 'day');
            if (state.datePeriod === 'This Week') return m.isSame(now, 'week');
            if (state.datePeriod === 'This Month') return m.isSame(now, 'month');
            if (state.datePeriod === 'This Year') return m.isSame(now, 'year');
            if (state.datePeriod === 'Custom') {
                if (state.from_date && m.isBefore(moment(state.from_date), 'day')) return false;
                if (state.to_date && m.isAfter(moment(state.to_date), 'day')) return false;
            }
            return true;
        });
    }, [state.queueRows, state.datePeriod, state.from_date, state.to_date]);

    const findOrBuildRow = (partial: {
        id: string;
        record_number: string;
        student_name: string;
        mobile: string;
        city: string;
        institution: string;
        course: string;
        next_action?: string;
        last_outcome?: string;
    }): QueueRow => {
        const existing = (state.queueRows as QueueRow[]).find(
            (r) => r.record_number === partial.record_number
        );
        if (existing) return existing;
        return {
            id: partial.id,
            record_number: partial.record_number,
            student_name: partial.student_name,
            mobile: partial.mobile,
            city: partial.city,
            qualification: '12th / HSC',
            qualification_note: 'Eligible for Admission',
            institution: partial.institution,
            course: partial.course,
            counselling_status: 'Pending',
            admission_stage: 'Counselling',
            calls_attempted: 1,
            calls_connected: 1,
            last_outcome: partial.last_outcome || 'Interested',
            next_action: partial.next_action || 'Counselling appointment scheduled',
            lead_source: 'Website',
            owner: state.counsellorName,
            date: TODAY_STR,
        };
    };

    const openViewDetails = async (row: QueueRow, tab: ContactDetailTab = 'overview') => {
        setState({
            actionRow: row,
            detailsInitialTab: tab,
            isOpenViewDetails: true,
            openRowMenuId: null,
            rowMenuPos: null,
        });

        if (!row?.id) return;
        try {
            const res: any = await Models.contacts.details(row.id);
            const d = res?.data;
            if (!d) return;
            setState({
                actionRow: {
                    ...row,
                    ...d,
                    id: String(d.id ?? row.id),
                    record_number: d.enquiryId || row.record_number,
                    student_name: d.studentName || row.student_name,
                    mobile: d.mobile || row.mobile,
                    email: d.email || row.email,
                    city: d.city || row.city,
                    qualification: d.educationLevel || d.currentQualification || row.qualification,
                    institution: d.interestedInstitution || row.institution,
                    course: d.interestedCourse || row.course,
                    admission_stage: d.admissionStage || row.admission_stage,
                    counselling_status: d.counsellingStatus || row.counselling_status,
                    allData: { ...(row.allData || {}), ...d },
                },
            });
        } catch (error) {
            console.error('Failed to load counselling contact details', error);
        }
    };

    const openCallUpdate = (row: QueueRow) =>
        setState({
            actionRow: row,
            isOpenCallUpdate: true,
            openRowMenuId: null,
            rowMenuPos: null,
        });

    const openScheduleModal = (row: QueueRow) =>
        setState({
            actionRow: row,
            isOpenSchedule: true,
            openRowMenuId: null,
            rowMenuPos: null,
            scheduleDate: moment().add(1, 'day').toDate(),
            scheduleTime: '11:00 AM',
            scheduleStaff:
                FOLLOWUP_STAFF_OPTIONS.find((o) => o.value.startsWith(state.counsellorName))?.value ||
                FOLLOWUP_STAFF_OPTIONS[0].value,
            scheduleAgenda: '',
        });

    const openUpdateStage = (row: QueueRow) =>
        setState({
            actionRow: row,
            isOpenUpdateStage: true,
            openRowMenuId: null,
            rowMenuPos: null,
        });

    const handleWhatsApp = (row: QueueRow) => {
        setState({ openRowMenuId: null, rowMenuPos: null });
        navigateToContactChat(router, '/counsellor/chat', row, row.mobile);
    };

    const handleSendEmail = (row: QueueRow) => {
        setState({ openRowMenuId: null, rowMenuPos: null });
        requestSendEmail({
            contact: row,
            send: (email) => {
                navigateToContactEmail(router, '/counsellor/email', email);
            },
            onUpdated: (email) => {
                setState({
                    queueRows: (state.queueRows as QueueRow[]).map((item) =>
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
            await (Models.contact as any).counsellor
                ?.schedule_followup?.(state.actionRow.id, {
                    followup_date: dateStr,
                    followup_time: state.scheduleTime,
                    agenda_notes: state.scheduleAgenda.trim(),
                    student_name: state.actionRow.student_name,
                    target_programme: state.actionRow.course,
                })
                .catch(() => null);

            setState({
                queueRows: (state.queueRows as QueueRow[]).map((item) =>
                    item.id === state.actionRow?.id
                        ? {
                            ...item,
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

    const mapToSidebar = (row: QueueRow | null): ContactDetailData | null => {
        if (!row) return null;
        const d = row.allData || row as any;
        return {
            id: row.id,
            studentName: row.student_name,
            recordNumber: row.record_number,
            statusBadge: row.admission_stage || row.counselling_status,
            academicYear: 'AY 2027–28',
            leadSource: row.lead_source,
            owner: row.owner,
            assignedOwner: row.owner,
            callsAttempted: row.calls_attempted,
            callsConnected: row.calls_connected,
            lastOutcome: row.last_outcome,
            nextAction: row.next_action,
            mobile: row.mobile,
            email: row.email,
            city: row.city,
            parentName: d.parentName,
            parentMobile: d.parentMobile,
            parentRelation: d.parentRelation,
            educationLevel: d.educationLevel,
            qualification: d.currentQualification || d.qualification || row.qualification,
            resultPending: Boolean(d.resultPending),
            resultMarks: d.resultMarks || row.qualification_note,
            institution: d.interestedInstitution || row.institution,
            course: d.interestedCourse || row.course,
            interestStream: d.interestedStream,
            degreeLevel: d.degreeLevel || d.interestedDegreeLevel,
            counsellingStatus: d.counsellingStatus || d.counselling_status || row.counselling_status,
            counsellingRemark: d.counsellingRemark || d.counselling_remark,
            counsellingFollowUpDate: d.counsellingFollowUpDate || d.counselling_followUpDate,
            counsellingFollowUpTime: d.counsellingFollowUpTime || d.counselling_followUpTime,
            referredByStaffName: d.referredByStaffName,
            referralReason: d.referralReason,
            upcomingCounsellingAppointment: d.upcomingCounsellingAppointment,
            admissionStage: d.admissionStage || row.admission_stage,
            remarks: d.remarks,
        };
    };

    const columns = [
        {
            accessor: 'record_number',
            title: 'Record Number',
            render: (row: QueueRow) => (
                <button
                    type="button"
                    className="record-number whitespace-nowrap hover:underline"
                    onClick={() => openViewDetails(row)}
                >
                    {row.record_number}
                </button>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student',
            render: (row: QueueRow) => (
                <button
                    type="button"
                    className="flex flex-col text-left"
                    onClick={() => openViewDetails(row)}
                >
                    <span className="text-[13.5px] font-semibold text-primary hover:text-dgreen dark:text-white">
                        {row.student_name}
                    </span>
                    <span className="mt-0.5 text-[12px] text-secondary">
                        {row.mobile} · {row.city}
                    </span>
                </button>
            ),
        },
        {
            accessor: 'course',
            title: 'Interested Course',
            render: (row: QueueRow) => (
                <div className="flex flex-col">
                    <span className="text-[13px] font-semibold text-primary dark:text-white">
                        {row.institution}
                    </span>
                    <span className="mt-0.5 line-clamp-1 max-w-[225px] text-[12.5px] text-secondary">
                        {row.course}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'counselling_status',
            title: 'Counselling Status',
            render: (row: QueueRow) => (
                <span
                    className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-0.5 text-[12px] font-semibold ${getStageBadgeClass(
                        row.counselling_status
                    )}`}
                >
                    {row.counselling_status}
                </span>
            ),
        },
        {
            accessor: 'admission_stage',
            title: 'Admission Stage',
            render: (row: QueueRow) => (
                <span
                    className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-0.5 text-[12px] font-semibold ${getStageBadgeClass(
                        row.admission_stage
                    )}`}
                >
                    {row.admission_stage}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: QueueRow) => {
                const menuOpen = state.openRowMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-center gap-2 whitespace-nowrap pr-1"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="btn-sm-green"
                            onClick={() => openCallUpdate(row)}
                        >
                            <PhoneCall />
                            <span>Call &amp; Update</span>
                        </button>
                        <button
                            type="button"
                            className="btn-sm-outline"
                            onClick={() => openScheduleModal(row)}
                        >
                            <CalendarClock className="text-dgreen" />
                            <span>Schedule Follow-up</span>
                        </button>
                        <button
                            type="button"
                            className="btn-sm-outline"
                            onClick={() => openViewDetails(row)}
                        >
                            <span>View Details</span>
                        </button>
                        <button
                            type="button"
                            className="btn-icon shrink-0"
                            aria-label="More actions"
                            aria-expanded={menuOpen}
                            onClick={(e) => {
                                e.stopPropagation();
                                if (menuOpen) {
                                    setState({ openRowMenuId: null, rowMenuPos: null });
                                    return;
                                }
                                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                                const menuWidth = 208;
                                const menuHeight = 140;
                                const gap = 6;
                                const openUp = rect.bottom + menuHeight + gap > window.innerHeight - 12;
                                // Keep menu fully on-screen; open below/above the dots (never over them)
                                const left = Math.min(
                                    Math.max(8, rect.right - menuWidth),
                                    window.innerWidth - menuWidth - 8
                                );
                                setState({
                                    openRowMenuId: row.id,
                                    rowMenuPos: {
                                        top: openUp ? rect.top - gap : rect.bottom + gap,
                                        left,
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
        ? (state.queueRows as QueueRow[]).find((r) => r.id === state.openRowMenuId) || null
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
                            <span>Update Counselling ...</span>
                        </button>
                        <button
                            type="button"
                            className="btn-menu-item"
                            onClick={() => handleWhatsApp(menuRow)}
                        >
                            <MessageCircle />
                            <span>WhatsApp Chat</span>
                        </button>
                        <button
                            type="button"
                            className="btn-menu-item"
                            onClick={() => handleSendEmail(menuRow)}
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
                <title>Counsellor Dashboard - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* ============================================================== */}
            {/* HEADER — Title | Period Pills | Add Contact | Counselling      */}
            {/* ============================================================== */}
            <div className="space-y-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex shrink-0 items-center gap-3">
                        <img
                            src="/assets/images/tele-dash.png"
                            alt="Counsellor Dashboard"
                            className="h-20 w-20 shrink-0 rounded-2xl object-contain"
                        />
                        <div>
                            <h1 className="page-title whitespace-nowrap">Dashboard</h1>
                            <p className="page-subtitle !mt-1">
                                {state.counsellorName} · AY 2027–28
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            onClick={() => router.push('/counsellor/contact?add=contact')}
                            className="btn-action-solid shrink-0 whitespace-nowrap"
                        >
                            <Plus />
                            <span>Add Contact</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => router.push('/counsellor/queue')}
                            className="btn-action-outline shrink-0 whitespace-nowrap"
                        >
                            <ClipboardCheck />
                            <span>Counselling</span>
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="contacts-category-tabs">
                        {PERIOD_OPTIONS.map((period) => (
                            <button
                                key={period}
                                type="button"
                                onClick={() => handlePeriodChange(period)}
                                className={`contacts-category-tab whitespace-nowrap ${state.datePeriod === period ? 'is-active' : ''
                                    }`}
                            >
                                {period === 'Custom' && <Calendar />}
                                <span>{period}</span>
                            </button>
                        ))}
                    </div>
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
                        <span className="text-muted">to</span>
                        <DatePicker
                            selected={state.to_date}
                            onChange={(date: Date | null) => setState({ to_date: date })}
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

                {state.datePeriod !== 'All' && (
                    <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                        <div className="contacts-filters__active !border-t-0 !pt-0">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            <span className="filter-chip">
                                {state.datePeriod === 'Custom'
                                    ? `Custom: ${state.from_date
                                        ? moment(state.from_date).format('DD/MM/YYYY')
                                        : '…'
                                    } – ${state.to_date
                                        ? moment(state.to_date).format('DD/MM/YYYY')
                                        : '…'
                                    }`
                                    : `Period: ${state.datePeriod}`}
                                <button type="button" onClick={clearCustomDates}>
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                            <button
                                type="button"
                                className="contacts-filters__clear"
                                onClick={clearCustomDates}
                            >
                                Clear all
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* ============================================================== */}
            {/* STAT CARDS — 4 KPI cards                                       */}
            {/* ============================================================== */}
            <OverviewStatCards
                className="rounded-md"
                count={4}
                selectedCard={state.selectedStatCard}
                onCardClick={(card) =>
                    setState({
                        selectedStatCard:
                            state.selectedStatCard === card.id ? null : String(card.id),
                    })
                }
                cards={[
                    {
                        id: 'calls_today',
                        title: 'Calls Made Today',
                        value: (state.todayCalls as TodayCallRow[]).length,
                        subtitle: 'Student & parent calls logged today',
                        valueClassName: '!text-dgreen',
                    },
                    {
                        id: 'pending_counselling',
                        title: 'Pending Counselling',
                        value: (state.queueRows as QueueRow[]).filter(
                            (r) => r.counselling_status !== 'Completed'
                        ).length,
                        subtitle: 'Pending & in-progress evaluations',
                        valueClassName: '!text-[#b45309]',
                    },
                    {
                        id: 'today_appointments',
                        title: "Today's Appointments",
                        value: (state.appointments as AppointmentRow[]).filter(
                            (a) => a.date_label === 'Today'
                        ).length,
                        subtitle: 'Campus, video & phone sessions today',
                    },
                    {
                        id: 'followups_due',
                        title: 'Follow-ups Due',
                        value: 3,
                        subtitle: 'Due today & overdue callbacks',
                        valueClassName: '!text-[#b91c1c]',
                    },
                ]}
            />

            {/* ============================================================== */}
            {/* ANALYTICS CHARTS                                               */}
            {/* ============================================================== */}
            <CounsellorDashboardCharts
                queueRows={filteredQueueRows}
                appointments={state.appointments as AppointmentRow[]}
                todayCalls={state.todayCalls as TodayCallRow[]}
            />

            {/* ============================================================== */}
            {/* MY COUNSELLING CALL ACTIVITY                                   */}
            {/* ============================================================== */}
            {counsellorActivityView === 'chart' ? (
                <ComboActivityChart
                    title="My Counselling Call Activity"
                    subtitle={`${state.counsellorName} · Monthly calls made, students contacted, pending follow-ups, and completed sessions`}
                    categories={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
                    xAxisTitle="Month"
                    yAxisTitle="Sessions / Calls"
                    rightSlot={
                        <div className="flex shrink-0 items-center gap-3">
                            <ChartTableToggle
                                viewMode={counsellorActivityView}
                                onChange={setCounsellorActivityView}
                            />
                            <button
                                type="button"
                                onClick={() => router.push('/counsellor/queue')}
                                className="shrink-0 text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                            >
                                View Counselling Queue
                            </button>
                        </div>
                    }
                    series={[
                        { name: 'Calls Made', type: 'line', data: [3, 4, 2, 4, 3, 2], color: '#1b5e3a' },
                        { name: 'Students Contacted', type: 'line', data: [2, 4, 2, 3, 3, 2], color: '#39854a' },
                        { name: 'Pending Follow-ups', type: 'line', data: [1, 2, 1, 3, 2, 1], color: '#d97706' },
                        { name: 'Completed Counselling', type: 'line', data: [2, 3, 2, 4, 3, 2], color: '#0ea5e9' },
                    ]}
                />
            ) : (
                <TelecallerTeamActivity
                    title="My Counselling Call Activity"
                    description={`${state.counsellorName} · Monthly counselling sessions and follow-up summary`}
                    actionText="View Counselling Queue"
                    actionUrl="/counsellor/queue"
                    nameColumnLabel="Month"
                    headerRight={
                        <ChartTableToggle
                            viewMode={counsellorActivityView}
                            onChange={setCounsellorActivityView}
                        />
                    }
                    columns={[
                        { key: 'callsMade', label: 'Calls Made', align: 'center' },
                        { key: 'studentsContacted', label: 'Students Contacted', align: 'center' },
                        { key: 'pendingFollowUps', label: 'Pending Follow-ups', align: 'center' },
                        { key: 'completed', label: 'Completed Counselling', align: 'center' },
                    ]}
                    members={[
                        {
                            id: 'jul',
                            name: 'Jul 2026',
                            role: state.counsellorName,
                            metrics: {
                                callsMade: { value: 3, className: 'text-dgreen' },
                                studentsContacted: 2,
                                pendingFollowUps: { value: 1, className: 'text-[#92400E]' },
                                completed: 2,
                            },
                        },
                        {
                            id: 'aug',
                            name: 'Aug 2026',
                            role: state.counsellorName,
                            metrics: {
                                callsMade: { value: 4, className: 'text-dgreen' },
                                studentsContacted: 4,
                                pendingFollowUps: { value: 2, className: 'text-[#92400E]' },
                                completed: 3,
                            },
                        },
                        {
                            id: 'sep',
                            name: 'Sep 2026',
                            role: state.counsellorName,
                            metrics: {
                                callsMade: { value: 2, className: 'text-dgreen' },
                                studentsContacted: 2,
                                pendingFollowUps: { value: 1, className: 'text-[#92400E]' },
                                completed: 2,
                            },
                        },
                        {
                            id: 'oct',
                            name: 'Oct 2026',
                            role: state.counsellorName,
                            metrics: {
                                callsMade: { value: 4, className: 'text-dgreen' },
                                studentsContacted: 3,
                                pendingFollowUps: { value: 3, className: 'text-[#92400E]' },
                                completed: 4,
                            },
                        },
                        {
                            id: 'nov',
                            name: 'Nov 2026',
                            role: state.counsellorName,
                            metrics: {
                                callsMade: { value: 3, className: 'text-dgreen' },
                                studentsContacted: 3,
                                pendingFollowUps: { value: 2, className: 'text-[#92400E]' },
                                completed: 3,
                            },
                        },
                        {
                            id: 'dec',
                            name: 'Dec 2026',
                            role: state.counsellorName,
                            metrics: {
                                callsMade: { value: 2, className: 'text-dgreen' },
                                studentsContacted: 2,
                                pendingFollowUps: { value: 1, className: 'text-[#92400E]' },
                                completed: 2,
                            },
                        },
                    ]}
                />
            )}

            {/* ============================================================== */}
            {/* COUNSELLING QUEUE TABLE PANEL                                  */}
            {/* ============================================================== */}
            <div className="overview-panel contacts-data-table-wrap !p-0">
                <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                    <h2 className="section-title !text-[15.5px]">Counselling Queue</h2>
                    <Link
                        href="/counsellor/queue"
                        className="text-[13px] font-semibold text-dgreen hover:underline"
                    >
                        View All
                    </Link>
                </div>

                <DataTable
                    className="contacts-data-table table-responsive no-rounded"
                    minHeight={240}
                    records={filteredQueueRows}
                    columns={columns as any}
                    withBorder={false}
                    highlightOnHover
                    noRecordsText="No data found"
                    onRowClick={(row: any) => openViewDetails((row?.record || row) as QueueRow)}
                />
            </div>

            {/* ============================================================== */}
            {/* BOTTOM TWO-COLUMN CARDS — Today's Calls | Upcoming Appointments */}
            {/* ============================================================== */}
            <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 lg:gap-5">
                {/* Today's Calls */}
                <div className="overview-panel flex h-full flex-col overflow-hidden  !p-0">
                    <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15.5px]">Today&apos;s Calls</h2>
                        <div className="flex items-center gap-3 text-[12.5px] font-semibold">
                            <span className="text-dgreen">
                                {(state.todayCalls as TodayCallRow[]).length} logged
                            </span>
                            <Link
                                href="/counsellor/follow_ups"
                                className="text-dgreen hover:underline"
                            >
                                Open Calls
                            </Link>
                        </div>
                    </div>

                    <div className="flex flex-1 flex-col divide-y divide-gray-100 dark:divide-gray-800">
                        {(state.todayCalls as TodayCallRow[]).map((call) => {
                            const rowObj = findOrBuildRow({
                                id: call.id,
                                record_number: call.record_number,
                                student_name: call.student_name,
                                mobile: call.mobile,
                                city: call.city,
                                institution: call.institution,
                                course: call.course,
                                next_action: call.next_action,
                                last_outcome: call.outcome,
                            });
                            return (
                                <div
                                    key={call.id}
                                    className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:flex-nowrap"
                                >
                                    <button
                                        type="button"
                                        className="min-w-0 flex-1 text-left"
                                        onClick={() => openViewDetails(rowObj)}
                                    >
                                        <div className="flex flex-wrap items-baseline gap-2">
                                            <span className="text-[14px] font-semibold text-primary hover:text-dgreen dark:text-white">
                                                {call.student_name}
                                            </span>
                                            {!call.showInlineRecord && (
                                                <span className="font-mono text-[12px] font-semibold text-dgreen">
                                                    {call.record_number}
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[12.5px] text-secondary">
                                            {call.showInlineRecord && (
                                                <>
                                                    <span className="font-mono font-semibold text-dgreen">
                                                        {call.record_number}
                                                    </span>
                                                    <span>·</span>
                                                </>
                                            )}
                                            <span className="font-mono">{call.time}</span>
                                            <span>·</span>
                                            <span className={`font-semibold ${call.outcomeClass}`}>
                                                {call.outcome}
                                            </span>
                                        </div>
                                        <p className="mt-1 line-clamp-1 text-[12.5px] text-secondary">
                                            Next Action: {call.next_action}
                                        </p>
                                    </button>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            className="btn-sm-green"
                                            onClick={() => openCallUpdate(rowObj)}
                                        >
                                            <span>Call &amp; Update</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-sm-outline"
                                            onClick={() => openScheduleModal(rowObj)}
                                        >
                                            <span>Follow-up</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Upcoming Appointments */}
                <div className="overview-panel flex h-full flex-col overflow-hidden  !p-0">
                    <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15.5px]">Upcoming Appointments</h2>
                        <Link
                            href="/counsellor/queue"
                            aria-label="Open appointments in Counselling Queue"
                            className="text-secondary hover:text-dgreen"
                        >
                            <Calendar className="h-4 w-4" />
                        </Link>
                    </div>

                    <div className="flex flex-1 flex-col divide-y divide-gray-100 dark:divide-gray-800">
                        {(state.appointments as AppointmentRow[]).map((appt) => {
                            const rowObj = findOrBuildRow({
                                id: appt.id,
                                record_number: appt.record_number,
                                student_name: appt.student_name,
                                mobile: appt.mobile,
                                city: appt.city,
                                institution: appt.institution,
                                course: appt.course,
                                next_action: `${appt.mode} counselling session (${formatDisplayDate(appt.date_label)} ${appt.time})`,
                            });
                            return (
                                <div
                                    key={appt.id}
                                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:flex-nowrap"
                                >
                                    <button
                                        type="button"
                                        className="min-w-0 flex-1 text-left"
                                        onClick={() => openViewDetails(rowObj)}
                                    >
                                        <div className="flex flex-wrap items-baseline gap-2">
                                            <span className="text-[14px] font-semibold text-primary hover:text-dgreen dark:text-white">
                                                {appt.student_name}
                                            </span>
                                            <span className="font-mono text-[12px] text-secondary">
                                                {appt.record_number}
                                            </span>
                                            {appt.modeInlineWithTitle && (
                                                <span className="text-[12px] font-semibold text-dgreen">
                                                    {appt.mode}
                                                </span>
                                            )}
                                        </div>
                                        {!appt.modeInlineWithTitle && (
                                            <div className="mt-0.5 text-[12px] font-semibold text-dgreen">
                                                {appt.mode}
                                            </div>
                                        )}
                                        <div className="mt-1 text-[12.5px] leading-snug text-secondary">
                                            <span className={appt.date_label === 'Today' ? '' : 'font-mono'}>
                                                {formatDisplayDate(appt.date_label)}
                                            </span>
                                            <span> · </span>
                                            <span className="font-mono">{appt.time}</span>
                                            <span> · {appt.course}</span>
                                        </div>
                                    </button>

                                    <div className="flex shrink-0 items-center gap-2">
                                        <button
                                            type="button"
                                            className="btn-sm-green"
                                            onClick={() => openCallUpdate(rowObj)}
                                        >
                                            <span>Call &amp; Update</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-sm-outline"
                                            onClick={() => openViewDetails(rowObj)}
                                        >
                                            <span>View Details</span>
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ============================================================== */}
            {/* COUNSELLOR MODALS (duplicated + renamed for counsellor role)   */}
            {/* ============================================================== */}
            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false })}
                onSave={(newContact: any) => {
                    const nextItem: QueueRow = {
                        id: `cq-${Date.now()}`,
                        record_number:
                            newContact?.record_number ||
                            `REC-2026-${String(Math.floor(120 + Math.random() * 800)).padStart(5, '0')}`,
                        student_name:
                            capitalizeFLetter(newContact?.student_name) ||
                            newContact?.student_name ||
                            'New Student',
                        mobile: newContact?.phone_number || newContact?.mobile || '98400 00000',
                        email: newContact?.email,
                        city: newContact?.city || 'Coimbatore',
                        qualification: newContact?.qualification || '12th / HSC',
                        qualification_note: 'Eligible for Admission',
                        institution: newContact?.institution || 'KAHE',
                        course: newContact?.target_course || 'B.E. Computer Science & Engineering',
                        counselling_status: 'Pending',
                        admission_stage: 'Counselling',
                        calls_attempted: 0,
                        calls_connected: 0,
                        last_outcome: 'New Enquiry',
                        next_action: 'Initial counselling evaluation pending',
                        lead_source: 'Direct Entry',
                        owner: state.counsellorName,
                        date: TODAY_STR,
                    };
                    setState({
                        queueRows: [nextItem, ...(state.queueRows as QueueRow[])],
                        isOpenAddContact: false,
                    });
                    Success('Contact added to counselling queue');
                }}
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={() => setState({ isOpenCallUpdate: false, actionRow: null })}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                mobile={state.actionRow?.mobile}
                statusBadge={state.actionRow?.admission_stage || state.actionRow?.counselling_status}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                course={state.actionRow?.course}
                city={state.actionRow?.city}
                callsAttempted={state.actionRow?.calls_attempted ?? 1}
                callsConnected={state.actionRow?.calls_connected ?? 0}
                submitLabel="Save Call & Update CRM"
                onSave={(payload) => {
                    if (!state.actionRow) return;
                    setState({
                        queueRows: (state.queueRows as QueueRow[]).map((item) =>
                            item.id === state.actionRow?.id
                                ? {
                                    ...item,
                                    calls_attempted: item.calls_attempted + 1,
                                    calls_connected: payload.countsConnected
                                        ? item.calls_connected + 1
                                        : item.calls_connected,
                                    last_outcome: payload.outcomeLabel,
                                    next_action:
                                        payload.remarks?.trim() ||
                                        (payload.nextAction === 'schedule'
                                            ? 'Follow-up counselling scheduled'
                                            : item.next_action),
                                }
                                : item
                        ),
                    });
                    Success('Call logged & CRM updated');
                }}
            />

            {/* Schedule Follow-up — same Modal pattern as admin/counsellor queue */}
            <Modal
                open={state.isOpenSchedule}
                close={() => setState({ isOpenSchedule: false, actionRow: null })}
                maxWidth="max-w-lg"
                addHeader={
                    <div className="py-1">
                        <div className="section-title !text-[16px]">Schedule Follow-up</div>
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
                                    placeholder="11:00 AM"
                                    bgColor="#ffffff"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="field-label">Assigned Staff</label>
                            <CustomSelect
                                options={FOLLOWUP_STAFF_OPTIONS}
                                value={
                                    FOLLOWUP_STAFF_OPTIONS.find((o) => o.value === state.scheduleStaff) || null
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
                            title="Follow-up Note"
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
                                {state.scheduleSubmitting ? 'Saving...' : 'Save Follow-up'}
                            </button>
                        </div>
                    </form>
                )}
            />

            <UpdateAdmissionStageModal
                open={state.isOpenUpdateStage}
                onClose={() => setState({ isOpenUpdateStage: false, actionRow: null })}
                contactId={state.actionRow?.id}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                currentStage={state.actionRow?.admission_stage || state.actionRow?.counselling_status}
                initialCounsellorId={
                    (state.actionRow as any)?.counsellor_id ??
                    (state.actionRow as any)?.counsellorId ??
                    (state.actionRow as any)?.allData?.counsellorId ??
                    (state.actionRow as any)?.allData?.counsellor_id ??
                    null
                }
                initialCounsellorName={
                    (state.actionRow as any)?.counsellorName ||
                    (state.actionRow as any)?.assigned_counsellor ||
                    null
                }
                submitLabel="Confirm Counselling Stage"
                mode="counsellor"
                onConfirm={({ stage }) => {
                    const label = String(stage.label || '');
                    const nextStatus: CounsellingStatus =
                        label === 'Admitted' || label === 'Not Interested'
                            ? 'Completed'
                            : label === 'Applied' ||
                                label === 'Documents Pending' ||
                                label === 'Fee Pending'
                                ? 'In Progress'
                                : 'Pending';
                    if (state.actionRow) {
                        setState({
                            queueRows: (state.queueRows as QueueRow[]).map((item) =>
                                item.id === state.actionRow?.id
                                    ? {
                                        ...item,
                                        admission_stage: label || item.admission_stage,
                                        counselling_status: nextStatus,
                                    }
                                    : item
                            ),
                        });
                    }
                    Success('Counselling stage updated');
                }}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() => setState({ isOpenViewDetails: false, actionRow: null })}
                contact={mapToSidebar(state.actionRow)}
                initialTab={state.detailsInitialTab}
                mode="counsellor"
            />
        </div>
    );
}

export default PrivateRouter(CounsellorDashboard);
