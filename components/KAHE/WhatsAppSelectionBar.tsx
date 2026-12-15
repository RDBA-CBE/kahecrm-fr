import React from 'react';
import { MessageCircle, MessageSquare } from 'lucide-react';

interface WhatsAppSelectionBarProps {
    selectedCount: number;
    whatsappEligibleCount: number;
    matchingCount: number;
    onSelectAllMatching?: () => void;
    onClearSelection?: () => void;
    onOpenChat?: () => void;
    onWhatsAppBroadcast?: () => void;
}

const WhatsAppSelectionBar: React.FC<WhatsAppSelectionBarProps> = ({
    selectedCount,
    whatsappEligibleCount,
    matchingCount,
    onSelectAllMatching,
    onClearSelection,
    onOpenChat,
    onWhatsAppBroadcast,
}) => {
    if (selectedCount === 0) return null;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#cce5d5] bg-[#eaf5ed] px-4 py-2.5 dark:border-[#246B45]/40 dark:bg-[#132a1d]">
            <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="font-semibold text-primary dark:text-white">{selectedCount} selected</span>
                <span className="text-muted">·</span>
                <span className="font-medium text-dgreen">{whatsappEligibleCount} WhatsApp eligible</span>
                {onSelectAllMatching && selectedCount < matchingCount && (
                    <>
                        <span className="text-muted">·</span>
                        <button
                            type="button"
                            onClick={onSelectAllMatching}
                            className="font-semibold text-dgreen hover:underline"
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
                    <button type="button" onClick={onOpenChat} className="btn-sm-outline !h-9 !px-3.5">
                        <MessageSquare />
                        <span>Open Chat</span>
                    </button>
                )}
                {onWhatsAppBroadcast && (
                    <button
                        type="button"
                        onClick={onWhatsAppBroadcast}
                        disabled={whatsappEligibleCount === 0}
                        className="btn-action-solid !h-9 !px-3.5 !py-0 !text-[13px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <MessageCircle />
                        <span>WhatsApp Bulk Message ({whatsappEligibleCount})</span>
                    </button>
                )}
            </div>
        </div>
    );
};

export default WhatsAppSelectionBar;
