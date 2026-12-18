import React, { useEffect, useMemo, useState } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import { useRouter } from 'next/router';
import OverviewStatCards from '@/components/KAHE/OverviewStatCards';
import { ChartTableToggle, ComboActivityChart, PillBarChart } from '@/components/KAHE/DashboardCharts';
import AdmissionsContactsTable from '@/components/KAHE/AdmissionsContactsTable';
import TelecallerTeamActivity from '@/components/KAHE/TelecallerTeamActivity';
import RecentActivity from '@/components/KAHE/RecentActivity';
import DashboardActivityPanel from '@/components/KAHE/DashboardActivityPanel';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import CustomSelect from '@/components/Select';
import { Calendar, UserCheck, Plus, FileSpreadsheet, X, Users, UserX, PhoneCall } from 'lucide-react';
import Models from '@/imports/models.import';
import moment from 'moment';
import { useSelector } from 'react-redux';
import { IRootState } from '@/store';
import Modal from '@/common_component/modal';
import TaskCard from '@/components/TaskCard';
import useDebounce from '@/common_component/useDebounce';
import DatePicker from 'react-datepicker';

type UserOption = { value: string | number; label: string };
type UserRole = 'telecaller' | 'counsellor';

const ALL_USERS_OPTION: UserOption = { value: 'all', label: 'All Users' };
const ALL_ROLES_OPTION: UserOption = { value: 'all', label: 'All Roles' };

const ROLE_OPTIONS: UserOption[] = [
    ALL_ROLES_OPTION,
    { value: 'telecaller', label: 'Telecaller' },
    { value: 'counsellor', label: 'Counsellor' },
];

/** Static user dropdown (API wiring later). */
const STATIC_USERS: Array<UserOption & { role: UserRole }> = [
    { value: 'priya', label: 'Priya Nair', role: 'telecaller' },
    { value: 'arun', label: 'Arunachalam S.', role: 'telecaller' },
    { value: 'deepika', label: 'Deepika M.', role: 'telecaller' },
    { value: 'rajesh', label: 'Prof. Rajesh Kumar', role: 'counsellor' },
    { value: 'meenakshi', label: 'Dr. Meenakshi V.', role: 'counsellor' },
];

const TELECALLER_NAMES = STATIC_USERS.filter((u) => u.role === 'telecaller').map((u) => u.label);
const COUNSELLOR_NAMES = STATIC_USERS.filter((u) => u.role === 'counsellor').map((u) => u.label);

const userOptionsForRole = (roleValue: string | number): UserOption[] => {
    if (roleValue === 'telecaller' || roleValue === 'counsellor') {
        return [
            ALL_USERS_OPTION,
            ...STATIC_USERS.filter((u) => u.role === roleValue).map(({ value, label }) => ({ value, label })),
        ];
    }
    return [ALL_USERS_OPTION, ...STATIC_USERS.map(({ value, label }) => ({ value, label }))];
};

type OverviewCounts = {
    total_contacts: number;
    assigned: number;
    not_contacted: number;
    calls_logged: number;
    assignedSubtitle: string;
    notContactedSubtitle: string;
    callsSubtitle: string;
};

type TodayWorkItem = { label: string; value: number; striped?: boolean };
type CounsellingItem = { label: string; value: number; striped?: boolean };

type TelecallerMember = {
    id: string;
    name: string;
    role: string;
    metrics: {
        assigned: number;
        callsCompleted: number;
        interested: { value: number; className: string };
        overdue: { value: number; className: string };
    };
};

type CounsellorMember = {
    id: string;
    name: string;
    role: string;
    metrics: {
        callsMade: { value: number; className: string };
        studentsContacted: number;
        pendingFollowUps: { value: number; className: string };
        completed: number;
    };
};

type DashboardSlice = {
    overview: OverviewCounts;
    todayWork: TodayWorkItem[];
    counselling: CounsellingItem[];
    telecallers: TelecallerMember[];
    counsellors: CounsellorMember[];
};

const TELECALLER_MEMBERS: TelecallerMember[] = [
    {
        id: '1',
        name: 'Priya Nair',
        role: 'Engineering & KAHE Desk',
        metrics: {
            assigned: 13,
            callsCompleted: 24,
            interested: { value: 10, className: 'text-dgreen' },
            overdue: { value: 1, className: 'text-[#B91C1C]' },
        },
    },
    {
        id: '2',
        name: 'Arunachalam S.',
        role: 'Arts, Science & Pharmacy Desk',
        metrics: {
            assigned: 8,
            callsCompleted: 18,
            interested: { value: 6, className: 'text-dgreen' },
            overdue: { value: 2, className: 'text-[#B91C1C]' },
        },
    },
    {
        id: '3',
        name: 'Deepika M.',
        role: 'Regional Outreach Desk',
        metrics: {
            assigned: 6,
            callsCompleted: 12,
            interested: { value: 4, className: 'text-dgreen' },
            overdue: { value: 0, className: 'text-gray-400' },
        },
    },
];

const COUNSELLOR_MEMBERS: CounsellorMember[] = [
    {
        id: 'c1',
        name: 'Prof. Rajesh Kumar',
        role: 'Engineering & Technology Counselling',
        metrics: {
            callsMade: { value: 4, className: 'text-dgreen' },
            studentsContacted: 4,
            pendingFollowUps: { value: 3, className: 'text-[#92400E]' },
            completed: 4,
        },
    },
    {
        id: 'c2',
        name: 'Dr. Meenakshi V.',
        role: 'PG, Pharmacy & Management Counselling',
        metrics: {
            callsMade: { value: 2, className: 'text-dgreen' },
            studentsContacted: 2,
            pendingFollowUps: { value: 1, className: 'text-[#92400E]' },
            completed: 4,
        },
    },
];

const DASHBOARD_BY_USER: Record<string, DashboardSlice> = {
    all: {
        overview: {
            total_contacts: 32,
            assigned: 27,
            not_contacted: 7,
            calls_logged: 54,
            assignedSubtitle: 'Allocated across 3 telecallers',
            notContactedSubtitle: 'Awaiting initial outreach call',
            callsSubtitle: '25 contacts reached by team',
        },
        todayWork: [
            { label: 'Unassigned', value: 5, striped: true },
            { label: 'Overdue', value: 3, striped: true },
            { label: 'Due Today', value: 5 },
        ],
        counselling: [
            { label: 'Pending', value: 5 },
            { label: 'Today Appts', value: 3, striped: true },
            { label: 'Completed', value: 8 },
        ],
        telecallers: TELECALLER_MEMBERS,
        counsellors: COUNSELLOR_MEMBERS,
    },
    priya: {
        overview: {
            total_contacts: 13,
            assigned: 13,
            not_contacted: 2,
            calls_logged: 24,
            assignedSubtitle: 'Assigned to Priya Nair',
            notContactedSubtitle: 'Awaiting first call from Priya',
            callsSubtitle: 'Calls logged by Priya Nair',
        },
        todayWork: [
            { label: 'Unassigned', value: 1, striped: true },
            { label: 'Overdue', value: 1, striped: true },
            { label: 'Due Today', value: 3 },
        ],
        counselling: [
            { label: 'Pending', value: 2 },
            { label: 'Today Appts', value: 1, striped: true },
            { label: 'Completed', value: 3 },
        ],
        telecallers: TELECALLER_MEMBERS.filter((m) => m.name === 'Priya Nair'),
        counsellors: [],
    },
    arun: {
        overview: {
            total_contacts: 8,
            assigned: 8,
            not_contacted: 3,
            calls_logged: 18,
            assignedSubtitle: 'Assigned to Arunachalam S.',
            notContactedSubtitle: 'Awaiting first call from Arun',
            callsSubtitle: 'Calls logged by Arunachalam S.',
        },
        todayWork: [
            { label: 'Unassigned', value: 2, striped: true },
            { label: 'Overdue', value: 2, striped: true },
            { label: 'Due Today', value: 1 },
        ],
        counselling: [
            { label: 'Pending', value: 1 },
            { label: 'Today Appts', value: 1, striped: true },
            { label: 'Completed', value: 2 },
        ],
        telecallers: TELECALLER_MEMBERS.filter((m) => m.name === 'Arunachalam S.'),
        counsellors: [],
    },
    deepika: {
        overview: {
            total_contacts: 6,
            assigned: 6,
            not_contacted: 2,
            calls_logged: 12,
            assignedSubtitle: 'Assigned to Deepika M.',
            notContactedSubtitle: 'Awaiting first call from Deepika',
            callsSubtitle: 'Calls logged by Deepika M.',
        },
        todayWork: [
            { label: 'Unassigned', value: 1, striped: true },
            { label: 'Overdue', value: 0, striped: true },
            { label: 'Due Today', value: 2 },
        ],
        counselling: [
            { label: 'Pending', value: 1 },
            { label: 'Today Appts', value: 0, striped: true },
            { label: 'Completed', value: 1 },
        ],
        telecallers: TELECALLER_MEMBERS.filter((m) => m.name === 'Deepika M.'),
        counsellors: [],
    },
    rajesh: {
        overview: {
            total_contacts: 8,
            assigned: 8,
            not_contacted: 1,
            calls_logged: 4,
            assignedSubtitle: 'In Prof. Rajesh Kumar counselling queue',
            notContactedSubtitle: 'Awaiting counselling outreach',
            callsSubtitle: 'Counselling calls by Prof. Rajesh',
        },
        todayWork: [
            { label: 'Unassigned', value: 0, striped: true },
            { label: 'Overdue', value: 1, striped: true },
            { label: 'Due Today', value: 2 },
        ],
        counselling: [
            { label: 'Pending', value: 3 },
            { label: 'Today Appts', value: 2, striped: true },
            { label: 'Completed', value: 4 },
        ],
        telecallers: [],
        counsellors: COUNSELLOR_MEMBERS.filter((m) => m.name === 'Prof. Rajesh Kumar'),
    },
    meenakshi: {
        overview: {
            total_contacts: 6,
            assigned: 6,
            not_contacted: 1,
            calls_logged: 2,
            assignedSubtitle: 'In Dr. Meenakshi V. counselling queue',
            notContactedSubtitle: 'Awaiting counselling outreach',
            callsSubtitle: 'Counselling calls by Dr. Meenakshi',
        },
        todayWork: [
            { label: 'Unassigned', value: 0, striped: true },
            { label: 'Overdue', value: 0, striped: true },
            { label: 'Due Today', value: 1 },
        ],
        counselling: [
            { label: 'Pending', value: 1 },
            { label: 'Today Appts', value: 1, striped: true },
            { label: 'Completed', value: 4 },
        ],
        telecallers: [],
        counsellors: COUNSELLOR_MEMBERS.filter((m) => m.name === 'Dr. Meenakshi V.'),
    },
};

const PERIOD_OPTIONS = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'] as const;
type PeriodOption = (typeof PERIOD_OPTIONS)[number];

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

const formatRangeDate = (date: Date | null) => (date ? moment(date).format('DD/MM/YYYY') : 'DD/MM/YYYY');

const RangeDateButton = React.forwardRef<HTMLButtonElement, { value?: string; onClick?: () => void; date?: Date | null }>(
    ({ onClick, date }, ref) => (
        <button
            type="button"
            ref={ref}
            onClick={onClick}
            className="inline-flex items-center gap-2 font-inter text-sm font-medium text-gray-900"
        >
            <span>{formatRangeDate(date ?? null)}</span>
            <Calendar className="h-4 w-4 text-gray-700" />
        </button>
    )
);
RangeDateButton.displayName = 'RangeDateButton';

function DashboardCustomTabs() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState('summary');
    const [isMount, setIsMount] = useState(false);
    const [selectedStatCard, setSelectedStatCard] = useState<string | null>(null);
    const [datePeriod, setDatePeriod] = useState<PeriodOption>('All');
    const [todayWorkView, setTodayWorkView] = useState<'chart' | 'table'>('chart');
    const [counsellingSummaryView, setCounsellingSummaryView] = useState<'chart' | 'table'>('chart');
    const [telecallerView, setTelecallerView] = useState<'chart' | 'table'>('chart');
    const [counsellorView, setCounsellorView] = useState<'chart' | 'table'>('chart');

    const isDark = useSelector((state: IRootState) => state.themeConfig.theme === 'dark' || state.themeConfig.isDarkMode);

    // Initialize state properly
    const [state, setState] = useState({
        page: 1,
        currentPage: 1,
        isOpenTaskView: false,
        isOpenAddContact: false,
        loading: false,
        viewLoad: false,
        search: '',
        from_date: null as Date | null,
        to_date: null as Date | null,
        userId: null as string | number | null,
        roleFilter: ALL_ROLES_OPTION as UserOption,
        userFilter: ALL_USERS_OPTION as UserOption,
        userOptions: userOptionsForRole('all') as UserOption[],
        taskList: [],
        count: 0,
        next: null,
        previous: null,
        taskDetails: null,
        conversationList: [],
        popupHeight: '500px',
        salesByCategory: null,
        leadFunnelData: null,
        leadSourceData: null,
        monthlyLeadsTrend: null,
        dashboardData: null,
        counts: {
            total_contacts: 0,
            total_leads: 0,
            total_appointments: 0,
            total_tasks: 0,
            this_month_total_contacts: 0,
            this_month_total_leads: 0,
            this_month_total_appointments: 0,
            this_month_total_tasks: 0,
        },
        taskStats: {
            total_tasks: 0,
            completed_tasks: 0,
            pending_tasks: 0,
            overdue_tasks: 0,
            upcoming_tasks: 0,
        },
    });

    // Safe state update function
    const updateState = (newState) => {
        setState((prevState) => ({
            ...prevState,
            ...newState,
        }));
    };

    useEffect(() => {
        taskList(1);
        setIsMount(true);
    }, []);

    const taskList = async (page: number) => {
        try {
            updateState({ loading: true });
            const body = bodyData();
            const res: any = await Models.task.list(body, page);
            updateState({
                loading: false,
                taskList: Array.isArray(res?.results) ? res.results : [],
                count: res?.count || 0,
                currentPage: page,
            });
        } catch (error) {
            updateState({ loading: false });
            console.log('error: ', error);
        }
    };

    const debouncedSearch = useDebounce(state.search, 1000);

    useEffect(() => {
        taskList(state.currentPage);
    }, [debouncedSearch, state.from_date, state.to_date, state.userFilter?.value]);

    const bodyData = () => {
        let body: any = {};

        // Static user filter drives dashboard UI; task API still uses logged-in user for now
        const userString = localStorage.getItem('crmUser');
        const user = userString ? JSON.parse(userString) : null;
        if (user?.id) body.userId = user.id;

        if (state.search) {
            body.search = debouncedSearch;
        }
        if (state.from_date) {
            body.task_date_time_after = moment(state.from_date).format('YYYY-MM-DD');
        }
        if (state.to_date) {
            body.task_date_time_before = moment(state.to_date).format('YYYY-MM-DD');
        }

        return body;
    };

    const selectedUserKey = String(state.userFilter?.value ?? 'all');
    const selectedRoleKey = String(state.roleFilter?.value ?? 'all');
    const isUserFiltered = selectedUserKey !== 'all';
    const isRoleFiltered = selectedRoleKey !== 'all';
    const hasActiveFilters = datePeriod !== 'All' || isUserFiltered || isRoleFiltered;

    const showTelecallerSections = !isRoleFiltered || selectedRoleKey === 'telecaller';
    const showCounsellorSections = !isRoleFiltered || selectedRoleKey === 'counsellor';

    const dashboardData = useMemo(() => {
        const base = DASHBOARD_BY_USER[selectedUserKey] ?? DASHBOARD_BY_USER.all;

        // Role-only filter (no specific user): keep role-relevant team rows + overview
        if (!isUserFiltered && selectedRoleKey === 'telecaller') {
            return {
                ...base,
                overview: {
                    total_contacts: 27,
                    assigned: 27,
                    not_contacted: 7,
                    calls_logged: 54,
                    assignedSubtitle: 'Allocated across telecallers',
                    notContactedSubtitle: 'Awaiting telecaller outreach',
                    callsSubtitle: 'Calls logged by telecaller team',
                },
                telecallers: TELECALLER_MEMBERS,
                counsellors: [] as CounsellorMember[],
            };
        }

        if (!isUserFiltered && selectedRoleKey === 'counsellor') {
            return {
                ...base,
                overview: {
                    total_contacts: 14,
                    assigned: 14,
                    not_contacted: 2,
                    calls_logged: 6,
                    assignedSubtitle: 'In counsellor guidance queues',
                    notContactedSubtitle: 'Awaiting counselling outreach',
                    callsSubtitle: 'Counselling calls logged',
                },
                telecallers: [] as TelecallerMember[],
                counsellors: COUNSELLOR_MEMBERS,
            };
        }

        return base;
    }, [selectedUserKey, selectedRoleKey, isUserFiltered]);

    const telecallerCategories = dashboardData.telecallers.map((m) => m.name);
    const telecallerSeries = [
        { name: 'Assigned Contacts', type: 'line' as const, data: dashboardData.telecallers.map((m) => m.metrics.assigned), color: '#39854a' },
        { name: 'Calls Completed', type: 'line' as const, data: dashboardData.telecallers.map((m) => m.metrics.callsCompleted), color: '#1b5e3a' },
        { name: 'Interested / Applied', type: 'line' as const, data: dashboardData.telecallers.map((m) => m.metrics.interested.value), color: '#0ea5e9' },
        { name: 'Overdue Follow-ups', type: 'line' as const, data: dashboardData.telecallers.map((m) => m.metrics.overdue.value), color: '#dc2626' },
    ];

    const counsellorCategories = dashboardData.counsellors.map((m) => m.name);
    const counsellorSeries = [
        { name: 'Calls Made', type: 'column' as const, data: dashboardData.counsellors.map((m) => m.metrics.callsMade.value), color: '#216e43' },
        { name: 'Students Contacted', type: 'column' as const, data: dashboardData.counsellors.map((m) => m.metrics.studentsContacted), color: '#2a9d8f' },
        { name: 'Completed Counselling', type: 'column' as const, data: dashboardData.counsellors.map((m) => m.metrics.completed), color: '#3b82c4' },
        { name: 'Pending Follow-ups', type: 'line' as const, data: dashboardData.counsellors.map((m) => m.metrics.pendingFollowUps.value), color: '#eab308' },
    ];

    const selectedUserRole = STATIC_USERS.find((u) => String(u.value) === selectedUserKey)?.role;
    const hideCounsellorCallLog =
        selectedRoleKey === 'telecaller' || selectedUserRole === 'telecaller';

    const activityStaffFilter = isUserFiltered ? state.userFilter.label : null;
    const activityStaffNamesFilter = useMemo(() => {
        if (isUserFiltered) return null;
        if (selectedRoleKey === 'telecaller') return TELECALLER_NAMES;
        if (selectedRoleKey === 'counsellor') return COUNSELLOR_NAMES;
        return null;
    }, [isUserFiltered, selectedRoleKey]);

    const handlePeriodChange = (period: PeriodOption) => {
        setDatePeriod(period);
        if (period === 'Custom') {
            const today = moment().startOf('day').toDate();
            updateState({
                from_date: state.from_date || today,
                to_date: state.to_date || today,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        updateState({ from_date: from, to_date: to });
    };

    const clearPeriodFilter = () => {
        setDatePeriod('All');
        updateState({ from_date: null, to_date: null });
    };

    const clearUserFilter = () => {
        updateState({ userFilter: ALL_USERS_OPTION, currentPage: 1 });
    };

    const clearRoleFilter = () => {
        updateState({
            roleFilter: ALL_ROLES_OPTION,
            userFilter: ALL_USERS_OPTION,
            userOptions: userOptionsForRole('all'),
            currentPage: 1,
        });
    };

    const handleRoleChange = (opt: UserOption | null) => {
        const nextRole = opt ?? ALL_ROLES_OPTION;
        const nextUserOptions = userOptionsForRole(nextRole.value);
        const currentUserStillValid = nextUserOptions.some((u) => u.value === state.userFilter.value);
        updateState({
            roleFilter: nextRole,
            userOptions: nextUserOptions,
            userFilter: currentUserStillValid ? state.userFilter : ALL_USERS_OPTION,
            currentPage: 1,
        });
    };

    const clearAllFilters = () => {
        clearPeriodFilter();
        clearRoleFilter();
    };

    return (
        <div className="main-page">
            {/* PAGE HEADER */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-2">
                        <img src="\assets\images\tele-dash.png" alt="Admin Dashboard" className="w-20 h-20 rounded-2xl" />
                        <div>
                            <h1 className="page-title">Admin Dashboard</h1>
                            <p className="page-subtitle">Admissions Overview · AY 2027–28</p>
                        </div>
                        {/* E:\Rep Dev Projects\repute-projects\kahecrm-fr\public\assets\images\adm-dash.jpeg */}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            type="button"
                            onClick={() => updateState({ isOpenAddContact: true })}
                            className="btn-action-solid"
                        >
                            <Plus />
                            <span>Add Contact</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push('/contacts/bulk_import')}
                            className="btn-action-outline"
                        >
                            <FileSpreadsheet />
                            <span>Import Contacts</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push('/contacts/assign_contact')}
                            className="btn-action-outline"
                        >
                            <UserCheck />
                            <span>Assign Contacts</span>
                        </button>
                    </div>
                </div>

                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    {/* Period filter */}
                    <div className="contacts-category-tabs">
                        {PERIOD_OPTIONS.map((period) => (
                            <button
                                key={period}
                                type="button"
                                onClick={() => handlePeriodChange(period)}
                                className={`contacts-category-tab ${datePeriod === period ? 'is-active' : ''}`}
                            >
                                {period === 'Custom' && <Calendar />}
                                <span>{period}</span>
                            </button>
                        ))}
                    </div>

                    {/* Role + User filters */}
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="w-52">
                            <CustomSelect
                                options={ROLE_OPTIONS}
                                value={state.roleFilter}
                                onChange={handleRoleChange}
                                placeholder="All Roles"
                                isClearable={false}
                                isSearchable={false}
                                bgColor="#ffffff"
                                size="lg"
                                rounded="2xl"
                            />
                        </div>
                        <div className="w-64">
                            <CustomSelect
                                options={state.userOptions}
                                value={state.userFilter}
                                onChange={(opt) =>
                                    updateState({
                                        userFilter: opt
                                            ? { value: opt.value, label: opt.label }
                                            : ALL_USERS_OPTION,
                                        currentPage: 1,
                                    })
                                }
                                placeholder="All Users"
                                isClearable={false}
                                isSearchable
                                bgColor="#ffffff"
                                size="lg"
                                rounded="2xl"
                            />
                        </div>
                    </div>
                </div>

                {/* Custom date range — single pill: start to end */}
                {datePeriod === 'Custom' && (
                    <div className="inline-flex items-center gap-3 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 shadow-sm">
                        <DatePicker
                            selected={state.from_date}
                            onChange={(date: Date | null) =>
                                updateState({
                                    from_date: date,
                                    to_date: state.to_date && date && moment(state.to_date).isBefore(date) ? date : state.to_date,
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
                        <span className="font-inter text-sm font-medium text-gray-400">to</span>
                        <DatePicker
                            selected={state.to_date}
                            onChange={(date: Date | null) => updateState({ to_date: date })}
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
                            onClick={clearPeriodFilter}
                            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                            aria-label="Clear custom dates"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {hasActiveFilters && (
                    <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                        <div className="contacts-filters__active !border-t-0 !pt-0">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            {datePeriod !== 'All' && (
                                <span className="filter-chip">
                                    {datePeriod === 'Custom'
                                        ? `Custom: ${state.from_date
                                            ? moment(state.from_date).format('DD/MM/YYYY')
                                            : '…'
                                        } – ${state.to_date
                                            ? moment(state.to_date).format('DD/MM/YYYY')
                                            : '…'
                                        }`
                                        : `Period: ${datePeriod}`}
                                    <button type="button" onClick={clearPeriodFilter}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {isRoleFiltered && (
                                <span className="filter-chip">
                                    Role: {state.roleFilter.label}
                                    <button type="button" onClick={clearRoleFilter}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            {isUserFiltered && (
                                <span className="filter-chip">
                                    User: {state.userFilter.label}
                                    <button type="button" onClick={clearUserFilter}>
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            <button
                                type="button"
                                className="contacts-filters__clear"
                                onClick={clearAllFilters}
                            >
                                Clear all
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <OverviewStatCards
                title="Contacts Overview"
                className='rounded-2xl'
                count={4}
                selectedCard={selectedStatCard}
                onCardClick={(card) => {
                    const cardId = String(card.id);
                    if (cardId === 'total_contacts') {
                        router.push('/contacts/all_contacts');
                    } else if (cardId === 'assigned') {
                        router.push({
                            pathname: '/contacts/assign_contact',
                            query: { outreach: 'Interested' },
                        });
                    } else if (cardId === 'not_contacted') {
                        router.push({
                            pathname: '/contacts/all_contacts',
                            query: { outreach: 'Not Contacted' },
                        });
                    } else if (cardId === 'calls_logged') {
                        router.push({
                            pathname: '/contacts/all_contacts',
                            query: { outreach: 'Contacted' },
                        });
                    } else {
                        router.push('/contacts/all_contacts');
                    }
                }}
                cards={[
                    {
                        id: 'total_contacts',
                        title: 'Total Contacts',
                        value: dashboardData.overview.total_contacts,
                        subtitle: isUserFiltered
                            ? `Contacts for ${state.userFilter.label}`
                            : 'All student records in AY 2027–28',
                        icon: <Users className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'assigned',
                        title: 'Assigned Contacts',
                        value: dashboardData.overview.assigned,
                        subtitle: dashboardData.overview.assignedSubtitle,
                        icon: <UserCheck className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'not_contacted',
                        title: 'Not Contacted Yet',
                        value: dashboardData.overview.not_contacted,
                        subtitle: dashboardData.overview.notContactedSubtitle,
                        valueClassName: 'text-[#EA580C]',
                        icon: <UserX className="h-8 w-8" strokeWidth={1.5} />,
                    },
                    {
                        id: 'calls_logged',
                        title: 'Total Calls Logged',
                        value: dashboardData.overview.calls_logged,
                        subtitle: dashboardData.overview.callsSubtitle,
                        valueClassName: 'text-dgreen',
                        icon: <PhoneCall className="h-8 w-8" strokeWidth={1.5} />,
                    },
                ]}
            />

            {/* ============================================================== */}
            {/* ADMISSIONS CONTACTS TABLE SECTION (When Stat Card is Clicked) */}
            {/* ============================================================== */}
            {selectedStatCard && (
                <div className="transition-all duration-300">
                    <AdmissionsContactsTable
                        activeCategory={selectedStatCard}
                        categoryTitle={
                            selectedStatCard === 'total_contacts'
                                ? 'Total Contacts'
                                : selectedStatCard === 'assigned'
                                    ? 'Assigned Contacts'
                                    : selectedStatCard === 'not_contacted'
                                        ? 'Not Contacted Yet'
                                        : selectedStatCard === 'calls_logged'
                                            ? 'Total Calls Logged'
                                            : 'Contacts'
                        }
                        onResetCategory={() => setSelectedStatCard('total_contacts')}
                        onClose={() => setSelectedStatCard(null)}
                    />
                </div>
            )}

            {/* ============================================================== */}
            {/* DAILY OPERATIONS */}
            {/* ============================================================== */}
            {(showTelecallerSections || showCounsellorSections) && (
                <div className="space-y-4">
                    <h2 className="section-title">Daily Operations</h2>

                    <div
                        className={`grid grid-cols-1 items-stretch gap-4 lg:gap-5 ${showTelecallerSections && showCounsellorSections ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
                            }`}
                    >
                        {showTelecallerSections &&
                            (todayWorkView === 'chart' ? (
                                <PillBarChart
                                    title="Today's Work"
                                    subtitle="Immediate outreach & assignment tasks"
                                    items={dashboardData.todayWork}
                                />
                            ) : (
                                <RecentActivity
                                    title="Today's Work"
                                    subtitle="Immediate outreach & assignment tasks"
                                    actionText="View Follow-ups"
                                    actionUrl="/admin/telecaller/follow_ups"
                                    headerRight={
                                        <ChartTableToggle
                                            viewMode={todayWorkView}
                                            onChange={setTodayWorkView}
                                        />
                                    }
                                    items={[
                                        {
                                            id: 'unassigned',
                                            title: 'Unassigned Contacts',
                                            description: 'New or imported contacts awaiting first owner',
                                            value: dashboardData.todayWork[0]?.value ?? 0,
                                            linkUrl: '/contacts/assign_contact',
                                        },
                                        {
                                            id: 'overdue',
                                            title: 'Overdue Follow-ups',
                                            description: 'Scheduled callbacks missed past target date',
                                            value: dashboardData.todayWork[1]?.value ?? 0,
                                            valueClassName: 'text-[#B91C1C]',
                                            linkUrl: '/admin/telecaller/follow_ups',
                                        },
                                        {
                                            id: 'due_today',
                                            title: 'Follow-ups Due Today',
                                            description: 'Callbacks scheduled for completion today',
                                            value: dashboardData.todayWork[2]?.value ?? 0,
                                            valueClassName: 'text-[#92400E]',
                                            linkUrl: '/admin/telecaller/follow_ups',
                                        },
                                    ]}
                                />
                            ))}

                        {showCounsellorSections &&
                            (counsellingSummaryView === 'chart' ? (
                                <PillBarChart
                                    title="Counselling Summary"
                                    subtitle="Guidance queue & scheduled sessions"
                                    items={dashboardData.counselling}
                                />
                            ) : (
                                <RecentActivity
                                    title="Counselling Summary"
                                    subtitle="Guidance queue & scheduled sessions"
                                    actionText="Open Counselling"
                                    actionUrl="/counsellor/queue"
                                    headerRight={
                                        <ChartTableToggle
                                            viewMode={counsellingSummaryView}
                                            onChange={setCounsellingSummaryView}
                                        />
                                    }
                                    items={[
                                        {
                                            id: 'pending_counselling',
                                            title: 'Pending Counselling',
                                            description: 'Referred students awaiting or in guidance',
                                            value: dashboardData.counselling[0]?.value ?? 0,
                                            valueClassName: 'text-[#92400E]',
                                            linkUrl: '/counsellor/queue',
                                        },
                                        {
                                            id: 'today_appointments',
                                            title: "Today's Appointments",
                                            description: 'Campus, video, and phone sessions today',
                                            value: dashboardData.counselling[1]?.value ?? 0,
                                            valueClassName: 'text-dgreen',
                                            linkUrl: '/counsellor/queue',
                                        },
                                        {
                                            id: 'completed_counselling',
                                            title: 'Completed Counselling',
                                            description: 'Sessions finished with guidance notes logged',
                                            value: dashboardData.counselling[2]?.value ?? 0,
                                            linkUrl: '/counsellor/queue',
                                        },
                                    ]}
                                />
                            ))}
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* TEAM PERFORMANCE */}
            {/* ============================================================== */}
            {((showTelecallerSections && dashboardData.telecallers.length > 0) ||
                (showCounsellorSections && dashboardData.counsellors.length > 0)) && (
                    <div className="space-y-4">
                        <div>
                            <h2 className="section-title">Team Performance</h2>
                            <p className="page-subtitle">
                                Individual workload, outreach volume, and follow-up discipline.
                            </p>
                        </div>

                        <div className="space-y-4 lg:space-y-5">
                            {showTelecallerSections &&
                                dashboardData.telecallers.length > 0 &&
                                (telecallerView === 'chart' ? (
                                    <ComboActivityChart
                                        title="Telecaller Team Activity"
                                        subtitle="Assigned contacts, calls completed, conversions, and overdue follow-ups"
                                        categories={telecallerCategories}
                                        xAxisTitle="Telecaller"
                                        yAxisTitle="Contacts / Calls"
                                        series={telecallerSeries}
                                    />
                                ) : (
                                    <TelecallerTeamActivity
                                        title="Telecaller Team Activity"
                                        description="Click any telecaller to view their assigned contacts"
                                        actionText="Manage Workload"
                                        actionUrl="/contacts/assign_contact"
                                        nameColumnLabel="Telecaller"
                                        headerRight={
                                            <ChartTableToggle
                                                viewMode={telecallerView}
                                                onChange={setTelecallerView}
                                            />
                                        }
                                        columns={[
                                            { key: 'assigned', label: 'Assigned Contacts', align: 'center' },
                                            { key: 'callsCompleted', label: 'Calls Completed', align: 'center' },
                                            { key: 'interested', label: 'Interested / Applied', align: 'center' },
                                            { key: 'overdue', label: 'Overdue Follow-ups', align: 'center' },
                                        ]}
                                        members={dashboardData.telecallers}
                                    />
                                ))}

                            {showCounsellorSections &&
                                dashboardData.counsellors.length > 0 &&
                                (counsellorView === 'chart' ? (
                                    <ComboActivityChart
                                        title="Counsellor Call Activity"
                                        subtitle="Calls made, students contacted, pending follow-ups, and completed counselling"
                                        categories={counsellorCategories}
                                        xAxisTitle="Counsellor"
                                        yAxisTitle="Sessions / Calls"
                                        barStyle="pill"
                                        series={counsellorSeries}
                                    />
                                ) : (
                                    <TelecallerTeamActivity
                                        title="Counsellor Call Activity"
                                        description="Click a counsellor to filter the call log below"
                                        actionText="View Counselling Queue"
                                        actionUrl="/counsellor/queue"
                                        nameColumnLabel="Counsellor"
                                        headerRight={
                                            <ChartTableToggle
                                                viewMode={counsellorView}
                                                onChange={setCounsellorView}
                                            />
                                        }
                                        columns={[
                                            { key: 'callsMade', label: 'Calls Made', align: 'center' },
                                            { key: 'studentsContacted', label: 'Students Contacted', align: 'center' },
                                            { key: 'pendingFollowUps', label: 'Pending Follow-ups', align: 'center' },
                                            { key: 'completed', label: 'Completed Counselling', align: 'center' },
                                        ]}
                                        members={dashboardData.counsellors}
                                    />
                                ))}
                        </div>
                    </div>
                )}







            {/* ============================================================== */}
            {/* COUNSELLOR CALL LOG / RECENT TEAM UPDATES */}
            {/* ============================================================== */}
            <DashboardActivityPanel
                staffNameFilter={activityStaffFilter}
                staffNamesFilter={activityStaffNamesFilter}
                hideCallLog={hideCounsellorCallLog}
            />

            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => updateState({ isOpenAddContact: false })}
            />

            <Modal
                open={state.isOpenTaskView}
                addHeader={'Task Details'}
                close={() => updateState({ isOpenTaskView: false, taskDetails: null })}
                renderComponent={() => <TaskCard task={state.taskDetails} conversationList={state.conversationList} btn={false} />}
            />
        </div>
    );
}

export default PrivateRouter(DashboardCustomTabs);


