import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Upload, UserPlus } from 'lucide-react';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import {
    CONTACT_DOCUMENT_OPTIONS,
    CONTACT_FORM_COURSE_OPTIONS,
    CONTACT_FORM_CITY_OPTIONS,
    CONTACT_FORM_INSTITUTION_OPTIONS,
    CONTACT_FORM_LEAD_SOURCE_OPTIONS,
    CONTACT_FORM_SPECIALIZATION_OPTIONS,
    CONTACT_QUALIFYING_BOARD_OPTIONS,
    CONTACT_REFERENCE_OPTIONS,
    CONTACT_RELATION_OPTIONS,
    CONTACT_TELECALLER_OPTIONS,
    getContactCourseOptionsForInstitution,
    getContactSpecializationOptions,
} from '@/components/KAHE/ContactsFilterData';

type Option = { value: string | number; label: string };

const LEAD_SOURCE_OPTIONS: Option[] = CONTACT_FORM_LEAD_SOURCE_OPTIONS;
const RELATION_OPTIONS: Option[] = CONTACT_RELATION_OPTIONS;
const CITY_OPTIONS: Option[] = CONTACT_FORM_CITY_OPTIONS;
const INSTITUTION_OPTIONS: Option[] = CONTACT_FORM_INSTITUTION_OPTIONS;
const REFERENCE_OPTIONS: Option[] = CONTACT_REFERENCE_OPTIONS;
const DOCUMENT_OPTIONS: Option[] = CONTACT_DOCUMENT_OPTIONS;
const TELECALLER_OPTIONS: Option[] = CONTACT_TELECALLER_OPTIONS;
const QUALIFYING_BOARD_OPTIONS: Option[] = CONTACT_QUALIFYING_BOARD_OPTIONS;

const ACADEMIC_TRACKS = ['12th Completed / UG Admission', 'UG Completed / PG Admission', 'Diploma / Lateral Entry'] as const;

interface AddStudentContactModalProps {
    open: boolean;
    onClose: () => void;
    onSave?: (payload: Record<string, any>) => void;
    /** Admin keeps assignment controls; telecaller saves into My Contacts. */
    mode?: 'admin' | 'telecaller';
}

const CollapsibleSection: React.FC<{
    title: string;
    badge?: string;
    open: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}> = ({ title, badge = 'Optional', open, onToggle, children }) => (
    <div className="overflow-hidden rounded-md border border-gray-200 dark:border-gray-700">
        <button
            type="button"
            onClick={onToggle}
            className="flex w-full items-center justify-between gap-3 bg-[#F8FAF9] px-4 py-3 text-left dark:bg-gray-800/60"
        >
            <span className="text-[14px] font-semibold text-gray-900 dark:text-white">{title}</span>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-normal text-gray-500">
                {badge}
                {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
        </button>
        {open && <div className="space-y-4 border-t border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-[#0e1726]">{children}</div>}
    </div>
);

const emptyForm = () => ({
    studentName: '',
    mobile: '',
    leadSource: LEAD_SOURCE_OPTIONS[0],
    email: '',
    city: '',
    parentName: '',
    relation: RELATION_OPTIONS[0],
    parentMobile: '',
    academicTrack: ACADEMIC_TRACKS[0] as (typeof ACADEMIC_TRACKS)[number],
    resultPending: true,
    admissionEntryType: 'regular' as 'regular' | 'lateral',
    qualifyingBoard: '12th / HSC',
    schoolName: '',
    board: '',
    stream: '',
    tenthMarks: '',
    twelfthMarks: '',
    passingYear: '2026',
    institution: INSTITUTION_OPTIONS[0],
    course: CONTACT_FORM_COURSE_OPTIONS[0],
    specialization: CONTACT_FORM_SPECIALIZATION_OPTIONS[0],
    reference: REFERENCE_OPTIONS[0],
    documentType: DOCUMENT_OPTIONS[0],
    documentFile: null as File | null,
    notes: '',
    assignment: 'telecaller' as 'telecaller' | 'unassigned',
    telecaller: TELECALLER_OPTIONS[0],
    errors: {} as Record<string, string>,
});

const AddStudentContactModal: React.FC<AddStudentContactModalProps> = ({
    open,
    onClose,
    onSave,
    mode = 'admin',
}) => {
    const isTelecaller = mode === 'telecaller';
    const [form, setForm] = useState(emptyForm);
    const [leadSourceOptions, setLeadSourceOptions] = useState<Option[]>(LEAD_SOURCE_OPTIONS);
    const [isOpenAddLeadSource, setIsOpenAddLeadSource] = useState(false);
    const [newLeadSourceName, setNewLeadSourceName] = useState('');
    const [newLeadSourceError, setNewLeadSourceError] = useState('');
    const [sections, setSections] = useState({
        emailCity: false,
        parent: false,
        academic: false,
        interest: false,
        reference: false,
        documents: false,
    });

    const setField = (patch: Partial<ReturnType<typeof emptyForm>>) => setForm((prev) => ({ ...prev, ...patch }));

    const institutionKey = String(form.institution?.value ?? '');
    const courseKey = String(form.course?.value ?? '');

    const courseOptions = useMemo(
        () => getContactCourseOptionsForInstitution(institutionKey),
        [institutionKey]
    );

    const specializationOptions = useMemo(
        () => getContactSpecializationOptions(institutionKey, courseKey),
        [institutionKey, courseKey]
    );

    const handleInstitutionChange = (opt: Option | null) => {
        const nextInstitution = opt || INSTITUTION_OPTIONS[0];
        const nextCourses = getContactCourseOptionsForInstitution(String(nextInstitution.value ?? ''));
        const nextCourse = nextCourses[0];
        const nextSpecs = getContactSpecializationOptions(
            String(nextInstitution.value ?? ''),
            String(nextCourse?.value ?? '')
        );
        setField({
            institution: nextInstitution,
            course: nextCourse,
            specialization: nextSpecs[0],
        });
    };

    const handleCourseChange = (opt: Option | null) => {
        const nextCourse = opt
            ? { value: String(opt.value), label: opt.label }
            : courseOptions[0];
        const nextSpecs = getContactSpecializationOptions(institutionKey, String(nextCourse?.value ?? ''));
        const stillValid = nextSpecs.some((s) => s.value === form.specialization?.value);
        setField({
            course: nextCourse,
            specialization: stillValid ? form.specialization : nextSpecs[0],
        });
    };

    const toggleSection = (key: keyof typeof sections) => setSections((prev) => ({ ...prev, [key]: !prev[key] }));

    const resetAndClose = () => {
        setForm(emptyForm());
        setLeadSourceOptions(LEAD_SOURCE_OPTIONS);
        setIsOpenAddLeadSource(false);
        setNewLeadSourceName('');
        setNewLeadSourceError('');
        onClose();
    };

    const handleSaveLeadSource = (e: React.FormEvent) => {
        e.preventDefault();
        const name = newLeadSourceName.trim();
        if (!name) {
            setNewLeadSourceError('Lead source category name is required');
            return;
        }
        const exists = leadSourceOptions.some((o) => o.label.toLowerCase() === name.toLowerCase());
        if (exists) {
            setNewLeadSourceError('This lead source already exists');
            return;
        }
        const option: Option = { value: name.toLowerCase().replace(/\s+/g, '_'), label: name };
        setLeadSourceOptions((prev) => [...prev, option]);
        setField({ leadSource: option });
        setNewLeadSourceName('');
        setNewLeadSourceError('');
        setIsOpenAddLeadSource(false);
    };

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        const errors: Record<string, string> = {};
        if (!form.studentName.trim()) errors.studentName = 'Student name is required';
        if (!form.mobile.trim()) errors.mobile = 'Mobile number is required';
        else if (!/^\d{10}$/.test(form.mobile.replace(/\D/g, '').slice(-10))) errors.mobile = 'Enter a valid 10-digit mobile';

        if (Object.keys(errors).length) {
            setField({ errors });
            return;
        }

        const payload = isTelecaller
            ? { ...form, assignment: 'telecaller' as const, assignToSelf: true, saveTo: 'my_contacts' }
            : form;

        onSave?.(payload);
        resetAndClose();
    };

    return (
        <>
        <Modal
            open={open}
            close={() => {
                // Keep parent modal open while lead-source modal is showing
                if (isOpenAddLeadSource) return;
                resetAndClose();
            }}
            maxWidth="max-w-3xl"
            addHeader={
                <div className="flex items-start gap-3 py-1">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EAF5ED] text-dgreen">
                        <UserPlus className="h-4.5 w-4.5 h-5 w-5" />
                    </div>
                    <div>
                        <div className="section-title !text-[16px] sm:!text-[18px]">Add Student Contact</div>
                        <p className="page-subtitle !mt-0.5">AY 2026–27 · A unique Record Number will be generated automatically</p>
                    </div>
                </div>
            }
            renderComponent={() => (
                <>
                <form onSubmit={handleSave} className="max-h-[70vh] space-y-4 overflow-y-auto pr-1" noValidate>
                    {/* Student Name + Mobile */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <TextInput
                            title="Student Name"
                            required
                            value={form.studentName}
                            onChange={(v: string) => setField({ studentName: v, errors: { ...form.errors, studentName: '' } })}
                            placeholder="e.g. Karthik Subramanian"
                            error={form.errors.studentName}
                        />
                        <TextInput
                            title="Mobile Number"
                            required
                            value={form.mobile}
                            onChange={(v: string) => setField({ mobile: v, errors: { ...form.errors, mobile: '' } })}
                            placeholder="10-digit mobile number"
                            error={form.errors.mobile}
                        />
                    </div>

                    {/* Lead Source */}
                    <div className="rounded-md border border-gray-200 bg-[#F8F9F8] p-4 dark:border-gray-700 dark:bg-gray-800/50">
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <span className="field-label !mb-0">Lead Source Category</span>
                            <button
                                type="button"
                                onClick={() => {
                                    setNewLeadSourceName('');
                                    setNewLeadSourceError('');
                                    setIsOpenAddLeadSource(true);
                                }}
                                className="inline-flex items-center gap-1 text-[13px] font-medium text-dgreen hover:text-[#1a5234]"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                Add New Source
                            </button>
                        </div>
                        <CustomSelect
                            options={leadSourceOptions}
                            value={form.leadSource}
                            onChange={(opt) => setField({ leadSource: opt || leadSourceOptions[0] })}
                            placeholder="Select lead source"
                            isClearable={false}
                        />
                    </div>

                    {/* Email & City */}
                    <CollapsibleSection title="Email & City / District" open={sections.emailCity} onToggle={() => toggleSection('emailCity')}>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <TextInput
                                title="Email Address"
                                value={form.email}
                                onChange={(v: string) => setField({ email: v })}
                                placeholder="student@email.com"
                            />
                            <CustomSelect
                                title="City / District"
                                options={CITY_OPTIONS}
                                value={CITY_OPTIONS.find((o) => o.value === form.city) || null}
                                onChange={(opt) => setField({ city: opt ? String(opt.value) : '' })}
                                placeholder="Select or type city"
                                isClearable
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Parent / Guardian */}
                    <CollapsibleSection title="Parent / Guardian Details" open={sections.parent} onToggle={() => toggleSection('parent')}>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <TextInput
                                title="Parent Name"
                                value={form.parentName}
                                onChange={(v: string) => setField({ parentName: v })}
                                placeholder="Father / Mother / Guardian"
                            />
                            <CustomSelect
                                title="Relation"
                                options={RELATION_OPTIONS}
                                value={form.relation}
                                onChange={(opt) => setField({ relation: opt || RELATION_OPTIONS[0] })}
                            />
                            <TextInput
                                title="Parent Mobile"
                                value={form.parentMobile}
                                onChange={(v: string) => setField({ parentMobile: v })}
                                placeholder="10-digit mobile"
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Academic Details */}
                    <CollapsibleSection
                        title="Academic Details"
                        badge="Optional · Editable later"
                        open={sections.academic}
                        onToggle={() => toggleSection('academic')}
                    >
                        <div className="inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-md bg-[#F1F5F3] p-1 dark:bg-gray-800">
                            {ACADEMIC_TRACKS.map((track) => {
                                const active = form.academicTrack === track;
                                return (
                                    <button
                                        key={track}
                                        type="button"
                                        onClick={() => {
                                            const defaultQualification =
                                                track === 'UG Completed / PG Admission'
                                                    ? 'B.Sc. / B.E.'
                                                    : track === 'Diploma / Lateral Entry'
                                                    ? 'Diploma in Engineering'
                                                    : '12th / HSC';
                                            setField({
                                                academicTrack: track,
                                                qualifyingBoard: defaultQualification,
                                            });
                                        }}
                                        className={`rounded-md px-3 py-1.5 text-[12px] transition sm:text-[13px] ${
                                            active
                                                ? 'bg-white font-bold text-gray-900 shadow-sm dark:bg-[#1a2942] dark:text-white'
                                                : 'font-semibold text-gray-500 hover:text-gray-800'
                                        }`}
                                    >
                                        {track}
                                    </button>
                                );
                            })}
                        </div>

                        <CheckboxInput
                            checked={form.resultPending}
                            onChange={(checked) => setField({ resultPending: checked })}
                            label={
                                form.academicTrack === 'UG Completed / PG Admission'
                                    ? 'UG Final Result Pending'
                                    : form.academicTrack === 'Diploma / Lateral Entry'
                                    ? 'Diploma Result Pending'
                                    : '12th Result Pending'
                            }
                        />

                        {form.academicTrack === 'Diploma / Lateral Entry' && (
                            <div className="rounded-lg border border-gray-200 bg-[#F8FAF9] p-3.5 dark:border-gray-700 dark:bg-gray-800/40">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <span className="text-[13px] font-bold text-gray-900 dark:text-white">
                                        Admission Entry Type
                                    </span>
                                    <div className="inline-flex items-center rounded-md bg-[#EEF2EF] p-0.5 dark:bg-gray-800">
                                        <button
                                            type="button"
                                            onClick={() => setField({ admissionEntryType: 'regular' })}
                                            className={`rounded px-3 py-1.5 text-[12px] font-semibold transition ${
                                                form.admissionEntryType === 'regular'
                                                    ? 'bg-white text-dgreen shadow-sm dark:bg-[#1a2942]'
                                                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                                            }`}
                                        >
                                            Regular
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setField({ admissionEntryType: 'lateral' })}
                                            className={`rounded px-3 py-1.5 text-[12px] font-semibold transition ${
                                                form.admissionEntryType === 'lateral'
                                                    ? 'bg-white text-dgreen shadow-sm dark:bg-[#1a2942]'
                                                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                                            }`}
                                        >
                                            Lateral Entry – Direct Second Year
                                        </button>
                                    </div>
                                </div>
                                {form.admissionEntryType === 'lateral' && (
                                    <p className="mt-2.5 text-[12px] font-medium leading-relaxed text-dgreen">
                                        Eligible for direct 2nd-year B.E. / B.Tech. lateral entry admission across KCE, KIT, and KAHE engineering programmes.
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <TextInput
                                title={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'UG Qualification / Degree'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Diploma Course / Programme'
                                        : 'Qualifying Board / Exam'
                                }
                                value={form.qualifyingBoard}
                                onChange={(v: string) => setField({ qualifyingBoard: v })}
                                placeholder={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'B.Sc. / B.E.'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Diploma in Engineering'
                                        : '12th / HSC'
                                }
                            />
                            <TextInput
                                title={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'UG Institution / College'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Diploma Institution / Polytechnic'
                                        : 'School Name'
                                }
                                value={form.schoolName}
                                onChange={(v: string) => setField({ schoolName: v })}
                                placeholder={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'Optional UG college name'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Optional polytechnic college'
                                        : 'Optional school name'
                                }
                            />
                            <TextInput
                                title={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'University'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'Board (e.g. DOTE)'
                                        : 'Board'
                                }
                                value={form.board}
                                onChange={(v: string) => setField({ board: v })}
                                placeholder={
                                    form.academicTrack === 'UG Completed / PG Admission'
                                        ? 'e.g. Anna University / Bharathiar'
                                        : form.academicTrack === 'Diploma / Lateral Entry'
                                        ? 'e.g. DOTE Tamil Nadu'
                                        : 'e.g. Tamil Nadu State Board / CBSE'
                                }
                            />
                            <TextInput
                                title={
                                    form.academicTrack === '12th Completed / UG Admission'
                                        ? 'Stream / Subjects'
                                        : 'Branch / Specialization'
                                }
                                value={form.stream}
                                onChange={(v: string) => setField({ stream: v })}
                                placeholder={
                                    form.academicTrack === '12th Completed / UG Admission'
                                        ? 'e.g. Maths, Physics, Chemistry, CS'
                                        : 'e.g. Mechanical / Computer Science'
                                }
                            />
                            <TextInput
                                title={
                                    form.academicTrack === 'Diploma / Lateral Entry'
                                        ? '10th Marks / Percentage (Optional)'
                                        : '10th Marks / Percentage'
                                }
                                value={form.tenthMarks}
                                onChange={(v: string) => setField({ tenthMarks: v })}
                                placeholder="e.g. 91.4% (optional)"
                            />
                            {form.academicTrack === 'UG Completed / PG Admission' && (
                                <TextInput
                                    title="12th Marks / Percentage (Optional)"
                                    value={form.twelfthMarks}
                                    onChange={(v: string) => setField({ twelfthMarks: v })}
                                    placeholder="e.g. 86.2% (optional)"
                                />
                            )}
                            <TextInput
                                title="Passing / Appearing Year"
                                value={form.passingYear}
                                onChange={(v: string) => setField({ passingYear: v })}
                            />
                        </div>
                    </CollapsibleSection>

                    {/* Institution & Course */}
                    <CollapsibleSection
                        title="Interested Institution & Course"
                        open={sections.interest}
                        onToggle={() => toggleSection('interest')}
                    >
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <CustomSelect
                                title="Institution / College"
                                options={INSTITUTION_OPTIONS}
                                value={form.institution}
                                onChange={handleInstitutionChange}
                            />
                            <CustomSelect
                                title="Course"
                                options={courseOptions}
                                value={
                                    courseOptions.find((o) => o.value === form.course?.value) ||
                                    courseOptions[0]
                                }
                                onChange={handleCourseChange}
                            />
                        </div>
                        <CustomSelect
                            title="Specialization"
                            options={specializationOptions}
                            value={
                                specializationOptions.find((o) => o.value === form.specialization?.value) ||
                                specializationOptions[0]
                            }
                            onChange={(opt) =>
                                setField({
                                    specialization: opt
                                        ? { value: String(opt.value), label: opt.label }
                                        : specializationOptions[0],
                                })
                            }
                        />
                    </CollapsibleSection>

                    {/* Reference */}
                    <CollapsibleSection title="Reference Details" open={sections.reference} onToggle={() => toggleSection('reference')}>
                        <CustomSelect
                            title="Reference Source"
                            options={REFERENCE_OPTIONS}
                            value={form.reference}
                            onChange={(opt) => setField({ reference: opt || REFERENCE_OPTIONS[0] })}
                        />
                    </CollapsibleSection>

                    {/* Documents */}
                    <CollapsibleSection
                        title="Documents"
                        badge="Optional · Can upload later"
                        open={sections.documents}
                        onToggle={() => toggleSection('documents')}
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <div className="min-w-0 flex-1">
                                <CustomSelect
                                    options={DOCUMENT_OPTIONS}
                                    value={form.documentType}
                                    onChange={(opt) => setField({ documentType: opt || DOCUMENT_OPTIONS[0] })}
                                />
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2.5 text-[13px] font-medium text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200">
                                <Upload className="h-4 w-4 text-dgreen" />
                                Attach File
                                <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => setField({ documentFile: e.target.files?.[0] || null })}
                                />
                            </label>
                        </div>
                        {form.documentFile && (
                            <p className="text-[12px] font-medium text-gray-600 dark:text-gray-300">{form.documentFile.name}</p>
                        )}
                        <p className="text-[12px] font-normal leading-snug text-gray-500">
                            Supports 10th/12th Marksheet, Diploma Certificate, UG Marksheet/Degree, Aadhaar Card, Transfer Certificate, and Other
                            Documents. Not required to create the record.
                        </p>
                    </CollapsibleSection>

                    {/* Notes */}
                    <TextArea
                        title="Notes (Optional)"
                        value={form.notes}
                        onChange={(v: string) => setField({ notes: v })}
                        placeholder="Initial enquiry remark..."
                        rows={2}
                    />

                    {isTelecaller ? (
                        <div className="rounded-md border border-gray-200 bg-[#F4F7F5] px-4 py-3 dark:border-gray-700 dark:bg-gray-800/50">
                            <p className="body-text text-secondary">
                                This contact will be saved directly to{' '}
                                <span className="font-semibold text-primary">My Contacts</span>.
                            </p>
                        </div>
                    ) : (
                        <div className="rounded-md border border-gray-200 p-4 dark:border-gray-700">
                            <div className="mb-3 text-[14px] font-semibold text-gray-900 dark:text-white">
                                Assignment Option
                            </div>
                            <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <button
                                    type="button"
                                    onClick={() => setField({ assignment: 'telecaller' })}
                                    className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                        form.assignment === 'telecaller'
                                            ? 'border-[#246B45] bg-[#EAF5ED] text-dgreen'
                                            : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200'
                                    }`}
                                >
                                    Assign to Telecaller
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setField({ assignment: 'unassigned' })}
                                    className={`rounded-md border px-3 py-2.5 text-[13px] font-semibold transition ${
                                        form.assignment === 'unassigned'
                                            ? 'border-[#246B45] bg-[#EAF5ED] text-dgreen'
                                            : 'border-gray-200 bg-white text-gray-800 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200'
                                    }`}
                                >
                                    Keep Unassigned
                                </button>
                            </div>
                            {form.assignment === 'telecaller' && (
                                <CustomSelect
                                    title="Select Telecaller"
                                    options={TELECALLER_OPTIONS}
                                    value={form.telecaller}
                                    onChange={(opt) => setField({ telecaller: opt || TELECALLER_OPTIONS[0] })}
                                />
                            )}
                        </div>
                    )}

                    {/* Footer actions */}
                    <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                        <button type="button" onClick={resetAndClose} className="btn-modal-outline">
                            Cancel
                        </button>
                        <button type="submit" className="btn-modal-solid">
                            Save Contact
                        </button>
                    </div>
                </form>

                    {/* Nested Dialog inside parent Dialog — parent stays open */}
                    <Modal
                        open={isOpenAddLeadSource}
                        close={() => {
                            setIsOpenAddLeadSource(false);
                            setNewLeadSourceName('');
                            setNewLeadSourceError('');
                        }}
                        maxWidth="max-w-md"
                        zClass="z-[60]"
                        addHeader={
                            <div className="py-1">
                                <div className="section-title !text-[16px]">Add New Lead Source Category</div>
                                <p className="page-subtitle !mt-0.5">Saves to Lead Source Masters and selects it immediately.</p>
                            </div>
                        }
                        renderComponent={() => (
                            <form onSubmit={handleSaveLeadSource} className="space-y-5" noValidate>
                                <TextInput
                                    title="Lead Source Category Name"
                                    required
                                    value={newLeadSourceName}
                                    onChange={(v: string) => {
                                        setNewLeadSourceName(v);
                                        setNewLeadSourceError('');
                                    }}
                                    placeholder="e.g. Digital Marketing, School Campaign, Instagram Ads"
                                    error={newLeadSourceError}
                                    className="!border-[#246B45] focus:!border-[#246B45]"
                                    autoFocus
                                />
                                <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setIsOpenAddLeadSource(false);
                                            setNewLeadSourceName('');
                                            setNewLeadSourceError('');
                                        }}
                                        className="btn-modal-outline"
                                    >
                                        Cancel
                                    </button>
                                    <button type="submit" className="btn-modal-solid">
                                        <Plus />
                                        <span>Save &amp; Select</span>
                                    </button>
                                </div>
                            </form>
                        )}
                    />
                </>
            )}
        />
        </>
    );
};

export default AddStudentContactModal;
