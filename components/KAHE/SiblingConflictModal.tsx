import React, { useEffect, useState } from 'react';
import Modal from '@/common_component/modal';
import SiblingOverviewModal from '@/components/KAHE/SiblingOverviewModal';
import type { SiblingConflictInfo } from '@/utils/siblingConflict.utils';

export interface SiblingConflictModalProps {
    open: boolean;
    conflict: SiblingConflictInfo | null;
    approving?: boolean;
    onCancel: () => void;
    onApproveSibling: () => void;
}

const SiblingConflictModal: React.FC<SiblingConflictModalProps> = ({
    open,
    conflict,
    approving = false,
    onCancel,
    onApproveSibling,
}) => {
    const match = conflict?.matchedContact || conflict?.matchedContacts?.[0] || null;
    const [showOverview, setShowOverview] = useState(false);

    useEffect(() => {
        if (!open) setShowOverview(false);
    }, [open]);

    return (
        <Modal
            open={open}
            close={() => {
                if (showOverview) {
                    setShowOverview(false);
                    return;
                }
                onCancel();
            }}
            maxWidth={showOverview ? 'max-w-lg' : 'max-w-md'}
            zClass="z-[90]"
            addHeader={
                showOverview ? (
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[16px] sm:!text-[17px]">
                            Existing contact record
                        </div>
                        <p className="page-subtitle !mt-1">
                            Review the matching contact before approving this as a sibling.
                        </p>
                    </div>
                ) : (
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[16px] sm:!text-[17px]">
                            Parent number found in existing contact
                        </div>
                        <p className="page-subtitle !mt-1">
                            A possible sibling match was detected. Choose how to proceed.
                        </p>
                    </div>
                )
            }
            renderComponent={() =>
                showOverview ? (
                    <SiblingOverviewModal
                        embedded
                        open={showOverview}
                        match={match}
                        onClose={() => setShowOverview(false)}
                        primaryActionLabel="Approve it as sibling"
                        primaryActionLoading={approving}
                        onPrimaryAction={() => {
                            setShowOverview(false);
                            onApproveSibling();
                        }}
                    />
                ) : (
                    <div className="space-y-4">
                        {match && (
                            <div className="rounded-md border border-[#c9dfd0] bg-[#f0f7f2] px-3.5 py-3 dark:border-green-900/40 dark:bg-green-950/30">
                                <div className="text-[13px] font-semibold text-gray-900 dark:text-white">
                                    {match.studentName || 'Existing contact'}
                                </div>
                                <div className="mt-1 space-y-0.5 text-[12.5px] text-gray-600 dark:text-gray-300">
                                    {match.enquiryId && <div>Record: {match.enquiryId}</div>}
                                    {match.parentName && <div>Parent: {match.parentName}</div>}
                                    {match.parentMobile && (
                                        <div>Parent Mobile: {match.parentMobile}</div>
                                    )}
                                    {match.admissionStage && <div>Stage: {match.admissionStage}</div>}
                                </div>
                            </div>
                        )}

                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
                            <button
                                type="button"
                                className="btn-modal-outline order-3 sm:order-1"
                                onClick={onCancel}
                                disabled={approving}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="btn-modal-outline order-2"
                                onClick={() => setShowOverview(true)}
                                disabled={approving || !match?.id}
                            >
                                View existing Record
                            </button>
                            <button
                                type="button"
                                className="btn-modal-solid order-1 sm:order-3"
                                onClick={onApproveSibling}
                                disabled={approving}
                            >
                                {approving ? 'Approving…' : 'Approve it as sibling'}
                            </button>
                        </div>
                    </div>
                )
            }
        />
    );
};

export default SiblingConflictModal;
