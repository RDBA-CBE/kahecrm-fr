import React from 'react';
import { ChevronRight } from 'lucide-react';
import { useRouter } from 'next/router';

export interface OperationMetricItem {
    id?: string | number;
    title: string;
    description: string;
    value: number | string;
    valueClassName?: string;
    linkUrl?: string;
    onClick?: () => void;
}

export interface RecentActivityProps {
    title?: string;
    subtitle?: string;
    actionText?: string;
    actionUrl?: string;
    onAction?: () => void;
    items?: OperationMetricItem[];
    headerRight?: React.ReactNode;
    className?: string;
}

const RecentActivity: React.FC<RecentActivityProps> = ({
    title = "Today's Work",
    subtitle = 'Immediate outreach & assignment tasks',
    actionText = 'View Follow-ups',
    actionUrl,
    onAction,
    items,
    headerRight,
    className = '',
}) => {
    const router = useRouter();

    const defaultItems: OperationMetricItem[] = [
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
            linkUrl: '/my_tasks',
        },
        {
            id: 'due_today',
            title: 'Follow-ups Due Today',
            description: 'Callbacks scheduled for completion today',
            value: 5,
            valueClassName: 'text-[#92400E]',
            linkUrl: '/my_tasks',
        },
    ];

    const displayItems = items && items.length > 0 ? items : defaultItems;

    const handleAction = () => {
        if (onAction) onAction();
        else if (actionUrl) router.push(actionUrl);
    };

    const handleItemClick = (item: OperationMetricItem) => {
        if (item.onClick) item.onClick();
        else if (item.linkUrl) router.push(item.linkUrl);
    };

    return (
        <div className={`overview-panel flex h-full flex-col !p-0 overflow-hidden ${className}`}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold leading-snug text-gray-900 dark:text-white">{title}</h3>
                    {subtitle && (
                        <p className="mt-0.5 text-[13px] font-normal leading-snug text-gray-500 dark:text-gray-400">{subtitle}</p>
                    )}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                    {headerRight}
                    {actionText && (
                        <button
                            type="button"
                            onClick={handleAction}
                            className="shrink-0 text-[13px] font-medium text-dgreen transition hover:text-[#1a5234]"
                        >
                            {actionText}
                        </button>
                    )}
                </div>
            </div>

            {/* Metric rows */}
            <div className="flex flex-1 flex-col divide-y divide-gray-100 dark:divide-gray-800">
                {displayItems.map((item, index) => (
                    <button
                        key={item.id || index}
                        type="button"
                        onClick={() => handleItemClick(item)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                    >
                        <div className="min-w-0">
                            <h4 className="text-[14px] font-medium leading-snug text-gray-900 dark:text-white">{item.title}</h4>
                            <p className="mt-0.5 text-[12.5px] font-normal leading-snug text-gray-500 dark:text-gray-400">
                                {item.description}
                            </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                            <span
                                className={`text-[22px] font-semibold leading-none tabular-nums ${
                                    item.valueClassName || 'text-gray-900 dark:text-white'
                                }`}
                            >
                                {item.value}
                            </span>
                            <ChevronRight className="h-4 w-4 text-gray-400" strokeWidth={2} />
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default RecentActivity;
