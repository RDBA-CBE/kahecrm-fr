import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import OverviewStatCards from '@/components/KAHE/OverviewStatCards';
import { ChartTableToggle, ComboActivityChart, PillBarChart } from '@/components/KAHE/DashboardCharts';
import AdmissionsContactsTable from '@/components/KAHE/AdmissionsContactsTable';
import TelecallerTeamActivity from '@/components/KAHE/TelecallerTeamActivity';
import RecentActivity from '@/components/KAHE/RecentActivity';
import DashboardActivityPanel from '@/components/KAHE/DashboardActivityPanel';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import { Calendar, UserCheck, Plus, FileSpreadsheet, X } from 'lucide-react';
import Models from '@/imports/models.import';
import moment from 'moment';
import { useSelector } from 'react-redux';
import { IRootState } from '@/store';
import Modal from '@/common_component/modal';
import TaskCard from '@/components/TaskCard';
import useDebounce from '@/common_component/useDebounce';
import DatePicker from 'react-datepicker';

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

const formatRangeDate = (date: Date | null) => (date ? moment(date).format('DD / MM / YYYY') : 'DD / MM / YYYY');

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

export default function DashboardCustomTabs() {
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
        userId: null,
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
    }, [debouncedSearch, state.from_date, state.to_date, state.userId]);

    const bodyData = () => {
        let body: any = {};

        const userString = localStorage.getItem('crmUser');
        const user = userString ? JSON.parse(userString) : null;

        if (user) {
            body.userId = user?.id;
        }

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

    const clearCustomDates = () => {
        setDatePeriod('All');
        updateState({ from_date: null, to_date: null });
    };

    return (
        <div className="main-page">
            {/* PAGE HEADER */}
            <div className="flex flex-col gap-4">
                <div>
                    <h1 className="page-title">Admin Dashboard</h1>
                    <p className="page-subtitle">Admissions Overview · AY 2026–27</p>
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

                    {/* Actions — common btn-action classes */}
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
                            dateFormat="dd / MM / yyyy"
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
                            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
                            aria-label="Clear custom dates"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                )}

                {datePeriod !== 'All' && (
                    <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                        <div className="contacts-filters__active !border-t-0 !pt-0">
                            <span className="contacts-filters__active-label">Active filters:</span>
                            <span className="filter-chip">
                                {datePeriod === 'Custom'
                                    ? `Custom: ${
                                          state.from_date
                                              ? moment(state.from_date).format('DD / MM / YYYY')
                                              : '…'
                                      } – ${
                                          state.to_date
                                              ? moment(state.to_date).format('DD / MM / YYYY')
                                              : '…'
                                      }`
                                    : `Period: ${datePeriod}`}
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
                            query: { outreach: 'Newly Assigned (Today)' },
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
                        value: state.counts?.total_contacts > 0 ? state.counts.total_contacts : 32,
                        subtitle: 'All student records in AY 2026–27',
                    },
                    {
                        id: 'assigned',
                        title: 'Assigned Contacts',
                        value: 27,
                        subtitle: 'Allocated across 3 telecallers',
                    },
                    {
                        id: 'not_contacted',
                        title: 'Not Contacted Yet',
                        value: 7,
                        subtitle: 'Awaiting initial outreach call',
                        valueClassName: 'text-[#EA580C]',
                    },
                    {
                        id: 'calls_logged',
                        title: 'Total Calls Logged',
                        value: 54,
                        subtitle: '25 contacts reached by team',
                        valueClassName: 'text-dgreen',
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
            <div className="space-y-4">
                <h2 className="section-title">Daily Operations</h2>

                <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 lg:gap-5">
                    {todayWorkView === 'chart' ? (
                        <PillBarChart
                            title="Today's Work"
                            subtitle="Immediate outreach & assignment tasks"
                            rightSlot={
                                <div className="flex shrink-0 items-center gap-3">
                                    <ChartTableToggle
                                        viewMode={todayWorkView}
                                        onChange={setTodayWorkView}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => router.push('/admin/telecaller/follow_ups')}
                                        className="shrink-0 text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                                    >
                                        View Follow-ups
                                    </button>
                                </div>
                            }
                            items={[
                                { label: 'Unassigned', value: 5, striped: true },
                                { label: 'Overdue', value: 3, striped: true },
                                { label: 'Due Today', value: 5 },
                            ]}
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
                                    value: 5,
                                    linkUrl: '/contacts/assign_contact',
                                },
                                {
                                    id: 'overdue',
                                    title: 'Overdue Follow-ups',
                                    description: 'Scheduled callbacks missed past target date',
                                    value: 3,
                                    valueClassName: 'text-[#B91C1C]',
                                    linkUrl: '/admin/telecaller/follow_ups',
                                },
                                {
                                    id: 'due_today',
                                    title: 'Follow-ups Due Today',
                                    description: 'Callbacks scheduled for completion today',
                                    value: 5,
                                    valueClassName: 'text-[#92400E]',
                                    linkUrl: '/admin/telecaller/follow_ups',
                                },
                            ]}
                        />
                    )}

                    {counsellingSummaryView === 'chart' ? (
                        <PillBarChart
                            title="Counselling Summary"
                            subtitle="Guidance queue & scheduled sessions"
                            rightSlot={
                                <div className="flex shrink-0 items-center gap-3">
                                    <ChartTableToggle
                                        viewMode={counsellingSummaryView}
                                        onChange={setCounsellingSummaryView}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => router.push('/admin/counsellor/queue')}
                                        className="shrink-0 text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                                    >
                                        Open Counselling
                                    </button>
                                </div>
                            }
                            items={[
                                { label: 'Pending', value: 5 },
                                { label: 'Today Appts', value: 3, striped: true },
                                { label: 'Completed', value: 8 },
                            ]}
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
                                    value: 5,
                                    valueClassName: 'text-[#92400E]',
                                    linkUrl: '/counsellor/queue',
                                },
                                {
                                    id: 'today_appointments',
                                    title: "Today's Appointments",
                                    description: 'Campus, video, and phone sessions today',
                                    value: 3,
                                    valueClassName: 'text-dgreen',
                                    linkUrl: '/counsellor/queue',
                                },
                                {
                                    id: 'completed_counselling',
                                    title: 'Completed Counselling',
                                    description: 'Sessions finished with guidance notes logged',
                                    value: 8,
                                    linkUrl: '/counsellor/queue',
                                },
                            ]}
                        />
                    )}
                </div>
            </div>

            {/* ============================================================== */}
            {/* TEAM PERFORMANCE */}
            {/* ============================================================== */}
            <div className="space-y-4">
                <div>
                    <h2 className="section-title">Team Performance</h2>
                    <p className="page-subtitle">
                        Individual workload, outreach volume, and follow-up discipline.
                    </p>
                </div>

                <div className="space-y-4 lg:space-y-5">
                    {telecallerView === 'chart' ? (
                        <ComboActivityChart
                            title="Telecaller Team Activity"
                            subtitle="Assigned contacts, calls completed, conversions, and overdue follow-ups"
                            categories={['Priya Nair', 'Arunachalam S.', 'Deepika M.']}
                            xAxisTitle="Telecaller"
                            yAxisTitle="Contacts / Calls"
                            rightSlot={
                                <div className="flex shrink-0 items-center gap-3">
                                    <ChartTableToggle
                                        viewMode={telecallerView}
                                        onChange={setTelecallerView}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => router.push('/contacts/assign_contact')}
                                        className="shrink-0 text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                                    >
                                        Manage Workload
                                    </button>
                                </div>
                            }
                            series={[
                                { name: 'Assigned Contacts', type: 'line', data: [13, 8, 6], color: '#39854a' },
                                { name: 'Calls Completed', type: 'line', data: [24, 18, 12], color: '#1b5e3a' },
                                { name: 'Interested / Applied', type: 'line', data: [10, 6, 4], color: '#0ea5e9' },
                                { name: 'Overdue Follow-ups', type: 'line', data: [1, 2, 0], color: '#dc2626' },
                            ]}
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
                            members={[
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
                            ]}
                        />
                    )}

                    {counsellorView === 'chart' ? (
                        <ComboActivityChart
                            title="Counsellor Call Activity"
                            subtitle="Calls made, students contacted, pending follow-ups, and completed counselling"
                            categories={['Prof. Rajesh Kumar', 'Dr. Meenakshi V.']}
                            xAxisTitle="Counsellor"
                            yAxisTitle="Sessions / Calls"
                            rightSlot={
                                <div className="flex shrink-0 items-center gap-3">
                                    <ChartTableToggle
                                        viewMode={counsellorView}
                                        onChange={setCounsellorView}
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
                                { name: 'Calls Made', type: 'line', data: [4, 2], color: '#1b5e3a' },
                                { name: 'Students Contacted', type: 'line', data: [4, 2], color: '#39854a' },
                                { name: 'Pending Follow-ups', type: 'line', data: [3, 1], color: '#d97706' },
                                { name: 'Completed Counselling', type: 'line', data: [4, 4], color: '#0ea5e9' },
                            ]}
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
                            members={[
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
                            ]}
                        />
                    )}
                </div>
            </div>







            {/* ============================================================== */}
            {/* COUNSELLOR CALL LOG / RECENT TEAM UPDATES */}
            {/* ============================================================== */}
            <DashboardActivityPanel />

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


