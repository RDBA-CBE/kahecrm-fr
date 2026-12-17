import React, { useEffect, useMemo } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    Inbox,
    Send,
    FileEdit,
    Pencil,
    BookOpen,
    History,
    Mail,
    Search,
    Calendar,
    Eye,
    MoreHorizontal,
    CornerUpLeft,
    RotateCcw,
    User,
    Trash2,
    Save,
    X,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import DatePicker from 'react-datepicker';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import TextArea from '@/components/TextArea';
import Pagination from '@/common_component/pagination';
import Modal from '@/common_component/modal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { confirmAction, Failure, formatDisplayDate, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';

// =============================================================================
// TYPES & SAMPLE DATA
// =============================================================================

type EmailTab = 'inbox' | 'sent' | 'drafts' | 'compose' | 'templates' | 'history';
type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';

interface StudentRecipient {
    id: string;
    student_name: string;
    record_number: string;
    email: string;
    mobile: string;
    city: string;
    institution: string;
    course: string;
    statusBadge: string;
}

interface InboxEmail {
    id: string;
    student_id: string;
    student_name: string;
    record_number: string;
    from_email: string;
    to_email: string;
    subject: string;
    body: string;
    received_at: string;
    received_date: string;
    state: 'Read' | 'Unread';
}

interface SentEmail {
    id: string;
    student_id: string;
    student_name: string;
    record_number: string;
    from_email: string;
    to_email: string;
    subject: string;
    template_name: string;
    body: string;
    sent_by: string;
    sent_at: string;
    sent_date: string;
    status: string;
}

interface DraftEmail {
    id: string;
    student_id: string;
    student_name: string;
    record_number: string;
    to_email: string;
    subject: string;
    template_name: string;
    body: string;
    saved_at: string;
}

interface EmailTemplate {
    id: string;
    name: string;
    category: string;
    subject: string;
    body: string;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const STUDENTS: StudentRecipient[] = [
    {
        id: 'stu-112',
        student_name: 'Aravindh Natarajan',
        record_number: 'REC-2026-00112',
        email: 'aravindh.nat@gmail.com',
        mobile: '98421 44510',
        city: 'Coimbatore',
        institution: 'KAHE',
        course: 'MCA Master of Computer Applications',
        statusBadge: 'Interested',
    },
    {
        id: 'stu-101',
        student_name: 'Harishankar Balasubramanian',
        record_number: 'REC-2026-00101',
        email: 'harishankar.b@gmail.com',
        mobile: '98431 55210',
        city: 'Coimbatore',
        institution: 'KCE',
        course: 'B.E. Computer Science & Engineering',
        statusBadge: 'Counselling',
    },
    {
        id: 'stu-109',
        student_name: 'Meghna Subramanian',
        record_number: 'REC-2026-00109',
        email: 'meghna.subra@gmail.com',
        mobile: '97890 11223',
        city: 'Coimbatore',
        institution: 'KAHE',
        course: 'M.Sc. Biotechnology',
        statusBadge: 'New',
    },
    {
        id: 'stu-102',
        student_name: 'Nandhini Selvaraj',
        record_number: 'REC-2026-00102',
        email: 'nandhini.s08@gmail.com',
        mobile: '97894 22109',
        city: 'Pollachi',
        institution: 'KCP',
        course: 'Pharm.D Doctor of Pharmacy',
        statusBadge: 'Interested',
    },
    {
        id: 'stu-103',
        student_name: 'Praveen Kumar Venkatesh',
        record_number: 'REC-2026-00103',
        email: 'praveen.kv@yahoo.com',
        mobile: '90037 64812',
        city: 'Erode',
        institution: 'KAHE',
        course: 'MBA Finance & Analytics',
        statusBadge: 'Counselling',
    },
    {
        id: 'stu-122',
        student_name: 'Sabarish Narasimhan',
        record_number: 'REC-2026-00122',
        email: 'sabarish.n2026@gmail.com',
        mobile: '94432 88519',
        city: 'Tiruppur',
        institution: 'KCE',
        course: 'B.E. Computer Science & Engineering',
        statusBadge: 'Interested',
    },
    {
        id: 'stu-106',
        student_name: 'Sneha Parameswaran',
        record_number: 'REC-2026-00106',
        email: 'sneha.p@gmail.com',
        mobile: '98940 71235',
        city: 'Palakkad',
        institution: 'KSA',
        course: 'B.Arch. Bachelor of Architecture',
        statusBadge: 'Applied',
    },
    {
        id: 'stu-104',
        student_name: 'Aishwarya Lakshmi R.',
        record_number: 'REC-2026-00104',
        email: '',
        mobile: '97891 55670',
        city: 'Tiruppur',
        institution: 'KAHE',
        course: 'B.Tech. Artificial Intelligence & Data Science',
        statusBadge: 'Contacted',
    },
    {
        id: 'stu-120',
        student_name: 'Anushree Vijayakumar',
        record_number: 'REC-2026-00120',
        email: '',
        mobile: '98422 33190',
        city: 'Coimbatore',
        institution: 'KAHE',
        course: 'B.Sc. Computer Science',
        statusBadge: 'New',
    },
];

const INITIAL_INBOX: InboxEmail[] = [
    {
        id: 'inb-1',
        student_id: 'stu-101',
        student_name: 'Harishankar Balasubramanian',
        record_number: 'REC-2026-00101',
        from_email: 'harishankar.b@gmail.com',
        to_email: 'admissions@karpagam.edu.in',
        subject: 'Re: Counselling Appointment Confirmation — Karpagam Institutions (REC-2026-00101)',
        body: `Respected Madam,\n\nThank you for confirming our 11:00 AM campus counselling slot. My father and I are bringing my 10th CBSE/State marksheet and cousin Karthik Balasubramanian's alumni register details for verification.\n\nRegards,\nHarishankar B.`,
        received_at: '2026-12-07 · 08:45 AM',
        received_date: '2026-12-07',
        state: 'Unread',
    },
    {
        id: 'inb-2',
        student_id: 'stu-106',
        student_name: 'Sneha Parameswaran',
        record_number: 'REC-2026-00106',
        from_email: 'sneha.p@gmail.com',
        to_email: 'admissions@karpagam.edu.in',
        subject: 'Query on B.Arch Portfolio & NATA Verification Slot',
        body: `Hello Sir,\n\nI submitted application APP-2026-00106 for B.Arch at Karpagam School of Architecture. Could you confirm if the NATA scorecard printout needs to be attested before tomorrow's verification?\n\nThanks,\nSneha Parameswaran`,
        received_at: '2026-12-07 · 10:15 AM',
        received_date: '2026-12-07',
        state: 'Unread',
    },
    {
        id: 'inb-3',
        student_id: 'stu-103',
        student_name: 'Praveen Kumar Venkatesh',
        record_number: 'REC-2026-00103',
        from_email: 'praveen.kv@yahoo.com',
        to_email: 'admissions@karpagam.edu.in',
        subject: 'Re: MBA Finance & Analytics Program Brochure & Hostel Fee',
        body: `Dear Dr. Meenakshi,\n\nThank you for sending the MBA curriculum brochure. Please share the hostel fee schedule and TANCET scholarship slab details ahead of today's 2:30 PM video call.\n\nBest regards,\nPraveen Kumar V.`,
        received_at: '2026-12-06 · 06:20 PM',
        received_date: '2026-12-06',
        state: 'Read',
    },
];

const INITIAL_SENT: SentEmail[] = [
    {
        id: 'snt-1',
        student_id: 'stu-101',
        student_name: 'Harishankar Balasubramanian',
        record_number: 'REC-2026-00101',
        from_email: 'admissions@karpagam.edu.in',
        to_email: 'harishankar.b@gmail.com',
        subject: 'Counselling Appointment Confirmation — Karpagam Institutions (REC-2026-00101)',
        template_name: 'Counselling Appointment Confirmation',
        body: `Dear Harishankar Balasubramanian,\n\nYour On-Campus Admission Counselling session for B.E. Computer Science & Engineering at KCE is confirmed for today at 11:00 AM at Block A Admissions Lounge.\n\nWarm regards,\nCounselling Cell\nKarpagam Institutions`,
        sent_by: 'Priya Nair',
        sent_at: '2026-12-06 · 04:15 PM',
        sent_date: '2026-12-06',
        status: 'Sent (Demo)',
    },
    {
        id: 'snt-2',
        student_id: 'stu-103',
        student_name: 'Praveen Kumar Venkatesh',
        record_number: 'REC-2026-00103',
        from_email: 'admissions@karpagam.edu.in',
        to_email: 'praveen.kv@yahoo.com',
        subject: 'MBA Finance & Analytics Programme Details — KAHE',
        template_name: 'Course Information',
        body: `Dear Praveen Kumar V.,\n\nPlease find attached the syllabus and placement highlights for MBA Finance & Analytics at Karpagam Academy of Higher Education (KAHE).\n\nWarm regards,\nDr. Meenakshi V.\nAdmissions Counselling`,
        sent_by: 'Dr. Meenakshi V.',
        sent_at: '2026-12-05 · 02:40 PM',
        sent_date: '2026-12-05',
        status: 'Sent (Demo)',
    },
    {
        id: 'snt-3',
        student_id: 'stu-106',
        student_name: 'Sneha Parameswaran',
        record_number: 'REC-2026-00106',
        from_email: 'admissions@karpagam.edu.in',
        to_email: 'sneha.p@gmail.com',
        subject: 'Following up on your Admission Application — KSA B.Arch',
        template_name: 'Admission Enquiry Follow-up',
        body: `Dear Sneha Parameswaran,\n\nWe have received your B.Arch enquiry and queued your NATA scorecard verification. Please reply with your preferred time slot for portfolio review.\n\nRegards,\nProf. Rajesh Kumar`,
        sent_by: 'Prof. Rajesh Kumar',
        sent_at: '2026-12-07 · 09:50 AM',
        sent_date: '2026-12-07',
        status: 'Sent (Demo)',
    },
];

const INITIAL_DRAFTS: DraftEmail[] = [
    {
        id: 'drf-1',
        student_id: 'stu-104',
        student_name: 'Aishwarya Lakshmi R.',
        record_number: 'REC-2026-00104',
        to_email: 'aishwarya.r@gmail.com',
        subject: 'Sibling Fee Concession & Bus Route Details — KAHE',
        template_name: 'Admission Enquiry Follow-up',
        body: `Dear Aishwarya Lakshmi R.,\n\nAs discussed during our call, we have noted your sibling concession request for B.Tech AI & Data Science at KAHE. Please share your 12th mid-term marksheet when ready.\n\nWarm regards,\nAdmissions Desk`,
        saved_at: '2026-12-07 · 09:30 AM',
    },
];

const EMAIL_TEMPLATES: EmailTemplate[] = [
    {
        id: 'tpl-1',
        name: 'Admission Enquiry Follow-up',
        category: 'Outreach',
        subject: 'Following up on your Admission Enquiry ({{enquiry_id}}) — Karpagam Institutions',
        body: `Dear {{student_name}},\n\nThank you for connecting with Karpagam Institutions regarding admissions for {{academic_year}}.\n\nWe would be pleased to assist you with eligibility details, scholarship slabs, and hostel/transport information for {{course}} at {{institution}}. Please reply to this email or call our Admissions Desk if you would like to schedule a 1-on-1 discussion.\n\nWarm regards,\nAdmissions Desk\nKarpagam Institutions`,
    },
    {
        id: 'tpl-2',
        name: 'Course Information',
        category: 'Program Details',
        subject: '{{course}} Program Overview & Fee Highlights — {{academic_year}}',
        body: `Dear {{student_name}},\n\nThank you for your interest in {{course}} at {{institution}}.\n\nKey highlights for {{academic_year}} include updated curriculum modules, dedicated industry labs, merit scholarship slabs, and placement preparation support.\n\nWarm regards,\nAdmissions Counselling`,
    },
    {
        id: 'tpl-3',
        name: 'Counselling Appointment Confirmation',
        category: 'Counselling',
        subject: 'Counselling Appointment Confirmation — Karpagam Institutions ({{enquiry_id}})',
        body: `Dear {{student_name}},\n\nYour Admission Counselling session for {{course}} at {{institution}} is confirmed. Please bring copies of your 10th/12th marksheets and Aadhaar card for verification.\n\nWarm regards,\nCounselling Cell\nKarpagam Institutions`,
    },
    {
        id: 'tpl-4',
        name: 'Campus Visit Information',
        category: 'Campus Visit',
        subject: 'Welcome to Karpagam Campus — Visit Directions & Schedule',
        body: `Dear {{student_name}},\n\nWe look forward to welcoming you and your family for a guided tour of {{institution}} and a briefing on {{course}}.\n\nPlease report at the Block A Admissions Lounge with your Record No. {{enquiry_id}}.\n\nWarm regards,\nKarpagam Admissions Office`,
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

const applyTemplateVars = (text: string, student: StudentRecipient) =>
    text
        .replace(/\{\{student_name\}\}/g, student.student_name)
        .replace(/\{\{course\}\}/g, student.course)
        .replace(/\{\{institution\}\}/g, student.institution)
        .replace(/\{\{record_number\}\}/g, student.record_number)
        .replace(/\{\{enquiry_id\}\}/g, student.record_number)
        .replace(/\{\{academic_year\}\}/g, 'AY 2026–27');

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

const EmailPage = () => {
    const router = useRouter();
    const [state, setState] = useSetState({
        activeTab: 'inbox' as EmailTab,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        search: '',
        studentSearch: '',
        templateSearch: '',
        templateCategory: 'All',
        currentPage: 1,
        recordsPerPage: 10,

        inbox: INITIAL_INBOX as InboxEmail[],
        sent: INITIAL_SENT as SentEmail[],
        drafts: INITIAL_DRAFTS as DraftEmail[],

        // Row action menu portal
        openMenuId: null as string | null,
        menuKind: null as 'inbox' | 'sent' | 'history' | null,
        menuPos: null as { top: number; left: number; openUp: boolean } | null,

        // View modals
        viewingInbox: null as InboxEmail | null,
        viewingSent: null as SentEmail | null,

        // Profile sidebar
        profileStudent: null as StudentRecipient | null,

        // Compose state
        selectedStudentId: STUDENTS[1].id, // Harishankar Balasubramanian default
        composeTo: STUDENTS[1].email,
        composeTemplate: '',
        composeSubject: '',
        composeBody: '',
        editingDraftId: null as string | null,
        isOpenPreview: false,
    });

    // useSetState recreates its setter, so only route changes should rerun this effect.
    useEffect(() => {
        const recipient = router.query.to;
        if (!router.isReady || router.query.tab !== 'compose') return;

        setState({
            activeTab: 'compose',
            ...(typeof recipient === 'string' ? { composeTo: recipient } : {}),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query.tab, router.query.to]);

    const debouncedSearch = useDebounce(state.search, 250);
    const debouncedStudentSearch = useDebounce(state.studentSearch, 200);

    const unreadCount = useMemo(
        () => state.inbox.filter((m) => m.state === 'Unread').length,
        [state.inbox]
    );

    const selectedStudent = useMemo(
        () => STUDENTS.find((s) => s.id === state.selectedStudentId) || STUDENTS[0],
        [state.selectedStudentId]
    );

    const filteredStudents = useMemo(() => {
        const q = debouncedStudentSearch.trim().toLowerCase();
        if (!q) return STUDENTS;
        return STUDENTS.filter(
            (s) =>
                s.student_name.toLowerCase().includes(q) ||
                s.record_number.toLowerCase().includes(q) ||
                s.email.toLowerCase().includes(q) ||
                s.mobile.replace(/\D/g, '').includes(q.replace(/\D/g, ''))
        );
    }, [debouncedStudentSearch]);

    const matchesPeriod = (dateStr: string) => {
        if (!state.from_date && !state.to_date) return true;
        const d = moment(dateStr, 'YYYY-MM-DD', true);
        if (!d.isValid()) return true;
        if (state.from_date && d.isBefore(moment(state.from_date).startOf('day'))) return false;
        if (state.to_date && d.isAfter(moment(state.to_date).endOf('day'))) return false;
        return true;
    };

    const filteredInbox = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        return state.inbox.filter((item) => {
            if (!matchesPeriod(item.received_date)) return false;
            if (!q) return true;
            return (
                item.student_name.toLowerCase().includes(q) ||
                item.from_email.toLowerCase().includes(q) ||
                item.subject.toLowerCase().includes(q)
            );
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.inbox, debouncedSearch, state.from_date, state.to_date]);

    const filteredSent = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        return state.sent.filter((item) => {
            if (!matchesPeriod(item.sent_date)) return false;
            if (!q) return true;
            return (
                item.student_name.toLowerCase().includes(q) ||
                item.to_email.toLowerCase().includes(q) ||
                item.subject.toLowerCase().includes(q)
            );
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.sent, debouncedSearch, state.from_date, state.to_date]);

    const filteredDrafts = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        if (!q) return state.drafts;
        return state.drafts.filter(
            (d) =>
                d.student_name.toLowerCase().includes(q) ||
                d.to_email.toLowerCase().includes(q) ||
                d.subject.toLowerCase().includes(q)
        );
    }, [state.drafts, debouncedSearch]);

    const historyItems = useMemo(() => {
        const incoming = state.inbox.map((m) => ({
            id: `hist-${m.id}`,
            direction: 'Received' as const,
            student_id: m.student_id,
            student_name: m.student_name,
            record_number: m.record_number,
            email: m.from_email,
            subject: m.subject,
            staff_or_sender: m.student_name,
            timestamp: m.received_at,
            date: m.received_date,
            status: m.state,
            inboxRef: m,
            sentRef: undefined as SentEmail | undefined,
        }));
        const outgoing = state.sent.map((m) => ({
            id: `hist-${m.id}`,
            direction: 'Sent' as const,
            student_id: m.student_id,
            student_name: m.student_name,
            record_number: m.record_number,
            email: m.to_email,
            subject: m.subject,
            staff_or_sender: m.sent_by,
            timestamp: m.sent_at,
            date: m.sent_date,
            status: m.status,
            inboxRef: undefined as InboxEmail | undefined,
            sentRef: m,
        }));
        const q = debouncedSearch.trim().toLowerCase();
        return [...incoming, ...outgoing].filter((row) => {
            if (!matchesPeriod(row.date)) return false;
            if (!q) return true;
            return (
                row.student_name.toLowerCase().includes(q) ||
                row.email.toLowerCase().includes(q) ||
                row.subject.toLowerCase().includes(q) ||
                row.staff_or_sender.toLowerCase().includes(q)
            );
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.inbox, state.sent, debouncedSearch, state.from_date, state.to_date]);

    const filteredTemplates = useMemo(() => {
        const q = state.templateSearch.trim().toLowerCase();
        return EMAIL_TEMPLATES.filter((t) => {
            if (state.templateCategory !== 'All' && t.category !== state.templateCategory) return false;
            if (!q) return true;
            return (
                t.name.toLowerCase().includes(q) ||
                t.subject.toLowerCase().includes(q) ||
                t.body.toLowerCase().includes(q)
            );
        });
    }, [state.templateSearch, state.templateCategory]);

    const paginatedInbox = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filteredInbox.slice(start, start + state.recordsPerPage);
    }, [filteredInbox, state.currentPage, state.recordsPerPage]);

    const paginatedSent = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filteredSent.slice(start, start + state.recordsPerPage);
    }, [filteredSent, state.currentPage, state.recordsPerPage]);

    const paginatedDrafts = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filteredDrafts.slice(start, start + state.recordsPerPage);
    }, [filteredDrafts, state.currentPage, state.recordsPerPage]);

    const paginatedHistory = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return historyItems.slice(start, start + state.recordsPerPage);
    }, [historyItems, state.currentPage, state.recordsPerPage]);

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

    const switchTab = (tab: EmailTab) => {
        setState({
            activeTab: tab,
            currentPage: 1,
            search: '',
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const findStudent = (studentId?: string, email?: string, name?: string): StudentRecipient => {
        return (
            STUDENTS.find((s) => s.id === studentId || s.email === email || s.student_name === name) || {
                id: studentId || 'stu-custom',
                student_name: name || 'Student',
                record_number: 'REC-2026-00101',
                email: email || '',
                mobile: '98431 55210',
                city: 'Coimbatore',
                institution: 'KAHE',
                course: 'B.E. Computer Science & Engineering',
                statusBadge: 'Counselling',
            }
        );
    };

    const openProfileByRef = (studentId?: string, email?: string, name?: string) => {
        const stu = findStudent(studentId, email, name);
        setState({
            profileStudent: stu,
            viewingInbox: null,
            viewingSent: null,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const openInboxModal = (email: InboxEmail) => {
        setState({
            inbox: state.inbox.map((m) => (m.id === email.id ? { ...m, state: 'Read' } : m)),
            viewingInbox: { ...email, state: 'Read' },
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const openSentModal = (email: SentEmail) => {
        setState({
            viewingSent: email,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const openReplyInCompose = (email: InboxEmail) => {
        const stu = findStudent(email.student_id, email.from_email, email.student_name);
        const subj = email.subject.startsWith('Re:') ? email.subject : `Re: ${email.subject}`;
        setState({
            activeTab: 'compose',
            selectedStudentId: stu.id,
            composeTo: email.from_email,
            composeTemplate: '',
            composeSubject: subj,
            composeBody: `Dear ${email.student_name},\n\nThank you for your email.\n\n---\nOn ${formatDisplayDate(email.received_at)}, ${email.student_name} wrote:\n${email.body}`,
            editingDraftId: null,
            viewingInbox: null,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const openResendInCompose = (email: SentEmail) => {
        const stu = findStudent(email.student_id, email.to_email, email.student_name);
        setState({
            activeTab: 'compose',
            selectedStudentId: stu.id,
            composeTo: email.to_email,
            composeTemplate: email.template_name || '',
            composeSubject: email.subject,
            composeBody: email.body,
            editingDraftId: null,
            viewingSent: null,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const openDraftInCompose = (draft: DraftEmail) => {
        const stu = findStudent(draft.student_id, draft.to_email, draft.student_name);
        setState({
            activeTab: 'compose',
            selectedStudentId: stu.id,
            composeTo: draft.to_email,
            composeTemplate: draft.template_name || '',
            composeSubject: draft.subject,
            composeBody: draft.body,
            editingDraftId: draft.id,
        });
    };

    const handleSelectRecipient = (student: StudentRecipient) => {
        setState({
            selectedStudentId: student.id,
            composeTo: student.email,
        });
    };

    const handleTemplateSelect = (templateName: string) => {
        const tpl = EMAIL_TEMPLATES.find((t) => t.name === templateName);
        if (!tpl) {
            setState({ composeTemplate: '' });
            return;
        }
        setState({
            composeTemplate: tpl.name,
            composeSubject: applyTemplateVars(tpl.subject, selectedStudent),
            composeBody: applyTemplateVars(tpl.body, selectedStudent),
        });
    };

    const handleSaveDraft = () => {
        if (!state.composeTo.trim() && !state.composeSubject.trim() && !state.composeBody.trim()) {
            Failure('Enter subject or message before saving draft');
            return;
        }
        const now = moment().format('DD/MM/YYYY · hh:mm A');
        const draftObj: DraftEmail = {
            id: state.editingDraftId || `drf-${Date.now()}`,
            student_id: selectedStudent.id,
            student_name: selectedStudent.student_name,
            record_number: selectedStudent.record_number,
            to_email: state.composeTo.trim() || selectedStudent.email,
            subject: state.composeSubject.trim() || '(No Subject)',
            template_name: state.composeTemplate || 'Custom Email',
            body: state.composeBody,
            saved_at: now,
        };
        const exists = state.drafts.some((d) => d.id === draftObj.id);
        setState({
            drafts: exists
                ? state.drafts.map((d) => (d.id === draftObj.id ? draftObj : d))
                : [draftObj, ...state.drafts],
            editingDraftId: draftObj.id,
        });
        Success('Email draft saved');
    };

    const handleDeleteDraft = (id: string) => {
        confirmAction({
            title: 'Delete email draft?',
            text: 'This draft will be permanently removed.',
            confirmButtonText: 'Yes, Delete',
            onConfirm: () => {
                setState({
                    drafts: state.drafts.filter((d) => d.id !== id),
                    editingDraftId: state.editingDraftId === id ? null : state.editingDraftId,
                });
                Success('Draft deleted');
            },
        });
    };

    const handleSendEmail = () => {
        if (!state.composeTo.trim()) {
            Failure('Recipient email is required');
            return;
        }
        if (!state.composeSubject.trim()) {
            Failure('Email subject is required');
            return;
        }
        if (!state.composeBody.trim()) {
            Failure('Message body is required');
            return;
        }
        const newSent: SentEmail = {
            id: `snt-${Date.now()}`,
            student_id: selectedStudent.id,
            student_name: selectedStudent.student_name,
            record_number: selectedStudent.record_number,
            from_email: 'admissions@karpagam.edu.in',
            to_email: state.composeTo.trim(),
            subject: state.composeSubject.trim(),
            template_name: state.composeTemplate || 'Custom Email',
            body: state.composeBody.trim(),
            sent_by: 'Dr. Kavitha Rajan',
            sent_at: moment().format('DD/MM/YYYY · hh:mm A'),
            sent_date: moment().format('YYYY-MM-DD'),
            status: 'Sent (Demo)',
        };
        setState({
            sent: [newSent, ...state.sent],
            drafts: state.editingDraftId
                ? state.drafts.filter((d) => d.id !== state.editingDraftId)
                : state.drafts,
            editingDraftId: null,
            composeSubject: '',
            composeBody: '',
            composeTemplate: '',
            isOpenPreview: false,
            activeTab: 'sent',
            currentPage: 1,
        });
        Success(`Email sent to ${newSent.to_email}`);
    };

    const mapToSidebar = (stu: StudentRecipient | null): ContactDetailData | null => {
        if (!stu) return null;
        return {
            id: stu.id,
            studentName: stu.student_name,
            recordNumber: stu.record_number,
            statusBadge: stu.statusBadge,
            mobile: stu.mobile,
            email: stu.email,
            city: stu.city,
            institution: stu.institution,
            course: stu.course,
            academicYear: 'AY 2026–27',
        };
    };

    const openMenu = (e: React.MouseEvent, id: string, kind: 'inbox' | 'sent' | 'history') => {
        if (state.openMenuId === id) {
            setState({ openMenuId: null, menuKind: null, menuPos: null });
            return;
        }
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const menuHeight = 110;
        const openUp = rect.bottom + menuHeight > window.innerHeight - 12;
        setState({
            openMenuId: id,
            menuKind: kind,
            menuPos: {
                top: openUp ? rect.top - 6 : rect.bottom + 6,
                left: Math.max(8, rect.right - 208),
                openUp,
            },
        });
    };

    // Table columns
    const inboxColumns = [
        {
            accessor: 'student_name',
            title: 'Student',
            render: (row: InboxEmail) => (
                <button
                    type="button"
                    onClick={() => openProfileByRef(row.student_id, row.from_email, row.student_name)}
                    className="flex items-center gap-2 text-left"
                >
                    {row.state === 'Unread' && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-green" />
                    )}
                    <span
                        className={`text-[14px] text-primary hover:text-dgreen dark:text-white ${
                            row.state === 'Unread' ? 'font-semibold' : 'font-normal'
                        }`}
                    >
                        {row.student_name}
                    </span>
                </button>
            ),
        },
        {
            accessor: 'from_email',
            title: 'From',
            render: (row: InboxEmail) => (
                <span className="text-[14px] font-normal text-secondary">{row.from_email}</span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            render: (row: InboxEmail) => (
                <div className="flex max-w-[300px] flex-col">
                    <span className="truncate text-[14px] font-semibold text-primary dark:text-white">
                        {row.subject}
                    </span>
                    <span className="mt-0.5 truncate text-[13px] text-secondary">{row.body}</span>
                </div>
            ),
        },
        {
            accessor: 'received_at',
            title: 'Received At',
            render: (row: InboxEmail) => (
                <span className="whitespace-nowrap font-mono text-[13px] text-secondary">
                    {formatDisplayDate(row.received_at)}
                </span>
            ),
        },
        {
            accessor: 'state',
            title: 'State',
            render: (row: InboxEmail) => (
                <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[12.5px] font-semibold ${
                        row.state === 'Unread'
                            ? 'border-[#cce5d5] bg-[#eaf5ed] text-dgreen'
                            : 'border-gray-200 bg-gray-50 text-secondary dark:border-gray-700 dark:bg-gray-800'
                    }`}
                >
                    {row.state}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 135,
            render: (row: InboxEmail) => (
                <div
                    className="relative flex items-center justify-end gap-2 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button type="button" className="btn-sm-outline" onClick={() => openInboxModal(row)}>
                        <Eye />
                        <span>Read</span>
                    </button>
                    <button
                        type="button"
                        className="btn-icon shrink-0"
                        aria-label="More actions"
                        onClick={(e) => openMenu(e, row.id, 'inbox')}
                    >
                        <MoreHorizontal className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    const sentColumns = [
        {
            accessor: 'student_name',
            title: 'Student',
            width: 215,
            render: (row: SentEmail) => (
                <button
                    type="button"
                    onClick={() => openProfileByRef(row.student_id, row.to_email, row.student_name)}
                    className="text-left text-[14px] font-semibold text-primary hover:text-dgreen dark:text-white"
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'to_email',
            title: 'To Email',
            width: 195,
            render: (row: SentEmail) => (
                <span className="text-[14px] text-secondary">{row.to_email}</span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            width: 260,
            render: (row: SentEmail) => (
                <span className="line-clamp-1 max-w-[245px] text-[14px] font-medium text-primary dark:text-white">
                    {row.subject}
                </span>
            ),
        },
        {
            accessor: 'template_name',
            title: 'Template',
            width: 185,
            render: (row: SentEmail) => (
                <span className="line-clamp-2 text-[13px] text-secondary">{row.template_name}</span>
            ),
        },
        {
            accessor: 'sent_by',
            title: 'Sent By',
            width: 140,
            render: (row: SentEmail) => (
                <span className="text-[14px] text-secondary">{row.sent_by}</span>
            ),
        },
        {
            accessor: 'sent_at',
            title: 'Sent At',
            width: 185,
            render: (row: SentEmail) => (
                <span className="whitespace-nowrap font-mono text-[13px] text-secondary">
                    {formatDisplayDate(row.sent_at)}
                </span>
            ),
        },
        {
            accessor: 'status',
            title: 'Status',
            width: 120,
            render: (row: SentEmail) => (
                <span className="inline-flex items-center rounded-md border border-[#cce5d5] bg-[#eaf5ed] px-2.5 py-0.5 text-[12.5px] font-semibold text-dgreen">
                    {row.status}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 145,
            render: (row: SentEmail) => (
                <div
                    className="relative flex items-center justify-end gap-2 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button type="button" className="btn-sm-outline" onClick={() => openSentModal(row)}>
                        <Eye />
                        <span>View</span>
                    </button>
                    <button
                        type="button"
                        className="btn-icon shrink-0"
                        aria-label="More actions"
                        onClick={(e) => openMenu(e, row.id, 'sent')}
                    >
                        <MoreHorizontal className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    const draftColumns = [
        {
            accessor: 'student_name',
            title: 'Student',
            width: 210,
            render: (row: DraftEmail) => (
                <button
                    type="button"
                    onClick={() => openProfileByRef(row.student_id, row.to_email, row.student_name)}
                    className="text-left text-[14px] font-semibold text-primary hover:text-dgreen dark:text-white"
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'to_email',
            title: 'To Email',
            width: 195,
            render: (row: DraftEmail) => (
                <span className="text-[14px] text-secondary">{row.to_email}</span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            width: 310,
            render: (row: DraftEmail) => (
                <div className="flex max-w-[290px] flex-col">
                    <span className="truncate text-[14px] font-semibold text-primary dark:text-white">
                        {row.subject}
                    </span>
                    <span className="mt-0.5 truncate text-[13px] text-secondary">{row.body}</span>
                </div>
            ),
        },
        {
            accessor: 'template_name',
            title: 'Template',
            width: 200,
            render: (row: DraftEmail) => (
                <span className="text-[14px] text-secondary">{row.template_name}</span>
            ),
        },
        {
            accessor: 'saved_at',
            title: 'Last Saved',
            width: 190,
            render: (row: DraftEmail) => (
                <span className="whitespace-nowrap font-mono text-[13px] text-secondary">
                    {row.saved_at}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 210,
            render: (row: DraftEmail) => (
                <div
                    className="flex items-center justify-end gap-2 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button
                        type="button"
                        className="btn-sm-green"
                        onClick={() => openDraftInCompose(row)}
                    >
                        <Pencil />
                        <span>Continue Editing</span>
                    </button>
                    <button
                        type="button"
                        className="btn-icon text-red-500 hover:bg-red-50"
                        aria-label="Delete draft"
                        onClick={() => handleDeleteDraft(row.id)}
                    >
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    const historyColumns = [
        {
            accessor: 'direction',
            title: 'Direction',
            width: 115,
            render: (row: (typeof historyItems)[number]) => (
                <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[12px] font-semibold ${
                        row.direction === 'Received'
                            ? 'border-[#f3d9a4] bg-[#fef7e6] text-[#b45309]'
                            : 'border-[#cce5d5] bg-[#eaf5ed] text-dgreen'
                    }`}
                >
                    {row.direction}
                </span>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student',
            width: 215,
            render: (row: (typeof historyItems)[number]) => (
                <button
                    type="button"
                    onClick={() => openProfileByRef(row.student_id, row.email, row.student_name)}
                    className="text-left text-[14px] font-semibold text-primary hover:text-dgreen dark:text-white"
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'email',
            title: 'Email Address',
            width: 205,
            render: (row: (typeof historyItems)[number]) => (
                <span className="text-[14px] text-secondary">{row.email}</span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            width: 280,
            render: (row: (typeof historyItems)[number]) => (
                <span className="line-clamp-1 max-w-[265px] text-[14px] font-medium text-primary dark:text-white">
                    {row.subject}
                </span>
            ),
        },
        {
            accessor: 'staff_or_sender',
            title: 'Staff / Sender',
            width: 175,
            render: (row: (typeof historyItems)[number]) => (
                <span className="text-[14px] text-secondary">{row.staff_or_sender}</span>
            ),
        },
        {
            accessor: 'timestamp',
            title: 'Date & Time',
            width: 185,
            render: (row: (typeof historyItems)[number]) => (
                <span className="whitespace-nowrap font-mono text-[13px] text-secondary">
                    {formatDisplayDate(row.timestamp)}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 110,
            render: (row: (typeof historyItems)[number]) => (
                <div className="flex items-center justify-end gap-2">
                    <button
                        type="button"
                        className="btn-sm-outline"
                        onClick={() => {
                            if (row.inboxRef) openInboxModal(row.inboxRef);
                            else if (row.sentRef) openSentModal(row.sentRef);
                        }}
                    >
                        <Eye />
                        <span>View</span>
                    </button>
                </div>
            ),
        },
    ];

    // Menu portal target lookup
    const menuInboxRow =
        state.menuKind === 'inbox' && state.openMenuId
            ? state.inbox.find((r) => r.id === state.openMenuId) || null
            : null;
    const menuSentRow =
        state.menuKind === 'sent' && state.openMenuId
            ? state.sent.find((r) => r.id === state.openMenuId) || null
            : null;

    const rowMenuPortal =
        typeof window !== 'undefined' && state.menuPos && (menuInboxRow || menuSentRow)
            ? ReactDOM.createPortal(
                  <>
                      <button
                          type="button"
                          className="fixed inset-0 z-[90] cursor-default"
                          aria-label="Close menu"
                          onClick={() => setState({ openMenuId: null, menuKind: null, menuPos: null })}
                      />
                      <div
                          className="fixed z-[100] w-52 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-[#0e1726]"
                          style={{
                              top: state.menuPos.openUp ? undefined : state.menuPos.top,
                              bottom: state.menuPos.openUp
                                  ? window.innerHeight - state.menuPos.top
                                  : undefined,
                              left: state.menuPos.left,
                          }}
                      >
                          {menuInboxRow && (
                              <>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() => openReplyInCompose(menuInboxRow)}
                                  >
                                      <CornerUpLeft />
                                      <span>Reply in Compose</span>
                                  </button>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() =>
                                          openProfileByRef(
                                              menuInboxRow.student_id,
                                              menuInboxRow.from_email,
                                              menuInboxRow.student_name
                                          )
                                      }
                                  >
                                      <User />
                                      <span>View Student Profile</span>
                                  </button>
                              </>
                          )}
                          {menuSentRow && (
                              <>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() => openResendInCompose(menuSentRow)}
                                  >
                                      <RotateCcw />
                                      <span>Resend in Compose</span>
                                  </button>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() =>
                                          openProfileByRef(
                                              menuSentRow.student_id,
                                              menuSentRow.to_email,
                                              menuSentRow.student_name
                                          )
                                      }
                                  >
                                      <User />
                                      <span>View Student Profile</span>
                                  </button>
                              </>
                          )}
                      </div>
                  </>,
                  document.body
              )
            : null;

    const periodFilterBar = (
        <div className="flex flex-wrap items-center gap-2.5">
            <div className="contacts-period border border-gray-200 bg-[#f1f5f3] dark:border-gray-700">
                {PERIOD_OPTIONS.map((period) => (
                    <button
                        key={period}
                        type="button"
                        onClick={() => handlePeriodChange(period)}
                        className={`contacts-period__btn !px-2.5 ${
                            state.datePeriod === period ? 'is-active' : ''
                        }`}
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
            )}
        </div>
    );

    const renderPaginationFooter = (totalCount: number, label: string) => (
        <div className="contacts-data-table-footer">
            <Pagination
                totalPage={totalCount || 1}
                pageSize={state.recordsPerPage}
                currentPages={state.currentPage}
                activeNumber={(page: number) => setState({ currentPage: page })}
                infoLabel={label}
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
    );

    return (
        <div className="main-page">
            <Head>
                <title>Email - KAHE CRM</title>
            </Head>
            {rowMenuPortal}

            {/* ============================================================== */}
            {/* HEADER                                                         */}
            {/* ============================================================== */}
            <div className="space-y-3">
                <div>
                    <h1 className="page-title">Email</h1>
                    <p className="page-subtitle">
                        Inbox, Sent, Drafts, Templates, and student-linked communication log · Academic Year AY
                        2026–27
                    </p>
                </div>

                {/* Tabs + Compose Email CTA */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="contacts-category-tabs">
                        <button
                            type="button"
                            onClick={() => switchTab('inbox')}
                            className={`contacts-category-tab ${
                                state.activeTab === 'inbox' ? 'is-active' : ''
                            }`}
                        >
                            <Inbox className="h-4 w-4 text-dgreen" />
                            <span>
                                Inbox <span className="contacts-category-tab__count">({state.inbox.length})</span>
                            </span>
                            {unreadCount > 0 && (
                                <span
                                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none ${
                                        state.activeTab === 'inbox'
                                            ? 'bg-white text-dgreen'
                                            : 'bg-green text-white'
                                    }`}
                                >
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => switchTab('sent')}
                            className={`contacts-category-tab ${
                                state.activeTab === 'sent' ? 'is-active' : ''
                            }`}
                        >
                            <Send className="h-4 w-4 text-dgreen" />
                            <span>
                                Sent <span className="contacts-category-tab__count">({state.sent.length})</span>
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => switchTab('drafts')}
                            className={`contacts-category-tab ${
                                state.activeTab === 'drafts' ? 'is-active' : ''
                            }`}
                        >
                            <FileEdit className="h-4 w-4 text-dgreen" />
                            <span>
                                Drafts <span className="contacts-category-tab__count">({state.drafts.length})</span>
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => switchTab('compose')}
                            className={`contacts-category-tab ${
                                state.activeTab === 'compose' ? 'is-active' : ''
                            }`}
                        >
                            <Pencil className="h-4 w-4 text-dgreen" />
                            <span>Compose</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => switchTab('templates')}
                            className={`contacts-category-tab ${
                                state.activeTab === 'templates' ? 'is-active' : ''
                            }`}
                        >
                            <BookOpen className="h-4 w-4 text-dgreen" />
                            <span>
                                Templates{' '}
                                <span className="contacts-category-tab__count">({EMAIL_TEMPLATES.length})</span>
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => switchTab('history')}
                            className={`contacts-category-tab ${
                                state.activeTab === 'history' ? 'is-active' : ''
                            }`}
                        >
                            <History className="h-4 w-4 text-dgreen" />
                            <span>
                                Email History{' '}
                                <span className="contacts-category-tab__count">
                                    ({state.inbox.length + state.sent.length})
                                </span>
                            </span>
                        </button>
                    </div>

                    {state.activeTab !== 'compose' && (
                        <button
                            type="button"
                            onClick={() => switchTab('compose')}
                            className="btn-action-solid !h-10 !px-4"
                        >
                            <Mail />
                            <span>Compose Email</span>
                        </button>
                    )}
                </div>
            </div>

            {/* ============================================================== */}
            {/* TAB 1: INBOX                                                   */}
            {/* ============================================================== */}
            {state.activeTab === 'inbox' && (
                <div
                    className={`overview-panel contacts-data-table-wrap ${
                        state.openMenuId ? 'is-menu-open' : ''
                    }`}
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            Student Inbox ({filteredInbox.length})
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                            {periodFilterBar}
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder="Search student, sender or subject..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedInbox}
                        columns={inboxColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No incoming student emails match your filters."
                        onRowClick={(row: any) => openInboxModal((row?.record || row) as InboxEmail)}
                    />
                    {renderPaginationFooter(filteredInbox.length, 'emails')}
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: SENT                                                    */}
            {/* ============================================================== */}
            {state.activeTab === 'sent' && (
                <div
                    className={`overview-panel contacts-data-table-wrap ${
                        state.openMenuId ? 'is-menu-open' : ''
                    }`}
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            Sent Emails ({filteredSent.length})
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                            {periodFilterBar}
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder="Search student, email or subject..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedSent}
                        columns={sentColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No sent emails match your filters."
                        onRowClick={(row: any) => openSentModal((row?.record || row) as SentEmail)}
                    />
                    {renderPaginationFooter(filteredSent.length, 'emails')}
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 3: DRAFTS                                                  */}
            {/* ============================================================== */}
            {state.activeTab === 'drafts' && (
                <div className="overview-panel contacts-data-table-wrap">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            Saved Email Drafts ({filteredDrafts.length})
                        </h2>
                        <div className="w-full sm:w-64">
                            <TextInput
                                value={state.search}
                                onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                placeholder="Search saved drafts..."
                                bgColor="#f7f9f7"
                                icon={<Search />}
                            />
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedDrafts}
                        columns={draftColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No saved email drafts."
                    />
                    {renderPaginationFooter(filteredDrafts.length, 'drafts')}
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 4: COMPOSE                                                 */}
            {/* ============================================================== */}
            {state.activeTab === 'compose' && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Left: Student Recipient List */}
                    <div className="overview-panel overflow-hidden !p-0 lg:col-span-4">
                        <div className="space-y-2.5 border-b border-gray-200 p-4 dark:border-gray-800">
                            <h2 className="section-title !text-[15px]">
                                Select Student Recipient ({STUDENTS.length})
                            </h2>
                            <TextInput
                                value={state.studentSearch}
                                onChange={(v: string) => setState({ studentSearch: v })}
                                placeholder="Search name, Record No., email or mobile..."
                                bgColor="#f7f9f7"
                                icon={<Search />}
                            />
                        </div>

                        <div className="custom-scroll max-h-[520px] divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
                            {filteredStudents.map((stu) => {
                                const isSelected = stu.id === selectedStudent.id;
                                return (
                                    <button
                                        key={stu.id}
                                        type="button"
                                        onClick={() => handleSelectRecipient(stu)}
                                        className={`block w-full px-4 py-3 text-left transition ${
                                            isSelected
                                                ? 'border-l-2 border-l-[#246B45] bg-[#eaf5ed]/70 dark:bg-[#14281c]'
                                                : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate text-[13px] font-semibold text-primary dark:text-white">
                                                {stu.student_name}
                                            </span>
                                            <span className="shrink-0 font-mono text-[11px] text-secondary">
                                                Record No. {stu.record_number}
                                            </span>
                                        </div>
                                        <div
                                            className={`mt-0.5 truncate text-[12px] font-medium ${
                                                stu.email ? 'text-dgreen' : 'text-[#b45309]'
                                            }`}
                                        >
                                            {stu.email || 'No email recorded'}
                                        </div>
                                        <div className="mt-0.5 truncate text-[12px] text-secondary">
                                            {stu.institution} · {stu.course}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: Compose Editor */}
                    <div className="overview-panel flex flex-col justify-between lg:col-span-8">
                        <div>
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="section-title !text-[16px]">
                                            Email to {selectedStudent.student_name}
                                        </h2>
                                        {state.editingDraftId && (
                                            <span className="inline-flex items-center rounded border border-[#f3d9a4] bg-[#fef7e6] px-2 py-0.5 text-[11px] font-semibold text-[#b45309]">
                                                Editing Draft
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-0.5 text-[12px] text-secondary">
                                        Record No. {selectedStudent.record_number} · {selectedStudent.city} ·{' '}
                                        {selectedStudent.course}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="btn-sm-outline"
                                    onClick={() => setState({ profileStudent: selectedStudent })}
                                >
                                    <User />
                                    <span>View Details</span>
                                </button>
                            </div>

                            <div className="mt-4 space-y-4">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <TextInput
                                            title="To (Recipient Email)"
                                            required
                                            value={state.composeTo}
                                            onChange={(v: string) => setState({ composeTo: v })}
                                            placeholder="student@email.com"
                                        />
                                        {!selectedStudent.email && (
                                            <p className="mt-1.5 text-[11.5px] font-medium text-[#b45309]">
                                                Student record has no saved email. Enter one above or update in
                                                Student Profile.
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="field-label">Email Template</label>
                                        <CustomSelect
                                            options={[
                                                { value: '', label: 'Select template or write custom...' },
                                                ...EMAIL_TEMPLATES.map((t) => ({
                                                    value: t.name,
                                                    label: t.name,
                                                })),
                                            ]}
                                            value={
                                                state.composeTemplate
                                                    ? {
                                                          value: state.composeTemplate,
                                                          label: state.composeTemplate,
                                                      }
                                                    : { value: '', label: 'Select template or write custom...' }
                                            }
                                            onChange={(opt) => handleTemplateSelect(String(opt?.value || ''))}
                                            isClearable={false}
                                            isSearchable={false}
                                            bgColor="#ffffff"
                                        />
                                    </div>
                                </div>

                                <TextInput
                                    title="Subject"
                                    required
                                    value={state.composeSubject}
                                    onChange={(v: string) => setState({ composeSubject: v })}
                                    placeholder="e.g. Karpagam Institutions — Admission Enquiry Follow-up"
                                />

                                <TextArea
                                    title="Message Body"
                                    required
                                    value={state.composeBody}
                                    onChange={(v: string) => setState({ composeBody: v })}
                                    placeholder="Compose admission email message..."
                                    rows={9}
                                />
                            </div>
                        </div>

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                            <span className="text-[12px] text-secondary">
                                Simulated email messaging linked directly to the student profile.
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    className="btn-modal-outline"
                                    onClick={handleSaveDraft}
                                >
                                    <Save />
                                    <span>Save Draft</span>
                                </button>
                                <button
                                    type="button"
                                    className="btn-modal-outline"
                                    onClick={() => setState({ isOpenPreview: true })}
                                >
                                    <Eye />
                                    <span>Preview</span>
                                </button>
                                <button
                                    type="button"
                                    className="btn-modal-solid"
                                    onClick={handleSendEmail}
                                >
                                    <Send />
                                    <span>Send Email</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 5: TEMPLATES                                               */}
            {/* ============================================================== */}
            {state.activeTab === 'templates' && (
                <div className="space-y-4">
                    <div className="overview-panel flex flex-wrap items-center justify-between gap-3 !py-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.templateSearch}
                                    onChange={(v: string) => setState({ templateSearch: v })}
                                    placeholder="Search email templates..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                            <div className="w-full sm:w-48">
                                <CustomSelect
                                    options={[
                                        { value: 'All', label: 'Category: All' },
                                        { value: 'Outreach', label: 'Category: Outreach' },
                                        { value: 'Program Details', label: 'Category: Program Details' },
                                        { value: 'Counselling', label: 'Category: Counselling' },
                                        { value: 'Campus Visit', label: 'Category: Campus Visit' },
                                    ]}
                                    value={{
                                        value: state.templateCategory,
                                        label: `Category: ${state.templateCategory}`,
                                    }}
                                    onChange={(opt) =>
                                        setState({ templateCategory: String(opt?.value || 'All') })
                                    }
                                    isClearable={false}
                                    isSearchable={false}
                                    bgColor="#f7f9f7"
                                />
                            </div>
                        </div>
                        <span className="text-[12px] text-secondary">
                            Managed in Masters → Email Templates
                        </span>
                    </div>

                    <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
                        {filteredTemplates.map((tpl) => (
                            <div key={tpl.id} className="overview-panel flex h-full flex-col justify-between gap-3.5 !p-5">
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="section-title !text-[16px]">{tpl.name}</h3>
                                            <span className="mt-1.5 inline-flex items-center rounded border border-gray-200 bg-[#f8faf9] px-2.5 py-0.5 text-[12px] font-medium text-secondary dark:border-gray-700 dark:bg-gray-800">
                                                {tpl.category}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            className="btn-modal-solid shrink-0"
                                            onClick={() => {
                                                handleTemplateSelect(tpl.name);
                                                setState({ activeTab: 'compose', editingDraftId: null });
                                            }}
                                        >
                                            <span>Use in Compose</span>
                                        </button>
                                    </div>

                                    <div className="text-[13.5px] leading-snug text-secondary">
                                        <span className="font-normal">Subject:</span>{' '}
                                        <span className="font-semibold text-primary dark:text-white">
                                            {tpl.subject}
                                        </span>
                                    </div>
                                </div>

                                <div className="rounded-md border border-gray-200 bg-[#f8faf9] px-4 py-3.5 text-[13.5px] leading-relaxed text-primary dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200">
                                    <p className="line-clamp-4 whitespace-pre-line">{tpl.body}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 6: EMAIL HISTORY                                           */}
            {/* ============================================================== */}
            {state.activeTab === 'history' && (
                <div className="overview-panel contacts-data-table-wrap">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            All Email History ({historyItems.length})
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                            {periodFilterBar}
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder="Search student, email or subject..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedHistory}
                        columns={historyColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No email history records match your filters."
                    />
                    {renderPaginationFooter(historyItems.length, 'records')}
                </div>
            )}

            {/* ============================================================== */}
            {/* MODALS & STUDENT PROFILE DRAWER                                */}
            {/* ============================================================== */}
            {/* Incoming Student Email Modal */}
            <Modal
                open={Boolean(state.viewingInbox)}
                close={() => setState({ viewingInbox: null })}
                maxWidth="max-w-xl"
                addHeader={
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[17px]">
                            Incoming Student Email — {state.viewingInbox?.student_name}
                        </div>
                        <p className="page-subtitle !mt-1">
                            From {state.viewingInbox?.student_name} · {formatDisplayDate(state.viewingInbox?.received_at)}
                        </p>
                    </div>
                }
                renderComponent={() =>
                    state.viewingInbox ? (
                        <div className="space-y-4">
                            <div className="space-y-1.5 rounded-md border border-gray-200 bg-[#f8faf9] p-4 text-[13px] dark:border-gray-700 dark:bg-[#121e32]">
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">From:</span>{' '}
                                    <span className="text-secondary">{state.viewingInbox.from_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">To:</span>{' '}
                                    <span className="text-secondary">{state.viewingInbox.to_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">Subject:</span>{' '}
                                    <span className="font-semibold text-primary dark:text-white">
                                        {state.viewingInbox.subject}
                                    </span>
                                </div>
                            </div>

                            <div className="whitespace-pre-line rounded-md border border-gray-200 bg-white p-4 text-[13px] leading-relaxed text-primary dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200">
                                {state.viewingInbox.body}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                                <button
                                    type="button"
                                    className="detail-action-link"
                                    onClick={() =>
                                        state.viewingInbox &&
                                        openProfileByRef(
                                            state.viewingInbox.student_id,
                                            state.viewingInbox.from_email,
                                            state.viewingInbox.student_name
                                        )
                                    }
                                >
                                    Open Student Profile →
                                </button>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn-modal-solid"
                                        onClick={() =>
                                            state.viewingInbox && openReplyInCompose(state.viewingInbox)
                                        }
                                    >
                                        <CornerUpLeft />
                                        <span>Reply in Compose</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-modal-outline"
                                        onClick={() => setState({ viewingInbox: null })}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : null
                }
            />

            {/* Sent Email Record Modal */}
            <Modal
                open={Boolean(state.viewingSent)}
                close={() => setState({ viewingSent: null })}
                maxWidth="max-w-xl"
                addHeader={
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[17px]">
                            Sent Email Record — {state.viewingSent?.student_name}
                        </div>
                        <p className="page-subtitle !mt-1">
                            Sent by {state.viewingSent?.sent_by} · {formatDisplayDate(state.viewingSent?.sent_at)}
                        </p>
                    </div>
                }
                renderComponent={() =>
                    state.viewingSent ? (
                        <div className="space-y-4">
                            <div className="space-y-1.5 rounded-md border border-gray-200 bg-[#f8faf9] p-4 text-[13px] dark:border-gray-700 dark:bg-[#121e32]">
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">From:</span>{' '}
                                    <span className="text-secondary">{state.viewingSent.from_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">To:</span>{' '}
                                    <span className="text-secondary">{state.viewingSent.to_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">Subject:</span>{' '}
                                    <span className="font-semibold text-primary dark:text-white">
                                        {state.viewingSent.subject}
                                    </span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">Template:</span>{' '}
                                    <span className="text-secondary">{state.viewingSent.template_name}</span>
                                </div>
                            </div>

                            <div className="whitespace-pre-line rounded-md border border-gray-200 bg-white p-4 text-[13px] leading-relaxed text-primary dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200">
                                {state.viewingSent.body}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                                <button
                                    type="button"
                                    className="detail-action-link"
                                    onClick={() =>
                                        state.viewingSent &&
                                        openProfileByRef(
                                            state.viewingSent.student_id,
                                            state.viewingSent.to_email,
                                            state.viewingSent.student_name
                                        )
                                    }
                                >
                                    Open Student Profile →
                                </button>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn-modal-solid"
                                        onClick={() =>
                                            state.viewingSent && openResendInCompose(state.viewingSent)
                                        }
                                    >
                                        <RotateCcw />
                                        <span>Resend in Compose</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-modal-outline"
                                        onClick={() => setState({ viewingSent: null })}
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : null
                }
            />

            {/* Compose Email Preview Modal */}
            <Modal
                open={state.isOpenPreview}
                close={() => setState({ isOpenPreview: false })}
                maxWidth="max-w-xl"
                addHeader={
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[17px]">Email Preview (Before Sending)</div>
                    </div>
                }
                renderComponent={() => (
                    <div className="space-y-4">
                        <div className="space-y-1.5 rounded-md border border-gray-200 bg-[#f8faf9] p-4 text-[13px] dark:border-gray-700 dark:bg-[#121e32]">
                            <div>
                                <span className="font-semibold text-primary dark:text-white">To:</span>{' '}
                                <span className="font-semibold text-primary dark:text-white">
                                    {selectedStudent.student_name}{' '}
                                    &lt;{state.composeTo.trim() || 'No email entered'}&gt;
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-primary dark:text-white">Subject:</span>{' '}
                                <span className="font-semibold text-primary dark:text-white">
                                    {state.composeSubject || '(No Subject)'}
                                </span>
                            </div>
                        </div>

                        <div className="max-h-[320px] min-h-[140px] overflow-y-auto whitespace-pre-line rounded-md border border-gray-200 bg-white p-4 text-[13px] leading-relaxed text-primary custom-scroll dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200">
                            {state.composeBody || '(Empty message body)'}
                        </div>

                        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                            <button
                                type="button"
                                className="btn-modal-outline"
                                onClick={() => setState({ isOpenPreview: false })}
                            >
                                Back to Edit
                            </button>
                        </div>
                    </div>
                )}
            />

            {/* Student Profile Sidebar */}
            <ContactDetailSidebar
                open={Boolean(state.profileStudent)}
                onClose={() => setState({ profileStudent: null })}
                contact={mapToSidebar(state.profileStudent)}
            />
        </div>
    );
};

export default PrivateRouter(EmailPage);
