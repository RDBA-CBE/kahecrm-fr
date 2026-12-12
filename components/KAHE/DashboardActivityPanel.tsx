import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { ClipboardList, Headset } from 'lucide-react';
import Pagination from '@/common_component/pagination';
import CustomSelect from '@/components/Select';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';

export type ActivityPanelTab = 'call_log' | 'team_updates';

export interface CallLogRow {
    id?: string | number;
    recordNumber: string;
    student: string;
    counsellor: string;
    dateLabel: string;
    timeLabel: string;
    callOutcome: string;
    callOutcomeClassName?: string;
    counsellingStatus: 'Pending' | 'In Progress' | 'Completed' | string;
    remarks: string;
}

export interface TeamUpdateItem {
    id?: string | number;
    studentName: string;
    recordNumber: string;
    actionLabel: string;
    description: string;
    badge: string;
    badgeVariant?: 'interested' | 'counselling' | 'applied' | string;
    staffName: string;
    dateLabel: string;
    timeLabel: string;
}

export interface DashboardActivityPanelProps {
    callLogs?: CallLogRow[];
    teamUpdates?: TeamUpdateItem[];
    counsellorOptions?: string[];
    /** When set, filter call log by counsellor and team updates by staff name. */
    staffNameFilter?: string | null;
    /** When set (and no single staffNameFilter), keep rows matching any of these names. */
    staffNamesFilter?: string[] | null;
    /** Hide Counsellor Call Log tab (e.g. telecaller context). */
    hideCallLog?: boolean;
    className?: string;
    defaultTab?: ActivityPanelTab;
    pageSize?: number;
}

const counsellingBadgeClass: Record<string, string> = {
    Pending: 'bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]',
    'In Progress': 'bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE]',
    Completed: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]',
};

const updateBadgeClass: Record<string, string> = {
    interested: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]',
    counselling: 'bg-[#FFF7ED] text-[#C2410C] border border-[#FED7AA]',
    applied: 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]',
};

const defaultCallLogs: CallLogRow[] = [
    {
        id: 1,
        recordNumber: 'REC-2026-00110',
        student: 'Harini Subramanian',
        counsellor: 'Prof. Rajesh Kumar',
        dateLabel: 'Today',
        timeLabel: '10:05 AM',
        callOutcome: 'Interested',
        callOutcomeClassName: 'text-dgreen',
        counsellingStatus: 'Pending',
        remarks: 'Wants campus visit this week for Engineering.',
    },
    {
        id: 2,
        recordNumber: 'REC-2026-00108',
        student: 'Karthik Ramesh',
        counsellor: 'Dr. Meenakshi V.',
        dateLabel: 'Today',
        timeLabel: '09:40 AM',
        callOutcome: 'No Answer',
        callOutcomeClassName: 'text-gray-500',
        counsellingStatus: 'In Progress',
        remarks: 'Tried twice; schedule follow-up tomorrow morning.',
    },
    {
        id: 3,
        recordNumber: 'REC-2026-00105',
        student: 'Anitha Devi',
        counsellor: 'Prof. Rajesh Kumar',
        dateLabel: 'Yesterday',
        timeLabel: '04:20 PM',
        callOutcome: 'Callback',
        callOutcomeClassName: 'text-slate-600',
        counsellingStatus: 'Completed',
        remarks: 'Discussed hostel & scholarship; family to confirm.',
    },
    {
        id: 4,
        recordNumber: 'REC-2026-00102',
        student: 'Vignesh Kumar',
        counsellor: 'Dr. Meenakshi V.',
        dateLabel: 'Yesterday',
        timeLabel: '02:15 PM',
        callOutcome: 'Interested',
        callOutcomeClassName: 'text-dgreen',
        counsellingStatus: 'Pending',
        remarks: 'Pharmacy PG enquiry; send fee structure PDF.',
    },
    {
        id: 5,
        recordNumber: 'REC-2026-00098',
        student: 'Divya Lakshmi',
        counsellor: 'Prof. Rajesh Kumar',
        dateLabel: '2 days ago',
        timeLabel: '11:30 AM',
        callOutcome: 'Interested',
        callOutcomeClassName: 'text-dgreen',
        counsellingStatus: 'Completed',
        remarks: 'Ready for provisional admission discussion.',
    },
    {
        id: 6,
        recordNumber: 'REC-2026-00095',
        student: 'Suresh Babu',
        counsellor: 'Dr. Meenakshi V.',
        dateLabel: '2 days ago',
        timeLabel: '10:00 AM',
        callOutcome: 'Callback',
        callOutcomeClassName: 'text-slate-600',
        counsellingStatus: 'In Progress',
        remarks: 'Parent unavailable; call again evening.',
    },
];

const defaultTeamUpdates: TeamUpdateItem[] = [
    {
        id: 1,
        studentName: 'Sabarish Narasimhan',
        recordNumber: 'REC-2026-00122',
        actionLabel: 'Successful Call Logged',
        description: 'Collected email and school details; student interested in KCE CSE.',
        badge: 'Interested',
        badgeVariant: 'interested',
        staffName: 'Priya Nair',
        dateLabel: 'Today',
        timeLabel: '10:10 AM',
    },
    {
        id: 2,
        studentName: 'Meena Krishnan',
        recordNumber: 'REC-2026-00118',
        actionLabel: 'Moved to Applied',
        description: 'Application form submitted after campus counselling session.',
        badge: 'Applied',
        badgeVariant: 'applied',
        staffName: 'Prof. Rajesh Kumar',
        dateLabel: 'Today',
        timeLabel: '09:45 AM',
    },
    {
        id: 3,
        studentName: 'Arjun Prakash',
        recordNumber: 'REC-2026-00115',
        actionLabel: 'Assigned to Telecaller',
        description: 'New bulk import contact allocated to Regional Outreach Desk.',
        badge: 'Counselling',
        badgeVariant: 'counselling',
        staffName: 'Deepika M.',
        dateLabel: 'Today',
        timeLabel: '09:20 AM',
    },
    {
        id: 4,
        studentName: 'Lakshmi Priya',
        recordNumber: 'REC-2026-00112',
        actionLabel: 'Successful Call Logged',
        description: 'Parent requested scholarship details for B.Pharm.',
        badge: 'Interested',
        badgeVariant: 'interested',
        staffName: 'Arunachalam S.',
        dateLabel: 'Yesterday',
        timeLabel: '05:30 PM',
    },
    {
        id: 5,
        studentName: 'Rahul Senthil',
        recordNumber: 'REC-2026-00109',
        actionLabel: 'Moved to Applied',
        description: 'Fee payment initiated; awaiting confirmation screenshot.',
        badge: 'Applied',
        badgeVariant: 'applied',
        staffName: 'Dr. Meenakshi V.',
        dateLabel: 'Yesterday',
        timeLabel: '03:10 PM',
    },
    {
        id: 6,
        studentName: 'Nithya Ravi',
        recordNumber: 'REC-2026-00106',
        actionLabel: 'Assigned to Telecaller',
        description: 'Engineering enquiry from Coimbatore region reassigned.',
        badge: 'Counselling',
        badgeVariant: 'counselling',
        staffName: 'Priya Nair',
        dateLabel: 'Yesterday',
        timeLabel: '01:00 PM',
    },
    {
        id: 7,
        studentName: 'Gokul Raj',
        recordNumber: 'REC-2026-00103',
        actionLabel: 'Successful Call Logged',
        description: 'Follow-up completed; campus visit booked for Saturday.',
        badge: 'Interested',
        badgeVariant: 'interested',
        staffName: 'Deepika M.',
        dateLabel: '2 days ago',
        timeLabel: '11:45 AM',
    },
    {
        id: 8,
        studentName: 'Swathi Menon',
        recordNumber: 'REC-2026-00100',
        actionLabel: 'Moved to Applied',
        description: 'Document verification done; provisional admit recommended.',
        badge: 'Applied',
        badgeVariant: 'applied',
        staffName: 'Prof. Rajesh Kumar',
        dateLabel: '2 days ago',
        timeLabel: '10:20 AM',
    },
];

const DashboardActivityPanel: React.FC<DashboardActivityPanelProps> = ({
    callLogs,
    teamUpdates,
    counsellorOptions,
    staffNameFilter = null,
    staffNamesFilter = null,
    hideCallLog = false,
    className = '',
    defaultTab = 'call_log',
    pageSize = 5,
}) => {
    const router = useRouter();
    const resolvedDefaultTab: ActivityPanelTab = hideCallLog ? 'team_updates' : defaultTab;
    const [activeTab, setActiveTab] = useState<ActivityPanelTab>(resolvedDefaultTab);
    const [counsellorFilter, setCounsellorFilter] = useState<{ value: string; label: string }>({
        value: 'all',
        label: 'All Counsellors',
    });
    const [callPage, setCallPage] = useState(1);
    const [updatesPage, setUpdatesPage] = useState(1);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarContact, setSidebarContact] = useState<ContactDetailData | null>(null);

    const openContactSidebar = (item: TeamUpdateItem) => {
        setSidebarContact({
            studentName: item.studentName,
            recordNumber: item.recordNumber,
            statusBadge: item.badge,
            owner: item.staffName,
            assignedOwner: item.staffName,
            followUpOwner: item.staffName,
            leadSource: 'School Outreach',
            lastOutcome: item.actionLabel.includes('Call') ? 'Interested' : item.badge,
            nextAction: item.description,
        });
        setSidebarOpen(true);
    };

    const allowedStaffNames = useMemo(() => {
        if (staffNameFilter) return [staffNameFilter];
        if (staffNamesFilter && staffNamesFilter.length > 0) return staffNamesFilter;
        return null;
    }, [staffNameFilter, staffNamesFilter]);

    const logs = useMemo(() => {
        const base = callLogs && callLogs.length > 0 ? callLogs : defaultCallLogs;
        if (!allowedStaffNames) return base;
        return base.filter((r) => allowedStaffNames.includes(r.counsellor));
    }, [callLogs, allowedStaffNames]);

    const updates = useMemo(() => {
        const base = teamUpdates && teamUpdates.length > 0 ? teamUpdates : defaultTeamUpdates;
        if (!allowedStaffNames) return base;
        return base.filter((r) => allowedStaffNames.includes(r.staffName));
    }, [teamUpdates, allowedStaffNames]);

    React.useEffect(() => {
        setCallPage(1);
        setUpdatesPage(1);
        setCounsellorFilter({ value: 'all', label: 'All Counsellors' });
    }, [staffNameFilter, staffNamesFilter]);

    React.useEffect(() => {
        if (hideCallLog && activeTab === 'call_log') {
            setActiveTab('team_updates');
        }
    }, [hideCallLog, activeTab]);

    const counsellorSelectOptions = useMemo(() => {
        const names =
            counsellorOptions && counsellorOptions.length > 0
                ? counsellorOptions.filter((n) => n !== 'All Counsellors')
                : Array.from(new Set(logs.map((r) => r.counsellor)));
        return [{ value: 'all', label: 'All Counsellors' }, ...names.map((name) => ({ value: name, label: name }))];
    }, [counsellorOptions, logs]);

    const filteredLogs = useMemo(() => {
        if (!counsellorFilter || counsellorFilter.value === 'all') return logs;
        return logs.filter((r) => r.counsellor === counsellorFilter.value);
    }, [logs, counsellorFilter]);

    const callTotal = filteredLogs.length;
    const callStart = (callPage - 1) * pageSize;
    const pagedLogs = filteredLogs.slice(callStart, callStart + pageSize);

    const updatesTotal = updates.length;
    const updatesStart = (updatesPage - 1) * pageSize;
    const pagedUpdates = updates.slice(updatesStart, updatesStart + pageSize);

    const tabs: { id: ActivityPanelTab; label: string; count: number; icon: React.ReactNode }[] = [
        ...(!hideCallLog
            ? [
                  {
                      id: 'call_log' as ActivityPanelTab,
                      label: 'Counsellor Call Log',
                      count: filteredLogs.length,
                      icon: <Headset className="h-3.5 w-3.5" />,
                  },
              ]
            : []),
        {
            id: 'team_updates',
            label: 'Recent Team Updates',
            count: updates.length,
            icon: <ClipboardList className="h-3.5 w-3.5" />,
        },
    ];

    return (
        <div className={`overview-panel  !p-0 overflow-hidden ${className}`}>
            {/* Pill tabs left · filter / links right */}
            <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-gray-800">
                <div className="inline-flex max-w-full flex-wrap items-center gap-0.5 self-start rounded-md bg-[#F1F5F3] p-1 dark:bg-gray-800">
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                    setActiveTab(tab.id);
                                    if (tab.id === 'call_log') setCallPage(1);
                                    else setUpdatesPage(1);
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] transition ${
                                    isActive
                                        ? 'bg-white font-bold text-gray-900 shadow-sm dark:bg-[#1a2942] dark:text-white'
                                        : 'font-semibold text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white'
                                }`}
                            >
                                <span className={isActive ? 'text-dgreen' : 'text-gray-400'}>{tab.icon}</span>
                                <span>
                                    {tab.label} ({tab.count})
                                </span>
                            </button>
                        );
                    })}
                </div>

                {activeTab === 'call_log' ? (
                    <div className="w-full sm:ml-auto sm:w-56">
                        <CustomSelect
                            options={counsellorSelectOptions}
                            value={counsellorFilter}
                            onChange={(opt) => {
                                setCounsellorFilter(
                                    opt
                                        ? { value: String(opt.value), label: opt.label }
                                        : { value: 'all', label: 'All Counsellors' }
                                );
                                setCallPage(1);
                            }}
                            placeholder="All Counsellors"
                            isClearable={false}
                            isSearchable={false}
                        />
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center gap-4 self-end sm:ml-auto">
                        {/* <button
                            type="button"
                            onClick={() => router.push('/notifications')}
                            className="text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                        >
                            Full Audit Log
                        </button> */}
                        {/* <button
                            type="button"
                            onClick={() => router.push('/contacts/all_contacts')}
                            className="text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                        >
                            All Contacts
                        </button> */}
                    </div>
                )}
            </div>

            {/* Tab content */}
            {activeTab === 'call_log' ? (
                <>
                    <div className="contacts-data-table no-rounded table-responsive overflow-x-auto">
                        <table className="w-full min-w-[900px] text-left">
                            <thead>
                                <tr>
                                    <th className="px-4 py-3 sm:px-5">Record Number</th>
                                    <th className="px-3 py-3">Student</th>
                                    <th className="px-3 py-3">Counsellor</th>
                                    <th className="px-3 py-3">Date &amp; Time</th>
                                    <th className="px-3 py-3">Call Result</th>
                                    <th className="px-3 py-3">Counselling Status</th>
                                    <th className="px-4 py-3 sm:px-5">Remarks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pagedLogs.map((row, index) => (
                                    <tr key={row.id || index}>
                                        <td className="px-4 py-3.5 font-semibold text-dgreen sm:px-5">{row.recordNumber}</td>
                                        <td className="px-3 py-3.5 font-medium">{row.student}</td>
                                        <td className="px-3 py-3.5 font-medium">{row.counsellor}</td>
                                        <td className="px-3 py-3.5 text-secondary">
                                            {row.dateLabel} · {row.timeLabel}
                                        </td>
                                        <td className={`px-3 py-3.5 font-medium ${row.callOutcomeClassName || ''}`}>
                                            {row.callOutcome}
                                        </td>
                                        <td className="px-3 py-3.5">
                                            <span
                                                className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                                    counsellingBadgeClass[row.counsellingStatus] || counsellingBadgeClass.Pending
                                                }`}
                                            >
                                                {row.counsellingStatus}
                                            </span>
                                        </td>
                                        <td className="max-w-[220px] truncate px-4 py-3.5 text-secondary sm:px-5">
                                            {row.remarks}
                                        </td>
                                    </tr>
                                ))}
                                {pagedLogs.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-10 text-center text-secondary">
                                            No call logs found
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {callTotal > pageSize && (
                        <div className="contacts-data-table-footer">
                            <Pagination
                                totalPage={callTotal}
                                pageSize={pageSize}
                                currentPages={callPage}
                                activeNumber={setCallPage}
                                infoLabel="calls"
                            />
                        </div>
                    )}
                </>
            ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                    {pagedUpdates.map((item, index) => (
                        <div
                            key={item.id || index}
                            role="button"
                            tabIndex={0}
                            onClick={() => openContactSidebar(item)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') openContactSidebar(item);
                            }}
                            className="flex cursor-pointer flex-col gap-3 px-4 py-4 transition hover:bg-gray-50/80 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:px-5 dark:hover:bg-gray-800/40"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                    <span className="text-[14px] font-semibold text-gray-900 dark:text-white">{item.studentName}</span>
                                    <span className="text-[12px] font-normal text-secondary">Record No. {item.recordNumber}</span>
                                    <span className="text-[13px] font-semibold text-dgreen">{item.actionLabel}</span>
                                </div>
                                <p className="mt-1 text-[13px] font-normal leading-snug text-gray-500 dark:text-gray-400">{item.description}</p>
                            </div>

                            <div className="flex shrink-0 items-center gap-4 sm:gap-6">
                                <span
                                    className={`inline-flex rounded-md px-2.5 py-0.5 text-[11px] font-semibold ${
                                        updateBadgeClass[item.badgeVariant || ''] || updateBadgeClass.interested
                                    }`}
                                >
                                    {item.badge}
                                </span>
                                <div className="min-w-[110px] text-right">
                                    <div className="text-[13px] font-semibold text-gray-900 dark:text-white">{item.staffName}</div>
                                    <div className="mt-0.5 text-[12px] font-normal text-gray-400">
                                        {item.dateLabel} · {item.timeLabel}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {pagedUpdates.length === 0 && (
                        <div className="px-5 py-10 text-center text-[13px] text-gray-400">No team updates found</div>
                    )}

                    {updatesTotal > pageSize && (
                        <div className="border-t border-gray-100 px-4 py-3 sm:px-5 dark:border-gray-800">
                            <Pagination
                                totalPage={updatesTotal}
                                pageSize={pageSize}
                                currentPages={updatesPage}
                                activeNumber={setUpdatesPage}
                                infoLabel="updates"
                            />
                        </div>
                    )}
                </div>
            )}

            <ContactDetailSidebar
                open={sidebarOpen}
                contact={sidebarContact}
                onClose={() => {
                    setSidebarOpen(false);
                    setSidebarContact(null);
                }}
            />
        </div>
    );
};

export default DashboardActivityPanel;
