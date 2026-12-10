import React, { useMemo } from 'react';
import {
    ArrowLeft,
    ArrowRight,
    Calendar,
    Check,
    CheckCircle2,
    Copy,
    Edit,
    Eye,
    FileText,
    MapPin,
    MoreHorizontal,
    Save,
    Search,
    Send,
    ShieldCheck,
    Trash2,
    X,
} from 'lucide-react';
import { DataTable, type DataTableColumn } from 'mantine-datatable';
import CustomeDatePicker from '@/common_component/datePicker';
import Modal from '@/common_component/modal';
import Pagination from '@/common_component/pagination';
import CustomSelect from '@/components/Select';
import TextArea from '@/components/TextArea';
import TextInput from '@/components/TextInput';
import {
    CONTACT_ACADEMIC_YEAR_OPTIONS,
    CONTACT_CITY_OPTIONS,
    CONTACT_COURSE_OPTIONS,
    CONTACT_INSTITUTION_OPTIONS,
    CONTACT_LEAD_SOURCE_OPTIONS,
    CONTACT_QUALIFICATION_OPTIONS,
    CONTACT_STAGE_OPTIONS,
    getFilterCourseOptionsForInstitution,
} from '@/components/KAHE/ContactsFilterData';
import { confirmAction, Success, useSetState } from '@/utils/functions.utils';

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
    attachmentName?: string;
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

export interface WhatsAppBroadcastPanelProps {
    currentSenderName?: string;
    broadcasts: WhatsAppBroadcastItem[];
    templates: BroadcastTemplateItem[];
    initialAudienceContacts?: AudienceStudentOption[];
    initialSubTab?: 'create' | 'templates' | 'history';
    createSignal?: number;
    onCreateBroadcast: (item: WhatsAppBroadcastItem) => void;
    onUpdateBroadcasts: (nextList: WhatsAppBroadcastItem[]) => void;
}

const LOCATION_OPTIONS = CONTACT_CITY_OPTIONS.map((o) =>
    o.value === 'All Cities' ? { value: 'All Cities / Districts', label: 'All Cities / Districts' } : o
);

const ACADEMIC_YEAR_OPTIONS = CONTACT_ACADEMIC_YEAR_OPTIONS;

const INSTITUTION_OPTIONS = CONTACT_INSTITUTION_OPTIONS;

const COURSE_OPTIONS = [
    { value: 'All Courses', label: 'All Courses' },
    ...CONTACT_COURSE_OPTIONS,
];

const QUALIFICATION_OPTIONS = CONTACT_QUALIFICATION_OPTIONS;
const STAGE_OPTIONS = CONTACT_STAGE_OPTIONS;
const SOURCE_OPTIONS = CONTACT_LEAD_SOURCE_OPTIONS;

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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
        academicYear: 'AY 2026–27',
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
            academicYear: 'AY 2026–27',
            consent,
        };
    });

    return [...LEAD_AUDIENCE_SEEDS, ...extraRows];
};

const ALL_AUDIENCE_CONTACTS = buildAudienceDirectory();

const BROADCAST_STEPS = [
    { step: 1, label: 'Campaign Details' },
    { step: 2, label: 'Select Template' },
    { step: 3, label: 'Select Audience' },
    { step: 4, label: 'Review & Send' },
] as const;

const WhatsAppBroadcastPanel: React.FC<WhatsAppBroadcastPanelProps> = ({
    currentSenderName = 'Prof. Rajesh Kumar',
    broadcasts,
    templates,
    initialAudienceContacts,
    initialSubTab = 'create',
    createSignal = 0,
    onCreateBroadcast,
    onUpdateBroadcasts,
}) => {
    const initialTpl = templates[0];

    const [state, setState] = useSetState({
        subTab: initialSubTab as 'create' | 'templates' | 'history',
        wizardStep: 1 as 1 | 2 | 3 | 4,
        editingDraftId: null as string | null,

        // Step 1: Campaign Details & Location Targeting
        campaignName: 'AY 2026–27 Admission Outreach Campaign',
        campaignTitle: 'Karpagam Institutions Admissions 2026–27',
        campaignLocation: LOCATION_OPTIONS[0],
        academicYear: ACADEMIC_YEAR_OPTIONS[1] || ACADEMIC_YEAR_OPTIONS[0],
        institution: INSTITUTION_OPTIONS[0],
        course: COURSE_OPTIONS[0],

        // Step 2: Approved Template & Parameters
        templateSearch: '',
        selectedTemplateId: initialTpl?.id || '',
        messageHeading: initialTpl?.defaultHeading || 'Admissions Open for {{academic_year}} — Karpagam Institutions',
        eventDate: initialTpl?.defaultEventDate || 'Admissions Desk Open · Mon–Sat, 9:00 AM – 5:00 PM',
        venueLocation: initialTpl?.defaultVenue || 'Karpagam Campus, Pollachi Main Road, Coimbatore',
        ctaInfo: initialTpl?.defaultCta || 'Call Central Admissions at +91 422 2980011 or reply INFO',
        templateBody: initialTpl?.body || '',

        // Step 3: Target Audience Filters & Selection
        qualificationFilter: QUALIFICATION_OPTIONS[0],
        stageFilter: STAGE_OPTIONS[0],
        sourceFilter: SOURCE_OPTIONS[0],
        excludedIds: [] as string[],
        audiencePage: 1,
        audiencePageSize: 10,

        // Step 4: Schedule & Notice
        scheduleFuture: false,
        scheduleDate: '2026-12-08',
        scheduleTime: '10:00',

        // Template Library Search
        librarySearch: '',

        // Broadcast History Tab Filters & Modal
        historyPeriod: 'all' as 'all' | 'today' | 'week' | 'month' | 'year' | 'custom',
        historyDateFrom: null as Date | null,
        historyDateTo: null as Date | null,
        openHistoryMenuId: null as string | null,
        historyPage: 1,
        historyPageSize: 10,
        viewingBroadcast: null as WhatsAppBroadcastItem | null,
    });

    React.useEffect(() => {
        if (!state.openHistoryMenuId) return;
        const closeMenu = () => setState({ openHistoryMenuId: null });
        document.addEventListener('click', closeMenu);
        return () => document.removeEventListener('click', closeMenu);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.openHistoryMenuId]);

    React.useEffect(() => {
        if (createSignal > 0) {
            setState({ subTab: 'create', wizardStep: 1, editingDraftId: null });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [createSignal]);

    const courseOptions = useMemo(() => {
        return getFilterCourseOptionsForInstitution(state.institution?.value);
    }, [state.institution]);

    const handleInstitutionChange = (opt: any) => {
        const nextInst = opt || INSTITUTION_OPTIONS[0];
        const nextCourses = getFilterCourseOptionsForInstitution(nextInst?.value);
        const keepCourse = nextCourses.some((c) => c.value === state.course?.value);
        setState({
            institution: nextInst,
            course: keepCourse ? state.course : nextCourses[0],
            audiencePage: 1,
        });
    };

    const activeTemplate = useMemo(() => {
        return templates.find((t) => t.id === state.selectedTemplateId) || templates[0];
    }, [templates, state.selectedTemplateId]);

    const filteredTemplates = useMemo(() => {
        const q = String(state.templateSearch || '').trim().toLowerCase();
        if (!q) return templates;
        return templates.filter(
            (t) =>
                t.label.toLowerCase().includes(q) ||
                (t.description || '').toLowerCase().includes(q) ||
                t.body.toLowerCase().includes(q)
        );
    }, [templates, state.templateSearch]);

    const renderedMessagePreview = useMemo(() => {
        const rawBody = state.templateBody || activeTemplate?.body || '';
        const academicYear = state.academicYear?.value || 'AY 2026–27';
        const resolvedHeading = String(state.messageHeading || '').replace(/\{\{academic_year\}\}/g, academicYear);
        return rawBody
            .replace(/\{\{student_name\}\}/g, 'Santhosh Natarajan')
            .replace(/\{\{academic_year\}\}/g, academicYear)
            .replace(/\{\{message_title\}\}/g, resolvedHeading)
            .replace(/\{\{event_date\}\}/g, state.eventDate || '')
            .replace(/\{\{venue\}\}/g, state.venueLocation || '')
            .replace(/\{\{cta_info\}\}/g, state.ctaInfo || '');
    }, [state.templateBody, state.messageHeading, state.eventDate, state.venueLocation, state.ctaInfo, state.academicYear, activeTemplate]);

    const matchingContacts = useMemo(() => {
        const normDash = (v: string) => v.replace(/[–—]/g, '-').trim().toLowerCase();
        const isAll = (v?: string) => !v || v.startsWith('All ');
        const audienceDirectory = initialAudienceContacts ?? ALL_AUDIENCE_CONTACTS;
        return audienceDirectory.filter((c) => {
            if (!isAll(state.campaignLocation?.value) && c.city !== state.campaignLocation.value) {
                return false;
            }
            if (
                state.academicYear?.value &&
                !isAll(state.academicYear.value) &&
                normDash(c.academicYear) !== normDash(state.academicYear.value)
            ) {
                return false;
            }
            if (!isAll(state.institution?.value) && c.institution !== state.institution.value) {
                return false;
            }
            if (!isAll(state.course?.value) && c.course !== state.course.value) {
                return false;
            }
            if (!isAll(state.qualificationFilter?.value)) {
                const qf = state.qualificationFilter.value.toLowerCase();
                const cq = c.qualification.toLowerCase();
                if (
                    cq !== qf &&
                    !(qf.startsWith('ug') && cq.startsWith('ug')) &&
                    !(qf.startsWith('pg') && cq.startsWith('pg')) &&
                    !(qf.includes('diploma') && cq.includes('diploma'))
                ) {
                    return false;
                }
            }
            if (!isAll(state.stageFilter?.value) && c.stage !== state.stageFilter.value) {
                return false;
            }
            if (!isAll(state.sourceFilter?.value) && c.source !== state.sourceFilter.value) {
                return false;
            }
            return true;
        });
    }, [
        state.campaignLocation,
        state.academicYear,
        state.institution,
        state.course,
        state.qualificationFilter,
        state.stageFilter,
        state.sourceFilter,
        initialAudienceContacts,
    ]);

    const eligibleContacts = useMemo(
        () => matchingContacts.filter((c) => c.consent === 'Opted In'),
        [matchingContacts]
    );
    const excludedOptedOutCount = matchingContacts.length - eligibleContacts.length;
    const selectedContacts = useMemo(
        () => eligibleContacts.filter((c) => !state.excludedIds.includes(c.id)),
        [eligibleContacts, state.excludedIds]
    );

    const audienceStart = (state.audiencePage - 1) * state.audiencePageSize;
    const paginatedAudience = useMemo(() => {
        return matchingContacts.slice(audienceStart, audienceStart + state.audiencePageSize);
    }, [matchingContacts, audienceStart, state.audiencePageSize]);

    const locationShortLabel =
        state.campaignLocation?.value === 'All Cities / Districts'
            ? 'All'
            : state.campaignLocation?.label || 'All';

    const libraryTemplates = useMemo(() => {
        const q = String(state.librarySearch || '').trim().toLowerCase();
        if (!q) return templates;
        return templates.filter(
            (t) =>
                t.label.toLowerCase().includes(q) ||
                (t.description || '').toLowerCase().includes(q) ||
                (t.tag || t.category || '').toLowerCase().includes(q) ||
                t.body.toLowerCase().includes(q)
        );
    }, [templates, state.librarySearch]);

    const formatTemplateSample = (tpl: BroadcastTemplateItem) => {
        const heading = (tpl.defaultHeading || tpl.label).replace(/\{\{academic_year\}\}/g, 'AY 2026–27');
        return tpl.body
            .replace(/\{\{student_name\}\}/g, 'Priya')
            .replace(/\{\{academic_year\}\}/g, 'AY 2026–27')
            .replace(/\{\{message_title\}\}/g, heading)
            .replace(/\{\{event_date\}\}/g, tpl.defaultEventDate || 'Admissions Desk Open')
            .replace(/\{\{venue\}\}/g, tpl.defaultVenue || 'Karpagam Campus, Coimbatore')
            .replace(/\{\{cta_info\}\}/g, tpl.defaultCta || 'Reply INFO to connect');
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
            messageHeading: tpl.defaultHeading || state.messageHeading,
            eventDate: tpl.defaultEventDate || state.eventDate,
            venueLocation: tpl.defaultVenue || state.venueLocation,
            ctaInfo: tpl.defaultCta || state.ctaInfo,
            templateBody: tpl.body,
        });
    };

    const handleToggleAudienceContact = (contact: AudienceStudentOption) => {
        if (contact.consent !== 'Opted In') return;
        const isExcluded = state.excludedIds.includes(contact.id);
        setState({
            excludedIds: isExcluded
                ? state.excludedIds.filter((id: string) => id !== contact.id)
                : [...state.excludedIds, contact.id],
        });
    };

    const handleResetAudienceFilters = () => {
        setState({
            campaignLocation: LOCATION_OPTIONS[0],
            academicYear: ACADEMIC_YEAR_OPTIONS[0],
            institution: INSTITUTION_OPTIONS[0],
            course: COURSE_OPTIONS[0],
            qualificationFilter: QUALIFICATION_OPTIONS[0],
            stageFilter: STAGE_OPTIONS[0],
            sourceFilter: SOURCE_OPTIONS[0],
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
                course: state.course.value,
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
            setState({ editingDraftId: null, subTab: 'history', historyPage: 1 });
            Success(`Draft "${title}" updated in Broadcast History.`);
            return;
        }
        onCreateBroadcast(draftItem);
        Success(`Draft "${title}" saved to Broadcast History.`);
    };

    const handleSendCampaign = () => {
        const title = String(state.campaignTitle || state.campaignName || '').trim();
        if (!title) return;

        const isScheduled = Boolean(state.scheduleFuture);
        const nowTime = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
        const newItem: WhatsAppBroadcastItem = {
            id: state.editingDraftId || `BC-2026-0${broadcasts.length + 2}`,
            title,
            campaignName: state.campaignName,
            location: locationShortLabel,
            audience: `${state.campaignLocation?.label || 'All Cities / Districts'} · ${
                state.institution?.value === 'All Institutions' ? 'All Institutions' : state.institution?.value
            }`,
            templateName: activeTemplate?.label || 'College Admission Announcement',
            messageBody: renderedMessagePreview,
            attachmentName: activeTemplate?.attachmentName,
            recipientCount: selectedContacts.length,
            deliveredCount: isScheduled ? 0 : selectedContacts.length,
            readCount: 0,
            status: isScheduled ? 'Scheduled (Demo)' : 'Sent (Demo)',
            sentAt: isScheduled ? `${state.scheduleDate} · ${state.scheduleTime}` : `2026-12-07 · ${nowTime}`,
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
            subTab: 'history',
            wizardStep: 1,
            historyPage: 1,
            scheduleFuture: false,
            editingDraftId: null,
        });
        Success(
            isScheduled
                ? `Campaign "${title}" scheduled for ${selectedContacts.length} recipients.`
                : `Campaign "${title}" sent to ${selectedContacts.length} recipients.`
        );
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
            wizardStep: 1,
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
            course: COURSE_OPTIONS.find((option) => option.value === details?.course) || COURSE_OPTIONS[0],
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
            title: 'Include',
            width: 75,
            render: (row) => {
                const isOptedIn = row.consent === 'Opted In';
                const checked = isOptedIn && !state.excludedIds.includes(row.id);
                return (
                    <input
                        type="checkbox"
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
            width: 210,
            render: (row) => <span className="chat-title">{row.studentName}</span>,
        },
        {
            accessor: 'mobile',
            title: 'Mobile Number',
            width: 145,
            render: (row) => <span className="chat-sub-text text-primary">{row.mobile}</span>,
        },
        {
            accessor: 'city',
            title: 'City',
            width: 120,
            render: (row) => <span className="chat-sub-text">{row.city}</span>,
        },
        {
            accessor: 'course',
            title: 'Course Interest',
            width: 250,
            render: (row) => (
                <span className={row.course === 'Course not collected' ? 'chat-meta' : 'chat-sub-text'}>
                    {row.course}
                </span>
            ),
        },
        {
            accessor: 'stage',
            title: 'Stage',
            width: 110,
            render: (row) => <span className="lead-source-badge">{row.stage}</span>,
        },
        {
            accessor: 'consent',
            title: 'Consent',
            width: 110,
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
            width: 190,
            render: (row) => <span className="chat-title">{row.studentName}</span>,
        },
        {
            accessor: 'mobile',
            title: 'Mobile Number',
            width: 145,
            render: (row) => <span className="chat-sub-text text-primary">{row.mobile}</span>,
        },
        {
            accessor: 'city',
            title: 'City',
            width: 120,
            render: (row) => <span className="chat-sub-text">{row.city}</span>,
        },
        {
            accessor: 'course',
            title: 'Course',
            width: 250,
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
            width: 180,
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
            width: 280,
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
            width: 130,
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
            width: 220,
            render: (row) => <span className="chat-sub-text text-primary">{row.templateName}</span>,
        },
        {
            accessor: 'recipientCount',
            title: 'Recipients',
            textAlignment: 'right',
            width: 100,
            render: (row) => <span className="chat-accent">{row.recipientCount}</span>,
        },
        {
            accessor: 'sentAt',
            title: 'Created Date',
            width: 175,
            render: (row) => <span className="chat-sub-text">{row.sentAt}</span>,
        },
        {
            accessor: 'status',
            title: 'Status',
            width: 135,
            render: (row) => <span className={statusBadgeClass(row.status)}>{row.status}</span>,
        },
        {
            accessor: 'actions',
            title: 'Actions',
            textAlignment: 'right',
            width: 230,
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
                <div className="contacts-category-tabs" role="tablist" aria-label="Broadcast sections">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={state.subTab === 'create'}
                        onClick={() => setState({ subTab: 'create', editingDraftId: null })}
                        className={`contacts-category-tab ${state.subTab === 'create' ? 'is-active' : ''}`}
                    >
                        <span>{state.editingDraftId ? 'Edit Draft Broadcast' : 'Create Broadcast'}</span>
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={state.subTab === 'templates'}
                        onClick={() => setState({ subTab: 'templates' })}
                        className={`contacts-category-tab ${state.subTab === 'templates' ? 'is-active' : ''}`}
                    >
                        <span>Template Library</span>
                        <span className="contacts-category-tab__count">{templates.length}</span>
                    </button>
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
                                    className={`bulk-stepper__item ${isActive ? 'is-active' : ''} ${
                                        isDone ? 'is-done' : ''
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

                    {/* ── STEP 1: Campaign Details & Location Targeting ─────── */}
                    {state.wizardStep === 1 && (
                        <div className="overview-panel max-w-4xl space-y-5">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h2 className="section-title m-0">
                                        1. Campaign Details &amp; Location Targeting
                                    </h2>
                                    <p className="section-sub-title m-0">
                                        Selecting a Campaign Location automatically filters student contacts in
                                        Step 3
                                    </p>
                                </div>

                                <span className="chat-accent whitespace-nowrap">
                                    {selectedContacts.length} selected ({eligibleContacts.length} eligible)
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <TextInput
                                    title="Campaign Name"
                                    required
                                    value={state.campaignName}
                                    onChange={(val: string) => setState({ campaignName: val })}
                                    placeholder="e.g. AY 2026–27 Admission Outreach Campaign"
                                />

                                <TextInput
                                    title="Campaign Title"
                                    required
                                    value={state.campaignTitle}
                                    onChange={(val: string) => setState({ campaignTitle: val })}
                                    placeholder="e.g. Karpagam Institutions Admissions 2026–27"
                                />

                                <CustomSelect
                                    title="Campaign Location"
                                    required
                                    options={LOCATION_OPTIONS}
                                    value={state.campaignLocation}
                                    onChange={(opt) => setState({ campaignLocation: opt, audiencePage: 1 })}
                                    isSearchable={false}
                                    isClearable={false}
                                />

                                <CustomSelect
                                    title="Academic Year"
                                    options={ACADEMIC_YEAR_OPTIONS}
                                    value={state.academicYear}
                                    onChange={(opt) => setState({ academicYear: opt, audiencePage: 1 })}
                                    isSearchable={false}
                                    isClearable={false}
                                />

                                <CustomSelect
                                    title="Institution (Optional)"
                                    options={INSTITUTION_OPTIONS}
                                    value={state.institution}
                                    onChange={handleInstitutionChange}
                                    isSearchable={false}
                                    isClearable={false}
                                />

                                <CustomSelect
                                    title="Course (Optional)"
                                    options={courseOptions}
                                    value={state.course}
                                    onChange={(opt) => setState({ course: opt, audiencePage: 1 })}
                                    isSearchable={false}
                                    isClearable={false}
                                />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#f3f4f6] dark:border-[#1f2937]">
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
                                    onClick={() => setState({ wizardStep: 2 })}
                                    disabled={
                                        !String(state.campaignName || '').trim() ||
                                        !String(state.campaignTitle || '').trim()
                                    }
                                    className="btn-action-solid rounded-md"
                                >
                                    <span>Next: Select Template</span>
                                    <ArrowRight />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* ── STEP 2: Select Approved Template & Customize Permitted Fields ── */}
                    {state.wizardStep === 2 && (
                        <div className="overview-panel space-y-5">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                <div>
                                    <h2 className="section-title m-0">
                                        2. Select Approved Template &amp; Customize Permitted Fields
                                    </h2>
                                    <p className="section-sub-title m-0">
                                        Production WhatsApp broadcasts must follow approved Meta WhatsApp Business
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
                                    <TextInput
                                        value={state.templateSearch}
                                        onChange={(val: string) => setState({ templateSearch: val })}
                                        placeholder="Filter approved templates..."
                                        icon={<Search />}
                                    />

                                    <div className="max-h-[430px] overflow-y-auto space-y-2.5 pr-1">
                                        {filteredTemplates.map((tpl) => {
                                            const isSelected = activeTemplate?.id === tpl.id;
                                            return (
                                                <button
                                                    key={tpl.id}
                                                    type="button"
                                                    onClick={() => handleSelectTemplate(tpl)}
                                                    className={`option-card w-full ${
                                                        isSelected ? 'is-selected' : ''
                                                    }`}
                                                >
                                                    <div className="flex items-start justify-between gap-2 w-full">
                                                        <span className="chat-title text-left">
                                                            {tpl.label}
                                                        </span>
                                                        <span className="badge-soft-green shrink-0">
                                                            {tpl.category}
                                                        </span>
                                                    </div>
                                                    {tpl.description && (
                                                        <p className="mt-1 mb-0 chat-sub-text text-left">
                                                            {tpl.description}
                                                        </p>
                                                    )}
                                                    <p className="mt-1.5 mb-0 chat-meta text-left line-clamp-2">
                                                        {tpl.body}
                                                    </p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                {/* Right Template Parameter Form + Live Preview */}
                                <div className="lg:col-span-7 space-y-3.5">
                                    <TextInput
                                        title="Message Title / Heading"
                                        value={state.messageHeading}
                                        onChange={(val: string) => setState({ messageHeading: val })}
                                    />

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <TextInput
                                            title="Event Date / Deadline"
                                            value={state.eventDate}
                                            onChange={(val: string) => setState({ eventDate: val })}
                                        />
                                        <TextInput
                                            title="Venue / Campus Location"
                                            value={state.venueLocation}
                                            onChange={(val: string) => setState({ venueLocation: val })}
                                        />
                                    </div>

                                    <TextInput
                                        title="Call-to-Action / Contact Info"
                                        value={state.ctaInfo}
                                        onChange={(val: string) => setState({ ctaInfo: val })}
                                    />

                                    <TextArea
                                        title="Template Body (Editable Parameters)"
                                        rows={3}
                                        value={state.templateBody}
                                        onChange={(val: string) => setState({ templateBody: val })}
                                    />

                                    <div className="preview-callout space-y-1.5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="chat-accent">
                                                Live WhatsApp Preview (Santhosh Natarajan)
                                            </span>
                                            <span className="chat-accent">
                                                WhatsApp Business Template Format
                                            </span>
                                        </div>
                                        <p className="m-0 chat-message-text whitespace-pre-line">
                                            {renderedMessagePreview}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#f3f4f6] dark:border-[#1f2937]">
                                <button
                                    type="button"
                                    onClick={() => setState({ wizardStep: 1 })}
                                    className="btn-modal-outline"
                                >
                                    <ArrowLeft />
                                    <span>Back: Campaign Details</span>
                                </button>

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
                                        options={LOCATION_OPTIONS}
                                        value={state.campaignLocation}
                                        onChange={(opt) =>
                                            setState({ campaignLocation: opt, audiencePage: 1 })
                                        }
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                    <CustomSelect
                                        options={ACADEMIC_YEAR_OPTIONS}
                                        value={state.academicYear}
                                        onChange={(opt) => setState({ academicYear: opt, audiencePage: 1 })}
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                    <CustomSelect
                                        options={INSTITUTION_OPTIONS}
                                        value={state.institution}
                                        onChange={handleInstitutionChange}
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                    <CustomSelect
                                        options={courseOptions}
                                        value={state.course}
                                        onChange={(opt) => setState({ course: opt, audiencePage: 1 })}
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                    <CustomSelect
                                        options={QUALIFICATION_OPTIONS}
                                        value={state.qualificationFilter}
                                        onChange={(opt) =>
                                            setState({ qualificationFilter: opt, audiencePage: 1 })
                                        }
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                    <CustomSelect
                                        options={STAGE_OPTIONS}
                                        value={state.stageFilter}
                                        onChange={(opt) => setState({ stageFilter: opt, audiencePage: 1 })}
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                    <CustomSelect
                                        options={SOURCE_OPTIONS}
                                        value={state.sourceFilter}
                                        onChange={(opt) => setState({ sourceFilter: opt, audiencePage: 1 })}
                                        isSearchable={false}
                                        isClearable={false}
                                    />
                                </div>

                                {(state.campaignLocation?.value !== LOCATION_OPTIONS[0].value ||
                                    state.academicYear?.value !==
                                        (ACADEMIC_YEAR_OPTIONS[1] || ACADEMIC_YEAR_OPTIONS[0]).value ||
                                    state.institution?.value !== INSTITUTION_OPTIONS[0].value ||
                                    state.course?.value !== COURSE_OPTIONS[0].value ||
                                    state.qualificationFilter?.value !== QUALIFICATION_OPTIONS[0].value ||
                                    state.stageFilter?.value !== STAGE_OPTIONS[0].value ||
                                    state.sourceFilter?.value !== SOURCE_OPTIONS[0].value) && (
                                    <div className="contacts-filters__active mt-3">
                                        <span className="contacts-filters__active-label">Active filters:</span>
                                        {state.campaignLocation?.value !== LOCATION_OPTIONS[0].value && (
                                            <span className="filter-chip">
                                                Location: {state.campaignLocation?.label}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setState({
                                                            campaignLocation: LOCATION_OPTIONS[0],
                                                            audiencePage: 1,
                                                        })
                                                    }
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        )}
                                        {state.academicYear?.value !==
                                            (ACADEMIC_YEAR_OPTIONS[1] || ACADEMIC_YEAR_OPTIONS[0]).value && (
                                            <span className="filter-chip">
                                                Academic Year: {state.academicYear?.label}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setState({
                                                            academicYear:
                                                                ACADEMIC_YEAR_OPTIONS[1] || ACADEMIC_YEAR_OPTIONS[0],
                                                            audiencePage: 1,
                                                        })
                                                    }
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        )}
                                        {state.institution?.value !== INSTITUTION_OPTIONS[0].value && (
                                            <span className="filter-chip">
                                                Institution: {state.institution?.label}
                                                <button
                                                    type="button"
                                                    onClick={() => handleInstitutionChange(INSTITUTION_OPTIONS[0])}
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        )}
                                        {state.course?.value !== COURSE_OPTIONS[0].value && (
                                            <span className="filter-chip">
                                                Course: {state.course?.label}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setState({ course: COURSE_OPTIONS[0], audiencePage: 1 })
                                                    }
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        )}
                                        {state.qualificationFilter?.value !== QUALIFICATION_OPTIONS[0].value && (
                                            <span className="filter-chip">
                                                Qualification: {state.qualificationFilter?.label}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setState({
                                                            qualificationFilter: QUALIFICATION_OPTIONS[0],
                                                            audiencePage: 1,
                                                        })
                                                    }
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        )}
                                        {state.stageFilter?.value !== STAGE_OPTIONS[0].value && (
                                            <span className="filter-chip">
                                                Stage: {state.stageFilter?.label}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setState({ stageFilter: STAGE_OPTIONS[0], audiencePage: 1 })
                                                    }
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        )}
                                        {state.sourceFilter?.value !== SOURCE_OPTIONS[0].value && (
                                            <span className="filter-chip">
                                                Source: {state.sourceFilter?.label}
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setState({ sourceFilter: SOURCE_OPTIONS[0], audiencePage: 1 })
                                                    }
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            className="contacts-filters__clear"
                                            onClick={() =>
                                                setState({
                                                    campaignLocation: LOCATION_OPTIONS[0],
                                                    academicYear:
                                                        ACADEMIC_YEAR_OPTIONS[1] || ACADEMIC_YEAR_OPTIONS[0],
                                                    institution: INSTITUTION_OPTIONS[0],
                                                    course: COURSE_OPTIONS[0],
                                                    qualificationFilter: QUALIFICATION_OPTIONS[0],
                                                    stageFilter: STAGE_OPTIONS[0],
                                                    sourceFilter: SOURCE_OPTIONS[0],
                                                    audiencePage: 1,
                                                })
                                            }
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
                                    <div className="stat-card-value is-compact">{matchingContacts.length}</div>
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
                                        <div className="detail-section-title">
                                            Matching Student List ({matchingContacts.length})
                                        </div>
                                        <div className="section-sub-title !pt-0.5">
                                            {state.academicYear?.value} · Location: {locationShortLabel}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setState({ excludedIds: [] })}
                                            className="contacts-filters__clear"
                                        >
                                            Select All Eligible
                                        </button>
                                        <span className="chat-meta">|</span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({
                                                    excludedIds: eligibleContacts.map((c) => c.id),
                                                })
                                            }
                                            className="border-0 bg-transparent p-0 chat-sub-text cursor-pointer hover:underline"
                                        >
                                            Clear
                                        </button>
                                    </div>
                                </div>

                                <DataTable
                                    className="contacts-data-table table-responsive no-rounded"
                                    records={paginatedAudience}
                                    columns={audienceColumns}
                                    minHeight={240}
                                    withBorder={false}
                                    highlightOnHover
                                    noRecordsText="No matching students for selected filters."
                                />

                                <div className="contacts-data-table-footer">
                                    <Pagination
                                        totalPage={matchingContacts.length}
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
                                        <h2 className="section-title m-0">4. Review &amp; Send Campaign</h2>
                                        <p className="section-sub-title m-0">
                                            Verify campaign details, message preview, target location, and
                                            recipients
                                        </p>
                                    </div>
                                </div>

                                <span className="chat-accent whitespace-nowrap">
                                    {selectedContacts.length} Eligible Recipients
                                </span>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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

                                <div className="preview-callout space-y-1.5">
                                    <div className="chat-accent">Message Preview</div>
                                    <p className="m-0 chat-message-text whitespace-pre-line">
                                        {renderedMessagePreview}
                                    </p>
                                </div>
                            </div>

                            {/* Recipients Compact Preview Table */}
                            <div className="summary-table-box !rounded-2xl">
                                <div className="max-h-60 overflow-y-auto">
                                    <DataTable
                                        className="contacts-data-table table-responsive "
                                        records={selectedContacts.slice(0, 12)}
                                        columns={recipientPreviewColumns}
                                        minHeight={120}
                                        withBorder={false}
                                        highlightOnHover
                                        noRecordsText="No selected recipients to preview."
                                    />
                                </div>
                            </div>

                            {/* Optional Schedule Bar */}
                            <div className="rounded-lg border border-[#e5e7eb] bg-white px-4 py-3 space-y-3 dark:border-[#374151] dark:bg-[#0e1726]">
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
                            </div>

                            {/* Simulation Notice */}
                            <div className="notice-banner-amber">
                                Simulation notice: Sending or scheduling is simulated in this frontend prototype.
                                Real WhatsApp delivery and analytics require future approved WhatsApp Business
                                API integration.
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f3f4f6] dark:border-[#1f2937]">
                                <button
                                    type="button"
                                    onClick={() => setState({ wizardStep: 3 })}
                                    className="btn-modal-outline"
                                >
                                    <ArrowLeft />
                                    <span>Back to Audience</span>
                                </button>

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
                                        onClick={handleSendCampaign}
                                        className="btn-action-solid rounded-md"
                                    >
                                        <Send />
                                        <span>
                                            {state.scheduleFuture ? 'Schedule Campaign' : 'Send Campaign'}
                                        </span>
                                    </button>
                                </div>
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
                                to start building a campaign
                            </p>
                        </div>

                        <div className="w-full sm:w-64 shrink-0">
                            <TextInput
                                value={state.librarySearch}
                                onChange={(val: string) => setState({ librarySearch: val })}
                                placeholder="Search template name or purpose..."
                                icon={<Search />}
                            />
                        </div>
                    </div>

                    {libraryTemplates.length === 0 ? (
                        <div className="overview-panel p-8 text-center chat-meta">
                            No templates found matching &ldquo;{state.librarySearch}&rdquo;.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {libraryTemplates.map((tpl) => (
                                <div
                                    key={tpl.id}
                                    className="overview-panel flex flex-col justify-between gap-3"
                                >
                                    <div className="space-y-2.5">
                                        <div className="flex items-start justify-between gap-2">
                                            <h3 className="m-0 chat-title">{tpl.label}</h3>
                                            <span className="badge-soft-green gap-1 shrink-0">
                                                <ShieldCheck className="w-3.5 h-3.5" />
                                                <span>{tpl.category}</span>
                                            </span>
                                        </div>

                                        {tpl.description && (
                                            <p className="m-0 chat-sub-text">
                                                Purpose: {tpl.description}
                                            </p>
                                        )}

                                        <div className="sub-panel">
                                            <p className="m-0 chat-sub-text text-primary line-clamp-5">
                                                {formatTemplateSample(tpl)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 pt-1">
                                        <span className="chat-meta">{tpl.tag || tpl.category}</span>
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
            ) : (
                /* ── BROADCAST HISTORY TAB ──────────────────────────────────── */
                <div
                    className={`overview-panel contacts-data-table-wrap ${
                        state.openHistoryMenuId ? 'is-menu-open' : ''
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
                                        className={`contacts-period__btn ${
                                            state.historyPeriod === periodItem.id ? 'is-active' : ''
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
                                    className={`contacts-period__btn ${
                                        state.historyPeriod === 'custom' ? 'is-active' : ''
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
                                        dateFormat="yyyy-MM-dd"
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
                                        dateFormat="yyyy-MM-dd"
                                        placeholder="To date"
                                        className="btn-date"
                                    />
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setState({ subTab: 'create', wizardStep: 1, editingDraftId: null })}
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
                                        ? `Custom: ${
                                              state.historyDateFrom
                                                  ? state.historyDateFrom.toLocaleDateString('en-GB')
                                                  : '…'
                                          } – ${
                                              state.historyDateTo
                                                  ? state.historyDateTo.toLocaleDateString('en-GB')
                                                  : '…'
                                          }`
                                        : `Period: ${
                                              state.historyPeriod === 'today'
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
                        records={paginatedHistory}
                        columns={historyColumns}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No WhatsApp broadcasts match your filter."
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
                                    {state.viewingBroadcast.messageBody ||
                                        `Template: ${state.viewingBroadcast.templateName}`}
                                </p>
                                <div className="mt-2 text-right chat-sub-text">
                                    {state.viewingBroadcast.createdBy} · {state.viewingBroadcast.sentAt}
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
        </div>
    );
};

export default WhatsAppBroadcastPanel;
