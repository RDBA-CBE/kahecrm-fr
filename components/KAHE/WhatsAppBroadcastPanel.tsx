import React, { useEffect, useMemo, useRef } from 'react';
import {
    ArrowLeft,
    ArrowRight,
    Calendar,
    Check,
    CheckCircle2,
    Copy,
    Download,
    Edit,
    Eye,
    FileText,
    Image as ImageIcon,
    MapPin,
    MoreHorizontal,
    Save,
    Search,
    Send,
    ShieldCheck,
    Trash2,
    Video,
    X,
} from 'lucide-react';
import { DataTable, type DataTableColumn } from 'mantine-datatable';
import CustomeDatePicker from '@/common_component/datePicker';
import useDebounce from '@/common_component/useDebounce';
import Modal from '@/common_component/modal';
import Pagination from '@/common_component/pagination';
import CustomSelect from '@/components/Select';
import TextInput from '@/components/TextInput';
import {
    CONTACT_ACADEMIC_YEAR_OPTIONS,
    CONTACT_CITY_OPTIONS,
    CONTACT_INSTITUTION_OPTIONS,
    CONTACT_LEAD_SOURCE_OPTIONS,
    CONTACT_QUALIFICATION_OPTIONS,
    CONTACT_STAGE_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';
import Models from '@/imports/models.import';
import { confirmAction, Dropdown, Failure, formatDisplayDate, Success, useSetState } from '@/utils/functions.utils';

export interface BroadcastTemplateItem {
    id: string;
    label: string;
    category: string;
    tag?: string;
    description?: string;
    defaultHeading?: string;
    defaultEventDate?: string;
    defaultVenue?: string;
    defaultCta?: string;
    body: string;
    headerType?: string;
    hasAttachment?: boolean;
    attachmentType?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    language?: string;
    approved?: boolean;
}

export interface WhatsAppBroadcastItem {
    id: string;
    title: string;
    campaignName?: string;
    location?: string;
    audience: string;
    templateName: string;
    messageBody?: string;
    attachmentName?: string;
    recipientCount: number;
    deliveredCount: number;
    readCount: number;
    status: 'Sent (Demo)' | 'Scheduled (Demo)' | 'Sent' | 'Scheduled' | 'Draft';
    sentAt: string;
    period?: 'today' | 'week' | 'month' | 'year';
    createdBy: string;
    draftDetails?: {
        campaignName: string;
        campaignTitle: string;
        campaignLocation: string;
        academicYear: string;
        institution: string;
        course: string;
        selectedTemplateId: string;
        messageHeading: string;
        eventDate: string;
        venueLocation: string;
        ctaInfo: string;
        templateBody: string;
        qualificationFilter: string;
        stageFilter: string;
        sourceFilter: string;
        excludedIds: string[];
        scheduleFuture: boolean;
        scheduleDate: string;
        scheduleTime: string;
    };
}

export interface AudienceStudentOption {
    id: string;
    recordNumber: string;
    studentName: string;
    mobile: string;
    city: string;
    institution: string;
    course: string;
    qualification: string;
    stage: string;
    source: string;
    academicYear: string;
    consent: 'Opted In' | 'Opted Out';
}

export interface BroadcastSendPayload {
    contacts: AudienceStudentOption[];
    templateId: string;
    templateName: string;
    messageBody: string;
    messageHeading: string;
}

export interface WhatsAppBroadcastPanelProps {
    currentSenderName?: string;
    broadcasts: WhatsAppBroadcastItem[];
    templates: BroadcastTemplateItem[];
    /** When set, Matching Student List shows only these contacts (filtered audience). */
    initialAudienceContacts?: AudienceStudentOption[];
    /**
     * When set (e.g. from ?contactIds=), show the full student table but
     * pre-check only these IDs. Does not limit which rows are listed.
     */
    initialSelectedContactIds?: string[];
    /** Optional full contact rows for preselected IDs (so send works across pages). */
    initialSelectedContacts?: AudienceStudentOption[];
    initialSubTab?: 'create' | 'templates' | 'history';
    createSignal?: number;
    onCreateBroadcast: (item: WhatsAppBroadcastItem) => void;
    onUpdateBroadcasts: (nextList: WhatsAppBroadcastItem[]) => void;
    onSendCampaignMessages?: (payload: BroadcastSendPayload) => Promise<void> | void;
}

const LOCATION_OPTIONS = CONTACT_CITY_OPTIONS.map((o) =>
    o.value === 'All Cities' ? { value: 'All Cities / Districts', label: 'All Cities / Districts' } : o
);

const ACADEMIC_YEAR_OPTIONS = CONTACT_ACADEMIC_YEAR_OPTIONS;

const INSTITUTION_OPTIONS = CONTACT_INSTITUTION_OPTIONS;

const QUALIFICATION_OPTIONS = CONTACT_QUALIFICATION_OPTIONS;
const STAGE_OPTIONS = CONTACT_STAGE_OPTIONS;
const SOURCE_OPTIONS = CONTACT_LEAD_SOURCE_OPTIONS;

const ALL_CITIES_OPTION = { value: 'All Cities', label: 'All Cities / Districts' };
const ALL_QUALIFICATION_OPTION = {
    value: 'All Qualifications',
    label: 'All Qualifications (UG / PG / Diploma)',
};
const ALL_STAGES_OPTION = { value: 'All Stages', label: 'All Admission Stages' };
const ALL_SOURCES_OPTION = { value: 'All Lead Sources', label: 'All Lead Sources' };

export const TEMPLATE_ATTACHMENT_FILTER_OPTIONS = [
    { value: '', label: 'All' },
    { value: 'none', label: 'Plain Template' },
    { value: 'image', label: 'Image' },
    { value: 'document', label: 'Document' },
    { value: 'video', label: 'Video Template' },
];
const LIBRARY_ATTACHMENT_FILTER_OPTIONS = TEMPLATE_ATTACHMENT_FILTER_OPTIONS;

const isAllFilterValue = (value?: string | number | null) => {
    const v = String(value ?? '');
    return !v || v.startsWith('All ');
};

const normalizeAcademicYear = (value?: string) =>
    String(value || '')
        .replace(/^AY\s*/i, '')
        .replace(/[–—]/g, '-')
        .replace(/\s+/g, '')
        .toLowerCase();

const mapApiTemplate = (item: any): BroadcastTemplateItem => {
    const name = String(
        item?.name || item?.watiTemplateName || item?.templateName || item?.label || item?.code || ''
    ).trim();
    const title = String(item?.title || item?.defaultHeading || item?.heading || '').trim();
    const label = name || title || 'Template';
    const body = String(item?.body || item?.content || item?.message || item?.text || '').trim();
    const watiStatus = String(item?.watiStatus || item?.status || '').toUpperCase();
    const approved =
        item?.approved === true ||
        watiStatus === 'APPROVED' ||
        item?.active === true ||
        String(item?.category || '').toLowerCase().includes('approved');

    const attachmentUrl = String(item?.attachmentUrl || item?.attachment_url || '').trim();
    const attachmentName = String(item?.attachmentName || item?.attachment || '').trim();
    const headerType = String(item?.headerType || item?.header_type || '').trim().toLowerCase();
    const attachmentType = String(item?.attachmentType || item?.attachment_type || headerType || '')
        .trim()
        .toLowerCase();

    return {
        id: String(item?.id ?? name ?? label),
        label,
        category: String(item?.category || item?.watiStatus || 'Approved'),
        tag: item?.purpose || item?.tag || item?.trigger_stage || item?.triggerStage || undefined,
        description: item?.purpose || item?.description ? String(item.purpose || item.description) : undefined,
        body: body || label,
        defaultHeading: title || undefined,
        headerType: headerType || undefined,
        hasAttachment: Boolean(item?.hasAttachment ?? (attachmentUrl || attachmentName)),
        attachmentType: attachmentType || undefined,
        attachmentName: attachmentName || undefined,
        attachmentUrl: attachmentUrl || undefined,
        language: item?.language ? String(item.language) : undefined,
        approved,
    };
};

export const resolveBroadcastTemplateMediaKind = (
    attachmentType?: string,
    headerType?: string,
    attachmentUrl?: string,
    attachmentName?: string
): 'image' | 'document' | 'video' | null => {
    const typeHint = String(attachmentType || headerType || '').trim().toLowerCase();
    if (typeHint === 'image') return 'image';
    if (typeHint === 'video') return 'video';
    if (typeHint === 'document' || typeHint === 'pdf') return 'document';
    const fileRef = String(attachmentUrl || attachmentName || '').toLowerCase();
    if (/\.(png|jpe?g|gif|webp|bmp|svg)(\?|#|$)/i.test(fileRef)) return 'image';
    if (/\.(mp4|mov|webm|m4v|avi|mkv)(\?|#|$)/i.test(fileRef)) return 'video';
    if (/\.(pdf|docx?|xlsx?|pptx?|csv|txt)(\?|#|$)/i.test(fileRef)) return 'document';
    return null;
};

export const renderTemplateMediaPreview = (tpl?: BroadcastTemplateItem | null, compact = false) => {
    if (!tpl) return null;
    const mediaKind = resolveBroadcastTemplateMediaKind(
        tpl.attachmentType,
        tpl.headerType,
        tpl.attachmentUrl,
        tpl.attachmentName
    );
    const hasImage = mediaKind === 'image' && Boolean(tpl.attachmentUrl || tpl.attachmentName);
    const hasVideo = mediaKind === 'video' && Boolean(tpl.attachmentUrl || tpl.attachmentName);
    const hasDoc = mediaKind === 'document' && Boolean(tpl.attachmentUrl || tpl.attachmentName);

    if (!hasImage && !hasVideo && !hasDoc) return null;

    return (
        <div className="space-y-2.5 pt-1">
            {hasImage && (
                <div>
                    {tpl.attachmentUrl ? (
                        <a
                            href={tpl.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={tpl.attachmentName || 'Open image'}
                            className="group inline-block overflow-hidden rounded-lg border border-[#d1e7da] bg-white p-1 dark:border-[#2c4a39] dark:bg-[#0e1726]"
                        >
                            <img
                                src={tpl.attachmentUrl}
                                alt={tpl.attachmentName || tpl.label}
                                className={`w-auto max-w-full rounded object-contain transition group-hover:scale-[1.01] ${compact ? 'max-h-44' : 'max-h-60 sm:max-w-[400px]'
                                    }`}
                            />
                        </a>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-secondary">
                            <ImageIcon className="h-4 w-4 text-[#1b5e3a]" />
                            <span>{tpl.attachmentName}</span>
                        </span>
                    )}
                </div>
            )}

            {hasVideo && (
                <div>
                    {tpl.attachmentUrl ? (
                        <video
                            controls
                            src={tpl.attachmentUrl}
                            onClick={(e) => e.stopPropagation()}
                            className={`w-full max-w-md rounded-lg border border-[#d1e7da] bg-black dark:border-[#2c4a39] ${compact ? 'max-h-44' : 'max-h-60'
                                }`}
                        />
                    ) : (
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-secondary">
                            <Video className="h-4 w-4 text-[#1b5e3a]" />
                            <span>{tpl.attachmentName}</span>
                        </span>
                    )}
                </div>
            )}

            {hasDoc && (
                <div className="flex max-w-md items-center justify-between gap-2 rounded-lg border border-[#d1e7da] bg-white px-3 py-2 dark:border-[#2c4a39] dark:bg-[#0e1726]">
                    <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[#1b5e3a] dark:text-[#86efac]" />
                        <span className="truncate text-[12.5px] font-medium text-primary dark:text-gray-200">
                            {tpl.attachmentName || 'Document attachment'}
                        </span>
                    </div>
                    {tpl.attachmentUrl && (
                        <a
                            href={tpl.attachmentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11.5px] font-semibold text-[#1b5e3a] hover:bg-[#e5f3eb] dark:text-[#86efac] dark:hover:bg-[#1a3827]"
                        >
                            <Download className="h-3.5 w-3.5" />
                            <span>View</span>
                        </a>
                    )}
                </div>
            )}
        </div>
    );
};

const isApprovedTemplate = (tpl: BroadcastTemplateItem) => {
    if (tpl.approved === true) return true;
    if (tpl.approved === false) return false;
    const haystack = `${tpl.category || ''} ${tpl.tag || ''}`.toLowerCase();
    return haystack.includes('approved') || haystack.includes('active') || !haystack.trim();
};

export const mapContactToAudienceStudent = (item: any): AudienceStudentOption => {
    const academicYearRaw = String(item?.academicYear || item?.academic_year || '').trim();
    const academicYear = academicYearRaw
        ? academicYearRaw.toUpperCase().startsWith('AY')
            ? academicYearRaw
            : `AY ${academicYearRaw}`
        : 'AY 2027–28';
    const qualification = [item?.educationLevel, item?.currentQualification, item?.qualification]
        .map((v) => String(v || '').trim())
        .filter(Boolean)
        .join(' · ');

    return {
        id: String(item?.id ?? item?.enquiryId ?? ''),
        recordNumber: String(item?.enquiryId || item?.record_number || item?.id || '—'),
        studentName: String(item?.studentName || item?.student_name || 'Student'),
        mobile: String(item?.mobile || item?.mobileNormalized || item?.phone_number || ''),
        city: String(item?.city?.city_name || item?.city || '—'),
        institution: String(item?.interestedInstitution || item?.institution || '—') || '—',
        course: String(item?.interestedCourse || item?.target_course || 'Course not collected') || 'Course not collected',
        qualification: qualification || '—',
        stage: String(item?.admissionStage || item?.status || 'New'),
        source: String(item?.enquirySource || item?.lead_source || '—'),
        academicYear,
        consent: item?.whatsappOptIn === false || item?.whatsapp_opt_in === false ? 'Opted Out' : 'Opted In',
    };
};

const LEAD_AUDIENCE_SEEDS: AudienceStudentOption[] = [
    {
        id: 'AUD-001',
        recordNumber: 'REC-2026-00139',
        studentName: 'Santhosh Natarajan',
        mobile: '94431 58671',
        city: 'Thanjavur',
        institution: 'KCE',
        course: 'Course not collected',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'Campus Outreach',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-002',
        recordNumber: 'REC-2026-00140',
        studentName: 'Adithya Palanisamy',
        mobile: '98941 58709',
        city: 'Salem',
        institution: 'KAHE',
        course: 'B.Sc. Computer Science',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'Digital Marketing',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-003',
        recordNumber: 'REC-2026-00141',
        studentName: 'Deepak Thirumalai',
        mobile: '97511 58728',
        city: 'Erode',
        institution: 'KCE',
        course: 'Course not collected',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'Website',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-004',
        recordNumber: 'REC-2026-00142',
        studentName: 'Harini Rangarajan',
        mobile: '99401 58747',
        city: 'Tiruppur',
        institution: 'KAHE',
        course: 'B.Pharm. Bachelor of Pharmacy',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'Education Fair',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-005',
        recordNumber: 'REC-2026-00143',
        studentName: 'Naveen Rangarajan',
        mobile: '98421 56902',
        city: 'Dindigul',
        institution: 'KIT',
        course: 'Course not collected',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'School Campaign',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-006',
        recordNumber: 'REC-2026-00144',
        studentName: 'Subash Sundaram',
        mobile: '96551 56940',
        city: 'Thanjavur',
        institution: 'KCE',
        course: 'B.E. Computer Science and Engineering',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'Campus Outreach',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-007',
        recordNumber: 'REC-2026-00145',
        studentName: 'Yogesh Ramachandran',
        mobile: '98941 56959',
        city: 'Vellore',
        institution: 'KIT',
        course: 'Course not collected',
        qualification: 'PG · Graduate',
        stage: 'New',
        source: 'Website',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-008',
        recordNumber: 'REC-2026-00146',
        studentName: 'Aravind Senthilkumar',
        mobile: '97511 56978',
        city: 'Coimbatore',
        institution: 'KCE',
        course: 'B.Tech. Artificial Intelligence & Data Science',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'Digital Marketing',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-009',
        recordNumber: 'REC-2026-00147',
        studentName: 'Kavya Shanmugam',
        mobile: '94431 56655',
        city: 'Trichy',
        institution: 'KAHE',
        course: 'Course not collected',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'Education Fair',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
    {
        id: 'AUD-010',
        recordNumber: 'REC-2026-00148',
        studentName: 'Sanjay Subramanian',
        mobile: '98941 56693',
        city: 'Dindigul',
        institution: 'KAHE',
        course: 'B.Arch. Bachelor of Architecture',
        qualification: 'UG · 12th / HSC',
        stage: 'New',
        source: 'School Campaign',
        academicYear: 'AY 2027–28',
        consent: 'Opted In',
    },
];

const EXTRA_NAMES = [
    'Rakshitha Mohan',
    'Aishwarya Lakshmi R.',
    'Nandhini Selvaraj',
    'Sneha Parameswaran',
    'Praveen Kumar Venkatesh',
    'Harishankar Balasubramanian',
    'Karthik Senthilkumar',
    'Sadhana Periyasamy',
    'Vigneshwaran K.',
    'Divya Bharathi M.',
    'Gowtham Rajendran',
    'Madhumitha S.',
    'Keerthana Balasubramanian',
    'Sabarish Narasimhan',
];

const buildAudienceDirectory = (): AudienceStudentOption[] => {
    const cities = ['Coimbatore', 'Erode', 'Salem', 'Tiruppur', 'Thanjavur', 'Trichy', 'Dindigul', 'Vellore'];
    const courses = [
        'B.E. Computer Science and Engineering',
        'B.Tech. Artificial Intelligence & Data Science',
        'B.Sc. Computer Science',
        'B.Pharm. Bachelor of Pharmacy',
        'Course not collected',
    ];
    const stages = ['New', 'Contacted', 'Interested', 'Counselling', 'Applied'];
    const institutions = ['KCE', 'KAHE', 'KIT'];
    const sources = ['Campus Outreach', 'Digital Marketing', 'Website', 'Education Fair', 'School Campaign'];
    const qualifications = ['UG · 12th / HSC', 'PG · Graduate', 'Diploma / Lateral'];

    const extraRows: AudienceStudentOption[] = Array.from({ length: 42 }, (_, idx) => {
        const seq = idx + 11;
        const name = EXTRA_NAMES[idx % EXTRA_NAMES.length] + (idx >= EXTRA_NAMES.length ? ` (${Math.floor(idx / EXTRA_NAMES.length) + 1})` : '');
        const consent: 'Opted In' | 'Opted Out' = seq === 24 || seq === 41 ? 'Opted Out' : 'Opted In';
        return {
            id: `AUD-${String(seq).padStart(3, '0')}`,
            recordNumber: `REC-2026-${String(148 + idx + 1).padStart(5, '0')}`,
            studentName: name,
            mobile: `984${String(20 + (idx % 70)).padStart(2, '0')} ${String(10210 + idx * 173).slice(0, 5)}`,
            city: cities[idx % cities.length],
            institution: institutions[idx % institutions.length],
            course: courses[idx % courses.length],
            qualification: qualifications[idx % qualifications.length],
            stage: stages[idx % stages.length],
            source: sources[idx % sources.length],
            academicYear: 'AY 2027–28',
            consent,
        };
    });

    return [...LEAD_AUDIENCE_SEEDS, ...extraRows];
};

const ALL_AUDIENCE_CONTACTS = buildAudienceDirectory();

/** WhatsApp-style *bold* and _*bold italic*_ → formatted text without showing markers */
export const formatWhatsAppMarkdown = (text: string): React.ReactNode[] => {
    const raw = String(text || '');
    if (!raw) return [];

    const nodes: React.ReactNode[] = [];
    // Match _*bold italic*_, *_bold italic_*, or *bold* segments (no newlines inside)
    const pattern = /(?:_\*([^*\n]+)\*_|\*_([^*\n]+)_\*|\*([^*\n]+)\*)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;

    while ((match = pattern.exec(raw)) !== null) {
        if (match.index > lastIndex) {
            nodes.push(raw.slice(lastIndex, match.index));
        }
        const boldItalicText = match[1] || match[2];
        if (boldItalicText) {
            nodes.push(
                <strong key={`wa-bi-${key++}`} className="font-semibold italic">
                    {boldItalicText}
                </strong>
            );
        } else {
            nodes.push(
                <strong key={`wa-b-${key++}`} className="font-semibold">
                    {match[3]}
                </strong>
            );
        }
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < raw.length) {
        nodes.push(raw.slice(lastIndex));
    }

    return nodes.length > 0 ? nodes : [raw];
};

const BROADCAST_STEPS = [
    // { step: 1, label: 'Campaign Details' },
    { step: 2, label: 'Select Template' },
    { step: 3, label: 'Select Audience' },
    { step: 4, label: 'Review & Send' },
] as const;

const WhatsAppBroadcastPanel: React.FC<WhatsAppBroadcastPanelProps> = ({
    currentSenderName = 'Prof. Rajesh Kumar',
    broadcasts,
    templates,
    initialAudienceContacts,
    initialSelectedContactIds,
    initialSelectedContacts,
    initialSubTab = 'create',
    createSignal = 0,
    onCreateBroadcast,
    onUpdateBroadcasts,
    onSendCampaignMessages,
}) => {
    const initialTpl = templates[0];
    /** Whitelist selection from contacts page (?contactIds=) — full table still loads. */
    const useSelectedIdWhitelist = Boolean(
        initialSelectedContactIds && initialSelectedContactIds.length > 0
    );
    const appliedSelectedWhitelist = useRef(false);

    const [state, setState] = useSetState({
        // Broadcast History tab hidden — fall back to create
        subTab: (initialSubTab === 'history' ? 'create' : initialSubTab) as 'create' | 'templates' | 'history',
        wizardStep: 2 as 1 | 2 | 3 | 4,
        editingDraftId: null as string | null,

        // Step 1: Campaign Details & Location Targeting
        campaignName: 'AY 2027–28 Admission Outreach Campaign',
        campaignTitle: 'Karpagam Institutions Admissions 2027–28',
        campaignLocation: ALL_CITIES_OPTION as any,
        academicYear: ACADEMIC_YEAR_OPTIONS[1] || ACADEMIC_YEAR_OPTIONS[0],
        institution: INSTITUTION_OPTIONS[0],
        course: null as any,

        // Step 2: Approved Template & Parameters
        templateSearch: '',
        step2AttachmentType: TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
        step2ApiTemplates: null as BroadcastTemplateItem[] | null,
        isLoadingStep2Templates: false,
        selectedTemplateId: initialTpl?.id || '',
        messageHeading: initialTpl?.defaultHeading || initialTpl?.label || '',
        eventDate: '',
        venueLocation: '',
        ctaInfo: '',
        templateBody: initialTpl?.body || '',
        apiTemplates: [] as BroadcastTemplateItem[],
        isLoadingTemplates: false,

        // Step 3: Target Audience Filters & Selection (masters APIs like all_contacts)
        qualificationFilter: ALL_QUALIFICATION_OPTION as any,
        stageFilter: ALL_STAGES_OPTION as any,
        sourceFilter: ALL_SOURCES_OPTION as any,
        excludedIds: [] as string[],
        /** Whitelist of selected contact ids when opened from contacts multi-select */
        selectedIds: (initialSelectedContactIds || []).map(String) as string[],
        selectedContactMap: Object.fromEntries(
            (initialSelectedContacts || [])
                .filter((c) => c?.id)
                .map((c) => [String(c.id), c])
        ) as Record<string, AudienceStudentOption>,
        audiencePage: 1,
        audiencePageSize: 10,
        audienceContacts: (initialAudienceContacts || null) as AudienceStudentOption[] | null,
        isLoadingAudience: false,
        audienceTotal: initialAudienceContacts?.length || 0,

        cityOptions: [ALL_CITIES_OPTION] as any[],
        cityPage: 1,
        cityHasNext: null as any,
        cityLoading: false,

        qualificationOptions: [ALL_QUALIFICATION_OPTION] as any[],
        qualificationPage: 1,
        qualificationHasNext: null as any,
        qualificationLoading: false,

        stageOptions: [ALL_STAGES_OPTION] as any[],
        stagePage: 1,
        stageHasNext: null as any,
        stageLoading: false,

        sourceOptions: [ALL_SOURCES_OPTION] as any[],
        sourcePage: 1,
        sourceHasNext: null as any,
        sourceLoading: false,

        // Step 4: Schedule & Notice
        scheduleFuture: false,
        scheduleDate: '2026-12-08',
        scheduleTime: '10:00',

        // Template Library Search, Attachment Filter & View Modal
        librarySearch: '',
        libraryAttachmentType: LIBRARY_ATTACHMENT_FILTER_OPTIONS[0],
        libraryApiTemplates: null as BroadcastTemplateItem[] | null,
        isLoadingLibraryTemplates: false,
        viewingLibraryTemplate: null as BroadcastTemplateItem | null,

        // Broadcast History Tab Filters & Modal
        historyPeriod: 'all' as 'all' | 'today' | 'week' | 'month' | 'year' | 'custom',
        historyDateFrom: null as Date | null,
        historyDateTo: null as Date | null,
        openHistoryMenuId: null as string | null,
        historyPage: 1,
        historyPageSize: 10,
        viewingBroadcast: null as WhatsAppBroadcastItem | null,
        isSendingCampaign: false,
    });

    useEffect(() => {
        if (!state.openHistoryMenuId) return;
        const closeMenu = () => setState({ openHistoryMenuId: null });
        document.addEventListener('click', closeMenu);
        return () => document.removeEventListener('click', closeMenu);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.openHistoryMenuId]);

    useEffect(() => {
        if (createSignal > 0) {
            appliedSelectedWhitelist.current = false;
            setState({
                subTab: 'create',
                wizardStep: 2,
                editingDraftId: null,
                selectedIds: (initialSelectedContactIds || []).map(String),
                selectedContactMap: Object.fromEntries(
                    (initialSelectedContacts || [])
                        .filter((c) => c?.id)
                        .map((c) => [String(c.id), c])
                ),
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [createSignal]);

    useEffect(() => {
        // Filtered audience still replaces the table; selected-ids mode must not.
        if (initialAudienceContacts && !useSelectedIdWhitelist) {
            setState({
                audienceContacts: initialAudienceContacts,
                audienceTotal: initialAudienceContacts.length,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialAudienceContacts, useSelectedIdWhitelist]);

    useEffect(() => {
        if (!useSelectedIdWhitelist || appliedSelectedWhitelist.current) return;
        if (!initialSelectedContactIds?.length) return;
        appliedSelectedWhitelist.current = true;
        const map = { ...state.selectedContactMap };
        (initialSelectedContacts || []).forEach((c) => {
            if (c?.id) map[String(c.id)] = c;
        });
        setState({
            selectedIds: initialSelectedContactIds.map(String),
            selectedContactMap: map,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [useSelectedIdWhitelist, initialSelectedContactIds, initialSelectedContacts]);

    const buildAudienceFilterBody = (pageSize = state.audiencePageSize) => {
        const body: Record<string, any> = {
            page_size: pageSize || 10,
            pagination: true,
        };

        if (!isAllFilterValue(state.campaignLocation?.value)) {
            body.city = state.campaignLocation.value;
        }
        if (!isAllFilterValue(state.qualificationFilter?.value)) {
            const q = String(state.qualificationFilter.label || state.qualificationFilter.value).toLowerCase();
            if (q.includes('ug')) body.qualification_level = 'UG';
            else if (q.includes('pg')) body.qualification_level = 'PG';
            else if (q.includes('diploma')) body.qualification_level = 'Diploma';
            else body.qualification_level = state.qualificationFilter.value;
        }
        if (!isAllFilterValue(state.stageFilter?.value)) {
            body.stage = state.stageFilter.value;
        }
        if (!isAllFilterValue(state.sourceFilter?.value)) {
            body.source = state.sourceFilter.value;
        }

        return body;
    };

    const loadAudienceContacts = async (page = state.audiencePage) => {
        // Only the filtered-audience preload replaces API paging
        if (initialAudienceContacts && initialAudienceContacts.length > 0 && !useSelectedIdWhitelist) {
            return;
        }
        try {
            setState({ isLoadingAudience: true });
            const res: any = await Models.contacts.list(page, buildAudienceFilterBody());
            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(rawList) ? rawList : []).map(mapContactToAudienceStudent);
            const total = Number(res?.meta?.total ?? res?.count ?? mapped.length) || mapped.length;
            setState({
                audienceContacts: mapped,
                audienceTotal: total,
                isLoadingAudience: false,
                audiencePage: page,
            });
        } catch (error) {
            console.log('getContactList / contacts.list error:', error);
            setState({ audienceContacts: [], audienceTotal: 0, isLoadingAudience: false });
        }
    };

    const loadCityList = async () => {
        try {
            setState({ cityLoading: true });
            const res: any = await Models.masters.city_list(1);
            setState({
                cityOptions: [ALL_CITIES_OPTION, ...Dropdown(res?.data ?? [], 'name')],
                cityPage: 1,
                cityHasNext: res?.meta?.next || null,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadCityList error:', error);
        }
    };

    const loadMoreCityList = async () => {
        if (state.cityLoading || !state.cityHasNext) return;
        try {
            setState({ cityLoading: true });
            const nextPage = (state.cityPage || 1) + 1;
            const res: any = await Models.masters.city_list(nextPage);
            setState({
                cityOptions: [...state.cityOptions, ...Dropdown(res?.data ?? [], 'name')],
                cityPage: nextPage,
                cityHasNext: res?.meta?.next || null,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadMoreCityList error:', error);
        }
    };

    const loadQualificationList = async () => {
        try {
            setState({ qualificationLoading: true });
            const res: any = await Models.masters.qualification_list(1);
            setState({
                qualificationOptions: [ALL_QUALIFICATION_OPTION, ...Dropdown(res?.data ?? [], 'name')],
                qualificationPage: 1,
                qualificationHasNext: res?.meta?.next || null,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.log('loadQualificationList error:', error);
        }
    };

    const loadMoreQualificationList = async () => {
        if (state.qualificationLoading || !state.qualificationHasNext) return;
        try {
            setState({ qualificationLoading: true });
            const nextPage = (state.qualificationPage || 1) + 1;
            const res: any = await Models.masters.qualification_list(nextPage);
            setState({
                qualificationOptions: [
                    ...state.qualificationOptions,
                    ...Dropdown(res?.data ?? [], 'name'),
                ],
                qualificationPage: nextPage,
                qualificationHasNext: res?.meta?.next || null,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.log('loadMoreQualificationList error:', error);
        }
    };

    const loadStageList = async () => {
        try {
            setState({ stageLoading: true });
            const res: any = await Models.masters.stage_list(1);
            setState({
                stageOptions: [ALL_STAGES_OPTION, ...Dropdown(res?.data ?? [], 'name')],
                stagePage: 1,
                stageHasNext: res?.meta?.next || null,
                stageLoading: false,
            });
        } catch (error) {
            setState({ stageLoading: false });
            console.log('loadStageList error:', error);
        }
    };

    const loadMoreStageList = async () => {
        if (state.stageLoading || !state.stageHasNext) return;
        try {
            setState({ stageLoading: true });
            const nextPage = (state.stagePage || 1) + 1;
            const res: any = await Models.masters.stage_list(nextPage);
            setState({
                stageOptions: [...state.stageOptions, ...Dropdown(res?.data ?? [], 'name')],
                stagePage: nextPage,
                stageHasNext: res?.meta?.next || null,
                stageLoading: false,
            });
        } catch (error) {
            setState({ stageLoading: false });
            console.log('loadMoreStageList error:', error);
        }
    };

    const loadSourceList = async () => {
        try {
            setState({ sourceLoading: true });
            const res: any = await Models.masters.source_list(1);
            setState({
                sourceOptions: [ALL_SOURCES_OPTION, ...Dropdown(res?.data ?? [], 'name')],
                sourcePage: 1,
                sourceHasNext: res?.meta?.next || null,
                sourceLoading: false,
            });
        } catch (error) {
            setState({ sourceLoading: false });
            console.log('loadSourceList error:', error);
        }
    };

    const loadMoreSourceList = async () => {
        if (state.sourceLoading || !state.sourceHasNext) return;
        try {
            setState({ sourceLoading: true });
            const nextPage = (state.sourcePage || 1) + 1;
            const res: any = await Models.masters.source_list(nextPage);
            setState({
                sourceOptions: [...state.sourceOptions, ...Dropdown(res?.data ?? [], 'name')],
                sourcePage: nextPage,
                sourceHasNext: res?.meta?.next || null,
                sourceLoading: false,
            });
        } catch (error) {
            setState({ sourceLoading: false });
            console.log('loadMoreSourceList error:', error);
        }
    };

    const fetchFilteredApprovedTemplates = async (search: string, attachmentType: string) => {
        const res: any = await Models.whatsapp.template_list(1, search, attachmentType);
        const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
        const mapped = (Array.isArray(rawList) ? rawList : [])
            .filter((item: any) => String(item?.watiStatus || '').trim().toUpperCase() !== 'DELETED')
            .map(mapApiTemplate);
        const approved = mapped.filter(isApprovedTemplate);
        return approved.length > 0 ? approved : mapped;
    };

    useEffect(() => {
        let cancelled = false;

        const loadApprovedTemplates = async () => {
            try {
                setState({ isLoadingTemplates: true });
                const list = await fetchFilteredApprovedTemplates('', '');
                if (cancelled) return;
                setState({
                    apiTemplates: list,
                    isLoadingTemplates: false,
                });
            } catch (error) {
                if (cancelled) return;
                console.log('whatsapp.template_list error:', error);
                setState({ apiTemplates: [], isLoadingTemplates: false });
            }
        };

        loadApprovedTemplates();
        loadCityList();
        loadQualificationList();
        loadStageList();
        loadSourceList();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const debouncedStep2Search = useDebounce(state.templateSearch, 300);
    const effectiveStep2Search = state.templateSearch.trim() ? debouncedStep2Search.trim() : '';

    const debouncedLibrarySearch = useDebounce(state.librarySearch, 300);
    const effectiveLibrarySearch = state.librarySearch.trim()
        ? debouncedLibrarySearch.trim()
        : '';

    useEffect(() => {
        if (state.subTab !== 'create' || state.wizardStep !== 2) return;

        let cancelled = false;
        const loadStep2Templates = async () => {
            try {
                setState({ isLoadingStep2Templates: true });
                const attachmentType = String(state.step2AttachmentType?.value || '').trim();
                const list = await fetchFilteredApprovedTemplates(
                    effectiveStep2Search,
                    attachmentType
                );
                if (cancelled) return;
                setState({
                    step2ApiTemplates: list,
                    isLoadingStep2Templates: false,
                });
            } catch (error) {
                if (cancelled) return;
                console.log('step2 template_list error:', error);
                Failure('Unable to filter WhatsApp templates.');
                setState({ step2ApiTemplates: [], isLoadingStep2Templates: false });
            }
        };

        loadStep2Templates();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.subTab, state.wizardStep, effectiveStep2Search, state.step2AttachmentType?.value]);

    useEffect(() => {
        if (state.subTab !== 'templates') return;

        let cancelled = false;
        const loadLibraryTemplates = async () => {
            try {
                setState({ isLoadingLibraryTemplates: true });
                const attachmentType = String(state.libraryAttachmentType?.value || '').trim();
                const list = await fetchFilteredApprovedTemplates(
                    effectiveLibrarySearch,
                    attachmentType
                );
                if (cancelled) return;
                setState({
                    libraryApiTemplates: list,
                    isLoadingLibraryTemplates: false,
                });
            } catch (error) {
                if (cancelled) return;
                console.log('library template_list error:', error);
                Failure('Unable to filter WhatsApp templates.');
                setState({ libraryApiTemplates: [], isLoadingLibraryTemplates: false });
            }
        };

        loadLibraryTemplates();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.subTab, effectiveLibrarySearch, state.libraryAttachmentType?.value]);

    // Refetch audience table when filters / page change (server-side like all_contacts)
    useEffect(() => {
        if (initialAudienceContacts && initialAudienceContacts.length > 0 && !useSelectedIdWhitelist) {
            return;
        }
        loadAudienceContacts(state.audiencePage);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        state.campaignLocation?.value,
        state.qualificationFilter?.value,
        state.stageFilter?.value,
        state.sourceFilter?.value,
        state.audiencePage,
        state.audiencePageSize,
        useSelectedIdWhitelist,
    ]);

    const handleInstitutionChange = (opt: any) => {
        const nextInst = opt || INSTITUTION_OPTIONS[0];
        setState({
            institution: nextInst,
            audiencePage: 1,
        });
    };

    const availableTemplates = useMemo(() => {
        const fromApi = state.apiTemplates || [];
        if (fromApi.length > 0) return fromApi;
        const fromProps = (templates || []).filter(isApprovedTemplate);
        return fromProps.length > 0 ? fromProps : templates || [];
    }, [state.apiTemplates, templates]);

    useEffect(() => {
        if (!availableTemplates.length) return;
        const stillValid = availableTemplates.some((t) => t.id === state.selectedTemplateId);
        if (stillValid) return;
        const first = availableTemplates[0];
        // Keep any body the user already customized; only seed from template when empty
        const existingBody = String(state.templateBody || '').trim();
        setState({
            selectedTemplateId: first.id,
            messageHeading: state.messageHeading || first.defaultHeading || first.label || '',
            templateBody: existingBody || first.body,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [availableTemplates]);

    const activeTemplate = useMemo(() => {
        const allPool = [...availableTemplates, ...(state.step2ApiTemplates || [])];
        return (
            allPool.find((t) => t.id === state.selectedTemplateId) ||
            (state.step2ApiTemplates || availableTemplates)[0]
        );
    }, [availableTemplates, state.step2ApiTemplates, state.selectedTemplateId]);

    const filteredTemplates = useMemo(() => {
        if (state.step2ApiTemplates !== null) {
            return state.step2ApiTemplates;
        }
        const q = String(state.templateSearch || '').trim().toLowerCase();
        if (!q) return availableTemplates;
        return availableTemplates.filter(
            (t) =>
                t.label.toLowerCase().includes(q) ||
                (t.defaultHeading || '').toLowerCase().includes(q) ||
                (t.description || '').toLowerCase().includes(q) ||
                t.body.toLowerCase().includes(q)
        );
    }, [state.step2ApiTemplates, availableTemplates, state.templateSearch]);

    const renderedMessagePreview = useMemo(() => {
        const rawBody = activeTemplate?.body || state.templateBody || '';
        const sampleName = 'Santhosh Natarajan';
        return String(rawBody)
            .replace(/\{\{\s*1\s*\}\}/g, sampleName)
            .replace(/\{\{\s*student_name\s*\}\}/gi, sampleName)
            .replace(/\{\{\s*name\s*\}\}/gi, sampleName);
    }, [activeTemplate, state.templateBody]);

    const useClientAudienceFilter = Boolean(
        initialAudienceContacts && initialAudienceContacts.length > 0 && !useSelectedIdWhitelist
    );

    const matchingContacts = useMemo(() => {
        const audienceDirectory =
            state.audienceContacts !== null ? state.audienceContacts : ALL_AUDIENCE_CONTACTS;

        // Normal create flow / selected-ids mode: contacts.list already applied filters
        if (!useClientAudienceFilter) {
            return audienceDirectory;
        }

        // Preloaded filtered audience (from contacts page) — keep local refine
        const isAll = isAllFilterValue;
        return audienceDirectory.filter((c) => {
            if (!isAll(state.campaignLocation?.value)) {
                const cityVal = String(state.campaignLocation.label || state.campaignLocation.value);
                if (c.city !== cityVal && !c.city.toLowerCase().includes(cityVal.toLowerCase())) {
                    return false;
                }
            }
            if (!isAll(state.qualificationFilter?.value) && c.qualification !== '—') {
                const qf = String(state.qualificationFilter.label || state.qualificationFilter.value).toLowerCase();
                const cq = c.qualification.toLowerCase();
                if (
                    cq !== qf &&
                    !(qf.includes('ug') && cq.includes('ug')) &&
                    !(qf.includes('pg') && cq.includes('pg')) &&
                    !(qf.includes('diploma') && cq.includes('diploma'))
                ) {
                    return false;
                }
            }
            if (!isAll(state.stageFilter?.value) && c.stage !== state.stageFilter.label && c.stage !== state.stageFilter.value) {
                return false;
            }
            if (
                !isAll(state.sourceFilter?.value) &&
                c.source !== state.sourceFilter.label &&
                c.source !== state.sourceFilter.value
            ) {
                return false;
            }
            return true;
        });
    }, [
        useClientAudienceFilter,
        state.campaignLocation,
        state.qualificationFilter,
        state.stageFilter,
        state.sourceFilter,
        state.audienceContacts,
    ]);

    const eligibleContacts = useMemo(
        () => matchingContacts.filter((c) => c.consent === 'Opted In'),
        [matchingContacts]
    );
    const excludedOptedOutCount = matchingContacts.length - eligibleContacts.length;

    const isContactSelected = (contactId: string) => {
        if (useSelectedIdWhitelist) {
            return state.selectedIds.includes(String(contactId));
        }
        return !state.excludedIds.includes(String(contactId));
    };

    const selectedContacts = useMemo(() => {
        if (useSelectedIdWhitelist) {
            const fromMap = state.selectedIds
                .map((id) => state.selectedContactMap[String(id)])
                .filter(Boolean) as AudienceStudentOption[];
            // Merge any visible eligible rows that are selected but not yet in the map
            const seen = new Set(fromMap.map((c) => String(c.id)));
            eligibleContacts.forEach((c) => {
                if (state.selectedIds.includes(String(c.id)) && !seen.has(String(c.id))) {
                    fromMap.push(c);
                    seen.add(String(c.id));
                }
            });
            return fromMap.filter((c) => c.consent === 'Opted In');
        }
        return eligibleContacts.filter((c) => !state.excludedIds.includes(c.id));
    }, [
        useSelectedIdWhitelist,
        state.selectedIds,
        state.selectedContactMap,
        eligibleContacts,
        state.excludedIds,
    ]);

    const audienceStart = (state.audiencePage - 1) * state.audiencePageSize;
    const paginatedAudience = useMemo(() => {
        // Server-paginated contacts.list already returns one page
        if (!useClientAudienceFilter) return matchingContacts;
        return matchingContacts.slice(audienceStart, audienceStart + state.audiencePageSize);
    }, [useClientAudienceFilter, matchingContacts, audienceStart, state.audiencePageSize]);

    const audienceTableTotal = useClientAudienceFilter
        ? matchingContacts.length
        : state.audienceTotal || matchingContacts.length;

    const locationShortLabel = isAllFilterValue(state.campaignLocation?.value)
        ? 'All'
        : state.campaignLocation?.label || 'All';

    const libraryTemplates = useMemo(() => {
        if (state.libraryApiTemplates !== null) {
            return state.libraryApiTemplates;
        }
        const q = String(state.librarySearch || '').trim().toLowerCase();
        if (!q) return availableTemplates;
        return availableTemplates.filter(
            (t) =>
                t.label.toLowerCase().includes(q) ||
                (t.description || '').toLowerCase().includes(q) ||
                (t.tag || t.category || '').toLowerCase().includes(q) ||
                t.body.toLowerCase().includes(q)
        );
    }, [state.libraryApiTemplates, availableTemplates, state.librarySearch]);

    const formatTemplateSample = (tpl: BroadcastTemplateItem) => {
        return String(tpl.body || '')
            .replace(/\{\{\s*1\s*\}\}/g, 'Priya')
            .replace(/\{\{\s*student_name\s*\}\}/gi, 'Priya')
            .replace(/\{\{\s*name\s*\}\}/gi, 'Priya');
    };

    const filteredHistory = useMemo(() => {
        return broadcasts.filter((b) => {
            if (state.historyPeriod === 'today') return b.period === 'today';
            if (state.historyPeriod === 'week') return b.period === 'today' || b.period === 'week';
            if (state.historyPeriod === 'month') return b.period !== 'year';
            if (state.historyPeriod === 'custom' && (state.historyDateFrom || state.historyDateTo)) {
                const rawDate = (b.sentAt || '').split('·')[0].trim();
                const parsed = new Date(rawDate);
                if (!Number.isNaN(parsed.getTime())) {
                    if (state.historyDateFrom && parsed < state.historyDateFrom) return false;
                    if (state.historyDateTo && parsed > state.historyDateTo) return false;
                }
            }
            return true;
        });
    }, [broadcasts, state.historyPeriod, state.historyDateFrom, state.historyDateTo]);

    const historyStart = (state.historyPage - 1) * state.historyPageSize;
    const paginatedHistory = useMemo(() => {
        return filteredHistory.slice(historyStart, historyStart + state.historyPageSize);
    }, [filteredHistory, historyStart, state.historyPageSize]);

    const handleSelectTemplate = (tpl: BroadcastTemplateItem) => {
        setState({
            selectedTemplateId: tpl.id,
            messageHeading: tpl.defaultHeading || tpl.label || '',
            templateBody: tpl.body || '',
        });
    };

    const handleToggleAudienceContact = (contact: AudienceStudentOption) => {
        if (contact.consent !== 'Opted In') return;
        const id = String(contact.id);
        if (useSelectedIdWhitelist) {
            const isSelected = state.selectedIds.includes(id);
            if (isSelected) {
                const nextMap = { ...state.selectedContactMap };
                delete nextMap[id];
                setState({
                    selectedIds: state.selectedIds.filter((x) => x !== id),
                    selectedContactMap: nextMap,
                });
            } else {
                setState({
                    selectedIds: [...state.selectedIds, id],
                    selectedContactMap: { ...state.selectedContactMap, [id]: contact },
                });
            }
            return;
        }
        const isExcluded = state.excludedIds.includes(id);
        setState({
            excludedIds: isExcluded
                ? state.excludedIds.filter((x: string) => x !== id)
                : [...state.excludedIds, id],
        });
    };

    const allEligibleSelected =
        eligibleContacts.length > 0 &&
        eligibleContacts.every((c) => isContactSelected(String(c.id)));
    const someEligibleSelected =
        eligibleContacts.some((c) => isContactSelected(String(c.id))) && !allEligibleSelected;

    const handleSelectAllEligible = () => {
        if (useSelectedIdWhitelist) {
            const nextIds = new Set(state.selectedIds.map(String));
            const nextMap = { ...state.selectedContactMap };
            eligibleContacts.forEach((c) => {
                nextIds.add(String(c.id));
                nextMap[String(c.id)] = c;
            });
            setState({ selectedIds: Array.from(nextIds), selectedContactMap: nextMap });
            return;
        }
        setState({ excludedIds: [] });
    };

    const handleUnselectAllEligible = () => {
        if (useSelectedIdWhitelist) {
            const pageIds = new Set<string>(eligibleContacts.map((c) => String(c.id)));
            const nextMap = { ...state.selectedContactMap };
            pageIds.forEach((id) => {
                delete nextMap[id];
            });
            setState({
                selectedIds: state.selectedIds.filter((id) => !pageIds.has(String(id))),
                selectedContactMap: nextMap,
            });
            return;
        }
        setState({
            excludedIds: eligibleContacts.map((c) => c.id),
        });
    };

    const handleToggleSelectAllEligible = () => {
        if (allEligibleSelected) {
            handleUnselectAllEligible();
        } else {
            handleSelectAllEligible();
        }
    };

    const handleResetAudienceFilters = () => {
        setState({
            campaignLocation: ALL_CITIES_OPTION,
            academicYear: ACADEMIC_YEAR_OPTIONS[0],
            institution: INSTITUTION_OPTIONS[0],
            course: null,
            qualificationFilter: ALL_QUALIFICATION_OPTION,
            stageFilter: ALL_STAGES_OPTION,
            sourceFilter: ALL_SOURCES_OPTION,
            audiencePage: 1,
        });
    };

    const handleSaveDraft = () => {
        const title = String(state.campaignTitle || state.campaignName || '').trim() || 'Untitled Campaign';
        const existingDraft = state.editingDraftId
            ? broadcasts.find((broadcast) => broadcast.id === state.editingDraftId)
            : undefined;
        const draftItem: WhatsAppBroadcastItem = {
            id: state.editingDraftId || `BC-2026-0${broadcasts.length + 2}`,
            title,
            campaignName: state.campaignName,
            location: locationShortLabel,
            audience: `${state.campaignLocation?.label || 'All Cities'} (${selectedContacts.length})`,
            templateName: activeTemplate?.label || 'College Admission Announcement',
            messageBody: renderedMessagePreview,
            attachmentName: activeTemplate?.attachmentName,
            recipientCount: selectedContacts.length,
            deliveredCount: 0,
            readCount: 0,
            status: 'Draft',
            sentAt: existingDraft?.sentAt || '2026-12-07 · 09:30 AM',
            period: existingDraft?.period || 'today',
            createdBy: existingDraft?.createdBy || currentSenderName,
            draftDetails: {
                campaignName: state.campaignName,
                campaignTitle: state.campaignTitle,
                campaignLocation: state.campaignLocation.value,
                academicYear: state.academicYear.value,
                institution: state.institution.value,
                course: state.course?.value || '',
                selectedTemplateId: state.selectedTemplateId,
                messageHeading: state.messageHeading,
                eventDate: state.eventDate,
                venueLocation: state.venueLocation,
                ctaInfo: state.ctaInfo,
                templateBody: state.templateBody,
                qualificationFilter: state.qualificationFilter.value,
                stageFilter: state.stageFilter.value,
                sourceFilter: state.sourceFilter.value,
                excludedIds: state.excludedIds,
                scheduleFuture: state.scheduleFuture,
                scheduleDate: state.scheduleDate,
                scheduleTime: state.scheduleTime,
            },
        };
        if (state.editingDraftId) {
            onUpdateBroadcasts(
                broadcasts.map((broadcast) => (broadcast.id === draftItem.id ? draftItem : broadcast))
            );
            setState({ editingDraftId: null, subTab: 'create', historyPage: 1 });
            Success(`Draft "${title}" updated.`);
            return;
        }
        onCreateBroadcast(draftItem);
        Success(`Draft "${title}" saved.`);
    };

    const handleSendCampaign = async () => {
        const title = String(state.campaignTitle || state.campaignName || '').trim();
        if (!title) return;
        if (!selectedContacts.length) {
            Failure('Select at least one contact to send.');
            return;
        }
        if (!activeTemplate?.id) {
            Failure('Select an approved template before sending.');
            return;
        }

        const isScheduled = Boolean(state.scheduleFuture);
        const nowTime = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();

        try {
            setState({ isSendingCampaign: true });

            if (!isScheduled && onSendCampaignMessages) {
                await onSendCampaignMessages({
                    contacts: selectedContacts,
                    templateId: String(activeTemplate.id),
                    templateName: activeTemplate.label,
                    messageBody: activeTemplate.body || state.templateBody || '',
                    messageHeading: state.messageHeading || activeTemplate.defaultHeading || '',
                });
            }

            const newItem: WhatsAppBroadcastItem = {
                id: state.editingDraftId || `BC-2026-0${broadcasts.length + 2}`,
                title,
                campaignName: state.campaignName,
                location: locationShortLabel,
                audience: `${state.campaignLocation?.label || 'All Cities / Districts'} · ${state.institution?.value === 'All Institutions' ? 'All Institutions' : state.institution?.value
                    }`,
                templateName: activeTemplate?.label || 'College Admission Announcement',
                messageBody: renderedMessagePreview,
                attachmentName: activeTemplate?.attachmentName,
                recipientCount: selectedContacts.length,
                deliveredCount: isScheduled ? 0 : selectedContacts.length,
                readCount: 0,
                status: isScheduled ? 'Scheduled (Demo)' : 'Sent',
                sentAt: isScheduled ? `${state.scheduleDate} · ${state.scheduleTime}` : `Today · ${nowTime}`,
                period: 'today',
                createdBy: currentSenderName,
            };

            if (state.editingDraftId) {
                onUpdateBroadcasts(
                    broadcasts.map((broadcast) => (broadcast.id === newItem.id ? newItem : broadcast))
                );
            } else {
                onCreateBroadcast(newItem);
            }
            setState({
                subTab: 'create',
                wizardStep: 2,
                historyPage: 1,
                scheduleFuture: false,
                editingDraftId: null,
                isSendingCampaign: false,
            });
            Success(
                isScheduled
                    ? `Bulk message "${title}" scheduled for ${selectedContacts.length} recipients.`
                    : `Bulk message "${title}" sent to ${selectedContacts.length} recipients.`
            );
        } catch (error) {
            console.log('Bulk message send error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to send bulk messages.');
            setState({ isSendingCampaign: false });
        }
    };

    const handleDispatchScheduled = (item: WhatsAppBroadcastItem) => {
        const updated = broadcasts.map((b) =>
            b.id === item.id
                ? {
                    ...b,
                    status: 'Sent (Demo)' as const,
                    deliveredCount: b.recipientCount,
                    sentAt: '2026-12-07 · Just now',
                    period: 'today' as const,
                }
                : b
        );
        onUpdateBroadcasts(updated);
        const refreshed = updated.find((b) => b.id === item.id) || null;
        setState({ viewingBroadcast: refreshed, openHistoryMenuId: null });
        Success(`Broadcast "${item.title}" dispatched to ${item.recipientCount} recipients.`);
    };

    const handleDeleteBroadcast = (id: string) => {
        setState({ openHistoryMenuId: null });
        confirmAction({
            title: 'Delete broadcast?',
            text: 'Are you sure you want to remove this broadcast from history?',
            confirmButtonText: 'Yes, Delete',
            onConfirm: () => {
                const updated = broadcasts.filter((b) => b.id !== id);
                onUpdateBroadcasts(updated);
                setState({ viewingBroadcast: null });
                Success('Broadcast removed from history.');
            },
        });
    };

    const handleEditBroadcast = (row: WhatsAppBroadcastItem) => {
        const details = row.draftDetails;
        const matchedLoc = LOCATION_OPTIONS.find(
            (location) =>
                location.value === (details?.campaignLocation || row.location) ||
                location.label === (details?.campaignLocation || row.location) ||
                (row.location === 'All' && location.value === 'All Cities / Districts')
        );
        const matchedTpl = templates.find((t) => t.label === row.templateName);
        setState({
            subTab: 'create',
            wizardStep: 2,
            editingDraftId: row.status === 'Draft' ? row.id : null,
            campaignName: details?.campaignName || row.campaignName || row.title,
            campaignTitle: details?.campaignTitle || row.title,
            campaignLocation: matchedLoc || LOCATION_OPTIONS[0],
            academicYear:
                ACADEMIC_YEAR_OPTIONS.find((option) => option.value === details?.academicYear) ||
                ACADEMIC_YEAR_OPTIONS[0],
            institution:
                INSTITUTION_OPTIONS.find((option) => option.value === details?.institution) ||
                INSTITUTION_OPTIONS[0],
            course: null,
            selectedTemplateId: details?.selectedTemplateId || matchedTpl?.id || state.selectedTemplateId,
            messageHeading: details?.messageHeading || matchedTpl?.defaultHeading || state.messageHeading,
            eventDate: details?.eventDate || matchedTpl?.defaultEventDate || state.eventDate,
            venueLocation: details?.venueLocation || matchedTpl?.defaultVenue || state.venueLocation,
            ctaInfo: details?.ctaInfo || matchedTpl?.defaultCta || state.ctaInfo,
            templateBody: details?.templateBody || row.messageBody || matchedTpl?.body || state.templateBody,
            qualificationFilter:
                QUALIFICATION_OPTIONS.find((option) => option.value === details?.qualificationFilter) ||
                QUALIFICATION_OPTIONS[0],
            stageFilter:
                STAGE_OPTIONS.find((option) => option.value === details?.stageFilter) || STAGE_OPTIONS[0],
            sourceFilter:
                SOURCE_OPTIONS.find((option) => option.value === details?.sourceFilter) || SOURCE_OPTIONS[0],
            excludedIds: details?.excludedIds || [],
            scheduleFuture: details?.scheduleFuture || false,
            scheduleDate: details?.scheduleDate || state.scheduleDate,
            scheduleTime: details?.scheduleTime || state.scheduleTime,
            audiencePage: 1,
            openHistoryMenuId: null,
        });
    };

    const audienceColumns: DataTableColumn<AudienceStudentOption>[] = [
        {
            accessor: 'include',
            title: (
                <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0"
                    checked={allEligibleSelected}
                    ref={(el) => {
                        if (el) el.indeterminate = someEligibleSelected;
                    }}
                    disabled={eligibleContacts.length === 0}
                    onChange={handleToggleSelectAllEligible}
                    aria-label="Select all eligible students"
                    title={allEligibleSelected ? 'Unselect all' : 'Select all'}
                />
            ),
            cellsClassName: '!overflow-visible',
            render: (row) => {
                const isOptedIn = row.consent === 'Opted In';
                const checked = isOptedIn && isContactSelected(String(row.id));
                return (
                    <input
                        type="checkbox"
                        className="h-4 w-4 shrink-0"
                        checked={checked}
                        disabled={!isOptedIn}
                        onChange={() => handleToggleAudienceContact(row)}
                        aria-label={`Include ${row.studentName}`}
                    />
                );
            },
        },
        {
            accessor: 'studentName',
            title: 'Student Name',
            render: (row) => (
                <span className="block max-w-full truncate text-[13px] font-semibold text-primary">
                    {row.studentName}
                </span>
            ),
        },
        {
            accessor: 'mobile',
            title: 'Mobile Number',
            render: (row) => <span className="chat-sub-text text-primary">{row.mobile}</span>,
        },
        {
            accessor: 'city',
            title: 'City',
            render: (row) => <span className="chat-sub-text">{row.city}</span>,
        },
        {
            accessor: 'course',
            title: 'Course Interest',
            render: (row) => (
                <span className={row.course === 'Course not collected' ? 'chat-meta' : 'chat-sub-text'}>
                    {row.course}
                </span>
            ),
        },
        {
            accessor: 'stage',
            title: 'Stage',
            render: (row) => <span className="lead-source-badge">{row.stage}</span>,
        },
        {
            accessor: 'consent',
            title: 'Consent',
            render: (row) => (
                <span
                    className={
                        row.consent === 'Opted In'
                            ? 'chat-accent'
                            : 'body-sub-text font-semibold text-[#dc2626]'
                    }
                >
                    {row.consent}
                </span>
            ),
        },
    ];

    const recipientPreviewColumns: DataTableColumn<AudienceStudentOption>[] = [
        {
            accessor: 'studentName',
            title: 'Student Name',
            render: (row) => (
                <span className="block max-w-full truncate text-[13px] font-semibold text-primary">
                    {row.studentName}
                </span>
            ),
        },
        {
            accessor: 'mobile',
            title: 'Mobile Number',
            render: (row) => <span className="chat-sub-text text-primary">{row.mobile}</span>,
        },
        {
            accessor: 'city',
            title: 'City',
            render: (row) => <span className="chat-sub-text">{row.city}</span>,
        },
        {
            accessor: 'course',
            title: 'Course',
            render: (row) => (
                <span className="chat-sub-text">
                    {row.course === 'Course not collected' ? 'Not collected' : row.course}
                </span>
            ),
        },
        {
            accessor: 'recordNumber',
            title: 'Record Number',
            textAlignment: 'right',
            render: (row) => (
                <span className="text-primary font-semibold">Record No. {row.recordNumber}</span>
            ),
        },
    ];

    const statusBadgeClass = (status: WhatsAppBroadcastItem['status']) => {
        if (status.startsWith('Sent')) return 'badge-soft-green';
        if (status.startsWith('Scheduled')) return 'badge-stage-warning badge-stage-warning--compact';
        return 'lead-source-badge';
    };

    const historyColumns: DataTableColumn<WhatsAppBroadcastItem>[] = [
        {
            accessor: 'campaignName',
            title: 'Campaign Name',
            render: (row) => (
                <div>
                    <div className="text-primary font-semibold">{row.campaignName || row.title}</div>
                    <div className="chat-sub-text mt-0.5">{row.title}</div>
                </div>
            ),
        },
        {
            accessor: 'location',
            title: 'Location',
            render: (row) => (
                <div className="inline-flex items-center gap-1.5 chat-sub-text text-primary">
                    <MapPin className="w-3.5 h-3.5 text-muted shrink-0" />
                    <span>{row.location || 'All'}</span>
                </div>
            ),
        },
        {
            accessor: 'templateName',
            title: 'Template',
            render: (row) => <span className="chat-sub-text text-primary">{row.templateName}</span>,
        },
        {
            accessor: 'recipientCount',
            title: 'Recipients',
            textAlignment: 'right',
            render: (row) => <span className="chat-accent">{row.recipientCount}</span>,
        },
        {
            accessor: 'sentAt',
            title: 'Created Date',
            render: (row) => <span className="chat-sub-text">{formatDisplayDate(row.sentAt)}</span>,
        },
        {
            accessor: 'status',
            title: 'Status',
            render: (row) => <span className={statusBadgeClass(row.status)}>{row.status}</span>,
        },
        {
            accessor: 'actions',
            title: 'Actions',
            textAlignment: 'right',
            render: (row) => {
                const isMenuOpen = state.openHistoryMenuId === row.id;
                const isDraft = row.status === 'Draft';
                const isSent = row.status.startsWith('Sent');
                return (
                    <div
                        className="relative flex items-center justify-end gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setState({ viewingBroadcast: row })}
                            className="btn-sm-outline"
                        >
                            <Eye />
                            <span>View Details</span>
                        </button>

                        {isDraft && (
                            <button
                                type="button"
                                onClick={() => handleEditBroadcast(row)}
                                className="btn-sm-green"
                            >
                                <Edit />
                                <span>Edit</span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                setState({ openHistoryMenuId: isMenuOpen ? null : row.id });
                            }}
                            className="btn-icon"
                            aria-label={`More actions for ${row.title}`}
                        >
                            <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                            <div className="row-actions-menu">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setState({ viewingBroadcast: row, openHistoryMenuId: null })
                                    }
                                    className="btn-menu-item"
                                >
                                    <Eye />
                                    <span>View Details</span>
                                </button>
                                {!isSent && (
                                    <button
                                        type="button"
                                        onClick={() => handleDispatchScheduled(row)}
                                        className="btn-menu-item"
                                    >
                                        <Send />
                                        <span>Send Now</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleEditBroadcast(row)}
                                    className="btn-menu-item"
                                >
                                    <Copy />
                                    <span>{isDraft ? 'Resume Editing' : 'Duplicate Campaign'}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteBroadcast(row.id)}
                                    className="btn-menu-item text-[#dc2626]"
                                >
                                    <Trash2 />
                                    <span>Delete</span>
                                </button>
                            </div>
                        )}
                    </div>
                );
            },
        },
    ];

    return (
        <div className="space-y-4">
            {/* ── Top Sub-Tabs: Create Broadcast | Template Library 7 | Broadcast History 5 ── */}
            <div>
                <div className="contacts-category-tabs" role="tablist" aria-label="Bulk message sections">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={state.subTab === 'create'}
                        onClick={() => setState({ subTab: 'create', editingDraftId: null })}
                        className={`contacts-category-tab ${state.subTab === 'create' ? 'is-active' : ''}`}
                    >
                        <span>{state.editingDraftId ? 'Edit Draft Bulk Message' : 'Create Bulk Message'}</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={state.subTab === 'templates'}
                        onClick={() => setState({ subTab: 'templates' })}
                        className={`contacts-category-tab ${state.subTab === 'templates' ? 'is-active' : ''}`}
                    >
                        <span>Template Library</span>
                        <span className="contacts-category-tab__count">{libraryTemplates.length}</span>
                    </button>
                    {/* Broadcast History tab (hidden)
                    <button
                        type="button"
                        role="tab"
                        aria-selected={state.subTab === 'history'}
                        onClick={() => setState({ subTab: 'history' })}
                        className={`contacts-category-tab ${state.subTab === 'history' ? 'is-active' : ''}`}
                    >
                        <span>Broadcast History</span>
                        <span className="contacts-category-tab__count">{broadcasts.length}</span>
                    </button>
                    */}
                </div>
            </div>

            {state.subTab === 'create' ? (
                <>
                    {/* ── 4-Step Horizontal Stepper ─────────────────────────── */}
                    <div className="overview-panel-2 bulk-stepper">
                        {BROADCAST_STEPS.map(({ step, label }) => {
                            const isActive = state.wizardStep === step;
                            const isDone = state.wizardStep > step;
                            return (
                                <button
                                    key={step}
                                    type="button"
                                    onClick={() => setState({ wizardStep: step })}
                                    className={`bulk-stepper__item ${isActive ? 'is-active' : ''} ${isDone ? 'is-done' : ''
                                        }`}
                                >
                                    <span className="bulk-stepper__num">
                                        {isDone ? <Check className="w-3.5 h-3.5" /> : step}
                                    </span>
                                    <span>{label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* ── STEP 1: Campaign Details & Location Targeting (hidden) ──
                    {state.wizardStep === 1 && (
                        <div className="overview-panel max-w-4xl space-y-5">
                            ... Campaign Details step commented out ...
                        </div>
                    )}
                    */}

                    {/* ── STEP 2: Select Approved Template & Customize Permitted Fields ── */}
                    {state.wizardStep === 2 && (
                        <div className="overview-panel space-y-5">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h2 className="section-title m-0">
                                        2. Select Approved Template &amp; Customize Permitted Fields
                                    </h2>
                                    <p className="section-sub-title m-0">
                                        Production WhatsApp bulk messages must follow approved Meta WhatsApp Business
                                        API template structure
                                    </p>
                                </div>
                                <span className="chat-accent whitespace-nowrap">
                                    Location: {locationShortLabel}
                                </span>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                                {/* Left Template Picker List */}
                                <div className="lg:col-span-5 space-y-3">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                        <div className="min-w-0 flex-1">
                                            <TextInput
                                                value={state.templateSearch}
                                                onChange={(val: string) => setState({ templateSearch: val })}
                                                placeholder="Filter approved templates..."
                                                icon={<Search />}
                                            />
                                        </div>
                                        <div className="w-full sm:w-44 shrink-0">
                                            <CustomSelect
                                                options={TEMPLATE_ATTACHMENT_FILTER_OPTIONS}
                                                value={state.step2AttachmentType}
                                                onChange={(opt) =>
                                                    setState({
                                                        step2AttachmentType:
                                                            opt || TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
                                                    })
                                                }
                                                placeholder="All"
                                                isClearable={false}
                                                isSearchable={false}
                                                bgColor="#f7f9f7"
                                            />
                                        </div>
                                    </div>

                                    <div className="max-h-[430px] overflow-y-auto space-y-2.5 pr-1">
                                        {state.isLoadingStep2Templates ? (
                                            <div className="rounded-lg border border-[#e5e7eb] p-6 text-center chat-meta dark:border-[#1f2937]">
                                                Loading approved templates...
                                            </div>
                                        ) : filteredTemplates.length === 0 ? (
                                            <div className="rounded-lg border border-[#e5e7eb] p-6 text-center chat-meta dark:border-[#1f2937]">
                                                {state.templateSearch.trim()
                                                    ? `No templates found matching "${state.templateSearch.trim()}".`
                                                    : 'No templates found for the selected filter.'}
                                            </div>
                                        ) : (
                                            filteredTemplates.map((tpl) => {
                                                const isSelected = activeTemplate?.id === tpl.id;
                                                return (
                                                    <button
                                                        key={tpl.id}
                                                        type="button"
                                                        onClick={() => handleSelectTemplate(tpl)}
                                                        className={`option-card w-full min-w-0 overflow-hidden ${isSelected ? 'is-selected' : ''
                                                            }`}
                                                    >
                                                        <div className="flex w-full min-w-0 flex-col gap-1.5 text-left">
                                                            <div className="flex w-full min-w-0 items-center gap-2">
                                                                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold leading-5 text-primary">
                                                                    {tpl.label}
                                                                </span>
                                                                <span className="badge-soft-green max-w-[38%] shrink-0 truncate !px-2.5 !py-0.5 !text-[12px]">
                                                                    {tpl.category}
                                                                </span>
                                                            </div>
                                                            {tpl.description && (
                                                                <p className="m-0 text-[13px] leading-5 text-secondary">
                                                                    {tpl.description}
                                                                </p>
                                                            )}
                                                            <p className="m-0 line-clamp-2 text-[12px] leading-5 text-muted">
                                                                {formatWhatsAppMarkdown(tpl.body)}
                                                            </p>
                                                        </div>
                                                    </button>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>

                                {/* Right: Heading + Live Preview (template body is read-only) */}
                                <div className="lg:col-span-7 flex min-h-0 flex-col space-y-3.5 lg:h-[calc(100vh-260px)] lg:overflow-y-auto">
                                    <TextInput
                                        title="Message Title / Heading"
                                        value={state.messageHeading}
                                        onChange={(val: string) => setState({ messageHeading: val })}
                                        placeholder="Selected template title"
                                        disabled={true}

                                    />

                                    <div className="preview-callout space-y-2.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="chat-accent">
                                                Live WhatsApp Preview (Santhosh Natarajan)
                                            </span>
                                            <span className="chat-accent">
                                                WhatsApp Business Template Format
                                            </span>
                                        </div>
                                        {state.messageHeading ? (
                                            <div className="text-[13px] leading-5 font-semibold text-primary">
                                                {formatWhatsAppMarkdown(state.messageHeading)}
                                            </div>
                                        ) : null}
                                        <p className="m-0 chat-message-text whitespace-pre-line">
                                            {formatWhatsAppMarkdown(renderedMessagePreview)}
                                        </p>
                                        {renderTemplateMediaPreview(activeTemplate)}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#f3f4f6] dark:border-[#1f2937]">
                                {/* Campaign Details step hidden — no back to step 1
                                <button
                                    type="button"
                                    onClick={() => setState({ wizardStep: 1 })}
                                    className="btn-modal-outline"
                                >
                                    <ArrowLeft />
                                    <span>Back: Campaign Details</span>
                                </button>
                                */}
                                <div />

                                <div className="flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={handleSaveDraft}
                                        className="btn-modal-outline"
                                    >
                                        <Save />
                                        <span>Save Draft</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setState({ wizardStep: 3 })}
                                        className="btn-action-solid rounded-md"
                                    >
                                        <span>Next: Select Audience</span>
                                        <ArrowRight />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ── STEP 3: Select Target Student Audience ─────────────── */}
                    {state.wizardStep === 3 && (
                        <div className="space-y-4">
                            {/* 7-Filter Panel */}
                            <div className="overview-panel space-y-4">
                                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                    <div>
                                        <h2 className="section-title m-0">
                                            3. Select Target Student Audience
                                        </h2>
                                        <p className="section-sub-title m-0">
                                            Showing{' '}
                                            {locationShortLabel === 'All'
                                                ? 'all locations'
                                                : locationShortLabel}{' '}
                                            — refine filters below if needed
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleResetAudienceFilters}
                                        className="contacts-filters__clear"
                                    >
                                        Reset Filters
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    <CustomSelect
                                        options={state.cityOptions}
                                        value={state.campaignLocation}
                                        onChange={(opt) =>
                                            setState({
                                                campaignLocation: opt?.value === 'All Cities' ? ALL_CITIES_OPTION : opt,
                                                audiencePage: 1,
                                            })
                                        }
                                        placeholder="All Cities / Districts"
                                        isSearchable
                                        isClearable={false}
                                        loadMore={loadMoreCityList}
                                    />
                                    <CustomSelect
                                        options={state.qualificationOptions}
                                        value={state.qualificationFilter}
                                        onChange={(opt) =>
                                            setState({
                                                qualificationFilter:
                                                    opt?.value === 'All Qualifications'
                                                        ? ALL_QUALIFICATION_OPTION
                                                        : opt,
                                                audiencePage: 1,
                                            })
                                        }
                                        placeholder="All Qualifications (UG / PG / Diploma)"
                                        isSearchable
                                        isClearable={false}
                                        loadMore={loadMoreQualificationList}
                                    />
                                    <CustomSelect
                                        options={state.stageOptions}
                                        value={state.stageFilter}
                                        onChange={(opt) =>
                                            setState({
                                                stageFilter:
                                                    opt?.value === 'All Stages' ? ALL_STAGES_OPTION : opt,
                                                audiencePage: 1,
                                            })
                                        }
                                        placeholder="All Admission Stages"
                                        isSearchable
                                        isClearable={false}
                                        loadMore={loadMoreStageList}
                                    />
                                    <CustomSelect
                                        options={state.sourceOptions}
                                        value={state.sourceFilter}
                                        onChange={(opt) =>
                                            setState({
                                                sourceFilter:
                                                    opt?.value === 'All Lead Sources' ? ALL_SOURCES_OPTION : opt,
                                                audiencePage: 1,
                                            })
                                        }
                                        placeholder="All Lead Sources"
                                        isSearchable
                                        isClearable={false}
                                        loadMore={loadMoreSourceList}
                                    />
                                </div>

                                {(!isAllFilterValue(state.campaignLocation?.value) ||
                                    !isAllFilterValue(state.qualificationFilter?.value) ||
                                    !isAllFilterValue(state.stageFilter?.value) ||
                                    !isAllFilterValue(state.sourceFilter?.value)) && (
                                        <div className="contacts-filters__active mt-3">
                                            <span className="contacts-filters__active-label">Active filters:</span>
                                            {!isAllFilterValue(state.campaignLocation?.value) && (
                                                <span className="filter-chip">
                                                    City: {state.campaignLocation?.label}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setState({
                                                                campaignLocation: ALL_CITIES_OPTION,
                                                                audiencePage: 1,
                                                            })
                                                        }
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </span>
                                            )}
                                            {!isAllFilterValue(state.qualificationFilter?.value) && (
                                                <span className="filter-chip">
                                                    Qualification: {state.qualificationFilter?.label}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setState({
                                                                qualificationFilter: ALL_QUALIFICATION_OPTION,
                                                                audiencePage: 1,
                                                            })
                                                        }
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </span>
                                            )}
                                            {!isAllFilterValue(state.stageFilter?.value) && (
                                                <span className="filter-chip">
                                                    Stage: {state.stageFilter?.label}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setState({
                                                                stageFilter: ALL_STAGES_OPTION,
                                                                audiencePage: 1,
                                                            })
                                                        }
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </span>
                                            )}
                                            {!isAllFilterValue(state.sourceFilter?.value) && (
                                                <span className="filter-chip">
                                                    Source: {state.sourceFilter?.label}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setState({
                                                                sourceFilter: ALL_SOURCES_OPTION,
                                                                audiencePage: 1,
                                                            })
                                                        }
                                                    >
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                className="contacts-filters__clear"
                                                onClick={handleResetAudienceFilters}
                                            >
                                                Clear all
                                            </button>
                                        </div>
                                    )}
                            </div>

                            {/* 4 Stat Cards */}
                            <div className="stat-grid">
                                <div className="stat-card">
                                    <span className="stat-card-title is-muted">Matching Contacts</span>
                                    <div className="stat-card-value is-compact">{audienceTableTotal}</div>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-card-title is-muted">Eligible Recipients</span>
                                    <div className="stat-card-value is-compact is-success">
                                        {eligibleContacts.length}
                                    </div>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-card-title is-muted">Excluded / Opted-out</span>
                                    <div className="stat-card-value is-compact is-danger">
                                        {excludedOptedOutCount}
                                    </div>
                                </div>
                                <div className="stat-card">
                                    <span className="stat-card-title is-muted">Selected Recipients</span>
                                    <div className="stat-card-value is-compact">{selectedContacts.length}</div>
                                </div>
                            </div>

                            {/* Matching Student List DataTable */}
                            <div className="overview-panel contacts-data-table-wrap">
                                <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                                    <div>
                                        <div className="section-title m-0">
                                            Matching Student List ({audienceTableTotal})
                                        </div>
                                        <div className="section-sub-title !pt-0.5">
                                            {state.academicYear?.value} · Location: {locationShortLabel}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={handleSelectAllEligible}
                                            disabled={eligibleContacts.length === 0 || allEligibleSelected}
                                            className="contacts-filters__clear disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Select All
                                        </button>
                                        <span className="chat-meta">|</span>
                                        <button
                                            type="button"
                                            onClick={handleUnselectAllEligible}
                                            disabled={eligibleContacts.length === 0 || !someEligibleSelected && !allEligibleSelected}
                                            className="border-0 bg-transparent p-0 chat-sub-text cursor-pointer hover:underline disabled:opacity-40 disabled:cursor-not-allowed disabled:no-underline"
                                        >
                                            Unselect All
                                        </button>
                                    </div>
                                </div>

                                <DataTable
                                    className="contacts-data-table table-responsive no-rounded"
                                    minHeight={240}
                                    records={paginatedAudience}
                                    columns={audienceColumns}
                                    withBorder={false}
                                    highlightOnHover
                                    noRecordsText={
                                        state.isLoadingAudience
                                            ? 'Loading contacts...'
                                            : 'No matching students for selected filters.'
                                    }
                                />

                                <div className="contacts-data-table-footer">
                                    <Pagination
                                        totalPage={audienceTableTotal || 1}
                                        pageSize={state.audiencePageSize}
                                        currentPages={state.audiencePage}
                                        activeNumber={(page: number) => setState({ audiencePage: page })}
                                        infoLabel="contacts"
                                        showInfo
                                        leftExtra={
                                            <div className="pagination__rows">
                                                <span className="pagination__rows-label">Rows:</span>
                                                <div className="pagination__rows-select">
                                                    <CustomSelect
                                                        options={[10, 20, 50].map((n) => ({
                                                            value: String(n),
                                                            label: String(n),
                                                        }))}
                                                        value={{
                                                            value: String(state.audiencePageSize),
                                                            label: String(state.audiencePageSize),
                                                        }}
                                                        onChange={(opt) =>
                                                            setState({
                                                                audiencePageSize: Number(opt?.value || 10),
                                                                audiencePage: 1,
                                                            })
                                                        }
                                                        isClearable={false}
                                                        isSearchable={false}
                                                        bgColor="#ffffff"
                                                        compact
                                                    />
                                                </div>
                                            </div>
                                        }
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setState({ wizardStep: 2 })}
                                    className="btn-modal-outline"
                                >
                                    <ArrowLeft />
                                    <span>Back: Select Template</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setState({ wizardStep: 4 })}
                                    disabled={selectedContacts.length === 0}
                                    className="btn-action-solid rounded-md"
                                >
                                    <span>Review &amp; Send ({selectedContacts.length} Recipients)</span>
                                    <ArrowRight />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ── STEP 4: Review & Send Campaign ────────────────────── */}
                    {state.wizardStep === 4 && (
                        <div className="overview-panel space-y-5">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div className="flex items-start gap-2.5">
                                    <CheckCircle2 className="w-5 h-5 text-green shrink-0 mt-0.5" />
                                    <div>
                                        <h2 className="section-title m-0">4. Review &amp; Send Bulk Message</h2>
                                        <p className="section-sub-title m-0">
                                            Verify bulk message details, message preview, target location, and
                                            recipients
                                        </p>
                                    </div>
                                </div>

                                <span className="chat-accent whitespace-nowrap">
                                    {selectedContacts.length} Eligible Recipients
                                </span>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                {/* Campaign Details summary (hidden)
                                <div className="sub-panel space-y-2">
                                    <div className="chat-sub-text">
                                        Campaign Name:{' '}
                                        <span className="chat-strong">{state.campaignName}</span>
                                    </div>
                                    <div className="chat-sub-text">
                                        Campaign Title:{' '}
                                        <span className="chat-strong">{state.campaignTitle}</span>
                                    </div>
                                    <div className="chat-sub-text">
                                        Target Location:{' '}
                                        <span className="chat-strong">{locationShortLabel}</span>
                                    </div>
                                    <div className="chat-sub-text">
                                        Selected Template:{' '}
                                        <span className="chat-strong">{activeTemplate?.label}</span>
                                    </div>
                                    <div className="chat-sub-text">
                                        Eligible / Selected:{' '}
                                        <span className="chat-accent">
                                            {selectedContacts.length} of {eligibleContacts.length} (
                                            {excludedOptedOutCount} excluded)
                                        </span>
                                    </div>
                                </div>
                                */}

                                <div className="preview-callout space-y-2.5 lg:col-span-2">
                                    <div className="chat-accent">Message Preview</div>
                                    <p className="m-0 chat-message-text whitespace-pre-line">
                                        {formatWhatsAppMarkdown(renderedMessagePreview)}
                                    </p>
                                    {renderTemplateMediaPreview(activeTemplate)}
                                </div>
                            </div>

                            {/* Selected Contact List */}
                            <div className="overview-panel contacts-data-table-wrap">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f3f4f6] px-5 py-3.5 dark:border-[#1f2937]">
                                    <div>
                                        <div className="section-title m-0">
                                            Selected Contacts ({selectedContacts.length})
                                        </div>
                                        <div className="section-sub-title !pt-0.5">
                                            These recipients will receive the bulk message
                                        </div>
                                    </div>
                                </div>
                                <div className="max-h-80 overflow-y-auto">
                                    <DataTable
                                        className="contacts-data-table table-responsive"
                                        minHeight={240}
                                        records={selectedContacts}
                                        columns={recipientPreviewColumns}
                                        withBorder={false}
                                        highlightOnHover
                                        noRecordsText="No data found"
                                    />
                                </div>
                            </div>

                            {/* Optional Schedule Bar */}
                            {/* <div className="rounded-lg border border-[#e5e7eb] bg-white px-4 py-3 space-y-3 dark:border-[#374151] dark:bg-[#0e1726]">
                                <label className="flex items-center gap-2.5 cursor-pointer m-0">
                                    <input
                                        type="checkbox"
                                        checked={state.scheduleFuture}
                                        onChange={(e) => setState({ scheduleFuture: e.target.checked })}
                                    />
                                    <span className="chat-title">
                                        Optional: Schedule campaign for a future date &amp; time
                                    </span>
                                </label>

                                {state.scheduleFuture && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                        <TextInput
                                            title="Schedule Date"
                                            type="date"
                                            value={state.scheduleDate}
                                            onChange={(val: string) => setState({ scheduleDate: val })}
                                        />
                                        <TextInput
                                            title="Schedule Time"
                                            type="time"
                                            value={state.scheduleTime}
                                            onChange={(val: string) => setState({ scheduleTime: val })}
                                        />
                                    </div>
                                )}
                            </div> */}

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f3f4f6] dark:border-[#1f2937]">
                                <button
                                    type="button"
                                    onClick={() => setState({ wizardStep: 3 })}
                                    className="btn-modal-outline"
                                    disabled={state.isSendingCampaign}
                                >
                                    <ArrowLeft />
                                    <span>Back to Audience</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleSendCampaign}
                                    disabled={state.isSendingCampaign || selectedContacts.length === 0}
                                    className="btn-action-solid rounded-md disabled:opacity-60"
                                >
                                    <Send />
                                    <span>
                                        {state.isSendingCampaign
                                            ? `Sending (${selectedContacts.length})...`
                                            : state.scheduleFuture
                                                ? 'Schedule Bulk Message'
                                                : `Send Bulk Message (${selectedContacts.length})`}
                                    </span>
                                </button>
                            </div>
                        </div>
                    )}
                </>
            ) : state.subTab === 'templates' ? (
                /* ── TEMPLATE LIBRARY (7 Approved Templates Grid) ───────────── */
                <div className="space-y-4">
                    <div className="overview-panel flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="section-title m-0">Approved WhatsApp Template Library</h2>
                            <p className="section-sub-title m-0">
                                Pre-approved institution templates synced with Masters · Select a template
                                to start building a bulk message
                            </p>
                        </div>

                        <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center shrink-0">
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.librarySearch}
                                    onChange={(val: string) => setState({ librarySearch: val })}
                                    placeholder="Search template name or purpose..."
                                    icon={<Search />}
                                />
                            </div>
                            <div className="w-full sm:w-48">
                                <CustomSelect
                                    options={LIBRARY_ATTACHMENT_FILTER_OPTIONS}
                                    value={state.libraryAttachmentType}
                                    onChange={(opt) =>
                                        setState({
                                            libraryAttachmentType:
                                                opt || LIBRARY_ATTACHMENT_FILTER_OPTIONS[0],
                                        })
                                    }
                                    placeholder="All"
                                    isClearable={false}
                                    isSearchable={false}
                                    bgColor="#f7f9f7"
                                />
                            </div>
                        </div>
                    </div>

                    {state.isLoadingLibraryTemplates ? (
                        <div className="overview-panel p-8 text-center chat-meta">
                            Loading approved templates...
                        </div>
                    ) : libraryTemplates.length === 0 ? (
                        <div className="overview-panel p-8 text-center chat-meta">
                            {state.librarySearch.trim()
                                ? `No templates found matching "${state.librarySearch.trim()}".`
                                : 'No templates found for the selected filter.'}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {libraryTemplates.map((tpl) => (
                                <div
                                    key={tpl.id}
                                    className="overview-panel flex flex-col justify-between gap-3"
                                >
                                    <div className="min-w-0 space-y-2">
                                        <div className="flex w-full min-w-0 items-center gap-2">
                                            <h3 className="m-0 min-w-0 flex-1 truncate text-[14px] font-semibold leading-5 text-primary">
                                                {tpl.label}
                                            </h3>
                                            <span className="badge-soft-green inline-flex max-w-[38%] shrink-0 items-center gap-1 truncate !px-2.5 !py-0.5 !text-[12px]">
                                                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                                                <span className="truncate">{tpl.category}</span>
                                            </span>
                                        </div>

                                        {tpl.description && (
                                            <p className="m-0 text-[13px] leading-5 text-secondary">
                                                Purpose: {tpl.description}
                                            </p>
                                        )}

                                        <div className="sub-panel space-y-2.5">
                                            <p className="m-0 chat-sub-text whitespace-pre-line text-primary line-clamp-5">
                                                {formatWhatsAppMarkdown(formatTemplateSample(tpl))}
                                            </p>
                                            {renderTemplateMediaPreview(tpl, true)}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => setState({ viewingLibraryTemplate: tpl })}
                                            className="btn-sm-outline"
                                        >
                                            <Eye className="h-3.5 w-3.5" />
                                            <span>View</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                handleSelectTemplate(tpl);
                                                setState({ subTab: 'create', wizardStep: 2 });
                                            }}
                                            className="btn-sm-solid"
                                        >
                                            <span>Select Template</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            ) : null}

            {/* Broadcast History tab content hidden */}
            {false && (
                <div
                    className={`overview-panel contacts-data-table-wrap ${state.openHistoryMenuId ? 'is-menu-open' : ''
                        }`}
                >
                    <div className="px-5 py-3.5 border-b border-[#f3f4f6] flex flex-wrap items-center justify-between gap-3 dark:border-[#1f2937]">
                        <div className="flex flex-wrap items-center gap-3">
                            <h2 className="m-0 detail-section-title">
                                Broadcast History ({filteredHistory.length})
                            </h2>

                            <div className="contacts-period">
                                {(
                                    [
                                        { id: 'all', label: 'All' },
                                        { id: 'today', label: 'Today' },
                                        { id: 'week', label: 'This Week' },
                                        { id: 'month', label: 'This Month' },
                                        { id: 'year', label: 'This Year' },
                                    ] as const
                                ).map((periodItem) => (
                                    <button
                                        key={periodItem.id}
                                        type="button"
                                        onClick={() =>
                                            setState({ historyPeriod: periodItem.id, historyPage: 1 })
                                        }
                                        className={`contacts-period__btn ${state.historyPeriod === periodItem.id ? 'is-active' : ''
                                            }`}
                                    >
                                        {periodItem.label}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => {
                                        const today = new Date();
                                        setState({
                                            historyPeriod: 'custom',
                                            historyDateFrom: state.historyDateFrom || today,
                                            historyDateTo: state.historyDateTo || today,
                                            historyPage: 1,
                                        });
                                    }}
                                    className={`contacts-period__btn ${state.historyPeriod === 'custom' ? 'is-active' : ''
                                        }`}
                                >
                                    <Calendar />
                                    <span>Custom</span>
                                </button>
                            </div>

                            {state.historyPeriod === 'custom' && (
                                <div className="contacts-custom-range">
                                    <CustomeDatePicker
                                        value={state.historyDateFrom}
                                        onChange={(date: Date | null) =>
                                            setState({ historyDateFrom: date, historyPage: 1 })
                                        }
                                        showTimeSelect={false}
                                        dateFormat="dd/MM/yyyy"
                                        placeholder="From date"
                                        className="btn-date"
                                    />
                                    <span className="contacts-custom-range__sep">to</span>
                                    <CustomeDatePicker
                                        value={state.historyDateTo}
                                        onChange={(date: Date | null) =>
                                            setState({ historyDateTo: date, historyPage: 1 })
                                        }
                                        showTimeSelect={false}
                                        dateFormat="dd/MM/yyyy"
                                        placeholder="To date"
                                        className="btn-date"
                                    />
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setState({ subTab: 'create', wizardStep: 2, editingDraftId: null })}
                            className="btn-action-solid rounded-md"
                        >
                            <span>Create Broadcast</span>
                        </button>
                    </div>

                    {state.historyPeriod !== 'all' && (
                        <div className="px-5 py-2.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                            <div className="contacts-filters__active !border-t-0 !pt-0">
                                <span className="contacts-filters__active-label">Active filters:</span>
                                <span className="filter-chip">
                                    {state.historyPeriod === 'custom'
                                        ? `Custom: ${state.historyDateFrom
                                            ? state.historyDateFrom.toLocaleDateString('en-GB')
                                            : '…'
                                        } – ${state.historyDateTo
                                            ? state.historyDateTo.toLocaleDateString('en-GB')
                                            : '…'
                                        }`
                                        : `Period: ${state.historyPeriod === 'today'
                                            ? 'Today'
                                            : state.historyPeriod === 'week'
                                                ? 'This Week'
                                                : state.historyPeriod === 'month'
                                                    ? 'This Month'
                                                    : 'This Year'
                                        }`}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                historyPeriod: 'all',
                                                historyDateFrom: null,
                                                historyDateTo: null,
                                                historyPage: 1,
                                            })
                                        }
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                                <button
                                    type="button"
                                    className="contacts-filters__clear"
                                    onClick={() =>
                                        setState({
                                            historyPeriod: 'all',
                                            historyDateFrom: null,
                                            historyDateTo: null,
                                            historyPage: 1,
                                        })
                                    }
                                >
                                    Clear all
                                </button>
                            </div>
                        </div>
                    )}

                    <DataTable
                        className="contacts-data-table table-responsive  no-rounded"
                        minHeight={240}
                        records={paginatedHistory}
                        columns={historyColumns}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No data found"
                        onRowClick={(row: any) =>
                            setState({ viewingBroadcast: (row?.record || row) as WhatsAppBroadcastItem })
                        }
                    />

                    <div className="contacts-data-table-footer">
                        <Pagination
                            totalPage={filteredHistory.length}
                            pageSize={state.historyPageSize}
                            currentPages={state.historyPage}
                            activeNumber={(page: number) => setState({ historyPage: page })}
                            infoLabel="broadcasts"
                            showInfo
                            leftExtra={
                                <div className="pagination__rows">
                                    <span className="pagination__rows-label">Rows:</span>
                                    <div className="pagination__rows-select">
                                        <CustomSelect
                                            options={[5, 10, 20].map((n) => ({
                                                value: String(n),
                                                label: String(n),
                                            }))}
                                            value={{
                                                value: String(state.historyPageSize),
                                                label: String(state.historyPageSize),
                                            }}
                                            onChange={(opt) =>
                                                setState({
                                                    historyPageSize: Number(opt?.value || 10),
                                                    historyPage: 1,
                                                })
                                            }
                                            isClearable={false}
                                            isSearchable={false}
                                            bgColor="#ffffff"
                                            compact
                                        />
                                    </div>
                                </div>
                            }
                        />
                    </div>
                </div>
            )}

            {/* ── Broadcast Detail Modal ────────────────────────────────────── */}
            <Modal
                open={Boolean(state.viewingBroadcast)}
                close={() => setState({ viewingBroadcast: null })}
                title={
                    state.viewingBroadcast
                        ? `${state.viewingBroadcast.id} · ${state.viewingBroadcast.title}`
                        : 'Broadcast Details'
                }
                subTitle={state.viewingBroadcast?.audience || ''}
                maxWidth="max-w-xl"
                zClass="z-[80]"
            >
                {state.viewingBroadcast && (
                    <div className="space-y-4">
                        <div className="sub-panel grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                                <div className="detail-field-label">Status</div>
                                <div className="mt-1">
                                    <span className={statusBadgeClass(state.viewingBroadcast.status)}>
                                        {state.viewingBroadcast.status}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <div className="detail-field-label">Recipients</div>
                                <div className="detail-field-value">
                                    {state.viewingBroadcast.recipientCount}
                                </div>
                            </div>
                            <div>
                                <div className="detail-field-label">Delivered</div>
                                <div className="detail-field-value detail-field-value--accent">
                                    {state.viewingBroadcast.deliveredCount}
                                </div>
                            </div>
                            <div>
                                <div className="detail-field-label">Read</div>
                                <div className="detail-field-value">
                                    {state.viewingBroadcast.readCount}
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="detail-section-title mb-2">Message Preview</div>
                            <div className="preview-callout">
                                {state.viewingBroadcast.attachmentName && (
                                    <div className="split-chat-attachment">
                                        <FileText className="w-4 h-4 text-green shrink-0" />
                                        <span className="truncate">
                                            {state.viewingBroadcast.attachmentName}
                                        </span>
                                    </div>
                                )}
                                <p className="m-0 chat-message-text whitespace-pre-line">
                                    {formatWhatsAppMarkdown(
                                        state.viewingBroadcast.messageBody ||
                                        `Template: ${state.viewingBroadcast.templateName}`
                                    )}
                                </p>
                                <div className="mt-2 text-right chat-sub-text">
                                    {state.viewingBroadcast.createdBy} · {formatDisplayDate(state.viewingBroadcast.sentAt)}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#f3f4f6] dark:border-[#1f2937]">
                            <button
                                type="button"
                                onClick={() => setState({ viewingBroadcast: null })}
                                className="btn-modal-outline"
                            >
                                Close
                            </button>
                            {!state.viewingBroadcast.status.startsWith('Sent') && (
                                <button
                                    type="button"
                                    onClick={() => handleDispatchScheduled(state.viewingBroadcast!)}
                                    className="btn-modal-solid"
                                >
                                    <Send />
                                    <span>Send Now</span>
                                </button>
                            )}
                        </div>
                    </div>
                )}
            </Modal>

            {/* ── Approved Template Full Detail Modal ───────────────────────── */}
            <Modal
                open={Boolean(state.viewingLibraryTemplate)}
                close={() => setState({ viewingLibraryTemplate: null })}
                title={state.viewingLibraryTemplate?.label || 'Template Details'}
                subTitle={
                    state.viewingLibraryTemplate?.description
                        ? `Purpose: ${state.viewingLibraryTemplate.description}`
                        : undefined
                }
                maxWidth="max-w-2xl"
                zClass="z-[80]"
            >
                {state.viewingLibraryTemplate && (() => {
                    const tpl = state.viewingLibraryTemplate as BroadcastTemplateItem;
                    return (
                        <div className="space-y-4">
                            {tpl.defaultHeading && (
                                <div className="sub-panel">
                                    <div className="detail-field-label">Title / Heading</div>
                                    <div className="detail-field-value mt-1 break-words">
                                        {formatWhatsAppMarkdown(tpl.defaultHeading)}
                                    </div>
                                </div>
                            )}

                            <div>
                                <div className="detail-section-title mb-2">Full Template Content</div>
                                <div className="preview-callout custom-scroll max-h-[52vh] space-y-3 overflow-y-auto">
                                    <p className="m-0 chat-message-text whitespace-pre-line">
                                        {formatWhatsAppMarkdown(tpl.body)}
                                    </p>
                                    {renderTemplateMediaPreview(tpl)}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#f3f4f6] pt-3 dark:border-[#1f2937]">
                                <button
                                    type="button"
                                    onClick={() => setState({ viewingLibraryTemplate: null })}
                                    className="btn-modal-outline"
                                >
                                    Close
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        handleSelectTemplate(tpl);
                                        setState({
                                            viewingLibraryTemplate: null,
                                            subTab: 'create',
                                            wizardStep: 2,
                                        });
                                    }}
                                    className="btn-modal-solid"
                                >
                                    <span>Select Template</span>
                                </button>
                            </div>
                        </div>
                    );
                })()}
            </Modal>
        </div>
    );
};

export default WhatsAppBroadcastPanel;
