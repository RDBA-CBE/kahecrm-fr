import React, { useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    ArrowRight,
    ArrowRightFromLine,
    ArrowUpDown,
    BarChart3,
    Calendar,
    Filter,
    LayoutGrid,
    Mail,
    MessageCircle,
    MoreHorizontal,
    Phone,
    Plus,
    Search,
    X,
} from 'lucide-react';
import { DataTable, type DataTableSortStatus } from 'mantine-datatable';
import DatePicker from 'react-datepicker';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import ContactDetailSidebar, {
    ContactDetailData,
    ContactDetailTab,
} from '@/components/KAHE/ContactDetailSidebar';
import PipelineKanbanBoard, { PipelineStageConfig } from '@/components/KAHE/PipelineKanbanBoard';
import {
    CONTACT_CITY_OPTIONS,
    CONTACT_INSTITUTION_OPTIONS,
    CONTACT_LEAD_SOURCE_OPTIONS,
    CONTACT_SORT_OPTIONS,
    sortContactsList,
    CONTACT_STAGE_OPTIONS,
    CONTACT_STAFF_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';
import { Failure, Success, useSetState } from '@/utils/functions.utils';

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';
type FollowUpKind = 'scheduled' | 'due_today' | 'completed' | 'none';

interface CounsellorContact {
    id: string;
    record_number: string;
    student_name: string;
    phone_number: string;
    parent_phone: string;
    email?: string;
    city: string;
    lead_source: string;
    qualification: string;
    qualification_detail: string;
    institution: string;
    target_course: string;
    assigned_to: string;
    status: string;
    follow_up_kind: FollowUpKind;
    follow_up_date: string;
    created_at: string;
}

const toOpt = (v: string) => ({ value: v, label: v });

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const CONTACT_CATEGORY_TABS = [
    { key: 'all', label: 'All Contacts', count: 7 },
    { key: 'counselling', label: 'In Counselling', count: 2 },
    { key: 'applied', label: 'Applied', count: 2 },
    { key: 'admitted', label: 'Admitted', count: 1 },
    { key: 'overdue', label: 'Overdue Follow-ups', count: 0 },
    { key: 'follow_ups', label: 'Follow-ups Due', count: 2 },
];

const SORT_OPTIONS = CONTACT_SORT_OPTIONS;
const LEAD_SOURCE_OPTIONS = CONTACT_LEAD_SOURCE_OPTIONS;
const STAGE_OPTIONS = CONTACT_STAGE_OPTIONS;
const CITY_OPTIONS = CONTACT_CITY_OPTIONS;
const INSTITUTION_OPTIONS = CONTACT_INSTITUTION_OPTIONS;
const STAFF_OPTIONS = CONTACT_STAFF_OPTIONS;

const PIPELINE_STAGES: PipelineStageConfig[] = [
    { key: 'New', label: 'New' },
    { key: 'Contacted', label: 'Contacted' },
    { key: 'Interested', label: 'Interested' },
    { key: 'Counselling', label: 'Counselling' },
    { key: 'Applied', label: 'Applied' },
    { key: 'Admitted', label: 'Admitted' },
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

const formatRangeDate = (date: Date | null) =>
    date ? moment(date).format('DD / MM / YYYY') : 'DD / MM / YYYY';

const RangeDateButton = React.forwardRef<
    HTMLButtonElement,
    { value?: string; onClick?: () => void; date?: Date | null }
>(({ onClick, date }, ref) => (
    <button type="button" ref={ref} onClick={onClick} className="btn-date">
        <span>{formatRangeDate(date ?? null)}</span>
        <Calendar />
    </button>
));
RangeDateButton.displayName = 'RangeDateButton';

const stageBadgeClass = (status: string) => {
    const key = status.toLowerCase();
    if (key === 'counselling') return 'badge-stage-warning badge-stage-warning--compact';
    if (key === 'applied') return 'badge-soft-green';
    if (key === 'admitted') return 'inline-flex items-center rounded-md border border-[#246B45] bg-green px-2.5 py-0.5 body-sub-text font-semibold text-white';
    if (key === 'interested') return 'badge-soft-green';
    return 'inline-flex items-center rounded-md bg-gray-100 px-2.5 py-0.5 body-sub-text font-semibold text-secondary';
};

const followUpBadge = (kind: FollowUpKind, date: string) => {
    if (kind === 'completed') {
        return (
            <div className="flex flex-col">
                <span className="badge-soft-green w-fit">Completed</span>
            </div>
        );
    }
    if (kind === 'none' || !date || !moment(date).isValid()) {
        return <span className="body-text font-medium text-muted">Not scheduled</span>;
    }
    const today = moment().startOf('day');
    const follow = moment(date).startOf('day');
    if (follow.isBefore(today, 'day')) {
        return (
            <div className="flex flex-col">
                <span className="badge-soft-danger body-sub-text w-fit font-semibold">Overdue</span>
                <span className="body-sub-text mt-0.5 font-mono font-medium text-muted">{date}</span>
            </div>
        );
    }
    if (follow.isSame(today, 'day') || kind === 'due_today') {
        return (
            <div className="flex flex-col">
                <span className="badge-stage-warning badge-stage-warning--compact w-fit">Due Today</span>
                <span className="body-sub-text mt-0.5 font-mono font-medium text-muted">{date}</span>
            </div>
        );
    }
    return (
        <div className="flex flex-col">
            <span className="inline-flex w-fit items-center rounded-md border border-[#e5e7eb] bg-[#f9fafb] px-2.5 py-0.5 body-sub-text font-semibold text-secondary">
                Scheduled
            </span>
            <span className="body-sub-text mt-0.5 font-mono font-medium text-muted">{date}</span>
        </div>
    );
};

// =============================================================================
// SCREENSHOT SAMPLE DATA
// =============================================================================

const SAMPLE_CONTACTS: CounsellorContact[] = [
    {
        id: 'cc-201',
        record_number: 'REC-2026-00201',
        student_name: 'Arvind Krishnan',
        phone_number: '98422 10111',
        parent_phone: '98422 10112',
        email: 'arvind.k@gmail.com',
        city: 'Coimbatore',
        lead_source: 'Digital Marketing',
        qualification: '12th / HSC',
        qualification_detail: 'UG · 92.4%',
        institution: 'KAHE',
        target_course: 'B.E. Computer Science & Engineering',
        assigned_to: 'Unassigned',
        status: 'New',
        follow_up_kind: 'none',
        follow_up_date: moment().format('YYYY-MM-DD'),
        created_at: moment().format('YYYY-MM-DD'),
    },
    {
        id: 'cc-202',
        record_number: 'REC-2026-00202',
        student_name: 'Keerthana Balasubramanian',
        phone_number: '98422 10211',
        parent_phone: '98422 10212',
        email: 'keerthana.b@gmail.com',
        city: 'Coimbatore',
        lead_source: 'Digital Marketing',
        qualification: '12th / HSC',
        qualification_detail: 'UG · 89.0%',
        institution: 'KAHE',
        target_course: 'B.Sc. Computer Science',
        assigned_to: 'Unassigned',
        status: 'New',
        follow_up_kind: 'none',
        follow_up_date: moment().format('YYYY-MM-DD'),
        created_at: moment().format('YYYY-MM-DD'),
    },
    {
        id: 'cc-203',
        record_number: 'REC-2026-00203',
        student_name: 'Surya Prakash',
        phone_number: '98422 10311',
        parent_phone: '98422 10312',
        email: 'surya.p@gmail.com',
        city: 'Coimbatore',
        lead_source: 'Digital Marketing',
        qualification: '12th / HSC',
        qualification_detail: 'UG · 91.2%',
        institution: 'KAHE',
        target_course: 'B.Tech. Artificial Intelligence & Data Science',
        assigned_to: 'Unassigned',
        status: 'New',
        follow_up_kind: 'none',
        follow_up_date: moment().format('YYYY-MM-DD'),
        created_at: moment().format('YYYY-MM-DD'),
    },
    {
        id: 'cc-204',
        record_number: 'REC-2026-00204',
        student_name: 'Nivetha Senthil',
        phone_number: '98422 10411',
        parent_phone: '98422 10412',
        email: 'nivetha.s@gmail.com',
        city: 'Coimbatore',
        lead_source: 'Digital Marketing',
        qualification: '12th / HSC',
        qualification_detail: 'UG · 88.5%',
        institution: 'KAHE',
        target_course: 'B.Com. Professional Accounting',
        assigned_to: 'Unassigned',
        status: 'New',
        follow_up_kind: 'none',
        follow_up_date: moment().format('YYYY-MM-DD'),
        created_at: moment().format('YYYY-MM-DD'),
    },
    {
        id: 'cc-205',
        record_number: 'REC-2026-00205',
        student_name: 'Deepak Rajendran',
        phone_number: '98422 10511',
        parent_phone: '98422 10512',
        email: 'deepak.r@gmail.com',
        city: 'Coimbatore',
        lead_source: 'Digital Marketing',
        qualification: '12th / HSC',
        qualification_detail: 'UG · 86.0%',
        institution: 'KAHE',
        target_course: 'BBA Business Administration',
        assigned_to: 'Unassigned',
        status: 'New',
        follow_up_kind: 'none',
        follow_up_date: moment().format('YYYY-MM-DD'),
        created_at: moment().format('YYYY-MM-DD'),
    },
    {
        id: 'cc-117',
        record_number: 'REC-2026-00117',
        student_name: 'Yogeshwaran K.',
        phone_number: '98421 30455',
        parent_phone: '94422 80119',
        email: 'yogeshwaran.k@gmail.com',
        city: 'Pollachi',
        lead_source: 'School Outreach',
        qualification: '12th / HSC',
        qualification_detail: 'Diploma · Result Pending',
        institution: 'KCE',
        target_course: 'B.E. Computer Science & Engineering',
        assigned_to: 'Deepika M.',
        status: 'Counselling',
        follow_up_kind: 'scheduled',
        follow_up_date: '2026-12-12',
        created_at: '2026-12-01',
    },
    {
        id: 'cc-103',
        record_number: 'REC-2026-00103',
        student_name: 'Praveen Kumar Venkatesh',
        phone_number: '90037 64812',
        parent_phone: '94433 70219',
        email: 'praveen.v@gmail.com',
        city: 'Erode',
        lead_source: 'Walk-in',
        qualification: 'B.Com. Corporate Secretaryship',
        qualification_detail: 'PG · 81.4%',
        institution: 'KAHE',
        target_course: 'MBA Finance & Analytics',
        assigned_to: 'Priya Nair',
        status: 'Applied',
        follow_up_kind: 'due_today',
        follow_up_date: '2026-12-08',
        created_at: '2026-11-28',
    },
    {
        id: 'cc-110',
        record_number: 'REC-2026-00110',
        student_name: 'Sanjay Vigneshwar',
        phone_number: '98650 44912',
        parent_phone: '94426 19844',
        email: 'sanjay.v@gmail.com',
        city: 'Namakkal',
        lead_source: 'Walk-in',
        qualification: 'Diploma in Mechanical Engineering',
        qualification_detail: 'Diploma · 87.5%',
        institution: 'KCE',
        target_course: 'B.E. Mechanical Lateral Entry',
        assigned_to: 'Arunachalam S.',
        status: 'Applied',
        follow_up_kind: 'completed',
        follow_up_date: '2026-12-05',
        created_at: '2026-11-20',
    },
    {
        id: 'cc-101',
        record_number: 'REC-2026-00101',
        student_name: 'Harishankar Balasubramanian',
        phone_number: '98431 55210',
        parent_phone: '94438 11820',
        email: 'harishankar.b@gmail.com',
        city: 'Coimbatore',
        lead_source: 'School Outreach',
        qualification: '12th / HSC',
        qualification_detail: 'UG · Result Pending',
        institution: 'KCE',
        target_course: 'B.E. Computer Science & Engineering',
        assigned_to: 'Priya Nair',
        status: 'Counselling',
        follow_up_kind: 'due_today',
        follow_up_date: '2026-12-08',
        created_at: '2026-12-02',
    },
    {
        id: 'cc-106',
        record_number: 'REC-2026-00106',
        student_name: 'Sneha Parameswaran',
        phone_number: '98940 71235',
        parent_phone: '94471 38910',
        email: 'sneha.p@gmail.com',
        city: 'Palakkad',
        lead_source: 'Website',
        qualification: '12th / HSC',
        qualification_detail: 'UG · 90.4%',
        institution: 'KSA',
        target_course: 'B.Arch. Bachelor of Architecture',
        assigned_to: 'Deepika M.',
        status: 'Admitted',
        follow_up_kind: 'completed',
        follow_up_date: '2026-12-15',
        created_at: '2026-11-15',
    },
    {
        id: 'cc-092',
        record_number: 'REC-2026-00092',
        student_name: 'Preethi Anand',
        phone_number: '97865 22110',
        parent_phone: '94430 55120',
        email: 'preethi.a@gmail.com',
        city: 'Tiruppur',
        lead_source: 'Teacher Referral',
        qualification: '12th / HSC',
        qualification_detail: 'UG · 88.2%',
        institution: 'KSA',
        target_course: 'B.Arch. Bachelor of Architecture',
        assigned_to: 'Arunachalam S.',
        status: 'Interested',
        follow_up_kind: 'scheduled',
        follow_up_date: '2026-12-18',
        created_at: '2026-11-10',
    },
    {
        id: 'cc-088',
        record_number: 'REC-2026-00088',
        student_name: 'Karthik Subramaniam',
        phone_number: '99440 11822',
        parent_phone: '94421 66770',
        email: 'karthik.s@gmail.com',
        city: 'Salem',
        lead_source: 'Alumni Referral',
        qualification: 'B.E. ECE',
        qualification_detail: 'PG · 78.6%',
        institution: 'KAHE',
        target_course: 'M.E. VLSI Design',
        assigned_to: 'Priya Nair',
        status: 'New',
        follow_up_kind: 'none',
        follow_up_date: '',
        created_at: '2026-12-06',
    },
];

// =============================================================================
// PAGE
// =============================================================================

export default function CounsellorContactPage() {
    const router = useRouter();

    const [state, setState] = useSetState({
        contacts: SAMPLE_CONTACTS as CounsellorContact[],
        viewMode: 'table' as 'table' | 'kanban',
        showFilters: true,
        showWhatsAppMenu: false,
        activeCategory: 'all',
        sortBy: SORT_OPTIONS[0],
        search: '',
        cityFilter: 'All Cities',
        institutionFilter: 'All Institutions',
        stageFilter: 'All Stages',
        staffFilter: 'All Telecallers',
        leadSourceFilter: 'All Lead Sources',
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        currentPage: 1,
        recordsPerPage: 10,
        selectedIds: [] as string[],
        sortStatus: {
            columnAccessor: 'record_number',
            direction: 'asc',
        } as DataTableSortStatus,
        openRowMenuId: null as string | null,
        isOpenAddContact: false,
        isOpenCallUpdate: false,
        isOpenUpdateStage: false,
        isOpenViewDetails: false,
        detailsInitialTab: 'overview' as ContactDetailTab,
        actionRow: null as CounsellorContact | null,
    });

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

    const clearCustomDates = () =>
        setState({ datePeriod: 'All', from_date: null, to_date: null, currentPage: 1 });

    const periodChipLabel =
        state.datePeriod === 'Custom'
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD / MM / YYYY') : '…'} – ${
                  state.to_date ? moment(state.to_date).format('DD / MM / YYYY') : '…'
              }`
            : `Period: ${state.datePeriod}`;

    const handleResetAllFilters = () =>
        setState({
            activeCategory: 'all',
            search: '',
            cityFilter: 'All Cities',
            institutionFilter: 'All Institutions',
            stageFilter: 'All Stages',
            staffFilter: 'All Telecallers',
            leadSourceFilter: 'All Lead Sources',
            datePeriod: 'All',
            from_date: null,
            to_date: null,
            currentPage: 1,
        });

    const filteredContacts = useMemo(() => {
        let rows = [...(state.contacts as CounsellorContact[])];
        const q = state.search.trim().toLowerCase();

        if (state.activeCategory === 'counselling') {
            rows = rows.filter((r) => r.status === 'Counselling');
        } else if (state.activeCategory === 'applied') {
            rows = rows.filter((r) => r.status === 'Applied');
        } else if (state.activeCategory === 'admitted') {
            rows = rows.filter((r) => r.status === 'Admitted');
        } else if (state.activeCategory === 'overdue') {
            const today = moment().startOf('day');
            rows = rows.filter(
                (r) =>
                    r.follow_up_kind !== 'completed' &&
                    r.follow_up_kind !== 'none' &&
                    Boolean(r.follow_up_date) &&
                    moment(r.follow_up_date).isValid() &&
                    moment(r.follow_up_date).startOf('day').isBefore(today, 'day')
            );
        } else if (state.activeCategory === 'follow_ups') {
            rows = rows.filter((r) => r.follow_up_kind === 'due_today' || r.follow_up_kind === 'scheduled');
        }

        if (q) {
            rows = rows.filter(
                (r) =>
                    r.student_name.toLowerCase().includes(q) ||
                    r.record_number.toLowerCase().includes(q) ||
                    r.phone_number.replace(/\s/g, '').includes(q.replace(/\s/g, '')) ||
                    r.city.toLowerCase().includes(q)
            );
        }
        if (state.cityFilter !== 'All Cities') rows = rows.filter((r) => r.city === state.cityFilter);
        if (state.institutionFilter !== 'All Institutions') {
            rows = rows.filter((r) => r.institution === state.institutionFilter);
        }
        if (state.stageFilter !== 'All Stages') rows = rows.filter((r) => r.status === state.stageFilter);
        if (state.staffFilter !== 'All Telecallers') {
            rows = rows.filter((r) => r.assigned_to === state.staffFilter);
        }
        if (state.leadSourceFilter !== 'All Lead Sources') {
            rows = rows.filter((r) => r.lead_source === state.leadSourceFilter);
        }

        if (state.datePeriod !== 'All' && (state.from_date || state.to_date)) {
            rows = rows.filter((r) => {
                const d = moment(r.created_at || r.follow_up_date || '');
                if (!d.isValid()) return true;
                if (state.from_date && d.isBefore(moment(state.from_date).startOf('day'))) return false;
                if (state.to_date && d.isAfter(moment(state.to_date).endOf('day'))) return false;
                return true;
            });
        }

        return sortContactsList(rows, state.sortBy?.value);
    }, [
        state.contacts,
        state.activeCategory,
        state.search,
        state.cityFilter,
        state.institutionFilter,
        state.stageFilter,
        state.staffFilter,
        state.leadSourceFilter,
        state.datePeriod,
        state.from_date,
        state.to_date,
        state.sortBy,
    ]);

    const filteredCount = filteredContacts.length;
    const pageRows = filteredContacts.slice(
        (state.currentPage - 1) * state.recordsPerPage,
        state.currentPage * state.recordsPerPage
    );
    const allPageSelected =
        pageRows.length > 0 && pageRows.every((r) => state.selectedIds.includes(r.id));

    const hasActiveFilters =
        Boolean(state.search.trim()) ||
        state.cityFilter !== 'All Cities' ||
        state.institutionFilter !== 'All Institutions' ||
        state.stageFilter !== 'All Stages' ||
        state.staffFilter !== 'All Telecallers' ||
        state.leadSourceFilter !== 'All Lead Sources' ||
        state.datePeriod !== 'All';

    const categoryTabs = CONTACT_CATEGORY_TABS.map((tab) => {
        if (tab.key === 'all') return { ...tab, count: (state.contacts as CounsellorContact[]).length };
        if (tab.key === 'counselling') {
            return {
                ...tab,
                count: (state.contacts as CounsellorContact[]).filter((r) => r.status === 'Counselling').length,
            };
        }
        if (tab.key === 'applied') {
            return {
                ...tab,
                count: (state.contacts as CounsellorContact[]).filter((r) => r.status === 'Applied').length,
            };
        }
        if (tab.key === 'admitted') {
            return {
                ...tab,
                count: (state.contacts as CounsellorContact[]).filter((r) => r.status === 'Admitted').length,
            };
        }
        if (tab.key === 'overdue') {
            const today = moment().startOf('day');
            return {
                ...tab,
                count: (state.contacts as CounsellorContact[]).filter(
                    (r) =>
                        r.follow_up_kind !== 'completed' &&
                        r.follow_up_kind !== 'none' &&
                        Boolean(r.follow_up_date) &&
                        moment(r.follow_up_date).isValid() &&
                        moment(r.follow_up_date).startOf('day').isBefore(today, 'day')
                ).length,
            };
        }
        return {
            ...tab,
            count: (state.contacts as CounsellorContact[]).filter(
                (r) => r.follow_up_kind === 'due_today' || r.follow_up_kind === 'scheduled'
            ).length,
        };
    });

    const openViewDetails = (row: CounsellorContact, tab: ContactDetailTab = 'overview') =>
        setState({
            actionRow: row,
            detailsInitialTab: tab,
            isOpenViewDetails: true,
            openRowMenuId: null,
        });

    const openCallUpdate = (row: CounsellorContact) =>
        setState({
            actionRow: row,
            isOpenCallUpdate: true,
            openRowMenuId: null,
        });

    const openUpdateStage = (row: CounsellorContact) =>
        setState({
            actionRow: row,
            isOpenUpdateStage: true,
            openRowMenuId: null,
        });

    const handleWhatsApp = (row: CounsellorContact) => {
        const clean = String(row.phone_number || '').replace(/\D/g, '');
        setState({ openRowMenuId: null });
        if (clean) window.open(`https://wa.me/${clean}`, '_blank');
        else Failure('No valid mobile number found for WhatsApp');
    };

    const mapToSidebar = (row: CounsellorContact | null): ContactDetailData | null => {
        if (!row) return null;
        return {
            id: row.id,
            studentName: row.student_name,
            recordNumber: row.record_number,
            statusBadge: row.status,
            academicYear: 'AY 2026–27',
            leadSource: row.lead_source,
            owner: row.assigned_to,
            assignedOwner: row.assigned_to,
            mobile: row.phone_number,
            email: row.email,
            city: row.city,
            qualification: row.qualification,
            resultMarks: row.qualification_detail,
            institution: row.institution,
            course: row.target_course,
        };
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
                        else setState({ selectedIds: pageRows.map((r) => r.id) });
                    }}
                    className="h-3.5 w-3.5 rounded border-gray-300"
                    aria-label="Select all rows on page"
                />
            ),
            width: 44,
            render: (row: CounsellorContact) => (
                <input
                    type="checkbox"
                    checked={state.selectedIds.includes(row.id)}
                    onChange={() => {
                        const next = state.selectedIds.includes(row.id)
                            ? state.selectedIds.filter((id) => id !== row.id)
                            : [...state.selectedIds, row.id];
                        setState({ selectedIds: next });
                    }}
                    className="h-3.5 w-3.5 rounded border-gray-300"
                    aria-label={`Select ${row.student_name}`}
                />
            ),
        },
        {
            accessor: 'record_number',
            title: 'Record Number',
            sortable: true,
            width: 145,
            render: (row: CounsellorContact) => (
                <button
                    type="button"
                    onClick={() => openViewDetails(row)}
                    className="record-number hover:underline"
                >
                    {row.record_number}
                </button>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student Name',
            sortable: true,
            width: 210,
            render: (row: CounsellorContact) => (
                <button
                    type="button"
                    onClick={() => openViewDetails(row)}
                    className="body-text text-left font-semibold text-primary hover:text-green"
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'phone_number',
            title: 'Mobile',
            width: 140,
            render: (row: CounsellorContact) => (
                <div className="flex flex-col">
                    <span className="body-text font-semibold text-primary">{row.phone_number}</span>
                    {row.parent_phone && (
                        <span className="body-sub-text mt-0.5 font-normal text-secondary">
                            P: {row.parent_phone}
                        </span>
                    )}
                </div>
            ),
        },
        {
            accessor: 'city',
            title: 'City',
            sortable: true,
            width: 110,
            render: (row: CounsellorContact) => (
                <span className="body-text font-medium text-primary">{row.city}</span>
            ),
        },
        {
            accessor: 'lead_source',
            title: 'Lead Source',
            width: 140,
            render: (row: CounsellorContact) => (
                <span className="lead-source-badge">{row.lead_source}</span>
            ),
        },
        {
            accessor: 'qualification',
            title: 'Qualification',
            width: 210,
            render: (row: CounsellorContact) => (
                <div className="flex max-w-[200px] flex-col">
                    <span className="body-text truncate font-semibold text-primary">
                        {row.qualification}
                    </span>
                    <span
                        className={`body-sub-text mt-0.5 truncate ${
                            row.qualification_detail.toLowerCase().includes('pending')
                                ? 'italic text-secondary'
                                : 'font-normal text-secondary'
                        }`}
                    >
                        {row.qualification_detail}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'target_course',
            title: 'Interested Course',
            width: 210,
            render: (row: CounsellorContact) => (
                <div className="flex max-w-[200px] flex-col">
                    <span className="body-text truncate font-semibold text-primary">
                        {row.institution}
                    </span>
                    <span className="body-sub-text mt-0.5 truncate font-normal text-secondary">
                        {row.target_course}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'assigned_to',
            title: 'Assigned To',
            sortable: true,
            width: 130,
            render: (row: CounsellorContact) => (
                <span className="body-text font-semibold text-primary">{row.assigned_to}</span>
            ),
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
            width: 120,
            render: (row: CounsellorContact) => (
                <span className={stageBadgeClass(row.status)}>{row.status}</span>
            ),
        },
        {
            accessor: 'follow_up',
            title: (
                <span className="inline-flex items-center gap-1">
                    Follow-up
                    {/* <ArrowUpDown className="h-3 w-3 text-muted" /> */}
                </span>
            ),
            width: 130,
            render: (row: CounsellorContact) => followUpBadge(row.follow_up_kind, row.follow_up_date),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 280,
            render: (row: CounsellorContact) => {
                const menuOpen = state.openRowMenuId === row.id;
                return (
                    <div
                        className="relative flex items-center justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => openCallUpdate(row)}
                            className="btn-sm-green"
                        >
                            <Phone className="h-3.5 w-3.5" />
                            <span>Call &amp; Update</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => openViewDetails(row)}
                            className="btn-sm-outline"
                        >
                            <span>View Details</span>
                        </button>
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() =>
                                    setState({ openRowMenuId: menuOpen ? null : row.id })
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
                                            onClick={() => openViewDetails(row, 'counselling')}
                                        >
                                            <ArrowRightFromLine />
                                            <span>Counselling Evaluation</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-menu-item"
                                            onClick={() => openUpdateStage(row)}
                                        >
                                            <ArrowRightFromLine />
                                            <span>Update Stage</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-menu-item"
                                            onClick={() => handleWhatsApp(row)}
                                        >
                                            <MessageCircle />
                                            <span>WhatsApp Chat</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-menu-item"
                                            onClick={() => {
                                                setState({ openRowMenuId: null });
                                                router.push({
                                                    pathname: '/counsellor/email',
                                                    query: {
                                                        tab: 'compose',
                                                        to: row.email || '',
                                                    },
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

    return (
        <div className="main-page">
            <Head>
                <title>Contacts - Counsellor CRM</title>
            </Head>

            {/* PAGE HEADER — same shell as all_contacts */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                    <h1 className="page-title">Student Contacts</h1>
                    <p className="page-subtitle">
                        {(categoryTabs.find((t) => t.key === state.activeCategory)?.count ?? filteredCount)} of{' '}
                        {categoryTabs[0].count} contacts · AY 2026–27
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
                                            setState({ showWhatsAppMenu: false });
                                            Success(`Broadcast queued for ${filteredCount} filtered contacts`);
                                        }}
                                    >
                                        <span>Broadcast to Filtered Contacts</span>
                                        <span className="wa-actions-menu__count">{filteredCount}</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="wa-actions-menu__item"
                                        onClick={() => {
                                            setState({
                                                showWhatsAppMenu: false,
                                                selectedIds: pageRows.map((r) => r.id),
                                            });
                                        }}
                                    >
                                        <span>Select Current Page Rows</span>
                                        <span className="wa-actions-menu__count wa-actions-menu__count--muted">
                                            {pageRows.length}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        className="wa-actions-menu__link"
                                        onClick={() => {
                                            setState({ showWhatsAppMenu: false });
                                            router.push('/whatsapp');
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
                    {categoryTabs.map((tab) => {
                        const isActive = state.activeCategory === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                className={`contacts-category-tab ${isActive ? 'is-active' : ''}`}
                                onClick={() => setState({ activeCategory: tab.key, currentPage: 1 })}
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
                            options={CITY_OPTIONS}
                            value={CITY_OPTIONS.find((o) => o.value === state.cityFilter) || CITY_OPTIONS[0]}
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
                            options={INSTITUTION_OPTIONS}
                            value={
                                INSTITUTION_OPTIONS.find((o) => o.value === state.institutionFilter) ||
                                INSTITUTION_OPTIONS[0]
                            }
                            placeholder="All Karpagam Institutions"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    institutionFilter: opt ? String(opt.value) : 'All Institutions',
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={STAGE_OPTIONS}
                            value={STAGE_OPTIONS.find((o) => o.value === state.stageFilter) || STAGE_OPTIONS[0]}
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
                    </div>

                    <div className="contacts-filters__row contacts-filters__row--4 items-center">
                        <CustomSelect
                            options={STAFF_OPTIONS}
                            value={STAFF_OPTIONS.find((o) => o.value === state.staffFilter) || STAFF_OPTIONS[0]}
                            placeholder="All Assigned Staff"
                            isClearable={false}
                            isSearchable
                            bgColor="#f7f9f7"
                            onChange={(opt) =>
                                setState({
                                    staffFilter: opt ? String(opt.value) : 'All Telecallers',
                                    currentPage: 1,
                                })
                            }
                        />
                        <CustomSelect
                            options={LEAD_SOURCE_OPTIONS}
                            value={
                                LEAD_SOURCE_OPTIONS.find((o) => o.value === state.leadSourceFilter) ||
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
                                <button
                                    type="button"
                                    onClick={() => setState({ cityFilter: 'All Cities', currentPage: 1 })}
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
                                        setState({ institutionFilter: 'All Institutions', currentPage: 1 })
                                    }
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.stageFilter !== 'All Stages' && (
                            <span className="filter-chip">
                                Stage: {state.stageFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ stageFilter: 'All Stages', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.staffFilter !== 'All Telecallers' && (
                            <span className="filter-chip">
                                Staff: {state.staffFilter}
                                <button
                                    type="button"
                                    onClick={() => setState({ staffFilter: 'All Telecallers', currentPage: 1 })}
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </span>
                        )}
                        {state.leadSourceFilter !== 'All Lead Sources' && (
                            <span className="filter-chip">
                                Lead Source: {state.leadSourceFilter}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setState({ leadSourceFilter: 'All Lead Sources', currentPage: 1 })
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
                    items={filteredContacts.map((row) => ({
                        id: row.id,
                        student_name: row.student_name,
                        record_number: row.record_number,
                        city: row.city,
                        target_course: row.target_course,
                        institution: row.institution,
                        level: row.qualification_detail.split('·')[0]?.trim() || 'UG',
                        assigned_to: row.assigned_to,
                        calls_count: 1,
                        followup_badge:
                            row.follow_up_kind === 'due_today'
                                ? ('Due Today' as const)
                                : row.follow_up_kind === 'scheduled'
                                ? ('Scheduled' as const)
                                : undefined,
                        followup_date: row.follow_up_date || undefined,
                        stage: row.status,
                        raw: row,
                    }))}
                    selectedIds={state.selectedIds}
                    totalMatchingCount={filteredCount}
                    onToggleSelect={(id) => {
                        const next = state.selectedIds.includes(id)
                            ? state.selectedIds.filter((x) => x !== id)
                            : [...state.selectedIds, id];
                        setState({ selectedIds: next });
                    }}
                    onSelectAllMatching={() =>
                        setState({ selectedIds: filteredContacts.map((r) => r.id) })
                    }
                    onClearSelection={() => setState({ selectedIds: [] })}
                    onOpenChat={() => router.push('/whatsapp')}
                    onWhatsAppBroadcast={() =>
                        Success(`WhatsApp broadcast queued for ${state.selectedIds.length} selected contact(s)`)
                    }
                    onCall={(item) => openCallUpdate(item.raw as CounsellorContact)}
                    onMoveStage={(item) => openUpdateStage(item.raw as CounsellorContact)}
                    onDetails={(item) => openViewDetails(item.raw as CounsellorContact)}
                    onDropStage={(item, targetStage) => {
                        const row = item.raw as CounsellorContact;
                        setState({
                            contacts: (state.contacts as CounsellorContact[]).map((c) =>
                                c.id === row.id ? { ...c, status: targetStage } : c
                            ),
                        });
                        Success(`Moved to ${targetStage}`);
                    }}
                />
            ) : (
                <div className="overview-panel contacts-data-table-wrap">
                    <DataTable
                        className="contacts-data-table table-responsive"
                        records={pageRows}
                        columns={columns as any}
                        sortStatus={state.sortStatus}
                        onSortStatusChange={(sortStatus) => setState({ sortStatus })}
                        minHeight={280}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No contacts match the selected filters."
                        onRowClick={(row: any) => openViewDetails((row?.record || row) as CounsellorContact)}
                    />
                    <div className="contacts-data-table-footer">
                        <Pagination
                            totalPage={Math.max(filteredCount, 1)}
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
                                            options={[10, 20, 50].map((n) => ({
                                                value: String(n),
                                                label: String(n),
                                            }))}
                                            value={{
                                                value: String(state.recordsPerPage),
                                                label: String(state.recordsPerPage),
                                            }}
                                            onChange={(opt) =>
                                                setState({
                                                    recordsPerPage: opt ? Number(opt.value) : 10,
                                                    currentPage: 1,
                                                })
                                            }
                                            isClearable={false}
                                            isSearchable={false}
                                            bgColor="#ffffff"
                                        />
                                    </div>
                                </div>
                            }
                        />
                    </div>
                </div>
            )}

            {/* SHARED MODALS */}
            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false })}
                onSave={(newContact: any) => {
                    const next: CounsellorContact = {
                        id: `cc-${Date.now()}`,
                        record_number:
                            newContact?.record_number ||
                            `REC-2026-${String(Math.floor(120 + Math.random() * 800)).padStart(5, '0')}`,
                        student_name: newContact?.student_name || 'New Student',
                        phone_number: newContact?.phone_number || newContact?.mobile || '98400 00000',
                        parent_phone: newContact?.parent_phone || '',
                        email: newContact?.email,
                        city: newContact?.city || 'Coimbatore',
                        lead_source: 'Direct Entry',
                        qualification: newContact?.qualification || '12th / HSC',
                        qualification_detail: 'UG · Result Pending',
                        institution: newContact?.institution || 'KAHE',
                        target_course: newContact?.target_course || 'B.E. Computer Science & Engineering',
                        assigned_to: 'Priya Nair',
                        status: 'Counselling',
                        follow_up_kind: 'none',
                        follow_up_date: '',
                        created_at: moment().format('YYYY-MM-DD'),
                    };
                    setState({
                        contacts: [next, ...(state.contacts as CounsellorContact[])],
                        isOpenAddContact: false,
                    });
                    Success('Contact added');
                }}
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={() => setState({ isOpenCallUpdate: false, actionRow: null })}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                mobile={state.actionRow?.phone_number}
                statusBadge={state.actionRow?.status}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                course={state.actionRow?.target_course}
                city={state.actionRow?.city}
                referredCounsellor={
                    (state.actionRow as any)?.referred_counsellor ||
                    (state.actionRow?.status === 'Counselling' ? 'Prof. Rajesh Kumar' : undefined)
                }
                submitLabel="Save Call & Update CRM"
                onSave={(payload) => {
                    if (state.actionRow) {
                        setState({
                            contacts: (state.contacts as CounsellorContact[]).map((c) =>
                                c.id === state.actionRow?.id
                                    ? {
                                          ...c,
                                          ...(payload.nextAction === 'refer'
                                              ? {
                                                    status: 'Counselling',
                                                    referred_counsellor:
                                                        payload.referredCounsellor || 'Prof. Rajesh Kumar',
                                                }
                                              : {}),
                                          ...(payload.nextAction === 'schedule' && payload.followUpDate
                                              ? {
                                                    follow_up_kind: 'scheduled' as FollowUpKind,
                                                    follow_up_date: moment(payload.followUpDate).format('YYYY-MM-DD'),
                                                }
                                              : {}),
                                      }
                                    : c
                            ),
                        });
                    }
                    Success('Call logged & CRM updated');
                }}
            />

            <UpdateAdmissionStageModal
                open={state.isOpenUpdateStage}
                onClose={() => setState({ isOpenUpdateStage: false, actionRow: null })}
                studentName={state.actionRow?.student_name}
                recordNumber={state.actionRow?.record_number}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                currentStage={state.actionRow?.status}
                submitLabel="Confirm Stage Update"
                onConfirm={({ stage }) => {
                    const label = String(stage.label || '');
                    if (state.actionRow) {
                        setState({
                            contacts: (state.contacts as CounsellorContact[]).map((c) =>
                                c.id === state.actionRow?.id ? { ...c, status: label || c.status } : c
                            ),
                        });
                    }
                    Success('Admission stage updated');
                }}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() => setState({ isOpenViewDetails: false, actionRow: null })}
                contact={mapToSidebar(state.actionRow)}
                initialTab={state.detailsInitialTab}
            />
        </div>
    );
}
