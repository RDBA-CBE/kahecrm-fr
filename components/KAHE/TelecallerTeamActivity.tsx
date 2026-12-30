import React from 'react';
import { useRouter } from 'next/router';

export interface TeamMetricCell {
    value: number | string;
    className?: string;
}

export interface TeamMemberRow {
    id?: string | number;
    name: string;
    role?: string;
    metrics: Record<string, TeamMetricCell | number | string>;
    onClick?: () => void;
}

export interface TeamColumn {
    key: string;
    label: string;
    align?: 'left' | 'center' | 'right';
}

export interface TelecallerTeamActivityProps {
    title?: string;
    description?: string;
    actionText?: string;
    actionUrl?: string;
    onAction?: () => void;
    nameColumnLabel?: string;
    columns?: TeamColumn[];
    members?: TeamMemberRow[];
    headerRight?: React.ReactNode;
    className?: string;
    /** @deprecated legacy — mapped into members when members not provided */
    staffList?: Array<{
        id?: string | number;
        name: string;
        avatarLetter?: string;
        assignedCount: number;
        callsTodayCount: number;
        status: string;
    }>;
    manageStaffText?: string;
    onManageStaff?: () => void;
    footerNote?: string;
    footerActionText?: string;
    onFooterAction?: () => void;
}

const defaultColumns: TeamColumn[] = [
    { key: 'assigned', label: 'Assigned Contacts', align: 'center' },
    { key: 'callsCompleted', label: 'Calls Completed', align: 'center' },
    { key: 'interested', label: 'Interested / Applied', align: 'center' },
    { key: 'overdue', label: 'Overdue Follow-ups', align: 'center' },
];

const defaultMembers: TeamMemberRow[] = [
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

const resolveCell = (raw: TeamMetricCell | number | string | undefined): { value: number | string; className: string } => {
    if (raw === undefined || raw === null) return { value: '—', className: 'text-gray-400' };
    if (typeof raw === 'object') {
        return {
            value: raw.value,
            className: raw.className || 'text-gray-900 dark:text-white',
        };
    }
    return { value: raw, className: 'text-gray-900 dark:text-white' };
};

const TelecallerTeamActivity: React.FC<TelecallerTeamActivityProps> = ({
    title = 'Telecaller Team Activity',
    description = 'Click any telecaller to view their assigned contacts',
    actionText,
    actionUrl,
    onAction,
    nameColumnLabel = 'Telecaller',
    columns,
    members,
    headerRight,
    className = '',
    staffList,
    manageStaffText,
    onManageStaff,
    footerNote,
    footerActionText,
    onFooterAction,
}) => {
    const router = useRouter();

    const displayColumns = columns && columns.length > 0 ? columns : defaultColumns;

    const displayMembers: TeamMemberRow[] =
        members && members.length > 0
            ? members
            : staffList && staffList.length > 0
              ? staffList.map((s) => ({
                    id: s.id,
                    name: s.name,
                    role: undefined,
                    metrics: {
                        assigned: s.assignedCount,
                        callsCompleted: s.callsTodayCount,
                        interested: { value: 0, className: 'text-dgreen' },
                        overdue: { value: 0, className: 'text-gray-400' },
                    },
                }))
              : defaultMembers;

    const resolvedActionText = actionText ?? manageStaffText ?? 'Manage Workload';

    const handleAction = () => {
        if (onAction) onAction();
        else if (onManageStaff) onManageStaff();
        else if (actionUrl) router.push(actionUrl);
        else router.push('/crm_users');
    };

    const handleFooterAction = () => {
        if (onFooterAction) onFooterAction();
        else router.push('/contacts/assign_contact');
    };

    const alignClass = (align?: TeamColumn['align']) => {
        if (align === 'left') return 'text-left';
        if (align === 'right') return 'text-right';
        return 'text-center';
    };

    return (
        <div className={`overview-panel flex flex-col  !p-0 overflow-hidden ${className}`}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold leading-snug text-gray-900 dark:text-white">{title}</h3>
                    {description && (
                        <p className="mt-0.5 text-[13px] font-normal leading-snug text-gray-500 dark:text-gray-400">{description}</p>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                    {headerRight}
                    {resolvedActionText && (
                        <button
                            type="button"
                            onClick={handleAction}
                            className="shrink-0 text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                        >
                            {resolvedActionText}
                        </button>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="contacts-data-table table-responsive no-rounded overflow-x-auto">
                <table className="w-full min-w-[640px] text-left">
                    <thead>
                        <tr className="border-b border-gray-100 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                            <th className="px-3 py-3 text-[12px] font-medium">{nameColumnLabel}</th>
                            {displayColumns.map((col) => (
                                <th key={col.key} className={`px-3 py-3 text-[12px] font-medium ${alignClass(col.align)}`}>
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {displayMembers.map((member, index) => (
                            <tr
                                key={member.id || index}
                                onClick={member.onClick}
                                className={`group ${member.onClick ? 'cursor-pointer hover:bg-gray-50/80 dark:hover:bg-gray-800/40' : ''}`}
                            >
                                <td className="px-3 py-3.5">
                                    <div className="text-[14px] font-medium leading-snug text-gray-900 dark:text-white">{member.name}</div>
                                    {member.role && (
                                        <div className="mt-0.5 text-[12px] font-normal leading-snug text-gray-500 dark:text-gray-400">
                                            {member.role}
                                        </div>
                                    )}
                                </td>
                                {displayColumns.map((col) => {
                                    const cell = resolveCell(member.metrics[col.key]);
                                    return (
                                        <td
                                            key={col.key}
                                            className={`px-3 py-3.5 text-[14px] font-medium tabular-nums ${alignClass(col.align)} ${cell.className}`}
                                        >
                                            {cell.value}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {(footerNote || footerActionText) && (
                <div className="mt-auto flex flex-col gap-2 border-t border-gray-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                    {footerNote && <span className="text-[12px] font-normal text-gray-500 dark:text-gray-400">{footerNote}</span>}
                    {footerActionText && (
                        <button
                            type="button"
                            onClick={handleFooterAction}
                            className="self-start text-[13px] font-medium text-dgreen transition hover:text-[#1a5234] sm:self-auto"
                        >
                            {footerActionText}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default TelecallerTeamActivity;
