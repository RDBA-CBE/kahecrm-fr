import React, { useMemo } from 'react';
import Head from 'next/head';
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
import AssignContactsModal from '@/components/KAHE/AssignContactsModal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { Failure, Success, confirmAction, useSetState } from '@/utils/functions.utils';
import {
    CONTACT_COUNSELLOR_OPTIONS,
    CONTACT_TELECALLER_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';
import admissionsData from '@/data/admissionsSampleData.json';
import assignmentData from '@/data/assignmentSampleData.json';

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
    assigned_by: string;
    assignment_date: string;
    stage: 'Counselling' | 'Interested' | 'Contacted' | 'New';
    newly_imported?: boolean;
    assigned_today?: boolean;
}

const toOpt = (v: string) => ({ value: v, label: v });

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const CATEGORY_TABS: { key: AssignmentCategory; label: string; count: number }[] = [
    { key: 'all', label: 'All Contacts', count: 32 },
    { key: 'newly_imported', label: 'Newly Imported', count: 4 },
    { key: 'unassigned', label: 'Unassigned', count: 5 },
    { key: 'assigned_today', label: 'Assigned Today', count: 3 },
    { key: 'all_assigned', label: 'All Assigned', count: 27 },
];

const SAMPLE_STAFF: StaffSummary[] = [
    {
        id: 'priya',
        name: 'Priya Nair',
        desk: 'Engineering & KAHE Desk',
        total: 13,
        today: 2,
        notContacted: 1,
        overdue: 0,
    },
    {
        id: 'arun',
        name: 'Arunachalam S.',
        desk: 'Regional Outreach Desk',
        total: 8,
        today: 1,
        notContacted: 2,
        overdue: 1,
    },
    {
        id: 'kavitha',
        name: 'Dr. Kavitha Rajan',
        desk: 'Senior Counsellor Desk',
        total: 6,
        today: 0,
        notContacted: 1,
        overdue: 0,
    },
];

const STAFF_NAMES = Array.from(
    new Set([
        ...SAMPLE_STAFF.map((s) => s.name),
        ...CONTACT_TELECALLER_OPTIONS.map((o) => o.value),
        ...CONTACT_COUNSELLOR_OPTIONS.map((o) => o.value),
    ])
);
const STAFF_SELECT_OPTIONS = [{ value: 'All Staff', label: 'All Staff' }, ...STAFF_NAMES.map(toOpt)];
const REASSIGN_OPTIONS = STAFF_NAMES.map(toOpt);

const STAGE_BADGE: Record<AssignmentContact['stage'], string> = {
    Counselling: 'bg-[#ffedd5] text-[#c2410c]',
    Interested: 'bg-[#dcfce7] text-[#166534]',
    Contacted: 'bg-[#e0e7ff] text-[#4338ca]',
    New: 'bg-gray-100 text-gray-600',
};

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

const formatRangeDate = (date: Date | null) => (date ? moment(date).format('DD / MM / YYYY') : 'DD / MM / YYYY');

const RangeDateButton = React.forwardRef<HTMLButtonElement, { date?: Date | null; onClick?: () => void }>(
    ({ onClick, date }, ref) => (
        <button type="button" ref={ref} onClick={onClick} className="btn-date">
            <span>{formatRangeDate(date ?? null)}</span>
            <Calendar />
        </button>
    )
);
RangeDateButton.displayName = 'RangeDateButton';

const mapStage = (status: string): AssignmentContact['stage'] => {
    const s = String(status || '').toLowerCase();
    if (s.includes('counsel')) return 'Counselling';
    if (s.includes('interest')) return 'Interested';
    if (s.includes('contact')) return 'Contacted';
    return 'New';
};

const buildSampleAssignments = (): AssignmentContact[] => {
    const heroRows: AssignmentContact[] = [
        {
            id: 'asg-001',
            student_name: 'Harishankar Balasubramanian',
            record_number: 'REC-2026-00101',
            phone_number: '+91 98422 88190',
            email: 'harishankar.b@example.com',
            city: 'Coimbatore',
            institution: 'KAHE',
            target_course: 'B.E. Computer Science & Engineering',
            assignment_status: 'Assigned',
            assigned_to: 'Priya Nair',
            assigned_by: 'Admin Desk',
            assignment_date: '2026-05-05 09:30',
            stage: 'Counselling',
            newly_imported: false,
            assigned_today: true,
        },
        {
            id: 'asg-002',
            student_name: 'Ananya Krishnamurthy',
            record_number: 'REC-2026-00102',
            phone_number: '+91 97890 11223',
            city: 'Tiruppur',
            institution: 'KCE',
            target_course: 'B.E. Electronics & Communication Engineering',
            assignment_status: 'Assigned',
            assigned_to: 'Priya Nair',
            assigned_by: 'P. Malathi',
            assignment_date: '2026-05-05',
            stage: 'Interested',
            assigned_today: true,
        },
        {
            id: 'asg-003',
            student_name: 'R. Deepak Kumar',
            record_number: 'REC-2026-00103',
            phone_number: '+91 94433 55667',
            city: 'Erode',
            institution: 'KIT',
            target_course: 'B.Tech Information Technology',
            assignment_status: 'Assigned',
            assigned_to: 'Arunachalam S.',
            assigned_by: 'Regional Lead',
            assignment_date: '2026-05-04',
            stage: 'Contacted',
        },
        {
            id: 'asg-004',
            student_name: 'Meena Lakshmi',
            record_number: 'REC-2026-00104',
            phone_number: '+91 96291 30855',
            city: 'Coimbatore',
            institution: 'Karpagam College of Pharmacy',
            target_course: 'Bachelor of Pharmacy',
            assignment_status: 'Assigned',
            assigned_to: 'Dr. Kavitha Rajan',
            assigned_by: 'Counselling Desk',
            assignment_date: '2026-05-03',
            stage: 'New',
            newly_imported: true,
        },
    ];

    const fromAdmissions = (admissionsData as any[]).slice(0, 20).map((row, idx) => {
        const staff = STAFF_NAMES[idx % STAFF_NAMES.length];
        const assigned = idx % 6 !== 0;
        const recordNum = `REC-2026-${String(101 + idx).padStart(5, '0')}`;
        return {
            id: `asg-adm-${row.id || idx}`,
            student_name: row.student_name,
            record_number: recordNum,
            phone_number: row.phone_number,
            city: typeof row.city === 'object' ? row.city?.city_name || 'Coimbatore' : row.city || 'Coimbatore',
            institution: row.institution || 'KAHE',
            target_course: row.target_course || row.qualification || '—',
            assignment_status: assigned ? ('Assigned' as const) : ('Unassigned' as const),
            assigned_to: assigned ? staff : '—',
            assigned_by: assigned ? 'Assignment Console' : '—',
            assignment_date: moment('2026-05-01').add(idx, 'days').format('YYYY-MM-DD'),
            stage: mapStage(row.status),
            newly_imported: idx < 4,
            assigned_today: idx === 0 || idx === 1,
        } satisfies AssignmentContact;
    });

    const unassignedQueue = (assignmentData.unassignedQueue || []).map((row: any, idx: number) => ({
        id: `asg-un-${row.id || idx}`,
        student_name: row.student_name,
        record_number: `REC-2026-${String(200 + idx).padStart(5, '0')}`,
        phone_number: row.phone_number,
        city: row.city || 'Coimbatore',
        institution: 'KAHE',
        target_course: row.target_course,
        assignment_status: 'Unassigned' as const,
        assigned_to: '—',
        assigned_by: '—',
        assignment_date: row.imported_date || '2026-05-05',
        stage: 'New' as const,
        newly_imported: Boolean(row.is_new),
    }));

    const todayStr = moment().format('YYYY-MM-DD');
    const todayPriorityRows: AssignmentContact[] = [
        {
            id: 'asg-today-1',
            student_name: 'Arvind Krishnan',
            record_number: 'REC-2026-00501',
            phone_number: '98422 10111',
            city: 'Coimbatore',
            institution: 'KAHE',
            target_course: 'B.E. Computer Science & Engineering',
            assignment_status: 'Assigned',
            assigned_to: 'Priya Nair',
            assigned_by: 'Admin Desk',
            assignment_date: todayStr,
            stage: 'New',
        },
        {
            id: 'asg-today-2',
            student_name: 'Keerthana Balasubramanian',
            record_number: 'REC-2026-00502',
            phone_number: '98422 10211',
            city: 'Coimbatore',
            institution: 'KAHE',
            target_course: 'B.Sc. Computer Science',
            assignment_status: 'Assigned',
            assigned_to: 'Priya Nair',
            assigned_by: 'Admin Desk',
            assignment_date: todayStr,
            stage: 'New',
        },
        {
            id: 'asg-today-3',
            student_name: 'Surya Prakash',
            record_number: 'REC-2026-00503',
            phone_number: '98422 10311',
            city: 'Coimbatore',
            institution: 'KAHE',
            target_course: 'B.Tech. Artificial Intelligence & Data Science',
            assignment_status: 'Assigned',
            assigned_to: 'Priya Nair',
            assigned_by: 'Admin Desk',
            assignment_date: todayStr,
            stage: 'New',
        },
        {
            id: 'asg-today-4',
            student_name: 'Nivetha Senthil',
            record_number: 'REC-2026-00504',
            phone_number: '98422 10411',
            city: 'Coimbatore',
            institution: 'KAHE',
            target_course: 'B.Com. Professional Accounting',
            assignment_status: 'Assigned',
            assigned_to: 'Priya Nair',
            assigned_by: 'Admin Desk',
            assignment_date: todayStr,
            stage: 'New',
        },
        {
            id: 'asg-today-5',
            student_name: 'Deepak Rajendran',
            record_number: 'REC-2026-00505',
            phone_number: '98422 10511',
            city: 'Coimbatore',
            institution: 'KAHE',
            target_course: 'BBA Business Administration',
            assignment_status: 'Assigned',
            assigned_to: 'Priya Nair',
            assigned_by: 'Admin Desk',
            assignment_date: todayStr,
            stage: 'New',
        },
    ];

    const merged = [...todayPriorityRows, ...heroRows];
    fromAdmissions.forEach((r) => {
        if (merged.length >= 32) return;
        if (!merged.some((m) => m.record_number === r.record_number)) merged.push(r);
    });
    unassignedQueue.forEach((r) => {
        if (merged.length >= 32) return;
        if (!merged.some((m) => m.id === r.id)) merged.push(r);
    });

    while (merged.length < 32) {
        const n = merged.length + 1;
        merged.push({
            id: `asg-fill-${n}`,
            student_name: `Student Sample ${n}`,
            record_number: `REC-2026-${String(300 + n).padStart(5, '0')}`,
            phone_number: '+91 90000 00000',
            city: 'Coimbatore',
            institution: 'KAHE',
            target_course: 'Computer Science & Engineering',
            assignment_status: n % 5 === 0 ? 'Unassigned' : 'Assigned',
            assigned_to: n % 5 === 0 ? '—' : STAFF_NAMES[n % STAFF_NAMES.length],
            assigned_by: n % 5 === 0 ? '—' : 'Bulk Assign',
            assignment_date: '2026-05-02',
            stage: 'Contacted',
        });
    }

    return merged.slice(0, 32);
};

const ALL_ASSIGNMENTS = buildSampleAssignments();

const mapContactToSidebar = (contact: AssignmentContact | null): ContactDetailData | null => {
    if (!contact) return null;
            return {
        id: contact.id,
        studentName: contact.student_name,
        statusBadge: contact.stage,
        recordNumber: contact.record_number,
        assignedOwner: contact.assigned_to !== '—' ? contact.assigned_to : 'Unassigned',
        followUpOwner: contact.assigned_to !== '—' ? contact.assigned_to : 'Unassigned',
        owner: contact.assigned_to !== '—' ? contact.assigned_to : 'Unassigned',
        mobile: contact.phone_number,
        email: contact.email,
        city: contact.city,
        institution: contact.institution,
        course: contact.target_course,
        assignedDate: contact.assignment_date?.split(' ')[0],
    };
};

// =============================================================================
// PAGE
// =============================================================================

const AssignContactPage = () => {
    const [state, setState] = useSetState({
        selectedStaffCardId: 'priya' as string | null,
        activeCategory: 'all' as AssignmentCategory,
        search: '',
        staffFilter: 'All Staff',
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        currentPage: 1,
        recordsPerPage: 10,
        selectedIds: [] as string[],
        bulkAssignStaff: 'Priya Nair',
        openRowMenuId: null as string | null,
        reassignByRow: {} as Record<string, string>,
        isOpenAddContact: false,
        isOpenAssignContacts: false,
        isOpenViewDetails: false,
        detailContact: null as AssignmentContact | null,
        assignments: ALL_ASSIGNMENTS,
    });

    const staffFilterValue =
        STAFF_SELECT_OPTIONS.find((o) => o.value === state.staffFilter) ?? STAFF_SELECT_OPTIONS[0];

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
            ? `Custom: ${state.from_date ? moment(state.from_date).format('DD / MM / YYYY') : '…'} – ${
                  state.to_date ? moment(state.to_date).format('DD / MM / YYYY') : '…'
              }`
            : `Period: ${state.datePeriod}`;

    const clearCustomDates = () => {
        setState({ from_date: null, to_date: null, datePeriod: 'All', currentPage: 1 });
    };

    const selectStaffCard = (staff: StaffSummary) => {
        const nextId = state.selectedStaffCardId === staff.id ? null : staff.id;
            setState({
            selectedStaffCardId: nextId,
            staffFilter: nextId ? staff.name : 'All Staff',
            currentPage: 1,
        });
    };

    const filteredAssignments = useMemo(() => {
        let list = [...state.assignments];

        if (state.activeCategory === 'newly_imported') {
            list = list.filter((r) => r.newly_imported);
        } else if (state.activeCategory === 'unassigned') {
            list = list.filter((r) => r.assignment_status === 'Unassigned');
        } else if (state.activeCategory === 'assigned_today') {
            list = list.filter((r) => r.assigned_today);
        } else if (state.activeCategory === 'all_assigned') {
            list = list.filter((r) => r.assignment_status === 'Assigned');
        }

        if (state.staffFilter !== 'All Staff') {
            list = list.filter((r) => r.assigned_to === state.staffFilter);
        }

        const q = state.search.trim().toLowerCase();
        if (q) {
            list = list.filter(
                (r) =>
                    r.student_name.toLowerCase().includes(q) ||
                    r.record_number.toLowerCase().includes(q) ||
                    r.phone_number.replace(/\s/g, '').includes(q.replace(/\s/g, ''))
            );
        }

        if (state.datePeriod !== 'All' && (state.from_date || state.to_date)) {
            list = list.filter((r) => {
                const d = moment(r.assignment_date.split(' ')[0], 'YYYY-MM-DD', true);
                if (!d.isValid()) return true;
                if (state.from_date && d.isBefore(moment(state.from_date).startOf('day'))) return false;
                if (state.to_date && d.isAfter(moment(state.to_date).endOf('day'))) return false;
                return true;
            });
        }

        return list;
    }, [
        state.assignments,
        state.activeCategory,
        state.staffFilter,
        state.search,
        state.datePeriod,
        state.from_date,
        state.to_date,
    ]);

    const totalFiltered = filteredAssignments.length;
    const paginatedRecords = useMemo(() => {
        const start = (state.currentPage - 1) * state.recordsPerPage;
        return filteredAssignments.slice(start, start + state.recordsPerPage);
    }, [filteredAssignments, state.currentPage, state.recordsPerPage]);

    const allPageSelected =
        paginatedRecords.length > 0 && paginatedRecords.every((r) => state.selectedIds.includes(r.id));

    const toggleRowSelection = (id: string) => {
            setState({
            selectedIds: state.selectedIds.includes(id)
                ? state.selectedIds.filter((x) => x !== id)
                : [...state.selectedIds, id],
        });
    };

    const selectCurrentPageRows = () => {
        const ids = paginatedRecords.map((r) => r.id);
        setState({ selectedIds: ids });
    };

    const handleWhatsAppClick = (phone?: string) => {
        const clean = String(phone || '').replace(/[^0-9]/g, '');
        if (clean) {
            window.open(`https://wa.me/${clean}`, '_blank');
        } else {
            Failure('No valid phone number found for WhatsApp');
        }
    };

    const handleSendEmail = (contact: AssignmentContact) => {
        if (contact.email) {
            window.open(`mailto:${contact.email}`, '_blank');
            Success('Email client opened');
        } else {
            Failure('No email found for this contact');
        }
    };

    const handleViewContact = (contact: AssignmentContact) => {
        setState({
            detailContact: contact,
            isOpenViewDetails: true,
            openRowMenuId: null,
        });
    };

    const handleReassign = (rowId: string, staffName: string) => {
        setState({
            assignments: state.assignments.map((row) =>
                row.id === rowId
                    ? {
                          ...row,
                          assigned_to: staffName,
                          assignment_status: 'Assigned',
                          assigned_by: 'You',
                          assignment_date: moment().format('YYYY-MM-DD HH:mm'),
                      }
                    : row
            ),
            reassignByRow: { ...state.reassignByRow, [rowId]: staffName },
        });
        Success(`Reassigned to ${staffName}`);
    };

    const requestReassign = (row: AssignmentContact, staffName: string) => {
        const current =
            state.reassignByRow[row.id] || (row.assigned_to !== '—' ? row.assigned_to : '');
        if (current === staffName) return;

        const fromLabel = current || 'Unassigned';
        confirmAction({
            title: 'Confirm reassignment?',
            text: `Assign ${row.student_name} from ${fromLabel} to ${staffName}?`,
            confirmButtonText: 'Yes, assign',
            cancelButtonText: 'Cancel',
            onConfirm: () => handleReassign(row.id, staffName),
        });
    };

    const handleBulkAssign = () => {
        const count = state.selectedIds.length;
        if (count === 0) {
            Failure('Select at least one contact to assign');
            return;
        }
        const staffName = state.bulkAssignStaff || STAFF_NAMES[0];
        setState({
            assignments: state.assignments.map((row) =>
                state.selectedIds.includes(row.id)
                    ? {
                          ...row,
                          assigned_to: staffName,
                          assignment_status: 'Assigned' as const,
                          assigned_by: 'You',
                          assignment_date: moment().format('YYYY-MM-DD HH:mm'),
                      }
                    : row
            ),
            selectedIds: [],
        });
        Success(`Assigned ${count} contact${count === 1 ? '' : 's'} to ${staffName}`);
    };

    const clearSelection = () => setState({ selectedIds: [] });

    const handleModalAssign = ({
        staffName,
        contactIds,
        note,
    }: {
        staffName: string;
        contactIds: string[];
        note: string;
    }) => {
        const idSet = new Set(contactIds);
        setState({
            assignments: state.assignments.map((row) =>
                idSet.has(row.id)
                    ? {
                          ...row,
                          assigned_to: staffName,
                          assignment_status: 'Assigned' as const,
                          assigned_by: 'You',
                          assignment_date: moment().format('YYYY-MM-DD HH:mm'),
                      }
                    : row
            ),
            selectedIds: [],
            isOpenAssignContacts: false,
        });
        const noteSuffix = note ? ` · Note: ${note}` : '';
        Success(
            `Assigned ${contactIds.length} contact${contactIds.length === 1 ? '' : 's'} to ${staffName}${noteSuffix}`
        );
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
                    className="h-3.5 w-3.5 rounded border-gray-300 text-dgreen focus:ring-[#246B45]"
                    aria-label="Select all rows on page"
                />
            ),
            width: 44,
            render: (row: AssignmentContact) => (
                <input
                    type="checkbox"
                    checked={state.selectedIds.includes(row.id)}
                    onChange={() => toggleRowSelection(row.id)}
                    onClick={(e) => e.stopPropagation()}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-dgreen focus:ring-[#246B45]"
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
            accessor: 'city',
            title: 'City / Course',
            render: (row: AssignmentContact) => (
                <div className="flex max-w-[220px] flex-col">
                    <span className="truncate text-[13px] font-semibold text-gray-900">
                        {row.city} · {row.institution}
                    </span>
                    <span className="mt-0.5 truncate text-[12px] text-gray-400">{row.target_course}</span>
                </div>
                ),
            },
            {
            accessor: 'assignment_status',
            title: 'Assignment Status',
            render: (row: AssignmentContact) =>
                row.assignment_status === 'Assigned' ? (
                    <span className="inline-flex rounded-md bg-[#dcfce7] px-2 py-0.5 text-[12px] font-semibold text-[#166534]">
                        Assigned
                    </span>
                ) : (
                    <span className="inline-flex rounded-md bg-gray-100 px-2 py-0.5 text-[12px] font-semibold text-gray-600">
                        Unassigned
                    </span>
                ),
            },
            {
            accessor: 'assigned_to',
            title: 'Assigned To',
            render: (row: AssignmentContact) => (
                <span className="text-[13px] font-semibold text-gray-900">
                    {row.assigned_to === '—' ? '—' : row.assigned_to}
                    </span>
                ),
            },
        //     {
        //     accessor: 'assigned_by',
        //     title: 'Assigned By',
        //     render: (row: AssignmentContact) => (
        //         <span className="text-[13px] font-medium text-gray-500">{row.assigned_by}</span>
        //     ),
        // },
        {
            accessor: 'assignment_date',
                title: 'Assignment Date',
            render: (row: AssignmentContact) => {
                const [datePart, timePart] = String(row.assignment_date).split(' ');
                return (
                    <div className="flex flex-col">
                        <span className="text-[13px] font-medium text-gray-800">{datePart}</span>
                        {timePart && (
                            <span className="text-[12px] text-gray-400">{timePart}</span>
                        )}
                    </div>
                );
            },
        },
        {
            accessor: 'stage',
            title: 'Stage',
            render: (row: AssignmentContact) => (
                <span
                    className={`inline-flex rounded-md px-2 py-0.5 text-[12px] font-semibold ${STAGE_BADGE[row.stage]}`}
                >
                    {row.stage}
                    </span>
                ),
            },
            {
                accessor: 'actions',
            title: 'Actions',
                titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 220,
            render: (row: AssignmentContact) => {
                const menuOpen = state.openRowMenuId === row.id;
                const reassignValue =
                    REASSIGN_OPTIONS.find(
                        (o) =>
                            o.value ===
                            (state.reassignByRow[row.id] ||
                                (row.assigned_to !== '—' ? row.assigned_to : STAFF_NAMES[0]))
                    ) ?? REASSIGN_OPTIONS[0];

    return (
                    <div
                        className="relative flex items-center justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="w-[130px]">
                            <CustomSelect
                                options={REASSIGN_OPTIONS}
                                value={reassignValue}
                                onChange={(opt) => {
                                    if (opt?.value) requestReassign(row, String(opt.value));
                                }}
                                placeholder="Reassign"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#f7f9f7"
                                compact
                            />
                </div>
                        <div className="relative">
                    <button
                        type="button"
                                onClick={() =>
                                    setState({ openRowMenuId: menuOpen ? null : row.id })
                                }
                                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 transition hover:bg-gray-50"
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
                                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-medium text-gray-800 hover:bg-gray-50"
                                            onClick={() => handleViewContact(row)}
                                        >
                                            <Eye className="h-3.5 w-3.5 text-gray-500" />
                                            <span>View Details</span>
                    </button>
                            <button
                                type="button"
                                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-medium text-gray-800 hover:bg-gray-50"
                                            onClick={() => {
                                                setState({ openRowMenuId: null });
                                                handleWhatsAppClick(row.phone_number);
                                            }}
                                        >
                                            <MessageCircle className="h-3.5 w-3.5 text-gray-500" />
                                            <span>WhatsApp Chat</span>
                            </button>
                            <button
                                type="button"
                                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] font-medium text-gray-800 hover:bg-gray-50"
                                    onClick={() => {
                                                setState({ openRowMenuId: null });
                                                handleSendEmail(row);
                                            }}
                                        >
                                            <Mail className="h-3.5 w-3.5 text-gray-500" />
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
                <title>Contact Assignments - KAHE CRM</title>
            </Head>

            {/* Header */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                                        <div>
                    <h1 className="page-title">Contact Assignments</h1>
                    <p className="page-subtitle">AY 2026–27</p>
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

            {/* Staff summary cards */}
            {/* <div className="grid gap-4 md:grid-cols-3">
                {SAMPLE_STAFF.map((staff) => {
                    const selected = state.selectedStaffCardId === staff.id;
                    const overdueHot = staff.overdue > 0;
                    return (
                        <button
                            key={staff.id}
                            type="button"
                            onClick={() => selectStaffCard(staff)}
                            className={`overflow-hidden rounded-xl border  bg-white text-left shadow-sm transition hover:shadow-md dark:bg-[#0e1726] ${
                                selected
                                    ? 'border-[#246B45] shadow-[0_0_0_1px_#246B45]'
                                    : 'border-gray-200'
                            }`}
                        >
                            <div className="flex items-start justify-between gap-3 px-5 pb-3.5 pt-4">
                                <div className="min-w-0">
                                    <p className="text-[15px] font-bold leading-tight text-gray-900 dark:text-white">
                                        {staff.name}
                                    </p>
                                    <p className="mt-1 text-[12px] font-medium leading-snug text-gray-500">
                                        {staff.desk}
                                    </p>
                                </div>
                                <span
                                    className={`shrink-0 text-[28px] font-bold leading-none tracking-tight ${
                                        selected ? 'text-dgreen' : 'text-gray-900 dark:text-white'
                                    }`}
                                >
                                    {staff.total}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-5 py-3 text-[12px] font-medium text-gray-500">
                                <span className="whitespace-nowrap">
                                    Today:{' '}
                                    <span className="font-semibold text-gray-700">{staff.today}</span>
                                </span>
                                <span className="whitespace-nowrap">
                                    Not Contacted:{' '}
                                    <span className="font-semibold text-gray-700">
                                        {staff.notContacted}
                                    </span>
                                </span>
                                <span
                                    className={`whitespace-nowrap ${
                                        overdueHot ? 'font-semibold text-red-600' : ''
                                    }`}
                                >
                                    Overdue:{' '}
                                    <span
                                        className={
                                            overdueHot ? 'font-bold' : 'font-semibold text-gray-700'
                                        }
                                    >
                                        {staff.overdue}
                                    </span>
                                </span>
                            </div>
                        </button>
                    );
                })}
            </div> */}

            <div className="contacts-category-tabs">
                    {CATEGORY_TABS.map((tab) => (
                            <button
                            key={tab.key}
                                type="button"
                            className={`contacts-category-tab ${
                                state.activeCategory === tab.key ? 'is-active' : ''
                            }`}
                            onClick={() => setState({ activeCategory: tab.key, currentPage: 1 })}
                        >
                            <span>{tab.label}</span>
                            <span className="contacts-category-tab__count">{tab.count}</span>
                            </button>
                    ))}
                        </div>

            {/* Filters */}
            <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
               

                <div className="contacts-filters__row contacts-filters__row--4 items-center">
                    <TextInput
                        value={state.search}
                        onChange={(val: string) => setState({ search: val, currentPage: 1 })}
                        placeholder="Search student, Record No"
                        bgColor="#f7f9f7"
                        icon={<Search />}
                        className="!font-medium"
                    />
                    <CustomSelect
                        options={STAFF_SELECT_OPTIONS}
                        value={staffFilterValue}
                        onChange={(opt) =>
                            setState({
                                staffFilter: opt ? String(opt.value) : 'All Staff',
                                selectedStaffCardId:
                                    opt && opt.value !== 'All Staff'
                                        ? SAMPLE_STAFF.find((s) => s.name === opt.value)?.id || null
                                        : null,
                                currentPage: 1,
                            })
                        }
                        placeholder="All Staff"
                        isClearable={false}
                        isSearchable
                        bgColor="#f7f9f7"
                    />
                    <FilterRowSpacer />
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
                    <p className="text-[13px] font-medium text-gray-500">
                        Showing {totalFiltered} of {CATEGORY_TABS[0].count} contacts
                    </p>
                </div>

                {(state.search.trim() ||
                    state.staffFilter !== 'All Staff' ||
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
                        {state.staffFilter !== 'All Staff' && (
                            <span className="filter-chip">
                                Staff: {state.staffFilter}
                                <button
                                    type="button"
                                    onClick={() =>
                                        setState({
                                            staffFilter: 'All Staff',
                                            selectedStaffCardId: null,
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
                            onClick={() =>
                                setState({
                                    activeCategory: 'all',
                                    search: '',
                                    staffFilter: 'All Staff',
                                    selectedStaffCardId: null,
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

            {/* Multi-select assign bar — above table */}
            {state.selectedIds.length > 0 && (
                <div className="flex flex-col gap-3 rounded-lg border border-[#d5e5db] bg-[#F0F4F2] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="m-0 text-[14px] font-semibold text-dgreen">
                        {state.selectedIds.length} student contact
                        {state.selectedIds.length === 1 ? '' : 's'} selected
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="assign-bulk-select w-[168px] shrink-0">
                            <CustomSelect
                                options={REASSIGN_OPTIONS}
                                value={
                                    REASSIGN_OPTIONS.find((o) => o.value === state.bulkAssignStaff) ||
                                    REASSIGN_OPTIONS[0]
                                }
                                onChange={(opt) =>
                                    setState({
                                        bulkAssignStaff: opt ? String(opt.value) : STAFF_NAMES[0],
                                    })
                                }
                                placeholder="Select staff"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                            />
                        </div>
                        <button
                            type="button"
                            className="btn-action-solid assign-bulk-assign-btn"
                            onClick={handleBulkAssign}
                        >
                            <UserCheck />
                            <span>Assign Selected</span>
                        </button>
                        <button
                            type="button"
                            onClick={clearSelection}
                            className="text-[13px] font-medium text-gray-500 transition hover:text-gray-800"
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
                    records={paginatedRecords}
                    columns={columns}
                    minHeight={280}
                            withBorder={false}
                            highlightOnHover
                    noRecordsText="No assignments match your filters."
                    onRowClick={(row: any) =>
                        handleViewContact((row?.record || row) as AssignmentContact)
                    }
                />

                <div className="contacts-data-table-footer">
                    <Pagination
                        totalPage={totalFiltered || CATEGORY_TABS[0].count}
                        pageSize={state.recordsPerPage}
                        currentPages={state.currentPage}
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

            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false })}
                onSave={() => {
                    Success('Contact added and queued for assignment');
                    setState({ isOpenAddContact: false });
                }}
            />

            <AssignContactsModal
                open={state.isOpenAssignContacts}
                onClose={() => setState({ isOpenAssignContacts: false })}
                contacts={state.assignments}
                staff={SAMPLE_STAFF}
                initialSelectedIds={state.selectedIds}
                initialStaffName={
                    state.bulkAssignStaff ||
                    SAMPLE_STAFF.find((s) => s.id === state.selectedStaffCardId)?.name ||
                    SAMPLE_STAFF[0]?.name
                }
                onAssign={handleModalAssign}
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
    <button type="button" onClick={onView} className="flex flex-col text-left">
        <span className="text-[13px] font-bold text-gray-900 hover:text-dgreen">{row.student_name}</span>
        <span className="mt-0.5 text-[12px] text-gray-500">
            Record No. {row.record_number} · {row.phone_number}
                        </span>
                                                </button>
                                            );

export default AssignContactPage;