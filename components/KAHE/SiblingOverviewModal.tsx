import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import Modal from '@/common_component/modal';
import Models from '@/imports/models.import';
import type { SiblingMatchedContact } from '@/utils/siblingConflict.utils';

export interface SiblingOverviewModalProps {
    open: boolean;
    match: SiblingMatchedContact | null;
    onClose: () => void;
    /** Optional primary action under the overview (e.g. Approve as sibling). */
    primaryActionLabel?: string;
    primaryActionLoading?: boolean;
    onPrimaryAction?: () => void;
    /** Render overview body only, for use inside another modal. */
    embedded?: boolean;
}

const dash = (value: unknown) => {
    const text = String(value ?? '').trim();
    return text && text !== '-' && text !== '—' ? text : '—';
};

const OverviewRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="rounded-md border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-700 dark:bg-[#0e1726]">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            {label}
        </div>
        <div className="mt-1 text-[13.5px] font-semibold text-gray-900 dark:text-white">{value}</div>
    </div>
);

const normalizeMatch = (
    seed: SiblingMatchedContact | null,
    d?: any
): (SiblingMatchedContact & Record<string, any>) | null => {
    if (!seed && !d) return null;
    const base: SiblingMatchedContact = seed || { id: d?.id };
    if (!d) return base as SiblingMatchedContact & Record<string, any>;
    return {
        id: d.id ?? base.id,
        enquiryId: d.enquiryId || d.enquiry_id || base.enquiryId,
        studentName: d.studentName || d.student_name || base.studentName,
        mobile: d.mobile || base.mobile,
        parentName: d.parentName || d.parent_name || base.parentName,
        parentMobile: d.parentMobile || d.parent_mobile || base.parentMobile,
        admissionStage:
            d.admissionStage ||
            d.admission_stage ||
            d.status?.status ||
            d.status ||
            base.admissionStage,
        email: d.email,
        city:
            typeof d.city === 'object'
                ? d.city?.city_name || d.city?.name
                : d.city || d.cityName,
        interestedInstitution:
            d.interestedInstitution ||
            d.interested_institution ||
            (base as any).interestedInstitution,
        interestedCourse:
            d.interestedCourse || d.interested_course || (base as any).interestedCourse,
    };
};

const SiblingOverviewModal: React.FC<SiblingOverviewModalProps> = ({
    open,
    match,
    onClose,
    primaryActionLabel,
    primaryActionLoading = false,
    onPrimaryAction,
    embedded = false,
}) => {
    const [loading, setLoading] = useState(false);
    const [detail, setDetail] = useState<(SiblingMatchedContact & Record<string, any>) | null>(
        match
    );

    useEffect(() => {
        if (!open) {
            setDetail(null);
            setLoading(false);
            return;
        }
        setDetail(match);
        if (!match?.id) return;

        let cancelled = false;
        const load = async () => {
            setLoading(true);
            try {
                const res: any = await Models.contacts.details(match.id);
                if (cancelled) return;
                const d = res?.data ?? res;
                setDetail(normalizeMatch(match, d));
            } catch {
                if (!cancelled) setDetail(match);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, [open, match?.id]);

    const overviewBody = (
        <div className="space-y-4">
            {embedded && (
                <p className="page-subtitle !mt-0">
                    {dash(detail?.enquiryId)}
                    {detail?.studentName ? ` · ${detail.studentName}` : ''}
                </p>
            )}
            {loading && (
                <div className="flex items-center gap-2 text-[13px] text-gray-500">
                    <Loader2 className="h-4 w-4 animate-spin text-dgreen" />
                    Loading contact details…
                </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <OverviewRow label="Student Name" value={dash(detail?.studentName)} />
                <OverviewRow label="Record Number" value={dash(detail?.enquiryId)} />
                <OverviewRow label="Mobile" value={dash(detail?.mobile)} />
                <OverviewRow label="Email" value={dash(detail?.email)} />
                <OverviewRow label="Parent Name" value={dash(detail?.parentName)} />
                <OverviewRow label="Parent Mobile" value={dash(detail?.parentMobile)} />
                <OverviewRow label="Admission Stage" value={dash(detail?.admissionStage)} />
                <OverviewRow label="City" value={dash(detail?.city)} />
                <OverviewRow
                    label="Institution"
                    value={dash(detail?.interestedInstitution)}
                />
                <OverviewRow
                    label="Interested Course"
                    value={dash(detail?.interestedCourse)}
                />
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                <button type="button" className="btn-modal-outline" onClick={onClose}>
                    {onPrimaryAction ? 'Back' : 'Close'}
                </button>
                {onPrimaryAction && (
                    <button
                        type="button"
                        className="btn-modal-solid"
                        onClick={onPrimaryAction}
                        disabled={primaryActionLoading}
                    >
                        {primaryActionLoading
                            ? 'Approving…'
                            : primaryActionLabel || 'Approve it as sibling'}
                    </button>
                )}
            </div>
        </div>
    );

    if (embedded) return overviewBody;

    return (
        <Modal
            open={open}
            close={onClose}
            maxWidth="max-w-lg"
            zClass="z-[95]"
            addHeader={
                <div className="py-1 pr-6">
                    <div className="section-title !text-[16px] sm:!text-[17px]">
                        Sibling contact overview
                    </div>
                    <p className="page-subtitle !mt-1">
                        {dash(detail?.enquiryId)}
                        {detail?.studentName ? ` · ${detail.studentName}` : ''}
                    </p>
                </div>
            }
            renderComponent={() => overviewBody}
        />
    );
};

export default SiblingOverviewModal;
