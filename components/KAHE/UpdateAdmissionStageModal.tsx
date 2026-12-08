import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CustomeDatePicker from '@/common_component/datePicker';

type Option = { value: string | number; label: string };

const STAGE_OPTIONS: Option[] = [
    { value: 'new', label: 'New Lead' },
    { value: 'interested', label: 'Interested' },
    { value: 'counselling', label: 'Counselling' },
    { value: 'applied', label: 'Applied' },
    { value: 'documents', label: 'Documents Pending' },
    { value: 'fee', label: 'Fee Pending' },
    { value: 'admitted', label: 'Admitted' },
    { value: 'not_interested', label: 'Not Interested' },
];

export interface UpdateAdmissionStageModalProps {
    open: boolean;
    onClose: () => void;
    studentName?: string;
    recordNumber?: string;
    institutionShort?: string;
    currentStage?: string;
    initialTargetStage?: string;
    /** Submit button label — page can override (default: Confirm Stage Update) */
    submitLabel?: string;
    onConfirm?: (payload: {
        stage: Option;
        applicationNo: string;
        applicationDate: Date | null;
        notes: string;
    }) => void;
}

const deriveApplicationNumber = (recordNumber: string) =>
    recordNumber ? recordNumber.replace(/^REC-/i, 'APP-') : 'APP-2026-00101';

const UpdateAdmissionStageModal: React.FC<UpdateAdmissionStageModalProps> = ({
    open,
    onClose,
    studentName = 'Harishankar Balasubramanian',
    recordNumber = 'REC-2026-00101',
    institutionShort = 'KCE',
    currentStage = 'Counselling',
    initialTargetStage,
    submitLabel = 'Confirm Stage Update',
    onConfirm,
}) => {
    const [moveTo, setMoveTo] = useState<Option>(STAGE_OPTIONS.find((s) => s.value === 'applied') || STAGE_OPTIONS[3]);
    const [applicationNo, setApplicationNo] = useState(() => deriveApplicationNumber(recordNumber));
    const [applicationDate, setApplicationDate] = useState<Date | null>(new Date(2026, 11, 7));
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (!open) return;
        const matched = initialTargetStage
            ? STAGE_OPTIONS.find(
                  (s) =>
                      s.label.toLowerCase() === initialTargetStage.toLowerCase() ||
                      String(s.value).toLowerCase() === initialTargetStage.toLowerCase()
              )
            : null;
        setMoveTo(matched || STAGE_OPTIONS.find((s) => s.value === 'applied') || STAGE_OPTIONS[3]);
        setApplicationNo(deriveApplicationNumber(recordNumber));
        setApplicationDate(new Date(2026, 11, 7));
        setNotes('');
    }, [open, initialTargetStage, recordNumber]);

    const handleConfirm = () => {
        onConfirm?.({
            stage: moveTo,
            applicationNo,
            applicationDate,
            notes,
        });
        onClose();
    };

    return (
        <Modal
            open={open}
            close={onClose}
            maxWidth="max-w-xl"
            zClass="z-[80]"
            addHeader={
                <div className="py-1 pr-6">
                    <div className="detail-section-title !text-[16px]">Update Admission Stage</div>
                    <p className="detail-section-helper !mt-1">
                        {studentName}
                        <span className="detail-meta-sep">·</span>
                        Record No. {recordNumber}
                        <span className="detail-meta-sep">·</span>
                        {institutionShort}
                    </p>
                </div>
            }
            renderComponent={() => (
                <div className="space-y-4">
                    <div className="detail-strip rounded-md border border-gray-200 px-4 py-4 dark:border-gray-700">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
                            <div className="shrink-0">
                                <div className="field-label">Current Stage</div>
                                <div className="flex h-[42px] items-center">
                                    <span className="badge-stage-warning">{currentStage}</span>
                                </div>
                            </div>

                            <div className="flex h-[42px] shrink-0 items-center justify-center text-gray-500">
                                <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <CustomSelect
                                    title="Move to Stage"
                                    options={STAGE_OPTIONS}
                                    value={moveTo}
                                    onChange={(o) => setMoveTo(o || STAGE_OPTIONS[3])}
                                    isClearable={false}
                                    isSearchable={false}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                        <TextInput
                            title="Application Number"
                            required
                            value={applicationNo}
                            onChange={setApplicationNo}
                            placeholder={deriveApplicationNumber(recordNumber)}
                        />
                        <CustomeDatePicker
                            title="Application Date"
                            value={applicationDate}
                            onChange={setApplicationDate}
                            placeholder="07-12-2026"
                            showTimeSelect={false}
                            dateFormat="dd-MM-yyyy"
                            showCalendarIcon
                        />
                    </div>

                    <TextArea
                        title="Application Notes"
                        value={notes}
                        onChange={setNotes}
                        rows={3}
                        placeholder="Documents submitted, allotment quota, or fee payment status..."
                    />

                    <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button type="button" onClick={onClose} className="btn-modal-outline">
                            Cancel
                        </button>
                        <button type="button" onClick={handleConfirm} className="btn-modal-solid">
                            {submitLabel}
                        </button>
                    </div>
                </div>
            )}
        />
    );
};

export default UpdateAdmissionStageModal;
