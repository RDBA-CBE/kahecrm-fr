import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import CustomeDatePicker from '@/common_component/datePicker';

type Option = { value: string | number; label: string };

const BASE_STAGE_OPTIONS: Option[] = [
    { value: 'new', label: 'New' },
    { value: 'contacted', label: 'Contacted' },
    { value: 'interested', label: 'Interested' },
    { value: 'counselling', label: 'Counselling' },
    { value: 'applied', label: 'Applied' },
    { value: 'admitted', label: 'Admitted' },
];

const CALL_OUTCOME_OPTIONS: Option[] = [
    { value: 'interested', label: 'Interested' },
    { value: 'call_later', label: 'Call Later' },
    { value: 'no_answer', label: 'No Answer' },
    { value: 'busy', label: 'Busy' },
    { value: 'not_interested', label: 'Not Interested' },
    { value: 'wrong_number', label: 'Wrong Number' },
    { value: 'counselling_needed', label: 'Counselling Needed' },
];

const COURSE_OPTIONS: Option[] = [
    { value: 'cse', label: 'B.E. Computer Science & Engineering' },
    { value: 'ai', label: 'B.Tech. AI & Machine Learning' },
    { value: 'ece', label: 'B.E. ECE' },
    { value: 'mech', label: 'B.E. Mechanical' },
    { value: 'bpharm', label: 'B.Pharm' },
];

const COUNSELLOR_OPTIONS: Option[] = [
    { value: 'rajesh', label: 'Prof. Rajesh Kumar' },
    { value: 'kavitha', label: 'Dr. Kavitha Rajan' },
    { value: 'meena', label: 'Ms. Meena Krishnan' },
];

const SESSION_MODE_OPTIONS: Option[] = [
    { value: 'campus', label: 'On-Campus' },
    { value: 'online', label: 'Online' },
    { value: 'phone', label: 'Phone' },
];

export interface UpdateAdmissionStagePayload {
    stage: Option;
    reason?: string;
    callOutcome?: Option | null;
    conversationSummary?: string;
    interestedCourse?: Option | null;
    scheduleFollowUp?: boolean;
    remarks?: string;
    counsellor?: Option | null;
    sessionMode?: Option | null;
    appointmentDate?: Date | null;
    appointmentTime?: string;
    counsellingReason?: string;
    applicationNo?: string;
    applicationDate?: Date | null;
    applicationNotes?: string;
    verificationRef?: string;
    notes?: string;
}

export interface UpdateAdmissionStageModalProps {
    open: boolean;
    onClose: () => void;
    studentName?: string;
    recordNumber?: string;
    institutionShort?: string;
    currentStage?: string;
    initialTargetStage?: string;
    /** Admin can finalize Admitted; telecaller sees verification warning. */
    mode?: 'admin' | 'telecaller';
    onConfirm?: (payload: UpdateAdmissionStagePayload) => void;
    /** Submit button label — page can override (default: Confirm Stage Update) */
    submitLabel?: string;
   
}

const deriveApplicationNumber = (recordNumber: string) =>
    recordNumber ? recordNumber.replace(/^REC-/i, 'APP-') : 'APP-2026-00101';

const resolveStageOption = (stage?: string, options: Option[] = BASE_STAGE_OPTIONS) => {
    if (!stage) return null;
    const key = stage.toLowerCase().trim();
    return (
        options.find(
            (s) =>
                s.label.toLowerCase() === key ||
                String(s.value).toLowerCase() === key ||
                key.includes(String(s.value))
        ) || null
    );
};

const UpdateAdmissionStageModal: React.FC<UpdateAdmissionStageModalProps> = ({
    open,
    onClose,
    studentName = 'Sabarish Narasimhan',
    recordNumber = 'REC-2026-00122',
    institutionShort = 'KCE',
    currentStage = 'Interested',
    initialTargetStage,
    mode = 'admin',
    submitLabel = 'Confirm Stage Update',
    onConfirm,
}) => {
    const isTelecaller = mode === 'telecaller';

    const stageOptions = useMemo(
        () =>
            BASE_STAGE_OPTIONS.map((opt) =>
                opt.value === 'admitted' && isTelecaller
                    ? { ...opt, label: 'Admitted (Admin Verification Only)' }
                    : opt
            ),
        [isTelecaller]
    );

    const [moveTo, setMoveTo] = useState<Option>(stageOptions[2]);
    const [reason, setReason] = useState('');
    const [callOutcome, setCallOutcome] = useState<Option>(CALL_OUTCOME_OPTIONS[0]);
    const [conversationSummary, setConversationSummary] = useState('');
    const [interestedCourse, setInterestedCourse] = useState<Option>(COURSE_OPTIONS[0]);
    const [scheduleFollowUp, setScheduleFollowUp] = useState(false);
    const [remarks, setRemarks] = useState('');
    const [counsellor, setCounsellor] = useState<Option>(COUNSELLOR_OPTIONS[0]);
    const [sessionMode, setSessionMode] = useState<Option>(SESSION_MODE_OPTIONS[0]);
    const [appointmentDate, setAppointmentDate] = useState<Date | null>(new Date(2026, 11, 9));
    const [appointmentTime, setAppointmentTime] = useState('11:30 AM');
    const [counsellingReason, setCounsellingReason] = useState('');
    const [applicationNo, setApplicationNo] = useState(() => deriveApplicationNumber(recordNumber));
    const [applicationDate, setApplicationDate] = useState<Date | null>(new Date(2026, 11, 8));
    const [applicationNotes, setApplicationNotes] = useState('');
    const [verificationRef, setVerificationRef] = useState('');
    const [error, setError] = useState('');

    const stageKey = String(moveTo?.value || '').toLowerCase();

    useEffect(() => {
        if (!open) return;
        const matched =
            resolveStageOption(initialTargetStage, stageOptions) ||
            resolveStageOption('interested', stageOptions) ||
            stageOptions[2];
        setMoveTo(matched);
        setReason('');
        setCallOutcome(CALL_OUTCOME_OPTIONS[0]);
        setConversationSummary('');
        setInterestedCourse(COURSE_OPTIONS[0]);
        setScheduleFollowUp(false);
        setRemarks('');
        setCounsellor(COUNSELLOR_OPTIONS[0]);
        setSessionMode(SESSION_MODE_OPTIONS[0]);
        setAppointmentDate(new Date(2026, 11, 9));
        setAppointmentTime('11:30 AM');
        setCounsellingReason('');
        setApplicationNo(deriveApplicationNumber(recordNumber));
        setApplicationDate(new Date(2026, 11, 8));
        setApplicationNotes('');
        setVerificationRef('');
        setError('');
    }, [open, initialTargetStage, recordNumber, stageOptions]);

    const handleConfirm = () => {
        if (stageKey === 'contacted' && !callOutcome) {
            setError('Call outcome is required');
            return;
        }
        if (stageKey === 'counselling') {
            if (!counsellor) {
                setError('Assign counsellor is required');
                return;
            }
            if (!counsellingReason.trim()) {
                setError('Counselling referral reason is required');
                return;
            }
        }
        if (stageKey === 'applied' && !applicationNo.trim()) {
            setError('Application number is required');
            return;
        }
        if (stageKey === 'admitted' && !isTelecaller && !verificationRef.trim()) {
            setError('Fee receipt / verification reference ID is required');
            return;
        }

        // Telecaller cannot finalize Admitted — guide them to Applied.
        const confirmedStage =
            stageKey === 'admitted' && isTelecaller
                ? stageOptions.find((s) => s.value === 'applied') || moveTo
                : {
                      value: moveTo.value,
                      label: BASE_STAGE_OPTIONS.find((s) => s.value === moveTo.value)?.label || moveTo.label,
                  };

        onConfirm?.({
            stage: confirmedStage,
            reason,
            callOutcome,
            conversationSummary,
            interestedCourse,
            scheduleFollowUp,
            remarks,
            counsellor,
            sessionMode,
            appointmentDate,
            appointmentTime,
            counsellingReason,
            applicationNo,
            applicationDate,
            applicationNotes,
            verificationRef,
        });
        onClose();
    };

    const currentStageBadgeClass =
        String(currentStage).toLowerCase() === 'interested'
            ? 'badge-soft-green'
            : String(currentStage).toLowerCase() === 'new'
              ? 'bg-gray-100 text-secondary'
              : 'badge-soft-green';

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
                                    <span className={`${currentStageBadgeClass} rounded-md px-2.5 py-1 font-semibold`}>
                                        {currentStage}
                                    </span>
                                </div>
                            </div>

                            <div className="flex h-[42px] shrink-0 items-center justify-center text-gray-500">
                                <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                            </div>

                            <div className="min-w-0 flex-1">
                                <CustomSelect
                                    title="Move to Stage"
                                    options={stageOptions}
                                    value={moveTo}
                                    onChange={(o) => {
                                        setError('');
                                        setMoveTo(o || stageOptions[2]);
                                    }}
                                    isClearable={false}
                                    isSearchable={false}
                                />
                            </div>
                        </div>
                    </div>

                    {/* ── New ─────────────────────────────────────────────── */}
                    {stageKey === 'new' && (
                        <TextInput
                            title="Reason for Stage Update"
                            value={reason}
                            onChange={setReason}
                            placeholder="Brief note..."
                        />
                    )}

                    {/* ── Contacted ───────────────────────────────────────── */}
                    {stageKey === 'contacted' && (
                        <>
                            <CustomSelect
                                title="Call Outcome"
                                required
                                options={CALL_OUTCOME_OPTIONS}
                                value={callOutcome}
                                onChange={(o) => setCallOutcome(o || CALL_OUTCOME_OPTIONS[0])}
                                isClearable={false}
                            />
                            <TextArea
                                title="Conversation Summary"
                                value={conversationSummary}
                                onChange={setConversationSummary}
                                rows={3}
                                placeholder="Record student response or preferred callback time..."
                            />
                        </>
                    )}

                    {/* ── Interested ──────────────────────────────────────── */}
                    {stageKey === 'interested' && (
                        <>
                            <CustomSelect
                                title="Interested Course"
                                options={COURSE_OPTIONS}
                                value={interestedCourse}
                                onChange={(o) => setInterestedCourse(o || COURSE_OPTIONS[0])}
                                isClearable={false}
                            />
                            <CheckboxInput
                                checked={scheduleFollowUp}
                                onChange={setScheduleFollowUp}
                                label="Schedule next follow-up call"
                            />
                            <TextArea
                                title="Remarks"
                                value={remarks}
                                onChange={setRemarks}
                                rows={3}
                                placeholder="Course preference, hostel/scholarship query..."
                            />
                        </>
                    )}

                    {/* ── Counselling ─────────────────────────────────────── */}
                    {stageKey === 'counselling' && (
                        <>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <CustomSelect
                                    title="Assign Counsellor"
                                    required
                                    options={COUNSELLOR_OPTIONS}
                                    value={counsellor}
                                    onChange={(o) => setCounsellor(o || COUNSELLOR_OPTIONS[0])}
                                    isClearable={false}
                                />
                                <CustomSelect
                                    title="Session Mode"
                                    options={SESSION_MODE_OPTIONS}
                                    value={sessionMode}
                                    onChange={(o) => setSessionMode(o || SESSION_MODE_OPTIONS[0])}
                                    isClearable={false}
                                />
                                <CustomeDatePicker
                                    title="Appointment Date"
                                    value={appointmentDate}
                                    onChange={setAppointmentDate}
                                    placeholder="09-12-2026"
                                    showTimeSelect={false}
                                    dateFormat="dd-MM-yyyy"
                                    showCalendarIcon
                                />
                                <TextInput
                                    title="Appointment Time"
                                    value={appointmentTime}
                                    onChange={setAppointmentTime}
                                    placeholder="11:30 AM"
                                />
                            </div>
                            <TextArea
                                title="Counselling Referral Reason"
                                required
                                value={counsellingReason}
                                onChange={setCounsellingReason}
                                rows={3}
                                placeholder="Why does this student require Counsellor guidance?"
                            />
                        </>
                    )}

                    {/* ── Applied ─────────────────────────────────────────── */}
                    {stageKey === 'applied' && (
                        <>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                                    placeholder="08-12-2026"
                                    showTimeSelect={false}
                                    dateFormat="dd-MM-yyyy"
                                    showCalendarIcon
                                />
                            </div>
                            <TextArea
                                title="Application Notes"
                                value={applicationNotes}
                                onChange={setApplicationNotes}
                                rows={3}
                                placeholder="Documents submitted, allotment quota, or fee payment status..."
                            />
                        </>
                    )}

                    {/* ── Admitted: telecaller warning vs admin verification ─ */}
                    {stageKey === 'admitted' && isTelecaller && (
                        <div className="rounded-md border border-[#f0d4a8] bg-[#fff4e5] px-4 py-3 dark:border-amber-800/50 dark:bg-amber-950/30">
                            <p className="body-text leading-relaxed text-[#9a3412] dark:text-amber-200">
                                Final <span className="font-semibold">Admitted</span> status requires Admin
                                verification of the fee receipt and original documents. Please mark this student
                                as <span className="font-semibold">Applied</span> and notify the Admin desk.
                            </p>
                        </div>
                    )}

                    {stageKey === 'admitted' && !isTelecaller && (
                        <>
                            <div className="flex items-start gap-2.5 rounded-md border border-[#bacfc4] bg-[#eaf5ed] px-4 py-3 dark:border-green-900/40 dark:bg-green-950/30">
                                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#246B45]" />
                                <p className="body-text leading-relaxed text-[#1e5631] dark:text-green-200">
                                    Authorized Admin verification confirms seat allotment and records the official
                                    verification reference.
                                </p>
                            </div>
                            <TextInput
                                title="Fee Receipt / Verification Reference ID"
                                required
                                value={verificationRef}
                                onChange={(v) => {
                                    setVerificationRef(v);
                                    setError('');
                                }}
                                placeholder="e.g. KAHE-2026-9041"
                            />
                        </>
                    )}

                    {error && <p className="body-sub-text font-medium text-red-600">{error}</p>}

                    <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button type="button" onClick={onClose} className="btn-modal-outline">
                            Cancel
                        </button>
                        <button type="button" onClick={handleConfirm} className={`btn-modal-solid`} disabled={stageKey === 'admitted' && isTelecaller}>
                        {submitLabel}
                        
                           
                        </button>
                    </div>
                </div>
            )}
        />
    );
};

export default UpdateAdmissionStageModal;
