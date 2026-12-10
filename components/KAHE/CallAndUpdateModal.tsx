import React, { useEffect, useState } from 'react';
import { ChevronDown, Phone, Save } from 'lucide-react';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import CustomeDatePicker from '@/common_component/datePicker';
import {
    CONTACT_COUNSELLOR_OPTIONS,
    CONTACT_FORM_COURSE_OPTIONS,
    CONTACT_FORM_INSTITUTION_OPTIONS,
    CONTACT_FORM_SPECIALIZATION_OPTIONS,
    CONTACT_GENDER_OPTIONS_WITH_UNKNOWN,
    CONTACT_REFERENCE_OPTIONS,
    CONTACT_RELATION_OPTIONS,
    CONTACT_SESSION_MODE_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';

type Option = { value: string | number; label: string };

const OUTCOMES = [
    { id: 'interested', label: 'Interested', hint: 'Counts as Attempt + Successful Contact' },
    { id: 'callback', label: 'Callback', hint: 'Counts as Call Attempt only' },
    { id: 'counselling', label: 'Counselling Needed', hint: 'Counts as Attempt + Successful Contact' },
    { id: 'no_answer', label: 'No Answer', hint: 'Counts as Call Attempt only' },
    { id: 'busy', label: 'Busy', hint: 'Counts as Call Attempt only' },
    { id: 'not_interested', label: 'Not Interested', hint: 'Counts as Attempt + Successful Contact' },
    { id: 'wrong', label: 'Wrong Number', hint: 'Counts as Call Attempt only' },
] as const;

const NEXT_ACTIONS = [
    { id: 'complete', label: 'Complete Follow-up' },
    { id: 'schedule', label: 'Schedule Next Follow-up' },
    { id: 'refer', label: 'Refer to Counsellor' },
] as const;

const nextActionForOutcome = (outcomeId: (typeof OUTCOMES)[number]['id']): (typeof NEXT_ACTIONS)[number]['id'] => {
    if (outcomeId === 'counselling') return 'refer';
    if (outcomeId === 'interested' || outcomeId === 'callback') return 'schedule';
    return 'complete';
};

const ACADEMIC_TRACKS = ['12th Completed / UG Admission', 'UG Completed / PG Admission', 'Diploma / Lateral Entry'] as const;

const GENDER_OPTIONS: Option[] = CONTACT_GENDER_OPTIONS_WITH_UNKNOWN;
const RELATION_OPTIONS: Option[] = CONTACT_RELATION_OPTIONS;
const INSTITUTION_OPTIONS: Option[] = CONTACT_FORM_INSTITUTION_OPTIONS.filter((o) => o.value !== '');
const COURSE_OPTIONS: Option[] = CONTACT_FORM_COURSE_OPTIONS.filter((o) => o.value !== '');
const SPECIALIZATION_OPTIONS: Option[] = CONTACT_FORM_SPECIALIZATION_OPTIONS;
const REFERENCE_OPTIONS: Option[] = CONTACT_REFERENCE_OPTIONS;
const COUNSELLOR_OPTIONS: Option[] = CONTACT_COUNSELLOR_OPTIONS;
const SESSION_OPTIONS: Option[] = CONTACT_SESSION_MODE_OPTIONS;

export interface CallAndUpdateModalProps {
    open: boolean;
    onClose: () => void;
    studentName?: string;
    recordNumber?: string;
    mobile?: string;
    email?: string;
    parentName?: string;
    parentRelation?: string;
    parentMobile?: string;
    qualification?: string;
    statusBadge?: string;
    institutionShort?: string;
    course?: string;
    city?: string;
    callsAttempted?: number;
    callsConnected?: number;
    scheduledAt?: string;
    referredCounsellor?: string;
    /** Submit button label — page can override (default: Save Activity & Update) */
    submitLabel?: string;
    onSave?: (payload: {
        outcome: string;
        outcomeLabel: string;
        remarks: string;
        nextAction: string;
        followUpDate: Date | null;
        followUpTime: string;
        countsConnected: boolean;
        referredCounsellor?: string;
    }) => void;
}

const parseScheduledDateAndTime = (scheduledAtStr: string): { date: Date; time: string } => {
    const trimmed = String(scheduledAtStr || '').trim();
    const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})\s+(.+)$/);
    if (match) {
        const [, y, m, d, t] = match;
        return { date: new Date(Number(y), Number(m) - 1, Number(d)), time: t };
    }
    return { date: new Date(2026, 11, 7), time: '11:00 AM' };
};

const CallAndUpdateModal: React.FC<CallAndUpdateModalProps> = ({
    open,
    onClose,
    studentName = 'Harishankar Balasubramanian',
    recordNumber = 'REC-2026-00101',
    mobile = '98431 55210',
    email = 'harishankar.b@gmail.com',
    parentName = 'Balasubramanian S.',
    parentRelation = 'Father',
    parentMobile = '94430 11820',
    qualification = '12th / HSC',
    statusBadge = 'Counselling',
    institutionShort = 'KCE',
    course = 'B.E. Computer Science & Engineering',
    city = 'Coimbatore',
    callsAttempted = 3,
    callsConnected = 3,
    scheduledAt = '2026-12-07 11:00 AM',
    referredCounsellor,
    submitLabel = 'Save Activity & Update',
    onSave,
}) => {
    const initialSchedule = parseScheduledDateAndTime(scheduledAt);
    const [infoOpen, setInfoOpen] = useState(false);
    const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number]['id']>('interested');
    const [remarks, setRemarks] = useState('');
    const [errors, setErrors] = useState<{
        remarks?: string;
        nextAction?: string;
        followUpDate?: string;
        followUpTime?: string;
    }>({});
    const [nextAction, setNextAction] = useState<(typeof NEXT_ACTIONS)[number]['id']>('schedule');
    const [academicTrack, setAcademicTrack] = useState<(typeof ACADEMIC_TRACKS)[number]>('12th Completed / UG Admission');
    const [resultPending, setResultPending] = useState(true);
    const [entryType, setEntryType] = useState<'regular' | 'lateral'>('regular');
    const [followUpDate, setFollowUpDate] = useState<Date | null>(initialSchedule.date);
    const [followUpTime, setFollowUpTime] = useState(initialSchedule.time);
    const [apptDate, setApptDate] = useState<Date | null>(initialSchedule.date);
    const [apptTime, setApptTime] = useState('03:00 PM');
    const [referralReason, setReferralReason] = useState('');
    const [counsellor, setCounsellor] = useState(COUNSELLOR_OPTIONS[0]);
    const [sessionMode, setSessionMode] = useState(SESSION_OPTIONS[0]);

    const [form, setForm] = useState({
        studentName,
        mobile,
        email,
        dob: null as Date | null,
        gender: GENDER_OPTIONS[0],
        city,
        parentName,
        relation: RELATION_OPTIONS.find((r) => r.label.toLowerCase() === parentRelation.toLowerCase()) || RELATION_OPTIONS[0],
        parentMobile,
        qualification,
        school: 'Kongu Vellalar Matric Hr. Sec. School',
        board: 'Tamil Nadu State Board',
        stream: 'Maths, Physics, Chemistry, Computer Science',
        marks10th: '',
        marks12th: '',
        ugMarks: '',
        entranceScore: '',
        diplomaMarks: '',
        cutoff: '',
        year: '2026',
        institution: INSTITUTION_OPTIONS[0],
        course: COURSE_OPTIONS[0],
        specialization: SPECIALIZATION_OPTIONS[0],
        reference: REFERENCE_OPTIONS[0],
        schoolDesk: '',
        contactNotes: '',
    });

    useEffect(() => {
        if (!open) return;
        const parsed = parseScheduledDateAndTime(scheduledAt);
        setInfoOpen(false);
        setOutcome('interested');
        setRemarks('');
        setErrors({});
        setNextAction(nextActionForOutcome('interested'));
        setAcademicTrack('12th Completed / UG Admission');
        setResultPending(true);
        setEntryType('regular');
        setFollowUpDate(parsed.date);
        setFollowUpTime(parsed.time);
        setApptDate(parsed.date);
        setApptTime('03:00 PM');
        setReferralReason('');
        const matchedCounsellor = referredCounsellor
            ? COUNSELLOR_OPTIONS.find((c) =>
                  c.label.toLowerCase().includes(referredCounsellor.toLowerCase())
              ) || { value: referredCounsellor, label: referredCounsellor }
            : COUNSELLOR_OPTIONS[0];
        setCounsellor(matchedCounsellor);
        setSessionMode(SESSION_OPTIONS[0]);
        setForm((p) => ({
            ...p,
            studentName,
            mobile,
            email,
            city,
            parentName,
            relation: RELATION_OPTIONS.find((r) => r.label.toLowerCase() === parentRelation.toLowerCase()) || RELATION_OPTIONS[0],
            parentMobile,
            qualification,
        }));
    }, [open, studentName, mobile, email, city, parentName, parentRelation, parentMobile, qualification, scheduledAt]);

    const selectedOutcome = OUTCOMES.find((o) => o.id === outcome);

    const pendingLabel =
        academicTrack === '12th Completed / UG Admission'
            ? '12th Result Pending'
            : academicTrack === 'UG Completed / PG Admission'
              ? 'UG Result Pending'
              : 'Diploma Result Pending';

    return (
        <Modal
            open={open}
            close={onClose}
            maxWidth="max-w-3xl"
            zClass="z-[80]"
            addHeader={
                <div className="flex items-start gap-3 py-1 pr-6">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-soft-green text-[#125d3b]">
                        <Phone className="h-4 w-4" />
                    </div>
                    <div>
                        <div className="detail-section-title !text-[16px]">Call &amp; Update</div>
                        <p className="detail-section-helper !mt-1">
                            Record No. {recordNumber}
                            <span className="detail-meta-sep">·</span>
                            {mobile}
                        </p>
                    </div>
                </div>
            }
            renderComponent={() => (
                <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
                    <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="detail-meta-strong text-[14px]">{studentName}</span>
                            <span className="badge-stage-warning !py-0.5 !text-[11px]">{statusBadge}</span>
                            {referredCounsellor && (
                                <span className="badge-soft-green !py-0.5 !text-[11px] font-semibold">
                                    Referred Counsellor: {referredCounsellor}
                                </span>
                            )}
                        </div>
                        <p className="detail-field-label mt-1">
                            {institutionShort} · {course} · {city}
                        </p>
                        <p className="detail-field-label mt-1">
                            <span className="font-bold text-primary">
                                {callsAttempted} attempts · {callsConnected} connected
                            </span>
                        </p>
                        <p className="detail-field-label mt-0.5">Scheduled: {scheduledAt}</p>
                    </div>

                    {/* Student Information Collection */}
                    <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
                        <button
                            type="button"
                            onClick={() => setInfoOpen((v) => !v)}
                            className="flex w-full items-center justify-between gap-3 bg-white px-4 py-3 text-left dark:bg-[#0e1726]"
                        >
                            <span className="detail-section-title">Student Information Collection</span>
                            <span className="btn-modal-outline !gap-1 !px-2.5 !py-1.5 !text-[12px]">
                                Save Partial or Full
                                <ChevronDown className={`h-3.5 w-3.5 transition ${infoOpen ? 'rotate-180' : ''}`} />
                            </span>
                        </button>

                        {infoOpen && (
                            <div className="space-y-4 border-t border-gray-100 px-4 py-4 dark:border-gray-800">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <TextInput title="Student Name" value={form.studentName} onChange={(v: string) => setForm((p) => ({ ...p, studentName: v }))} />
                                    <TextInput title="Mobile Number" value={form.mobile} onChange={(v: string) => setForm((p) => ({ ...p, mobile: v }))} />
                                    <TextInput title="Email Address" value={form.email} onChange={(v: string) => setForm((p) => ({ ...p, email: v }))} />
                                    <CustomeDatePicker title="Date of Birth" value={form.dob} onChange={(d: Date | null) => setForm((p) => ({ ...p, dob: d }))} placeholder="dd-mm-yyyy" showTimeSelect={false} dateFormat="dd-MM-yyyy" showCalendarIcon />
                                    <CustomSelect title="Gender" options={GENDER_OPTIONS} value={form.gender} onChange={(o) => setForm((p) => ({ ...p, gender: o || GENDER_OPTIONS[0] }))} isClearable={false} />
                                    <TextInput title="City / District" value={form.city} onChange={(v: string) => setForm((p) => ({ ...p, city: v }))} />
                                </div>

                                <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                        <TextInput title="Parent / Guardian Name" value={form.parentName} onChange={(v: string) => setForm((p) => ({ ...p, parentName: v }))} />
                                        <CustomSelect title="Relation" options={RELATION_OPTIONS} value={form.relation} onChange={(o) => setForm((p) => ({ ...p, relation: o || RELATION_OPTIONS[0] }))} isClearable={false} />
                                        <TextInput title="Parent Mobile" value={form.parentMobile} onChange={(v: string) => setForm((p) => ({ ...p, parentMobile: v }))} />
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                        <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md bg-[#F1F5F3] p-1">
                                            {ACADEMIC_TRACKS.map((track) => (
                                                <button
                                                    key={track}
                                                    type="button"
                                                    onClick={() => setAcademicTrack(track)}
                                                    className={`rounded-md px-3 py-1.5 text-[12px] transition ${
                                                        academicTrack === track
                                                            ? 'border border-gray-300 bg-white font-bold text-gray-900 shadow-sm'
                                                            : 'font-semibold text-gray-500'
                                                    }`}
                                                >
                                                    {track}
                                                </button>
                                            ))}
                                        </div>
                                        <CheckboxInput checked={resultPending} onChange={setResultPending} label={pendingLabel} />
                                    </div>

                                    {academicTrack === 'Diploma / Lateral Entry' && (
                                        <div className="mb-4 flex flex-col gap-2 rounded-md border border-gray-200 bg-[#F8FAF9] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700">
                                            <span className="text-[13px] font-medium text-gray-700">Admission Entry Type</span>
                                            <div className="inline-flex gap-1 rounded-md bg-[#F1F5F3] p-0.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setEntryType('regular')}
                                                    className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${
                                                        entryType === 'regular' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
                                                    }`}
                                                >
                                                    Regular
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setEntryType('lateral')}
                                                    className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${
                                                        entryType === 'lateral' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
                                                    }`}
                                                >
                                                    Lateral Entry – Direct Second Year
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        {academicTrack === '12th Completed / UG Admission' && (
                                            <>
                                                <TextInput title="Qualification / Exam" value={form.qualification} onChange={(v: string) => setForm((p) => ({ ...p, qualification: v }))} />
                                                <TextInput title="School Name" value={form.school} onChange={(v: string) => setForm((p) => ({ ...p, school: v }))} />
                                                <TextInput title="Board" value={form.board} onChange={(v: string) => setForm((p) => ({ ...p, board: v }))} />
                                                <TextInput title="Stream / Subjects" value={form.stream} onChange={(v: string) => setForm((p) => ({ ...p, stream: v }))} />
                                                <TextInput title="10th Marks (%)" value={form.marks10th} onChange={(v: string) => setForm((p) => ({ ...p, marks10th: v }))} placeholder="e.g. 88.5%" />
                                                <TextInput title="Passing / Appearing Year" value={form.year} onChange={(v: string) => setForm((p) => ({ ...p, year: v }))} />
                                                {!resultPending && (
                                                    <>
                                                        <TextInput title="12th Marks (%)" value={form.marks12th} onChange={(v: string) => setForm((p) => ({ ...p, marks12th: v }))} placeholder="e.g. 88.5%" />
                                                        <TextInput title="Cutoff / Entrance Score" value={form.cutoff} onChange={(v: string) => setForm((p) => ({ ...p, cutoff: v }))} placeholder="e.g. 176.5 / 200" />
                                                    </>
                                                )}
                                            </>
                                        )}

                                        {academicTrack === 'UG Completed / PG Admission' && (
                                            <>
                                                <TextInput title="UG Qualification / Degree" value={form.qualification} onChange={(v: string) => setForm((p) => ({ ...p, qualification: v }))} />
                                                <TextInput title="UG Institution / College" value={form.school} onChange={(v: string) => setForm((p) => ({ ...p, school: v }))} />
                                                <TextInput title="University" value={form.board} onChange={(v: string) => setForm((p) => ({ ...p, board: v }))} />
                                                <TextInput title="Branch / Specialization" value={form.stream} onChange={(v: string) => setForm((p) => ({ ...p, stream: v }))} />
                                                <TextInput title="10th Marks (%)" value={form.marks10th} onChange={(v: string) => setForm((p) => ({ ...p, marks10th: v }))} placeholder="e.g. 88.5%" />
                                                <TextInput title="12th Marks (%) — Optional" value={form.marks12th} onChange={(v: string) => setForm((p) => ({ ...p, marks12th: v }))} placeholder="e.g. 85.0%" />
                                                <TextInput title="Passing / Appearing Year" value={form.year} onChange={(v: string) => setForm((p) => ({ ...p, year: v }))} />
                                                {!resultPending && (
                                                    <>
                                                        <TextInput title="UG Marks / CGPA" value={form.ugMarks} onChange={(v: string) => setForm((p) => ({ ...p, ugMarks: v }))} placeholder="e.g. 8.2 CGPA" />
                                                        <div className="sm:col-span-2">
                                                            <TextInput title="Entrance Score (TANCET / MAT / GATE)" value={form.entranceScore} onChange={(v: string) => setForm((p) => ({ ...p, entranceScore: v }))} placeholder="e.g. TANCET 58" />
                                                        </div>
                                                    </>
                                                )}
                                            </>
                                        )}

                                        {academicTrack === 'Diploma / Lateral Entry' && (
                                            <>
                                                <TextInput title="Diploma Programme" value={form.qualification} onChange={(v: string) => setForm((p) => ({ ...p, qualification: v }))} />
                                                <TextInput title="Diploma Institution / Polytechnic" value={form.school} onChange={(v: string) => setForm((p) => ({ ...p, school: v }))} />
                                                <TextInput title="Board (e.g. DOTE)" value={form.board} onChange={(v: string) => setForm((p) => ({ ...p, board: v }))} />
                                                <TextInput title="Branch / Specialization" value={form.stream} onChange={(v: string) => setForm((p) => ({ ...p, stream: v }))} />
                                                <TextInput title="10th Marks (%) — Optional" value={form.marks10th} onChange={(v: string) => setForm((p) => ({ ...p, marks10th: v }))} placeholder="e.g. 88.5%" />
                                                <TextInput title="Passing / Appearing Year" value={form.year} onChange={(v: string) => setForm((p) => ({ ...p, year: v }))} />
                                                {!resultPending && (
                                                    <>
                                                        <TextInput title="Diploma Marks / CGPA" value={form.diplomaMarks} onChange={(v: string) => setForm((p) => ({ ...p, diplomaMarks: v }))} placeholder="e.g. 8.2 CGPA" />
                                                        <TextInput title="Cutoff / Entrance Score" value={form.cutoff} onChange={(v: string) => setForm((p) => ({ ...p, cutoff: v }))} placeholder="e.g. 87.5%" />
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </div>

                                    <div className="mt-4 space-y-4 border-t border-gray-100 pt-4 dark:border-gray-800">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <CustomSelect title="Preferred Institution" options={INSTITUTION_OPTIONS} value={form.institution} onChange={(o) => setForm((p) => ({ ...p, institution: o || INSTITUTION_OPTIONS[0] }))} isClearable={false} />
                                            <CustomSelect title="Interested Course" options={COURSE_OPTIONS} value={form.course} onChange={(o) => setForm((p) => ({ ...p, course: o || COURSE_OPTIONS[0] }))} isClearable={false} />
                                        </div>
                                        <CustomSelect title="Specialization" options={SPECIALIZATION_OPTIONS} value={form.specialization} onChange={(o) => setForm((p) => ({ ...p, specialization: o || SPECIALIZATION_OPTIONS[0] }))} isClearable={false} />
                                        <CustomSelect title="Reference Source" options={REFERENCE_OPTIONS} value={form.reference} onChange={(o) => setForm((p) => ({ ...p, reference: o || REFERENCE_OPTIONS[0] }))} isClearable={false} />
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <TextInput title="School / Guidance Desk Name" value={form.schoolDesk} onChange={(v: string) => setForm((p) => ({ ...p, schoolDesk: v }))} />
                                            <TextInput title="Contact / Notes" value={form.contactNotes} onChange={(v: string) => setForm((p) => ({ ...p, contactNotes: v }))} />
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="detail-field-label">Save available fields now without requiring unavailable details.</p>
                                            <button type="button" className="btn-soft-green">
                                                <Save className="h-3.5 w-3.5" />
                                                Save Partial Details
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Call Outcome */}
                    <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <label className="field-label !mb-0">
                                Call Outcome <span className="text-red-500">*</span>
                            </label>
                            <span className="detail-field-label">{selectedOutcome?.hint}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {OUTCOMES.map((item) => {
                                const active = outcome === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => {
                                            setOutcome(item.id);
                                            setNextAction(nextActionForOutcome(item.id));
                                        }}
                                        className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                            active
                                                ? 'border-[#246B45] bg-[#e8f3ee] text-dgreen'
                                                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <TextArea
                        title="Call Remarks"
                        required
                        value={remarks}
                        onChange={(v: string) => {
                            setRemarks(v);
                            if (errors.remarks) setErrors((prev) => ({ ...prev, remarks: undefined }));
                        }}
                        error={errors.remarks}
                        rows={3}
                        placeholder="Summarize call attempt or conversation with student/parent..."
                    />

                    {/* Next Action */}
                    <div>
                        <label className="field-label">
                            Next Action <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {NEXT_ACTIONS.map((action) => {
                                const active = nextAction === action.id;
                                return (
                                    <button
                                        key={action.id}
                                        type="button"
                                        onClick={() => {
                                            setNextAction(action.id);
                                            setErrors((prev) => ({
                                                ...prev,
                                                nextAction: undefined,
                                                followUpDate: undefined,
                                                followUpTime: undefined,
                                            }));
                                        }}
                                        className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                            active
                                                ? 'border-[#246B45] bg-green text-white'
                                                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                                        }`}
                                    >
                                        {action.label}
                                    </button>
                                );
                            })}
                        </div>
                        {errors.nextAction && (
                            <p className="mt-1 text-xs text-red-600">{errors.nextAction}</p>
                        )}

                        {nextAction === 'schedule' && (
                            <div className="mt-3 grid grid-cols-1 gap-4 rounded-md border border-gray-200 p-4 sm:grid-cols-2 dark:border-gray-700">
                                <CustomeDatePicker
                                    title="Follow-up Date"
                                    required
                                    value={followUpDate}
                                    onChange={(d: Date | null) => {
                                        setFollowUpDate(d);
                                        if (errors.followUpDate) {
                                            setErrors((prev) => ({ ...prev, followUpDate: undefined }));
                                        }
                                    }}
                                    error={errors.followUpDate}
                                    placeholder="07-12-2026"
                                    showTimeSelect={false}
                                    dateFormat="dd-MM-yyyy"
                                    showCalendarIcon
                                />
                                <TextInput
                                    title="Preferred Time"
                                    required
                                    value={followUpTime}
                                    onChange={(v: string) => {
                                        setFollowUpTime(v);
                                        if (errors.followUpTime) {
                                            setErrors((prev) => ({ ...prev, followUpTime: undefined }));
                                        }
                                    }}
                                    error={errors.followUpTime}
                                    placeholder="11:00 AM"
                                />
                            </div>
                        )}

                        {nextAction === 'refer' && (
                            <div className="referral-panel mt-3 space-y-4">
                                <div className="referral-panel-title">Counsellor Referral &amp; Appointment</div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <CustomSelect title="Counsellor" options={COUNSELLOR_OPTIONS} value={counsellor} onChange={(o) => setCounsellor(o || COUNSELLOR_OPTIONS[0])} isClearable={false} />
                                    <CustomSelect title="Session Mode" options={SESSION_OPTIONS} value={sessionMode} onChange={(o) => setSessionMode(o || SESSION_OPTIONS[0])} isClearable={false} />
                                    <CustomeDatePicker title="Appointment Date" value={apptDate} onChange={setApptDate} placeholder="dd-mm-yyyy" showTimeSelect={false} dateFormat="dd-MM-yyyy" showCalendarIcon />
                                    <TextInput title="Time" value={apptTime} onChange={setApptTime} />
                                </div>
                                <TextInput
                                    title="Referral Reason"
                                    value={referralReason}
                                    onChange={setReferralReason}
                                    placeholder="e.g. Scholarship slab evaluation / branch comparison"
                                />
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button type="button" onClick={onClose} className="btn-modal-outline">
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                const nextErrors: {
                                    remarks?: string;
                                    nextAction?: string;
                                    followUpDate?: string;
                                    followUpTime?: string;
                                } = {};
                                if (!remarks.trim()) {
                                    nextErrors.remarks = 'Please enter call remarks';
                                }
                                if (!nextAction) {
                                    nextErrors.nextAction = 'Please select a next action';
                                }
                                if (nextAction === 'schedule') {
                                    if (!followUpDate) {
                                        nextErrors.followUpDate = 'Please select a follow-up date';
                                    }
                                    if (!followUpTime.trim()) {
                                        nextErrors.followUpTime = 'Please enter preferred time';
                                    }
                                }
                                if (Object.keys(nextErrors).length > 0) {
                                    setErrors(nextErrors);
                                    return;
                                }
                                setErrors({});
                                const countsConnected = ['interested', 'counselling', 'not_interested'].includes(outcome);
                                onSave?.({
                                    outcome,
                                    outcomeLabel: selectedOutcome?.label || 'Interested',
                                    remarks: remarks.trim(),
                                    nextAction,
                                    followUpDate,
                                    followUpTime: followUpTime.trim(),
                                    countsConnected,
                                    referredCounsellor:
                                        nextAction === 'refer' ? counsellor.label : referredCounsellor,
                                });
                                onClose();
                            }}
                            className="btn-modal-solid"
                        >
                            {submitLabel}
                        </button>
                    </div>
                </div>
            )}
        />
    );
};

export default CallAndUpdateModal;
