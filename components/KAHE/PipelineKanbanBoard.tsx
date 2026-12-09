import React, { useState } from 'react';
import { MessageCircle, MessageSquare } from 'lucide-react';
import PipelineKanbanCard, { PipelineKanbanCardItem } from '@/components/KAHE/PipelineKanbanCard';

export interface PipelineStageConfig {
    key: string;
    label: string;
}

export interface PipelineKanbanBoardProps {
    stages: PipelineStageConfig[];
    items: PipelineKanbanCardItem[];
    selectedIds?: string[];
    /** When false, hides card checkboxes, bulk bar, and WhatsApp actions (telecaller). Default true. */
    selectionEnabled?: boolean;
    totalMatchingCount?: number;
    onToggleSelect?: (id: string) => void;
    onSelectAllMatching?: () => void;
    onClearSelection?: () => void;
    onOpenChat?: () => void;
    onWhatsAppBroadcast?: () => void;
    onCall: (item: PipelineKanbanCardItem) => void;
    onMoveStage: (item: PipelineKanbanCardItem) => void;
    onDetails: (item: PipelineKanbanCardItem) => void;
    onDropStage?: (item: PipelineKanbanCardItem, targetStage: string) => void;
}

const PipelineKanbanBoard: React.FC<PipelineKanbanBoardProps> = ({
    stages,
    items,
    selectedIds = [],
    selectionEnabled = true,
    totalMatchingCount,
    onToggleSelect,
    onSelectAllMatching,
    onClearSelection,
    onOpenChat,
    onWhatsAppBroadcast,
    onCall,
    onMoveStage,
    onDetails,
    onDropStage,
}) => {
    const [draggedItem, setDraggedItem] = useState<PipelineKanbanCardItem | null>(null);
    const [dragOverStage, setDragOverStage] = useState<string | null>(null);

    const activeSelectedIds = selectionEnabled ? selectedIds : [];
    const whatsappEligibleCount = activeSelectedIds.length;
    const matchingCount = totalMatchingCount ?? items.length;

    return (
        <div className="space-y-3">
            {/* Bulk Selection Bar (shown when 1+ cards selected) */}
            {selectionEnabled && activeSelectedIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#cce5d5] bg-[#eaf5ed] px-4 py-2.5 dark:border-[#246B45]/40 dark:bg-[#132a1d]">
                    <div className="flex flex-wrap items-center gap-2 text-[13px]">
                        <span className="font-semibold text-primary dark:text-white">
                            {activeSelectedIds.length} selected
                        </span>
                        <span className="text-muted">·</span>
                        <span className="font-medium text-[#246B45]">
                            {whatsappEligibleCount} WhatsApp eligible
                        </span>
                        {onSelectAllMatching && (
                            <>
                                <span className="text-muted">·</span>
                                <button
                                    type="button"
                                    onClick={onSelectAllMatching}
                                    className="font-semibold text-[#246B45] hover:underline"
                                >
                                    Select all {matchingCount} matching
                                </button>
                            </>
                        )}
                        {onClearSelection && (
                            <>
                                <span className="text-muted">·</span>
                                <button
                                    type="button"
                                    onClick={onClearSelection}
                                    className="font-medium text-secondary hover:text-primary dark:hover:text-white"
                                >
                                    Clear
                                </button>
                            </>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {onOpenChat && (
                            <button
                                type="button"
                                onClick={onOpenChat}
                                className="btn-sm-outline !h-9 !px-3.5"
                            >
                                <MessageSquare />
                                <span>Open Chat</span>
                            </button>
                        )}
                        {onWhatsAppBroadcast && (
                            <button
                                type="button"
                                onClick={onWhatsAppBroadcast}
                                className="btn-action-solid !h-9 !px-3.5 !py-0 !text-[13px]"
                            >
                                <MessageCircle />
                                <span>WhatsApp Broadcast ({activeSelectedIds.length})</span>
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Pipeline Guidance Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-[13px] dark:border-gray-800 dark:bg-[#0e1726]">
                <p className="text-secondary">
                    Admission Pipeline across{' '}
                    <span className="font-semibold text-primary dark:text-white">{stages.length}</span> stages.
                    Drag a student card or use{' '}
                    <span className="font-semibold text-primary dark:text-white">Update Stage</span> to record
                    required confirmation details.
                </p>
                <span className="font-medium text-[#246B45]">
                    Admitted stage requires Admin verification
                </span>
            </div>

            {/* Horizontal Kanban Columns */}
            <div className="flex gap-3.5 overflow-x-auto pb-2 custom-scroll">
                {stages.map((stage) => {
                    const stageItems = items.filter(
                        (item) => item.stage.toLowerCase() === stage.key.toLowerCase()
                    );
                    const isDropTarget = dragOverStage === stage.key;

                    return (
                        <div
                            key={stage.key}
                            onDragOver={(e) => {
                                e.preventDefault();
                                if (dragOverStage !== stage.key) setDragOverStage(stage.key);
                            }}
                            onDragLeave={() => {
                                if (dragOverStage === stage.key) setDragOverStage(null);
                            }}
                            onDrop={(e) => {
                                e.preventDefault();
                                setDragOverStage(null);
                                if (draggedItem && draggedItem.stage.toLowerCase() !== stage.key.toLowerCase()) {
                                    onDropStage?.(draggedItem, stage.label);
                                }
                                setDraggedItem(null);
                            }}
                            className={`flex w-[320px] shrink-0 flex-col rounded-lg border transition ${
                                isDropTarget
                                    ? 'border-[#246B45] bg-[#eef6f1] dark:border-[#246B45] dark:bg-[#112419]'
                                    : 'border-gray-200 bg-[#f6f8f7] dark:border-gray-800 dark:bg-[#0b1322]'
                            }`}
                        >
                            {/* Column Header */}
                            <div className="flex items-center justify-between rounded-t-lg border-b border-gray-200 bg-white px-3.5 py-2.5 dark:border-gray-800 dark:bg-[#0e1726]">
                                <span className="text-[14px] font-semibold text-primary dark:text-white">
                                    {stage.label}
                                </span>
                                <span className="rounded bg-[#eaf5ed] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#246B45]">
                                    {stageItems.length}
                                </span>
                            </div>

                            {/* Cards List */}
                            <div className="custom-scroll flex-1 space-y-2.5 overflow-y-auto p-2.5 max-h-[680px]">
                                {stageItems.length === 0 ? (
                                    <div className="rounded-md border border-dashed border-gray-200 bg-white/60 px-3 py-8 text-center text-[12px] text-muted dark:border-gray-800 dark:bg-[#0e1726]/40">
                                        No students in {stage.label}
                                    </div>
                                ) : (
                                    stageItems.map((item) => (
                                        <PipelineKanbanCard
                                            key={item.id}
                                            item={item}
                                            selectable={selectionEnabled}
                                            selected={activeSelectedIds.includes(item.id)}
                                            onToggleSelect={selectionEnabled ? onToggleSelect : undefined}
                                            onCall={onCall}
                                            onMoveStage={onMoveStage}
                                            onDetails={onDetails}
                                            onDragStart={(_, card) => setDraggedItem(card)}
                                        />
                                    ))
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default PipelineKanbanBoard;
