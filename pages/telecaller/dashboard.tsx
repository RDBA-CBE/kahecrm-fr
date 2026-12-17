import React, { useMemo, useState } from 'react';
import { PrivateRouter } from '@/utils/imports.utils';
import Head from 'next/head';
import { useRouter } from 'next/router';
import moment from 'moment';
import DatePicker from 'react-datepicker';
import { Calendar, Clock, HandHeart, MoreHorizontal, Phone, Plus, UserX, Users, X } from 'lucide-react';
import AddStudentContactModal from '@/components/KAHE/AddStudentContactModal';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import TelecallerTeamActivity from '@/components/KAHE/TelecallerTeamActivity';
import {
    ChartTableToggle,
    ComboActivityChart,
    TelecallerDashboardCharts,
} from '@/components/KAHE/DashboardCharts';
import { formatDisplayDate, useSetState } from '@/utils/functions.utils';

const PERIOD_OPTIONS = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'] as const;
type PeriodOption = (typeof PERIOD_OPTIONS)[number];

const CURRENT_TELECALLER = 'Priya Nair';

type DeskContact = {
    id: string;
    studentName: string;
    recordNumber: string;
    course: string;
    institution: string;
    mobile: string;
    city: string;
    assignedTime?: string;
    assignedDate?: string;
    status: string;
    stage?: string;
    followUpStatus?: 'Overdue' | 'Due Today' | 'Upcoming' | 'Completed';
    nextAction?: string;
    note?: string;
    callbackAt?: string;
};

const NEW_ASSIGNED_TODAY: DeskContact[] = [
    {
        id: 'n1',
        studentName: 'Sabarish Narasimhan',
        recordNumber: 'REC-2026-00122',
        course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        mobile: '94432 88519',
        city: 'Tiruppur',
        assignedTime: '09:40 AM',
        status: 'Not Contacted',
        stage: 'New',
    },
    {
        id: 'n2',
        studentName: 'Divya Lakshmi',
        recordNumber: 'REC-2026-00131',
        course: 'B.Sc Chemistry',
        institution: 'KAHE',
        mobile: '90011 22334',
        city: 'Salem',
        assignedTime: '10:15 AM',
        status: 'Not Contacted',
        stage: 'New',
    },
    {
        id: 'n3',
        studentName: 'Kumar Venkatesh',
        recordNumber: 'REC-2026-00118',
        course: 'MBA Finance & Analytics',
        institution: 'KAHE',
        mobile: '90037 64812',
        city: 'Coimbatore',
        assignedTime: '11:05 AM',
        status: 'Contacted',
        stage: 'Contacted',
    },
];

const SCHEDULED_FOLLOWUPS: DeskContact[] = [
    {
        id: 'f1',
        studentName: 'Rakshitha Mohan',
        recordNumber: 'REC-2026-00113',
        course: 'B.Tech. Information Technology',
        institution: 'KCE',
        mobile: '93601 77420',
        city: 'Udumalpet',
        status: 'Busy',
        stage: 'Interested',
        followUpStatus: 'Overdue',
        nextAction: 'Overdue callback: confirm Pollachi campus visit slot',
        assignedDate: '2026-12-07',
    },
    {
        id: 'f2',
        studentName: 'Vasanth Raj',
        recordNumber: 'REC-2026-00119',
        course: 'B.E. Computer Science & Engineering',
        institution: 'KCE',
        mobile: '98421 98831',
        city: 'Tiruppur',
        status: 'Callback',
        stage: 'Contacted',
        followUpStatus: 'Due Today',
        nextAction: 'Share KCE CSE fee structure & hostel brochure',
        assignedDate: moment().format('YYYY-MM-DD'),
    },
    {
        id: 'f3',
        studentName: 'Meenakshi Sundaram',
        recordNumber: 'REC-2026-00125',
        course: 'B.Pharm',
        institution: 'KCP',
        mobile: '97890 11223',
        city: 'Erode',
        status: 'Interested',
        stage: 'Interested',
        followUpStatus: 'Due Today',
        nextAction: 'Confirm scholarship document checklist with parent',
        assignedDate: moment().format('YYYY-MM-DD'),
    },
    {
        id: 'f4',
        studentName: 'Arjun Krishnan',
        recordNumber: 'REC-2026-00128',
        course: 'B.E. ECE',
        institution: 'KIT',
        mobile: '96291 55020',
        city: 'Coimbatore',
        status: 'No Answer',
        stage: 'Contacted',
        followUpStatus: 'Due Today',
        nextAction: 'Retry alternate number after 6 PM',
        assignedDate: moment().format('YYYY-MM-DD'),
    },
];

const UPCOMING_CALLBACKS: DeskContact[] = [
    {
        id: 'u1',
        studentName: 'Harishankar Balasubramanian',
        recordNumber: 'REC-2026-00101',
        course: 'B.E. CSE',
        institution: 'KCE',
        mobile: '98421 98210',
        city: 'Coimbatore',
        stage: 'Counselling',
        callbackAt: '2026-12-08 · 11:00 AM',
        note: 'Campus counselling appointment today at 11:00 AM',
        status: 'Counselling',
    },
    {
        id: 'u2',
        studentName: 'Nandhini Selvaraj',
        recordNumber: 'REC-2026-00102',
        course: 'Pharm.D',
        institution: 'KCP',
        mobile: '97894 22109',
        city: 'Pollachi',
        stage: 'Contacted',
        callbackAt: '2026-12-08 · 04:00 PM',
        note: 'Call back today after parent discussion on hostel',
        status: 'Contacted',
    },
    {
        id: 'u3',
        studentName: 'Sneha Parameswaran',
        recordNumber: 'REC-2026-00106',
        course: 'MCA',
        institution: 'KAHE',
        mobile: '90012 33445',
        city: 'Salem',
        stage: 'Interested',
        callbackAt: '2026-12-09 · 10:30 AM',
        note: 'Share MCA syllabus & fee structure PDF',
        status: 'Interested',
    },
    {
        id: 'u4',
        studentName: 'Praveen Kumar',
        recordNumber: 'REC-2026-00103',
        course: 'MBA Finance & Analytics',
        institution: 'KAHE',
        mobile: '90037 64001',
        city: 'Tiruppur',
        stage: 'Interested',
        callbackAt: '2026-12-10 · 02:30 PM',
        note: 'TANCET score review & specialization counselling',
        status: 'Interested',
    },
];

const EARLIER_ASSIGNED: DeskContact[] = [
    {
        id: 'e1',
        studentName: 'Rakshitha Mohan',
        recordNumber: 'REC-2026-00113',
        course: 'B.Tech. Information Technology',
        institution: 'KCE',
        mobile: '93601 77420',
        city: 'Udumalpet',
        assignedDate: '2026-12-07',
        stage: 'Interested',
        status: 'Busy',
        note: 'Overdue callback: confirm Pollachi campus visit slot',
    },
    {
        id: 'e2',
        studentName: 'Karthik Subramanian',
        recordNumber: 'REC-2026-00088',
        course: 'MBA Finance & Analytics',
        institution: 'KAHE',
        mobile: '98421 98211',
        city: 'Coimbatore',
        assignedDate: '2026-12-06',
        stage: 'Interested',
        status: 'Interested',
        note: 'TANCET score review & MBA specialization counselling',
    },
    {
        id: 'e3',
        studentName: 'Anitha R.',
        recordNumber: 'REC-2026-00141',
        course: 'B.Com',
        institution: 'KAHE',
        mobile: '97890 01122',
        city: 'Coimbatore',
        assignedDate: '2026-12-05',
        stage: 'Contacted',
        status: 'Busy',
        note: 'Parent requested weekend callback on fee slab',
    },
    {
        id: 'e4',
        studentName: 'Pavithra M.',
        recordNumber: 'REC-2026-00152',
        course: 'B.Tech AI',
        institution: 'KIT',
        mobile: '90033 44556',
        city: 'Tiruppur',
        assignedDate: '2026-12-05',
        stage: 'Applied',
        status: 'Applied',
        note: 'Document checklist shared; await upload confirmation',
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

const formatRangeDate = (date: Date | null) =>
    date ? moment(date).format('DD/MM/YYYY') : 'DD/MM/YYYY';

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

const outreachBadgeClass = (status: string) => {
    const key = status.toLowerCase();
    if (key === 'contacted' || key === 'interested' || key === 'applied') return 'badge-soft-green';
    if (key === 'not contacted') return 'badge-soft-warning';
    return 'lead-source-badge';
};

const followUpBadgeClass = (status?: string) => {
    const key = String(status || '').toLowerCase();
    if (key === 'overdue') return 'badge-soft-danger';
    if (key === 'due today') return 'badge-soft-warning';
    if (key === 'completed') return 'badge-soft-green';
    if (key === 'upcoming') return 'badge-stage-warning badge-stage-warning--compact';
    return 'bg-gray-100 text-secondary';
};

const stageBadgeClass = (stage?: string) => {
    const key = String(stage || '').toLowerCase();
    if (key === 'interested' || key === 'applied' || key === 'admitted') return 'badge-soft-green';
    if (key === 'counselling') return 'badge-stage-warning badge-stage-warning--compact';
    return 'lead-source-badge';
};

const toSidebar = (row: DeskContact): ContactDetailData => ({
    id: row.id,
    studentName: row.studentName,
    recordNumber: row.recordNumber,
    statusBadge: row.stage || row.status,
    mobile: row.mobile,
    city: row.city,
    institution: row.institution,
    course: row.course,
    owner: CURRENT_TELECALLER,
    assignedOwner: CURRENT_TELECALLER,
    followUpOwner: CURRENT_TELECALLER,
    nextAction: row.nextAction || row.note,
    academicYear: 'AY 2026–27',
});

function TelecallerDashboard() {
    const router = useRouter();
    const [datePeriod, setDatePeriod] = useState<PeriodOption>('All');
    const [telecallerView, setTelecallerView] = useState<'chart' | 'table'>('chart');
    const [state, setState] = useSetState({
        from_date: null as Date | null,
        to_date: null as Date | null,
        isOpenAddContact: false,
        isOpenCallUpdate: false,
        isOpenViewDetails: false,
        isOpenUpdateStage: false,
        openRowMenuId: null as string | null,
        actionRow: null as DeskContact | null,
    });

    const stats = useMemo(
        () => [
            {
                id: 'contacts',
                title: 'My Contacts',
                value: 13,
                subtitle: `Assigned to ${CURRENT_TELECALLER}`,
                icon: <Users className="h-8 w-8" strokeWidth={1.5} />,
            },
            {
                id: 'new',
                title: 'New / Not Contacted',
                value: 2,
                subtitle: 'Awaiting first outreach call',
                icon: <UserX className="h-8 w-8" strokeWidth={1.5} />,
            },
            {
                id: 'followups',
                title: 'Follow-ups Due',
                value: 4,
                subtitle: 'Due today & overdue callbacks',
                icon: <Clock className="h-8 w-8" strokeWidth={1.5} />,
            },
            {
                id: 'interested',
                title: 'Interested Students',
                value: 8,
                subtitle: 'Interested or referred to counselling',
                icon: <HandHeart className="h-8 w-8" strokeWidth={1.5} />,
            },
        ],
        []
    );

    const handlePeriodChange = (period: PeriodOption) => {
        setDatePeriod(period);
        if (period === 'Custom') {
            const today = moment().startOf('day').toDate();
            setState({
                from_date: state.from_date || today,
                to_date: state.to_date || today,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        setState({ from_date: from, to_date: to });
    };

    const clearCustomDates = () => {
        setDatePeriod('All');
        setState({ from_date: null, to_date: null });
    };

    const openCall = (row: DeskContact) =>
        setState({ actionRow: row, isOpenCallUpdate: true, openRowMenuId: null });
    const openDetails = (row: DeskContact) =>
        setState({ actionRow: row, isOpenViewDetails: true, openRowMenuId: null });
    const openStage = (row: DeskContact) =>
        setState({ actionRow: row, isOpenUpdateStage: true, openRowMenuId: null });

    const RowActions = ({ row }: { row: DeskContact }) => {
        const menuOpen = state.openRowMenuId === row.id;
        return (
            <div className="relative flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="btn-sm-green" onClick={() => openCall(row)}>
                    <Phone className="h-3.5 w-3.5" />
                    <span>Call &amp; Update</span>
                </button>
                <button type="button" className="btn-sm-outline" onClick={() => openDetails(row)}>
                    <span>View Details</span>
                </button>
                <div className="relative">
                    <button
                        type="button"
                        className="btn-icon"
                        aria-label="More actions"
                        onClick={() => setState({ openRowMenuId: menuOpen ? null : row.id })}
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
                                    onClick={() => openStage(row)}
                                >
                                    <span>Update Stage</span>
                                </button>
                                <button
                                    type="button"
                                    className="btn-menu-item"
                                    onClick={() => openDetails(row)}
                                >
                                    <span>Open Profile</span>
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="main-page space-y-5">
            <Head>
                
                <title>Dashboard - Telecaller Desk</title>
            </Head>

            <div className="space-y-3">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3">
                        <img
                            src="/assets/images/tele-dash.png"
                            alt="Telecaller Dashboard"
                            className="h-20 w-20 shrink-0 rounded-2xl object-contain"
                        />
                        <div>
                            <h1 className="page-title">Telecaller Dashboard</h1>
                            <p className="page-subtitle">
                                {CURRENT_TELECALLER} · My Desk · AY 2026–27
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            className="btn-action-solid shrink-0 whitespace-nowrap"
                            onClick={() => setState({ isOpenAddContact: true })}
                        >
                            <Plus />
                            <span>Add Contact</span>
                        </button>
                        <button
                            type="button"
                            className="btn-action-outline shrink-0 whitespace-nowrap"
                            onClick={() => router.push('/telecaller/follow_ups')}
                        >
                            <span>Follow-ups</span>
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
                                className={`contacts-category-tab whitespace-nowrap ${datePeriod === period ? 'is-active' : ''}`}
                            >
                                {period === 'Custom' && <Calendar />}
                                <span>{period}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {datePeriod === 'Custom' && (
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
                    <span className="contacts-custom-range__sep">to</span>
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

            {datePeriod !== 'All' && (
                <div className="contacts-filters" style={{ backgroundColor: '#ffffff' }}>
                    <div className="contacts-filters__active !border-t-0 !pt-0">
                        <span className="contacts-filters__active-label">Active filters:</span>
                        <span className="filter-chip">
                            {datePeriod === 'Custom'
                                ? `Custom: ${
                                      state.from_date ? moment(state.from_date).format('DD/MM/YYYY') : '…'
                                  } – ${state.to_date ? moment(state.to_date).format('DD/MM/YYYY') : '…'}`
                                : `Period: ${datePeriod}`}
                            <button type="button" onClick={clearCustomDates}>
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                        <button type="button" className="contacts-filters__clear" onClick={clearCustomDates}>
                            Clear all
                        </button>
                    </div>
                </div>
            )}

            <div className="stat-grid">
                {stats.map((card) => (
                    <div key={card.id} className="stat-card rounded-2xl">
                        <div className="flex  gap-4">
                           
                            <div className="min-w-0 flex-1">
                                <span className="stat-card-title is-muted">{card.title}</span>
                                <div className="stat-card-value is-compact mt-1">{card.value}</div>
                                <p className="stat-card-subtitle m-0 mt-1">{card.subtitle}</p>
                            </div>

                            <div className="flex h-14 w-14 shrink-0  justify-center text-[#39854a] [&>svg]:h-8 [&>svg]:w-8">
                                {card.icon}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <TelecallerDashboardCharts
                myContacts={13}
                notContacted={2}
                followUpsDue={4}
                interested={8}
                institutionCounts={[
                    ...NEW_ASSIGNED_TODAY,
                    ...SCHEDULED_FOLLOWUPS,
                    ...UPCOMING_CALLBACKS,
                    ...EARLIER_ASSIGNED,
                ].reduce<Record<string, number>>((acc, item) => {
                    acc[item.institution] = (acc[item.institution] || 0) + 1;
                    return acc;
                }, {})}
                followUpBreakdown={{
                    overdue: SCHEDULED_FOLLOWUPS.filter((f) => f.followUpStatus === 'Overdue').length,
                    dueToday: SCHEDULED_FOLLOWUPS.filter((f) => f.followUpStatus === 'Due Today').length,
                    scheduled: UPCOMING_CALLBACKS.length,
                }}
            />

            {/* My Call Activity */}
            {telecallerView === 'chart' ? (
                <ComboActivityChart
                    title="My Call Activity"
                    subtitle={`${CURRENT_TELECALLER} · Monthly outreach volume, conversions, and overdue follow-ups`}
                    categories={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
                    xAxisTitle="Month"
                    yAxisTitle="Contacts / Calls"
                    rightSlot={
                        <div className="flex shrink-0 items-center gap-3">
                            <ChartTableToggle
                                viewMode={telecallerView}
                                onChange={setTelecallerView}
                            />
                            <button
                                type="button"
                                onClick={() => router.push('/telecaller/contacts')}
                                className="shrink-0 text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                            >
                                View Contacts
                            </button>
                        </div>
                    }
                    series={[
                        { name: 'Assigned Contacts', type: 'line', data: [2, 3, 2, 3, 2, 1], color: '#39854a' },
                        { name: 'Calls Completed', type: 'line', data: [4, 5, 4, 5, 4, 2], color: '#1b5e3a' },
                        { name: 'Interested / Applied', type: 'line', data: [2, 2, 1, 2, 2, 1], color: '#0ea5e9' },
                        { name: 'Overdue Follow-ups', type: 'line', data: [0, 0, 1, 0, 0, 0], color: '#dc2626' },
                    ]}
                />
            ) : (
                <TelecallerTeamActivity
                    title="My Call Activity"
                    description={`${CURRENT_TELECALLER} · Monthly workload, outreach volume, and follow-up discipline`}
                    actionText="View Contacts"
                    actionUrl="/telecaller/contacts"
                    nameColumnLabel="Month"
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
                            id: 'jul',
                            name: 'Jul 2026',
                            role: CURRENT_TELECALLER,
                            metrics: {
                                assigned: 2,
                                callsCompleted: 4,
                                interested: { value: 2, className: 'text-dgreen' },
                                overdue: { value: 0, className: 'text-gray-400' },
                            },
                        },
                        {
                            id: 'aug',
                            name: 'Aug 2026',
                            role: CURRENT_TELECALLER,
                            metrics: {
                                assigned: 3,
                                callsCompleted: 5,
                                interested: { value: 2, className: 'text-dgreen' },
                                overdue: { value: 0, className: 'text-gray-400' },
                            },
                        },
                        {
                            id: 'sep',
                            name: 'Sep 2026',
                            role: CURRENT_TELECALLER,
                            metrics: {
                                assigned: 2,
                                callsCompleted: 4,
                                interested: { value: 1, className: 'text-dgreen' },
                                overdue: { value: 1, className: 'text-[#B91C1C]' },
                            },
                        },
                        {
                            id: 'oct',
                            name: 'Oct 2026',
                            role: CURRENT_TELECALLER,
                            metrics: {
                                assigned: 3,
                                callsCompleted: 5,
                                interested: { value: 2, className: 'text-dgreen' },
                                overdue: { value: 0, className: 'text-gray-400' },
                            },
                        },
                        {
                            id: 'nov',
                            name: 'Nov 2026',
                            role: CURRENT_TELECALLER,
                            metrics: {
                                assigned: 2,
                                callsCompleted: 4,
                                interested: { value: 2, className: 'text-dgreen' },
                                overdue: { value: 0, className: 'text-gray-400' },
                            },
                        },
                        {
                            id: 'dec',
                            name: 'Dec 2026',
                            role: CURRENT_TELECALLER,
                            metrics: {
                                assigned: 1,
                                callsCompleted: 2,
                                interested: { value: 1, className: 'text-dgreen' },
                                overdue: { value: 0, className: 'text-gray-400' },
                            },
                        },
                    ]}
                />
            )}

            {/* New Contacts Assigned Today */}
            <div className="overview-panel ">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="section-title m-0">New Contacts Assigned Today</h2>
                        <p className="page-subtitle !mt-1">
                            <span className="font-semibold text-primary">3 Assigned Today</span>
                            <span className="detail-meta-sep">·</span>
                            <span className="font-semibold text-secondary">2 Not Yet Contacted</span>
                            <span className="detail-meta-sep">·</span>
                            <span className="font-semibold text-green">1 Contacted</span>
                        </p>
                    </div>
                    <button
                        type="button"
                        className="detail-action-link"
                        onClick={() => router.push('/telecaller/contacts')}
                    >
                        View All
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] border-collapse">
                        <thead>
                            <tr className="border-b border-gray-100 text-left">
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">Student</th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">Mobile</th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">City</th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">Assigned Time</th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">Status</th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 text-right font-semibold">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {NEW_ASSIGNED_TODAY.map((row) => (
                                <tr key={row.id} className="border-b border-gray-50 align-top">
                                    <td className="px-2 py-3">
                                        <div className="flex flex-col">
                                            <span className="body-text font-bold text-primary">
                                                {row.studentName}
                                            </span>
                                            <span className="body-sub-text text-secondary">
                                                {row.recordNumber} · {row.institution} · {row.course}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="body-text px-2 py-3 text-primary">{row.mobile}</td>
                                    <td className="body-text px-2 py-3 text-primary">{row.city}</td>
                                    <td className="body-text px-2 py-3 text-primary">{row.assignedTime}</td>
                                    <td className="px-2 py-3">
                                        <span
                                            className={`${outreachBadgeClass(row.status)} !py-0.5 !text-[11px] font-semibold`}
                                        >
                                            {row.status}
                                        </span>
                                    </td>
                                    <td className="px-2 py-3">
                                        <RowActions row={row} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Scheduled Follow-ups */}
            <div className="overview-panel">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h2 className="section-title m-0">Scheduled Follow-ups</h2>
                        <p className="page-subtitle !mt-1">Due today and overdue callbacks on your desk</p>
                    </div>
                    <button
                        type="button"
                        className="detail-action-link"
                        onClick={() => router.push('/telecaller/follow_ups')}
                    >
                        View All Follow-ups
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] border-collapse">
                        <thead>
                            <tr className="border-b border-gray-100 text-left">
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">Student</th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">
                                    Interested Course
                                </th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">
                                    Follow-up Status
                                </th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 font-semibold">Next Action</th>
                                <th className="detail-field-label !mt-0 px-2 py-2.5 text-right font-semibold">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {SCHEDULED_FOLLOWUPS.map((row) => (
                                <tr key={row.id} className="border-b border-gray-50 align-top">
                                    <td className="px-2 py-3">
                                        <div className="flex flex-col">
                                            <span className="body-text font-bold text-primary">
                                                {row.studentName}
                                            </span>
                                            <span className="body-sub-text text-secondary">{row.recordNumber}</span>
                                        </div>
                                    </td>
                                    <td className="px-2 py-3">
                                        <div className="flex flex-col">
                                            <span className="body-text font-semibold text-primary">
                                                {row.institution}
                                            </span>
                                            <span className="body-sub-text text-secondary">{row.course}</span>
                                        </div>
                                    </td>
                                    <td className="px-2 py-3">
                                        <span
                                            className={`${followUpBadgeClass(row.followUpStatus)} !py-0.5 !text-[11px] font-semibold`}
                                        >
                                            {row.followUpStatus}
                                        </span>
                                    </td>
                                    <td className="body-sub-text max-w-[240px] px-2 py-3 text-secondary">
                                        {row.nextAction}
                                    </td>
                                    <td className="px-2 py-3">
                                        <RowActions row={row} />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Bottom two columns */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="overview-panel !p-0 overflow-hidden">
                    <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
                        <h2 className="section-title m-0">Upcoming Callbacks</h2>
                        <span className="body-sub-text shrink-0 text-muted">
                            {UPCOMING_CALLBACKS.length} scheduled
                        </span>
                    </div>
                    <div className="divide-y divide-gray-100">
                        {UPCOMING_CALLBACKS.map((row) => (
                            <div
                                key={row.id}
                                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                            >
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="body-text font-bold text-primary">
                                            {row.studentName}
                                        </span>
                                        <span
                                            className={`${stageBadgeClass(row.stage)} !py-0.5 !text-[11px] font-semibold`}
                                        >
                                            {row.stage}
                                        </span>
                                    </div>
                                    <p className="body-sub-text m-0 mt-1 text-secondary">
                                        {formatDisplayDate(row.callbackAt)}
                                        <span className="detail-meta-sep">·</span>
                                        {row.note}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn-sm-green"
                                        onClick={() => openCall(row)}
                                    >
                                        <Phone className="h-3.5 w-3.5" />
                                        <span>Call &amp; Update</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-sm-outline"
                                        onClick={() => openDetails(row)}
                                    >
                                        <span>View Details</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="overview-panel !p-0 overflow-hidden">
                    <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
                        <h2 className="section-title m-0">Earlier Assigned Contacts</h2>
                        <span className="body-sub-text shrink-0 text-muted">Active ongoing pipeline</span>
                    </div>
                    <div className="divide-y divide-gray-100">
                        {EARLIER_ASSIGNED.map((row) => (
                            <div
                                key={row.id}
                                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                            >
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                        <span className="body-text font-bold text-primary">
                                            {row.studentName}
                                        </span>
                                        <span className="body-sub-text text-secondary">
                                            Assigned {formatDisplayDate(row.assignedDate)}
                                        </span>
                                    </div>
                                    <p className="body-sub-text m-0 mt-1 truncate text-secondary">
                                        {row.institution}
                                        <span className="detail-meta-sep">·</span>
                                        {row.course}
                                        {row.note ? (
                                            <>
                                                <span className="detail-meta-sep">·</span>
                                                {row.note}
                                            </>
                                        ) : null}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        className="btn-sm-green"
                                        onClick={() => openCall(row)}
                                    >
                                        <Phone className="h-3.5 w-3.5" />
                                        <span>Call &amp; Update</span>
                                    </button>
                                    <button
                                        type="button"
                                        className="btn-sm-outline"
                                        onClick={() => openDetails(row)}
                                    >
                                        <span>View Details</span>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <AddStudentContactModal
                open={state.isOpenAddContact}
                onClose={() => setState({ isOpenAddContact: false })}
                mode="telecaller"
            />

            <CallAndUpdateModal
                open={state.isOpenCallUpdate}
                onClose={() => setState({ isOpenCallUpdate: false, actionRow: null })}
                studentName={state.actionRow?.studentName}
                recordNumber={state.actionRow?.recordNumber}
                mobile={state.actionRow?.mobile}
                statusBadge={state.actionRow?.stage || state.actionRow?.status || 'New'}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                course={state.actionRow?.course}
                city={state.actionRow?.city}
            />

            <ContactDetailSidebar
                open={state.isOpenViewDetails}
                onClose={() => setState({ isOpenViewDetails: false, actionRow: null })}
                contact={state.actionRow ? toSidebar(state.actionRow) : null}
                mode="telecaller"
            />

            <UpdateAdmissionStageModal
                open={state.isOpenUpdateStage}
                onClose={() => setState({ isOpenUpdateStage: false, actionRow: null })}
                studentName={state.actionRow?.studentName}
                recordNumber={state.actionRow?.recordNumber}
                institutionShort={state.actionRow?.institution || 'KAHE'}
                currentStage={state.actionRow?.stage || state.actionRow?.status || 'New'}
                mode="telecaller"
            />
        </div>
    );
}

export default PrivateRouter(TelecallerDashboard);
