import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import {
    ArrowLeft,
    ArrowLeftRight,
    Download,
    ExternalLink,
    FileText,
    Image as ImageIcon,
    Info,
    MessageSquare,
    Music,
    PanelRightClose,
    PanelRightOpen,
    Paperclip,
    Phone,
    Plus,
    Radio,
    Search,
    Send,
    User,
    Video,
    X,
} from 'lucide-react';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import WhatsAppBroadcastPanel, {
    AudienceStudentOption,
    BroadcastSendPayload,
    BroadcastTemplateItem,
    formatWhatsAppMarkdown,
    TEMPLATE_ATTACHMENT_FILTER_OPTIONS,
    WhatsAppBroadcastItem,
} from '@/components/KAHE/WhatsAppBroadcastPanel';
import CustomSelect from '@/components/Select';
import { takeFilteredWhatsAppAudience } from '@/components/KAHE/WhatsAppBroadcastAudience';
import useDebounce from '@/common_component/useDebounce';
import Models from '@/imports/models.import';
import { Failure, formatDisplayDate, Success, useSetState } from '@/utils/functions.utils';

export type { BroadcastTemplateItem, WhatsAppBroadcastItem };

export type WhatsAppPeriodFilter = 'all' | 'today' | 'this_week' | 'this_month' | 'this_year';

export type WhatsAppAttachmentKind = 'image' | 'video' | 'audio' | 'pdf' | 'document' | 'file';

export interface WhatsAppMessageItem {
    id: string;
    direction: 'outgoing' | 'incoming';
    text: string;
    senderName: string;
    timeLabel: string;
    timestamp?: string | number;
    attachmentName?: string;
    attachmentUrl?: string;
    attachmentKind?: WhatsAppAttachmentKind;
    messageType?: string;
    deliveryStatus?: string;
    failureReason?: string;
}

export interface WhatsAppConversation {
    id: string;
    initials: string;
    studentName: string;
    recordNumber: string;
    mobile: string;
    email?: string;
    city: string;
    parentLabel?: string;
    parentName?: string;
    parentMobile?: string;
    institutionShort: string;
    institutionFull?: string;
    course: string;
    qualification?: string;
    marksSummary?: string;
    stage: string;
    owner: string;
    leadSource?: string;
    callsAttempted?: number;
    callsConnected?: number;
    lastOutcome?: string;
    followUpBadge?: string;
    followUpDate?: string;
    lastTime: string;
    lastMessagePreview?: string;
    lastMessageDirection?: string;
    period: Exclude<WhatsAppPeriodFilter, 'all'>;
    unreadCount: number;
    permitted?: boolean;
    messages: WhatsAppMessageItem[];
}

export type WhatsAppTemplateOption = BroadcastTemplateItem;

export interface WhatsAppWorkspaceProps {
    title?: string;
    subtitle?: string;
    scopeLabel?: string;
    permittedCount?: number;
    currentSenderName?: string;
    initialConversations?: WhatsAppConversation[];
    initialBroadcasts?: WhatsAppBroadcastItem[];
    templates?: WhatsAppTemplateOption[];
    initialSelectedId?: string;
}

const getRouteQueryValue = (value?: string | string[]) =>
    Array.isArray(value) ? value[0] || '' : value || '';

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplateOption[] = [
    {
        id: 'tpl-admission',
        label: 'College Admission Announcement',
        category: 'Approved',
        tag: 'Announcement',
        description: 'Announce admission intake opening and key program tracks across Karpagam Institutions.',
        defaultHeading: 'Admissions Open for {{academic_year}} — Karpagam Institutions',
        defaultEventDate: 'Admissions Desk Open · Mon–Sat, 9:00 AM – 5:00 PM',
        defaultVenue: 'Karpagam Campus, Pollachi Main Road, Coimbatore',
        defaultCta: 'Call Central Admissions at +91 422 2980011 or reply INFO',
        body: 'Vanakkam {{student_name}}! {{message_title}} Applications are now open across Engineering, Arts & Science, Pharmacy, Management, and Architecture for {{academic_year}}. {{venue}} · {{event_date}}. {{cta_info}}',
    },
    {
        id: 'tpl-visit',
        label: 'Campus Visit Invitation',
        category: 'Approved',
        tag: 'Campus Visit',
        description: 'Invite prospective students & parents for a guided lab, hostel, and department tour.',
        defaultHeading: 'Guided Campus & Lab Visit Invitation',
        defaultEventDate: 'Saturday, 12/12/2026 · 10:00 AM',
        defaultVenue: 'Block A Admissions Lounge, Eachanari, Coimbatore',
        defaultCta: 'Confirm your visit slot via WhatsApp',
        body: 'Dear {{student_name}}, we invite you and your parents for a personalized Campus Visit at {{venue}} on {{event_date}}. {{message_title}} Experience our engineering labs, innovation centres, and hostel blocks firsthand. {{cta_info}}',
    },
    {
        id: 'tpl-openday',
        label: 'Admission Open Day',
        category: 'Approved',
        tag: 'Open Day Event',
        description: 'Regional & campus open day announcement for spot profile guidance and fee clarity.',
        defaultHeading: 'Karpagam Admission Open Day & Career Expo',
        defaultEventDate: 'Saturday, 19/12/2026 · 9:30 AM – 4:00 PM',
        defaultVenue: 'Karpagam Auditorium, Coimbatore',
        defaultCta: 'Register at desk for priority guidance',
        body: 'Greetings from Karpagam Institutions! Join {{message_title}} on {{event_date}} at {{venue}}. Meet Deans, explore UG/PG specializations for {{academic_year}}, and check merit scholarship eligibility. {{cta_info}}',
    },
    {
        id: 'tpl-course',
        label: 'Course Information',
        category: 'Approved',
        tag: 'Enquiry Follow-up',
        description: 'Share structured curriculum, specialization, and placement highlights for an enquired program.',
        defaultHeading: 'Program Syllabus & Career Pathways',
        defaultEventDate: 'Admissions Portal · karpagam.edu.in',
        defaultVenue: 'Karpagam Admissions Desk',
        defaultCta: 'Reply BROCHURE to receive the detailed prospectus PDF',
        body: 'Dear {{student_name}}, thank you for enquiring about {{course}} at {{institution}} for {{academic_year}}. {{message_title}} Visit {{event_date}} or review our prospectus to explore curriculum, industry labs, and placement support. {{cta_info}}',
    },
    {
        id: 'tpl-counselling',
        label: 'Counselling Session Invitation',
        category: 'Approved',
        tag: 'Counselling',
        description: 'Confirm or invite students to 1-on-1 Counsellor guidance sessions.',
        defaultHeading: '1-on-1 Admission Counselling Session',
        defaultEventDate: 'Flexible Morning & Afternoon Slots',
        defaultVenue: 'On-Campus Counselling Block / Video Consultation',
        defaultCta: 'Reply SLOT to pick your preferred time',
        body: 'Hello {{student_name}}, your admission counselling session for {{academic_year}} is ready to schedule. {{message_title}} Session Date: {{event_date}} · Mode/Venue: {{venue}}. Our Counsellor will review eligibility, fee slabs, and seat options. {{cta_info}}',
    },
    {
        id: 'tpl-scholarship',
        label: 'Scholarship Information',
        category: 'Approved',
        tag: 'Outreach',
        description: 'Communicate Chancellor Merit Scholarships, sibling concessions, and fee support.',
        defaultHeading: 'Merit Scholarship & Fee Concession Guidelines',
        defaultEventDate: 'Early Merit Evaluation Open',
        defaultVenue: 'Scholarship & Admissions Cell',
        defaultCta: 'Submit marksheet for instant slab evaluation',
        body: 'Greetings {{student_name}}! {{message_title}} Students applying for {{academic_year}} with strong 10th/12th/UG scores or Karpagam alumni/sibling ties may qualify for merit scholarship slabs. Verification Date: {{event_date}} at {{venue}}. {{cta_info}}',
    },
    {
        id: 'tpl-deadline',
        label: 'Application Deadline Reminder',
        category: 'Approved',
        tag: 'Deadline',
        description: 'Timely reminder for priority application submission and document verification cut-offs.',
        defaultHeading: 'Priority Application Window Closing Soon',
        defaultEventDate: 'Mon–Sat · 9:00 AM – 5:00 PM',
        defaultVenue: 'Central Admissions Office, Coimbatore',
        defaultCta: 'Complete form online or visit campus before deadline',
        body: 'Reminder {{student_name}}: {{message_title}} for {{academic_year}}. Visit {{venue}} ({{event_date}}) to submit pending documents and lock your preferred program choice. {{cta_info}}',
    },
];

export const DEFAULT_WHATSAPP_CONVERSATIONS: WhatsAppConversation[] = [
    {
        id: 'WA-CONV-1',
        initials: 'RM',
        studentName: 'Rakshitha Mohan',
        recordNumber: 'REC-2026-00118',
        mobile: '98942 61204',
        email: 'rakshitha.m@example.com',
        city: 'Udumalpet',
        parentLabel: 'Parent (Mother)',
        parentName: 'Meenakshi Mohan',
        parentMobile: '94421 88912',
        institutionShort: 'KCE',
        institutionFull: 'KCE — Karpagam College of Engineering',
        course: 'B.Tech Artificial Intelligence & Data Science',
        qualification: 'UG · 12th / HSC',
        marksSummary: 'Result Pending',
        stage: 'Interested',
        owner: 'Priya Nair',
        leadSource: 'Campus Outreach',
        callsAttempted: 2,
        callsConnected: 2,
        lastOutcome: 'Interested',
        followUpBadge: 'Due Today',
        followUpDate: '2026-12-07',
        lastTime: '8:20 AM',
        period: 'today',
        unreadCount: 1,
        permitted: true,
        messages: [
            {
                id: 'm-rm-1',
                direction: 'outgoing',
                senderName: 'Priya Nair',
                timeLabel: 'Yesterday · 4:10 PM',
                attachmentName: 'KCE_BTech_AIDS_2026.pdf',
                text: 'Vanakkam Rakshitha! Sharing the B.Tech AI & Data Science syllabus and placement highlights from Karpagam College of Engineering.',
            },
            {
                id: 'm-rm-2',
                direction: 'incoming',
                senderName: 'Rakshitha Mohan',
                timeLabel: 'Today · 8:20 AM',
                text: 'Mam, please share the Udumalpet transport route timings and hostel fee structure details.',
            },
        ],
    },
    {
        id: 'WA-CONV-2',
        initials: 'AR',
        studentName: 'Aishwarya Lakshmi R.',
        recordNumber: 'REC-2026-00114',
        mobile: '97890 44128',
        email: 'aishwarya.r@example.com',
        city: 'Pollachi',
        parentLabel: 'Parent (Father)',
        parentName: 'Raghavan R.',
        parentMobile: '94435 12098',
        institutionShort: 'KAHE',
        institutionFull: 'KAHE — Karpagam Academy of Higher Education',
        course: 'B.Sc. Biotechnology',
        qualification: 'UG · 12th / HSC',
        marksSummary: '94% Expected',
        stage: 'Contacted',
        owner: 'Priya Nair',
        leadSource: 'Website',
        callsAttempted: 1,
        callsConnected: 1,
        lastOutcome: 'Callback',
        followUpBadge: 'Tomorrow',
        followUpDate: '2026-12-08',
        lastTime: '7:05 PM',
        period: 'today',
        unreadCount: 1,
        permitted: true,
        messages: [
            {
                id: 'm-ar-1',
                direction: 'outgoing',
                senderName: 'Priya Nair',
                timeLabel: 'Yesterday · 5:00 PM',
                text: 'Hello Aishwarya, following up on your B.Sc. Biotechnology enquiry. Would you and your parents like to visit the campus labs this Saturday?',
            },
            {
                id: 'm-ar-2',
                direction: 'incoming',
                senderName: 'Aishwarya Lakshmi R.',
                timeLabel: 'Yesterday · 7:05 PM',
                text: 'Yes mam! My dad asked if we can schedule the campus visit on Saturday morning around 10:30 AM.',
            },
        ],
    },
    {
        id: 'WA-CONV-3',
        initials: 'NS',
        studentName: 'Nandhini Selvaraj',
        recordNumber: 'REC-2026-00112',
        mobile: '99421 77315',
        email: 'nandhini.s@example.com',
        city: 'Erode',
        parentLabel: 'Parent (Father)',
        parentName: 'Selvaraj K.',
        parentMobile: '94432 55410',
        institutionShort: 'KCE',
        institutionFull: 'KCE — Karpagam College of Engineering',
        course: 'B.E. Electronics & Communication Engineering',
        qualification: 'UG · 12th / HSC',
        marksSummary: '91% · 2026 Batch',
        stage: 'Interested',
        owner: 'Arunachalam S.',
        leadSource: 'Education Fair',
        callsAttempted: 2,
        callsConnected: 1,
        lastOutcome: 'Interested',
        followUpBadge: 'Due Today',
        followUpDate: '2026-12-07',
        lastTime: '6:10 PM',
        period: 'this_week',
        unreadCount: 1,
        permitted: true,
        messages: [
            {
                id: 'm-ns-1',
                direction: 'outgoing',
                senderName: 'Arunachalam S.',
                timeLabel: '2 days ago · 2:15 PM',
                text: 'Hello Nandhini, thank you for visiting the Karpagam stall at the Erode Education Fair. Sharing scholarship details for 90%+ cut-off students.',
            },
            {
                id: 'm-ns-2',
                direction: 'incoming',
                senderName: 'Nandhini Selvaraj',
                timeLabel: 'Yesterday · 6:10 PM',
                text: 'Received sir. Could you please confirm the last date for early merit seat reservation?',
            },
        ],
    },
    {
        id: 'WA-CONV-4',
        initials: 'SP',
        studentName: 'Sneha Parameswaran',
        recordNumber: 'REC-2026-00109',
        mobile: '98422 91043',
        email: 'sneha.p@example.com',
        city: 'Salem',
        parentLabel: 'Parent (Father)',
        parentName: 'Parameswaran V.',
        parentMobile: '94430 66218',
        institutionShort: 'KAHE',
        institutionFull: 'KAHE — Karpagam Academy of Higher Education',
        course: 'B.Pharm Pharmacy',
        qualification: 'UG · 12th / HSC',
        marksSummary: 'Result Pending',
        stage: 'Applied',
        owner: 'Priya Nair',
        leadSource: 'Digital Marketing',
        callsAttempted: 4,
        callsConnected: 3,
        lastOutcome: 'Interested',
        followUpBadge: 'Scheduled',
        followUpDate: '2026-12-09',
        lastTime: '9:45 AM',
        period: 'this_week',
        unreadCount: 0,
        permitted: true,
        messages: [
            {
                id: 'm-sp-1',
                direction: 'incoming',
                senderName: 'Sneha Parameswaran',
                timeLabel: '2 days ago · 11:20 AM',
                text: 'Mam I have submitted my online application form and uploaded my 10th marksheet.',
            },
            {
                id: 'm-sp-2',
                direction: 'outgoing',
                senderName: 'Priya Nair',
                timeLabel: 'Today · 9:45 AM',
                text: 'Hello Sneha, congratulations on submitting your B.Pharm application! Your document verification slot is confirmed.',
            },
        ],
    },
    {
        id: 'WA-CONV-5',
        initials: 'PV',
        studentName: 'Praveen Kumar Venkatesh',
        recordNumber: 'REC-2026-00103',
        mobile: '90037 64812',
        email: 'praveen.kv@example.com',
        city: 'Erode',
        parentLabel: 'Parent (Father)',
        parentName: 'Venkatesh M.',
        parentMobile: '94433 70219',
        institutionShort: 'KCE',
        institutionFull: 'KCE — Karpagam College of Engineering',
        course: 'B.E. Mechanical Engineering',
        qualification: 'UG · 12th / HSC',
        marksSummary: 'Result Pending',
        stage: 'Counselling',
        owner: 'Priya Nair',
        leadSource: 'Website',
        callsAttempted: 2,
        callsConnected: 2,
        lastOutcome: 'Counselling Needed',
        followUpBadge: 'Due Today',
        followUpDate: '2026-12-07',
        lastTime: '9:15 AM',
        period: 'this_month',
        unreadCount: 0,
        permitted: true,
        messages: [
            {
                id: 'm-pv-1',
                direction: 'outgoing',
                senderName: 'Priya Nair',
                timeLabel: 'Today · 9:15 AM',
                text: 'Hi Praveen, your video counselling link for B.E. Mechanical Engineering with Prof. Rajesh Kumar is ready for 3:00 PM today.',
            },
        ],
    },
    {
        id: 'WA-CONV-6',
        initials: 'HB',
        studentName: 'Harishankar Balasubramanian',
        recordNumber: 'REC-2026-00101',
        mobile: '98431 55210',
        email: 'harishankar.b@gmail.com',
        city: 'Coimbatore',
        parentLabel: 'Parent (Father)',
        parentName: 'Balasubramanian S.',
        parentMobile: '94430 11820',
        institutionShort: 'KCE',
        institutionFull: 'KCE — Karpagam College of Engineering',
        course: 'B.E. Computer Science & Engineering',
        qualification: 'UG · 12th / HSC',
        marksSummary: 'Result Pending',
        stage: 'Counselling',
        owner: 'Priya Nair',
        leadSource: 'Lisieux Career Camp',
        callsAttempted: 3,
        callsConnected: 2,
        lastOutcome: 'Callback',
        followUpBadge: 'Due Today',
        followUpDate: '2026-12-07',
        lastTime: '8:50 AM',
        period: 'today',
        unreadCount: 0,
        permitted: true,
        messages: [
            {
                id: 'm-hb-1',
                direction: 'outgoing',
                senderName: 'Priya Nair',
                timeLabel: '3 days ago · 3:30 PM',
                attachmentName: 'KCE_BE_CSE_Brochure_2026.pdf',
                text: 'Vanakkam Harishankar! Thank you for connecting with Karpagam College of Engineering during the Lisieux Career Camp. Sharing the B.E. CSE brochure as discussed with Mr. Balasubramanian.',
            },
            {
                id: 'm-hb-2',
                direction: 'incoming',
                senderName: 'Harishankar Balasubramanian',
                timeLabel: 'Yesterday · 5:45 PM',
                text: 'Thank you mam. My father and I are coming to the campus today at 11:00 AM for the counselling session and CSE lab visit.',
            },
            {
                id: 'm-hb-3',
                direction: 'outgoing',
                senderName: 'Prof. Rajesh Kumar',
                timeLabel: 'Today · 8:50 AM',
                text: 'Look forward to meeting you at Block A Admissions Lounge at 11:00 AM today. Please bring a copy of your 10th marksheet for merit slab check.',
            },
        ],
    },
];

export const DEFAULT_WHATSAPP_BROADCASTS: WhatsAppBroadcastItem[] = [
    {
        id: 'BC-2026-06',
        campaignName: 'AY 2027–28 Admission Outreach Campaign',
        title: 'Karpagam Institutions Admissions 2027–28',
        location: 'All',
        audience: 'All Cities / Districts (50 eligible)',
        templateName: 'College Admission Announcement',
        messageBody:
            'Vanakkam Santhosh Natarajan! Admissions Open for AY 2027–28 — Karpagam Institutions Applications are now open across Engineering, Arts & Science, Pharmacy, Management, and Architecture for AY 2027–28.',
        recipientCount: 50,
        deliveredCount: 50,
        readCount: 41,
        status: 'Sent (Demo)',
        sentAt: '2026-12-07 · 4:22 pm',
        period: 'today',
        createdBy: 'Prof. Rajesh Kumar',
    },
    {
        id: 'BC-2026-05',
        campaignName: 'Coimbatore Engineering Open Day',
        title: 'Karpagam Engineering Open Day — Coimbatore',
        location: 'Coimbatore',
        audience: 'Coimbatore (7 contacts)',
        templateName: 'Admission Open Day',
        messageBody:
            'Greetings from Karpagam Institutions! Join Karpagam Admission Open Day & Career Expo on Saturday, 19/12/2026 · 9:30 AM – 4:00 PM at Karpagam Auditorium, Coimbatore.',
        recipientCount: 7,
        deliveredCount: 7,
        readCount: 6,
        status: 'Sent (Demo)',
        sentAt: '2026-12-05 · 11:00 AM',
        period: 'week',
        createdBy: 'Priya Nair',
    },
    {
        id: 'BC-2026-04',
        campaignName: 'Salem & Erode Merit Scholarship Outreach',
        title: 'Chancellor Merit Scholarship Info',
        location: 'Salem',
        audience: 'Salem & Erode (4 contacts)',
        templateName: 'Scholarship Information',
        messageBody:
            'Greetings Priya! Merit Scholarship & Fee Concession Guidelines — Students applying for AY 2027–28 with strong 10th/12th/UG scores may qualify for merit scholarship slabs.',
        recipientCount: 4,
        deliveredCount: 0,
        readCount: 0,
        status: 'Scheduled (Demo)',
        sentAt: '2026-12-08 · 10:00 AM',
        period: 'today',
        createdBy: 'Priya Nair',
    },
    {
        id: 'BC-2026-03',
        campaignName: 'November Early Bird Engineering & AI Counselling Invite',
        title: 'Early Bird Counselling — Pollachi & Coimbatore',
        location: 'Pollachi',
        audience: 'Pollachi & Coimbatore (4 contacts)',
        templateName: 'Counselling Session Invitation',
        messageBody:
            'Hello Student, your 1-on-1 admission counselling session for AY 2027–28 is ready to schedule at Block A Admissions Lounge.',
        recipientCount: 4,
        deliveredCount: 4,
        readCount: 4,
        status: 'Sent (Demo)',
        sentAt: '2026-11-10 · 10:30 AM',
        period: 'month',
        createdBy: 'Arunachalam S.',
    },
    {
        id: 'BC-2026-02',
        campaignName: 'November PG & Pharmacy Application Window Reminder',
        title: 'Priority Application Window Closing Soon',
        location: 'All',
        audience: 'All Cities / Districts (6 contacts)',
        templateName: 'Application Deadline Reminder',
        messageBody:
            'Reminder: Priority Application Window Closing Soon for AY 2027–28. Visit Central Admissions Office, Coimbatore to complete document verification.',
        recipientCount: 6,
        deliveredCount: 6,
        readCount: 5,
        status: 'Sent (Demo)',
        sentAt: '2026-11-21 · 03:15 PM',
        period: 'month',
        createdBy: 'Dr. Kavitha Rajan',
    },
    {
        id: 'BC-2026-01',
        campaignName: 'Erode & Tiruppur Campus Visit Invitation',
        title: 'Weekend Guided Campus Tour — Erode Batch',
        location: 'Erode',
        audience: 'Erode & Tiruppur (4 contacts)',
        templateName: 'Campus Visit Invitation',
        messageBody:
            'Dear Student, we invite you and your parents for a personalized Campus Visit at Block A Admissions Lounge, Eachanari, Coimbatore.',
        recipientCount: 4,
        deliveredCount: 0,
        readCount: 0,
        status: 'Draft',
        sentAt: '2026-12-07 · 09:30 AM',
        period: 'today',
        createdBy: 'Deepika M.',
    },
];

const PERIOD_OPTIONS: { id: WhatsAppPeriodFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today' },
    { id: 'this_week', label: 'This Week' },
    { id: 'this_month', label: 'This Month' },
    { id: 'this_year', label: 'This Year' },
];

const stageBadgeClass = (stage: string) => {
    const normalized = stage.toLowerCase();
    if (normalized.includes('interested') || normalized.includes('admitted') || normalized.includes('applied')) {
        return 'badge-soft-green';
    }
    return 'badge-stage-warning badge-stage-warning--compact';
};

const getNameInitials = (name?: string) =>
    String(name || '')
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => part.charAt(0))
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'ST';

const getInstitutionShort = (name?: string) => {
    const cleaned = String(name || '').trim();
    if (!cleaned) return '—';
    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 4).toUpperCase();
    return words
        .filter((word) => !/^(of|and|the|for)$/i.test(word))
        .map((word) => word.charAt(0))
        .join('')
        .slice(0, 4)
        .toUpperCase();
};

const parseChatDate = (value?: string | number | null) => {
    if (value == null || value === '') return null;
    if (typeof value === 'number' || /^\d+$/.test(String(value).trim())) {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0) return null;
        // unix seconds vs milliseconds
        const date = new Date(n < 1e12 ? n * 1000 : n);
        return Number.isNaN(date.getTime()) ? null : date;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

const parseMessageDate = (
    timestamp?: string | number | null,
    timeLabel?: string | null
): Date | null => {
    const fromTimestamp = parseChatDate(timestamp);
    if (fromTimestamp) return fromTimestamp;

    const raw = String(timeLabel || '').trim();
    if (!raw) return null;
    const dmyMatch = raw.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s*·\s*(\d{1,2}):(\d{2})\s*(AM|PM)?$/i
    );
    if (dmyMatch) {
        const day = Number(dmyMatch[1]);
        const month = Number(dmyMatch[2]) - 1;
        const year = Number(dmyMatch[3]);
        let hours = Number(dmyMatch[4]);
        const minutes = Number(dmyMatch[5]);
        const meridiem = (dmyMatch[6] || '').toUpperCase();
        if (meridiem === 'PM' && hours < 12) hours += 12;
        if (meridiem === 'AM' && hours === 12) hours = 0;
        const parsed = new Date(year, month, day, hours, minutes, 0, 0);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return parseChatDate(raw);
};

/** Same format everywhere in chat list: "12/12/2026 · 3:45 PM" */
const formatChatTime = (iso?: string | number | null) => {
    if (iso == null || iso === '') return '';
    const date = parseChatDate(iso);
    if (!date) {
        const raw = String(iso).trim();
        return raw || '';
    }
    const datePart = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    const timePart = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${datePart} · ${timePart}`;
};

const derivePeriodFromDate = (iso?: string | number | null): Exclude<WhatsAppPeriodFilter, 'all'> => {
    const date = parseChatDate(iso);
    if (!date) return 'this_year';
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffMs = startOfToday.getTime() - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'today';
    if (diffDays < 7) return 'this_week';
    if (diffDays < 31) return 'this_month';
    return 'this_year';
};

const getSimpleDeliveryLabel = (status?: string | null, failureReason?: string | null) => {
    const normalized = String(status || '').trim().toLowerCase();
    const reason = String(failureReason || '').trim();
    const isFailed =
        Boolean(reason) ||
        normalized.includes('fail') ||
        normalized.includes('error') ||
        normalized.includes('undeliver') ||
        normalized === 'rejected';
    if (isFailed) return 'Failed';
    if (!normalized) return '';
    if (normalized === 'read') return 'Read';
    return 'Sent';
};

const MEDIA_MESSAGE_TYPES = new Set(['image', 'video', 'audio', 'document', 'pdf', 'file', 'sticker']);

const getAttachmentKind = (
    messageType?: string,
    mimeType?: string,
    fileName?: string,
    headerType?: string,
    fileUrl?: string
): WhatsAppAttachmentKind | undefined => {
    const type = String(messageType || '').toLowerCase();
    const header = String(headerType || '').toLowerCase();
    const mime = String(mimeType || '').toLowerCase();
    const name = String(fileName || '').toLowerCase();
    const cleanUrl = String(fileUrl || '').split(/[?#]/)[0].toLowerCase();
    const ref = name || cleanUrl;

    if (
        type.includes('image') ||
        header.includes('image') ||
        mime.startsWith('image/') ||
        /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(ref) ||
        /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(cleanUrl)
    ) {
        return 'image';
    }
    if (
        type.includes('video') ||
        header.includes('video') ||
        mime.startsWith('video/') ||
        /\.(mp4|mov|avi|webm|mkv)$/i.test(ref) ||
        /\.(mp4|mov|avi|webm|mkv)$/i.test(cleanUrl)
    ) {
        return 'video';
    }
    if (
        type.includes('audio') ||
        header.includes('audio') ||
        mime.startsWith('audio/') ||
        /\.(mp3|wav|ogg|m4a|aac)$/i.test(ref) ||
        /\.(mp3|wav|ogg|m4a|aac)$/i.test(cleanUrl)
    ) {
        return 'audio';
    }
    if (
        type.includes('pdf') ||
        header.includes('pdf') ||
        mime.includes('pdf') ||
        ref.endsWith('.pdf') ||
        cleanUrl.endsWith('.pdf')
    ) {
        return 'pdf';
    }
    if (
        type.includes('document') ||
        header.includes('document') ||
        type === 'file' ||
        header === 'file' ||
        mime.includes('officedocument') ||
        mime.includes('msword') ||
        mime.includes('spreadsheet') ||
        /\.(docx?|xlsx?|pptx?|txt|csv|zip|rar)$/i.test(ref) ||
        /\.(docx?|xlsx?|pptx?|txt|csv|zip|rar)$/i.test(cleanUrl)
    ) {
        return 'document';
    }
    return undefined;
};

const resolveAttachmentUrl = (item: any) =>
    String(
        item?.attachmentUrl ||
        item?.fileUrl ||
        item?.mediaUrl ||
        item?.documentUrl ||
        item?.file_url ||
        item?.media_url ||
        item?.downloadUrl ||
        item?.localPath ||
        ''
    ).trim();

const resolveAttachmentName = (item: any) =>
    String(
        item?.attachmentName ||
        item?.fileName ||
        item?.filename ||
        item?.documentName ||
        item?.mediaFileName ||
        (typeof item?.file === 'object' ? item?.file?.name : '') ||
        ''
    ).trim();

const extractFileNameFromUrl = (url?: string) => {
    const raw = String(url || '').trim();
    if (!raw) return '';
    const withoutQueryOrHash = raw.split(/[?#]/)[0];
    const segment = withoutQueryOrHash.split('/').filter(Boolean).pop() || '';
    if (!segment) return '';
    try {
        return decodeURIComponent(segment);
    } catch {
        return segment;
    }
};

const downloadAttachmentFile = async (url: string, fileName: string) => {
    if (!url) return;
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Download failed');
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName || 'download';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
    } catch (error) {
        console.log('Attachment download error:', error);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName || 'download';
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
    }
};

const mapWhatsAppApiMessage = (item: any): WhatsAppMessageItem => {
    const senderType = String(item?.senderType || '').toLowerCase();
    const isOutgoing = senderType === 'staff' || senderType === 'system' || senderType === 'bot';
    const deliveryStatus = getSimpleDeliveryLabel(item?.deliveryStatus, item?.failureReason);
    const messageType = item?.messageType ? String(item.messageType) : undefined;
    const headerType = String(item?.headerType || item?.header_type || '').trim().toLowerCase();
    const mimeType = String(item?.mimeType || item?.contentType || item?.mediaMimeType || '');
    const attachmentUrl = resolveAttachmentUrl(item);
    const attachmentName = resolveAttachmentName(item) || extractFileNameFromUrl(attachmentUrl);
    const normalizedType = String(messageType || '').toLowerCase();
    const hasMediaPayload =
        Boolean(attachmentName) ||
        Boolean(attachmentUrl) ||
        MEDIA_MESSAGE_TYPES.has(normalizedType) ||
        MEDIA_MESSAGE_TYPES.has(headerType);
    const attachmentKind = hasMediaPayload
        ? getAttachmentKind(messageType, mimeType, attachmentName, headerType, attachmentUrl) ||
        (normalizedType === 'document' || headerType === 'document'
            ? 'document'
            : attachmentUrl
                ? 'file'
                : undefined)
        : undefined;

    const rawTimestamp = item?.timestamp ?? item?.createdAt ?? item?.lastMessageTime ?? undefined;

    return {
        id: String(item?.id ?? item?.watiMessageId ?? `msg-${Date.now()}`),
        direction: isOutgoing ? 'outgoing' : 'incoming',
        text: String(item?.text || ''),
        senderName: String(item?.senderName || (isOutgoing ? 'Staff' : 'Contact')),
        // Prefer ISO timestamp; displayTime is fallback only
        timeLabel: formatChatTime(rawTimestamp) || String(item?.displayTime || ''),
        timestamp: rawTimestamp,
        messageType,
        attachmentName: hasMediaPayload && attachmentName ? attachmentName : undefined,
        attachmentUrl: hasMediaPayload && attachmentUrl ? attachmentUrl : undefined,
        attachmentKind,
        deliveryStatus: deliveryStatus || undefined,
    };
};

const mapWhatsAppApiTemplate = (item: any): WhatsAppTemplateOption => {
    const name = String(
        item?.name || item?.watiTemplateName || item?.templateName || item?.label || item?.code || ''
    ).trim();
    const title = String(item?.title || item?.defaultHeading || item?.heading || '').trim();
    const label = name || title || 'Template';
    const body = String(item?.body || item?.content || item?.message || item?.text || '').trim();

    const attachmentUrl = String(item?.attachmentUrl || item?.attachment_url || '').trim();
    const attachmentName = String(item?.attachmentName || item?.attachment || '').trim();
    const headerType = String(item?.headerType || item?.header_type || '').trim().toLowerCase();
    const attachmentType = String(item?.attachmentType || item?.attachment_type || headerType || '')
        .trim()
        .toLowerCase();

    return {
        id: String(item?.id ?? name ?? label),
        label,
        category: String(item?.category || item?.watiStatus || item?.status || 'Approved'),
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
        approved:
            item?.approved === true ||
            String(item?.watiStatus || '').toUpperCase() === 'APPROVED' ||
            item?.active === true,
    };
};

const resolveTemplateMediaKind = (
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

const fillTemplatePlaceholders = (text: string, studentName: string, city = '') => {
    const name = String(studentName || 'Contact').trim() || 'Contact';
    const cityValue = city && city !== '—' ? city : '';

    return String(text || '')
        .replace(/\{\{\s*1\s*\}\}/g, name)
        .replace(/\{\{\s*student_name\s*\}\}/gi, name)
        .replace(/\{\{\s*name\s*\}\}/gi, name)
        .replace(/\{\{\s*city\s*\}\}/gi, cityValue);
};

const getRawMessageTimestamp = (item: any): number => {
    const raw =
        item?.timestamp ??
        item?.createdAt ??
        item?.created_at ??
        item?.sentAt ??
        item?.receivedAt ??
        item?.lastMessageTime ??
        item?.updatedAt;
    const parsed = parseMessageDate(raw, item?.displayTime ?? item?.timeLabel);
    if (parsed) return parsed.getTime();
    return 0;
};

const getRawMessageSortRank = (item: any): number => {
    const ts = getRawMessageTimestamp(item);
    if (ts > 0) return ts;
    const numId = Number(item?.id);
    return Number.isFinite(numId) ? numId : 0;
};

const sortMessagesByTimestamp = (rawList: any[]) =>
    [...rawList].sort((a, b) => {
        const aTime = getRawMessageTimestamp(a);
        const bTime = getRawMessageTimestamp(b);
        if (aTime !== bTime) return aTime - bTime;
        const aId = Number(a?.id || 0);
        const bId = Number(b?.id || 0);
        if (Number.isFinite(aId) && Number.isFinite(bId) && aId !== bId) {
            return aId - bId;
        }
        return 0;
    });

const isOptimisticMessageSuperseded = (
    opt: WhatsAppMessageItem,
    incoming: WhatsAppMessageItem[]
) => {
    if (!String(opt?.id || '').startsWith('wa-msg-')) return false;
    const optText = String(opt.text || '').trim();
    const optAttach = String(opt.attachmentName || '').trim();
    const optTime = getRawMessageTimestamp(opt);
    return incoming.some((srv) => {
        if (String(srv?.id || '').startsWith('wa-msg-')) return false;
        if (srv.direction !== opt.direction) return false;
        const textMatches = Boolean(optText) && String(srv.text || '').trim() === optText;
        const attachMatches =
            Boolean(optAttach) && String(srv.attachmentName || '').trim() === optAttach;
        if (!textMatches && !attachMatches) return false;
        const srvTime = getRawMessageTimestamp(srv);
        if (!optTime || !srvTime) return true;
        return Math.abs(srvTime - optTime) <= 5 * 60 * 1000;
    });
};

const mergeChronologicalMessages = (
    existing: WhatsAppMessageItem[],
    incoming: WhatsAppMessageItem[]
): WhatsAppMessageItem[] => {
    const byId = new Map<string, WhatsAppMessageItem>();
    for (const msg of existing) {
        if (!msg?.id) continue;
        if (isOptimisticMessageSuperseded(msg, incoming)) continue;
        byId.set(String(msg.id), msg);
    }
    for (const msg of incoming) {
        if (msg?.id) byId.set(String(msg.id), msg);
    }
    return sortMessagesByTimestamp(Array.from(byId.values()));
};

const extractMessagesPagination = (
    res: any,
    loadedCount: number,
    currentPage: number,
    pageSize: number
) => {
    const meta =
        res?.meta ??
        res?.data?.meta ??
        res?.pagination ??
        res?.data?.pagination ??
        {};
    const effectivePageSize =
        Number(meta?.pageSize ?? meta?.page_size ?? meta?.limit ?? 0) || pageSize;
    const total = Number(meta?.total ?? meta?.count ?? meta?.totalCount ?? res?.total ?? 0);
    const totalPages = Number(
        meta?.totalPages ??
            meta?.total_pages ??
            meta?.lastPage ??
            meta?.last_page ??
            (total > 0 ? Math.ceil(total / Math.max(effectivePageSize, 1)) : 0)
    );
    let hasMore = false;
    if (meta?.hasMore !== undefined || meta?.has_more !== undefined) {
        hasMore = Boolean(meta?.hasMore ?? meta?.has_more);
    } else if (meta?.next !== undefined) {
        hasMore = Boolean(meta?.next);
    } else if (totalPages > 0) {
        hasMore = currentPage < totalPages;
    } else if (loadedCount === effectivePageSize) {
        hasMore = true;
    }
    if (totalPages > 0 && currentPage >= totalPages) {
        hasMore = false;
    }
    return { total, totalPages, hasMore, effectivePageSize };
};

const mapWhatsAppContactToConversation = (item: any): WhatsAppConversation => {
    const studentName = String(item?.studentName || 'Unknown');
    const institutionFull = String(item?.interestedInstitution || '');
    const lastMessage = String(item?.lastMessage || '').trim();
    // Prefer API lastMessageTime for list right-side clock
    const timeSource =
        item?.lastMessageTime ??
        item?.last_message_time ??
        item?.updatedAt ??
        item?.createdAt ??
        null;
    const owner = String(item?.assignedToName || '').trim() || 'Unassigned';

    return {
        id: String(item?.id ?? item?.enquiryId ?? ''),
        initials: getNameInitials(studentName),
        studentName,
        recordNumber: String(item?.enquiryId || item?.id || '—'),
        mobile: String(item?.mobile || item?.mobileNormalized || ''),
        email: String(item?.email || ''),
        city: String(item?.city || '—'),
        parentName: String(item?.parentName || ''),
        parentMobile: String(item?.parentMobile || ''),
        institutionShort: getInstitutionShort(institutionFull),
        institutionFull: institutionFull || undefined,
        course: String(item?.interestedCourse || '—'),
        qualification: [item?.educationLevel, item?.currentQualification].filter(Boolean).join(' · ') || undefined,
        marksSummary: item?.tenthPercentage ? `${item.tenthPercentage}%` : item?.resultPending ? 'Result Pending' : undefined,
        stage: String(item?.admissionStage || 'New'),
        owner: String(owner),
        leadSource: String(item?.enquirySource || ''),
        callsAttempted: Number(item?.callAttempts ?? 0),
        callsConnected: Number(item?.successfulContacts ?? item?.callsCompleted ?? 0),
        lastOutcome: item?.callOutcome ? String(item.callOutcome) : undefined,
        followUpBadge: item?.followUpStatus ? String(item.followUpStatus) : undefined,
        followUpDate: item?.nextFollowUpDate ? String(item.nextFollowUpDate) : undefined,
        lastTime: formatChatTime(timeSource),
        lastMessagePreview: lastMessage || undefined,
        lastMessageDirection: item?.lastMessageDirection ? String(item.lastMessageDirection) : undefined,
        period: derivePeriodFromDate(timeSource),
        unreadCount: Number(item?.unreadCount ?? 0),
        permitted: item?.whatsappOptIn !== false,
        messages: [],
    };
};

const CLEAR_CLOSE_BTN_CLASS =
    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#d1d5db] bg-white text-[#1f2937] shadow-sm transition-colors hover:border-[#9ca3af] hover:bg-[#f3f4f6] hover:text-[#111827] dark:border-[#374151] dark:bg-[#0e1726] dark:text-gray-200 dark:hover:bg-[#1f2937]';

const toContactDetailData = (conv: WhatsAppConversation): ContactDetailData => ({
    id: conv.id,
    studentName: conv.studentName,
    statusBadge: conv.stage,
    recordNumber: conv.recordNumber,
    academicYear: '2027–28',
    leadSource: conv.leadSource || 'Website',
    owner: conv.owner,
    callsAttempted: conv.callsAttempted ?? 1,
    callsConnected: conv.callsConnected ?? 1,
    lastOutcome: conv.lastOutcome || 'Interested',
    nextAction: 'Follow-up via WhatsApp / Counselling Lounge',
    assignedOwner: conv.owner,
    followUpOwner: conv.owner,
    assignedDate: formatDisplayDate(conv.followUpDate || '2026-12-05'),
    createdDate: formatDisplayDate('2026-12-04'),
    mobile: conv.mobile,
    email: conv.email || '',
    city: conv.city,
    parentName: conv.parentName || '',
    parentRelation: 'Father',
    parentMobile: conv.parentMobile || '',
    qualification: conv.qualification || 'UG · 12th / HSC',
    resultMarks: conv.marksSummary || 'Result Pending',
    institution: conv.institutionFull || conv.institutionShort,
    course: conv.course,
});

const WhatsAppWorkspace: React.FC<WhatsAppWorkspaceProps> = ({
    title = 'WhatsApp',
    subtitle = 'Academic Year AY 2027–28',
    scopeLabel = 'All Scope',
    permittedCount: permittedCountProp,
    currentSenderName = 'Prof. Rajesh Kumar',
    initialConversations,
    initialBroadcasts = DEFAULT_WHATSAPP_BROADCASTS,
    templates: templatesProp,
    initialSelectedId = '',
}) => {
    const router = useRouter();
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const messagesBodyRef = useRef<HTMLDivElement>(null);
    const chatListRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const processedContactKey = useRef<string | null>(null);
    const scrolledListContactId = useRef<string | null>(null);
    const loadedMessagesContactIds = useRef<Set<string>>(new Set());
    const pendingScrollContactId = useRef<string | null>(null);
    const pendingScrollToFailedRef = useRef<{ contactId: string; messageId?: string } | null>(null);
    const failedHighlightTimerRef = useRef<number | null>(null);
    const messagesRequestId = useRef(0);
    const contactsRequestId = useRef(0);
    const silentContactsRequestId = useRef(0);
    const silentMessagesRequestId = useRef(0);
    const isPollingRef = useRef(false);
    const filteredAudienceCache = useRef<{
        route: string;
        contacts: AudienceStudentOption[];
    } | null>(null);
    const skipContactFetch = Boolean(initialConversations);
    const skipTemplateFetch = Boolean(templatesProp);
    const WHATSAPP_POLL_INTERVAL_MS = 5000;
    const WHATSAPP_MESSAGE_PAGE_SIZE = 20;
    const skipNextAutoScrollRef = useRef(false);

    const [state, setState] = useSetState({
        activeView: 'chats' as 'chats' | 'broadcasts',
        conversations: initialConversations || [],
        broadcasts: initialBroadcasts,
        templates: templatesProp || [],
        selectedId: initialSelectedId,
        searchQuery: '',
        scopeTab: 'permitted' as 'all' | 'permitted' | 'unread' | 'failed',
        periodFilter: 'all' as WhatsAppPeriodFilter,
        showSnapshot: false,
        mobileShowThread: false,
        draftMessage: '',
        pendingAttachment: '',
        pendingAttachmentFile: null as File | null,
        selectedTemplateId: null as number | null,
        selectedTemplateLabel: '',
        selectedTemplateTitle: '',
        selectedTemplateBody: '',
        selectedTemplateAttachmentType: '',
        selectedTemplateAttachmentName: '',
        selectedTemplateAttachmentUrl: '',
        templateSearch: '',
        templateAttachmentType: TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
        isSendingMessage: false,
        showTemplatesPopover: false,
        showCallModal: false,
        showStageModal: false,
        showDetailSidebar: false,
        createBroadcastSignal: 0,
        broadcastAudienceContacts: null as AudienceStudentOption[] | null,
        broadcastSelectedContactIds: [] as string[],
        broadcastSelectedContacts: [] as AudienceStudentOption[],
        isLoadingContacts: !skipContactFetch,
        isLoadingMessages: false,
        isLoadingMoreMessages: false,
        messagePageByContact: {} as Record<string, number>,
        messageLatestPageByContact: {} as Record<string, number>,
        messageDirectionByContact: {} as Record<string, 'asc' | 'desc'>,
        hasMoreMessagesByContact: {} as Record<string, boolean>,
        totalMessagesByContact: {} as Record<string, number>,
        isLoadingTemplates: !skipTemplateFetch,
        permittedCount: permittedCountProp ?? 0,
        unreadTotal: 0,
        failedMessages: [] as any[],
        failedCount: 0,
        isLoadingFailed: false,
        selectedFailedId: '' as string,
        highlightedFailedId: '' as string,
    });

    const conversations: WhatsAppConversation[] = state.conversations;
    const conversationsRef = useRef(conversations);
    conversationsRef.current = conversations;
    const stateRef = useRef(state);
    stateRef.current = state;
    const broadcasts: WhatsAppBroadcastItem[] = state.broadcasts;
    const templates: WhatsAppTemplateOption[] = state.templates;
    const permittedCount = state.permittedCount;
    const routeContactId = getRouteQueryValue(router.query.contactId);
    const routeContactIds = String(getRouteQueryValue(router.query.contactIds) || '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
    const routeView = getRouteQueryValue(router.query.view);
    const routeAudience = getRouteQueryValue(router.query.audience);
    const routePhone = getRouteQueryValue(router.query.phone).replace(/\D/g, '');
    const routeContactName = getRouteQueryValue(router.query.contactName);
    const routeRecordNumber = getRouteQueryValue(router.query.recordNumber);
    const routeEmail = getRouteQueryValue(router.query.email);
    const routeCity = getRouteQueryValue(router.query.city);
    const routeInstitution = getRouteQueryValue(router.query.institution);
    const routeCourse = getRouteQueryValue(router.query.course);
    const routeStage = getRouteQueryValue(router.query.stage);
    const routeOwner = getRouteQueryValue(router.query.owner);

    const debouncedSearch = useDebounce(state.searchQuery, 500);
    const debouncedTemplateSearch = useDebounce(state.templateSearch, 300);
    const effectiveTemplateSearch = state.templateSearch.trim() ? debouncedTemplateSearch.trim() : '';

    const loadWhatsAppContacts = async (
        mode: 'all' | 'permitted' | 'unread' = 'permitted',
        datePreset: WhatsAppPeriodFilter = 'all',
        options?: { preserveSelection?: boolean; search?: string }
    ) => {
        if (skipContactFetch) return;

        const requestId = ++contactsRequestId.current;
        pendingScrollContactId.current = null;
        const search = String(options?.search ?? debouncedSearch ?? '').trim();

        try {
            setState({ isLoadingContacts: true, scopeTab: mode, periodFilter: datePreset });
            const res: any = await Models.whatsapp.whatsapp_contact_list(1, mode, datePreset, search);
            if (requestId !== contactsRequestId.current) return;

            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(rawList) ? rawList : []).map(mapWhatsAppContactToConversation);
            // Keep already-loaded threads so contact refresh doesn't wipe chat history
            const prevById = new Map(conversationsRef.current.map((c) => [String(c.id), c]));
            const merged = mapped.map((contact: WhatsAppConversation) => {
                const prev = prevById.get(String(contact.id));
                if (!prev?.messages?.length) return contact;
                const prevLastMsg = prev.messages[prev.messages.length - 1];
                const previewChanged =
                    Boolean(contact.lastMessagePreview) &&
                    contact.lastMessagePreview !== prev.lastMessagePreview &&
                    contact.lastMessagePreview !== prevLastMsg?.text;
                if (previewChanged) {
                    loadedMessagesContactIds.current.delete(String(contact.id));
                }
                return {
                    ...contact,
                    messages: previewChanged ? [] : prev.messages,
                    lastMessagePreview: contact.lastMessagePreview || prev.lastMessagePreview,
                    lastMessageDirection: contact.lastMessageDirection || prev.lastMessageDirection,
                    lastTime: contact.lastTime || prev.lastTime,
                };
            });
            const meta = res?.meta || {};
            const routeId = String(routeContactId || '').trim();
            const currentSelectedId = options?.preserveSelection
                ? state.selectedId || initialSelectedId
                : initialSelectedId;
            const preferredId = routeId || currentSelectedId;
            const nextSelectedId =
                preferredId &&
                merged.some((c: WhatsAppConversation) => String(c.id) === String(preferredId))
                    ? String(preferredId)
                    : '';

            const nextUnreadTotal = Number(
                meta.unreadTotal ??
                (mode === 'unread'
                    ? merged.length
                    : merged.filter((c: WhatsAppConversation) => c.unreadCount > 0).length)
            );

            setState({
                conversations: merged,
                selectedId: nextSelectedId,
                ...(routeId && String(nextSelectedId) === routeId
                    ? { activeView: 'chats' as const, mobileShowThread: true }
                    : {}),
                scopeTab: mode,
                periodFilter: datePreset,
                permittedCount: Number(
                    meta.permittedTotal ?? (mode === 'permitted' ? merged.length : permittedCount)
                ),
                unreadTotal: nextUnreadTotal,
                isLoadingContacts: false,
            });

            // Always refresh open thread from API after contact list reload
            if (nextSelectedId) {
                loadedMessagesContactIds.current.delete(String(nextSelectedId));
                loadConversationMessages(String(nextSelectedId));
            }
        } catch (error) {
            if (requestId !== contactsRequestId.current) return;
            console.log('whatsapp_contact_list error:', error);
            setState({
                conversations: [],
                selectedId: '',
                isLoadingContacts: false,
            });
        }
    };

    const loadFailedMessages = async (
        datePreset: WhatsAppPeriodFilter = 'all',
        search = ''
    ) => {
        if (skipContactFetch) return;

        const requestId = ++contactsRequestId.current;
        try {
            setState({ isLoadingFailed: true, scopeTab: 'failed', periodFilter: datePreset });
            const res: any = await Models.whatsapp.sent_message_list({
                delivery_status: 'failed',
                pagination: false,
                date_preset: datePreset || 'all',
                search: search.trim() || undefined,
            });
            if (requestId !== contactsRequestId.current) return;

            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const rows = Array.isArray(rawList) ? rawList : [];
            const meta = res?.meta || {};
            setState({
                failedMessages: rows,
                failedCount: Number(meta.total ?? rows.length),
                isLoadingFailed: false,
                scopeTab: 'failed',
                periodFilter: datePreset,
            });
        } catch (error) {
            if (requestId !== contactsRequestId.current) return;
            console.log('loadFailedMessages error:', error);
            setState({
                failedMessages: [],
                failedCount: 0,
                isLoadingFailed: false,
            });
        }
    };

    const scrollToFailedMessage = (preferredMessageId?: string) => {
        const container = messagesBodyRef.current;
        if (!container) return false;

        let target: HTMLElement | null = null;
        if (preferredMessageId) {
            const nodes = container.querySelectorAll<HTMLElement>('[data-message-id]');
            for (let i = 0; i < nodes.length; i++) {
                if (nodes[i].getAttribute('data-message-id') === preferredMessageId) {
                    target = nodes[i];
                    break;
                }
            }
        }
        if (!target) {
            const failedNodes = container.querySelectorAll<HTMLElement>('[data-message-failed="true"]');
            if (failedNodes.length > 0) {
                target = failedNodes[failedNodes.length - 1];
            }
        }
        if (!target) return false;

        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const targetId = target.getAttribute('data-message-id') || '';
        if (targetId) {
            setState({ highlightedFailedId: targetId });
            if (failedHighlightTimerRef.current) {
                window.clearTimeout(failedHighlightTimerRef.current);
            }
            failedHighlightTimerRef.current = window.setTimeout(() => {
                setState({ highlightedFailedId: '' });
            }, 2400);
        }
        return true;
    };

    const scheduleScrollToFailed = (preferredMessageId?: string) => {
        window.requestAnimationFrame(() => {
            scrollToFailedMessage(preferredMessageId);
            window.setTimeout(() => scrollToFailedMessage(preferredMessageId), 120);
        });
    };

    const handleSelectFailedMessage = (msg: any) => {
        const contactId = msg?.contactId ? String(msg.contactId) : '';
        const messageId = msg?.id != null ? String(msg.id) : undefined;
        setState({ selectedFailedId: messageId || '' });
        if (!contactId) return;

        pendingScrollToFailedRef.current = { contactId, messageId };
        skipNextAutoScrollRef.current = true;

        const isAlreadyOpen = String(state.selectedId) === contactId;
        const exists = conversationsRef.current.some((c) => String(c.id) === contactId);
        if (exists) {
            handleSelectConversation(contactId);
            if (isAlreadyOpen) {
                scheduleScrollToFailed(messageId);
            }
            return;
        }

        const displayName = String(msg?.studentName || msg?.waId || `Contact #${contactId}`);
        const tempConv: WhatsAppConversation = {
            id: contactId,
            initials: getNameInitials(displayName),
            studentName: displayName,
            recordNumber: String(msg?.enquiryId || contactId),
            mobile: String(msg?.waId || msg?.mobile || ''),
            email: '',
            city: '—',
            institutionShort: '—',
            course: '—',
            stage: 'New',
            owner: String(msg?.senderName || currentSenderName),
            lastTime: String(msg?.displayTime || formatChatTime(msg?.timestamp) || ''),
            period: derivePeriodFromDate(msg?.timestamp),
            unreadCount: 0,
            permitted: true,
            messages: [],
        };

        setState({
            conversations: [...conversationsRef.current, tempConv],
            selectedId: contactId,
            mobileShowThread: true,
            showTemplatesPopover: false,
        });
        loadedMessagesContactIds.current.delete(contactId);
        loadConversationMessages(contactId);
    };

    useEffect(() => {
        if (skipContactFetch) return;
        const search = String(debouncedSearch || '').trim();
        if (state.scopeTab === 'failed') {
            loadFailedMessages(state.periodFilter, search);
            return;
        }
        loadWhatsAppContacts(state.scopeTab, state.periodFilter, { search });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [skipContactFetch, debouncedSearch]);



    useEffect(() => {
        if (skipTemplateFetch) return;

        let cancelled = false;

        const loadWhatsAppTemplates = async () => {
            try {
                setState({ isLoadingTemplates: true });
                const attachmentType = String(state.templateAttachmentType?.value || '').trim();
                const res: any = await Models.whatsapp.template_list(
                    1,
                    effectiveTemplateSearch,
                    attachmentType
                );
                if (cancelled) return;

                const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
                const mapped = (Array.isArray(rawList) ? rawList : [])
                    .filter((item: any) => String(item?.watiStatus || '').trim().toUpperCase() !== 'DELETED')
                    .map(mapWhatsAppApiTemplate);

                setState({
                    templates: mapped,
                    isLoadingTemplates: false,
                });
            } catch (error) {
                if (cancelled) return;
                console.log('whatsapp.template_list error:', error);
                setState({
                    templates: [],
                    isLoadingTemplates: false,
                });
            }
        };

        loadWhatsAppTemplates();

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [skipTemplateFetch, effectiveTemplateSearch, state.templateAttachmentType?.value]);

    // Deep-link: /apps/chat?contactId=14 (with or without phone)
    useEffect(() => {
        if (!router.isReady) return;

        const contactId = String(routeContactId || '').trim();
        const phone = String(routePhone || '').trim();
        if (!contactId && !phone) return;

        const contactKey = `${contactId}|${phone}|${routeRecordNumber}`;
        if (processedContactKey.current === contactKey) return;

        // Wait until contact list finished loading before matching by id-only
        if (contactId && !phone && state.isLoadingContacts) return;

        const existingConversation = conversationsRef.current.find(
            (conversation) =>
                (contactId && String(conversation.id) === contactId) ||
                (phone && conversation.mobile.replace(/\D/g, '') === phone)
        );

        // contactId in URL but not in list yet — keep waiting for contacts
        if (contactId && !phone && !existingConversation) return;

        processedContactKey.current = contactKey;

        const selectedId = existingConversation?.id || `CRM-${contactId || phone}`;
        const nextConversations = existingConversation
            ? conversationsRef.current.map((conversation) =>
                conversation.id === selectedId ? { ...conversation, unreadCount: 0 } : conversation
            )
            : [
                ...conversationsRef.current,
                {
                    id: selectedId,
                    initials:
                        routeContactName
                            .split(/\s+/)
                            .filter(Boolean)
                            .map((part) => part.charAt(0))
                            .slice(0, 2)
                            .join('')
                            .toUpperCase() || 'ST',
                    studentName: routeContactName || 'Contact',
                    recordNumber: routeRecordNumber || contactId || `CRM-${phone}`,
                    mobile: phone,
                    email: routeEmail,
                    city: routeCity || '—',
                    institutionShort: routeInstitution || '—',
                    institutionFull: routeInstitution || undefined,
                    course: routeCourse || '—',
                    stage: routeStage || 'New',
                    owner: routeOwner || currentSenderName,
                    lastTime: 'Just now',
                    period: 'today' as const,
                    unreadCount: 0,
                    permitted: true,
                    messages: [],
                },
            ];

        setState({
            activeView: 'chats',
            conversations: nextConversations,
            selectedId,
            searchQuery: '',
            scopeTab: 'permitted',
            periodFilter: 'all',
            mobileShowThread: true,
            showTemplatesPopover: false,
        });
        // useSetState creates a new setter on each render; route parameters drive this effect.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        router.isReady,
        routeContactId,
        routePhone,
        routeContactName,
        routeRecordNumber,
        routeEmail,
        routeCity,
        routeInstitution,
        routeCourse,
        routeStage,
        routeOwner,
        state.isLoadingContacts,
        state.conversations,
    ]);

    // Deep-link: scroll left chat list so the selected contact is visible
    useLayoutEffect(() => {
        const contactId = String(routeContactId || '').trim();
        if (!router.isReady || !contactId) return;
        if (state.isLoadingContacts || state.activeView !== 'chats') return;
        if (String(state.selectedId) !== contactId) return;
        if (scrolledListContactId.current === contactId) return;

        const scrollSelectedIntoView = () => {
            const list = chatListRef.current;
            if (!list) return false;
            const item = list.querySelector(
                `[data-contact-id="${contactId.replace(/"/g, '\\"')}"]`
            ) as HTMLElement | null;
            if (!item) return false;
            item.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
            scrolledListContactId.current = contactId;
            return true;
        };

        if (scrollSelectedIntoView()) return;

        const t1 = window.setTimeout(() => scrollSelectedIntoView(), 50);
        const t2 = window.setTimeout(() => scrollSelectedIntoView(), 200);
        return () => {
            window.clearTimeout(t1);
            window.clearTimeout(t2);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        router.isReady,
        routeContactId,
        state.selectedId,
        state.isLoadingContacts,
        state.activeView,
        conversations.length,
    ]);

    useEffect(() => {
        if (!router.isReady || routeView !== 'broadcasts') return;
        let audienceContacts: AudienceStudentOption[] | null = null;
        let selectedContacts: AudienceStudentOption[] = [];
        let selectedIds: string[] = routeContactIds;

        // filtered → table shows only those contacts
        // selected → table shows all students; contactIds are pre-checked only
        if (routeAudience === 'filtered' || routeAudience === 'selected') {
            const cachedAudience = filteredAudienceCache.current;
            if (cachedAudience?.route === router.asPath) {
                if (routeAudience === 'filtered') {
                    audienceContacts = cachedAudience.contacts;
                } else {
                    selectedContacts = cachedAudience.contacts;
                    if (!selectedIds.length) {
                        selectedIds = selectedContacts.map((c) => String(c.id));
                    }
                }
            } else {
                try {
                    const fromStorage = takeFilteredWhatsAppAudience();
                    if (!fromStorage) {
                        if (routeAudience === 'filtered') {
                            Failure('Filtered contacts could not be loaded for this broadcast.');
                            audienceContacts = [];
                        } else if (!routeContactIds.length) {
                            Failure('Selected contacts could not be loaded for this broadcast.');
                        }
                    } else if (routeAudience === 'filtered') {
                        audienceContacts = fromStorage;
                    } else {
                        selectedContacts = fromStorage;
                        if (!selectedIds.length) {
                            selectedIds = selectedContacts.map((c) => String(c.id));
                        }
                    }
                } catch (error) {
                    console.log('Failed to load preloaded WhatsApp audience:', error);
                    Failure(
                        routeAudience === 'selected'
                            ? 'Selected contacts could not be loaded for this broadcast.'
                            : 'Filtered contacts could not be loaded for this broadcast.'
                    );
                    if (routeAudience === 'filtered') audienceContacts = [];
                }

                filteredAudienceCache.current = {
                    route: router.asPath,
                    contacts:
                        routeAudience === 'filtered'
                            ? audienceContacts || []
                            : selectedContacts,
                };
            }
        }

        setState({
            activeView: 'broadcasts',
            // selected mode: do NOT shrink the table to selected rows
            broadcastAudienceContacts: routeAudience === 'selected' ? null : audienceContacts,
            broadcastSelectedContactIds: routeAudience === 'selected' ? selectedIds : [],
            broadcastSelectedContacts: routeAudience === 'selected' ? selectedContacts : [],
            createBroadcastSignal: state.createBroadcastSignal + 1,
        });
        // useSetState creates a new setter on each render; route parameters drive this effect.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, routeView, routeAudience, router.asPath]);

    useEffect(() => {
        getContactList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const getContactList = async (page = 1) => {
        try {
            const res: any = await Models.contacts.list(page, {
                page_size: 100,
                pagination: true,
                whatsapp_eligible: true,
            });
            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(rawList) ? rawList : []).map((item: any) => {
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
                    course:
                        String(item?.interestedCourse || item?.target_course || 'Course not collected') ||
                        'Course not collected',
                    qualification: qualification || '—',
                    stage: String(item?.admissionStage || item?.status || 'New'),
                    source: String(item?.enquirySource || item?.lead_source || '—'),
                    academicYear,
                    consent:
                        item?.whatsappOptIn === false || item?.whatsapp_opt_in === false
                            ? ('Opted Out' as const)
                            : ('Opted In' as const),
                } as AudienceStudentOption;
            });

            // filtered audience preload owns the table — don't overwrite
            if (routeAudience === 'filtered') {
                return;
            }

            // selected mode: keep full list available as fallback seed for selected rows
            if (routeAudience === 'selected') {
                const selectedFromList = mapped.filter((c) =>
                    routeContactIds.includes(String(c.id))
                );
                if (
                    selectedFromList.length > 0 &&
                    (!state.broadcastSelectedContacts ||
                        state.broadcastSelectedContacts.length === 0)
                ) {
                    setState({ broadcastSelectedContacts: selectedFromList });
                }
                return;
            }

            setState({
                broadcastAudienceContacts: mapped,
            });
        } catch (error) {
            console.log('getContactList error:', error);
            if (routeAudience !== 'filtered' && routeAudience !== 'selected') {
                setState({ broadcastAudienceContacts: [] });
            }
        }
    };

    const activeConversation = useMemo(() => {
        if (!state.selectedId) return null;
        return (
            conversations.find((c) => String(c.id) === String(state.selectedId)) ||
            null
        );
    }, [conversations, state.selectedId]);

    const [nowMs, setNowMs] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
        return () => window.clearInterval(timer);
    }, []);

    const templateWindowNotice = useMemo(() => {
        if (!activeConversation || state.isLoadingMessages) return null;
        const msgs = activeConversation.messages || [];
        if (msgs.length === 0) {
            if (!skipContactFetch && !loadedMessagesContactIds.current.has(String(activeConversation.id))) {
                return null;
            }
            return {
                reason: 'empty' as const,
                text: 'You can only send a template right now. Text messaging will be enabled once a student reply message is received.',
            };
        }

        let lastIncomingIndex = -1;
        let lastOutgoingTemplateIndex = -1;
        for (let i = 0; i < msgs.length; i += 1) {
            const msg = msgs[i];
            if (msg?.direction === 'incoming') {
                lastIncomingIndex = i;
            } else if (
                msg?.direction === 'outgoing' &&
                String(msg?.messageType || '').toLowerCase() === 'template'
            ) {
                lastOutgoingTemplateIndex = i;
            }
        }

        const lastIncomingMsg = lastIncomingIndex >= 0 ? msgs[lastIncomingIndex] : null;
        if (!lastIncomingMsg) {
            return {
                reason: 'awaiting_reply' as const,
                text: 'You can only send a template right now until a student reply message is received.',
            };
        }

        if (lastOutgoingTemplateIndex > lastIncomingIndex) {
            return {
                reason: 'template_sent' as const,
                text: 'Template sent. You can only send a template right now until a student reply message is received.',
            };
        }

        const lastIncomingDate = parseMessageDate(lastIncomingMsg.timestamp, lastIncomingMsg.timeLabel);
        const lastMsg = msgs[msgs.length - 1];
        const lastDate = parseMessageDate(lastMsg?.timestamp, lastMsg?.timeLabel);
        const referenceDate = lastIncomingDate || lastDate;
        if (!referenceDate) return null;

        if (nowMs - referenceDate.getTime() >= TWENTY_FOUR_HOURS_MS) {
            const lastLabel =
                lastIncomingMsg.timeLabel ||
                lastMsg?.timeLabel ||
                formatChatTime(referenceDate.toISOString());
            return {
                reason: 'expired' as const,
                text: `24 hours have passed since the last message (${lastLabel}). You can only send a template right now until a student reply message is received.`,
            };
        }
        return null;
    }, [activeConversation, state.isLoadingMessages, nowMs, skipContactFetch]);

    const isTemplateOnlyMode = Boolean(templateWindowNotice);

    const scrollMessagesToBottom = (behavior: ScrollBehavior = 'auto') => {
        const body = messagesBodyRef.current;
        if (body) {
            // Instant assignment is more reliable than smooth for live poll updates
            body.scrollTop = body.scrollHeight;
            if (behavior === 'smooth') {
                body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
            }
            return;
        }
        messagesEndRef.current?.scrollIntoView({ behavior, block: 'end' });
    };

    const scheduleScrollToBottom = (_contactId?: string, behavior: ScrollBehavior = 'auto') => {
        const bump = () => scrollMessagesToBottom(behavior);
        bump();
        window.requestAnimationFrame(() => {
            bump();
            window.setTimeout(bump, 50);
            window.setTimeout(bump, 150);
        });
    };

    const activeLastMessageId =
        activeConversation?.messages?.[activeConversation.messages.length - 1]?.id || '';
    const activeMessageCount = activeConversation?.messages?.length || 0;

    // Always pin to bottom when open thread gets new/changed messages (send, inbound, campaign)
    useLayoutEffect(() => {
        if (!activeConversation?.id || state.isLoadingMessages) return;
        if (!activeMessageCount) return;
        if (pendingScrollToFailedRef.current?.contactId === String(activeConversation.id)) {
            return;
        }
        if (skipNextAutoScrollRef.current) {
            skipNextAutoScrollRef.current = false;
            return;
        }
        scrollMessagesToBottom('auto');
        const t1 = window.setTimeout(() => scrollMessagesToBottom('auto'), 50);
        const t2 = window.setTimeout(() => scrollMessagesToBottom('auto'), 150);
        return () => {
            window.clearTimeout(t1);
            window.clearTimeout(t2);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        activeConversation?.id,
        activeLastMessageId,
        activeMessageCount,
        state.isLoadingMessages,
    ]);

    const markConversationRead = (contactId: string) => {
        Models.whatsapp.read_msg(contactId).catch((error) => {
            console.log('whatsapp.read_msg error:', error);
        });
    };

    const refreshWhatsAppContactsSilent = async () => {
        if (skipContactFetch || state.scopeTab === 'failed') return;

        const requestId = ++silentContactsRequestId.current;
        const mode = state.scopeTab;
        const datePreset = state.periodFilter;
        const search = String(debouncedSearch || '').trim();
        const currentSelectedId = String(state.selectedId || '').trim();

        try {
            const res: any = await Models.whatsapp.whatsapp_contact_list(1, mode, datePreset, search);
            if (requestId !== silentContactsRequestId.current) return;

            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(rawList) ? rawList : []).map(mapWhatsAppContactToConversation);
            const meta = res?.meta || {};
            const prevById = new Map(conversationsRef.current.map((c) => [String(c.id), c]));
            // Open chat is actively viewed — never show unread badge for it
            const selectedStillUnread = mapped.some(
                (c: WhatsAppConversation) =>
                    String(c.id) === currentSelectedId && Number(c.unreadCount || 0) > 0
            );
            const merged = mapped.map((contact: WhatsAppConversation) => {
                const prev = prevById.get(String(contact.id));
                const isOpen = currentSelectedId && String(contact.id) === currentSelectedId;
                if (!prev) {
                    return isOpen ? { ...contact, unreadCount: 0 } : contact;
                }
                const prevLastMsg = prev.messages?.[prev.messages.length - 1];
                const lastFromThread = prevLastMsg?.timeLabel;
                const previewChanged =
                    Boolean(contact.lastMessagePreview) &&
                    contact.lastMessagePreview !== prev.lastMessagePreview &&
                    contact.lastMessagePreview !== prevLastMsg?.text;
                if (previewChanged && !isOpen) {
                    loadedMessagesContactIds.current.delete(String(contact.id));
                }
                return {
                    ...contact,
                    unreadCount: isOpen ? 0 : contact.unreadCount,
                    messages: previewChanged && !isOpen
                        ? []
                        : prev.messages?.length
                            ? prev.messages
                            : contact.messages,
                    lastTime: contact.lastTime || lastFromThread || prev.lastTime,
                    lastMessagePreview: contact.lastMessagePreview || prev.lastMessagePreview,
                    lastMessageDirection: contact.lastMessageDirection || prev.lastMessageDirection,
                };
            });

            const nextSelectedId =
                currentSelectedId &&
                merged.some((c: WhatsAppConversation) => String(c.id) === currentSelectedId)
                    ? currentSelectedId
                    : '';

            const unreadInList = merged.filter((c: WhatsAppConversation) => c.unreadCount > 0).length;
            const nextUnreadTotal = Number(
                meta.unreadTotal ?? (mode === 'unread' ? merged.length : unreadInList)
            );
            // If API still counts the open chat as unread, subtract locally until read sticks
            const adjustedUnreadTotal =
                selectedStillUnread && nextUnreadTotal > 0
                    ? Math.max(0, nextUnreadTotal - 1)
                    : nextUnreadTotal;

            setState({
                conversations: merged,
                selectedId: nextSelectedId,
                permittedCount: Number(
                    meta.permittedTotal ?? (mode === 'permitted' ? merged.length : state.permittedCount)
                ),
                unreadTotal: adjustedUnreadTotal,
            });

            if (selectedStillUnread && currentSelectedId) {
                markConversationRead(currentSelectedId);
            }
        } catch (error) {
            if (requestId !== silentContactsRequestId.current) return;
            console.log('whatsapp silent contact refresh error:', error);
        }
    };

    const extractMessageList = (res: any): any[] => {
        if (Array.isArray(res)) return res;
        if (Array.isArray(res?.data)) return res.data;
        if (Array.isArray(res?.results)) return res.results;
        if (Array.isArray(res?.data?.data)) return res.data.data;
        if (Array.isArray(res?.messages)) return res.messages;
        return [];
    };

    const refreshConversationMessagesSilent = async (contactId?: string) => {
        const latestState = stateRef.current;
        const targetId = String(contactId || latestState.selectedId || '').trim();
        if (!targetId) return;

        const requestId = ++silentMessagesRequestId.current;
        const isOpenChat = String(latestState.selectedId || '').trim() === targetId;

        try {
            const currentDirection = latestState.messageDirectionByContact[targetId] || 'desc';
            const trackedLatestPage =
                currentDirection === 'asc'
                    ? latestState.messageLatestPageByContact[targetId] || 1
                    : 1;
            const res: any = await Models.whatsapp.message_list(targetId, {
                page: trackedLatestPage,
                pageSize: WHATSAPP_MESSAGE_PAGE_SIZE,
                pagination: true,
            });
            if (requestId !== silentMessagesRequestId.current) return;

            let rawList = extractMessageList(res);
            let paginationInfo = extractMessagesPagination(
                res,
                rawList.length,
                trackedLatestPage,
                WHATSAPP_MESSAGE_PAGE_SIZE
            );
            let resolvedDirection: 'asc' | 'desc' = currentDirection;
            let resolvedLatestPage = trackedLatestPage;

            // If new messages spilled onto a newer page (or crossed page 1 -> 2 in ASC API), fetch the last page too
            if (
                paginationInfo.totalPages > trackedLatestPage &&
                (currentDirection === 'asc' || trackedLatestPage === 1)
            ) {
                const resLast: any = await Models.whatsapp.message_list(targetId, {
                    page: paginationInfo.totalPages,
                    pageSize: paginationInfo.effectivePageSize,
                    pagination: true,
                });
                if (requestId !== silentMessagesRequestId.current) return;
                const rawLast = extractMessageList(resLast);
                const maxCurrent = rawList.length
                    ? Math.max(...rawList.map(getRawMessageSortRank))
                    : -1;
                const maxLast = rawLast.length
                    ? Math.max(...rawLast.map(getRawMessageSortRank))
                    : -1;
                if (currentDirection === 'asc' || (rawLast.length > 0 && maxLast > maxCurrent)) {
                    resolvedDirection = 'asc';
                    resolvedLatestPage = paginationInfo.totalPages;
                    rawList = [...rawList, ...rawLast];
                    paginationInfo = extractMessagesPagination(
                        resLast,
                        rawLast.length,
                        resolvedLatestPage,
                        paginationInfo.effectivePageSize
                    );
                }
            }

            const sortedRaw = sortMessagesByTimestamp(rawList);
            const mappedLatest = sortedRaw.map(mapWhatsAppApiMessage);
            const prev = conversationsRef.current.find((c) => String(c.id) === targetId);
            const prevMessages = prev?.messages || [];
            const mappedMessages = mergeChronologicalMessages(prevMessages, mappedLatest);
            const prevLastId = prevMessages[prevMessages.length - 1]?.id;
            const nextLastId = mappedMessages[mappedMessages.length - 1]?.id;
            const hasChanges =
                mappedMessages.length !== prevMessages.length ||
                prevLastId !== nextLastId ||
                mappedMessages.some((msg, index) => msg.id !== prevMessages[index]?.id);

            if (!hasChanges) return;

            const currentTrackedOldestPage =
                stateRef.current.messagePageByContact[targetId] || 1;
            const hasMoreForContact =
                resolvedDirection === 'asc'
                    ? currentTrackedOldestPage > 1
                    : paginationInfo.hasMore;

            const lastMessage = mappedMessages[mappedMessages.length - 1];
            const lastRaw = sortedRaw[sortedRaw.length - 1];
            const listTime =
                formatChatTime(lastRaw?.timestamp || lastRaw?.createdAt || lastRaw?.lastMessageTime) ||
                formatChatTime(lastMessage?.timeLabel) ||
                prev?.lastTime ||
                '';
            loadedMessagesContactIds.current.add(targetId);
            const shouldScroll =
                mappedMessages.length > prevMessages.length || prevLastId !== nextLastId;
            const prevUnread = Number(prev?.unreadCount || 0);
            const receivedWhileOpen =
                isOpenChat &&
                (mappedMessages.length > prevMessages.length || lastMessage?.direction === 'incoming');

            setState({
                conversations: conversationsRef.current.map((c) =>
                    String(c.id) === targetId
                        ? {
                            ...c,
                            // Viewing this thread — keep unread cleared even if API still flags it
                            unreadCount: isOpenChat ? 0 : c.unreadCount,
                            messages: mappedMessages,
                            lastMessagePreview: lastMessage?.text || c.lastMessagePreview,
                            lastMessageDirection: lastMessage?.direction || c.lastMessageDirection,
                            lastTime: listTime || c.lastTime,
                        }
                        : c
                ),
                ...(isOpenChat && prevUnread > 0
                    ? { unreadTotal: Math.max(0, Number(stateRef.current.unreadTotal || 0) - 1) }
                    : {}),
                messageDirectionByContact: {
                    ...stateRef.current.messageDirectionByContact,
                    [targetId]: resolvedDirection,
                },
                messageLatestPageByContact: {
                    ...stateRef.current.messageLatestPageByContact,
                    [targetId]: resolvedLatestPage,
                },
                ...(paginationInfo.total > 0
                    ? {
                        totalMessagesByContact: {
                            ...stateRef.current.totalMessagesByContact,
                            [targetId]: paginationInfo.total,
                        },
                    }
                    : {}),
                ...(currentTrackedOldestPage === 1 && resolvedDirection === 'desc'
                    ? {
                        hasMoreMessagesByContact: {
                            ...stateRef.current.hasMoreMessagesByContact,
                            [targetId]: hasMoreForContact,
                        },
                    }
                    : {}),
            });

            // Incoming while user is already inside this chat → mark read + refresh sidebar badge
            if (receivedWhileOpen) {
                markConversationRead(targetId);
            }

            if (shouldScroll) {
                scheduleScrollToBottom(targetId, 'auto');
            }
        } catch (error) {
            if (requestId !== silentMessagesRequestId.current) return;
            console.log('whatsapp silent message refresh error:', error);
        }
    };

    const pollWhatsAppLiveData = async () => {
        if (skipContactFetch || state.activeView !== 'chats' || isPollingRef.current) return;
        isPollingRef.current = true;
        try {
            await refreshWhatsAppContactsSilent();
            const selectedId = String(state.selectedId || '').trim();
            if (selectedId) {
                await refreshConversationMessagesSilent(selectedId);
            }
        } finally {
            isPollingRef.current = false;
        }
    };

    useEffect(() => {
        if (skipContactFetch || state.activeView !== 'chats') return;

        const intervalId = window.setInterval(() => {
            pollWhatsAppLiveData();
        }, WHATSAPP_POLL_INTERVAL_MS);

        return () => {
            window.clearInterval(intervalId);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        skipContactFetch,
        state.activeView,
        state.scopeTab,
        state.periodFilter,
        state.selectedId,
        debouncedSearch,
    ]);

    const loadConversationMessages = async (contactId: string, _unreadCount = 0) => {
        if (!contactId) return;

        const requestId = ++messagesRequestId.current;
        const targetId = String(contactId);
        pendingScrollContactId.current = targetId;
        setState({ isLoadingMessages: true });

        try {
            const messageListPromise = Models.whatsapp.message_list(targetId, {
                page: 1,
                pageSize: WHATSAPP_MESSAGE_PAGE_SIZE,
                pagination: true,
            });
            const readPromise = Models.whatsapp.read_msg(targetId).catch((error) => {
                console.log('whatsapp.read_msg error:', error);
                return null;
            });

            const [res] = await Promise.all([messageListPromise, readPromise]);
            if (requestId !== messagesRequestId.current) return;

            const rawList = extractMessageList(res);
            const sortedFirst = sortMessagesByTimestamp(rawList);
            const firstPagination = extractMessagesPagination(
                res,
                rawList.length,
                1,
                WHATSAPP_MESSAGE_PAGE_SIZE
            );

            let activeRaw = sortedFirst;
            let direction: 'asc' | 'desc' = 'desc';
            let oldestLoadedPage = 1;
            let latestPage = 1;
            let hasMore = firstPagination.hasMore;
            let totalCount = firstPagination.total || sortedFirst.length;

            // If API paginates oldest-first (page 1 = oldest, last page = newest),
            // load the last page first so recent/new messages appear immediately.
            if (firstPagination.totalPages > 1) {
                const lastPageNum = firstPagination.totalPages;
                const resLast: any = await Models.whatsapp.message_list(targetId, {
                    page: lastPageNum,
                    pageSize: firstPagination.effectivePageSize,
                    pagination: true,
                });
                if (requestId !== messagesRequestId.current) return;
                const rawLast = extractMessageList(resLast);
                const sortedLast = sortMessagesByTimestamp(rawLast);
                const lastPagination = extractMessagesPagination(
                    resLast,
                    rawLast.length,
                    lastPageNum,
                    firstPagination.effectivePageSize
                );
                const firstMax = sortedFirst.length
                    ? Math.max(...sortedFirst.map(getRawMessageSortRank))
                    : -1;
                const lastMax = sortedLast.length
                    ? Math.max(...sortedLast.map(getRawMessageSortRank))
                    : -1;

                if (sortedLast.length > 0 && lastMax > firstMax) {
                    direction = 'asc';
                    activeRaw = sortedLast;
                    oldestLoadedPage = lastPageNum;
                    latestPage = lastPageNum;
                    hasMore = lastPageNum > 1;
                    totalCount = lastPagination.total || firstPagination.total || totalCount;

                    // If the last page only holds a few messages, include the preceding page
                    // so the user immediately sees a full recent window.
                    if (sortedLast.length < WHATSAPP_MESSAGE_PAGE_SIZE && lastPageNum > 1) {
                        const prevPageNum = lastPageNum - 1;
                        if (prevPageNum === 1) {
                            activeRaw = sortMessagesByTimestamp([...sortedFirst, ...sortedLast]);
                            oldestLoadedPage = 1;
                            hasMore = false;
                        } else {
                            const resPrev: any = await Models.whatsapp.message_list(targetId, {
                                page: prevPageNum,
                                pageSize: firstPagination.effectivePageSize,
                                pagination: true,
                            });
                            if (requestId !== messagesRequestId.current) return;
                            const rawPrev = extractMessageList(resPrev);
                            activeRaw = sortMessagesByTimestamp([...rawPrev, ...sortedLast]);
                            oldestLoadedPage = prevPageNum;
                            hasMore = prevPageNum > 1;
                        }
                    }
                }
            }

            const mappedMessages = activeRaw.map(mapWhatsAppApiMessage);
            const lastMessage = mappedMessages[mappedMessages.length - 1];
            const lastRaw = activeRaw[activeRaw.length - 1];
            const listTime =
                formatChatTime(lastRaw?.timestamp || lastRaw?.createdAt || lastRaw?.lastMessageTime) ||
                formatChatTime(lastMessage?.timeLabel) ||
                '';
            loadedMessagesContactIds.current.add(targetId);

            setState({
                conversations: conversationsRef.current.map((c) =>
                    String(c.id) === targetId
                        ? {
                            ...c,
                            unreadCount: 0,
                            messages: mappedMessages,
                            lastMessagePreview: lastMessage?.text || c.lastMessagePreview,
                            lastTime: listTime || c.lastTime,
                        }
                        : c
                ),
                isLoadingMessages: false,
                messagePageByContact: {
                    ...state.messagePageByContact,
                    [targetId]: oldestLoadedPage,
                },
                messageLatestPageByContact: {
                    ...state.messageLatestPageByContact,
                    [targetId]: latestPage,
                },
                messageDirectionByContact: {
                    ...state.messageDirectionByContact,
                    [targetId]: direction,
                },
                hasMoreMessagesByContact: {
                    ...state.hasMoreMessagesByContact,
                    [targetId]: hasMore,
                },
                totalMessagesByContact: {
                    ...state.totalMessagesByContact,
                    [targetId]: totalCount,
                },
            });
            if (pendingScrollToFailedRef.current?.contactId === targetId) {
                const preferredMessageId = pendingScrollToFailedRef.current.messageId;
                pendingScrollToFailedRef.current = null;
                skipNextAutoScrollRef.current = true;
                scheduleScrollToFailed(preferredMessageId);
            } else {
                scheduleScrollToBottom(targetId, 'auto');
            }
        } catch (error) {
            if (requestId !== messagesRequestId.current) return;
            console.log('whatsapp.message_list error:', error);
            pendingScrollContactId.current = null;
            setState({ isLoadingMessages: false });
        }
    };

    const handleLoadOlderMessages = async () => {
        const targetId = String(activeConversation?.id || '').trim();
        if (!targetId || state.isLoadingMoreMessages || state.isLoadingMessages) return;

        const direction = state.messageDirectionByContact[targetId] || 'desc';
        const currentPage = state.messagePageByContact[targetId] || 1;
        const nextPage = direction === 'asc' ? currentPage - 1 : currentPage + 1;
        if (nextPage < 1) {
            setState({
                hasMoreMessagesByContact: {
                    ...state.hasMoreMessagesByContact,
                    [targetId]: false,
                },
            });
            return;
        }
        const bodyEl = messagesBodyRef.current;
        const prevScrollHeight = bodyEl?.scrollHeight ?? 0;
        const prevScrollTop = bodyEl?.scrollTop ?? 0;

        try {
            setState({ isLoadingMoreMessages: true });
            const res: any = await Models.whatsapp.message_list(targetId, {
                page: nextPage,
                pageSize: WHATSAPP_MESSAGE_PAGE_SIZE,
                pagination: true,
            });
            if (String(state.selectedId || '') !== targetId) {
                setState({ isLoadingMoreMessages: false });
                return;
            }

            const rawList = extractMessageList(res);
            const sortedRaw = sortMessagesByTimestamp(rawList);
            const olderMessages = sortedRaw.map(mapWhatsAppApiMessage);
            const prevConv = conversationsRef.current.find((c) => String(c.id) === targetId);
            const existingMessages = prevConv?.messages || [];
            const mergedMessages = mergeChronologicalMessages(existingMessages, olderMessages);
            const paginationInfo = extractMessagesPagination(
                res,
                rawList.length,
                nextPage,
                WHATSAPP_MESSAGE_PAGE_SIZE
            );
            const addedNewCount = mergedMessages.length - existingMessages.length;
            const nextHasMore =
                direction === 'asc'
                    ? nextPage > 1
                    : addedNewCount > 0 && paginationInfo.hasMore;

            skipNextAutoScrollRef.current = true;
            setState({
                conversations: conversationsRef.current.map((c) =>
                    String(c.id) === targetId
                        ? { ...c, messages: mergedMessages }
                        : c
                ),
                isLoadingMoreMessages: false,
                messagePageByContact: {
                    ...state.messagePageByContact,
                    [targetId]: nextPage,
                },
                hasMoreMessagesByContact: {
                    ...state.hasMoreMessagesByContact,
                    [targetId]: nextHasMore,
                },
                ...(paginationInfo.total > 0
                    ? {
                        totalMessagesByContact: {
                            ...state.totalMessagesByContact,
                            [targetId]: paginationInfo.total,
                        },
                    }
                    : {}),
            });

            window.requestAnimationFrame(() => {
                const container = messagesBodyRef.current;
                if (!container) return;
                const heightDiff = container.scrollHeight - prevScrollHeight;
                container.scrollTop = Math.max(0, prevScrollTop + heightDiff);
            });
        } catch (error) {
            console.log('whatsapp load older messages error:', error);
            setState({ isLoadingMoreMessages: false });
        }
    };

    const handleSelectConversation = (convId: string) => {
        const targetId = String(convId);
        const selected = conversations.find((c) => String(c.id) === targetId);
        const unreadCount = Number(selected?.unreadCount || 0);
        const hasCachedThread = Boolean(selected?.messages?.length);
        const updated = conversations.map((c) =>
            String(c.id) === targetId ? { ...c, unreadCount: 0 } : c
        );
        const nextUnreadTotal =
            unreadCount > 0 ? Math.max(0, Number(state.unreadTotal || 0) - 1) : state.unreadTotal;
        setState({
            selectedId: targetId,
            conversations: updated,
            mobileShowThread: true,
            showTemplatesPopover: false,
            draftMessage: '',
            pendingAttachment: '',
            pendingAttachmentFile: null,
            selectedTemplateId: null,
            selectedTemplateLabel: '',
            selectedTemplateBody: '',
            unreadTotal: nextUnreadTotal,
        });

        // Always fetch full history from API; show cache only while loading
        if (hasCachedThread) {
            markConversationRead(targetId);
            if (pendingScrollToFailedRef.current?.contactId !== targetId) {
                scheduleScrollToBottom(targetId, 'auto');
            }
        }
        loadConversationMessages(targetId, unreadCount);
    };

    useEffect(() => {
        if (!state.selectedId || skipContactFetch) return;
        if (loadedMessagesContactIds.current.has(state.selectedId)) return;
        const selected = conversationsRef.current.find((c) => c.id === state.selectedId);
        const unreadCount = Number(selected?.unreadCount || 0);
        if (unreadCount > 0) {
            const nextUnreadTotal = Math.max(0, Number(state.unreadTotal || 0) - 1);
            setState({
                conversations: conversationsRef.current.map((c) =>
                    c.id === state.selectedId ? { ...c, unreadCount: 0 } : c
                ),
                unreadTotal: nextUnreadTotal,
            });
        }
        loadConversationMessages(state.selectedId, unreadCount);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.selectedId, skipContactFetch]);

    const handleSendMessage = async () => {
        if (!activeConversation || state.isSendingMessage) return;
        const canSendFreeText = !isTemplateOnlyMode;
        const trimmed = canSendFreeText ? String(state.draftMessage || '').trim() : '';
        const attachmentFile = canSendFreeText ? (state.pendingAttachmentFile as File | null) : null;
        const attachmentName = canSendFreeText
            ? String(state.pendingAttachment || attachmentFile?.name || '').trim()
            : '';
        const hasTemplate = state.selectedTemplateId != null && !attachmentFile;
        const hasText = Boolean(trimmed);
        if (!hasTemplate && !hasText && !attachmentFile) return;

        const contactId = Number(activeConversation.id);
        if (!Number.isFinite(contactId)) {
            Failure('Invalid contact selected.');
            return;
        }

        const fileLabel = attachmentName || attachmentFile?.name || '';
        const selectedTemplateId = state.selectedTemplateId;
        const extraText = fillTemplatePlaceholders(
            trimmed,
            activeConversation.studentName,
            activeConversation.city
        );
        const templateText = fillTemplatePlaceholders(
            String(state.selectedTemplateBody || state.selectedTemplateLabel || '').trim(),
            activeConversation.studentName,
            activeConversation.city
        );

        // Clear selected template + draft immediately so UI doesn't keep showing after send
        setState({
            isSendingMessage: true,
            draftMessage: '',
            pendingAttachment: '',
            pendingAttachmentFile: null,
            selectedTemplateId: null,
            selectedTemplateLabel: '',
            selectedTemplateTitle: '',
            selectedTemplateBody: '',
            selectedTemplateAttachmentType: '',
            selectedTemplateAttachmentName: '',
            selectedTemplateAttachmentUrl: '',
            showTemplatesPopover: false,
        });

        try {
            const now = new Date();
            const nowLabel = formatChatTime(now.toISOString());
            const bubbleTime = now.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
            });
            const nextMessages: WhatsAppMessageItem[] = [];
            let lastPreview = '';

            // Attachment path — single document message
            if (attachmentFile) {
                const messageText =
                    extraText || `Shared file: ${fileLabel}`;
                const formData = new FormData();
                formData.append('contactId', String(contactId));
                formData.append('messageType', 'document');
                formData.append('text', messageText);
                formData.append('attachmentName', fileLabel);
                formData.append('file', attachmentFile);
                formData.append('isBot', 'false');
                formData.append('assigneeEmail', 'subbu@karpagam.com');
                const sendRes: any = await Models.whatsapp.send_msg(formData);
                const serverItem = sendRes?.data ?? sendRes;
                lastPreview = messageText;
                if (serverItem && typeof serverItem === 'object' && serverItem.id != null) {
                    nextMessages.push(mapWhatsAppApiMessage(serverItem));
                } else {
                    nextMessages.push({
                        id: `wa-msg-${Date.now()}`,
                        direction: 'outgoing',
                        senderName: currentSenderName,
                        timeLabel: bubbleTime,
                        timestamp: now.toISOString(),
                        text: messageText,
                        attachmentName: attachmentName || undefined,
                        messageType: 'document',
                        deliveryStatus: 'Sent',
                    });
                }
            } else {
                // Template only → 1 msg; template + text → 2 msgs; text only → 1 msg
                if (hasTemplate) {
                    const sendRes: any = await Models.whatsapp.send_msg({
                        contactId,
                        messageType: 'template',
                        text: templateText,
                        templateId: selectedTemplateId,
                        isBot: false,
                        assigneeEmail: 'subbu@karpagam.com',
                    });
                    const serverItem = sendRes?.data ?? sendRes;
                    lastPreview = templateText;
                    if (serverItem && typeof serverItem === 'object' && serverItem.id != null) {
                        nextMessages.push(mapWhatsAppApiMessage(serverItem));
                    } else {
                        nextMessages.push({
                            id: `wa-msg-${Date.now()}-tpl`,
                            direction: 'outgoing',
                            senderName: currentSenderName,
                            timeLabel: bubbleTime,
                            timestamp: now.toISOString(),
                            text: templateText,
                            messageType: 'template',
                            deliveryStatus: 'Sent',
                        });
                    }
                }

                if (hasText) {
                    const sendRes: any = await Models.whatsapp.send_msg({
                        contactId,
                        messageType: 'text',
                        text: extraText,
                        isBot: false,
                        assigneeEmail: 'subbu@karpagam.com',
                    });
                    const serverItem = sendRes?.data ?? sendRes;
                    lastPreview = extraText;
                    if (serverItem && typeof serverItem === 'object' && serverItem.id != null) {
                        nextMessages.push(mapWhatsAppApiMessage(serverItem));
                    } else {
                        nextMessages.push({
                            id: `wa-msg-${Date.now()}-txt`,
                            direction: 'outgoing',
                            senderName: currentSenderName,
                            timeLabel: bubbleTime,
                            timestamp: now.toISOString(),
                            text: extraText,
                            messageType: 'text',
                            deliveryStatus: 'Sent',
                        });
                    }
                }
            }

            setState({
                conversations: conversationsRef.current.map((c) =>
                    c.id === activeConversation.id
                        ? {
                            ...c,
                            lastTime: nowLabel,
                            unreadCount: 0,
                            lastMessagePreview: lastPreview,
                            messages: [...c.messages, ...nextMessages],
                        }
                        : c
                ),
                selectedTemplateId: null,
                selectedTemplateLabel: '',
                selectedTemplateTitle: '',
                selectedTemplateBody: '',
                selectedTemplateAttachmentType: '',
                selectedTemplateAttachmentName: '',
                selectedTemplateAttachmentUrl: '',
                isSendingMessage: false,
            });
            scheduleScrollToBottom(activeConversation.id, 'smooth');
            Success(nextMessages.length > 1 ? 'Messages sent.' : 'Message sent.');
            // Sync latest thread from API (incoming + server-side delivery fields)
            refreshConversationMessagesSilent(activeConversation.id);
            refreshWhatsAppContactsSilent();
        } catch (error) {
            console.log('whatsapp.send_msg error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to send message.');
            setState({
                isSendingMessage: false,
                selectedTemplateId: null,
                selectedTemplateLabel: '',
                selectedTemplateTitle: '',
                selectedTemplateBody: '',
                selectedTemplateAttachmentType: '',
                selectedTemplateAttachmentName: '',
                selectedTemplateAttachmentUrl: '',
            });
        }
    };

    /** Bulk / broadcast send — separate from single-chat handleSendMessage */
    const handleBulkSendMessages = async (payload: BroadcastSendPayload) => {
        const contacts = payload.contacts || [];
        if (!contacts.length) {
            throw new Error('No contacts selected for broadcast.');
        }

        const templateId = Number(payload.templateId);
        const hasTemplate = Number.isFinite(templateId);
        let successCount = 0;
        let failCount = 0;

        for (const contact of contacts) {
            try {
                const contactId = Number(contact.id);
                if (!Number.isFinite(contactId)) {
                    failCount += 1;
                    continue;
                }

                const messageText = fillTemplatePlaceholders(
                    String(payload.messageBody || payload.messageHeading || payload.templateName || '').trim(),
                    contact.studentName,
                    contact.city
                );

                const jsonPayload: Record<string, any> = {
                    contactId,
                    messageType: hasTemplate ? 'template' : 'text',
                    text: messageText,
                    isBot: false,
                    assigneeEmail: 'subbu@karpagam.com',
                };
                if (hasTemplate) {
                    jsonPayload.templateId = templateId;
                }

                await Models.whatsapp.send_msg(jsonPayload);
                successCount += 1;
            } catch (error) {
                failCount += 1;
                console.log(`Bulk send failed for contact ${contact.id}:`, error);
            }
        }

        // Always pull latest from API after campaign sends
        await refreshWhatsAppContactsSilent();
        const selectedId = String(state.selectedId || '').trim();
        if (selectedId) {
            await refreshConversationMessagesSilent(selectedId);
        }

        if (successCount === 0) {
            throw new Error('Unable to send bulk messages.');
        }
        if (failCount > 0) {
            Failure(`Sent to ${successCount} contact(s). Failed for ${failCount}.`);
        }
    };

    const handleApplyTemplate = (tpl: WhatsAppTemplateOption) => {
        if (!activeConversation) return;
        const templateId = Number(tpl.id);
        const mediaKind = resolveTemplateMediaKind(
            tpl.attachmentType,
            tpl.headerType,
            tpl.attachmentUrl,
            tpl.attachmentName
        );
        setState({
            selectedTemplateId: Number.isFinite(templateId) ? templateId : null,
            selectedTemplateLabel: String(tpl.label || '').trim(),
            selectedTemplateTitle: String(tpl.defaultHeading || '').trim(),
            selectedTemplateBody: String(tpl.body || tpl.label || '').trim(),
            selectedTemplateAttachmentType: mediaKind || '',
            selectedTemplateAttachmentName: String(tpl.attachmentName || '').trim(),
            selectedTemplateAttachmentUrl: String(tpl.attachmentUrl || '').trim(),
            pendingAttachment: '',
            pendingAttachmentFile: null,
            showTemplatesPopover: false,
        });
    };

    const handleClearSelectedTemplate = () => {
        setState({
            selectedTemplateId: null,
            selectedTemplateLabel: '',
            selectedTemplateTitle: '',
            selectedTemplateBody: '',
            selectedTemplateAttachmentType: '',
            selectedTemplateAttachmentName: '',
            selectedTemplateAttachmentUrl: '',
            templateSearch: '',
            templateAttachmentType: TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
            showTemplatesPopover: true,
        });
    };

    const handleAttachmentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setState({
            pendingAttachment: file.name,
            pendingAttachmentFile: file,
            selectedTemplateId: null,
            selectedTemplateLabel: '',
            selectedTemplateTitle: '',
            selectedTemplateBody: '',
            selectedTemplateAttachmentType: '',
            selectedTemplateAttachmentName: '',
            selectedTemplateAttachmentUrl: '',
        });
        e.target.value = '';
    };

    const handleStageConfirmed = (payload: { stage: { value: string | number; label: string } }) => {
        if (!activeConversation) return;
        const nextStage = payload.stage?.label || activeConversation.stage;
        const updated = conversations.map((c) =>
            c.id === activeConversation.id ? { ...c, stage: nextStage } : c
        );
        setState({
            conversations: updated,
            showStageModal: false,
        });
        Success(`Admission stage updated to ${nextStage} for ${activeConversation.studentName}.`);
    };

    const getPreviewLine = (conv: WhatsAppConversation) => {
        const last = conv.messages[conv.messages.length - 1];
        const fromMessage =
            last?.text ||
            (last?.attachmentName
                ? `${last.attachmentKind === 'image' ? 'Photo' : last.attachmentKind === 'video' ? 'Video' : last.attachmentKind === 'audio' ? 'Audio' : 'File'}: ${last.attachmentName}`
                : '');
        const preview = String(fromMessage || conv.lastMessagePreview || '')
            .replace(/\s+/g, ' ')
            .trim();
        if (!preview) return 'No messages yet';
        const direction = last?.direction || conv.lastMessageDirection;
        if (direction === 'outgoing') return `You: ${preview}`;
        return preview;
    };

    return (
        <div className={`main-page ${state.activeView === 'chats' ? 'whatsapp-chat-page' : 'space-y-5'}`}>
            {/* ── Page Header ───────────────────────────────────────────────── */}
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="page-title m-0">{title}</h1>
                    <p className="page-subtitle m-0">{subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="contacts-view-toggle" role="tablist" aria-label="WhatsApp view mode">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={state.activeView === 'chats'}
                            onClick={() => setState({ activeView: 'chats' })}
                            className={`contacts-view-toggle__btn ${state.activeView === 'chats' ? 'is-active' : ''}`}
                        >
                            <MessageSquare />
                            <span>WhatsApp Message</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={state.activeView === 'broadcasts'}
                            onClick={() => setState({ activeView: 'broadcasts' })}
                            className={`contacts-view-toggle__btn ${state.activeView === 'broadcasts' ? 'is-active' : ''}`}
                        >
                            <Radio />
                            <span>Bulk Message</span>
                        </button>
                    </div>

                    {/* <button
                        type="button"
                        onClick={() =>
                            setState({
                                activeView: 'broadcasts',
                                createBroadcastSignal: state.createBroadcastSignal + 1,
                            })
                        }
                        className="btn-action-solid rounded-md"
                    >
                        <Plus />
                        <span>Create Broadcast</span>
                    </button> */}
                </div>
            </div>

            {/* ── Main Content: Chats 3-Column Split or Broadcasts Tab ──────── */}
            {state.activeView === 'chats' ? (
                <div className="split-chat-shell">
                    {/* 1. LEFT CONVERSATIONS SIDEBAR */}
                    <aside
                        className={`split-chat-sidebar min-h-0 ${state.mobileShowThread ? 'hidden lg:flex' : 'flex'}`}
                        aria-label="Student conversations"
                    >
                        <div className="split-chat-sidebar__filters">
                            <div className="split-chat-search">
                                <Search className="split-chat-search__icon" />
                                <input
                                    type="text"
                                    value={state.searchQuery}
                                    onChange={(e) => setState({ searchQuery: e.target.value })}
                                    placeholder="Search student, mobile or Record No..."
                                    className="split-chat-search__input"
                                />
                            </div>

                            <div className="contacts-category-tabs !flex w-full min-w-0 !flex-nowrap !overflow-x-auto whitespace-nowrap">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (state.scopeTab === 'all') return;
                                        loadWhatsAppContacts('all', state.periodFilter, {
                                            search: String(debouncedSearch || '').trim(),
                                        });
                                    }}
                                    className={`contacts-category-tab contacts-category-tab--compact shrink-0 ${state.scopeTab === 'all' ? 'is-active' : ''
                                        }`}
                                >
                                    <span>All</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (state.scopeTab === 'permitted') return;
                                        loadWhatsAppContacts('permitted', state.periodFilter, {
                                            search: String(debouncedSearch || '').trim(),
                                        });
                                    }}
                                    className={`contacts-category-tab contacts-category-tab--compact shrink-0 ${state.scopeTab === 'permitted' ? 'is-active' : ''
                                        }`}
                                >
                                    <span>Permitted ({permittedCount})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (state.scopeTab === 'unread') return;
                                        loadWhatsAppContacts('unread', state.periodFilter, {
                                            search: String(debouncedSearch || '').trim(),
                                        });
                                    }}
                                    className={`contacts-category-tab contacts-category-tab--compact shrink-0 ${state.scopeTab === 'unread' ? 'is-active' : ''
                                        }`}
                                >
                                    <span>Unread ({state.unreadTotal})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (state.scopeTab === 'failed') return;
                                        loadFailedMessages(
                                            state.periodFilter,
                                            String(debouncedSearch || '').trim()
                                        );
                                    }}
                                    className={`contacts-category-tab contacts-category-tab--compact shrink-0 ${state.scopeTab === 'failed' ? 'is-active' : ''
                                        }`}
                                >
                                    <span>Failed{state.failedCount > 0 ? ` (${state.failedCount})` : ''}</span>
                                </button>
                            </div>

                            <div className="split-chat-period-tabs" role="tablist" aria-label="Filter by date">
                                {PERIOD_OPTIONS.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={state.periodFilter === p.id}
                                        onClick={() => {
                                            if (state.periodFilter === p.id) return;
                                            const search = String(debouncedSearch || '').trim();
                                            if (state.scopeTab === 'failed') {
                                                loadFailedMessages(p.id, search);
                                                return;
                                            }
                                            loadWhatsAppContacts(state.scopeTab, p.id, { search });
                                        }}
                                        className={`split-chat-period-tab ${state.periodFilter === p.id ? 'is-active' : ''
                                            }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div ref={chatListRef} className="flex-1 overflow-y-auto">
                            {state.scopeTab === 'failed' ? (
                                state.isLoadingFailed ? (
                                    <div className="p-6 text-center chat-meta">Loading failed messages...</div>
                                ) : state.failedMessages.length === 0 ? (
                                    <div className="p-6 text-center chat-meta">No failed messages found.</div>
                                ) : (
                                    state.failedMessages.map((msg: any) => {
                                        const isSelected = String(state.selectedFailedId) === String(msg.id);
                                        const title = String(
                                            msg.studentName || msg.waId || (msg.contactId ? `Contact #${msg.contactId}` : 'Unknown')
                                        );
                                        const preview = String(msg.text || '')
                                            .replace(/\s+/g, ' ')
                                            .trim();
                                        return (
                                            <button
                                                key={msg.id}
                                                type="button"
                                                onClick={() => handleSelectFailedMessage(msg)}
                                                className={`split-chat-item ${isSelected ? 'is-active' : ''}`}
                                            >
                                                <span className="avatar-circle-green w-9 h-9 mt-0.5 !bg-red-50 !text-red-700">
                                                    {getNameInitials(title)}
                                                </span>

                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="truncate text-sm font-medium text-primary">
                                                            {title}
                                                        </span>
                                                        <span className="chat-meta whitespace-nowrap shrink-0">
                                                            {msg.displayTime || formatChatTime(msg.timestamp)}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center justify-between gap-2">
                                                        <p className="m-0 chat-sub-text truncate" title={msg.text || ''}>
                                                            {preview || msg.templateName || '—'}
                                                        </p>
                                                        <span className="inline-flex shrink-0 rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 border border-red-200">
                                                            Failed
                                                        </span>
                                                    </div>

                                                    <div className="chat-meta truncate">
                                                        {[msg.templateName, msg.senderName].filter(Boolean).join(' · ') || '—'}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })
                                )
                            ) : state.isLoadingContacts ? (
                                <div className="p-6 text-center chat-meta">Loading contacts...</div>
                            ) : conversations.length === 0 ? (
                                <div className="p-6 text-center chat-meta">
                                    No matching student conversations.
                                </div>
                            ) : (
                                conversations.map((conv) => {
                                    const isSelected = activeConversation?.id === conv.id;
                                    return (
                                        <button
                                            key={conv.id}
                                            type="button"
                                            data-contact-id={conv.id}
                                            onClick={() => handleSelectConversation(conv.id)}
                                            className={`split-chat-item ${isSelected ? 'is-active' : ''}`}
                                        >
                                            <span className="avatar-circle-green w-9 h-9 mt-0.5">
                                                {conv.initials}
                                            </span>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span
                                                        className={`truncate text-sm text-primary ${conv.unreadCount > 0 ? 'font-semibold' : 'font-medium'
                                                            }`}
                                                    >
                                                        {conv.studentName}
                                                    </span>
                                                    <span className="chat-meta whitespace-nowrap shrink-0">
                                                        {conv.lastTime}
                                                    </span>
                                                </div>

                                                <div className="flex items-center justify-between gap-2">
                                                    <p className="m-0 chat-sub-text truncate">
                                                        {getPreviewLine(conv)}
                                                    </p>
                                                    {conv.unreadCount > 0 && (
                                                        <span className="split-chat-unread-badge">
                                                            {conv.unreadCount}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="chat-meta truncate">
                                                    {conv.stage} · {conv.owner}
                                                </div>
                                            </div>
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </aside>

                    {/* 2. CENTER MESSAGE THREAD */}
                    <section
                        className={`split-chat-thread ${!state.mobileShowThread ? 'hidden lg:flex' : 'flex'}`}
                        aria-label="Conversation thread"
                    >
                        {activeConversation ? (
                            <>
                                {/* Thread Header */}
                                <div className="split-chat-thread__header">
                                    <div className="flex items-start gap-3 min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => setState({ mobileShowThread: false })}
                                            className="btn-icon lg:hidden shrink-0"
                                            aria-label="Back to conversations"
                                        >
                                            <ArrowLeft className="w-4 h-4" />
                                        </button>

                                        <span className="avatar-circle-green w-10 h-10 shrink-0">
                                            {activeConversation.initials}
                                        </span>

                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h2 className="m-0 chat-heading truncate">
                                                    {activeConversation.studentName}
                                                </h2>
                                                <span className={stageBadgeClass(activeConversation.stage)}>
                                                    {activeConversation.stage}
                                                </span>
                                            </div>

                                            <p className="m-0 mt-0.5 chat-sub-text truncate">
                                                <span className="chat-strong">
                                                    {activeConversation.mobile}
                                                </span>
                                                {' · '}
                                                <span>Record No. {activeConversation.recordNumber}</span>
                                                {' · '}
                                                <span>{activeConversation.course}</span>
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setState({ showSnapshot: !state.showSnapshot })}
                                            className={state.showSnapshot ? 'btn-soft-green' : 'btn-sm-outline'}
                                        >
                                            {state.showSnapshot ? <PanelRightClose /> : <PanelRightOpen />}
                                            <span>{state.showSnapshot ? 'Hide Info' : 'Show Info'}</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setState({ showDetailSidebar: true })}
                                            className="btn-sm-outline"
                                        >
                                            <User />
                                            <span>View Details</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Scrollable Messages + Templates Overlay */}
                                <div className="relative flex min-h-0 flex-1 flex-col">
                                    <div ref={messagesBodyRef} className="split-chat-thread__body">
                                        {state.isLoadingMessages ? (
                                            <div className="p-4 text-center chat-meta">Loading messages...</div>
                                        ) : activeConversation.messages.length === 0 ? (
                                            <div className="p-4 text-center chat-meta">No messages yet.</div>
                                        ) : (
                                            <>
                                                {state.hasMoreMessagesByContact[String(activeConversation.id)] && (
                                                    <div className="flex justify-center pb-2">
                                                        <button
                                                            type="button"
                                                            onClick={handleLoadOlderMessages}
                                                            disabled={state.isLoadingMoreMessages}
                                                            className="btn-sm-outline"
                                                        >
                                                            {state.isLoadingMoreMessages
                                                                ? 'Loading older messages...'
                                                                : 'Load Older Messages'}
                                                        </button>
                                                    </div>
                                                )}
                                                {activeConversation.messages.map((msg) => {
                                                const isOutgoing = msg.direction === 'outgoing';
                                                const statusLabel = msg.deliveryStatus || '';
                                                const isFailed = statusLabel === 'Failed';
                                                const hasAttachment = Boolean(msg.attachmentUrl || msg.attachmentName);
                                                const hasInlineMedia = Boolean(
                                                    msg.attachmentUrl &&
                                                    (msg.attachmentKind === 'image' ||
                                                        msg.attachmentKind === 'video' ||
                                                        msg.attachmentKind === 'audio')
                                                );
                                                const AttachmentIcon =
                                                    msg.attachmentKind === 'image'
                                                        ? ImageIcon
                                                        : msg.attachmentKind === 'video'
                                                            ? Video
                                                            : msg.attachmentKind === 'audio'
                                                                ? Music
                                                                : FileText;
                                                return (
                                                    <div
                                                        key={msg.id}
                                                        data-message-id={msg.id}
                                                        data-message-failed={isFailed ? 'true' : undefined}
                                                        className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}
                                                    >
                                                        <div
                                                            className={`split-chat-bubble ${isOutgoing
                                                                ? 'split-chat-bubble--outgoing'
                                                                : 'split-chat-bubble--incoming'
                                                                } ${state.highlightedFailedId &&
                                                                    String(state.highlightedFailedId) === String(msg.id)
                                                                    ? 'ring-2 ring-red-400 ring-offset-2 transition-shadow'
                                                                    : ''
                                                                }`}
                                                        >
                                                            {hasAttachment && (
                                                                <div className="mb-2.5 space-y-2">
                                                                    {msg.attachmentKind === 'image' && msg.attachmentUrl ? (
                                                                        <a
                                                                            href={msg.attachmentUrl}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="block overflow-hidden rounded-md"
                                                                        >
                                                                            <img
                                                                                src={msg.attachmentUrl}
                                                                                alt={msg.attachmentName || 'Image'}
                                                                                className="max-h-80 w-full object-contain"
                                                                            />
                                                                        </a>
                                                                    ) : null}

                                                                    {msg.attachmentKind === 'video' && msg.attachmentUrl ? (
                                                                        <video
                                                                            src={msg.attachmentUrl}
                                                                            controls
                                                                            className="max-h-80 w-full object-contain rounded-md"
                                                                        />
                                                                    ) : null}

                                                                    {msg.attachmentKind === 'audio' && msg.attachmentUrl ? (
                                                                        <audio
                                                                            src={msg.attachmentUrl}
                                                                            controls
                                                                            className="w-full"
                                                                        />
                                                                    ) : null}

                                                                    {!hasInlineMedia && (
                                                                        <div className="split-chat-attachment !mb-0 !flex-col !items-stretch !gap-1.5">
                                                                            <div className="flex items-center gap-2 min-w-0">
                                                                                <AttachmentIcon className="w-4 h-4 text-green shrink-0" />
                                                                                {msg.attachmentUrl ? (
                                                                                    <a
                                                                                        href={msg.attachmentUrl}
                                                                                        target="_blank"
                                                                                        rel="noopener noreferrer"
                                                                                        className="truncate flex-1 hover:underline"
                                                                                        title={msg.attachmentName || msg.attachmentUrl}
                                                                                    >
                                                                                        {msg.attachmentName || 'Attachment'}
                                                                                    </a>
                                                                                ) : (
                                                                                    <span className="truncate flex-1">
                                                                                        {msg.attachmentName || 'Attachment'}
                                                                                    </span>
                                                                                )}
                                                                                {msg.attachmentUrl ? (
                                                                                    <div className="flex items-center gap-1 shrink-0">
                                                                                        <a
                                                                                            href={msg.attachmentUrl}
                                                                                            target="_blank"
                                                                                            rel="noopener noreferrer"
                                                                                            className="btn-icon-ghost shrink-0"
                                                                                            title="Open in new tab"
                                                                                            aria-label={`Open ${msg.attachmentName || 'attachment'} in new tab`}
                                                                                        >
                                                                                            <ExternalLink className="w-3.5 h-3.5" />
                                                                                        </a>
                                                                                        <button
                                                                                            type="button"
                                                                                            className="btn-icon-ghost shrink-0"
                                                                                            title="Download"
                                                                                            aria-label={`Download ${msg.attachmentName || 'attachment'}`}
                                                                                            onClick={() =>
                                                                                                downloadAttachmentFile(
                                                                                                    msg.attachmentUrl || '',
                                                                                                    msg.attachmentName || 'download'
                                                                                                )
                                                                                            }
                                                                                        >
                                                                                            <Download className="w-3.5 h-3.5" />
                                                                                        </button>
                                                                                    </div>
                                                                                ) : null}
                                                                            </div>
                                                                            {msg.attachmentUrl ? (
                                                                                <a
                                                                                    href={msg.attachmentUrl}
                                                                                    target="_blank"
                                                                                    rel="noopener noreferrer"
                                                                                    className="block break-all text-[11px] font-normal text-green hover:underline"
                                                                                >
                                                                                    {msg.attachmentUrl}
                                                                                </a>
                                                                            ) : null}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}

                                                            {msg.text ? (
                                                                <p className="m-0 chat-message-text whitespace-pre-line">
                                                                    {formatWhatsAppMarkdown(msg.text)}
                                                                </p>
                                                            ) : null}

                                                            <div className="mt-2 text-right chat-sub-text">
                                                                {msg.senderName}
                                                                {msg.timeLabel ? ` · ${msg.timeLabel}` : ''}
                                                                {statusLabel ? (
                                                                    <span
                                                                        className={
                                                                            isFailed
                                                                                ? ' text-red-500'
                                                                                : statusLabel === 'Read'
                                                                                  ? ' font-medium text-sky-600 dark:text-sky-400'
                                                                                  : ''
                                                                        }
                                                                    >
                                                                        {` · ${statusLabel}`}
                                                                    </span>
                                                                ) : null}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            </>
                                        )}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    {state.showTemplatesPopover && (
                                        <div className="absolute bottom-2 left-3 right-3 z-30 flex max-h-[75%] flex-col overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-[0_14px_34px_rgba(15,23,42,0.14)] dark:border-[#26332c] dark:bg-[#0e1726]">
                                            <div className="flex shrink-0 flex-col gap-2.5 border-b border-[#e5e7eb] bg-[#f8faf9] px-4 py-3 dark:border-[#1f2937] dark:bg-[#111b2b]">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className="chat-heading">
                                                            Approved WhatsApp Templates
                                                        </span>
                                                        <span className="rounded-full bg-[#e5f3eb] px-2 py-0.5 text-[11px] font-semibold text-[#1b5e3a] dark:bg-[#14281c] dark:text-[#86efac]">
                                                            {templates.length}
                                                        </span>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setState({ showTemplatesPopover: false })}
                                                        className={CLEAR_CLOSE_BTN_CLASS}
                                                        aria-label="Close templates"
                                                        title="Close templates"
                                                    >
                                                        <X className="h-4 w-4 stroke-[2.25]" />
                                                    </button>
                                                </div>

                                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                                    <div className="relative flex flex-1 items-center">
                                                        <Search className="pointer-events-none absolute left-3 h-4 w-4 text-gray-400" />
                                                        <input
                                                            type="text"
                                                            value={state.templateSearch}
                                                            onChange={(e) =>
                                                                setState({ templateSearch: e.target.value })
                                                            }
                                                            placeholder="Search templates by name, title, or content..."
                                                            className="w-full rounded-lg border border-[#d1d5db] bg-white py-2 pl-9 pr-8 text-[13px] text-primary placeholder:text-[#9ca3af] focus:border-[#246b45] focus:outline-none focus:ring-1 focus:ring-[#246b45] dark:border-[#374151] dark:bg-[#0e1726] dark:text-white"
                                                        />
                                                        {state.templateSearch && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setState({ templateSearch: '' })}
                                                                className="absolute right-2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
                                                                aria-label="Clear template search"
                                                            >
                                                                <X className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                    <div className="w-full sm:w-44 shrink-0">
                                                        <CustomSelect
                                                            options={TEMPLATE_ATTACHMENT_FILTER_OPTIONS}
                                                            value={state.templateAttachmentType}
                                                            onChange={(opt) =>
                                                                setState({
                                                                    templateAttachmentType:
                                                                        opt || TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
                                                                })
                                                            }
                                                            placeholder="All"
                                                            isClearable={false}
                                                            isSearchable={false}
                                                            bgColor="#ffffff"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="custom-scroll min-h-0 flex-1 divide-y divide-[#f3f4f6] overflow-y-auto overscroll-contain dark:divide-[#1f2937]">
                                                {state.isLoadingTemplates ? (
                                                    <div className="px-4 py-6 text-center chat-meta">
                                                        Loading templates...
                                                    </div>
                                                ) : templates.length === 0 ? (
                                                    <div className="px-4 py-6 text-center chat-meta">
                                                        {state.templateSearch.trim()
                                                            ? `No templates found matching "${state.templateSearch.trim()}".`
                                                            : 'No templates found.'}
                                                    </div>
                                                ) : (
                                                    templates.map((tpl) => {
                                                        const mediaKind = resolveTemplateMediaKind(
                                                            tpl.attachmentType,
                                                            tpl.headerType,
                                                            tpl.attachmentUrl,
                                                            tpl.attachmentName
                                                        );
                                                        const hasImage =
                                                            mediaKind === 'image' &&
                                                            Boolean(tpl.attachmentUrl || tpl.attachmentName);
                                                        const hasVideo =
                                                            mediaKind === 'video' &&
                                                            Boolean(tpl.attachmentUrl || tpl.attachmentName);
                                                        const hasDoc =
                                                            mediaKind === 'document' &&
                                                            Boolean(tpl.attachmentUrl || tpl.attachmentName);

                                                        return (
                                                            <div
                                                                key={tpl.id}
                                                                role="button"
                                                                tabIndex={0}
                                                                onClick={() => handleApplyTemplate(tpl)}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                                        e.preventDefault();
                                                                        handleApplyTemplate(tpl);
                                                                    }
                                                                }}
                                                                className="flex w-full cursor-pointer flex-col gap-2.5 px-4 py-3.5 text-left transition-colors hover:bg-[#f4faf6] dark:hover:bg-[#14281c]/70"
                                                            >
                                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                                    <div className="flex min-w-0 flex-1 items-center gap-2">
                                                                        <span className="truncate text-[15.5px] font-bold text-[#1b5e3a] dark:text-[#86efac]">
                                                                            {tpl.label}
                                                                        </span>
                                                                        {tpl.defaultHeading && (
                                                                            <span className="truncate rounded bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                                                                {tpl.defaultHeading}
                                                                            </span>
                                                                        )}
                                                                    </div>

                                                                    <div className="flex shrink-0 items-center gap-1.5">
                                                                        {hasImage && (
                                                                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                                                                                <ImageIcon className="h-3 w-3" />
                                                                                <span>Image</span>
                                                                            </span>
                                                                        )}
                                                                        {hasVideo && (
                                                                            <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
                                                                                <Video className="h-3 w-3" />
                                                                                <span>Video</span>
                                                                            </span>
                                                                        )}
                                                                        {hasDoc && (
                                                                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                                                                                <FileText className="h-3 w-3" />
                                                                                <span>Document</span>
                                                                            </span>
                                                                        )}
                                                                        {tpl.language && (
                                                                            <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                                                {tpl.language}
                                                                            </span>
                                                                        )}
                                                                        {tpl.category && (
                                                                            <span className="rounded-md bg-[#eaf5ed] px-2 py-0.5 text-[11px] font-semibold text-[#1b5e3a] dark:bg-[#14281c] dark:text-[#86efac]">
                                                                                {tpl.category}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div className="space-y-2.5">
                                                                    <p className="m-0 line-clamp-3 whitespace-pre-line text-[12.5px] leading-relaxed text-secondary dark:text-gray-300">
                                                                        {formatWhatsAppMarkdown(tpl.body)}
                                                                    </p>

                                                                    {hasImage && (
                                                                        <div>
                                                                            {tpl.attachmentUrl ? (
                                                                                <a
                                                                                    href={tpl.attachmentUrl}
                                                                                    target="_blank"
                                                                                    rel="noopener noreferrer"
                                                                                    onClick={(e) => e.stopPropagation()}
                                                                                    title={tpl.attachmentName || 'Open image'}
                                                                                    className="group inline-block overflow-hidden rounded-lg border border-[#e5e7eb] bg-white p-1 dark:border-[#26332c] dark:bg-gray-900"
                                                                                >
                                                                                    <img
                                                                                        src={tpl.attachmentUrl}
                                                                                        alt={tpl.attachmentName || tpl.label}
                                                                                        className="max-h-56 w-auto max-w-full rounded object-contain transition group-hover:scale-[1.01] sm:max-w-[380px]"
                                                                                    />
                                                                                </a>
                                                                            ) : (
                                                                                <div className="flex h-20 w-28 items-center justify-center rounded-lg border border-[#e5e7eb] bg-gray-50 text-gray-400">
                                                                                    <ImageIcon className="h-5 w-5" />
                                                                                </div>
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
                                                                                    className="max-h-56 w-full max-w-md rounded-lg border border-[#e5e7eb] bg-black dark:border-[#26332c]"
                                                                                />
                                                                            ) : (
                                                                                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e7eb] bg-gray-50 px-3 py-2 text-[12px] text-secondary">
                                                                                    <Video className="h-4 w-4 text-[#1b5e3a]" />
                                                                                    <span>{tpl.attachmentName || 'Video attachment'}</span>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    )}

                                                                    {hasDoc && (
                                                                        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d7e8de] bg-[#f6fbf8] px-3 py-2 dark:border-[#234230] dark:bg-[#12261b]">
                                                                            <div className="flex min-w-0 items-center gap-2">
                                                                                <FileText className="h-4 w-4 shrink-0 text-[#1b5e3a] dark:text-[#86efac]" />
                                                                                <span className="truncate text-[12px] font-medium text-primary dark:text-gray-200">
                                                                                    {tpl.attachmentName || 'Document attachment'}
                                                                                </span>
                                                                            </div>
                                                                            {tpl.attachmentUrl && (
                                                                                <a
                                                                                    href={tpl.attachmentUrl}
                                                                                    target="_blank"
                                                                                    rel="noopener noreferrer"
                                                                                    onClick={(e) => e.stopPropagation()}
                                                                                    className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#1b5e3a] hover:bg-[#e5f3eb] dark:text-[#86efac] dark:hover:bg-[#1a3827]"
                                                                                >
                                                                                    <Download className="h-3 w-3" />
                                                                                    <span>View</span>
                                                                                </a>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Selected Template Preview (above composer) — read-only */}
                                {state.selectedTemplateId != null && (() => {
                                    const selectedMediaKind = resolveTemplateMediaKind(
                                        state.selectedTemplateAttachmentType,
                                        '',
                                        state.selectedTemplateAttachmentUrl,
                                        state.selectedTemplateAttachmentName
                                    );
                                    const hasSelectedImage =
                                        selectedMediaKind === 'image' &&
                                        Boolean(state.selectedTemplateAttachmentUrl || state.selectedTemplateAttachmentName);
                                    const hasSelectedVideo =
                                        selectedMediaKind === 'video' &&
                                        Boolean(state.selectedTemplateAttachmentUrl || state.selectedTemplateAttachmentName);
                                    const hasSelectedDoc =
                                        selectedMediaKind === 'document' &&
                                        Boolean(state.selectedTemplateAttachmentUrl || state.selectedTemplateAttachmentName);

                                    return (
                                        <div className="border-t border-[#e5e7eb] bg-[#f3f6f5] px-4 py-3 dark:border-[#1f2937] dark:bg-[#14281c]">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
                                                    <span className="chat-label !mb-0 inline-flex items-center leading-5">
                                                        Selected template
                                                    </span>
                                                    <span className="inline-flex items-center truncate text-[15px] font-bold leading-5 text-[#1b5e3a] dark:text-[#86efac]">
                                                        {state.selectedTemplateLabel || 'Template'}
                                                    </span>
                                                    {state.selectedTemplateTitle && (
                                                        <span className="inline-flex items-center rounded bg-white px-2 py-0.5 text-[11px] font-semibold leading-4 text-primary shadow-sm dark:bg-[#0e1726] dark:text-gray-200">
                                                            {state.selectedTemplateTitle}
                                                        </span>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleClearSelectedTemplate}
                                                    className={CLEAR_CLOSE_BTN_CLASS}
                                                    aria-label="Remove template"
                                                    title="Close selected template"
                                                >
                                                    <X className="h-4 w-4 stroke-[2.25]" />
                                                </button>
                                            </div>

                                            {(state.selectedTemplateBody || hasSelectedImage || hasSelectedVideo || hasSelectedDoc) && (
                                                <div className="custom-scroll mt-2 max-h-[280px] space-y-2.5 overflow-y-auto overscroll-contain pr-1">
                                                    {state.selectedTemplateBody ? (
                                                        <p className="m-0 chat-sub-text whitespace-pre-line">
                                                            {formatWhatsAppMarkdown(
                                                                fillTemplatePlaceholders(
                                                                    state.selectedTemplateBody,
                                                                    activeConversation.studentName,
                                                                    activeConversation.city
                                                                )
                                                            )}
                                                        </p>
                                                    ) : null}

                                                    {hasSelectedImage && (
                                                        <div className="flex items-center gap-2.5">
                                                            {state.selectedTemplateAttachmentUrl ? (
                                                                <a
                                                                    href={state.selectedTemplateAttachmentUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="block overflow-hidden rounded-lg border border-[#d1e7da] bg-white dark:border-[#2c4a39] dark:bg-[#0e1726]"
                                                                >
                                                                    <img
                                                                        src={state.selectedTemplateAttachmentUrl}
                                                                        alt={state.selectedTemplateAttachmentName || state.selectedTemplateLabel}
                                                                        className="max-h-48 w-auto max-w-full object-contain sm:max-w-[340px]"
                                                                    />
                                                                </a>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 text-[12px] text-secondary">
                                                                    <ImageIcon className="h-4 w-4 text-[#1b5e3a]" />
                                                                    <span>{state.selectedTemplateAttachmentName}</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}

                                                    {hasSelectedVideo && (
                                                        <div>
                                                            {state.selectedTemplateAttachmentUrl ? (
                                                                <video
                                                                    controls
                                                                    src={state.selectedTemplateAttachmentUrl}
                                                                    className="max-h-48 w-full max-w-sm rounded-lg border border-[#d1e7da] bg-black dark:border-[#2c4a39]"
                                                                />
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 text-[12px] text-secondary">
                                                                    <Video className="h-4 w-4 text-[#1b5e3a]" />
                                                                    <span>{state.selectedTemplateAttachmentName}</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}

                                                    {hasSelectedDoc && (
                                                        <div className="flex max-w-md items-center justify-between gap-2 rounded-lg border border-[#d1e7da] bg-white px-3 py-1.5 dark:border-[#2c4a39] dark:bg-[#0e1726]">
                                                            <div className="flex min-w-0 items-center gap-2">
                                                                <FileText className="h-4 w-4 shrink-0 text-[#1b5e3a] dark:text-[#86efac]" />
                                                                <span className="truncate text-[12px] font-medium text-primary dark:text-gray-200">
                                                                    {state.selectedTemplateAttachmentName || 'Document attachment'}
                                                                </span>
                                                            </div>
                                                            {state.selectedTemplateAttachmentUrl && (
                                                                <a
                                                                    href={state.selectedTemplateAttachmentUrl}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#1b5e3a] hover:underline dark:text-[#86efac]"
                                                                >
                                                                    <Download className="h-3 w-3" />
                                                                    <span>View</span>
                                                                </a>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}

                                {/* Pending Attachment Preview */}
                                {state.pendingAttachment && (
                                    <div className="px-4 py-2 bg-[#f3f6f5] border-t border-[#e5e7eb] flex items-center justify-between gap-2 dark:bg-[#14281c] dark:border-[#1f2937]">
                                        <div className="flex items-center gap-2 chat-accent truncate">
                                            <FileText className="w-4 h-4 shrink-0" />
                                            <span className="truncate">Attached: {state.pendingAttachment}</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({ pendingAttachment: '', pendingAttachmentFile: null })
                                            }
                                            className={CLEAR_CLOSE_BTN_CLASS}
                                            aria-label="Remove attachment"
                                            title="Remove attachment"
                                        >
                                            <X className="h-4 w-4 stroke-[2.25]" />
                                        </button>
                                    </div>
                                )}

                                {/* 24-Hour / First Message Template Info Banner */}
                                {templateWindowNotice && (
                                    <div className="flex items-center gap-2 border-t border-[#fde68a] bg-[#fffbeb] px-4 py-2 text-[12.5px] text-[#92400e] dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
                                        <Info className="h-4 w-4 shrink-0 text-[#d97706] dark:text-amber-300" />
                                        <span className="leading-snug">{templateWindowNotice.text}</span>
                                    </div>
                                )}

                                {/* Bottom Composer */}
                                <div className="split-chat-composer">

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        className="hidden"
                                        onChange={handleAttachmentChange}
                                    />

                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isTemplateOnlyMode}
                                        className="btn-icon disabled:cursor-not-allowed disabled:opacity-50"
                                        title={
                                            isTemplateOnlyMode
                                                ? 'Only template messages are allowed until a student reply is received'
                                                : 'Attach brochure or document'
                                        }
                                        aria-label="Attach file"
                                    >
                                        <Paperclip className="w-4 h-4" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({ showTemplatesPopover: !state.showTemplatesPopover })
                                        }
                                        className="btn-sm-outline"
                                    >
                                        <span>Templates</span>
                                    </button>

                                    <textarea
                                        value={isTemplateOnlyMode ? '' : state.draftMessage}
                                        onChange={(e) => {
                                            if (isTemplateOnlyMode) return;
                                            setState({
                                                draftMessage: e.target.value,
                                            });
                                        }}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendMessage();
                                            }
                                        }}
                                        disabled={isTemplateOnlyMode}
                                        rows={1}
                                        placeholder={
                                            isTemplateOnlyMode
                                                ? 'You can only send a template until a student reply message is received...'
                                                : state.selectedTemplateId != null
                                                    ? 'Add another message (optional)...'
                                                    : `Hello ${activeConversation.studentName}`
                                        }
                                        className="split-chat-composer__input min-h-[38px] max-h-28 resize-y py-1.5 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 dark:disabled:bg-gray-800/60 dark:disabled:text-gray-500"
                                    />

                                    <button
                                        type="button"
                                        onClick={handleSendMessage}
                                        disabled={
                                            state.isSendingMessage ||
                                            (isTemplateOnlyMode
                                                ? state.selectedTemplateId == null
                                                : state.selectedTemplateId == null &&
                                                !state.draftMessage.trim() &&
                                                !state.pendingAttachmentFile)
                                        }
                                        className="btn-modal-solid"
                                    >
                                        <Send />
                                        <span>{state.isSendingMessage ? 'Sending...' : 'Send'}</span>
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#e5f3eb] text-[#1b5e3a] dark:bg-[#14281c] dark:text-[#86efac]">
                                    <MessageSquare className="h-7 w-7" />
                                </div>
                                <h3 className="m-0 text-base font-semibold text-primary dark:text-white">
                                    KAHE Admissions WhatsApp
                                </h3>
                                <p className="mt-1.5 max-w-md text-sm text-secondary">
                                    Select a student conversation from the left sidebar to view chat history, send approved WhatsApp templates, or reply.
                                </p>
                                <div className="mt-5 w-full max-w-sm rounded-xl border border-[#e5e7eb] bg-[#f8faf9] p-3.5 text-left dark:border-[#1f2937] dark:bg-[#111b2b]">
                                    <div className="text-[11px] font-semibold uppercase tracking-wide text-secondary">
                                        Sample Message Preview
                                    </div>
                                    <div className="mt-2 rounded-lg bg-white px-3 py-2 text-xs text-primary shadow-2xs dark:bg-[#0e1726] dark:text-gray-200">
                                        Hello! Admissions are now open for Academic Year 2027–28 at Karpagam Institutions. Reply to this message to connect with our admissions team.
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* 3. RIGHT STUDENT SNAPSHOT PANEL */}
                    {state.showSnapshot && activeConversation && (
                        <aside className="split-chat-snapshot" aria-label="Student snapshot">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-[#e5e7eb] dark:border-[#1f2937]">
                                <h3 className="m-0 chat-heading">Student Snapshot</h3>
                                <button
                                    type="button"
                                    onClick={() => setState({ showSnapshot: false })}
                                    className="btn-icon-ghost"
                                    aria-label="Close student snapshot"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto px-4 py-3">
                                {/* Student Summary Header */}
                                <div className="split-chat-snapshot__section !pt-0">
                                    <div className="chat-heading">
                                        {activeConversation.studentName}
                                    </div>
                                    <div className="chat-sub-text">
                                        Record No. {activeConversation.recordNumber} · {activeConversation.city}
                                    </div>
                                    <div className="pt-1.5">
                                        <span className={stageBadgeClass(activeConversation.stage)}>
                                            {activeConversation.stage}
                                        </span>
                                    </div>
                                </div>

                                {/* Contact & Parent */}
                                <div className="split-chat-snapshot__section">
                                    <div className="chat-label">CONTACT &amp; PARENT</div>
                                    <div className="chat-title">
                                        {activeConversation.mobile}
                                    </div>
                                    {activeConversation.parentMobile && (
                                        <div className="chat-sub-text">
                                            {activeConversation.parentLabel || 'Parent (Father)'}:{' '}
                                            <span className="chat-strong">
                                                {activeConversation.parentMobile}
                                            </span>
                                        </div>
                                    )}
                                    {activeConversation.email && (
                                        <div className="chat-sub-text break-all">
                                            {activeConversation.email}
                                        </div>
                                    )}
                                </div>

                                {/* Academic & Course Interest */}
                                <div className="split-chat-snapshot__section">
                                    <div className="chat-label">
                                        ACADEMIC &amp; COURSE INTEREST
                                    </div>
                                    <div className="chat-strong body-sub-text">
                                        {activeConversation.institutionShort} · {activeConversation.course}
                                    </div>
                                    <div className="chat-sub-text">
                                        {activeConversation.qualification || 'UG · 12th / HSC'}
                                        {activeConversation.marksSummary
                                            ? ` (${activeConversation.marksSummary})`
                                            : ''}
                                    </div>
                                </div>

                                {/* Assignment & Follow-Up */}
                                <div className="split-chat-snapshot__section">
                                    <div className="chat-label">
                                        ASSIGNMENT &amp; FOLLOW-UP
                                    </div>
                                    <div className="chat-sub-text">
                                        Owner:{' '}
                                        <span className="chat-strong">
                                            {activeConversation.owner}
                                        </span>
                                    </div>
                                    <div className="chat-sub-text">
                                        Calls: {activeConversation.callsAttempted ?? 1} · Last:{' '}
                                        {activeConversation.lastOutcome || 'Interested'}
                                    </div>
                                    {(activeConversation.followUpBadge || activeConversation.followUpDate) && (
                                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                                            {activeConversation.followUpBadge && (
                                                <span className="badge-stage-warning badge-stage-warning--compact">
                                                    {activeConversation.followUpBadge}
                                                </span>
                                            )}
                                            {activeConversation.followUpDate && (
                                                <span className="chat-meta">
                                                    {formatDisplayDate(activeConversation.followUpDate)}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                <div className="pt-3 space-y-2">
                                    {/* <button
                                        type="button"
                                        onClick={() => setState({ showCallModal: true })}
                                        className="btn-action-solid !w-full rounded-md"
                                    >
                                        <Phone />
                                        <span>Call &amp; Update</span>
                                    </button> */}

                                    <button
                                        type="button"
                                        onClick={() => setState({ showStageModal: true })}
                                        className="btn-action-outline !w-full rounded-md"
                                    >
                                        <ArrowLeftRight />
                                        <span>Move Admission Stage</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setState({ showDetailSidebar: true })}
                                        className="btn-soft-green !w-full"
                                    >
                                        <User />
                                        <span>Open Full Profile</span>
                                    </button>
                                </div>
                            </div>
                        </aside>
                    )}
                </div>
            ) : (
                <WhatsAppBroadcastPanel
                    currentSenderName={currentSenderName}
                    broadcasts={broadcasts}
                    templates={templates}
                    initialAudienceContacts={state.broadcastAudienceContacts ?? undefined}
                    initialSelectedContactIds={
                        state.broadcastSelectedContactIds?.length
                            ? state.broadcastSelectedContactIds
                            : undefined
                    }
                    initialSelectedContacts={
                        state.broadcastSelectedContacts?.length
                            ? state.broadcastSelectedContacts
                            : undefined
                    }
                    createSignal={state.createBroadcastSignal}
                    onCreateBroadcast={(item) => setState({ broadcasts: [item, ...broadcasts] })}
                    onUpdateBroadcasts={(nextList) => setState({ broadcasts: nextList })}
                    onSendCampaignMessages={handleBulkSendMessages}
                />
            )}

            {/* ── Shared Action Modals & Detail Drawer ───────────────────────── */}
            {activeConversation && (
                <>
                    <CallAndUpdateModal
                        open={state.showCallModal}
                        onClose={() => setState({ showCallModal: false })}
                        studentName={activeConversation.studentName}
                        recordNumber={activeConversation.recordNumber}
                        mobile={activeConversation.mobile}
                        email={activeConversation.email}
                        parentName={activeConversation.parentName}
                        parentMobile={activeConversation.parentMobile}
                        qualification={activeConversation.qualification}
                        statusBadge={activeConversation.stage}
                        institutionShort={activeConversation.institutionShort}
                        course={activeConversation.course}
                        city={activeConversation.city}
                        callsAttempted={activeConversation.callsAttempted ?? 1}
                        callsConnected={activeConversation.callsConnected ?? 1}
                        scheduledAt={`${formatDisplayDate(activeConversation.followUpDate || '2026-12-07')} 11:00 AM`}
                        onSave={(payload) => {
                            const updated = conversations.map((c) => {
                                if (c.id !== activeConversation.id) return c;
                                const formattedDate = payload.followUpDate
                                    ? payload.followUpDate.toISOString().slice(0, 10)
                                    : c.followUpDate;
                                return {
                                    ...c,
                                    callsAttempted: (c.callsAttempted ?? 0) + 1,
                                    callsConnected:
                                        (c.callsConnected ?? 0) + (payload.countsConnected ? 1 : 0),
                                    lastOutcome: payload.outcomeLabel,
                                    followUpDate: formattedDate,
                                    followUpBadge:
                                        payload.nextAction === 'schedule' ? 'Scheduled' : c.followUpBadge,
                                };
                            });
                            setState({ conversations: updated, showCallModal: false });
                            Success(
                                `Call activity saved (${payload.outcomeLabel}) for ${activeConversation.studentName}.`
                            );
                        }}
                    />

                    <UpdateAdmissionStageModal
                        open={state.showStageModal}
                        onClose={() => setState({ showStageModal: false })}
                        contactId={
                            activeConversation.id?.startsWith('CRM-') &&
                            /^\d+$/.test(activeConversation.id.replace('CRM-', ''))
                                ? activeConversation.id.replace('CRM-', '')
                                : activeConversation.id
                        }
                        studentName={activeConversation.studentName}
                        recordNumber={activeConversation.recordNumber}
                        institutionShort={activeConversation.institutionShort}
                        currentStage={activeConversation.stage}
                        mode={router.pathname.startsWith('/telecaller') ? 'telecaller' : 'admin'}
                        onConfirm={handleStageConfirmed}
                    />

                    <ContactDetailSidebar
                        open={state.showDetailSidebar}
                        onClose={() => setState({ showDetailSidebar: false })}
                        contact={toContactDetailData(activeConversation)}
                        initialTab="overview"
                        mode={
                            router.pathname.startsWith('/telecaller')
                                ? 'telecaller'
                                : router.pathname.startsWith('/counsellor')
                                  ? 'counsellor'
                                  : 'admin'
                        }
                    />
                </>
            )}
        </div>
    );
};

export default WhatsAppWorkspace;
