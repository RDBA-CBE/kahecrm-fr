import React, { useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import {
    CalendarClock,
    FileText,
    Loader2,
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
import Models from '@/imports/models.import';
import { Validation } from '@/utils/imports.utils';
import {
    capitalizeFLetter,
    confirmAction,
    Dropdown,
    Failure,
    getActiveAcademicYearId,
    getActiveAcademicYearLabel,
    Success,
    useModalScrollLock,
    useSetState,
} from '@/utils/functions.utils';
import * as Yup from 'yup';
import {
    CONTACT_CITY_OPTIONS,
    CONTACT_COUNSELLOR_OPTIONS,
    CONTACT_DOCUMENT_OPTIONS,
    CONTACT_FORM_COUNSELLING_STATUS_OPTIONS,
    CONTACT_FORM_STAGE_OPTIONS,
    CONTACT_GENDER_OPTIONS,
    CONTACT_REFERENCE_OPTIONS,
    CONTACT_RELATION_OPTIONS,
    CONTACT_SESSION_MODE_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';

type Option = { value: string | number; label: string };

export interface ContactDetailData {
    id?: string | number;
    studentName: string;
    statusBadge?: string;
    recordNumber: string;
    academicYear?: string;
    academicYearId?: string | number | null;
    leadSource?: string;
    leadSourceId?: string | number | null;
    owner?: string;
    callsAttempted?: number;
    callsConnected?: number;
    callsCompleted?: number;
    lastOutcome?: string;
    nextAction?: string;
    followUpStatus?: string | null;
    nextFollowUpDate?: string | null;
    counsellingStatus?: string | null;
    admissionStage?: string | null;
    admissionStageId?: string | number | null;
    resultPending?: boolean;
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
    specializationId?: string | number | null;
    institution?: string;
    institutionId?: string | number | null;
    course?: string;
    courseId?: string | number | null;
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
        id?: string | number;
        type?: string;
        docType?: string;
        fileName: string;
        size?: string;
        fileSizeLabel?: string;
        notes?: string;
        storagePath?: string;
        mimeType?: string;
        contactId?: string | number;
        uploadedAt?: string;
        uploadedBy?: string;
    }>;
}

export type ContactDetailTab = (typeof TABS)[number]['id'];

export interface ContactDetailSidebarProps {
    open: boolean;
    onClose: () => void;
    contact?: ContactDetailData | null;
    initialTab?: ContactDetailTab;
    /** Opens the shared create/edit contact modal (same flow as Add Contact). */
    onEditContact?: () => void;
    /** Called after a successful inline section update (refresh parent contact). */
    onContactUpdated?: (contactId: string | number) => void | Promise<void>;
    /** Admin keeps assignment/verify tools; telecaller sees simplified actions + counselling. */
    mode?: 'admin' | 'telecaller';
}

const GENDER_OPTIONS: Option[] = CONTACT_GENDER_OPTIONS;
const RELATION_OPTIONS: Option[] = CONTACT_RELATION_OPTIONS;
const CITY_OPTIONS: Option[] = CONTACT_CITY_OPTIONS.filter((o) => o.value !== 'All Cities');
const REFERENCE_OPTIONS: Option[] = CONTACT_REFERENCE_OPTIONS;

const toOption = (value: any, label?: any): Option | null => {
    if (value === null || value === undefined || value === '' || value === '-') return null;
    const resolvedLabel =
        label === null || label === undefined || label === '' || label === '-'
            ? String(value)
            : String(label);
    return { value, label: capitalizeFLetter(resolvedLabel) };
};

const COUNSELLING_STATUS_OPTIONS: Option[] = CONTACT_FORM_COUNSELLING_STATUS_OPTIONS;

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
    { id: 'timeline', label: 'Activity Timeline' },
    { id: 'calls', label: 'Calls & Follow-ups' },
    { id: 'counselling', label: 'Counselling' },
    { id: 'whatsapp', label: 'WhatsApp' },
    { id: 'emails', label: 'Emails' },
] as const;

const displayValue = (value: any, fallback = '-') => {
    if (value === null || value === undefined || value === '' || value === '-') return fallback;
    return String(value);
};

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

const resolveStageName = (item: any) => {
    const stageObj =
        item?.stage ||
        item?.admissionStage ||
        item?.toStage ||
        item?.newStage ||
        item?.currentStage;
    if (stageObj && typeof stageObj === 'object') {
        return (
            stageObj.name ||
            stageObj.label ||
            stageObj.stageName ||
            stageObj.title ||
            ''
        );
    }
    return (
        item?.stageName ||
        item?.admissionStageName ||
        item?.toStageName ||
        item?.newStageName ||
        (typeof stageObj === 'string' ? stageObj : '') ||
        item?.stage ||
        ''
    );
};

const resolvePreviousStageName = (item: any) => {
    const prev =
        item?.previousStage ||
        item?.fromStage ||
        item?.oldStage ||
        item?.priorStage;
    if (prev && typeof prev === 'object') {
        return prev.name || prev.label || prev.stageName || prev.title || '';
    }
    return (
        item?.previousStageName ||
        item?.fromStageName ||
        item?.oldStageName ||
        (typeof prev === 'string' ? prev : '') ||
        ''
    );
};

const resolveStageActor = (item: any) => {
    const by =
        item?.changedByName ||
        item?.changedBy ||
        item?.createdByName ||
        item?.createdBy ||
        item?.updatedByName ||
        item?.updatedBy ||
        item?.userName ||
        item?.user;
    if (by && typeof by === 'object') {
        return (
            by.name ||
            `${by.first_name || by.firstName || ''} ${by.last_name || by.lastName || ''}`.trim() ||
            by.username ||
            ''
        );
    }
    return by ? String(by) : '-';
};

const mapStageHistoryItem = (item: any, index: number, isFirst: boolean): StageHistoryEntry => {
    const title = resolveStageName(item) || 'Stage Update';
    const previous = resolvePreviousStageName(item);
    const reason =
        item?.reason ||
        item?.notes ||
        item?.remark ||
        item?.remarks ||
        item?.comment ||
        item?.description ||
        '';
    const subtitleParts = [
        previous ? `From ${previous}` : null,
        reason ? String(reason).trim() : null,
        !previous && !reason ? 'Admission stage update' : null,
    ].filter(Boolean);

    return {
        id: String(item?.id ?? item?.stageHistoryId ?? `stage-${index}`),
        title: String(title),
        subtitle: subtitleParts.join(' · '),
        date: formatDisplayDate(
            item?.changedAt ||
                item?.createdAt ||
                item?.updatedAt ||
                item?.date ||
                item?.created_at ||
                item?.updated_at
        ),
        by: resolveStageActor(item),
        isCurrent:
            Boolean(item?.isCurrent ?? item?.is_current ?? item?.current) || isFirst,
    };
};

const mapStageHistoryList = (res: any): StageHistoryEntry[] => {
    const list = Array.isArray(res)
        ? res
        : res?.data ?? res?.results ?? res?.items ?? [];
    if (!Array.isArray(list)) return [];
    return list.map((item: any, index: number) => mapStageHistoryItem(item, index, index === 0));
};

const buildTimelineFromContact = (c: ContactDetailData) => {
    const items: Array<{ id: string; title: string; body: string; by: string; when: string }> = [];
    const actor = c.owner && c.owner !== '-' ? c.owner : '-';

    if (c.admissionStage || (c.statusBadge && c.statusBadge !== '-')) {
        items.push({
            id: 'act-stage',
            title: 'Admission Stage',
            body: displayValue(c.admissionStage || c.statusBadge),
            by: actor,
            when: displayValue(c.createdDate, '—'),
        });
    }

    if (c.callOutcome || (c.callsAttempted ?? 0) > 0 || (c.callsConnected ?? 0) > 0) {
        items.push({
            id: 'act-calls',
            title: 'Call Summary',
            body: [
                `Attempts: ${c.callsAttempted ?? 0}`,
                `Successful: ${c.callsConnected ?? 0}`,
                c.callsCompleted != null ? `Completed: ${c.callsCompleted}` : null,
                c.lastOutcome && c.lastOutcome !== '-' ? `Outcome: ${c.lastOutcome}` : null,
            ]
                .filter(Boolean)
                .join(' · '),
            by: actor,
            when: '—',
        });
    }

    if (c.followUpStatus || c.nextFollowUpDate) {
        items.push({
            id: 'act-followup',
            title: 'Follow-up',
            body: [
                c.followUpStatus ? `Status: ${c.followUpStatus}` : null,
                c.nextFollowUpDate ? `Next: ${formatDisplayDate(c.nextFollowUpDate)}` : null,
                c.nextAction && c.nextAction !== '-' ? c.nextAction : null,
            ]
                .filter(Boolean)
                .join(' · '),
            by: actor,
            when: c.nextFollowUpDate ? formatDisplayDate(c.nextFollowUpDate) : '—',
        });
    }

    if (c.counsellingStatus) {
        items.push({
            id: 'act-counselling',
            title: 'Counselling Status',
            body: String(c.counsellingStatus),
            by: actor,
            when: '—',
        });
    }

    return items;
};

const emptyContact: ContactDetailData = {
    studentName: '-',
    statusBadge: '-',
    recordNumber: '-',
    academicYear: '-',
    leadSource: '-',
    owner: '-',
    callsAttempted: 0,
    callsConnected: 0,
    callsCompleted: 0,
    lastOutcome: '-',
    nextAction: '-',
    followUpStatus: null,
    nextFollowUpDate: null,
    counsellingStatus: null,
    admissionStage: null,
    admissionStageId: null,
    resultPending: false,
    assignedOwner: '-',
    followUpOwner: '-',
    assignedDate: '-',
    createdDate: '-',
    mobile: '-',
    email: '-',
    city: '-',
    dob: null,
    age: '-',
    gender: '-',
    parentName: '-',
    parentRelation: '-',
    parentMobile: '-',
    address: '-',
    qualification: '-',
    resultMarks: '-',
    batch: '-',
    school: '-',
    board: '-',
    stream: '-',
    marks10th: '-',
    specialization: '-',
    institution: '-',
    course: '-',
    applicationNo: '-',
    hostel: '-',
    transport: '-',
    scholarship: '-',
    admissionNotes: '-',
    referenceType: '-',
    referrerName: '-',
    referrerContact: '-',
    referenceNotes: '-',
    documents: [],
};

const FieldView = ({ label, value, valueClassName = '' }: { label: string; value?: React.ReactNode; valueClassName?: string }) => (
    <div className="min-w-0">
        <div className="detail-field-label">{label}</div>
        <div className={`detail-field-value ${valueClassName}`}>
            {value != null && value !== '' ? value : '—'}
        </div>
    </div>
);

const matchOption = (options: Option[], raw: any, fallback: Option): Option => {
    if (raw == null || raw === '' || raw === '-') return fallback;
    if (typeof raw === 'object' && (raw.value != null || raw.label != null)) {
        const byValue = options.find((o) => String(o.value) === String(raw.value));
        if (byValue) return byValue;
        const byLabel = options.find(
            (o) => String(o.label).toLowerCase() === String(raw.label || '').toLowerCase()
        );
        if (byLabel) return byLabel;
        return { value: raw.value ?? raw.label, label: raw.label ?? String(raw.value) };
    }
    const str = String(raw).trim();
    return (
        options.find((o) => String(o.value) === str || String(o.label).toLowerCase() === str.toLowerCase()) || {
            value: str,
            label: str,
        }
    );
};

const parseDob = (raw: any): Date | null => {
    if (!raw || raw === '-') return null;
    if (raw instanceof Date) return raw;
    const str = String(raw).trim();
    // dd-mm-yyyy or dd/mm/yyyy
    const m = str.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (m) {
        const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
        return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(str);
    return Number.isNaN(d.getTime()) ? null : d;
};

const formatDisplayDate = (raw: any) => {
    if (raw === null || raw === undefined || raw === '' || raw === '-') return '-';
    const parsed = parseDob(raw);
    if (parsed) {
        const y = parsed.getFullYear();
        const m = String(parsed.getMonth() + 1).padStart(2, '0');
        const d = String(parsed.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    return String(raw);
};

const buildPersonalFormFromContact = (c: ContactDetailData) => ({
    studentName: c.studentName && c.studentName !== '-' ? c.studentName : '',
    mobile: c.mobile && c.mobile !== '-' ? c.mobile : '',
    dob: parseDob(c.dob),
    gender: matchOption(GENDER_OPTIONS, c.gender, GENDER_OPTIONS[0]),
    email: c.email && c.email !== '-' ? c.email : '',
    city: matchOption(CITY_OPTIONS, c.city, CITY_OPTIONS[0]),
    parentName: c.parentName && c.parentName !== '-' ? c.parentName : '',
    relation: matchOption(RELATION_OPTIONS, c.parentRelation, RELATION_OPTIONS[0]),
    parentMobile: c.parentMobile && c.parentMobile !== '-' ? c.parentMobile : '',
    address: !c.address || c.address === '-' || c.address === 'Not recorded' ? '' : c.address,
});

const buildAcademicFormFromContact = (c: ContactDetailData) => ({
    qualification: c.qualification && c.qualification !== '-' ? c.qualification : '',
    school: c.school && c.school !== '-' ? c.school : '',
    board: c.board && c.board !== '-' ? c.board : '',
    stream: c.stream && c.stream !== '-' ? c.stream : '',
    marks10th: c.marks10th && c.marks10th !== '-' && c.marks10th !== '—' ? c.marks10th : '',
    batch: c.batch && c.batch !== '-' && c.batch !== '—' ? c.batch : '',
});

const buildAdmissionFormFromContact = (c: ContactDetailData) => ({
    institution:
        toOption(c.institutionId, c.institution) ||
        (c.institution && c.institution !== '-' ? toOption(c.institution, c.institution) : null),
    course:
        toOption(c.courseId, c.course) ||
        (c.course && c.course !== '-' ? toOption(c.course, c.course) : null),
    specialization:
        toOption(c.specializationId, c.specialization) ||
        (c.specialization && c.specialization !== '-'
            ? toOption(c.specialization, c.specialization)
            : null),
    leadSource:
        toOption(c.leadSourceId, c.leadSource) ||
        (c.leadSource && c.leadSource !== '-' ? toOption(c.leadSource, c.leadSource) : null),
    applicationNo:
        !c.applicationNo || c.applicationNo === '-' || c.applicationNo === 'Not applied yet'
            ? ''
            : c.applicationNo,
    hostel: String(c.hostel || '').toLowerCase() === 'yes' || c.hostel === true || c.hostel === 'true',
    transport:
        String(c.transport || '').toLowerCase() === 'yes' ||
        c.transport === true ||
        c.transport === 'true',
    scholarship:
        String(c.scholarship || '').toLowerCase() === 'yes' ||
        c.scholarship === true ||
        c.scholarship === 'true',
    notes: c.admissionNotes && c.admissionNotes !== '-' ? c.admissionNotes : '',
});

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
    onEditContact,
    onContactUpdated,
    mode = 'admin',
}) => {
    const isTelecaller = mode === 'telecaller';
    const data: ContactDetailData = {
        ...emptyContact,
        ...(contact || {}),
    };
    const visibleTabs = isTelecaller
        ? ([
              { id: 'overview', label: 'Overview' },
              { id: 'timeline', label: 'Activity Timeline' },
              { id: 'calls', label: 'Calls & Follow-ups' },
              { id: 'counselling', label: 'Counselling' },
              { id: 'whatsapp', label: 'WhatsApp' },
              { id: 'emails', label: 'Emails' },
          ] as const)
        : TABS;

    const resolvedStage =
        (data.admissionStage && data.admissionStage !== '-'
            ? data.admissionStage
            : data.statusBadge) || '-';

    const [state, setState] = useSetState({
        currentStage: resolvedStage,
        stageHistory: [] as StageHistoryEntry[],
        stageHistoryLoading: false,
        timelineItems: buildTimelineFromContact(data),
        activeTab: initialTab,
        editPersonal: false,
        editAcademic: false,
        editAdmission: false,
        editReference: false,
        academicTrack: '12th Completed / UG Admission',
        resultPending: Boolean(data.resultPending),
        entryType: 'lateral',
        docType: DOCUMENT_OPTIONS[0],
        docNote: '',
        documents: data.documents || [],
        showUploadDocForm: false,
        uploadFile: null as File | null,
        isUploadingDoc: false,
        isDeletingDocId: null as string | number | null,
        isSavingSection: false,
        timelineNote: '',
        showUpdateStage: false,
        showCallUpdate: false,
        showReschedule: false,
        callbackDate: parseDob(data.nextFollowUpDate) as Date | null,
        callbackTime: '',
        callbackNote: '',
        showApptEditor: false,
        counsellingStatus: matchOption(
            COUNSELLING_STATUS_OPTIONS,
            data.counsellingStatus,
            null as any
        ),
        admissionStage: matchOption(
            ADMISSION_STAGE_OPTIONS,
            data.admissionStage || data.statusBadge,
            null as any
        ),
        counsellingNotes: data.nextAction && data.nextAction !== '-' ? data.nextAction : '',
        postFollowUp: false,
        apptDate: parseDob(data.nextFollowUpDate) as Date | null,
        apptTime: '',
        sessionMode: null as Option | null,
        counsellor: null as Option | null,
        apptStatus: null as Option | null,
        waTemplate: WHATSAPP_TEMPLATE_OPTIONS[0],
        waMessage: '',
        waMessages: SAMPLE_WHATSAPP,
        expandedEmailId: null,
        showComposeEmail: false,
        composeSubject: '',
        composeBody: '',
        showVerifyAdmission: false,
        verifyReceiptId: '',
        personalForm: {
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
    },
        admissionForm: buildAdmissionFormFromContact(data),
        referenceForm: {
            source: REFERENCE_OPTIONS[0],
            schoolName: data.referrerName || '',
            referrerContact: data.referrerContact || '',
            notes: data.referenceNotes || '',
        },
        academicForm: buildAcademicFormFromContact(data),
        institutionOptions: [] as Option[],
        institutionPage: 1,
        institutionHasNext: null as string | null,
        institutionLoading: false,
        courseOptions: [] as Option[],
        coursePage: 1,
        courseHasNext: null as string | null,
        courseLoading: false,
        specializationOptions: [] as Option[],
        specializationPage: 1,
        specializationHasNext: null as string | null,
        specializationLoading: false,
        leadSourceOptions: [] as Option[],
        leadSourcePage: 1,
        leadSourceHasNext: null as string | null,
        leadSourceLoading: false,
    });

    const docFileInputRef = useRef<HTMLInputElement | null>(null);

    const loadInstitutionList = async () => {
        try {
            setState({ institutionLoading: true });
            const res: any = await Models.masters.institute_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                institutionOptions: opts,
                institutionPage: 1,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.error('loadInstitutionList error:', error);
        }
    };

    const loadMoreInstitutionList = async () => {
        if (!state.institutionHasNext || state.institutionLoading) return;
        try {
            setState({ institutionLoading: true });
            const nextPage = (state.institutionPage || 1) + 1;
            const res: any = await Models.masters.institute_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                institutionOptions: [...state.institutionOptions, ...opts],
                institutionPage: nextPage,
                institutionHasNext: hasNext,
                institutionLoading: false,
            });
        } catch (error) {
            setState({ institutionLoading: false });
            console.error('loadMoreInstitutionList error:', error);
        }
    };

    const loadCourseList = async (institutionId?: string | number | null) => {
        if (!institutionId) {
            setState({ courseOptions: [], coursePage: 1, courseHasNext: null });
            return;
        }
        try {
            setState({ courseLoading: true });
            const res: any = await Models.masters.course_list(1, { institution_id: institutionId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ courseOptions: opts, coursePage: 1, courseHasNext: hasNext, courseLoading: false });
        } catch (error) {
            setState({ courseOptions: [], courseLoading: false });
            console.error('loadCourseList error:', error);
        }
    };

    const loadMoreCourseList = async () => {
        if (!state.courseHasNext || state.courseLoading) return;
        const institutionId = state.admissionForm?.institution?.value;
        if (!institutionId) return;
        try {
            setState({ courseLoading: true });
            const nextPage = (state.coursePage || 1) + 1;
            const res: any = await Models.masters.course_list(nextPage, { institution_id: institutionId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                courseOptions: [...state.courseOptions, ...opts],
                coursePage: nextPage,
                courseHasNext: hasNext,
                courseLoading: false,
            });
        } catch (error) {
            setState({ courseLoading: false });
            console.error('loadMoreCourseList error:', error);
        }
    };

    const loadSpecializationList = async () => {
        try {
            setState({ specializationLoading: true });
            const res: any = await Models.masters.specialization_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                specializationOptions: opts,
                specializationPage: 1,
                specializationHasNext: hasNext,
                specializationLoading: false,
            });
        } catch (error) {
            setState({ specializationLoading: false });
            console.error('loadSpecializationList error:', error);
        }
    };

    const loadMoreSpecializationList = async () => {
        if (!state.specializationHasNext || state.specializationLoading) return;
        try {
            setState({ specializationLoading: true });
            const nextPage = (state.specializationPage || 1) + 1;
            const res: any = await Models.masters.specialization_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                specializationOptions: [...state.specializationOptions, ...opts],
                specializationPage: nextPage,
                specializationHasNext: hasNext,
                specializationLoading: false,
            });
        } catch (error) {
            setState({ specializationLoading: false });
            console.error('loadMoreSpecializationList error:', error);
        }
    };

    const loadLeadSourceList = async () => {
        try {
            setState({ leadSourceLoading: true });
            const res: any = await Models.masters.source_list(1);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                leadSourceOptions: opts,
                leadSourcePage: 1,
                leadSourceHasNext: hasNext,
                leadSourceLoading: false,
            });
        } catch (error) {
            setState({ leadSourceLoading: false });
            console.error('loadLeadSourceList error:', error);
        }
    };

    const loadMoreLeadSourceList = async () => {
        if (!state.leadSourceHasNext || state.leadSourceLoading) return;
        try {
            setState({ leadSourceLoading: true });
            const nextPage = (state.leadSourcePage || 1) + 1;
            const res: any = await Models.masters.source_list(nextPage);
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                leadSourceOptions: [...state.leadSourceOptions, ...opts],
                leadSourcePage: nextPage,
                leadSourceHasNext: hasNext,
                leadSourceLoading: false,
            });
        } catch (error) {
            setState({ leadSourceLoading: false });
            console.error('loadMoreLeadSourceList error:', error);
        }
    };

    const rematchOption = (current: Option | null, options: Option[]) => {
        if (!current || !options?.length) return current;
        const byValue = options.find((o) => String(o.value) === String(current.value));
        if (byValue) return byValue;
        const byLabel = options.find(
            (o) => String(o.label).toLowerCase() === String(current.label).toLowerCase()
        );
        return byLabel || current;
    };

    const optionChanged = (prev: Option | null, next: Option | null) => {
        if (!prev && !next) return false;
        if (!prev || !next) return true;
        return String(prev.value) !== String(next.value) || String(prev.label) !== String(next.label);
    };

    const loadAdmissionDropdowns = (institutionId?: string | number | null) => {
        loadInstitutionList();
        loadSpecializationList();
        loadLeadSourceList();
        if (institutionId) {
            loadCourseList(institutionId);
        } else {
            setState({ courseOptions: [], coursePage: 1, courseHasNext: null });
        }
    };

    const loadStageHistory = async (contactId?: string | number | null) => {
        if (contactId == null || contactId === '') {
            setState({ stageHistory: [], stageHistoryLoading: false });
            return;
        }
        try {
            setState({ stageHistoryLoading: true });
            const res: any = await Models.contacts.stage_histories(contactId, { pagination: false });
            setState({
                stageHistory: mapStageHistoryList(res),
                stageHistoryLoading: false,
            });
        } catch (error) {
            console.error('stage_histories error:', error);
            setState({ stageHistory: [], stageHistoryLoading: false });
        }
    };

    useEffect(() => {
        const nextStage =
            (data.admissionStage && data.admissionStage !== '-'
                ? data.admissionStage
                : data.statusBadge && data.statusBadge !== '-'
                  ? data.statusBadge
                  : '-') || '-';
        const nextAdmission = buildAdmissionFormFromContact(data);
        setState({
            currentStage: nextStage,
            stageHistory: [],
            timelineItems: buildTimelineFromContact(data),
            documents: data.documents || [],
            verifyReceiptId: '',
            personalForm: buildPersonalFormFromContact(data),
            academicForm: buildAcademicFormFromContact(data),
            admissionForm: nextAdmission,
            resultPending: Boolean(data.resultPending),
            counsellingStatus: matchOption(
                COUNSELLING_STATUS_OPTIONS,
                data.counsellingStatus,
                null as any
            ),
            admissionStage: matchOption(
                ADMISSION_STAGE_OPTIONS,
                data.admissionStage || data.statusBadge,
                null as any
            ),
            counsellingNotes: data.nextAction && data.nextAction !== '-' ? data.nextAction : '',
            callbackDate: parseDob(data.nextFollowUpDate),
            apptDate: parseDob(data.nextFollowUpDate),
            editPersonal: false,
            editAcademic: false,
            editAdmission: false,
            editReference: false,
            showUploadDocForm: false,
            uploadFile: null,
            docNote: '',
            docType: DOCUMENT_OPTIONS[0],
            courseOptions: [],
            coursePage: 1,
            courseHasNext: null,
        });
        if (open) {
            loadAdmissionDropdowns(nextAdmission.institution?.value ?? null);
            loadStageHistory(data.id);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        open,
        contact?.id,
        contact?.recordNumber,
        data.statusBadge,
        data.admissionStage,
        data.owner,
        data.recordNumber,
        data.callOutcome,
        data.callsAttempted,
        data.callsConnected,
        data.followUpStatus,
        data.nextFollowUpDate,
        data.counsellingStatus,
        data.nextAction,
    ]);

    useEffect(() => {
        if (!open) return;
        const nextInstitution = rematchOption(state.admissionForm.institution, state.institutionOptions);
        const nextCourse = rematchOption(state.admissionForm.course, state.courseOptions);
        const nextSpec = rematchOption(state.admissionForm.specialization, state.specializationOptions);
        const nextLead = rematchOption(state.admissionForm.leadSource, state.leadSourceOptions);
        const changed =
            optionChanged(state.admissionForm.institution, nextInstitution) ||
            optionChanged(state.admissionForm.course, nextCourse) ||
            optionChanged(state.admissionForm.specialization, nextSpec) ||
            optionChanged(state.admissionForm.leadSource, nextLead);
        if (!changed) return;
        setState({
            admissionForm: {
                ...state.admissionForm,
                institution: nextInstitution,
                course: nextCourse,
                specialization: nextSpec,
                leadSource: nextLead,
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        open,
        state.institutionOptions,
        state.courseOptions,
        state.specializationOptions,
        state.leadSourceOptions,
    ]);

    const startInlineEdit = (section: 'personal' | 'academic' | 'admission' | 'reference') => {
        if (section === 'personal') {
            setState({
                editPersonal: true,
                editAcademic: false,
                editAdmission: false,
                editReference: false,
                personalForm: buildPersonalFormFromContact(data),
            });
            return;
        }
        if (section === 'academic') {
            setState({
                editPersonal: false,
                editAcademic: true,
                editAdmission: false,
                editReference: false,
                academicForm: buildAcademicFormFromContact(data),
            });
            return;
        }
        if (section === 'admission') {
            const nextAdmission = buildAdmissionFormFromContact(data);
            setState({
                editPersonal: false,
                editAcademic: false,
                editAdmission: true,
                editReference: false,
                admissionForm: nextAdmission,
            });
            loadAdmissionDropdowns(nextAdmission.institution?.value ?? null);
            return;
        }
        setState({
            editPersonal: false,
            editAcademic: false,
            editAdmission: false,
            editReference: true,
        });
    };

    /** Same field mapping as AddStudentContactModal → all_contacts buildContactPayload */
    const buildUpdatePayload = () => {
        const track = String(state.academicTrack || '');
        let educationLevel: string | null = null;
        if (track.includes('PG')) educationLevel = 'PG';
        else if (track.includes('Diploma')) educationLevel = 'Diploma';
        else if (track.includes('UG') || track.includes('12th')) educationLevel = 'UG';

        const dob = state.personalForm.dob;
        const dateOfBirth =
            dob instanceof Date && !Number.isNaN(dob.getTime())
                ? `${String(dob.getDate()).padStart(2, '0')}-${String(dob.getMonth() + 1).padStart(2, '0')}-${dob.getFullYear()}`
                : null;

        const activeYearId = getActiveAcademicYearId();
        const activeYearLabel = getActiveAcademicYearLabel();

        return {
            studentName: state.personalForm.studentName?.trim() || '',
            mobile: String(state.personalForm.mobile || '')
                .replace(/\D/g, '')
                .slice(0, 10),
            email: state.personalForm.email?.trim() || '',
            parentName: state.personalForm.parentName?.trim() || '',
            parentRelation: state.personalForm.relation?.value ?? null,
            parentMobile: String(state.personalForm.parentMobile || '')
                .replace(/\D/g, '')
                .slice(0, 10),
            city: state.personalForm.city?.value ?? null,
            gender: state.personalForm.gender?.value ?? null,
            dateOfBirth,
            address: state.personalForm.address?.trim() || '',
            educationLevel,
            currentQualification: state.academicForm.qualification?.trim() || '',
            schoolOrCollege: state.academicForm.school?.trim() || '',
            boardOrUniversity: state.academicForm.board?.trim() || '',
            streamOrDegree: state.academicForm.stream?.trim() || '',
            resultPending: Boolean(state.resultPending),
            tenthPercentage: state.academicForm.marks10th?.trim() || '',
            passingYear: state.academicForm.batch?.trim() || '',
            interestedInstitution: state.admissionForm.institution?.value ?? null,
            interestedCourse: state.admissionForm.course?.value ?? null,
            interestedSpecialization: state.admissionForm.specialization?.value ?? null,
            enquirySource: state.admissionForm.leadSource?.value ?? null,
            hostelRequired: Boolean(state.admissionForm.hostel),
            transportRequired: Boolean(state.admissionForm.transport),
            scholarshipInterest: Boolean(state.admissionForm.scholarship),
            whatsappOptIn: true,
            academicYearId: data.academicYearId ?? activeYearId,
            academicYear:
                data.academicYear && data.academicYear !== '-'
                    ? data.academicYear
                    : activeYearLabel || null,
        };
    };

    const handleSaveSection = async (section: 'personal' | 'academic' | 'admission') => {
        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        try {
            setState({ isSavingSection: true });
            const body = buildUpdatePayload();
            await Validation.createStudentContactValidation.validate(
                {
                    studentName: body.studentName,
                    mobile: body.mobile,
                    email: body.email,
                    parentMobile: body.parentMobile,
                },
                { abortEarly: false }
            );

            await Models.contacts.update(body, contactId);
            setState({
                isSavingSection: false,
                editPersonal: section === 'personal' ? false : state.editPersonal,
                editAcademic: section === 'academic' ? false : state.editAcademic,
                editAdmission: section === 'admission' ? false : state.editAdmission,
            });
            Success('Contact updated successfully');
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ isSavingSection: false });
            if (error instanceof Yup.ValidationError) {
                Failure(error.inner?.[0]?.message || 'Please enter all required fields');
                return;
            }
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to update contact'
            );
        }
    };

    const statusKey = String(state.currentStage || '').toLowerCase();
    const statusBadgeClass =
        statusKey === 'interested' || statusKey === 'applied' || statusKey === 'admitted'
            ? 'badge-soft-green'
            : statusKey === 'contacted'
              ? 'inline-flex items-center rounded-md border border-[#ddd6fe] bg-[#ede9fe] px-2.5 text-[#6d28d9]'
              : statusKey === 'new'
                ? 'inline-flex items-center rounded-md border border-gray-200 bg-gray-100 px-2.5 text-secondary'
                : 'badge-stage-warning';

    useModalScrollLock(open);

    useEffect(() => {
        if (!open) return;
        setState({
            activeTab: initialTab,
            editPersonal: false,
            editAcademic: false,
            editAdmission: false,
            editReference: false,
            showUpdateStage: false,
            showCallUpdate: false,
            showReschedule: false,
            showApptEditor: false,
            counsellingNotes: '',
            postFollowUp: false,
            waTemplate: WHATSAPP_TEMPLATE_OPTIONS[0],
            waMessage: '',
            waMessages: SAMPLE_WHATSAPP,
            expandedEmailId: null,
            showComposeEmail: false,
            composeSubject: '',
            composeBody: '',
            showVerifyAdmission: false,
            verifyReceiptId: '',
            showUploadDocForm: false,
            uploadFile: null,
            docNote: '',
            docType: DOCUMENT_OPTIONS[0],
            isUploadingDoc: false,
            isDeletingDocId: null,
        });
    }, [open, initialTab]);

    const mapUploadedDocument = (raw: any) => {
        const item = raw?.data ?? raw;
        return {
            id: item?.id ?? item?.documentId ?? `doc-${Date.now()}`,
            contactId: item?.contactId ?? item?.contact_id ?? data.id,
            type: item?.docType || item?.type || item?.documentType || '',
            docType: item?.docType || item?.type || '',
            fileName: item?.fileName || item?.file_name || item?.name || 'Document',
            size: item?.fileSizeLabel || item?.file_size_label || item?.size || '',
            fileSizeLabel: item?.fileSizeLabel || item?.file_size_label || item?.size || '',
            notes: item?.notes || '',
            storagePath: item?.storagePath || item?.storage_path || '',
            mimeType: item?.mimeType || item?.mime_type || '',
            uploadedAt: item?.uploadedAt || item?.createdAt || new Date().toISOString().slice(0, 10),
            uploadedBy: item?.uploadedBy || item?.uploaded_by || '',
        };
    };

    const handleOpenUploadDocForm = () => {
        if (!data.id) {
            Failure('Contact id not found. Open a saved contact to upload documents.');
            return;
        }
        setState({
            showUploadDocForm: true,
            uploadFile: null,
            docNote: '',
            docType: DOCUMENT_OPTIONS[0],
        });
        if (docFileInputRef.current) docFileInputRef.current.value = '';
    };

    const handleCloseUploadDocForm = () => {
        if (state.isUploadingDoc) return;
        setState({ showUploadDocForm: false, uploadFile: null, docNote: '', docType: DOCUMENT_OPTIONS[0] });
        if (docFileInputRef.current) docFileInputRef.current.value = '';
    };

    const handleSubmitUploadDocument = async () => {
        if (!data.id) {
            Failure('Contact id not found.');
            return;
        }
        if (!state.uploadFile) {
            Failure('Please choose a file to upload.');
            return;
        }
        if (!state.docType?.label) {
            Failure('Please select a document type.');
            return;
        }

        try {
            setState({ isUploadingDoc: true });
            const formData = new FormData();
            formData.append('contactId', String(data.id));
            formData.append('docType', state.docType.label);
            formData.append('file', state.uploadFile);
            if (state.docNote.trim()) {
                formData.append('notes', state.docNote.trim());
            }

            const res: any = await Models.contacts.upload_document(formData);
            const mapped = mapUploadedDocument(res);
            setState({
                isUploadingDoc: false,
                showUploadDocForm: false,
                uploadFile: null,
                docNote: '',
                docType: DOCUMENT_OPTIONS[0],
                documents: [mapped, ...state.documents],
                timelineItems: [
                    {
                        id: `act-${Date.now()}`,
                        title: 'Document Uploaded',
                        body: `Uploaded ${mapped.type || mapped.docType} (${mapped.fileName})${
                            mapped.notes ? ` — ${mapped.notes}` : ''
                        }.`,
                        by: isTelecaller
                            ? `${data.owner || 'Staff'} (telecaller)`
                            : 'Admin',
                        when: 'Just now',
                    },
                    ...state.timelineItems,
                ],
            });
            if (docFileInputRef.current) docFileInputRef.current.value = '';
            Success('Document uploaded successfully');
        } catch (error: any) {
            setState({ isUploadingDoc: false });
            Failure(
                error?.message ||
                    error?.error ||
                    (typeof error === 'string' ? error : 'Failed to upload document')
            );
        }
    };

    const handleDeleteDocument = (doc: any) => {
        const docId = doc?.id;
        if (docId == null || docId === '') {
            Failure('Document id not found.');
            return;
        }
        confirmAction({
            title: `Delete "${doc.fileName || 'document'}"?`,
            text: 'Are you sure you want to remove this document?',
            confirmButtonText: 'Yes, Delete',
            onConfirm: async () => {
                try {
                    setState({ isDeletingDocId: docId });
                    await Models.contacts.delete_document(docId);
                    setState({
                        isDeletingDocId: null,
                        documents: state.documents.filter((d) => String(d.id) !== String(docId)),
                        timelineItems: [
                            {
                                id: `act-${Date.now()}`,
                                title: 'Document Removed',
                                body: `Removed ${doc.type || doc.docType || 'document'} (${doc.fileName || ''}).`,
                                by: isTelecaller
                                    ? `${data.owner || 'Staff'} (telecaller)`
                                    : 'Admin',
                                when: 'Just now',
                            },
                            ...state.timelineItems,
                        ],
                    });
                    Success('Document removed');
                } catch (error: any) {
                    setState({ isDeletingDocId: null });
                    Failure(
                        error?.message ||
                            error?.error ||
                            (typeof error === 'string' ? error : 'Failed to delete document')
                    );
                }
            },
        });
    };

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
        state.academicTrack === '12th Completed / UG Admission'
            ? '12th Result Pending'
            : state.academicTrack === 'UG Completed / PG Admission'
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
                                    {state.currentStage}
                                </span>
                                {!isTelecaller && (
                                    <span className="badge-stage-warning !py-0.5 !text-[11px]">Pending</span>
                                )}
                            </div>
                            <p className="text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                                Record No. <span className="font-bold text-gray-900 dark:text-white">{data.recordNumber || '-'}</span>
                                <span className="detail-meta-sep">·</span>
                                {data.academicYear && data.academicYear !== '-'
                                    ? data.academicYear
                                    : getActiveAcademicYearLabel('-')}
                                <span className="detail-meta-sep">·</span>
                                Lead Source: <span className="font-bold text-gray-900 dark:text-white">{data.leadSource || '-'}</span>
                                <span className="detail-meta-sep">·</span>
                                Owner: <span className="font-bold text-gray-900 dark:text-white">{data.owner || '-'}</span>
                            </p>
                            <p className="text-[12px] font-medium leading-relaxed text-dgreen">
                                Calls: {data.callsAttempted ?? 0} att / {data.callsConnected ?? 0} conn
                                <span className="mx-1.5 text-dgreen/50">·</span>
                                Last: {data.lastOutcome || '-'}
                            </p>
                        </div>
                        <button type="button" onClick={onClose} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                        <p className="text-[13px] leading-snug text-gray-700 dark:text-gray-300">
                            <span className="font-semibold text-gray-900 dark:text-white">Next Action:</span>{' '}
                            {data.nextAction || '-'}
                        </p>
                    </div>

                    {/* Action buttons — telecaller: primary row only; admin: + owner / verify */}
                    <div className="mt-3 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" className="btn-modal-solid" onClick={() => setState({ showCallUpdate: true })}>
                                <Phone />
                                Call &amp; Update
                            </button>
                            <button type="button" className="btn-modal-outline !text-gray-900" onClick={() => setState({ showUpdateStage: true })}>
                                <LogIn className="!h-3.5 !w-3.5 !text-[#125d3b] !stroke-[#125d3b]" />
                                Update Stage
                            </button>
                            <button
                                type="button"
                                className="btn-soft-green"
                                onClick={() => {
                                    setState({ activeTab: 'overview' });
                                    startInlineEdit('personal');
                                }}
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Contact
                            </button>
                            <button type="button" className="btn-soft-green" onClick={() => setState({ activeTab: 'whatsapp' })}>
                                <MessageCircle className="h-3.5 w-3.5" />
                                WhatsApp Chat
                            </button>
                            <button type="button" className="btn-modal-outline !text-gray-900" onClick={() => { setState({ activeTab: 'emails' }); setState({ showComposeEmail: true }); }}>
                                <Mail className="!text-[#125d3b] !stroke-[#125d3b]" />
                                Send Email
                            </button>
                        </div>
                        {!isTelecaller && (
                            <div className="flex flex-wrap items-center gap-2">
                                <div className="w-40">
                                    <CustomSelect
                                        options={[
                                            {
                                                value: 'owner',
                                                label: data.owner && data.owner !== '-' ? data.owner : 'Unassigned',
                                            },
                                        ]}
                                        value={{
                                            value: 'owner',
                                            label: data.owner && data.owner !== '-' ? data.owner : 'Unassigned',
                                        }}
                                        onChange={() => {}}
                                        isClearable={false}
                                        isSearchable={false}
                                    />
                                </div>
                                <button type="button" className="btn-soft-green" onClick={() => setState({ showVerifyAdmission: !state.showVerifyAdmission })}>
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    {state.currentStage.toLowerCase() === 'admitted' ? 'Admission Verified' : 'Verify Admission'}
                                </button>
                            </div>
                        )}
                    </div>

                    {!isTelecaller && state.showVerifyAdmission && (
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
                                        value={state.verifyReceiptId}
                                        onChange={(v) => setState({ verifyReceiptId: v })}
                                        placeholder="Fee Receipt / Verification ID (e.g. KAHE-2026-9041)"
                                        className="!bg-white dark:!bg-gray-800"
                                    />
                                </div>
                                <button
                                    type="button"
                                    className="btn-modal-solid shrink-0"
                                    onClick={() => {
                                        const trimmed = state.verifyReceiptId.trim();
                                        if (!trimmed) {
                                            Failure('Please enter Fee Receipt / Verification ID');
                                            return;
                                        }
                                        const wasAdmitted = state.currentStage.toLowerCase() === 'admitted';
                                        setState({
                                            currentStage: 'Admitted',
                                            showVerifyAdmission: false,
                                            stageHistory: [
                                                {
                                                    id: `stage-${Date.now()}`,
                                                    title: 'Admitted',
                                                    subtitle: `Verified (${trimmed})`,
                                                    date: new Date().toISOString().slice(0, 10),
                                                    by: data.owner && data.owner !== '-' ? data.owner : 'Admin',
                                                    isCurrent: true,
                                                },
                                                ...state.stageHistory.map((s) => ({ ...s, isCurrent: false })),
                                            ],
                                            timelineItems: [
                                                {
                                                    id: `act-${Date.now()}`,
                                                    title: wasAdmitted ? 'Verification Updated' : 'Admission Confirmed',
                                                    body: `Fee Receipt / Verification ID: ${trimmed}`,
                                                    by: data.owner && data.owner !== '-' ? `${data.owner} (admin)` : 'Admin',
                                                    when: 'Just now',
                                                },
                                                ...state.timelineItems,
                                            ],
                                        });
                                        loadStageHistory(data.id);
                                        Success(
                                            wasAdmitted
                                                ? 'Admission verification updated'
                                                : 'Admission confirmed — stage moved to Admitted'
                                        );
                                    }}
                                >
                                    {state.currentStage.toLowerCase() === 'admitted' ? 'Update Verification' : 'Confirm Admitted'}
                                </button>
                                <button
                                    type="button"
                                    className="shrink-0 text-[13px] font-semibold text-gray-500 hover:text-gray-800"
                                    onClick={() => {
                                        setState({ showVerifyAdmission: false });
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
                            const active = state.activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setState({ activeTab: tab.id })}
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
                    {state.activeTab === 'calls' ? (
                        <div className="space-y-5">
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Call Attempts</div>
                                    <div className="mt-1 text-[20px] font-bold leading-tight text-gray-900 dark:text-white">
                                        {data.callsAttempted ?? 0}
                                    </div>
                                </div>
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Successful Calls</div>
                                    <div className="mt-1 text-[20px] font-bold leading-tight text-dgreen">
                                        {data.callsConnected ?? 0}
                                    </div>
                                </div>
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Last Call Result</div>
                                    <div className="mt-1.5 text-[15px] font-bold leading-tight text-dgreen">
                                        {displayValue(data.lastOutcome)}
                                    </div>
                                </div>
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Follow-up Status</div>
                                    <div className="mt-1.5">
                                        <span className="inline-flex rounded-md border border-gray-300 bg-white px-2 py-0.5 text-[12px] font-bold text-gray-900 dark:border-gray-600 dark:bg-[#0e1726] dark:text-white">
                                            {displayValue(data.followUpStatus)}
                                        </span>
                                    </div>
                                    <div className="detail-field-label mt-1.5">
                                        {formatDisplayDate(data.nextFollowUpDate)}
                                    </div>
                                </div>
                            </div>

                            <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5">
                                    <div className="min-w-0">
                                        <h3 className="detail-section-title">Next Scheduled Callback</h3>
                                        <p className="detail-banner-text mt-1">
                                            {data.nextFollowUpDate
                                                ? formatDisplayDate(data.nextFollowUpDate)
                                                : 'No callback scheduled'}
                                            {(data.followUpOwner || data.owner) &&
                                            (data.followUpOwner || data.owner) !== '-' ? (
                                                <>
                                                    {' '}
                                                    · Assigned to{' '}
                                                    <span className="detail-meta-strong">
                                                        {data.followUpOwner || data.owner}
                                                    </span>
                                                </>
                                            ) : null}
                                        </p>
                                        {data.nextAction && data.nextAction !== '-' ? (
                                            <p className="detail-field-label mt-1">
                                                Next action: {data.nextAction}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn-modal-outline !text-gray-900"
                                            onClick={() => setState({ showReschedule: !state.showReschedule })}
                                        >
                                            <CalendarClock className="!h-3.5 !w-3.5 !text-[#125d3b] !stroke-[#125d3b]" />
                                            Reschedule
                                        </button>
                                        <button type="button" className="btn-modal-solid" onClick={() => setState({ showCallUpdate: true })}>
                                            <PhoneOutgoing />
                                            Log Call
                                        </button>
                                    </div>
                                </div>

                                {state.showReschedule && (
                                    <div className="space-y-3 border-t border-gray-100 px-4 py-4 dark:border-gray-800">
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                            <CustomeDatePicker
                                                title="Date"
                                                required
                                                value={state.callbackDate}
                                                onChange={(v) => setState({ callbackDate: v })}
                                                placeholder="dd/mm/yyyy"
                                                showTimeSelect={false}
                                                dateFormat="dd/MM/yyyy"
                                            />
                                            <TextInput title="Time" value={state.callbackTime} onChange={(v) => setState({ callbackTime: v })} placeholder="11:30 AM" />
                                            <TextInput
                                                title="Callback Note"
                                                value={state.callbackNote}
                                                onChange={(v) => setState({ callbackNote: v })}
                                                placeholder="Optional reminder..."
                                            />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <button type="button" className="btn-modal-solid" onClick={() => setState({ showReschedule: false })}>
                                                Save Schedule
                                            </button>
                                            <button
                                                type="button"
                                                className="text-[13px] font-semibold text-gray-600 hover:text-gray-900"
                                                onClick={() => setState({ showReschedule: false })}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <h3 className="detail-section-title">Call &amp; Follow-up Summary</h3>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    <div className="grid grid-cols-1 gap-x-8 gap-y-3 px-4 py-3.5 sm:grid-cols-2">
                                        <FieldView label="Call Attempts" value={data.callsAttempted ?? 0} />
                                        <FieldView label="Successful Contacts" value={data.callsConnected ?? 0} />
                                        <FieldView label="Calls Completed" value={data.callsCompleted ?? 0} />
                                        <FieldView label="Call Outcome" value={displayValue(data.lastOutcome)} />
                                        <FieldView label="Follow-up Status" value={displayValue(data.followUpStatus)} />
                                        <FieldView
                                            label="Next Follow-up Date"
                                            value={formatDisplayDate(data.nextFollowUpDate)}
                                        />
                                        <div className="sm:col-span-2">
                                            <FieldView label="Next Action" value={displayValue(data.nextAction)} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : state.activeTab === 'timeline' ? (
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
                                        value={state.timelineNote}
                                        onChange={(v) => setState({ timelineNote: v })}
                                        placeholder="Add an internal remark or observation to student timeline..."
                                    />
                                </div>
                                <button
                                    type="button"
                                    className="btn-modal-outline shrink-0 !text-gray-900"
                                    onClick={() => {
                                        const trimmed = state.timelineNote.trim();
                                        if (!trimmed) return;
                                        const actor = data.owner && data.owner !== '-'
                                            ? `${data.owner}${isTelecaller ? ' (telecaller)' : ''}`
                                            : isTelecaller
                                              ? 'Telecaller'
                                              : 'Admin';
                                        setState({ timelineItems: [
                                            {
                                                id: `act-${Date.now()}`,
                                                title: 'Internal Note',
                                                body: trimmed,
                                                by: actor,
                                                when: 'Just now',
                                            },
                                            ...state.timelineItems,
                                        ] });
                                        setState({ timelineNote: '' });
                                    }}
                                >
                                    Add Note
                                </button>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="detail-section-title">Admission Stage History</h3>
                                    <button type="button" className="detail-action-link" onClick={() => setState({ showUpdateStage: true })}>
                                        <Plus />
                                        Update Stage
                                    </button>
                                </div>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {state.stageHistoryLoading ? (
                                        <p className="body-sub-text text-muted m-0 flex items-center gap-2 px-4 py-3.5">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Loading stage history…
                                        </p>
                                    ) : state.stageHistory.length === 0 ? (
                                        <p className="body-sub-text text-muted m-0 px-4 py-3.5">No admission stage recorded.</p>
                                    ) : (
                                        state.stageHistory.map((stage, idx) => (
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
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="detail-section-title">
                                    Activity Summary ({state.timelineItems.length})
                                </h3>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {state.timelineItems.length === 0 ? (
                                        <p className="body-sub-text text-muted m-0 px-4 py-3.5">
                                            No activity recorded for this contact yet.
                                        </p>
                                    ) : (
                                        state.timelineItems.map((item, idx) => (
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
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : state.activeTab === 'counselling' ? (
                        <div className="space-y-5">
                            <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                <div className="px-4 py-3">
                                    <h3 className="detail-section-title">Case Context Summary</h3>
                                </div>
                                <div className="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-gray-100 px-4 py-4 sm:grid-cols-2 dark:border-gray-800">
                                    <div className="space-y-3">
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Academics:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {displayValue(data.qualification)}
                                                {data.resultPending
                                                    ? ' (Result Pending)'
                                                    : data.resultMarks && data.resultMarks !== '-'
                                                      ? ` · ${data.resultMarks}`
                                                      : ''}
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Email:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {displayValue(data.email)}
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Admission Stage:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {displayValue(data.admissionStage || data.statusBadge)}
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Counselling Status:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {displayValue(data.counsellingStatus)}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="space-y-3">
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Parent Details:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {displayValue(data.parentName)}
                                                {data.parentMobile && data.parentMobile !== '-'
                                                    ? ` · ${data.parentMobile}`
                                                    : ''}
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Interest:</span>{' '}
                                            <span className="font-semibold text-dgreen">
                                                {[
                                                    data.institution && data.institution !== '-'
                                                        ? data.institution
                                                        : null,
                                                    data.course && data.course !== '-' ? data.course : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ') || '-'}
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Follow-up Status:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {displayValue(data.followUpStatus)}
                                            </span>
                                        </p>
                                        <p className="text-[13px] text-gray-700 dark:text-gray-300">
                                            <span className="detail-field-label inline">Next Follow-up:</span>{' '}
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                {formatDisplayDate(data.nextFollowUpDate)}
                                            </span>
                                        </p>
                                    </div>
                                </div>
                                <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
                                    <div className="detail-field-label">Next Action / Remarks</div>
                                    <p className="mt-1 text-[13px] text-gray-800 dark:text-gray-200">
                                        {data.owner && data.owner !== '-' ? (
                                            <span className="font-bold">{data.owner}: </span>
                                        ) : null}
                                        {displayValue(data.nextAction, 'No remarks recorded.')}
                                    </p>
                                </div>
                            </div>

                            {!isTelecaller && (
                                <div className="space-y-4 overflow-hidden rounded-md border border-[#bacfc4] bg-[#f3f6f5] p-4 dark:border-gray-700 dark:bg-[#14281c]">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="detail-section-title">Counselling Evaluation</h3>
                                        <button
                                            type="button"
                                            className="detail-action-link"
                                            onClick={() => setState({ showApptEditor: !state.showApptEditor })}
                                        >
                                            {state.showApptEditor ? 'Hide Appointment Editor' : 'Reschedule / Update Appointment'}
                                        </button>
                                    </div>

                                    {!state.showApptEditor ? (
                                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-700 dark:bg-[#0e1726]">
                                            <p className="detail-banner-text">
                                                {data.nextFollowUpDate
                                                    ? `Next follow-up: ${formatDisplayDate(data.nextFollowUpDate)}`
                                                    : 'No appointment / follow-up scheduled'}
                                                {data.followUpStatus ? ` · ${data.followUpStatus}` : ''}
                                            </p>
                                            <span className="badge-soft-green">
                                                {displayValue(data.counsellingStatus, 'Not set')}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="space-y-4 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-[#0e1726]">
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <CustomeDatePicker
                                                    title="Appointment Date"
                                                    value={state.apptDate}
                                                    onChange={(v) => setState({ apptDate: v })}
                                                    placeholder="dd/mm/yyyy"
                                                    showTimeSelect={false}
                                                    dateFormat="dd/MM/yyyy"
                                                />
                                                <TextInput title="Appointment Time" value={state.apptTime} onChange={(v) => setState({ apptTime: v })} placeholder="11:30 AM" />
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div>
                                                    <label className="field-label">Mode &amp; Counsellor</label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <CustomSelect
                                                            options={SESSION_MODE_OPTIONS}
                                                            value={state.sessionMode}
                                                            onChange={(o) => setState({ sessionMode: o })}
                                                            isClearable
                                                        />
                                                        <CustomSelect
                                                            options={COUNSELLOR_OPTIONS}
                                                            value={state.counsellor}
                                                            onChange={(o) => setState({ counsellor: o })}
                                                            isClearable
                                                        />
                                                    </div>
                                                </div>
                                                <CustomSelect
                                                    title="Appointment Status"
                                                    options={APPOINTMENT_STATUS_OPTIONS}
                                                    value={state.apptStatus}
                                                    onChange={(o) => setState({ apptStatus: o })}
                                                    isClearable
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <CustomSelect
                                            title="Counselling Status"
                                            options={COUNSELLING_STATUS_OPTIONS}
                                            value={state.counsellingStatus}
                                            onChange={(o) => setState({ counsellingStatus: o })}
                                            isClearable
                                        />
                                        <CustomSelect
                                            title="Admission Stage (Authorized Update)"
                                            options={ADMISSION_STAGE_OPTIONS}
                                            value={state.admissionStage}
                                            onChange={(o) => setState({ admissionStage: o })}
                                            isClearable
                                        />
                                    </div>

                                    <TextArea
                                        title="Counselling Notes"
                                        value={state.counsellingNotes}
                                        onChange={(v) => setState({ counsellingNotes: v })}
                                        rows={4}
                                        placeholder="Record eligibility, course fit, scholarship discussion, and next step..."
                                    />

                                    <CheckboxInput
                                        checked={state.postFollowUp}
                                        onChange={(v) => setState({ postFollowUp: v })}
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
                    ) : state.activeTab === 'whatsapp' ? (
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
                                {state.waMessages.map((msg) => (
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
                                    value={state.waTemplate}
                                    menuPlacement="top"
                                    onChange={(o) => {
                                        const next = o || WHATSAPP_TEMPLATE_OPTIONS[0];
                                        setState({ waTemplate: next });
                                        if (next.value === 'campus') {
                                            setState({ waMessage: 'Hello Sabarish, this is Dr. Kavitha from Karpagam. Based on your interest in CSE, we invite you for a campus counselling visit this week.' });
                                        } else if (next.value === 'scholarship') {
                                            setState({ waMessage: 'Hi Sabarish, sharing the KCE CSE scholarship slab details as discussed. Please review and reply if you have questions.' });
                                        } else if (next.value === 'reminder') {
                                            setState({ waMessage: 'Reminder: Your counselling callback is scheduled. Please keep your phone available.' });
                                        }
                                    }}
                                    isClearable={false}
                                    isSearchable={false}
                                />
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                    <div className="min-w-0 flex-1">
                                        <TextInput
                                            value={state.waMessage}
                                            onChange={(v) => setState({ waMessage: v })}
                                            placeholder={`Send WhatsApp message to ${data.studentName}...`}
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-modal-solid shrink-0"
                                        onClick={() => {
                                            if (!state.waMessage.trim()) return;
                                            setState({ waMessages: [
                                                ...state.waMessages,
                                                {
                                                    id: `wa-${Date.now()}`,
                                                    text: state.waMessage.trim(),
                                                    by: data.owner && data.owner !== '-' ? data.owner : 'Staff',
                                                    when: 'Just now',
                                                },
                                            ] });
                                            setState({ waMessage: '' });
                                            setState({ waTemplate: WHATSAPP_TEMPLATE_OPTIONS[0] });
                                        }}
                                    >
                                        <Send />
                                        Send
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : state.activeTab === 'emails' ? (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h3 className="detail-section-title">Student Email History</h3>
                                    <p className="detail-section-helper">{data.email || 'sabarish.n2026@gmail.com'}</p>
                                </div>
                                <button type="button" className="btn-modal-solid" onClick={() => setState({ showComposeEmail: !state.showComposeEmail })}>
                                    <Mail />
                                    Compose Email
                                </button>
                            </div>

                            {state.showComposeEmail && (
                                <div className="space-y-3 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-[#0e1726]">
                                    <TextInput title="Subject" value={state.composeSubject} onChange={(v) => setState({ composeSubject: v })} placeholder="Email subject" />
                                    <TextArea
                                        title="Message"
                                        value={state.composeBody}
                                        onChange={(v) => setState({ composeBody: v })}
                                        rows={4}
                                        placeholder="Write your email..."
                                    />
                                    <div className="flex justify-end gap-2">
                                        <button type="button" className="btn-modal-outline" onClick={() => setState({ showComposeEmail: false })}>
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-modal-solid"
                                            onClick={() => {
                                                setState({ showComposeEmail: false });
                                                setState({ composeSubject: '' });
                                                setState({ composeBody: '' });
                                            }}
                                        >
                                            Send Email
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-3">
                                {SAMPLE_EMAILS.map((email) => {
                                    const expanded = state.expandedEmailId === email.id;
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
                                                    onClick={() => setState({ expandedEmailId: expanded ? null : email.id })}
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
                    ) : state.activeTab !== 'overview' ? (
                        <div className="rounded-md border border-dashed border-gray-200 bg-white px-4 py-16 text-center text-[13px] text-gray-400 dark:border-gray-700 dark:bg-[#0e1726]">
                            {TABS.find((t) => t.id === state.activeTab)?.label} content coming soon
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {/* Assignment record strip */}
                            <div className="detail-strip grid grid-cols-2 gap-4 rounded-md border border-gray-200 p-4 sm:grid-cols-4 dark:border-gray-700">
                                <FieldView label="Assigned Owner" value={data.assignedOwner || '-'} />
                                <FieldView label="Follow-up Owner" value={data.followUpOwner || '-'} />
                                <FieldView label="Assigned Date" value={data.assignedDate || '-'} />
                                <FieldView
                                    label="Created / Source"
                                    value={`${data.createdDate || '-'} · ${data.leadSource || '-'}`}
                                />
                            </div>

                            {/* Personal & Parent */}
                            <SectionCard
                                title="Personal & Parent Information"
                                editing={state.editPersonal}
                                onEdit={() => startInlineEdit('personal')}
                            >
                                {!state.editPersonal ? (
                                    <div className="-m-4">
                                        <div className="grid grid-cols-1 gap-x-8 gap-y-5 px-5 py-5 sm:grid-cols-3">
                                            <div className="space-y-5">
                                                <FieldView label="Student Mobile" value={data.mobile || '-'} />
                                                <FieldView
                                                    label="Date of Birth / Age"
                                                    value={`${data.dob ? data.dob : '-'} · ${data.age || '-'}`}
                                                />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="Email" value={data.email || '-'} />
                                                <FieldView label="Gender" value={data.gender || '-'} />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="City / District" value={data.city || '-'} />
                                                <FieldView
                                                    label="Parent / Guardian"
                                                    value={
                                                        data.parentName && data.parentName !== '-'
                                                            ? `${data.parentName}${
                                                                  data.parentRelation && data.parentRelation !== '-'
                                                                      ? ` (${data.parentRelation})`
                                                                      : ''
                                                              }`
                                                            : '-'
                                                    }
                                                />
                                            </div>
                                        </div>
                                        <div className="detail-strip border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                                            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
                                                <FieldView label="Parent Mobile" value={data.parentMobile || '-'} />
                                                <FieldView label="Residential Address" value={data.address || '-'} />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <TextInput title="Student Name" required value={state.personalForm.studentName} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, studentName: v }) })} />
                                            <TextInput title="Mobile Number" required value={state.personalForm.mobile} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, mobile: v }) })} />
                                            <CustomeDatePicker
                                                title="Date of Birth"
                                                value={state.personalForm.dob}
                                                onChange={(d: Date | null) => setState({ personalForm: ({ ...state.personalForm, dob: d }) })}
                                                placeholder="dd/mm/yyyy"
                                                showTimeSelect={false}
                                                dateFormat="dd/MM/yyyy"
                                            />
                                            <CustomSelect title="Gender" options={GENDER_OPTIONS} value={state.personalForm.gender} onChange={(o) => setState({ personalForm: ({ ...state.personalForm, gender: o || GENDER_OPTIONS[0] }) })} isClearable={false} />
                                            <TextInput title="Email Address" value={state.personalForm.email} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, email: v }) })} />
                                            <CustomSelect title="City / District" options={CITY_OPTIONS} value={state.personalForm.city} onChange={(o) => setState({ personalForm: ({ ...state.personalForm, city: o || CITY_OPTIONS[0] }) })} isClearable={false} />
                                            <TextInput title="Parent / Guardian Name" value={state.personalForm.parentName} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, parentName: v }) })} />
                                            <div>
                                                <label className="field-label">Parent Relation &amp; Mobile</label>
                                                <div className="flex gap-2">
                                                    <div className="w-28 shrink-0">
                                                        <CustomSelect options={RELATION_OPTIONS} value={state.personalForm.relation} onChange={(o) => setState({ personalForm: ({ ...state.personalForm, relation: o || RELATION_OPTIONS[0] }) })} isClearable={false} />
                                                    </div>
                                                    <TextInput value={state.personalForm.parentMobile} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, parentMobile: v }) })} placeholder="Mobile" />
                                                </div>
                                            </div>
                                        </div>
                                        <TextArea title="Residential Address" value={state.personalForm.address} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, address: v }) })} rows={3} />
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                className="btn-modal-solid"
                                                disabled={state.isSavingSection}
                                                onClick={() => handleSaveSection('personal')}
                                            >
                                                {state.isSavingSection ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : null}
                                                <span>
                                                    {state.isSavingSection ? 'Saving…' : 'Save Personal Details'}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-modal-outline"
                                                disabled={state.isSavingSection}
                                                onClick={() =>
                                                    setState({
                                                        editPersonal: false,
                                                        personalForm: buildPersonalFormFromContact(data),
                                                    })
                                                }
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Academic */}
                            <SectionCard
                                title="Academic Background (UG)"
                                editing={state.editAcademic}
                                onEdit={() => startInlineEdit('academic')}
                            >
                                {!state.editAcademic ? (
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
                                                        onClick={() => setState({ academicTrack: track })}
                                                        className={`rounded-md px-3 py-1.5 text-[12px] transition ${
                                                            state.academicTrack === track
                                                                ? 'bg-white font-bold text-gray-900 shadow-sm'
                                                                : 'font-semibold text-gray-500'
                                                        }`}
                                                    >
                                                        {track}
                                                    </button>
                                                ))}
                                            </div>
                                            <CheckboxInput checked={state.resultPending} onChange={(v) => setState({ resultPending: v })} label={pendingLabel} />
                                        </div>

                                        {state.academicTrack === 'Diploma / Lateral Entry' && (
                                            <div className="flex flex-col gap-2 rounded-md border border-gray-200 bg-white px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700">
                                                <span className="field-label !mb-0">Admission Entry Type</span>
                                                <div className="inline-flex gap-1 rounded-md bg-[#F1F5F3] p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setState({ entryType: 'regular' })}
                                                        className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${
                                                            state.entryType === 'regular' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
                                                        }`}
                                                    >
                                                        Regular
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setState({ entryType: 'lateral' })}
                                                        className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${
                                                            state.entryType === 'lateral' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
                                                        }`}
                                                    >
                                                        Lateral Entry – Direct Second Year
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            {state.academicTrack === '12th Completed / UG Admission' && (
                                                <>
                                                    <TextInput title="Qualifying Exam / Stream" value={state.academicForm.qualification} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, qualification: v }) })} />
                                                    <TextInput title="School Name" value={state.academicForm.school} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, school: v }) })} />
                                                    <TextInput title="Board" value={state.academicForm.board} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, board: v }) })} />
                                                    <TextInput title="Stream / Branch / Specialization" value={state.academicForm.stream} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, stream: v }) })} />
                                                    <TextInput title="10th Marks / Percentage" value={state.academicForm.marks10th} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, marks10th: v }) })} />
                                                    <TextInput title="Passing Year" value={state.academicForm.batch} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, batch: v }) })} />
                                                </>
                                            )}
                                            {state.academicTrack === 'UG Completed / PG Admission' && (
                                                <>
                                                    <TextInput title="UG Qualification / Degree" value={state.academicForm.qualification} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, qualification: v }) })} />
                                                    <TextInput title="UG Institution / College" value={state.academicForm.school} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, school: v }) })} />
                                                    <TextInput title="University" value={state.academicForm.board} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, board: v }) })} />
                                                    <TextInput title="Stream / Branch / Specialization" value={state.academicForm.stream} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, stream: v }) })} />
                                                    <TextInput title="10th Marks / Percentage" value={state.academicForm.marks10th} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, marks10th: v }) })} />
                                                    <TextInput title="12th Marks / Percentage (Optional)" value={data.resultMarks || ''} onChange={() => {}} />
                                                    <TextInput title="Passing Year" value={state.academicForm.batch} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, batch: v }) })} />
                                                </>
                                            )}
                                            {state.academicTrack === 'Diploma / Lateral Entry' && (
                                                <>
                                                    <TextInput title="Diploma Course / Programme" value="Diploma in Engineering" onChange={() => {}} />
                                                    <TextInput title="Diploma Institution / Polytechnic" value={state.academicForm.school} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, school: v }) })} />
                                                    <TextInput title="Board (e.g. DOTE)" value={state.academicForm.board} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, board: v }) })} />
                                                    <TextInput title="Stream / Branch / Specialization" value={state.academicForm.stream} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, stream: v }) })} />
                                                    {state.entryType === 'lateral' ? (
                                                        <>
                                                            <TextInput title="Diploma Marks / CGPA" value="8.4 CGPA" onChange={() => {}} />
                                                            <TextInput title="Cutoff / Entrance Score" value="178.5" onChange={() => {}} />
                                                            <TextInput title="10th Marks / Percentage" value={state.academicForm.marks10th} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, marks10th: v }) })} />
                                                            <TextInput title="Passing Year" value={state.academicForm.batch} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, batch: v }) })} />
                                                        </>
                                                    ) : (
                                                        <>
                                                            <TextInput title="10th Marks / Percentage" value={state.academicForm.marks10th} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, marks10th: v }) })} />
                                                            <TextInput title="Passing Year" value={state.academicForm.batch} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, batch: v }) })} />
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                className="btn-modal-solid"
                                                disabled={state.isSavingSection}
                                                onClick={() => handleSaveSection('academic')}
                                            >
                                                {state.isSavingSection ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : null}
                                                <span>{state.isSavingSection ? 'Saving…' : 'Save Education'}</span>
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-modal-outline"
                                                disabled={state.isSavingSection}
                                                onClick={() =>
                                                    setState({
                                                        editAcademic: false,
                                                        academicForm: buildAcademicFormFromContact(data),
                                                    })
                                                }
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Admission Interest */}
                            <SectionCard
                                title="Admission Interest & Application Details"
                                editing={state.editAdmission}
                                onEdit={() => startInlineEdit('admission')}
                            >
                                {!state.editAdmission ? (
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
                                        <CustomSelect
                                            title="Preferred Institution"
                                            options={state.institutionOptions}
                                            value={state.admissionForm.institution}
                                            onChange={(o) => {
                                                setState({
                                                    admissionForm: {
                                                        ...state.admissionForm,
                                                        institution: o,
                                                        course: null,
                                                    },
                                                });
                                                loadCourseList(o?.value ?? null);
                                            }}
                                            isClearable
                                            loading={state.institutionLoading}
                                            loadMore={loadMoreInstitutionList}
                                        />
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <CustomSelect
                                                title="Interested Course"
                                                options={state.courseOptions}
                                                value={state.admissionForm.course}
                                                onChange={(o) =>
                                                    setState({
                                                        admissionForm: {
                                                            ...state.admissionForm,
                                                            course: o,
                                                        },
                                                    })
                                                }
                                                isClearable
                                                loading={state.courseLoading}
                                                loadMore={loadMoreCourseList}
                                                disabled={!state.admissionForm.institution?.value}
                                            />
                                            <CustomSelect
                                                title="Specialization"
                                                options={state.specializationOptions}
                                                value={state.admissionForm.specialization}
                                                onChange={(o) =>
                                                    setState({
                                                        admissionForm: {
                                                            ...state.admissionForm,
                                                            specialization: o,
                                                        },
                                                    })
                                                }
                                                isClearable
                                                loading={state.specializationLoading}
                                                loadMore={loadMoreSpecializationList}
                                            />
                                            <div>
                                                <div className="mb-2 flex items-center justify-between">
                                                    <span className="field-label !mb-0">Lead Source Category</span>
                                                    <button type="button" className="inline-flex items-center gap-1 text-[12px] font-medium text-dgreen">
                                                        <Plus className="h-3.5 w-3.5" /> Add New Source
                                                    </button>
                                                </div>
                                                <CustomSelect
                                                    options={state.leadSourceOptions}
                                                    value={state.admissionForm.leadSource}
                                                    onChange={(o) =>
                                                        setState({
                                                            admissionForm: {
                                                                ...state.admissionForm,
                                                                leadSource: o,
                                                            },
                                                        })
                                                    }
                                                    isClearable
                                                    loading={state.leadSourceLoading}
                                                    loadMore={loadMoreLeadSourceList}
                                                />
                                            </div>
                                            <TextInput title="Application Number" value={state.admissionForm.applicationNo} onChange={(v: string) => setState({ admissionForm: ({ ...state.admissionForm, applicationNo: v }) })} placeholder="Optional until applied" />
                                        </div>
                                        <div className="flex flex-wrap gap-4">
                                            <CheckboxInput checked={state.admissionForm.hostel} onChange={(c) => setState({ admissionForm: ({ ...state.admissionForm, hostel: c }) })} label="Hostel Required" />
                                            <CheckboxInput checked={state.admissionForm.transport} onChange={(c) => setState({ admissionForm: ({ ...state.admissionForm, transport: c }) })} label="Transport Required" />
                                            <CheckboxInput checked={state.admissionForm.scholarship} onChange={(c) => setState({ admissionForm: ({ ...state.admissionForm, scholarship: c }) })} label="Scholarship Consideration" />
                                        </div>
                                        <TextArea title="Admission Notes" value={state.admissionForm.notes} onChange={(v: string) => setState({ admissionForm: ({ ...state.admissionForm, notes: v }) })} rows={3} />
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                className="btn-modal-solid"
                                                disabled={state.isSavingSection}
                                                onClick={() => handleSaveSection('admission')}
                                            >
                                                {state.isSavingSection ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : null}
                                                <span>
                                                    {state.isSavingSection
                                                        ? 'Saving…'
                                                        : 'Save Course & Preferences'}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                className="btn-modal-outline"
                                                disabled={state.isSavingSection}
                                                onClick={() =>
                                                    setState({
                                                        editAdmission: false,
                                                        admissionForm: buildAdmissionFormFromContact(data),
                                                    })
                                                }
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard>

                            {/* Reference */}
                            {/* <SectionCard
                                title="Reference Source"
                                editing={state.editReference}
                                onEdit={onEditContact ? beginEdit : () => setState({ editReference: true })}
                            >
                                {!state.editReference ? (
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
                                        <CustomSelect title="Reference Source" options={REFERENCE_OPTIONS} value={state.referenceForm.source} onChange={(o) => setState({ referenceForm: ({ ...state.referenceForm, source: o || REFERENCE_OPTIONS[0] }) })} isClearable={false} />
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <TextInput title="School Name" value={state.referenceForm.schoolName} onChange={(v: string) => setState({ referenceForm: ({ ...state.referenceForm, schoolName: v }) })} />
                                            <TextInput title="Referrer Contact" value={state.referenceForm.referrerContact} onChange={(v: string) => setState({ referenceForm: ({ ...state.referenceForm, referrerContact: v }) })} />
                                        </div>
                                        <TextInput title="Reference Notes" value={state.referenceForm.notes} onChange={(v: string) => setState({ referenceForm: ({ ...state.referenceForm, notes: v }) })} />
                                        <div className="flex gap-2">
                                            <button type="button" className="btn-modal-solid" onClick={() => setState({ editReference: false })}>Save Reference</button>
                                            <button type="button" className="btn-modal-outline" onClick={() => setState({ editReference: false })}>Cancel</button>
                                        </div>
                                    </div>
                                )}
                            </SectionCard> */}

                            {/* Documents */}
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <h3 className="detail-section-title">Documents ({state.documents.length})</h3>
                                        <p className="detail-section-helper">
                                            Optional · Upload 10th/12th/Diploma/UG Marksheet, Aadhaar Card, Transfer Certificate, or Other Documents
                                        </p>
                                    </div>
                                    {!state.showUploadDocForm ? (
                                        <button
                                            type="button"
                                            className="btn-modal-solid shrink-0"
                                            onClick={handleOpenUploadDocForm}
                                        >
                                            <Upload />
                                            Upload Document
                                        </button>
                                    ) : null}
                                </div>
                                <div
                                    className={`space-y-3 rounded-md border p-4 ${
                                        state.showUploadDocForm
                                            ? 'border-[#bdd0c7] bg-soft-green dark:border-[#246B45]/40 dark:bg-[#0e1726]'
                                            : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]'
                                    }`}
                                >
                                    {state.showUploadDocForm ? (
                                        <div className="space-y-4">
                                            <CustomSelect
                                                title="Document Type"
                                                options={DOCUMENT_OPTIONS}
                                                value={state.docType}
                                                onChange={(o) => setState({ docType: o || DOCUMENT_OPTIONS[0] })}
                                                isClearable={false}
                                                required
                                            />
                                            <TextInput
                                                title="Notes"
                                                value={state.docNote}
                                                onChange={(v: string) => setState({ docNote: v })}
                                                placeholder="Optional note (e.g. Attested copy)"
                                            />
                                            <div>
                                                <div className="detail-field-label mb-1.5">File</div>
                                                <input
                                                    ref={docFileInputRef}
                                                    type="file"
                                                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.csv,.xlsx,.xls"
                                                    className="block w-full text-sm text-secondary file:mr-3 file:rounded-md file:border-0 file:bg-[#eaf5ed] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-[#125d3b]"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0] || null;
                                                        setState({ uploadFile: file });
                                                    }}
                                                />
                                                {state.uploadFile ? (
                                                    <p className="body-sub-text text-muted mt-1.5 mb-0">
                                                        Selected: {state.uploadFile.name}
                                                    </p>
                                                ) : null}
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    className="btn-modal-solid"
                                                    onClick={handleSubmitUploadDocument}
                                                    disabled={state.isUploadingDoc}
                                                >
                                                    {state.isUploadingDoc ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Upload className="h-4 w-4" />
                                                    )}
                                                    <span>{state.isUploadingDoc ? 'Uploading…' : 'Upload'}</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn-modal-outline"
                                                    onClick={handleCloseUploadDocForm}
                                                    disabled={state.isUploadingDoc}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </div>
                                    ) : null}

                                    {!state.showUploadDocForm && state.documents.length === 0 ? (
                                        <p className="body-sub-text text-muted m-0">No documents uploaded yet.</p>
                                    ) : null}

                                    {state.documents.length > 0 ? (
                                        <div className={state.showUploadDocForm ? 'space-y-3 border-t border-[#bdd0c7]/60 pt-4 dark:border-gray-700' : 'space-y-3'}>
                                            {state.documents.map((doc, idx) => {
                                                const docTypeLabel = doc.type || doc.docType || 'Document';
                                                const sizeLabel = doc.fileSizeLabel || doc.size || '';
                                                return (
                                                    <div
                                                        key={String(doc.id ?? `${doc.fileName}-${idx}`)}
                                                        className="flex items-center gap-3 rounded-md border border-gray-100 bg-white px-3 py-2.5 dark:border-gray-800 dark:bg-[#0e1726]"
                                                    >
                                                        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-soft-green text-[#125d3b]">
                                                            <FileText className="h-4 w-4" />
                                                        </div>
                                                        <div className="min-w-0 flex-1">
                                                            <div className="detail-field-value detail-field-value--flush">
                                                                {docTypeLabel} · {doc.fileName}
                                                                {sizeLabel ? ` (${sizeLabel})` : ''}
                                                            </div>
                                                            <div className="detail-field-label mt-0.5">
                                                                {[doc.notes, doc.mimeType, doc.storagePath]
                                                                    .filter(Boolean)
                                                                    .join(' · ') ||
                                                                    (doc.uploadedAt
                                                                        ? `Uploaded ${doc.uploadedAt}${
                                                                              doc.uploadedBy ? ` by ${doc.uploadedBy}` : ''
                                                                          }`
                                                                        : 'Uploaded')}
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            aria-label={`Remove ${doc.fileName}`}
                                                            disabled={state.isDeletingDocId === doc.id}
                                                            onClick={() => handleDeleteDocument(doc)}
                                                            className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <UpdateAdmissionStageModal
                open={state.showUpdateStage}
                onClose={() => setState({ showUpdateStage: false })}
                contactId={data.id}
                studentName={data.studentName}
                recordNumber={data.recordNumber}
                institutionShort={
                    data.institution && data.institution !== '-'
                        ? data.institution.split('—')[0]?.trim().split(' ')[0] || data.institution
                        : '-'
                }
                currentStage={state.currentStage}
                currentStageId={data.admissionStageId}
                initialInstitution={
                    data.institutionId != null
                        ? { value: data.institutionId, label: data.institution || String(data.institutionId) }
                        : data.institution && data.institution !== '-'
                          ? { value: data.institution, label: data.institution }
                          : null
                }
                initialCourse={
                    data.courseId != null
                        ? { value: data.courseId, label: data.course || String(data.courseId) }
                        : data.course && data.course !== '-'
                          ? { value: data.course, label: data.course }
                          : null
                }
                mode={mode}
                onConfirm={({ stage, reason }) => {
                    const nextLabel = String(stage.label || '').trim();
                    if (!nextLabel) return;
                    setState({
                        currentStage: nextLabel,
                        stageHistory: [
                            {
                                id: `stage-${Date.now()}`,
                                title: nextLabel,
                                subtitle: reason?.trim()
                                    ? `From ${state.currentStage}${reason.trim() ? ` · ${reason.trim()}` : ''}`
                                    : `From ${state.currentStage}`,
                                date: new Date().toISOString().slice(0, 10),
                                by: data.owner && data.owner !== '-' ? data.owner : 'Admin',
                                isCurrent: true,
                            },
                            ...state.stageHistory.map((s) => ({ ...s, isCurrent: false })),
                        ],
                    });
                    loadStageHistory(data.id);
                    if (data.id != null && onContactUpdated) {
                        Promise.resolve(onContactUpdated(data.id)).catch(() => null);
                    }
                }}
            />

            <CallAndUpdateModal
                open={state.showCallUpdate}
                onClose={() => setState({ showCallUpdate: false })}
                contactId={data.id}
                studentName={data.studentName}
                recordNumber={data.recordNumber}
                mobile={data.mobile}
                email={data.email && data.email !== '-' ? data.email : undefined}
                parentName={data.parentName && data.parentName !== '-' ? data.parentName : undefined}
                parentRelation={
                    data.parentRelation && data.parentRelation !== '-' ? data.parentRelation : undefined
                }
                parentMobile={
                    data.parentMobile && data.parentMobile !== '-' ? data.parentMobile : undefined
                }
                qualification={
                    data.qualification && data.qualification !== '-' ? data.qualification : undefined
                }
                statusBadge={state.currentStage}
                institutionShort={
                    data.institution && data.institution !== '-'
                        ? data.institution.split('—')[0]?.trim().split(' ')[0] || data.institution
                        : undefined
                }
                institutionId={data.institutionId}
                course={data.course && data.course !== '-' ? data.course : undefined}
                courseId={data.courseId}
                specializationId={data.specializationId}
                specialization={
                    data.specialization && data.specialization !== '-' ? data.specialization : undefined
                }
                leadSourceId={data.leadSourceId}
                dob={data.dob}
                gender={data.gender && data.gender !== '-' ? data.gender : undefined}
                school={data.school && data.school !== '-' ? data.school : undefined}
                board={data.board && data.board !== '-' ? data.board : undefined}
                stream={data.stream && data.stream !== '-' ? data.stream : undefined}
                marks10th={data.marks10th && data.marks10th !== '-' ? data.marks10th : undefined}
                batch={data.batch && data.batch !== '-' ? data.batch : undefined}
                resultPendingProp={data.resultPending}
                city={data.city && data.city !== '-' ? data.city : undefined}
                callsAttempted={data.callsAttempted}
                callsConnected={data.callsConnected}
                scheduledAt={
                    data.nextFollowUpDate ? formatDisplayDate(data.nextFollowUpDate) : undefined
                }
                onSaved={() => {
                    loadStageHistory(data.id);
                    if (data.id != null && onContactUpdated) {
                        Promise.resolve(onContactUpdated(data.id)).catch(() => null);
                    }
                }}
            />
        </div>
    );

    const portalTarget = typeof document !== 'undefined' ? document.getElementById('modal-portal') || document.body : null;
    return portalTarget ? ReactDOM.createPortal(drawerContent, portalTarget) : drawerContent;
};

export default ContactDetailSidebar;
