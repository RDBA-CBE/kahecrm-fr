import React from 'react';
import { ArrowRight, Check, PhoneCall } from 'lucide-react';
import { formatDisplayDate } from '@/utils/functions.utils';

export interface PipelineKanbanCardItem {
    id: string;
    student_name: string;
    record_number: string;
    city: string;
    target_course: string;
    institution: string;
    level: string;
    assigned_to: string;
    calls_count: number;
    followup_badge?: 'Due Today' | 'Overdue' | 'Upcoming' | 'Completed';
    followup_date?: string;
    stage: string;
    raw?: any;
}

export interface PipelineKanbanCardProps {
    item: PipelineKanbanCardItem;
    selected?: boolean;
    selectable?: boolean;
    onToggleSelect?: (id: string) => void;
    onCall?: (item: PipelineKanbanCardItem) => void;
    onMoveStage?: (item: PipelineKanbanCardItem) => void;
    onDetails?: (item: PipelineKanbanCardItem) => void;
    draggable?: boolean;
    onDragStart?: (e: React.DragEvent<HTMLDivElement>, item: PipelineKanbanCardItem) => void;
}

const FOLLOWUP_BADGE_STYLE: Record<'Due Today' | 'Overdue' | 'Upcoming' | 'Completed', string> = {
    'Due Today': 'border-[#f3d9a4] bg-[#fef7e6] text-[#b45309]',
    Overdue: 'border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]',
    Upcoming: 'border-gray-200 bg-gray-100 text-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200',
    Completed: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
};

const PipelineKanbanCard: React.FC<PipelineKanbanCardProps> = ({
    item,
    selected = false,
    selectable = true,
    onToggleSelect,
    onCall,
    onMoveStage,
    onDetails,
    draggable = true,
    onDragStart,
}) => {
    const isUnassigned = !item.assigned_to || item.assigned_to.toLowerCase() === 'unassigned';
    const isSelected = selectable && selected;

    return (
        <div
            draggable={draggable}
            onDragStart={(e) => onDragStart?.(e, item)}
            className={`rounded-lg border p-3.5 shadow-sm transition ${
                isSelected
                    ? 'border-[#246B45]/75 bg-[#f8fbf9] dark:border-[#246B45] dark:bg-[#112419]'
                    : 'border-gray-200 bg-white hover:border-gray-300 dark:border-gray-700 dark:bg-[#0e1726]'
            } ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
        >
            {/* Header: Name + Record No / City + Selection Checkbox */}
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-semibold leading-snug text-primary dark:text-white">
                        {item.student_name}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] leading-relaxed text-secondary">
                        Record No. {item.record_number} · {item.city}
                    </div>
                </div>
                {selectable && (
                    <button
                        type="button"
                        aria-label={`Select ${item.student_name}`}
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleSelect?.(item.id);
                        }}
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                            isSelected
                                ? 'border-[#246B45] bg-green text-white'
                                : 'border-gray-300 bg-white hover:border-[#246B45] dark:border-gray-600 dark:bg-gray-800'
                        }`}
                    >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </button>
                )}
            </div>

            {/* Course & Institution */}
            <div className="mt-2.5">
                <div className="truncate text-[13px] font-semibold leading-snug text-primary dark:text-white">
                    {item.target_course}
                </div>
                <div className="mt-0.5 truncate text-[12px] text-secondary">
                    {item.institution} · {item.level}
                </div>
            </div>

            <div className="my-2.5 border-t border-gray-100 dark:border-gray-800" />

            {/* Owner & Call Count */}
            <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className={`truncate font-medium ${isUnassigned ? 'text-[#C2410C]' : 'text-secondary'}`}>
                    {isUnassigned ? 'Unassigned' : item.assigned_to}
                </span>
                <span className="shrink-0 font-mono text-secondary">{item.calls_count} calls</span>
            </div>

            {/* Follow-up Badge & Date (when available) */}
            {(item.followup_badge || item.followup_date) && (
                <div className="mt-2 space-y-1">
                    {item.followup_badge && (
                        <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                                FOLLOWUP_BADGE_STYLE[item.followup_badge]
                            }`}
                        >
                            {item.followup_badge}
                        </span>
                    )}
                    {item.followup_date && (
                        <div className="font-mono text-[11.5px] text-secondary">{formatDisplayDate(item.followup_date)}</div>
                    )}
                </div>
            )}

            {/* Actions: Call | Move Stage | Details */}
            <div className="mt-3 flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onCall?.(item);
                    }}
                    className="btn-sm-green !h-8 !px-2.5"
                >
                    <PhoneCall />
                    <span>Call</span>
                </button>
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onMoveStage?.(item);
                    }}
                    className="btn-sm-outline !h-8 flex-1 !px-2.5"
                >
                    <ArrowRight className="text-dgreen" />
                    <span>Move Stage</span>
                </button>
                <button
                    type="button"
                    onClick={(e) => {
                        e.stopPropagation();
                        onDetails?.(item);
                    }}
                    className="btn-sm-outline !h-8 !px-2.5"
                >
                    <span>Details</span>
                </button>
            </div>
        </div>
    );
};

export default PipelineKanbanCard;
