import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import {
    CalendarClock,
    FileText,
    LogIn,
    Mail,
    MessageCircle,
    Pencil,
    Phone,
    PhoneOutgoing,
    Plus,
    Send,
    ShieldCheck,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import CheckboxInput from '@/components/Checkbox';
import CustomeDatePicker from '@/common_component/datePicker';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import { confirmAction, Failure, Success } from '@/utils/functions.utils';
import {
    CONTACT_CITY_OPTIONS,
    CONTACT_COUNSELLOR_OPTIONS,
    CONTACT_COURSE_OPTIONS,
    CONTACT_DOCUMENT_OPTIONS,
    CONTACT_FORM_INSTITUTION_OPTIONS,
    CONTACT_FORM_LEAD_SOURCE_OPTIONS,
    CONTACT_FORM_SPECIALIZATION_OPTIONS,
    CONTACT_FORM_STAGE_OPTIONS,
    CONTACT_GENDER_OPTIONS,
    CONTACT_REFERENCE_OPTIONS,
    CONTACT_RELATION_OPTIONS,
    CONTACT_SESSION_MODE_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';
import { useModalScrollLock } from '@/utils/functions.utils';

type Option = { value: string | number; label: string };

export interface ContactDetailData {
    id?: string | number;
    studentName: string;
    statusBadge?: string;
    recordNumber: string;
    academicYear?: string;
    leadSource?: string;
    owner?: string;
    callsAttempted?: number;
    callsConnected?: number;
    lastOutcome?: string;
    nextAction?: string;
    assignedOwner?: string;
    followUpOwner?: string;
    assignedDate?: string;
    createdDate?: string;
    mobile?: string;
    email?: string;
    city?: string;
    dob?: string | Date | null;
    age?: string;
    gender?: string;
    parentName?: string;
    parentRelation?: string;
    parentMobile?: string;
    address?: string;
    qualification?: string;
    resultMarks?: string;
    batch?: string;
    school?: string;
    board?: string;
    stream?: string;
    marks10th?: string;
    specialization?: string;
    institution?: string;
    course?: string;
    applicationNo?: string;
    hostel?: string;
    transport?: string;
    scholarship?: string;
    admissionNotes?: string;
    referenceType?: string;
    referrerName?: string;
    referrerContact?: string;
    referenceNotes?: string;
    documents?: Array<{
        id: string;
        type: string;
        fileName: string;
        size: string;
        uploadedAt: string;
        uploadedBy: string;
    }>;
}

export type ContactDetailTab = (typeof TABS)[number]['id'];

export interface ContactDetailSidebarProps {
    open: boolean;
    onClose: () => void;
    contact?: ContactDetailData | null;
    initialTab?: ContactDetailTab;
    /** Admin keeps assignment/verify tools; telecaller sees simplified actions + counselling. */
    mode?: 'admin' | 'telecaller';
}

const GENDER_OPTIONS: Option[] = CONTACT_GENDER_OPTIONS;
const RELATION_OPTIONS: Option[] = CONTACT_RELATION_OPTIONS;
const CITY_OPTIONS: Option[] = CONTACT_CITY_OPTIONS.filter((o) => o.value !== 'All Cities');
const INSTITUTION_OPTIONS: Option[] = CONTACT_FORM_INSTITUTION_OPTIONS.filter((o) => o.value !== '');
const COURSE_OPTIONS: Option[] = CONTACT_COURSE_OPTIONS;
const SPECIALIZATION_OPTIONS: Option[] = CONTACT_FORM_SPECIALIZATION_OPTIONS;
const LEAD_SOURCE_OPTIONS: Option[] = CONTACT_FORM_LEAD_SOURCE_OPTIONS;
const REFERENCE_OPTIONS: Option[] = CONTACT_REFERENCE_OPTIONS;

const COUNSELLING_STATUS_OPTIONS: Option[] = [
    { value: 'Pending', label: 'Pending' },
    { value: 'In Progress', label: 'In Progress' },
    { value: 'Completed', label: 'Completed' },
    { value: 'No Show', label: 'No Show' },
];

const ADMISSION_STAGE_OPTIONS: Option[] = CONTACT_FORM_STAGE_OPTIONS;
const SESSION_MODE_OPTIONS: Option[] = CONTACT_SESSION_MODE_OPTIONS;
const COUNSELLOR_OPTIONS: Option[] = CONTACT_COUNSELLOR_OPTIONS;

const APPOINTMENT_STATUS_OPTIONS: Option[] = [
    { value: 'Scheduled', label: 'Scheduled' },
    { value: 'Completed', label: 'Completed' },
    { value: 'Cancelled', label: 'Cancelled' },
    { value: 'Rescheduled', label: 'Rescheduled' },
];

const DOCUMENT_OPTIONS: Option[] = CONTACT_DOCUMENT_OPTIONS;

const ACADEMIC_TRACKS = ['12th Completed / UG Admission', 'UG Completed / PG Admission', 'Diploma / Lateral Entry'] as const;

const TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'timeline', label: 'Activity Timeline', count: 4 },
    { id: 'calls', label: 'Calls & Follow-ups', count: 2 },
    { id: 'counselling', label: 'Counselling' },
    { id: 'whatsapp', label: 'WhatsApp', count: 3 },
    { id: 'emails', label: 'Emails', count: 1 },
] as const;

const SAMPLE_EMAILS = [
    {
        id: 'em-1',
        status: 'Sent',
        subject: 'Proposal',
        to: 'sabarish.n2026@gmail.com',
        by: 'Dr. Kavitha Rajan',
        when: 'Today · 5:11 pm',
        body: 'Hellow',
    },
];

const WHATSAPP_TEMPLATE_OPTIONS: Option[] = [
    { value: '', label: 'Optional: Fill from approved WhatsApp template...' },
    { value: 'campus', label: 'Campus Visit Invitation' },
    { value: 'scholarship', label: 'Scholarship Follow-up' },
    { value: 'reminder', label: 'Callback Reminder' },
];

const SAMPLE_WHATSAPP = [
    {
        id: 'wa-1',
        text: 'Hello Sabarish, this is Dr. Kavitha from Karpagam. Based on your interest in CSE, we invite you for a campus counselling visit this week.',
        by: 'Dr. Kavitha Rajan',
        when: 'Today · 4:20 pm',
    },
    {
        id: 'wa-2',
        text: 'dsf',
        by: 'Dr. Kavitha Rajan',
        when: 'Today · 4:35 pm',
    },
    {
        id: 'wa-3',
        text: 'ewfewfwe',
        by: 'Dr. Kavitha Rajan',
        when: 'Today · 4:37 pm',
    },
];

interface StageHistoryEntry {
    id: string;
    title: string;
    subtitle: string;
    date: string;
    by: string;
    isCurrent?: boolean;
}

const ORDERED_ADMISSION_STAGES = [
    'New',
    'Contacted',
    'Interested',
    'Counselling',
    'Applied',
    'Admitted',
] as const;

const STAGE_TRANSITION_NOTES: Record<string, string> = {
    Contacted: 'Initial outreach call connected',
    Interested: 'Student expressed interest in programme',
    Counselling: 'Referred to academic counsellor for guidance',
    Applied: 'Application submitted & documents received',
    Admitted: 'Admission confirmed & seat allotted',
};

const buildStageHistory = (
    currentStageRaw: string | undefined,
    owner: string | undefined
): StageHistoryEntry[] => {
    const raw = String(currentStageRaw || 'New').trim();
    const actor = owner && owner !== 'Unassigned' ? owner : 'Dr. Kavitha Rajan';
    const normalized =
        ORDERED_ADMISSION_STAGES.find((s) => s.toLowerCase() === raw.toLowerCase()) ||
        (raw.toLowerCase().includes('counsell') ? 'Counselling' : raw);

    return [
        {
            id: 'stage-current',
            title: normalized,
            subtitle: 'Current admission stage',
            date: new Date().toISOString().slice(0, 10),
            by: actor,
            isCurrent: true,
        },
    ];
};

const SAMPLE_TIMELINE = [
    {
        id: 'act-1',
        title: 'Document Removed',
        body: 'Removed 12th Marksheet (Dummy.pdf).',
        by: 'Dr. Kavitha Rajan (admin)',
        when: 'Today · 4:17 pm',
    },
    {
        id: 'act-2',
        title: 'Document Uploaded',
        body: 'Uploaded 12th Marksheet (Dummy.pdf).',
        by: 'Dr. Kavitha Rajan (admin)',
        when: 'Today · 4:09 pm',
    },
    {
        id: 'act-3',
        title: 'Call Logged',
        body: 'Successful call — student interested in KCE CSE; shared scholarship & hostel info.',
        by: 'Priya Nair (telecaller)',
        when: 'Today · 3:42 pm',
    },
    {
        id: 'act-4',
        title: 'Contact Created',
        body: 'Student contact created from School Outreach.',
        by: 'Priya Nair (telecaller)',
        when: 'Today · 2:15 pm',
    },
];

const SAMPLE_CALL_LOG = [
    {
        id: 'call-1',
        title: 'Assigned to Telecaller',
        body: 'Assigned from morning Tiruppur batch to Priya Nair.',
        by: 'Dr. Kavitha Rajan',
        when: 'Today · 9:20 AM',
        accent: null as string | null,
    },
    {
        id: 'call-2',
        title: 'Successful Call Logged',
        accent: 'Interested',
        body: 'Collected email and school details; student interested in KCE CSE.',
        by: 'Priya Nair',
        when: 'Today · 10:10 AM',
    },
];

const defaultContact: ContactDetailData = {
    studentName: 'Sabarish Narasimhan',
    statusBadge: 'Counselling',
    recordNumber: 'REC-2026-00122',
    academicYear: 'AY 2026–27',
    leadSource: 'School Outreach',
    owner: 'Arunachalam S.',
    callsAttempted: 1,
    callsConnected: 1,
    lastOutcome: 'Interested',
    nextAction: 'New bulk import contact allocated to Regional Outreach Desk.',
    assignedOwner: 'Priya Nair',
    followUpOwner: 'Priya Nair',
    assignedDate: '2026-12-05',
    createdDate: '2026-12-05',
    mobile: '94432 88519',
    email: 'sabarish.n2026@gmail.com',
    city: 'Tiruppur',
    dob: null,
    age: '—',
    gender: '—',
    parentName: 'Narasimhan K.',
    parentRelation: 'Father',
    parentMobile: '98422 33190',
    address: 'Not recorded',
    qualification: 'UG · 12th / HSC',
    resultMarks: 'Result Pending',
    batch: '2026',
    school: 'Kongu Vellalar Matric Hr. Sec. School',
    board: 'Tamil Nadu State Board',
    stream: 'Maths, Physics, Chemistry, Computer Science',
    marks10th: '92%',
    specialization: 'General / Not specified',
    institution: 'KCE — Karpagam College of Engineering',
    course: 'B.E. Computer Science & Engineering',
    applicationNo: 'Not applied yet',
    hostel: 'No',
    transport: 'No',
    scholarship: 'No',
    admissionNotes: 'Interested in CSE; asked for scholarship slab & hostel brochure.',
    referenceType: 'School',
    referrerName: 'Kongu Vellalar Career Cell',
    referrerContact: '0421-2345678',
    referenceNotes: 'Referred during Dec 2025 school outreach camp.',
    documents: [
        {
            id: '1',
            type: '12th Marksheet',
            fileName: 'Dummy.pdf',
            size: '1018 KB',
            uploadedAt: '2026-12-05 · 4:09 pm',
            uploadedBy: 'Dr. Kavitha Rajan',
        },
        {
            id: '2',
            type: 'Aadhaar Card',
            fileName: 'Aadhaar_Sabarish.pdf',
            size: '420 KB',
            uploadedAt: '2026-12-05 · 4:12 pm',
            uploadedBy: 'Priya Nair',
        },
    ],
};

const FieldView = ({ label, value, valueClassName = '' }: { label: string; value?: React.ReactNode; valueClassName?: string }) => (
    <div className="min-w-0">
        <div className="detail-field-label">{label}</div>
        <div className={`detail-field-value ${valueClassName}`}>
            {value != null && value !== '' ? value : '—'}
        </div>
    </div>
);

const SectionCard: React.FC<{
    title: string;
    onEdit?: () => void;
    editing?: boolean;
    children: React.ReactNode;
    footer?: React.ReactNode;
    helper?: string;
}> = ({ title, onEdit, editing, children, footer, helper }) => (
    <div className="space-y-2">
        <div className="flex items-start justify-between gap-3">
            <div>
                <h3 className="detail-section-title">{title}</h3>
                {helper && <p className="detail-section-helper">{helper}</p>}
            </div>
            {onEdit && !editing && (
                <button type="button" onClick={onEdit} className="btn-soft-green !gap-1 !px-2.5 !py-1">
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                </button>
            )}
        </div>
        <div
            className={`overflow-hidden rounded-md border ${
                editing
                    ? 'border-[#bdd0c7] bg-soft-green dark:border-[#246B45]/40'
                    : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]'
            }`}
        >
            <div className="p-4">{children}</div>
            {footer}
        </div>
    </div>
);

const ContactDetailSidebar: React.FC<ContactDetailSidebarProps> = ({
    open,
    onClose,
    contact,
    initialTab = 'overview',
    mode = 'admin',
}) => {
    const isTelecaller = mode === 'telecaller';
    // Merge so sample record fields always show when partial contact is passed
    const data: ContactDetailData = {
        ...defaultContact,
        ...(isTelecaller
            ? {
                  owner: 'Priya Nair',
                  nextAction: 'Share KCE CSE scholarship slab & hostel brochure',
              }
            : {}),
        ...(contact || {}),
    };
    const visibleTabs = isTelecaller
        ? ([
              { id: 'overview', label: 'Overview' },
              { id: 'timeline', label: 'Activity Timeline', count: 2 },
              { id: 'calls', label: 'Calls & Follow-ups', count: 2 },
              { id: 'counselling', label: 'Counselling' },
              { id: 'whatsapp', label: 'WhatsApp', count: 0 },
              { id: 'emails', label: 'Emails', count: 0 },
          ] as const)
        : TABS;
    const [currentStage, setCurrentStage] = useState<string>(
        data.statusBadge || (isTelecaller ? 'Interested' : 'Counselling')
    );
    const [stageHistory, setStageHistory] = useState<StageHistoryEntry[]>(() =>
        buildStageHistory(data.statusBadge, data.owner)
    );
    const [timelineItems, setTimelineItems] = useState(SAMPLE_TIMELINE);

    useEffect(() => {
        const nextStage = data.statusBadge || (isTelecaller ? 'Interested' : 'Counselling');
        setCurrentStage(nextStage);
        setStageHistory(buildStageHistory(nextStage, data.owner));
        setTimelineItems(SAMPLE_TIMELINE);
        setDocuments(data.documents || []);
        if (nextStage.toLowerCase() === 'admitted') {
            const suffix = String(data.recordNumber || '9041').replace(/\D/g, '').slice(-4) || '9041';
            setVerifyReceiptId(`KAHE-2026-${suffix}`);
        } else {
            setVerifyReceiptId('');
        }
    }, [contact?.id, contact?.recordNumber, data.statusBadge, data.owner, data.recordNumber, isTelecaller]);

    const statusKey = String(currentStage || '').toLowerCase();
    const statusBadgeClass =
        statusKey === 'interested' || statusKey === 'applied' || statusKey === 'admitted'
            ? 'badge-soft-green'
            : statusKey === 'contacted'
              ? 'inline-flex items-center rounded-md border border-[#ddd6fe] bg-[#ede9fe] px-2.5 text-[#6d28d9]'
              : statusKey === 'new'
                ? 'inline-flex items-center rounded-md border border-gray-200 bg-gray-100 px-2.5 text-secondary'
                : 'badge-stage-warning';
    const [activeTab, setActiveTab] = useState<ContactDetailTab>(initialTab);
    const [editPersonal, setEditPersonal] = useState(false);
    const [editAcademic, setEditAcademic] = useState(false);
    const [editAdmission, setEditAdmission] = useState(false);
    const [editReference, setEditReference] = useState(false);
    const [academicTrack, setAcademicTrack] = useState<(typeof ACADEMIC_TRACKS)[number]>('12th Completed / UG Admission');
    const [resultPending, setResultPending] = useState(true);
    const [entryType, setEntryType] = useState<'regular' | 'lateral'>('lateral');
    const [docType, setDocType] = useState(DOCUMENT_OPTIONS[0]);
    const [docNote, setDocNote] = useState('Attested copy');
    const [documents, setDocuments] = useState(data.documents || []);
    const docFileInputRef = useRef<HTMLInputElement | null>(null);
    const [timelineNote, setTimelineNote] = useState('');
    const [showUpdateStage, setShowUpdateStage] = useState(false);
    const [showCallUpdate, setShowCallUpdate] = useState(false);
    const [showReschedule, setShowReschedule] = useState(false);
    const [callbackDate, setCallbackDate] = useState<Date | null>(new Date(2026, 11, 6));
    const [callbackTime, setCallbackTime] = useState('11:30 AM');
    const [callbackNote, setCallbackNote] = useState('');
    const [showApptEditor, setShowApptEditor] = useState(false);
    const [counsellingStatus, setCounsellingStatus] = useState(COUNSELLING_STATUS_OPTIONS[0]);
    const [admissionStage, setAdmissionStage] = useState(ADMISSION_STAGE_OPTIONS[0]);
    const [counsellingNotes, setCounsellingNotes] = useState('');
    const [postFollowUp, setPostFollowUp] = useState(false);
    const [apptDate, setApptDate] = useState<Date | null>(new Date(2026, 11, 6));
    const [apptTime, setApptTime] = useState('11:30 AM');
    const [sessionMode, setSessionMode] = useState(SESSION_MODE_OPTIONS[0]);
    const [counsellor, setCounsellor] = useState(COUNSELLOR_OPTIONS[0]);
    const [apptStatus, setApptStatus] = useState(APPOINTMENT_STATUS_OPTIONS[0]);
    const [waTemplate, setWaTemplate] = useState(WHATSAPP_TEMPLATE_OPTIONS[0]);
    const [waMessage, setWaMessage] = useState('');
    const [waMessages, setWaMessages] = useState(SAMPLE_WHATSAPP);
    const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);
    const [showComposeEmail, setShowComposeEmail] = useState(false);
    const [composeSubject, setComposeSubject] = useState('');
    const [composeBody, setComposeBody] = useState('');
    const [showVerifyAdmission, setShowVerifyAdmission] = useState(false);
    const [verifyReceiptId, setVerifyReceiptId] = useState('');

    const [personalForm, setPersonalForm] = useState({
        studentName: data.studentName,
        mobile: data.mobile || '',
        dob: null as Date | null,
        gender: GENDER_OPTIONS[0],
        email: data.email || '',
        city: CITY_OPTIONS[0],
        parentName: data.parentName || '',
        relation: RELATION_OPTIONS[0],
        parentMobile: data.parentMobile || '',
        address: data.address === 'Not recorded' ? '' : data.address || '',
    });

    const [admissionForm, setAdmissionForm] = useState({
        institution: INSTITUTION_OPTIONS[0],
        course: COURSE_OPTIONS[0],
        specialization: SPECIALIZATION_OPTIONS[0],
        leadSource: LEAD_SOURCE_OPTIONS[0],
        applicationNo: data.applicationNo === 'Not applied yet' ? '' : data.applicationNo || '',
        hostel: data.hostel === 'Yes',
        transport: data.transport === 'Yes',
        scholarship: data.scholarship === 'Yes',
        notes: data.admissionNotes || '',
    });

    const [referenceForm, setReferenceForm] = useState({
        source: REFERENCE_OPTIONS[0],
        schoolName: data.referrerName || '',
        referrerContact: data.referrerContact || '',
        notes: data.referenceNotes || '',
    });

    const [academicForm, setAcademicForm] = useState({
        qualification: data.qualification || '',
        school: data.school || '',
        board: data.board || '',
        stream: data.stream || '',
        marks10th: data.marks10th || '',
        batch: data.batch || '',
    });

    useModalScrollLock(open);

    useEffect(() => {
        if (!open) return;
        setActiveTab(initialTab);
        setEditPersonal(false);
        setEditAcademic(false);
        setEditAdmission(false);
        setEditReference(false);
        setShowUpdateStage(false);
        setShowCallUpdate(false);
        setShowReschedule(false);
        setShowApptEditor(false);
        setCounsellingNotes('');
        setPostFollowUp(false);
        setWaTemplate(WHATSAPP_TEMPLATE_OPTIONS[0]);
        setWaMessage('');
        setWaMessages(SAMPLE_WHATSAPP);
        setExpandedEmailId(null);
        setShowComposeEmail(false);
        setComposeSubject('');
        setComposeBody('');
        setShowVerifyAdmission(false);
        setVerifyReceiptId('');
    }, [open, initialTab]);

    useEffect(() => {
        if (!open) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [open]);

    if (!open) return null;

    const pendingLabel =
        academicTrack === '12th Completed / UG Admission'
            ? '12th Result Pending'
            : academicTrack === 'UG Completed / PG Admission'
              ? 'UG Final Result Pending'
              : 'Diploma Result Pending';

    const drawerContent = (
        <div className="modal-drawer-backdrop" onClick={onClose}>
            <div
                className="flex h-full w-full max-w-4xl flex-col bg-white shadow-2xl dark:bg-[#0b1220]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="shrink-0 border-b border-gray-200 bg-[#F5F7F8] px-5 py-4 dark:border-gray-800 dark:bg-[#0e1726]">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="detail-contact-name">{data.studentName}</h2>
                                <span className={`${statusBadgeClass} !py-0.5 !text-[11px] font-semibold`}>
                                    {currentStage}
                                </span>
                                {!isTelecaller && (
                                    <span className="badge-stage-warning !py-0.5 !text-[11px]">Pending</span>
                                )}
                            </div>
                            <p className="text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                                Record No. <span className="font-bold text-gray-900 dark:text-white">{data.recordNumber}</span>
                                <span className="detail-meta-sep">·</span>
                                {data.academicYear || 'AY 2026–27'}
                                <span className="detail-meta-sep">·</span>
                                Lead Source: <span className="font-bold text-gray-900 dark:text-white">{data.leadSource || '—'}</span>
                                <span className="detail-meta-sep">·</span>
                                Owner: <span className="font-bold text-gray-900 dark:text-white">{data.owner || '—'}</span>
                            </p>
                            <p className="text-[12px] font-medium leading-relaxed text-dgreen">
                                Calls: {data.callsAttempted ?? 0} att / {data.callsConnected ?? 0} conn
                                <span className="mx-1.5 text-dgreen/50">·</span>
                                Last: {data.lastOutcome || 'Interested'}
                            </p>
                        </div>
                        <button type="button" onClick={onClose} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                        <p className="text-[13px] leading-snug text-gray-700 dark:text-gray-300">
                            <span className="font-semibold text-gray-900 dark:text-white">Next Action:</span>{' '}
                            {data.nextAction || 'New bulk import contact allocated to Regional Outreach Desk.'}
                        </p>
                    </div>

                    {/* Action buttons — telecaller: primary row only; admin: + owner / verify */}
                    <div className="mt-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" className="btn-modal-solid" onClick={() => setShowCallUpdate(true)}>
                                <Phone />
                                Call &amp; Update
                            </button>
                            <button type="button" className="btn-modal-outline !text-gray-900" onClick={() => setShowUpdateStage(true)}>
                                <LogIn className="!h-3.5 !w-3.5 !text-[#125d3b] !stroke-[#125d3b]" />
                                Update Stage
                            </button>
                            <button type="button" className="btn-soft-green" onClick={() => setActiveTab('whatsapp')}>
                                <MessageCircle className="h-3.5 w-3.5" />
                                WhatsApp Chat
                            </button>
                            <button type="button" className="btn-modal-outline !text-gray-900" onClick={() => { setActiveTab('emails'); setShowComposeEmail(true); }}>
                                <Mail className="!text-[#125d3b] !stroke-[#125d3b]" />
                                Send Email
                            </button>
                        </div>
                        {!isTelecaller && (
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="w-40">
                                    <CustomSelect
                                        options={[{ value: 'owner', label: data.owner || 'Arunachalam S.' }]}
                                        value={{ value: 'owner', label: data.owner || 'Arunachalam S.' }}
                                        onChange={() => {}}
                                        isClearable={false}
                                        isSearchable={false}
                                    />
                                </div>
                                <button type="button" className="btn-soft-green" onClick={() => setShowVerifyAdmission((v) => !v)}>
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    {currentStage.toLowerCase() === 'admitted' ? 'Admission Verified' : 'Verify Admission'}
                                </button>
                            </div>
                        )}
                    </div>

                    {!isTelecaller && showVerifyAdmission && (
                        <div className="mt-3 space-y-3 rounded-md border border-[#bacfc4] bg-[#f3f6f5] p-4 dark:border-gray-700 dark:bg-[#14281c]">
                            <p className="text-[13px] font-semibold text-gray-900 dark:text-white">
                                Authorized Admission Verification
                                <span className="font-normal text-gray-500">
                                    {' '}
                                    (moves stage to Admitted only after receipt &amp; document check)
                                </span>
                            </p>
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <div className="min-w-0 flex-1">
                                    <TextInput
                                        value={verifyReceiptId}
                                        onChange={setVerifyReceiptId}
                                        placeholder="Fee Receipt / Verification ID (e.g. KAHE-2026-9041)"
                                        className="!bg-white dark:!bg-gray-800"
                                    />
                                </div>
                                <button
                                    type="button"
                                    className="btn-modal-solid shrink-0"
                                    onClick={() => {
                                        const trimmed = verifyReceiptId.trim();
                                        if (!trimmed) {
                                            Failure('Please enter Fee Receipt / Verification ID');
                                            return;
                                        }
                                        const wasAdmitted = currentStage.toLowerCase() === 'admitted';
                                        setCurrentStage('Admitted');
                                        setStageHistory([
                                            {
                                                id: `stage-${Date.now()}`,
                                                title: 'Admitted',
                                                subtitle: `Current admission stage · Verified (${trimmed})`,
                                                date: new Date().toISOString().slice(0, 10),
                                                by: data.owner || 'Dr. Kavitha Rajan',
                                                isCurrent: true,
                                            },
                                        ]);
                                        setTimelineItems((prev) => [
                                            {
                                                id: `act-${Date.now()}`,
                                                title: wasAdmitted ? 'Verification Updated' : 'Admission Confirmed',
                                                body: `Fee Receipt / Verification ID: ${trimmed}`,
                                                by: 'Dr. Kavitha Rajan (admin)',
                                                when: 'Just now',
                                            },
                                            ...prev,
                                        ]);
                                        setShowVerifyAdmission(false);
                                        Success(
                                            wasAdmitted
                                                ? 'Admission verification updated'
                                                : 'Admission confirmed — stage moved to Admitted'
                                        );
                                    }}
                                >
                                    {currentStage.toLowerCase() === 'admitted' ? 'Update Verification' : 'Confirm Admitted'}
                                </button>
                                <button
                                    type="button"
                                    className="shrink-0 text-[13px] font-semibold text-gray-500 hover:text-gray-800"
                                    onClick={() => {
                                        setShowVerifyAdmission(false);
                                    }}
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Tabs — white background */}
                <div className="shrink-0 border-b border-gray-200 bg-white px-5 pt-3 dark:border-gray-800 dark:bg-[#0b1220]">
                    <div className="flex gap-4 overflow-x-auto">
                        {visibleTabs.map((tab) => {
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`shrink-0 border-b-2 pb-2.5 text-[15px] transition ${
                                        active
                                            ? 'border-[#246B45] font-semibold text-dgreen'
                                            : 'border-transparent font-medium text-gray-500 hover:text-gray-800'
                                    }`}
                                >
                                    {tab.label}
                                    {'count' in tab && tab.count !== undefined ? ` (${tab.count})` : ''}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-5 py-4">
                    {activeTab === 'calls' ? (
                        <div className="space-y-5">
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Call Attempts</div>
                                    <div className="mt-1 text-[20px] font-bold leading-tight text-gray-900 dark:text-white">{data.callsAttempted ?? 1}</div>
                                </div>
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Successful Calls</div>
                                    <div className="mt-1 text-[20px] font-bold leading-tight text-dgreen">{data.callsConnected ?? 1}</div>
                                </div>
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Last Call Outcome</div>
                                    <div className="mt-1.5 text-[15px] font-bold leading-tight text-dgreen">
                                        {data.lastOutcome || 'Interested'}
                                    </div>
                                </div>
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Follow-up Status</div>
                                    <div className="mt-1.5">
                                        <span className="inline-flex rounded-md border border-gray-300 bg-white px-2 py-0.5 text-[12px] font-bold text-gray-900 dark:border-gray-600 dark:bg-[#0e1726] dark:text-white">
                                            Scheduled
                                        </span>
                                    </div>
                                    <div className="detail-field-label mt-1.5">2026-12-06</div>
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5">
                                    <div className="min-w-0">
                                        <h3 className="detail-section-title">Next Scheduled Callback</h3>
                                        <p className="detail-banner-text mt-1">
                                            2026-12-06 at 11:30 AM · Assigned to{' '}
                                            <span className="detail-meta-strong">{data.followUpOwner || data.owner || 'Priya Nair'}</span>
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn-modal-outline !text-gray-900"
                                            onClick={() => setShowReschedule((v) => !v)}
                                        >
                                            <CalendarClock className="!h-3.5 !w-3.5 !text-[#125d3b] !stroke-[#125d3b]" />
                                            Reschedule
                                        </button>
                                        <button type="button" className="btn-modal-solid" onClick={() => setShowCallUpdate(true)}>
                                            <PhoneOutgoing />
                                            Log Call
                                        </button>
                                    </div>
                                </div>

                                {showReschedule && (
                                    <div className="space-y-3 border-t border-gray-100 px-4 py-4 dark:border-gray-800">
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                            <CustomeDatePicker
                                                title="Date"
                                                required
                                                value={callbackDate}
                                                onChange={setCallbackDate}
                                                placeholder="dd/mm/yyyy"
                                                showTimeSelect={false}
                                                dateFormat="dd/MM/yyyy"
                                            />
                                            <TextInput title="Time" value={callbackTime} onChange={setCallbackTime} placeholder="11:30 AM" />
                                            <TextInput
                                                title="Callback Note"
                                                value={callbackNote}
                                                onChange={setCallbackNote}
                                                placeholder="Optional reminder..."
                                            />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <button type="button" className="btn-modal-solid" onClick={() => setShowReschedule(false)}>
                                                Save Schedule
                                            </button>
                                            <button
                                                type="button"
                                                className="text-[13px] font-semibold text-gray-600 hover:text-gray-900"
                                                onClick={() => setShowReschedule(false)}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <h3 className="detail-section-title">Call &amp; Follow-up Log ({SAMPLE_CALL_LOG.length})</h3>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {SAMPLE_CALL_LOG.map((item, idx) => (
                                        <div
                                            key={item.id}
                                            className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 ${
                                                idx > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                                            }`}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="detail-timeline-title">
                                                    {item.title}
                                                    {item.accent ? (
                                                        <>
                                                            {' · '}
                                                            <span className="detail-meta-accent">{item.accent}</span>
                                                        </>
                                                    ) : null}
                                                </div>
                                                <div className="detail-timeline-body">{item.body}</div>
                                                <div className="detail-field-label mt-1">By {item.by}</div>
                                            </div>
                                            <div className="detail-field-label shrink-0 whitespace-nowrap">{item.when}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : activeTab === 'timeline' ? (
                        <div className="space-y-5">
                            <div className="detail-strip flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                <p className="detail-banner-text">
                                    Activity Timeline for <span className="detail-meta-strong">{data.studentName}</span>
                                </p>
                                <span className="detail-banner-record">Record No. {data.recordNumber}</span>
                            </div>

                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <div className="min-w-0 flex-1">
                                    <TextInput
                                        value={timelineNote}
                                        onChange={setTimelineNote}
                                        placeholder="Add an internal remark or observation to student timeline..."
                                    />
                                </div>
                                <button
                                    type="button"
                                    className="btn-modal-outline shrink-0 !text-gray-900"
                                    onClick={() => {
                                        const trimmed = timelineNote.trim();
                                        if (!trimmed) return;
                                        const actor = isTelecaller
                                            ? `${data.owner || 'Priya Nair'} (telecaller)`
                                            : 'Dr. Kavitha Rajan (admin)';
                                        setTimelineItems((prev) => [
                                            {
                                                id: `act-${Date.now()}`,
                                                title: 'Internal Note',
                                                body: trimmed,
                                                by: actor,
                                                when: 'Just now',
                                            },
                                            ...prev,
                                        ]);
                                        setTimelineNote('');
                                    }}
                                >
                                    Add Note
                                </button>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="detail-section-title">Admission Stage History</h3>
                                    <button type="button" className="detail-action-link" onClick={() => setShowUpdateStage(true)}>
                                        <Plus />
                                        Update Stage
                                    </button>
                                </div>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {stageHistory.map((stage, idx) => (
                                        <div
                                            key={stage.id}
                                            className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 ${
                                                idx > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="detail-timeline-stage">{stage.title}</span>
                                                    {stage.isCurrent && (
                                                        <span className="badge-soft-green !py-0.5 !text-[10.5px] font-semibold">
                                                            Current
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="detail-field-label mt-0.5">{stage.subtitle}</div>
                                            </div>
                                            <div className="detail-field-label text-right">
                                                <div className="font-mono">{stage.date}</div>
                                                <div className="mt-0.5">{stage.by}</div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="detail-section-title">Chronological Activity History</h3>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {timelineItems.map((item, idx) => (
                                        <div
                                            key={item.id}
                                            className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3.5 ${
                                                idx > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                                            }`}
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="detail-timeline-title">{item.title}</div>
                                                <div className="detail-timeline-body">{item.body}</div>
                                                <div className="detail-field-label mt-1">By {item.by}</div>
                                            </div>
                                            <div className="detail-field-label shrink-0 whitespace-nowrap">{item.when}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : activeTab === 'counselling' ? (
                        <div className="space-y-5">
                            {/* Case Context Summary */}
                            <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                <div className="px-4 py-3">
                                    <h3 className="detail-section-title">Case Context Summary</h3>
                                </div>
                                <div className="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-gray-100 px-4 py-4 sm:grid-cols-2 dark:border-gray-800">
                                    <div className="space-y-3">
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Academics:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {data.qualification || 'UG · 12th / HSC'} (Result Pending)
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Email:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">{data.email}</span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Referral Reason:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {isTelecaller
                                                    ? data.referenceNotes ||
                                                      (data.referenceType === 'Direct / None' || !data.referenceType
                                                          ? 'Direct / General enquiry'
                                                          : data.referenceType)
                                                    : data.referenceNotes || data.referenceType || '—'}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="space-y-3">
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Parent Details:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {data.parentName} · {data.parentMobile}
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Interest:</span>{' '}
                                            <span className="font-semibold text-dgreen">
                                                {(data.institution || 'KCE').split('—')[0]?.trim().split(' ')[0] || 'KCE'} · {data.course}
                                            </span>
                                        </p>
                                    </div>
                                </div>
                                <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
                                    <div className="detail-field-label">Previous Telecaller Remarks</div>
                                    <p className="mt-1 text-[13px] text-gray-800 dark:text-gray-200">
                                        <span className="font-bold">{data.owner || 'Priya Nair'}</span>
                                        <span className="detail-field-label"> (Today · 10:10 AM): </span>
                                        Collected email and school details; student interested in KCE CSE.
                                    </p>
                                </div>
                            </div>

                            {/* Counselling Evaluation — admin / counsellor only */}
                            {!isTelecaller && (
                                <div className="space-y-4 overflow-hidden rounded-md border border-[#bacfc4] bg-[#f3f6f5] p-4 dark:border-gray-700 dark:bg-[#14281c]">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="detail-section-title">Counselling Evaluation</h3>
                                        <button
                                            type="button"
                                            className="detail-action-link"
                                            onClick={() => setShowApptEditor((v) => !v)}
                                        >
                                            {showApptEditor ? 'Hide Appointment Editor' : 'Reschedule / Update Appointment'}
                                        </button>
                                    </div>

                                    {!showApptEditor ? (
                                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-700 dark:bg-[#0e1726]">
                                            <p className="detail-banner-text">
                                                Appointment: 2026-12-06 · 11:30 AM · On-Campus (Prof. Rajesh Kumar)
                                            </p>
                                            <span className="badge-soft-green">Scheduled</span>
                                        </div>
                                    ) : (
                                        <div className="space-y-4 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-[#0e1726]">
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <CustomeDatePicker
                                                    title="Appointment Date"
                                                    value={apptDate}
                                                    onChange={setApptDate}
                                                    placeholder="dd/mm/yyyy"
                                                    showTimeSelect={false}
                                                    dateFormat="dd/MM/yyyy"
                                                />
                                                <TextInput title="Appointment Time" value={apptTime} onChange={setApptTime} placeholder="11:30 AM" />
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div>
                                                    <label className="field-label">Mode &amp; Counsellor</label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <CustomSelect
                                                            options={SESSION_MODE_OPTIONS}
                                                            value={sessionMode}
                                                            onChange={(o) => setSessionMode(o || SESSION_MODE_OPTIONS[0])}
                                                            isClearable={false}
                                                        />
                                                        <CustomSelect
                                                            options={COUNSELLOR_OPTIONS}
                                                            value={counsellor}
                                                            onChange={(o) => setCounsellor(o || COUNSELLOR_OPTIONS[0])}
                                                            isClearable={false}
                                                        />
                                                    </div>
                                                </div>
                                                <CustomSelect
                                                    title="Appointment Status"
                                                    options={APPOINTMENT_STATUS_OPTIONS}
                                                    value={apptStatus}
                                                    onChange={(o) => setApptStatus(o || APPOINTMENT_STATUS_OPTIONS[0])}
                                                    isClearable={false}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <CustomSelect
                                            title="Counselling Status"
                                            options={COUNSELLING_STATUS_OPTIONS}
                                            value={counsellingStatus}
                                            onChange={(o) => setCounsellingStatus(o || COUNSELLING_STATUS_OPTIONS[0])}
                                            isClearable={false}
                                        />
                                        <CustomSelect
                                            title="Admission Stage (Authorized Update)"
                                            options={ADMISSION_STAGE_OPTIONS}
                                            value={admissionStage}
                                            onChange={(o) => setAdmissionStage(o || ADMISSION_STAGE_OPTIONS[0])}
                                            isClearable={false}
                                        />
                                    </div>

                                    <TextArea
                                        title="Counselling Notes"
                                        required
                                        value={counsellingNotes}
                                        onChange={setCounsellingNotes}
                                        rows={4}
                                        placeholder="Record eligibility, course fit, scholarship discussion, and next step..."
                                    />

                                    <CheckboxInput
                                        checked={postFollowUp}
                                        onChange={setPostFollowUp}
                                        label="Schedule post-counselling follow-up call"
                                    />

                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                                        <p className="detail-field-label">Admitted status requires Admin verification.</p>
                                        <button type="button" className="btn-modal-solid">
                                            Save Counselling Evaluation
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : activeTab === 'whatsapp' ? (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h3 className="detail-section-title">WhatsApp Conversation</h3>
                                    <p className="detail-section-helper">
                                        {data.mobile || '94432 88519'}
                                        <span className="detail-meta-sep">·</span>
                                        Opted in (Simulated Messaging)
                                    </p>
                                </div>
                                <button type="button" className="btn-soft-green">
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    Open Full WhatsApp View
                                </button>
                            </div>

                            <div className="detail-strip min-h-[280px] space-y-3 rounded-md border border-gray-200 p-4 dark:border-gray-700">
                                {waMessages.map((msg) => (
                                    <div key={msg.id} className="flex justify-end">
                                        <div className="max-w-[85%] rounded-md border border-[#c2d6cd] bg-[#e8f3ee] px-3 py-2.5 sm:max-w-[75%]">
                                            <p className="text-[13px] font-medium text-gray-900 dark:text-gray-900">{msg.text}</p>
                                            <p className="mt-1.5 text-right text-[11px] text-gray-500">
                                                {msg.by} · {msg.when}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="space-y-3 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-[#0e1726]">
                                <CustomSelect
                                    options={WHATSAPP_TEMPLATE_OPTIONS}
                                    value={waTemplate}
                                    menuPlacement="top"
                                    onChange={(o) => {
                                        const next = o || WHATSAPP_TEMPLATE_OPTIONS[0];
                                        setWaTemplate(next);
                                        if (next.value === 'campus') {
                                            setWaMessage(
                                                'Hello Sabarish, this is Dr. Kavitha from Karpagam. Based on your interest in CSE, we invite you for a campus counselling visit this week.'
                                            );
                                        } else if (next.value === 'scholarship') {
                                            setWaMessage('Hi Sabarish, sharing the KCE CSE scholarship slab details as discussed. Please review and reply if you have questions.');
                                        } else if (next.value === 'reminder') {
                                            setWaMessage('Reminder: Your counselling callback is scheduled. Please keep your phone available.');
                                        }
                                    }}
                                    isClearable={false}
                                    isSearchable={false}
                                />
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                    <div className="min-w-0 flex-1">
                                        <TextInput
                                            value={waMessage}
                                            onChange={setWaMessage}
                                            placeholder={`Send WhatsApp message to ${data.studentName}...`}
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-modal-solid shrink-0"
                                        onClick={() => {
                                            if (!waMessage.trim()) return;
                                            setWaMessages((prev) => [
                                                ...prev,
                                                {
                                                    id: `wa-${Date.now()}`,
                                                    text: waMessage.trim(),
                                                    by: data.owner || 'Priya Nair',
                                                    when: 'Just now',
                                                },
                                            ]);
                                            setWaMessage('');
                                            setWaTemplate(WHATSAPP_TEMPLATE_OPTIONS[0]);
                                        }}
                                    >
                                        <Send />
                                        Send
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : activeTab === 'emails' ? (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h3 className="detail-section-title">Student Email History</h3>
                                    <p className="detail-section-helper">{data.email || 'sabarish.n2026@gmail.com'}</p>
                                </div>
                                <button type="button" className="btn-modal-solid" onClick={() => setShowComposeEmail((v) => !v)}>
                                    <Mail />
                                    Compose Email
                                </button>
                            </div>

                            {showComposeEmail && (
                                <div className="space-y-3 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-[#0e1726]">
                                    <TextInput title="Subject" value={composeSubject} onChange={setComposeSubject} placeholder="Email subject" />
                                    <TextArea
                                        title="Message"
                                        value={composeBody}
                                        onChange={setComposeBody}
                                        rows={4}
                                        placeholder="Write your email..."
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button type="button" className="btn-modal-outline" onClick={() => setShowComposeEmail(false)}>
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-modal-solid"
                                            onClick={() => {
                                                setShowComposeEmail(false);
                                                setComposeSubject('');
                                                setComposeBody('');
                                            }}
                                        >
                                            Send Email
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-3">
                                {SAMPLE_EMAILS.map((email) => {
                                    const expanded = expandedEmailId === email.id;
                                    return (
                                        <div
                                            key={email.id}
                                            className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="badge-soft-green">{email.status}</span>
                                                        <span className="detail-timeline-title">{email.subject}</span>
                                                    </div>
                                                    <p className="detail-field-label mt-1">
                                                        To: {email.to}
                                                        <span className="detail-meta-sep">·</span>
                                                        By {email.by}
                                                        <span className="detail-meta-sep">·</span>
                                                        {email.when}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="detail-action-link shrink-0"
                                                    onClick={() => setExpandedEmailId(expanded ? null : email.id)}
                                                >
                                                    {expanded ? 'Hide' : 'Show'}
                                                </button>
                                            </div>
                                            {expanded && (
                                                <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
                                                    <div className="detail-strip rounded-md border border-gray-200 px-3 py-2.5 text-[13px] text-gray-800 dark:border-gray-700 dark:text-gray-200">
                                                        {email.body}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : activeTab !== 'overview' ? (
                        <div className="rounded-md border border-dashed border-gray-200 bg-white px-4 py-16 text-center text-[13px] text-gray-400 dark:border-gray-700 dark:bg-[#0e1726]">
                            {TABS.find((t) => t.id === activeTab)?.label} content coming soon
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {/* Sample assignment record strip */}
                            <div className="detail-strip grid grid-cols-2 gap-4 rounded-md border border-gray-200 p-4 sm:grid-cols-4 dark:border-gray-700">
                                <FieldView label="Assigned Owner" value={data.assignedOwner || 'Priya Nair'} />
                                <FieldView label="Follow-up Owner" value={data.followUpOwner || 'Priya Nair'} />
                                <FieldView label="Assigned Date" value={data.assignedDate || '2026-12-05'} />
                                <FieldView
                                    label="Created / Source"
                                    value={`${data.createdDate || '2026-12-05'} · ${data.leadSource || 'School Outreach'}`}
                                />
                            </div>

                            {/* Personal & Parent */}
                            <SectionCard title="Personal & Parent Information" editing={editPersonal} onEdit={() => setEditPersonal(true)}>
                                {!editPersonal ? (
                                    <div className="-m-4">
                                        <div className="grid grid-cols-1 gap-x-8 gap-y-5 px-5 py-5 sm:grid-cols-3">
                                            <div className="space-y-5">
                                                <FieldView label="Student Mobile" value={data.mobile || '94432  88519'} />
                                                <FieldView
                                                    label="Date of Birth / Age"
                                                    value={`${data.dob ? data.dob : '—'} · ${data.age || '—'}`}
                                                />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="Email" value={data.email || 'sabarish.n2026@gmail.com'} />
                                                <FieldView label="Gender" value={data.gender || '—'} />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="City / District" value={data.city || 'Tiruppur'} />
                                                <FieldView
                                                    label="Parent / Guardian"
                                                    value={`${data.parentName || 'Narasimhan K.'} (${data.parentRelation || 'Father'})`}
                                                />
                                            </div>
                                        </div>
                                        <div className="detail-strip border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                                            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
                                                <FieldView label="Parent Mobile" value={data.parentMobile || '98422  33190'} />
                                                <FieldView label="Residential Address" value={data.address || 'Not recorded'} />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <TextInput title="Student Name" required value={personalForm.studentName} onChange={(v: string) => setPersonalForm((p) => ({ ...p, studentName: v }))} />
                                            <TextInput title="Mobile Number" required value={personalForm.mobile} onChange={(v: string) => setPersonalForm((p) => ({ ...p, mobile: v }))} />
                                            <CustomeDatePicker
                                                title="Date of Birth"
                                                value={personalForm.dob}
                                                onChange={(d: Date | null) => setPersonalForm((p) => ({ ...p, dob: d }))}
                                                placeholder="dd/mm/yyyy"
                                                showTimeSelect={false}
                                                dateFormat="dd/MM/yyyy"
                                            />
                                            <CustomSelect title="Gender" options={GENDER_OPTIONS} value={personalForm.gender} onChange={(o) => setPersonalForm((p) => ({ ...p, gender: o || GENDER_OPTIONS[0] }))} isClearable={false} />
                                            <TextInput title="Email Address" value={personalForm.email} onChange={(v: string) => setPersonalForm((p) => ({ ...p, email: v }))} />
                                            <CustomSelect title="City / District" options={CITY_OPTIONS} value={personalForm.city} onChange={(o) => setPersonalForm((p) => ({ ...p, city: o || CITY_OPTIONS[0] }))} isClearable={false} />
                                            <TextInput title="Parent / Guardian Name" value={personalForm.parentName} onChange={(v: string) => setPersonalForm((p) => ({ ...p, parentName: v }))} />
                                            <div>
                                                <label className="field-label">Parent Relation &amp; Mobile</label>
                                                <div className="flex gap-2">
                                                    <div className="w-28 shrink-0">
                                                        <CustomSelect options={RELATION_OPTIONS} value={personalForm.relation} onChange={(o) => setPersonalForm((p) => ({ ...p, relation: o || RELATION_OPTIONS[0] }))} isClearable={false} />
                                                    </div>
                                                    <TextInput value={personalForm.parentMobile} onChange={(v: string) => setPersonalForm((p) => ({ ...p, parentMobile: v }))} placeholder="Mobile" />
                                                </div>
                                            </div>
                                        </div>
                                        <TextArea title="Residential Address" value={personalForm.address} onChange={(v: string) => setPersonalForm((p) => ({ ...p, address: v }))} rows={3} />
                                        <div className="flex gap-2">
                                            <button type="button" className="btn-modal-solid" onClick={() => setEditPersonal(false)}>Save Personal Details</button>
                                            <button type="button" className="btn-modal-outline" onClick={() => setEditPersonal(false)}>Cancel</button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Academic */}
                            <SectionCard title="Academic Background (UG)" editing={editAcademic} onEdit={() => setEditAcademic(true)}>
                                {!editAcademic ? (
                                    <div className="-m-4">
                                        <div className="grid grid-cols-1 gap-x-8 gap-y-5 px-5 py-5 sm:grid-cols-3">
                                            <FieldView label="Qualification" value={data.qualification} />
                                            <FieldView label="Result / Marks" value={data.resultMarks} valueClassName="detail-field-value--warning" />
                                            <FieldView
                                                label="10th / Batch"
                                                value={`${data.marks10th && data.marks10th !== '—' ? data.marks10th : '—'} · ${data.batch || '—'}`}
                                            />
                                            <FieldView label="School" value={data.school} />
                                            <FieldView label="Board" value={data.board} />
                                            <FieldView label="Stream / Branch" value={data.stream} />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                                            <div className="inline-flex max-w-full flex-wrap gap-0.5 rounded-md bg-white/80 p-1 dark:bg-gray-800">
                                                {ACADEMIC_TRACKS.map((track) => (
                                                    <button
                                                        key={track}
                                                        type="button"
                                                        onClick={() => setAcademicTrack(track)}
                                                        className={`rounded-md px-3 py-1.5 text-[12px] transition ${
                                                            academicTrack === track
                                                                ? 'bg-white font-bold text-gray-900 shadow-sm'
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
                                            <div className="flex flex-col gap-2 rounded-md border border-gray-200 bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700">
                                                <span className="field-label !mb-0">Admission Entry Type</span>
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
                                                    <TextInput title="Qualifying Exam / Stream" value={academicForm.qualification} onChange={(v: string) => setAcademicForm((p) => ({ ...p, qualification: v }))} />
                                                    <TextInput title="School Name" value={academicForm.school} onChange={(v: string) => setAcademicForm((p) => ({ ...p, school: v }))} />
                                                    <TextInput title="Board" value={academicForm.board} onChange={(v: string) => setAcademicForm((p) => ({ ...p, board: v }))} />
                                                    <TextInput title="Stream / Branch / Specialization" value={academicForm.stream} onChange={(v: string) => setAcademicForm((p) => ({ ...p, stream: v }))} />
                                                    <TextInput title="10th Marks / Percentage" value={academicForm.marks10th} onChange={(v: string) => setAcademicForm((p) => ({ ...p, marks10th: v }))} />
                                                    <TextInput title="Passing Year" value={academicForm.batch} onChange={(v: string) => setAcademicForm((p) => ({ ...p, batch: v }))} />
                                                </>
                                            )}
                                            {academicTrack === 'UG Completed / PG Admission' && (
                                                <>
                                                    <TextInput title="UG Qualification / Degree" value={academicForm.qualification} onChange={(v: string) => setAcademicForm((p) => ({ ...p, qualification: v }))} />
                                                    <TextInput title="UG Institution / College" value={academicForm.school} onChange={(v: string) => setAcademicForm((p) => ({ ...p, school: v }))} />
                                                    <TextInput title="University" value={academicForm.board} onChange={(v: string) => setAcademicForm((p) => ({ ...p, board: v }))} />
                                                    <TextInput title="Stream / Branch / Specialization" value={academicForm.stream} onChange={(v: string) => setAcademicForm((p) => ({ ...p, stream: v }))} />
                                                    <TextInput title="10th Marks / Percentage" value={academicForm.marks10th} onChange={(v: string) => setAcademicForm((p) => ({ ...p, marks10th: v }))} />
                                                    <TextInput title="12th Marks / Percentage (Optional)" value={data.resultMarks || ''} onChange={() => {}} />
                                                    <TextInput title="Passing Year" value={academicForm.batch} onChange={(v: string) => setAcademicForm((p) => ({ ...p, batch: v }))} />
                                                </>
                                            )}
                                            {academicTrack === 'Diploma / Lateral Entry' && (
                                                <>
                                                    <TextInput title="Diploma Course / Programme" value="Diploma in Engineering" onChange={() => {}} />
                                                    <TextInput title="Diploma Institution / Polytechnic" value={academicForm.school} onChange={(v: string) => setAcademicForm((p) => ({ ...p, school: v }))} />
                                                    <TextInput title="Board (e.g. DOTE)" value={academicForm.board} onChange={(v: string) => setAcademicForm((p) => ({ ...p, board: v }))} />
                                                    <TextInput title="Stream / Branch / Specialization" value={academicForm.stream} onChange={(v: string) => setAcademicForm((p) => ({ ...p, stream: v }))} />
                                                    {entryType === 'lateral' ? (
                                                        <>
                                                            <TextInput title="Diploma Marks / CGPA" value="8.4 CGPA" onChange={() => {}} />
                                                            <TextInput title="Cutoff / Entrance Score" value="178.5" onChange={() => {}} />
                                                            <TextInput title="10th Marks / Percentage" value={academicForm.marks10th} onChange={(v: string) => setAcademicForm((p) => ({ ...p, marks10th: v }))} />
                                                            <TextInput title="Passing Year" value={academicForm.batch} onChange={(v: string) => setAcademicForm((p) => ({ ...p, batch: v }))} />
                                                        </>
                                                    ) : (
                                                        <>
                                                            <TextInput title="10th Marks / Percentage" value={academicForm.marks10th} onChange={(v: string) => setAcademicForm((p) => ({ ...p, marks10th: v }))} />
                                                            <TextInput title="Passing Year" value={academicForm.batch} onChange={(v: string) => setAcademicForm((p) => ({ ...p, batch: v }))} />
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            <button type="button" className="btn-modal-solid" onClick={() => setEditAcademic(false)}>Save Education</button>
                                            <button type="button" className="btn-modal-outline" onClick={() => setEditAcademic(false)}>Cancel</button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Admission Interest */}
                            <SectionCard title="Admission Interest & Application Details" editing={editAdmission} onEdit={() => setEditAdmission(true)}>
                                {!editAdmission ? (
                                    <div className="-m-4">
                                        <div className="grid grid-cols-1 gap-x-8 gap-y-5 px-5 py-5 sm:grid-cols-3">
                                            <div className="space-y-5">
                                                <FieldView label="Institution" value={data.institution} />
                                                <FieldView label="Specialization" value={data.specialization} />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="Course" value={data.course} valueClassName="detail-field-value--accent" />
                                                <FieldView label="Lead Source" value={data.leadSource} />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="Application No." value={data.applicationNo} />
                                                <FieldView label="Hostel" value={data.hostel} />
                                            </div>
                                        </div>
                                        <div className="detail-strip border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                                            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
                                                <FieldView label="Transport" value={data.transport} />
                                                <FieldView label="Scholarship" value={data.scholarship} />
                                                <FieldView label="Admission Notes" value={data.admissionNotes} />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <CustomSelect title="Preferred Institution" options={INSTITUTION_OPTIONS} value={admissionForm.institution} onChange={(o) => setAdmissionForm((p) => ({ ...p, institution: o || INSTITUTION_OPTIONS[0] }))} isClearable={false} />
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <CustomSelect title="Interested Course" options={COURSE_OPTIONS} value={admissionForm.course} onChange={(o) => setAdmissionForm((p) => ({ ...p, course: o || COURSE_OPTIONS[0] }))} isClearable={false} />
                                            <CustomSelect title="Specialization" options={SPECIALIZATION_OPTIONS} value={admissionForm.specialization} onChange={(o) => setAdmissionForm((p) => ({ ...p, specialization: o || SPECIALIZATION_OPTIONS[0] }))} isClearable={false} />
                                            <div>
                                                <div className="mb-2 flex items-center justify-between">
                                                    <span className="field-label !mb-0">Lead Source Category</span>
                                                    <button type="button" className="inline-flex items-center gap-1 text-[12px] font-medium text-dgreen">
                                                        <Plus className="h-3.5 w-3.5" /> Add New Source
                                                    </button>
                                                </div>
                                                <CustomSelect options={LEAD_SOURCE_OPTIONS} value={admissionForm.leadSource} onChange={(o) => setAdmissionForm((p) => ({ ...p, leadSource: o || LEAD_SOURCE_OPTIONS[0] }))} isClearable={false} />
                                            </div>
                                            <TextInput title="Application Number" value={admissionForm.applicationNo} onChange={(v: string) => setAdmissionForm((p) => ({ ...p, applicationNo: v }))} placeholder="Optional until applied" />
                                        </div>
                                        <div className="flex flex-wrap gap-4">
                                            <CheckboxInput checked={admissionForm.hostel} onChange={(c) => setAdmissionForm((p) => ({ ...p, hostel: c }))} label="Hostel Required" />
                                            <CheckboxInput checked={admissionForm.transport} onChange={(c) => setAdmissionForm((p) => ({ ...p, transport: c }))} label="Transport Required" />
                                            <CheckboxInput checked={admissionForm.scholarship} onChange={(c) => setAdmissionForm((p) => ({ ...p, scholarship: c }))} label="Scholarship Consideration" />
                                        </div>
                                        <TextArea title="Admission Notes" value={admissionForm.notes} onChange={(v: string) => setAdmissionForm((p) => ({ ...p, notes: v }))} rows={3} />
                                        <div className="flex gap-2">
                                            <button type="button" className="btn-modal-solid" onClick={() => setEditAdmission(false)}>Save Course &amp; Preferences</button>
                                            <button type="button" className="btn-modal-outline" onClick={() => setEditAdmission(false)}>Cancel</button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Reference */}
                            <SectionCard title="Reference Source" editing={editReference} onEdit={() => setEditReference(true)}>
                                {!editReference ? (
                                    <div className="-m-4">
                                        <div className="grid grid-cols-1 gap-x-8 gap-y-5 px-5 py-5 sm:grid-cols-3">
                                            <FieldView label="Reference Type" value={data.referenceType} />
                                            <FieldView label="Referrer Name" value={data.referrerName} />
                                            <FieldView label="Referrer Contact" value={data.referrerContact} />
                                        </div>
                                        <div className="detail-strip border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                                            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
                                                <div className="sm:col-span-2">
                                                    <FieldView label="Reference Notes" value={data.referenceNotes} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <CustomSelect title="Reference Source" options={REFERENCE_OPTIONS} value={referenceForm.source} onChange={(o) => setReferenceForm((p) => ({ ...p, source: o || REFERENCE_OPTIONS[0] }))} isClearable={false} />
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <TextInput title="School Name" value={referenceForm.schoolName} onChange={(v: string) => setReferenceForm((p) => ({ ...p, schoolName: v }))} />
                                            <TextInput title="Referrer Contact" value={referenceForm.referrerContact} onChange={(v: string) => setReferenceForm((p) => ({ ...p, referrerContact: v }))} />
                                        </div>
                                        <TextInput title="Reference Notes" value={referenceForm.notes} onChange={(v: string) => setReferenceForm((p) => ({ ...p, notes: v }))} />
                                        <div className="flex gap-2">
                                            <button type="button" className="btn-modal-solid" onClick={() => setEditReference(false)}>Save Reference</button>
                                            <button type="button" className="btn-modal-outline" onClick={() => setEditReference(false)}>Cancel</button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Documents */}
                            <div className="space-y-2">
                                <div>
                                    <h3 className="detail-section-title">Documents ({documents.length})</h3>
                                    <p className="detail-section-helper">
                                        Optional · Upload 10th/12th/Diploma/UG Marksheet, Aadhaar Card, Transfer Certificate, or Other Documents
                                    </p>
                                </div>
                                <div className="space-y-3 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-[#0e1726]">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                                        <div className="min-w-0 flex-1 sm:max-w-[200px]">
                                            <CustomSelect options={DOCUMENT_OPTIONS} value={docType} onChange={(o) => setDocType(o || DOCUMENT_OPTIONS[0])} isClearable={false} />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <TextInput value={docNote} onChange={setDocNote} placeholder="Optional note (e.g. Attested...)" />
                                        </div>
                                        <input
                                            ref={docFileInputRef}
                                            type="file"
                                            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                                            className="hidden"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (!file) return;
                                                const sizeLabel =
                                                    file.size >= 1024 * 1024
                                                        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
                                                        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
                                                const uploadedBy = isTelecaller
                                                    ? data.owner || 'Priya Nair'
                                                    : 'Dr. Kavitha Rajan';
                                                const nowDate = new Date().toISOString().slice(0, 10);
                                                const newDoc = {
                                                    id: `doc-${Date.now()}`,
                                                    type: docType.label,
                                                    fileName: file.name,
                                                    size: sizeLabel,
                                                    uploadedAt: `${nowDate} · Just now`,
                                                    uploadedBy,
                                                };
                                                setDocuments((prev) => [newDoc, ...prev]);
                                                setTimelineItems((prev) => [
                                                    {
                                                        id: `act-${Date.now()}`,
                                                        title: 'Document Uploaded',
                                                        body: `Uploaded ${docType.label} (${file.name})${docNote.trim() ? ` — ${docNote.trim()}` : ''}.`,
                                                        by: isTelecaller
                                                            ? `${uploadedBy} (telecaller)`
                                                            : `${uploadedBy} (admin)`,
                                                        when: 'Just now',
                                                    },
                                                    ...prev,
                                                ]);
                                                Success('Document uploaded successfully');
                                                e.target.value = '';
                                            }}
                                        />
                                        <button
                                            type="button"
                                            className="btn-modal-solid shrink-0"
                                            onClick={() => docFileInputRef.current?.click()}
                                        >
                                            <Upload />
                                            Upload Document
                                        </button>
                                    </div>
                                    {documents.map((doc) => (
                                        <div key={doc.id} className="flex items-center gap-3 rounded-md border border-gray-100 px-3 py-2.5 dark:border-gray-800">
                                            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-soft-green text-[#125d3b]">
                                                <FileText className="h-4 w-4" />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="detail-field-value detail-field-value--flush">
                                                    {doc.type} · {doc.fileName} ({doc.size})
                                                </div>
                                                <div className="detail-field-label mt-0.5">
                                                    Uploaded {doc.uploadedAt} by {doc.uploadedBy}
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                aria-label={`Remove ${doc.fileName}`}
                                                onClick={() => {
                                                    confirmAction({
                                                        title: `Delete "${doc.fileName}"?`,
                                                        text: 'Are you sure you want to remove this document?',
                                                        confirmButtonText: 'Yes, Delete',
                                                        onConfirm: () => {
                                                            setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
                                                            setTimelineItems((prev) => [
                                                                {
                                                                    id: `act-${Date.now()}`,
                                                                    title: 'Document Removed',
                                                                    body: `Removed ${doc.type} (${doc.fileName}).`,
                                                                    by: isTelecaller
                                                                        ? `${data.owner || 'Priya Nair'} (telecaller)`
                                                                        : 'Dr. Kavitha Rajan (admin)',
                                                                    when: 'Just now',
                                                                },
                                                                ...prev,
                                                            ]);
                                                            Success('Document removed');
                                                        },
                                                    });
                                                }}
                                                className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <UpdateAdmissionStageModal
                open={showUpdateStage}
                onClose={() => setShowUpdateStage(false)}
                studentName={data.studentName}
                recordNumber={data.recordNumber}
                institutionShort={(data.institution || 'KCE').split('—')[0]?.trim().split(' ')[0] || 'KCE'}
                currentStage={currentStage}
                mode={mode}
                onConfirm={({ stage, reason }) => {
                    const nextLabel = String(stage.label || '').trim();
                    if (!nextLabel || nextLabel === currentStage) return;
                    setCurrentStage(nextLabel);
                    setStageHistory([
                        {
                            id: `stage-${Date.now()}`,
                            title: nextLabel,
                            subtitle: reason?.trim()
                                ? `Current admission stage · ${reason.trim()}`
                                : 'Current admission stage',
                            date: new Date().toISOString().slice(0, 10),
                            by: data.owner || 'Dr. Kavitha Rajan',
                            isCurrent: true,
                        },
                    ]);
                }}
            />

            <CallAndUpdateModal
                open={showCallUpdate}
                onClose={() => setShowCallUpdate(false)}
                studentName={data.studentName}
                recordNumber={data.recordNumber}
                mobile={data.mobile}
                statusBadge={currentStage}
                referredCounsellor={
                    currentStage.toLowerCase().includes('counsell') ? 'Prof. Rajesh Kumar' : undefined
                }
                institutionShort={(data.institution || 'KCE').split('—')[0]?.trim().split(' ')[0] || 'KCE'}
                course={data.course}
                city={data.city}
                callsAttempted={data.callsAttempted}
                callsConnected={data.callsConnected}
                scheduledAt="2026-12-06 11:30 AM"
            />
        </div>
    );

    const portalTarget = typeof document !== 'undefined' ? document.getElementById('modal-portal') || document.body : null;
    return portalTarget ? ReactDOM.createPortal(drawerContent, portalTarget) : drawerContent;
};

export default ContactDetailSidebar;
