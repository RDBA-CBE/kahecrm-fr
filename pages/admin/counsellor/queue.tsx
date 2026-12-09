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
    CONTACT_CALL_OUTCOME_OPTIONS,
    CONTACT_INSTITUTION_OPTIONS,
    CONTACT_STAFF_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';
import Models from '@/imports/models.import';
import { capitalizeFLetter, Failure, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type ViewMode = 'counselling' | 'calls';
type CounsellingTab = 'pending' | 'in_progress' | 'completed' | 'all';
type CallsTab = 'all' | 'followups_due' | 'called_today' | 'not_called';
type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';
type CounsellingStatus = 'Pending' | 'In Progress' | 'Completed';
type FollowUpStatus = 'Due Today' | 'Overdue' | 'Upcoming' | 'Completed';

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
    mode: 'On-Campus' | 'Video Call' | 'Phone';
    course: string;
    institution: string;
    mobile: string;
    city: string;
    status: CounsellingStatus;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const INSTITUTION_OPTIONS = CONTACT_INSTITUTION_OPTIONS;
const CALL_OUTCOME_OPTIONS = CONTACT_CALL_OUTCOME_OPTIONS;
const FOLLOWUP_STAFF_OPTIONS = CONTACT_STAFF_OPTIONS.filter(
    (o) => o.value !== 'All Telecallers' && o.value !== 'Unassigned'
).map((o) => ({ value: o.value, label: o.value }));

const OUTCOME_TEXT_CLASS: Record<string, string> = {
    Interested: 'text-[#246B45]',
    'Counselling Needed': 'text-[#b45309]',
    Callback: 'text-blue-600',
    Busy: 'text-amber-600',
    'No Answer': 'text-gray-500',
    'Not Interested': 'text-red-600',
};

const COUNSELLING_BADGE_CLASS: Record<CounsellingStatus, string> = {
    Pending: 'border-[#f3d9a4] bg-[#fef7e6] text-[#b45309]',
    'In Progress': 'border-[#cfe0fc] bg-[#eff6ff] text-[#1d4ed8]',
    Completed: 'border-[#cce5d5] bg-[#eaf5ed] text-[#246B45]',
};

const FOLLOWUP_BADGE_CLASS: Record<FollowUpStatus, string> = {
    'Due Today': 'border-[#f3d9a4] bg-[#fef7e6] text-[#b45309]',
    Overdue: 'border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]',
    Upcoming: 'border-[#cfe0fc] bg-[#eff6ff] text-[#1d4ed8]',
    Completed: 'border-[#cce5d5] bg-[#eaf5ed] text-[#246B45]',
};

const TODAY_STR = moment().format('YYYY-MM-DD');

const SAMPLE_APPOINTMENTS: AppointmentItem[] = [
    {
        id: 'APT-01',
        contact_id: 'c-105',
        record_number: 'REC-2026-00105',
        student_name: 'Preethi Anand',
        date_label: '2026-11-26',
        time: '04:00 PM',
        mode: 'On-Campus',
        course: 'B.Tech Biotechnology',
        institution: 'KAHE',
        mobile: '9894122310',
        city: 'Coimbatore',
        status: 'Pending',
    },
    {
        id: 'APT-02',
        contact_id: 'c-101',
        record_number: 'REC-2026-00101',
        student_name: 'Harishankar Balasubramanian',
        date_label: 'Today',
        time: '11:00 AM',
        mode: 'On-Campus',
        course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        mobile: '9843155210',
        city: 'Coimbatore',
        status: 'Pending',
    },
    {
        id: 'APT-03',
        contact_id: 'c-103',
        record_number: 'REC-2026-00103',
        student_name: 'Praveen Kumar Venkatesh',
        date_label: 'Today',
        time: '02:30 PM',
        mode: 'Video Call',
        course: 'MBA Finance & Analytics',
        institution: 'KAHE',
        mobile: '9003764812',
        city: 'Erode',
        status: 'In Progress',
    },
    {
        id: 'APT-04',
        contact_id: 'c-104',
        record_number: 'REC-2026-00104',
        student_name: 'Yogeshwaran K.',
        date_label: 'Today',
        time: '04:15 PM',
        mode: 'Phone',
        course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        mobile: '9842198211',
        city: 'Tiruppur',
        status: 'Pending',
    },
    {
        id: 'APT-05',
        contact_id: 'c-107',
        record_number: 'REC-2026-00107',
        student_name: 'Sanjay Vigneshwar',
        date_label: '2026-12-08',
        time: '10:30 AM',
        mode: 'On-Campus',
        course: 'B.E. Mechanical Engineering',
        institution: 'KIT',
        mobile: '9789011234',
        city: 'Salem',
        status: 'In Progress',
    },
];

const SAMPLE_QUEUE_ITEMS: QueueItem[] = [
    {
        id: 'CQ-001',
        enquiry_id: 'c-q1',
        record_number: 'REC-2026-00401',
        student_name: 'Arvind Krishnan',
        city: 'Coimbatore',
        mobile: '9842210111',
        email: 'arvind.k@example.com',
        institution: 'KAHE',
        target_programme: 'B.E. Computer Science & Engineering',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 2,
        last_call_when: 'Today · 10:15 am',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: true,
        counselling_status: 'Pending',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '11:00 AM',
        next_action: `Interested: follow-up on ${TODAY_STR} for KAHE CSE counselling`,
        current_stage: 'Counselling',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-002',
        enquiry_id: 'c-q2',
        record_number: 'REC-2026-00402',
        student_name: 'Keerthana Balasubramanian',
        city: 'Coimbatore',
        mobile: '9842210211',
        email: 'keerthana.b@example.com',
        institution: 'KAHE',
        target_programme: 'B.Sc. Computer Science',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 2,
        last_call_when: 'Today · 10:30 am',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: true,
        counselling_status: 'Pending',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '11:30 AM',
        next_action: `Interested: follow-up on ${TODAY_STR} for scholarship slab`,
        current_stage: 'Counselling',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-003',
        enquiry_id: 'c-q3',
        record_number: 'REC-2026-00403',
        student_name: 'Surya Prakash',
        city: 'Coimbatore',
        mobile: '9842210311',
        email: 'surya.p@example.com',
        institution: 'KAHE',
        target_programme: 'B.Tech. Artificial Intelligence & Data Science',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 3,
        last_call_when: 'Today · 11:00 am',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: true,
        counselling_status: 'Pending',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '12:15 PM',
        next_action: `Interested: follow-up on ${TODAY_STR} for campus visit`,
        current_stage: 'Counselling',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-004',
        enquiry_id: 'c-q4',
        record_number: 'REC-2026-00404',
        student_name: 'Nivetha Senthil',
        city: 'Coimbatore',
        mobile: '9842210411',
        email: 'nivetha.s@example.com',
        institution: 'KAHE',
        target_programme: 'B.Com. Professional Accounting',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 1,
        last_call_when: 'Today · 11:20 am',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: true,
        counselling_status: 'Pending',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '02:00 PM',
        next_action: `Interested: follow-up on ${TODAY_STR} for fee structure`,
        current_stage: 'Counselling',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-005',
        enquiry_id: 'c-q5',
        record_number: 'REC-2026-00405',
        student_name: 'Deepak Rajendran',
        city: 'Coimbatore',
        mobile: '9842210511',
        email: 'deepak.r@example.com',
        institution: 'KAHE',
        target_programme: 'BBA Business Administration',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 2,
        last_call_when: 'Today · 11:45 am',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: true,
        counselling_status: 'Pending',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '03:00 PM',
        next_action: `Interested: follow-up on ${TODAY_STR} for hostel details`,
        current_stage: 'Counselling',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-101',
        enquiry_id: 'c-101',
        record_number: 'REC-2026-00101',
        student_name: 'Harishankar Balasubramanian',
        city: 'Coimbatore',
        mobile: '9843155210',
        email: 'harishankar.b@example.com',
        institution: 'KCE',
        target_programme: 'B.E. Computer Science & Engineering',
        referred_by: 'P. Malathi',
        last_outcome: 'Interested',
        call_count: 4,
        last_call_when: 'Today · 12:32 pm',
        last_call_by: 'Dr. Kavitha Rajan',
        called_today: true,
        counselling_status: 'Pending',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '11:00 AM',
        next_action: `Interested: follow-up on ${TODAY_STR} for scholarship slab`,
        current_stage: 'Counselling',
        assigned_counsellor: 'Dr. Kavitha Rajan',
    },
    {
        id: 'CQ-103',
        enquiry_id: 'c-103',
        record_number: 'REC-2026-00103',
        student_name: 'Praveen Kumar Venkatesh',
        city: 'Erode',
        mobile: '9003764812',
        email: 'praveen.v@example.com',
        institution: 'KAHE',
        target_programme: 'MBA Finance & Analytics',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 4,
        last_call_when: 'Today · 9:50 AM',
        last_call_by: 'Dr. Meenakshi V.',
        called_today: true,
        counselling_status: 'In Progress',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '02:30 PM',
        next_action: 'TANCET score review & MBA specialisation counselling',
        current_stage: 'Applied',
        assigned_counsellor: 'Dr. Meenakshi V.',
    },
    {
        id: 'CQ-106',
        enquiry_id: 'c-106',
        record_number: 'REC-2026-00106',
        student_name: 'Sneha Parameswaran',
        city: 'Palakkad',
        mobile: '9894071235',
        email: 'sneha.p@example.com',
        institution: 'KSA',
        target_programme: 'B.Arch. Bachelor of Architecture',
        referred_by: 'Priya Nair',
        last_outcome: 'Counselling Needed',
        call_count: 3,
        last_call_when: '5 days ago · 12:15 PM',
        last_call_by: 'Priya Nair',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(1, 'day').format('YYYY-MM-DD'),
        followup_time: '03:00 PM',
        next_action: 'Verify NATA scorecard & issue allotment memo',
        current_stage: 'Admitted',
        assigned_counsellor: 'Dr. Kavitha Rajan',
    },
    {
        id: 'CQ-104',
        enquiry_id: 'c-104',
        record_number: 'REC-2026-00104',
        student_name: 'Yogeshwaran K.',
        city: 'Tiruppur',
        mobile: '9842198211',
        email: 'yogesh.k@example.com',
        institution: 'KCE',
        target_programme: 'B.E. Computer Science & Engineering',
        referred_by: 'Arunachalam S.',
        last_outcome: 'Interested',
        call_count: 2,
        last_call_when: 'Today · 10:15 AM',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: true,
        counselling_status: 'Pending',
        followup_status: 'Due Today',
        followup_date: TODAY_STR,
        followup_time: '04:15 PM',
        next_action: 'Phone counselling with parent regarding AI & ML track',
        current_stage: 'Counselling',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-105',
        enquiry_id: 'c-105',
        record_number: 'REC-2026-00105',
        student_name: 'Preethi Anand',
        city: 'Coimbatore',
        mobile: '9894122310',
        email: 'preethi.a@example.com',
        institution: 'KAHE',
        target_programme: 'B.Tech Biotechnology',
        referred_by: 'K. Kavitha',
        last_outcome: 'Counselling Needed',
        call_count: 2,
        last_call_when: 'Yesterday · 04:00 PM',
        last_call_by: 'Dr. Kavitha Rajan',
        called_today: false,
        counselling_status: 'Pending',
        followup_status: 'Upcoming',
        followup_date: moment().add(1, 'day').format('YYYY-MM-DD'),
        followup_time: '04:00 PM',
        next_action: 'On-campus lab tour and fee break-up briefing',
        current_stage: 'Counselling',
        assigned_counsellor: 'Dr. Kavitha Rajan',
    },
    {
        id: 'CQ-107',
        enquiry_id: 'c-107',
        record_number: 'REC-2026-00107',
        student_name: 'Sanjay Vigneshwar',
        city: 'Salem',
        mobile: '9789011234',
        email: 'sanjay.v@example.com',
        institution: 'KIT',
        target_programme: 'B.E. Mechanical Engineering',
        referred_by: 'S. Ramesh Kumar',
        last_outcome: 'Callback',
        call_count: 3,
        last_call_when: 'Today · 11:20 AM',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: true,
        counselling_status: 'In Progress',
        followup_status: 'Upcoming',
        followup_date: moment().add(1, 'day').format('YYYY-MM-DD'),
        followup_time: '10:30 AM',
        next_action: 'Confirm hostel block & lateral transfer eligibility',
        current_stage: 'Applied',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-108',
        enquiry_id: 'c-108',
        record_number: 'REC-2026-00108',
        student_name: 'Nandhini Selvaraj',
        city: 'Pollachi',
        mobile: '9789422109',
        email: 'nandhini.s@example.com',
        institution: 'KCP',
        target_programme: 'Pharm.D Doctor of Pharmacy',
        referred_by: 'Arunachalam S.',
        last_outcome: 'Interested',
        call_count: 3,
        last_call_when: '2 days ago · 03:45 PM',
        last_call_by: 'Dr. Meenakshi V.',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(2, 'day').format('YYYY-MM-DD'),
        next_action: 'Spot provisional admission issued; fee token paid',
        current_stage: 'Admitted',
        assigned_counsellor: 'Dr. Meenakshi V.',
    },
    {
        id: 'CQ-109',
        enquiry_id: 'c-109',
        record_number: 'REC-2026-00109',
        student_name: 'Karthik Subramanian',
        city: 'Coimbatore',
        mobile: '9842198210',
        institution: 'KCE',
        target_programme: 'B.E. Electronics & Communication Engineering',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 2,
        last_call_when: '3 days ago · 05:10 PM',
        last_call_by: 'Dr. Kavitha Rajan',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(3, 'day').format('YYYY-MM-DD'),
        next_action: 'Documents verified and counselling signed off',
        current_stage: 'Applied',
        assigned_counsellor: 'Dr. Kavitha Rajan',
    },
    {
        id: 'CQ-110',
        enquiry_id: 'c-110',
        record_number: 'REC-2026-00110',
        student_name: 'Meena Ramesh',
        city: 'Erode',
        mobile: '9629155020',
        institution: 'KAHE',
        target_programme: 'B.Tech Information Technology',
        referred_by: 'P. Malathi',
        last_outcome: 'Interested',
        call_count: 2,
        last_call_when: '4 days ago · 11:00 AM',
        last_call_by: 'Dr. Meenakshi V.',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(4, 'day').format('YYYY-MM-DD'),
        next_action: 'Scholarship form approved and submitted',
        current_stage: 'Admitted',
        assigned_counsellor: 'Dr. Meenakshi V.',
    },
    {
        id: 'CQ-111',
        enquiry_id: 'c-111',
        record_number: 'REC-2026-00111',
        student_name: 'A. Divya Bharathi',
        city: 'Salem',
        mobile: '9000012345',
        institution: 'KAHE',
        target_programme: 'M.Sc Data Science',
        referred_by: 'P. Malathi',
        last_outcome: 'Interested',
        call_count: 3,
        last_call_when: '5 days ago · 02:15 PM',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(5, 'day').format('YYYY-MM-DD'),
        next_action: 'Completed counselling & hostel booking confirmed',
        current_stage: 'Admitted',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
    {
        id: 'CQ-112',
        enquiry_id: 'c-112',
        record_number: 'REC-2026-00112',
        student_name: 'R. Keerthana',
        city: 'Pollachi',
        mobile: '9843241180',
        institution: 'KIT',
        target_programme: 'B.E. Artificial Intelligence & Data Science',
        referred_by: 'K. Kavitha',
        last_outcome: 'Counselling Needed',
        call_count: 1,
        last_call_when: '6 days ago · 10:30 AM',
        last_call_by: 'Dr. Kavitha Rajan',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(6, 'day').format('YYYY-MM-DD'),
        next_action: 'Admission confirmation letter emailed',
        current_stage: 'Admitted',
        assigned_counsellor: 'Dr. Kavitha Rajan',
    },
    {
        id: 'CQ-113',
        enquiry_id: 'c-113',
        record_number: 'REC-2026-00113',
        student_name: 'S. Vigneshwaran',
        city: 'Madurai',
        mobile: '9789155670',
        institution: 'KCP',
        target_programme: 'B.Pharm Bachelor of Pharmacy',
        referred_by: 'Priya Nair',
        last_outcome: 'Interested',
        call_count: 2,
        last_call_when: '1 week ago · 04:40 PM',
        last_call_by: 'Dr. Meenakshi V.',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(7, 'day').format('YYYY-MM-DD'),
        next_action: 'Completed counselling session & fee receipt logged',
        current_stage: 'Admitted',
        assigned_counsellor: 'Dr. Meenakshi V.',
    },
    {
        id: 'CQ-114',
        enquiry_id: 'c-114',
        record_number: 'REC-2026-00114',
        student_name: 'M. Deepika',
        city: 'Karur',
        mobile: '9443288519',
        institution: 'KAHE',
        target_programme: 'B.Com Accounting & Finance',
        referred_by: 'Direct Walk-in',
        last_outcome: 'Interested',
        call_count: 1,
        last_call_when: '1 week ago · 11:45 AM',
        last_call_by: 'Prof. Rajesh Kumar',
        called_today: false,
        counselling_status: 'Completed',
        followup_status: 'Completed',
        followup_date: moment().subtract(8, 'day').format('YYYY-MM-DD'),
        next_action: 'Original certificates verified at admin desk',
        current_stage: 'Admitted',
        assigned_counsellor: 'Prof. Rajesh Kumar',
    },
];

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

const formatPhone = (phone: string) => {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length === 10) return `${digits.slice(0, 5)} ${digits.slice(5)}`;
    if (digits.length > 10) return `${digits.slice(-10, -5)} ${digits.slice(-5)}`;
    return phone || '—';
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
// PAGE COMPONENT
// =============================================================================

const CounsellorQueuePage = () => {
    const [state, setState] = useSetState({
        viewMode: 'counselling' as ViewMode,
        counsellingTab: 'pending' as CounsellingTab,
        callsTab: 'all' as CallsTab,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        search: '',
        institutionFilter: 'All Institutions',
        outcomeFilter: 'All Call Outcomes',
        currentPage: 1,
        recordsPerPage: 10,
        loading: false,
        items: SAMPLE_QUEUE_ITEMS as QueueItem[],
        appointments: SAMPLE_APPOINTMENTS as AppointmentItem[],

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
        scheduleTime: '11:00 AM',
        scheduleStaff: FOLLOWUP_STAFF_OPTIONS[0].value,
        scheduleAgenda: '',
        scheduleSubmitting: false,
    });

    const debouncedSearch = useDebounce(state.search, 300);

    // Sync gently with Models.contact.counsellor if live non-empty records exist
    useEffect(() => {
        let cancelled = false;
        const loadLive = async () => {
            try {
                const res: any = await (Models.contact as any).counsellor?.queue({ page: 1, page_size: 50 }).catch(() => null);
                if (cancelled || !res) return;
                const raw = res?.results || res?.data;
                // Keep rich sample data when mock returns only legacy 4-row seed
                if (Array.isArray(raw) && raw.length > 5) {
                    const mapped: QueueItem[] = raw.map((item: any, idx: number) => ({
                        id: String(item.id || `CQ-${idx + 1}`),
                        enquiry_id: String(item.enquiry_id || item.contact_id || item.id || idx),
                        record_number: item.record_number || item.enquiry_id || `REC-2026-${String(idx + 101).padStart(5, '0')}`,
                        student_name: capitalizeFLetter(item.student_name) || item.student_name || 'Candidate',
                        city: capitalizeFLetter(item.city) || item.city || 'Coimbatore',
                        mobile: item.mobile || item.contact_number || '',
                        email: item.email,
                        institution: item.institution || 'KAHE',
                        target_programme: item.target_programme || item.target_course || 'Academic Course',
                        referred_by: item.referred_by || 'Telecaller',
                        last_outcome: item.last_outcome || item.session_outcome || 'Interested',
                        call_count: Number(item.call_count ?? item.attempts ?? 1),
                        last_call_when: item.last_call_when || 'Today · 11:00 AM',
                        last_call_by: item.last_call_by || item.assigned_counsellor || 'Dr. Kavitha Rajan',
                        called_today: Boolean(item.called_today),
                        counselling_status:
                            item.status === 'Completed'
                                ? 'Completed'
                                : item.status === 'In Progress'
                                  ? 'In Progress'
                                  : 'Pending',
                        followup_status: (item.followup_status as FollowUpStatus) || 'Due Today',
                        followup_date: item.followup_date || TODAY_STR,
                        followup_time: item.followup_time || '11:00 AM',
                        next_action: item.next_action || item.referral_reason || 'Counselling follow-up scheduled',
                        current_stage: item.current_stage || 'Counselling',
                        assigned_counsellor: item.assigned_counsellor || item.counsellor || 'Dr. Kavitha Rajan',
                        notes: item.notes,
                    }));
                    setState({ items: mapped });
                }
            } catch {
                // Keep sample queue items
            }
        };
        loadLive();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Counts for header switcher & sub-tabs
    const counts = useMemo(() => {
        const pending = state.items.filter((i) => i.counselling_status === 'Pending').length;
        const inProgress = state.items.filter((i) => i.counselling_status === 'In Progress').length;
        const completed = state.items.filter((i) => i.counselling_status === 'Completed').length;
        const allCases = state.items.length;

        const followupsDue = state.items.filter(
            (i) => i.followup_status === 'Due Today' || i.followup_status === 'Overdue'
        ).length;
        const calledToday = state.items.filter((i) => i.called_today).length;
        const notCalled = state.items.filter((i) => i.call_count === 0).length;

        return {
            counsellingActive: pending + inProgress,
            callsTotal: allCases,
            pending,
            inProgress,
            completed,
            allCases,
            followupsDue,
            calledToday,
            notCalled,
        };
    }, [state.items]);

    // Filtered rows for table
    const filtered = useMemo(() => {
        let rows = [...state.items];

        if (state.viewMode === 'counselling') {
            if (state.counsellingTab === 'pending') {
                rows = rows.filter((r) => r.counselling_status === 'Pending');
            } else if (state.counsellingTab === 'in_progress') {
                rows = rows.filter((r) => r.counselling_status === 'In Progress');
            } else if (state.counsellingTab === 'completed') {
                rows = rows.filter((r) => r.counselling_status === 'Completed');
            }
        } else {
            if (state.callsTab === 'followups_due') {
                rows = rows.filter((r) => r.followup_status === 'Due Today' || r.followup_status === 'Overdue');
            } else if (state.callsTab === 'called_today') {
                rows = rows.filter((r) => r.called_today);
            } else if (state.callsTab === 'not_called') {
                rows = rows.filter((r) => r.call_count === 0);
            }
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

        if (state.viewMode === 'calls' && state.outcomeFilter !== 'All Call Outcomes') {
            rows = rows.filter((r) => r.last_outcome === state.outcomeFilter);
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
        state.viewMode,
        state.counsellingTab,
        state.callsTab,
        debouncedSearch,
        state.institutionFilter,
        state.outcomeFilter,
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
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD / MM / YYYY') : '…'} – ${
                  state.to_date ? moment(state.to_date).format('DD / MM / YYYY') : '…'
              }`
            : `Period: ${state.datePeriod}`;

    const findOrBuildItemFromAppointment = (appt: AppointmentItem): QueueItem => {
        const existing = state.items.find(
            (i) => i.enquiry_id === appt.contact_id || i.record_number === appt.record_number
        );
        if (existing) return existing;
        return {
            id: appt.id,
            enquiry_id: appt.contact_id,
            record_number: appt.record_number,
            student_name: appt.student_name,
            city: appt.city,
            mobile: appt.mobile,
            institution: appt.institution,
            target_programme: appt.course,
            referred_by: 'Telecaller',
            last_outcome: 'Interested',
            call_count: 1,
            last_call_when: `${appt.date_label} · ${appt.time}`,
            last_call_by: 'Dr. Kavitha Rajan',
            called_today: appt.date_label === 'Today',
            counselling_status: appt.status,
            followup_status: appt.date_label === 'Today' ? 'Due Today' : 'Upcoming',
            followup_date: appt.date_label === 'Today' ? TODAY_STR : appt.date_label,
            followup_time: appt.time,
            next_action: `${appt.mode} counselling session`,
            current_stage: 'Counselling',
            assigned_counsellor: 'Dr. Kavitha Rajan',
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
            scheduleTime: row.followup_time || '11:00 AM',
            scheduleStaff:
                FOLLOWUP_STAFF_OPTIONS.find((o) => o.value.startsWith(row.assigned_counsellor))?.value ||
                FOLLOWUP_STAFF_OPTIONS[0].value,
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
            academicYear: 'AY 2026–27',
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
            title: 'Student',
            width: 215,
            render: (row: QueueItem) => (
                <button type="button" className="flex flex-col text-left" onClick={() => openViewDetails(row)}>
                    <span className="text-[13px] font-bold text-primary hover:text-[#246B45] dark:text-white">
                        {row.student_name}
                    </span>
                    <span className="mt-0.5 text-[12px] text-secondary">{row.city}</span>
                </button>
            ),
        },
        {
            accessor: 'mobile',
            title: 'Mobile',
            width: 130,
            render: (row: QueueItem) => (
                <span className="whitespace-nowrap text-[13px] font-medium text-primary dark:text-gray-200">
                    {formatPhone(row.mobile)}
                </span>
            ),
        },
        {
            accessor: 'target_programme',
            title: 'Interested Course',
            width: 230,
            render: (row: QueueItem) => (
                <div className="flex flex-col">
                    <span className="text-[13px] font-bold text-primary dark:text-white">{row.institution}</span>
                    <span className="mt-0.5 line-clamp-1 max-w-[215px] text-[12px] text-secondary">
                        {row.target_programme}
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
                            className={`text-[13px] font-semibold ${
                                OUTCOME_TEXT_CLASS[row.last_outcome] || 'text-primary'
                            }`}
                        >
                            {row.last_outcome}
                        </span>
                        <span className="text-[12px] font-medium text-muted">({row.call_count})</span>
                    </div>
                    <span className="mt-0.5 line-clamp-2 max-w-[195px] text-[12px] text-secondary">
                        {row.last_call_when} · {row.last_call_by}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'counselling_status',
            title: 'Counselling Status',
            width: 140,
            render: (row: QueueItem) => (
                <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[12px] font-semibold ${
                        COUNSELLING_BADGE_CLASS[row.counselling_status]
                    }`}
                >
                    {row.counselling_status}
                </span>
            ),
        },
        {
            accessor: 'followup_status',
            title: 'Follow-up / Next Action',
            width: 215,
            render: (row: QueueItem) => (
                <div className="flex flex-col">
                    <span
                        className={`inline-flex w-fit items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                            FOLLOWUP_BADGE_CLASS[row.followup_status]
                        }`}
                    >
                        {row.followup_status}
                    </span>
                    <span className="mt-1 text-[12px] font-medium text-secondary">{row.followup_date}</span>
                    <span className="mt-0.5 line-clamp-1 max-w-[205px] text-[12px] text-secondary">
                        {row.next_action}
                    </span>
                </div>
            ),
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
                        <button type="button" className="btn-sm-solid" onClick={() => openCallUpdate(row)}>
                            <PhoneCall />
                            <span>Call &amp; Update</span>
                        </button>
                        <button type="button" className="btn-sm-outline" onClick={() => openScheduleModal(row)}>
                            <CalendarClock className="text-[#246B45]" />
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
        <div className="min-h-screen space-y-5 bg-[#f7faf8] p-4 sm:p-6 dark:bg-[#060818]">
            <Head>
                <title>Counselling &amp; Calls - KAHE CRM</title>
            </Head>
            {rowActionsMenu}

            {/* ============================================================== */}
            {/* HEADER ROW — Title | Mode Switcher | Period Pills | Add Contact */}
            {/* ============================================================== */}
            <div className="space-y-3">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                    <div className="shrink-0">
                        <h1 className="page-title whitespace-nowrap">Counselling &amp; Calls</h1>
                        <p className="page-subtitle !mt-1.5">AY 2026–27</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 xl:flex-nowrap">
                        {/* Mode Switcher: Counselling vs Calls */}
                        <div className="contacts-category-tabs shrink-0">
                            <button
                                type="button"
                                className={`contacts-category-tab !px-3 !py-1.5 !text-[13px] whitespace-nowrap ${
                                    state.viewMode === 'counselling' ? 'is-active' : ''
                                }`}
                                onClick={() => setState({ viewMode: 'counselling', currentPage: 1 })}
                            >
                                <ClipboardCheck className="h-4 w-4 shrink-0 text-[#246B45]" />
                                <span>Counselling</span>
                                <span className="contacts-category-tab__count">{counts.counsellingActive}</span>
                            </button>
                            <button
                                type="button"
                                className={`contacts-category-tab !px-3 !py-1.5 !text-[13px] whitespace-nowrap ${
                                    state.viewMode === 'calls' ? 'is-active' : ''
                                }`}
                                onClick={() => setState({ viewMode: 'calls', currentPage: 1 })}
                            >
                                <PhoneCall className="h-4 w-4 shrink-0 text-[#246B45]" />
                                <span>Calls</span>
                                <span className="contacts-category-tab__count">{counts.callsTotal}</span>
                            </button>
                        </div>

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
                    </div>
                )}
            </div>

            {/* ============================================================== */}
            {/* COUNSELLING MODE: Upcoming Appointments + Sub-tabs & Filters    */}
            {/* ============================================================== */}
            {state.viewMode === 'counselling' && (
                <>
                    {/* Upcoming Appointments 2-Column Panel */}
                    <div className="overview-panel overflow-hidden !p-0">
                        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                            <h2 className="section-title !text-[15px]">Upcoming Appointments</h2>
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-secondary">
                                <Calendar className="h-3.5 w-3.5 text-[#246B45]" />
                                <span>{state.appointments.length} scheduled</span>
                            </span>
                        </div>

                        <div className="grid grid-cols-1 gap-px bg-gray-200/80 lg:grid-cols-2 dark:bg-gray-800">
                            {state.appointments.map((appt) => (
                                <div
                                    key={appt.id}
                                    className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-4 sm:flex-nowrap dark:bg-[#0e1726]"
                                >
                                    <button
                                        type="button"
                                        className="min-w-0 flex-1 text-left"
                                        onClick={() => openViewDetails(findOrBuildItemFromAppointment(appt))}
                                    >
                                        <div className="truncate text-[14px] font-semibold leading-snug text-primary hover:text-[#246B45] dark:text-white">
                                            {appt.student_name}
                                        </div>
                                        <div className="mt-1 truncate text-[12px] leading-snug text-secondary">
                                            <span className={appt.date_label === 'Today' ? '' : 'font-mono'}>
                                                {appt.date_label}
                                            </span>
                                            <span> · </span>
                                            <span className="font-mono">{appt.time}</span>
                                            <span>
                                                {' '}
                                                · {appt.mode} · {appt.course}
                                            </span>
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
                                            <span>Update Status</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                            {state.appointments.length % 2 === 1 && (
                                <div className="hidden bg-[#e7ebe9] lg:block dark:bg-[#111b2c]" />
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
                                    isSearchable={false}
                                    bgColor="#ffffff"
                                />
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* ============================================================== */}
            {/* CALLS MODE: Calling Sub-tabs + Compact Filters Row             */}
            {/* ============================================================== */}
            {state.viewMode === 'calls' && (
                <div className="space-y-3">
                    <div className="contacts-category-tabs">
                        {(
                            [
                                { key: 'all', label: 'All Calling Queue', count: counts.callsTotal },
                                { key: 'followups_due', label: 'Follow-ups Due', count: counts.followupsDue },
                                { key: 'called_today', label: 'Called Today', count: counts.calledToday },
                                { key: 'not_called', label: 'Not Called Yet', count: counts.notCalled },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                className={`contacts-category-tab ${
                                    state.callsTab === tab.key ? 'is-active' : ''
                                }`}
                                onClick={() => setState({ callsTab: tab.key, currentPage: 1 })}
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
                                placeholder="Search record no., student, mobile..."
                                bgColor="#ffffff"
                                icon={<Search />}
                                className="!font-medium"
                            />
                        </div>
                        <div className="w-full sm:w-44">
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
                                isSearchable={false}
                                bgColor="#ffffff"
                            />
                        </div>
                        <div className="w-full sm:w-48">
                            <CustomSelect
                                options={CALL_OUTCOME_OPTIONS}
                                value={
                                    CALL_OUTCOME_OPTIONS.find((o) => o.value === state.outcomeFilter) ||
                                    CALL_OUTCOME_OPTIONS[0]
                                }
                                onChange={(opt) =>
                                    setState({
                                        outcomeFilter: opt ? String(opt.value) : 'All Call Outcomes',
                                        currentPage: 1,
                                    })
                                }
                                placeholder="All Call Outcomes"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                            />
                        </div>
                    </div>
                </div>
            )}

            {(state.search.trim() ||
                state.institutionFilter !== 'All Institutions' ||
                (state.viewMode === 'calls' && state.outcomeFilter !== 'All Call Outcomes') ||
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
                        {state.viewMode === 'calls' && state.outcomeFilter !== 'All Call Outcomes' && (
                            <span className="filter-chip">
                                Outcome: {state.outcomeFilter}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setState({ outcomeFilter: 'All Call Outcomes', currentPage: 1 })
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
                                    outcomeFilter: 'All Call Outcomes',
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
                </div>
            )}

            {/* ============================================================== */}
            {/* DATA TABLE (Shared across Counselling & Calls modes)           */}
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
                        infoLabel={state.viewMode === 'calls' ? 'calls' : 'cases'}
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
                                        dateFormat="dd / MM / yyyy"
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
                            <label className="field-label">Responsible Counsellor / Staff</label>
                            <CustomSelect
                                options={FOLLOWUP_STAFF_OPTIONS}
                                value={
                                    FOLLOWUP_STAFF_OPTIONS.find((o) => o.value === state.scheduleStaff) ||
                                    FOLLOWUP_STAFF_OPTIONS[0]
                                }
                                onChange={(opt) =>
                                    setState({
                                        scheduleStaff: opt
                                            ? String(opt.value)
                                            : FOLLOWUP_STAFF_OPTIONS[0].value,
                                    })
                                }
                                isClearable={false}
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
