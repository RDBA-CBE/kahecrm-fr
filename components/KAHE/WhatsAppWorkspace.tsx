import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ArrowLeft,
    ArrowLeftRight,
    FileText,
    MessageSquare,
    PanelRightClose,
    PanelRightOpen,
    Paperclip,
    Phone,
    Plus,
    Radio,
    Search,
    Send,
    User,
    X,
} from 'lucide-react';
import Modal from '@/common_component/modal';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import { Success, useSetState } from '@/utils/functions.utils';

export type WhatsAppPeriodFilter = 'all' | 'today' | 'week' | 'month' | 'year';

export interface WhatsAppMessageItem {
    id: string;
    direction: 'outgoing' | 'incoming';
    text: string;
    senderName: string;
    timeLabel: string;
    attachmentName?: string;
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
    period: Exclude<WhatsAppPeriodFilter, 'all'>;
    unreadCount: number;
    permitted?: boolean;
    messages: WhatsAppMessageItem[];
}

export interface WhatsAppBroadcastItem {
    id: string;
    title: string;
    audience: string;
    templateName: string;
    recipientCount: number;
    deliveredCount: number;
    readCount: number;
    status: 'Sent' | 'Scheduled';
    sentAt: string;
    createdBy: string;
}

export interface WhatsAppTemplateOption {
    id: string;
    label: string;
    body: string;
}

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

export const DEFAULT_WHATSAPP_TEMPLATES: WhatsAppTemplateOption[] = [
    {
        id: 'tpl-brochure',
        label: 'Course Brochure & Campus Visit',
        body: 'Vanakkam! Sharing the Karpagam Admissions course brochure. We invite you to visit our campus admissions desk for a personalized counselling session.',
    },
    {
        id: 'tpl-counselling',
        label: 'Counselling Slot Confirmation',
        body: 'Hi! Your admissions counselling session at Block A Admissions Lounge is scheduled for today at 11:00 AM. Kindly carry a copy of your marksheet.',
    },
    {
        id: 'tpl-scholarship',
        label: 'Merit Scholarship Eligibility',
        body: 'Congratulations! Based on your academic score, you may be eligible for KAHE Merit Scholarship slabs. Reply YES to speak with our Admissions Counsellor.',
    },
    {
        id: 'tpl-documents',
        label: 'Document Verification Reminder',
        body: 'Gentle reminder to upload or bring your 10th/12th marksheet and Transfer Certificate to complete your application verification for AY 2026-27.',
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
        period: 'week',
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
        period: 'week',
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
        period: 'month',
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
        id: 'BC-2026-04',
        title: 'AY 2026–27 Merit Scholarship Window Open',
        audience: 'Interested & Counselling Students (Coimbatore / Erode)',
        templateName: 'Merit Scholarship Eligibility',
        recipientCount: 148,
        deliveredCount: 145,
        readCount: 121,
        status: 'Sent',
        sentAt: 'Today · 9:00 AM',
        createdBy: 'Priya Nair',
    },
    {
        id: 'BC-2026-03',
        title: 'Weekend Campus Visit & Lab Open House',
        audience: 'B.E. / B.Tech Applicants (AY 2026–27)',
        templateName: 'Course Brochure & Campus Visit',
        recipientCount: 92,
        deliveredCount: 89,
        readCount: 74,
        status: 'Sent',
        sentAt: 'Yesterday · 4:30 PM',
        createdBy: 'Prof. Rajesh Kumar',
    },
    {
        id: 'BC-2026-02',
        title: 'Applied Stage Document Verification Reminder',
        audience: 'Applied — Pending Marksheet Upload',
        templateName: 'Document Verification Reminder',
        recipientCount: 36,
        deliveredCount: 0,
        readCount: 0,
        status: 'Scheduled',
        sentAt: 'Tomorrow · 10:00 AM',
        createdBy: 'Arunachalam S.',
    },
];

const PERIOD_OPTIONS: { id: WhatsAppPeriodFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This Week' },
    { id: 'month', label: 'This Month' },
    { id: 'year', label: 'This Year' },
];

const AUDIENCE_OPTIONS = [
    { value: 'Interested Students (24)', label: 'Interested Students (24)' },
    { value: 'Counselling Scheduled (18)', label: 'Counselling Scheduled (18)' },
    { value: 'Applied — Docs Pending (15)', label: 'Applied — Docs Pending (15)' },
    { value: 'All Permitted Contacts (52)', label: 'All Permitted Contacts (52)' },
];

const stageBadgeClass = (stage: string) => {
    const normalized = stage.toLowerCase();
    if (normalized.includes('interested') || normalized.includes('admitted') || normalized.includes('applied')) {
        return 'badge-soft-green';
    }
    return 'badge-stage-warning badge-stage-warning--compact';
};

const toContactDetailData = (conv: WhatsAppConversation): ContactDetailData => ({
    id: conv.id,
    studentName: conv.studentName,
    statusBadge: conv.stage,
    recordNumber: conv.recordNumber,
    academicYear: '2026–27',
    leadSource: conv.leadSource || 'Website',
    owner: conv.owner,
    callsAttempted: conv.callsAttempted ?? 1,
    callsConnected: conv.callsConnected ?? 1,
    lastOutcome: conv.lastOutcome || 'Interested',
    nextAction: 'Follow-up via WhatsApp / Counselling Lounge',
    assignedOwner: conv.owner,
    followUpOwner: conv.owner,
    assignedDate: conv.followUpDate || '2026-12-05',
    createdDate: '2026-12-04',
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
    subtitle = 'Academic Year AY 2026–27',
    scopeLabel = 'All Scope',
    permittedCount = 52,
    currentSenderName = 'Prof. Rajesh Kumar',
    initialConversations = DEFAULT_WHATSAPP_CONVERSATIONS,
    initialBroadcasts = DEFAULT_WHATSAPP_BROADCASTS,
    templates = DEFAULT_WHATSAPP_TEMPLATES,
    initialSelectedId = 'WA-CONV-6',
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [state, setState] = useSetState({
        activeView: 'chats' as 'chats' | 'broadcasts',
        conversations: initialConversations,
        broadcasts: initialBroadcasts,
        selectedId: initialSelectedId,
        searchQuery: '',
        scopeTab: 'permitted' as 'permitted' | 'unread',
        periodFilter: 'all' as WhatsAppPeriodFilter,
        showSnapshot: true,
        mobileShowThread: false,
        draftMessage: '',
        pendingAttachment: '',
        showTemplatesPopover: false,
        showCallModal: false,
        showStageModal: false,
        showDetailSidebar: false,
        showCreateBroadcastModal: false,
        broadcastTitle: '',
        broadcastAudience: AUDIENCE_OPTIONS[0],
        broadcastTemplate: templates[0] || DEFAULT_WHATSAPP_TEMPLATES[0],
        broadcastBody: (templates[0] || DEFAULT_WHATSAPP_TEMPLATES[0])?.body || '',
    });

    const conversations: WhatsAppConversation[] = state.conversations;
    const broadcasts: WhatsAppBroadcastItem[] = state.broadcasts;

    const filteredConversations = useMemo(() => {
        const q = String(state.searchQuery || '').trim().toLowerCase();
        return conversations.filter((conv) => {
            if (state.scopeTab === 'unread' && conv.unreadCount <= 0) return false;
            if (state.periodFilter !== 'all') {
                if (state.periodFilter === 'today' && conv.period !== 'today') return false;
                if (state.periodFilter === 'week' && conv.period !== 'today' && conv.period !== 'week') return false;
                if (state.periodFilter === 'month' && conv.period === 'year') return false;
            }
            if (!q) return true;
            const lastMsg = conv.messages[conv.messages.length - 1]?.text || '';
            return (
                conv.studentName.toLowerCase().includes(q) ||
                conv.mobile.replace(/\s+/g, '').includes(q.replace(/\s+/g, '')) ||
                conv.recordNumber.toLowerCase().includes(q) ||
                conv.course.toLowerCase().includes(q) ||
                conv.owner.toLowerCase().includes(q) ||
                lastMsg.toLowerCase().includes(q)
            );
        });
    }, [conversations, state.scopeTab, state.periodFilter, state.searchQuery]);

    const activeConversation = useMemo(() => {
        return (
            conversations.find((c) => c.id === state.selectedId) ||
            filteredConversations[0] ||
            conversations[0] ||
            null
        );
    }, [conversations, filteredConversations, state.selectedId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [activeConversation?.id, activeConversation?.messages.length]);

    const handleSelectConversation = (convId: string) => {
        const updated = conversations.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c));
        setState({
            selectedId: convId,
            conversations: updated,
            mobileShowThread: true,
            showTemplatesPopover: false,
        });
    };

    const handleSendMessage = () => {
        if (!activeConversation) return;
        const trimmed = String(state.draftMessage || '').trim();
        const attachment = String(state.pendingAttachment || '').trim();
        if (!trimmed && !attachment) return;

        const nowLabel = new Date().toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
        });

        const nextMessage: WhatsAppMessageItem = {
            id: `wa-msg-${Date.now()}`,
            direction: 'outgoing',
            senderName: currentSenderName,
            timeLabel: `Today · ${nowLabel}`,
            text: trimmed || `Shared file: ${attachment}`,
            attachmentName: attachment || undefined,
        };

        const updated = conversations.map((c) =>
            c.id === activeConversation.id
                ? {
                      ...c,
                      lastTime: nowLabel,
                      unreadCount: 0,
                      messages: [...c.messages, nextMessage],
                  }
                : c
        );

        setState({
            conversations: updated,
            draftMessage: '',
            pendingAttachment: '',
            showTemplatesPopover: false,
        });
    };

    const handleApplyTemplate = (tpl: WhatsAppTemplateOption) => {
        setState({
            draftMessage: tpl.body,
            showTemplatesPopover: false,
        });
    };

    const handleAttachmentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setState({ pendingAttachment: file.name });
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

    const handleCreateBroadcast = (e: React.FormEvent) => {
        e.preventDefault();
        const campaignTitle = String(state.broadcastTitle || '').trim();
        const bodyText = String(state.broadcastBody || '').trim();
        if (!campaignTitle || !bodyText) return;

        const audienceLabel = state.broadcastAudience?.label || 'All Permitted Contacts (52)';
        const match = audienceLabel.match(/\((\d+)\)/);
        const count = match ? Number(match[1]) : 24;

        const newItem: WhatsAppBroadcastItem = {
            id: `BC-2026-0${broadcasts.length + 2}`,
            title: campaignTitle,
            audience: audienceLabel,
            templateName: state.broadcastTemplate?.label || 'Custom Message',
            recipientCount: count,
            deliveredCount: count,
            readCount: 0,
            status: 'Sent',
            sentAt: 'Just now',
            createdBy: currentSenderName,
        };

        setState({
            broadcasts: [newItem, ...broadcasts],
            showCreateBroadcastModal: false,
            broadcastTitle: '',
            activeView: 'broadcasts',
        });
        Success(`Broadcast "${campaignTitle}" queued for ${count} recipients.`);
    };

    const getPreviewLine = (conv: WhatsAppConversation) => {
        const last = conv.messages[conv.messages.length - 1];
        if (!last) return 'No messages yet';
        return last.direction === 'outgoing' ? `You: ${last.text}` : last.text;
    };

    const totalBroadcastDelivered = broadcasts.reduce((acc, b) => acc + b.deliveredCount, 0);
    const totalBroadcastRead = broadcasts.reduce((acc, b) => acc + b.readCount, 0);
    const readRate = totalBroadcastDelivered > 0 ? Math.round((totalBroadcastRead / totalBroadcastDelivered) * 100) : 0;

    return (
        <div className="crm-page space-y-5">
            {/* ── Page Header ───────────────────────────────────────────────── */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                            <span>Chats</span>
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={state.activeView === 'broadcasts'}
                            onClick={() => setState({ activeView: 'broadcasts' })}
                            className={`contacts-view-toggle__btn ${state.activeView === 'broadcasts' ? 'is-active' : ''}`}
                        >
                            <Radio />
                            <span>Broadcasts</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => setState({ showCreateBroadcastModal: true })}
                        className="btn-action-solid rounded-md"
                    >
                        <Plus />
                        <span>Create Broadcast</span>
                    </button>
                </div>
            </div>

            {/* ── Main Content: Chats 3-Column Split or Broadcasts Tab ──────── */}
            {state.activeView === 'chats' ? (
                <div className="split-chat-shell">
                    {/* 1. LEFT CONVERSATIONS SIDEBAR */}
                    <aside
                        className={`split-chat-sidebar ${state.mobileShowThread ? 'hidden lg:flex' : 'flex'}`}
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

                            <div className="flex items-center justify-between gap-2">
                                <div className="contacts-category-tabs">
                                    <button
                                        type="button"
                                        onClick={() => setState({ scopeTab: 'permitted' })}
                                        className={`contacts-category-tab contacts-category-tab--compact ${
                                            state.scopeTab === 'permitted' ? 'is-active' : ''
                                        }`}
                                    >
                                        <span>Permitted ({permittedCount})</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setState({ scopeTab: 'unread' })}
                                        className={`contacts-category-tab contacts-category-tab--compact ${
                                            state.scopeTab === 'unread' ? 'is-active' : ''
                                        }`}
                                    >
                                        <span>Unread</span>
                                    </button>
                                </div>

                                <span className="chat-sub-text whitespace-nowrap">
                                    {scopeLabel}
                                </span>
                            </div>

                            <div className="split-chat-period-tabs" role="tablist" aria-label="Filter by date">
                                {PERIOD_OPTIONS.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={state.periodFilter === p.id}
                                        onClick={() => setState({ periodFilter: p.id })}
                                        className={`split-chat-period-tab ${
                                            state.periodFilter === p.id ? 'is-active' : ''
                                        }`}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto">
                            {filteredConversations.length === 0 ? (
                                <div className="p-6 text-center chat-meta">
                                    No matching student conversations.
                                </div>
                            ) : (
                                filteredConversations.map((conv) => {
                                    const isSelected = activeConversation?.id === conv.id;
                                    return (
                                        <button
                                            key={conv.id}
                                            type="button"
                                            onClick={() => handleSelectConversation(conv.id)}
                                            className={`split-chat-item ${isSelected ? 'is-active' : ''}`}
                                        >
                                            <span className="avatar-circle-green w-9 h-9 mt-0.5">
                                                {conv.initials}
                                            </span>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="chat-title truncate">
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

                                {/* Scrollable Messages */}
                                <div className="split-chat-thread__body">
                                    {activeConversation.messages.map((msg) => {
                                        const isOutgoing = msg.direction === 'outgoing';
                                        return (
                                            <div
                                                key={msg.id}
                                                className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`split-chat-bubble ${
                                                        isOutgoing
                                                            ? 'split-chat-bubble--outgoing'
                                                            : 'split-chat-bubble--incoming'
                                                    }`}
                                                >
                                                    {msg.attachmentName && (
                                                        <div className="split-chat-attachment">
                                                            <FileText className="w-4 h-4 text-green shrink-0" />
                                                            <span className="truncate">{msg.attachmentName}</span>
                                                        </div>
                                                    )}

                                                    <p className="m-0 chat-message-text whitespace-pre-line">
                                                        {msg.text}
                                                    </p>

                                                    <div className="mt-2 text-right chat-sub-text">
                                                        {msg.senderName} · {msg.timeLabel}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    <div ref={messagesEndRef} />
                                </div>

                                {/* Pending Attachment Preview */}
                                {state.pendingAttachment && (
                                    <div className="px-4 py-2 bg-[#f3f6f5] border-t border-[#e5e7eb] flex items-center justify-between gap-2 dark:bg-[#14281c] dark:border-[#1f2937]">
                                        <div className="flex items-center gap-2 chat-accent truncate">
                                            <FileText className="w-4 h-4 shrink-0" />
                                            <span className="truncate">Attached: {state.pendingAttachment}</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setState({ pendingAttachment: '' })}
                                            className="btn-icon-ghost"
                                            aria-label="Remove attachment"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}

                                {/* Bottom Composer */}
                                <div className="split-chat-composer">
                                    {state.showTemplatesPopover && (
                                        <div className="absolute bottom-[calc(100%+0.5rem)] left-4 z-30 w-80 max-w-[calc(100%-2rem)] rounded-lg border border-[#e5e7eb] bg-white shadow-[0_10px_30px_rgba(15,23,42,0.12)] dark:border-[#26332c] dark:bg-[#0e1726]">
                                            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#f3f4f6] dark:border-[#1f2937]">
                                                <span className="chat-heading">
                                                    Approved WhatsApp Templates
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => setState({ showTemplatesPopover: false })}
                                                    className="btn-icon-ghost"
                                                    aria-label="Close templates"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                            <div className="max-h-56 overflow-y-auto">
                                                {templates.map((tpl) => (
                                                    <button
                                                        key={tpl.id}
                                                        type="button"
                                                        onClick={() => handleApplyTemplate(tpl)}
                                                        className="btn-menu-item split-chat-template-item"
                                                    >
                                                        <span className="chat-accent">
                                                            {tpl.label}
                                                        </span>
                                                        <span className="chat-sub-text line-clamp-2">
                                                            {tpl.body}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        className="hidden"
                                        onChange={handleAttachmentChange}
                                    />

                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        className="btn-icon"
                                        title="Attach brochure or document"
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

                                    <input
                                        type="text"
                                        value={state.draftMessage}
                                        onChange={(e) => setState({ draftMessage: e.target.value })}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleSendMessage();
                                            }
                                        }}
                                        placeholder={`Message ${activeConversation.studentName} (demo)...`}
                                        className="split-chat-composer__input"
                                    />

                                    <button
                                        type="button"
                                        onClick={handleSendMessage}
                                        disabled={!state.draftMessage.trim() && !state.pendingAttachment}
                                        className="btn-modal-solid"
                                    >
                                        <Send />
                                        <span>Send</span>
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-1 items-center justify-center p-6 chat-body">
                                Select a student conversation to view messages.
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
                                                    {activeConversation.followUpDate}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                <div className="pt-3 space-y-2">
                                    <button
                                        type="button"
                                        onClick={() => setState({ showCallModal: true })}
                                        className="btn-action-solid w-full rounded-md"
                                    >
                                        <Phone />
                                        <span>Call &amp; Update</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setState({ showStageModal: true })}
                                        className="btn-action-outline w-full rounded-md"
                                    >
                                        <ArrowLeftRight />
                                        <span>Move Admission Stage</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setState({ showDetailSidebar: true })}
                                        className="btn-soft-green w-full"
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
                /* ── Broadcasts View (Reusing stat-grid / stat-card / review-list) ── */
                <div className="space-y-5">
                    <div className="stat-grid">
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Total Broadcasts</span>
                            <div className="stat-card-value is-compact">{broadcasts.length}</div>
                            <p className="stat-card-subtitle m-0">Campaigns for AY 2026–27</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-success">Messages Delivered</span>
                            <div className="stat-card-value is-compact is-success">
                                {totalBroadcastDelivered}
                            </div>
                            <p className="stat-card-subtitle m-0">Approved template dispatches</p>
                        </div>
                        <div className="stat-card">
                            <span className="stat-card-title is-muted">Read Engagement</span>
                            <div className="stat-card-value is-compact">{readRate}%</div>
                            <p className="stat-card-subtitle m-0">{totalBroadcastRead} messages opened</p>
                        </div>
                        <div className="stat-card is-soft-amber">
                            <span className="stat-card-title is-warning">Scheduled Queue</span>
                            <div className="stat-card-value is-compact is-warning">
                                {broadcasts.filter((b) => b.status === 'Scheduled').length}
                            </div>
                            <p className="stat-card-subtitle m-0">Upcoming automated sends</p>
                        </div>
                    </div>

                    <div className="overview-panel space-y-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="section-title m-0">WhatsApp Broadcast Campaigns</h2>
                                <p className="section-sub-title m-0">
                                    Bulk template dispatches segmented by admission stage and campus campaign.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setState({ showCreateBroadcastModal: true })}
                                className="btn-sm-solid"
                            >
                                <Plus className="w-4 h-4" />
                                <span>New Broadcast</span>
                            </button>
                        </div>

                        <div className="review-list">
                            {broadcasts.map((item) => (
                                <div key={item.id} className="review-row">
                                    <div className="review-row__main">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="record-number">{item.id}</span>
                                            <span className="chat-title">{item.title}</span>
                                        </div>
                                        <div className="mt-1 chat-sub-text">
                                            Audience: {item.audience} · Template: {item.templateName} · By{' '}
                                            {item.createdBy} ({item.sentAt})
                                        </div>
                                    </div>

                                    <div className="review-row__actions">
                                        <span className="chat-sub-text mr-2">
                                            {item.recipientCount} recipients · {item.deliveredCount} delivered
                                        </span>
                                        <span
                                            className={`status-pill ${
                                                item.status === 'Sent'
                                                    ? 'status-pill--success'
                                                    : 'status-pill--warning'
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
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
                        statusBadge={activeConversation.stage}
                        institutionShort={activeConversation.institutionShort}
                        course={activeConversation.course}
                        city={activeConversation.city}
                        callsAttempted={activeConversation.callsAttempted ?? 1}
                        callsConnected={activeConversation.callsConnected ?? 1}
                        scheduledAt={`${activeConversation.followUpDate || '2026-12-07'} 11:00 AM`}
                    />

                    <UpdateAdmissionStageModal
                        open={state.showStageModal}
                        onClose={() => setState({ showStageModal: false })}
                        studentName={activeConversation.studentName}
                        recordNumber={activeConversation.recordNumber}
                        institutionShort={activeConversation.institutionShort}
                        currentStage={activeConversation.stage}
                        onConfirm={handleStageConfirmed}
                    />

                    <ContactDetailSidebar
                        open={state.showDetailSidebar}
                        onClose={() => setState({ showDetailSidebar: false })}
                        contact={toContactDetailData(activeConversation)}
                        initialTab="overview"
                    />
                </>
            )}

            {/* ── Create Broadcast Modal (Common Modal Component) ───────────── */}
            <Modal
                open={state.showCreateBroadcastModal}
                close={() => setState({ showCreateBroadcastModal: false })}
                title="Create WhatsApp Broadcast"
                subTitle="Send an approved WhatsApp template campaign to segmented student enquiries."
                maxWidth="max-w-xl"
                zClass="z-[80]"
            >
                <form onSubmit={handleCreateBroadcast} className="space-y-4">
                    <div>
                        <label className="field-label">Campaign Title</label>
                        <TextInput
                            name="broadcastTitle"
                            value={state.broadcastTitle}
                            onChange={(val: any) =>
                                setState({
                                    broadcastTitle: typeof val === 'string' ? val : val?.target?.value ?? '',
                                })
                            }
                            placeholder="e.g. Counselling Session Reminder — Coimbatore"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="field-label">Target Audience Segment</label>
                            <CustomSelect
                                value={state.broadcastAudience}
                                options={AUDIENCE_OPTIONS}
                                onChange={(opt: any) => setState({ broadcastAudience: opt })}
                                isSearchable={false}
                            />
                        </div>
                        <div>
                            <label className="field-label">Approved Template</label>
                            <CustomSelect
                                value={{
                                    value: state.broadcastTemplate?.id || '',
                                    label: state.broadcastTemplate?.label || '',
                                }}
                                options={templates.map((t) => ({ value: t.id, label: t.label }))}
                                onChange={(opt: any) => {
                                    const found = templates.find((t) => t.id === opt?.value);
                                    if (found) {
                                        setState({
                                            broadcastTemplate: found,
                                            broadcastBody: found.body,
                                        });
                                    }
                                }}
                                isSearchable={false}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="field-label">Message Content</label>
                        <TextArea
                            name="broadcastBody"
                            rows={4}
                            value={state.broadcastBody}
                            onChange={(val: any) =>
                                setState({
                                    broadcastBody: typeof val === 'string' ? val : val?.target?.value ?? '',
                                })
                            }
                            placeholder="Write or customize your WhatsApp broadcast message..."
                            required
                        />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#f3f4f6] dark:border-[#1f2937]">
                        <button
                            type="button"
                            onClick={() => setState({ showCreateBroadcastModal: false })}
                            className="btn-modal-outline"
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn-modal-solid">
                            <Send />
                            <span>Send Broadcast</span>
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
};

export default WhatsAppWorkspace;
