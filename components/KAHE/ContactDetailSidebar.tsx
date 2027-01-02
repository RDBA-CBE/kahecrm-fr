import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
    CalendarClock,
    Download,
    FileText,
    Film,
    Headset,
    Image as ImageIcon,
    Info,
    Loader2,
    LogIn,
    Mail,
    MessageCircle,
    Music,
    Paperclip,
    Pencil,
    Phone,
    Plus,
    Search,
    Send,
    Trash2,
    Upload,
    UserRound,
    Users,
    Video,
    X,
} from 'lucide-react';
import TextInput from '@/components/TextInput';
import TextArea from '@/components/TextArea';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import useDebounce from '@/common_component/useDebounce';
import {
    BroadcastTemplateItem,
    renderTemplateMediaPreview,
    resolveBroadcastTemplateMediaKind,
    TEMPLATE_ATTACHMENT_FILTER_OPTIONS,
} from '@/components/KAHE/WhatsAppBroadcastPanel';
import 'react-quill/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

const CONTACT_EMAIL_EDITOR_MODULES = {
    toolbar: [
        [{ header: [1, 2, 3, false] }],
        ['bold', 'italic', 'underline', 'strike'],
        [{ color: [] }, { background: [] }],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ indent: '-1' }, { indent: '+1' }],
        [{ align: [] }],
        ['link'],
        ['clean'],
    ],
};

const CONTACT_EMAIL_EDITOR_FORMATS = [
    'header',
    'bold',
    'italic',
    'underline',
    'strike',
    'color',
    'background',
    'list',
    'bullet',
    'indent',
    'align',
    'link',
];

const CONTACT_EMAIL_MAX_ATTACHMENTS = 10;
const CONTACT_EMAIL_MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

type ContactComposeAttachment = {
    id: string;
    file: File;
    name: string;
    size: number;
    type: string;
};

const formatContactEmailFileSize = (bytes: number) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isEmptyContactEmailHtml = (html?: string) => {
    if (!html) return true;
    const text = String(html)
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return !text;
};

const hasContactEmailHtmlTags = (value?: string) => {
    const str = String(value || '');
    return /<\/(?:p|div|br|span|strong|em|b|i|u|ul|ol|li|a|table|thead|tbody|tr|td|th|h[1-6]|blockquote|pre)\b[^>]*>|<(?:p|div|br|hr|span|strong|em|b|i|u|ul|ol|li|a|table|tr|td|th|h[1-6]|blockquote|pre|html|body)(?:\s+[^>]*)?\/?>/i.test(
        str
    );
};

const ContactEmailHtmlBody = ({
    html,
    className = '',
}: {
    html?: string;
    className?: string;
}) => {
    const content = String(html || '').trim();
    if (!content) {
        return (
            <div className={className}>
                <p className="text-[13px] text-gray-500">(Empty message body)</p>
            </div>
        );
    }
    if (!hasContactEmailHtmlTags(content)) {
        return (
            <div className={`email-compose-preview ql-editor whitespace-pre-line !p-0 ${className}`}>
                {content}
            </div>
        );
    }
    return (
        <div
            className={`email-compose-preview ql-editor !p-0 ${className}`}
            dangerouslySetInnerHTML={{ __html: content }}
        />
    );
};
import CheckboxInput from '@/components/Checkbox';
import CustomeDatePicker from '@/common_component/datePicker';
import UpdateAdmissionStageModal from '@/components/KAHE/UpdateAdmissionStageModal';
import CallAndUpdateModal from '@/components/KAHE/CallAndUpdateModal';
import SiblingConflictModal from '@/components/KAHE/SiblingConflictModal';
import SiblingOverviewModal from '@/components/KAHE/SiblingOverviewModal';
import Models from '@/imports/models.import';
import { Validation } from '@/utils/imports.utils';
import {
    capitalizeFLetter,
    confirmAction,
    Dropdown,
    Failure,
    getActiveAcademicYearId,
    getActiveAcademicYearLabel,
    getStageBadgeClass,
    Success,
    useModalScrollLock,
    useSetState,
} from '@/utils/functions.utils';
import {
    normalizeMatchedContacts,
    parseSiblingConflict,
    type SiblingConflictInfo,
    type SiblingMatchedContact,
} from '@/utils/siblingConflict.utils';
import {
    academicTrackFromEducation,
    buildAcademicContactFields,
    contactHasSavedQualification,
    extractSchoolType,
    fromAdmissionEntryType,
    isTwelfthQualificationOption,
    qualificationOptionsForTrack,
    resolveQualificationSelection,
} from '@/utils/academicContact.utils';
import * as Yup from 'yup';
import {
    CONTACT_DOCUMENT_OPTIONS,
    CONTACT_FORM_COUNSELLING_STATUS_OPTIONS,
    CONTACT_GENDER_OPTIONS,
    CONTACT_REFERENCE_OPTIONS,
    CONTACT_RELATION_OPTIONS,
    CONTACT_SESSION_MODE_OPTIONS,
} from '@/components/KAHE/ContactsFilterData';

type Option = { value: string | number; label: string; level?: string };

const mapQualificationOptions = (list: any): Option[] =>
    (Array.isArray(list) ? list : []).map((item) => ({
        value: item?.id,
        label: capitalizeFLetter(item?.name),
        level: String(item?.level || '').trim(),
    }));

const isHscQualificationOption = (option: Option) => {
    const level = String(option?.level || '').trim().toLowerCase();
    if (level) {
        return level.includes('hsc') || level.includes('12th') || level.includes('+2');
    }
    return isTwelfthQualificationOption(option);
};

const isUgDegreeQualificationName = (name?: string | null) => {
    const label = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!label || label === '-' || label === '—') return false;
    if (isTwelfthQualificationOption({ label })) return false;
    if (label.includes('diploma')) return false;
    return (
        /^(b\.?\s?(e|sc|tech|com|a|ba|ca|ed|pharm|arch)\b|bba\b|bca\b|b\.?com\b|bachelor\b|undergraduate\b|ug\b)/.test(label) ||
        label.includes('bachelor') ||
        label.includes('undergraduate')
    );
};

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
    createdBy?: string | null;
    createdByName?: string | null;
    callsAttempted?: number;
    callsConnected?: number;
    callsCompleted?: number;
    callOutcome?: string;
    lastOutcome?: string;
    nextAction?: string;
    remarks?: string | null;
    followUpStatus?: string | null;
    nextFollowUpDate?: string | null;
    nextFollowUpTime?: string | null;
    counsellingStatus?: string | null;
    counsellingRemark?: string | null;
    counsellingFollowUpDate?: string | null;
    counsellingFollowUpTime?: string | null;
    referredByStaffName?: string | null;
    referralReason?: string | null;
    upcomingCounsellingAppointment?: {
        id?: string | number;
        contactId?: string | number;
        date?: string | null;
        time?: string | null;
        mode?: string | null;
        counsellorId?: string | number | null;
        counsellorName?: string | null;
        status?: string | null;
        followUpDate?: string | null;
        followUpTime?: string | null;
        notes?: string | null;
        createdAt?: string | null;
        updatedAt?: string | null;
    } | null;
    admissionStage?: string | null;
    admissionStageId?: string | number | null;
    resultPending?: boolean;
    assignedOwner?: string;
    assignedToId?: string | number | null;
    assignedToRole?: string | null;
    followUpOwner?: string;
    assignedDate?: string;
    assignedDateTime?: string;
    createdDate?: string;
    mobile?: string;
    email?: string;
    country?: string;
    countryId?: string | number | null;
    state?: string;
    stateId?: string | number | null;
    district?: string;
    districtId?: string | number | null;
    city?: string;
    cityId?: string | number | null;
    dob?: string | Date | null;
    age?: string;
    gender?: string;
    parentName?: string;
    parentRelation?: string;
    parentMobile?: string;
    /** Sibling matches returned on contact details (parent mobile linked records). */
    matchedContacts?: SiblingMatchedContact[];
    address?: string;
    qualification?: string;
    currentQualification?: string;
    qualificationId?: string | number | null;
    educationLevel?: string;
    twelfthPercentage?: string;
    marksPercentage?: string;
    cutoffScore?: string;
    admissionEntryType?: string;
    resultMarks?: string;
    batch?: string;
    school?: string;
    board?: string;
    majorGroup?: string;
    majorGroupId?: string | number | null;
    stream?: string;
    marks10th?: string;
    schoolType?: string;
    schoolTypeId?: string | number | null;
    institution?: string;
    institutionId?: string | number | null;
    interestStream?: string;
    interestStreamId?: string | number | null;
    degreeLevel?: string;
    degreeLevelId?: string | number | null;
    course?: string;
    courseId?: string | number | null;
    applicationNo?: string;
    hostel?: string | boolean;
    transport?: string | boolean;
    scholarship?: string | boolean;
    admissionNotes?: string;
    referenceType?: string;
    referrerName?: string;
    referrerContact?: string;
    referenceNotes?: string;
    specialization?: any;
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
        uploadedByName?: string;
        uploadedById?: string | number;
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
    /** Admin keeps assignment/verify tools; telecaller/counsellor see simplified actions. */
    mode?: 'admin' | 'telecaller' | 'counsellor';
}

const resolveLoggedInCrmRole = (): string => {
    if (typeof window === 'undefined') return '';
    try {
        const u = JSON.parse(localStorage.getItem('crmUser') || '{}');
        return String(
            localStorage.getItem('role') ||
                localStorage.getItem('crmRole') ||
                u?.role_name ||
                u?.role ||
                ''
        ).toLowerCase();
    } catch {
        return String(
            localStorage.getItem('role') || localStorage.getItem('crmRole') || ''
        ).toLowerCase();
    }
};

const GENDER_OPTIONS: Option[] = CONTACT_GENDER_OPTIONS;
const RELATION_OPTIONS: Option[] = CONTACT_RELATION_OPTIONS;
const REFERENCE_OPTIONS: Option[] = CONTACT_REFERENCE_OPTIONS;

const toOption = (value: any, label?: any): Option | null => {
    if (value === null || value === undefined || value === '' || value === '-') return null;
    const resolvedLabel =
        label === null || label === undefined || label === '' || label === '-'
            ? String(value)
            : String(label);
    return { value, label: capitalizeFLetter(resolvedLabel) };
};

const mapCourseOptions = (list: any[]): Option[] =>
    (Array.isArray(list) ? list : [])
        .map((item) => {
            const id = item?.id;
            if (id === null || id === undefined || id === '') return null;
            const label = item?.courseName || item?.course_name || item?.name || String(id);
            return { value: id, label: capitalizeFLetter(label) } as Option;
        })
        .filter(Boolean) as Option[];

const extractStreamOption = (item: any): Option | null => {
    if (!item) return null;
    const streamObj = typeof item?.stream === 'object' && item?.stream ? item.stream : null;
    const id = item?.streamId ?? item?.stream_id ?? streamObj?.id ?? null;
    const label =
        item?.streamName ||
        item?.stream_name ||
        streamObj?.name ||
        (typeof item?.stream === 'string' && !/^\d+$/.test(item.stream) ? item.stream : '') ||
        '';
    return toOption(id, label);
};

const extractDegreeLevelOption = (item: any): Option | null => {
    if (!item) return null;
    const degreeObj = typeof item?.degreeLevel === 'object' && item?.degreeLevel ? item.degreeLevel : null;
    const id = item?.degreeLevelId ?? item?.degree_level_id ?? degreeObj?.id ?? null;
    const label =
        degreeObj?.name ||
        item?.degreeLevelName ||
        item?.degree_level_name ||
        (typeof item?.degreeLevel === 'string' && !/^\d+$/.test(item.degreeLevel) ? item.degreeLevel : '') ||
        item?.degree_level ||
        '';
    return toOption(id, label);
};

const COUNSELLING_STATUS_OPTIONS: Option[] = CONTACT_FORM_COUNSELLING_STATUS_OPTIONS;
const SESSION_MODE_OPTIONS: Option[] = CONTACT_SESSION_MODE_OPTIONS;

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
    { id: 'counselling', label: 'Counselling Remarks' },
    { id: 'calls', label: 'Calls & Follow-ups' },
    { id: 'timeline', label: 'Activity Log' },
    
    
    { id: 'whatsapp', label: 'WhatsApp' },
    { id: 'emails', label: 'Emails' },
] as const;

const displayValue = (value: any, fallback = '-') => {
    if (value === null || value === undefined || value === '' || value === '-') return fallback;
    return String(value);
};

type ContactEmailAttachment = {
    id: string;
    fileName: string;
    contentType: string;
    size: number;
    url: string;
};

type ContactEmailItem = {
    id: string;
    status: string;
    subject: string;
    to: string;
    from: string;
    by: string;
    when: string;
    body: string;
    bodyHtml: string;
    direction: 'Sent' | 'Received';
    sortTs: number;
    attachments: ContactEmailAttachment[];
};

type ContactEmailTemplate = Option & { subject: string; body: string; bodyHtml: string };
type ContactWaTemplate = BroadcastTemplateItem & Option;

const WA_CLEAR_CLOSE_BTN_CLASS =
    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#d1d5db] bg-white text-[#1f2937] shadow-sm transition-colors hover:border-[#9ca3af] hover:bg-[#f3f4f6] hover:text-[#111827] dark:border-[#374151] dark:bg-[#0e1726] dark:text-gray-200 dark:hover:bg-[#1f2937]';

const formatContactEmailTime = (iso?: string | null) => {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return String(iso);
    const datePart = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    const timePart = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${datePart} · ${timePart}`;
};

const stripEmailHtml = (html?: string) =>
    String(html || '')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<\/div>/gi, '\n')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n[ \t]+/g, '\n')
        .replace(/[ \t]{2,}/g, ' ')
        .trim();

const plainEmailToHtml = (text?: string) => {
    const value = String(text || '')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    if (!value) return '';
    if (hasContactEmailHtmlTags(value)) return value;
    return value
        .split(/\n/)
        .map((line) => `<p>${line ? line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '<br>'}</p>`)
        .join('');
};

const cleanContactEmailSubject = (subject?: string) =>
    String(subject || '')
        .replace(/^\s*\*{0,2}\s*Subject\s*:\s*\*{0,2}\s*/i, '')
        .trim();

const applyContactEmailVars = (text: string, contact: ContactDetailData) =>
    String(text || '')
        .replace(/\{\{student_name\}\}/gi, contact.studentName || '')
        .replace(/\{\{course\}\}/gi, contact.course || '')
        .replace(/\{\{institution\}\}/gi, contact.institution || '')
        .replace(/\{\{record_number\}\}/gi, contact.recordNumber || '')
        .replace(/\{\{enquiry_id\}\}/gi, contact.recordNumber || '')
        .replace(/\{\{academic_year\}\}/gi, contact.academicYear || 'AY 2027–28')
        .replace(/\{name\}/gi, contact.studentName || '')
        .replace(/\{email\}/gi, contact.email || '')
        .replace(/\{course\}/gi, contact.course || '')
        .replace(/\{institution\}/gi, contact.institution || '')
        .replace(/\{enquiry_id\}/gi, contact.recordNumber || '');

const resolveContactEmailDirection = (item: any): 'Sent' | 'Received' => {
    const raw = String(item?.folder || item?.direction || item?.type || '').toLowerCase();
    if (['inbox', 'received', 'incoming', 'receive', 'in'].includes(raw)) return 'Received';
    if (['sent', 'outgoing', 'outbox', 'send', 'out'].includes(raw)) return 'Sent';
    if (item?.receivedAt || item?.read !== undefined) return 'Received';
    return 'Sent';
};

const guessContactEmailContentType = (fileName: string, contentType?: string) => {
    const typed = String(contentType || '').trim();
    if (typed) return typed;
    const ext = String(fileName || '')
        .split('.')
        .pop()
        ?.toLowerCase();
    if (!ext) return 'application/octet-stream';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'].includes(ext)) return `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    if (['mp4', 'webm', 'mov', 'mkv', 'avi'].includes(ext)) return `video/${ext === 'mov' ? 'quicktime' : ext}`;
    if (['mp3', 'wav', 'ogg', 'm4a', 'aac'].includes(ext)) return `audio/${ext}`;
    if (ext === 'pdf') return 'application/pdf';
    if (['doc', 'docx'].includes(ext)) return 'application/msword';
    if (['xls', 'xlsx', 'csv'].includes(ext)) return 'application/vnd.ms-excel';
    if (['ppt', 'pptx'].includes(ext)) return 'application/vnd.ms-powerpoint';
    if (['zip', 'rar', '7z'].includes(ext)) return 'application/zip';
    return 'application/octet-stream';
};

const collectContactEmailAttachments = (item: any): ContactEmailAttachment[] => {
    // One email card = root message only (don't flatten threadMessages — that duplicates files)
    if (!item) return [];
    const out: ContactEmailAttachment[] = [];
    const seenUrls = new Set<string>();

    const push = (raw: any, fallbackUrl?: string) => {
        const url = String(raw?.url || raw?.fileUrl || fallbackUrl || '').trim();
        const fileName = String(
            raw?.fileName || raw?.filename || raw?.name || url.split('/').pop() || 'Attachment'
        ).trim();
        if (!url && !fileName) return;
        const urlKey = url || `name:${fileName}`;
        if (seenUrls.has(urlKey)) return;
        seenUrls.add(urlKey);
        out.push({
            id: String(raw?.id ?? urlKey),
            fileName,
            contentType: guessContactEmailContentType(fileName, raw?.contentType || raw?.mimeType),
            size: Number(raw?.size || 0) || 0,
            url,
        });
    };

    const list = item?.attachments ?? item?.files ?? [];
    if (Array.isArray(list)) {
        list.forEach((att) => push(att));
    }
    // attachmentUrls is a mirror of attachments — only add URLs not already present
    const urls = item?.attachmentUrls ?? item?.attachment_urls ?? [];
    if (Array.isArray(urls)) {
        urls.forEach((u) => {
            if (typeof u === 'string' && u.trim()) push({ url: u.trim() }, u.trim());
        });
    }

    return out;
};

const getContactEmailAttachmentKind = (contentType: string, fileName: string) => {
    const type = String(contentType || '').toLowerCase();
    const name = String(fileName || '').toLowerCase();
    if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name)) return 'image';
    if (type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(name)) return 'video';
    if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(name)) return 'audio';
    if (type.includes('pdf') || name.endsWith('.pdf')) return 'pdf';
    return 'file';
};

const ContactEmailAttachmentIcon = ({ kind }: { kind: string }) => {
    if (kind === 'image') return <ImageIcon className="h-4 w-4 shrink-0 text-[#39854a]" />;
    if (kind === 'video') return <Film className="h-4 w-4 shrink-0 text-[#39854a]" />;
    if (kind === 'audio') return <Music className="h-4 w-4 shrink-0 text-[#39854a]" />;
    if (kind === 'pdf') return <FileText className="h-4 w-4 shrink-0 text-[#39854a]" />;
    return <Paperclip className="h-4 w-4 shrink-0 text-[#39854a]" />;
};

const ContactEmailAttachmentsList = ({
    attachments,
}: {
    attachments: ContactEmailAttachment[];
}) => {
    if (!attachments?.length) return null;
    return (
        <div className="mt-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                Attachments ({attachments.length})
            </p>
            <div className="flex flex-col gap-2">
                {attachments.map((att) => {
                    const kind = getContactEmailAttachmentKind(att.contentType, att.fileName);
                    return (
                        <div
                            key={att.id}
                            className="flex items-center justify-between gap-3 rounded-md border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-[#0e1726]"
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <ContactEmailAttachmentIcon kind={kind} />
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-medium text-gray-900 dark:text-white">
                                        {att.fileName}
                                    </p>
                                    <p className="text-[11px] text-gray-500">
                                        {att.contentType || 'file'}
                                        {att.size > 0 ? ` · ${formatContactEmailFileSize(att.size)}` : ''}
                                    </p>
                                </div>
                            </div>
                            {att.url ? (
                                <a
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={att.fileName}
                                    className="btn-sm-outline shrink-0 inline-flex items-center gap-1.5"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download</span>
                                </a>
                            ) : null}
                        </div>
                    );
                })}
            </div>
            {/* Inline previews for images / video / audio */}
            <div className="space-y-2">
                {attachments.map((att) => {
                    const kind = getContactEmailAttachmentKind(att.contentType, att.fileName);
                    if (!att.url) return null;
                    if (kind === 'image') {
                        return (
                            <a
                                key={`preview-${att.id}`}
                                href={att.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block overflow-hidden rounded-md border border-gray-200 dark:border-gray-700"
                            >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={att.url}
                                    alt={att.fileName}
                                    className="max-h-48 w-full object-contain bg-[#f8faf9]"
                                />
                            </a>
                        );
                    }
                    if (kind === 'video') {
                        return (
                            <video
                                key={`preview-${att.id}`}
                                src={att.url}
                                controls
                                className="max-h-56 w-full rounded-md border border-gray-200 bg-black dark:border-gray-700"
                            >
                                <track kind="captions" />
                            </video>
                        );
                    }
                    if (kind === 'audio') {
                        return (
                            <audio
                                key={`preview-${att.id}`}
                                src={att.url}
                                controls
                                className="w-full"
                            />
                        );
                    }
                    return null;
                })}
            </div>
        </div>
    );
};

const mapApiContactEmail = (item: any): ContactEmailItem => {
    const direction = resolveContactEmailDirection(item);
    const when = item?.sentAt || item?.receivedAt || item?.createdAt || '';
    const sortTs = when ? new Date(when).getTime() : 0;
    const rawBody = String(item?.body || '');
    return {
        id: String(item?.id ?? `em-${Math.random()}`),
        status:
            direction === 'Received'
                ? item?.read === true || String(item?.status || '').toLowerCase() === 'read'
                    ? 'Read'
                    : 'Unread'
                : String(item?.status || 'Sent'),
        subject: cleanContactEmailSubject(item?.subject) || '(No Subject)',
        to: String(item?.toEmail || ''),
        from: String(item?.fromEmail || ''),
        by:
            direction === 'Received'
                ? String(item?.studentName || item?.fromEmail || 'Student')
                : String(item?.sentByName || item?.fromEmail || 'Staff'),
        when: formatContactEmailTime(when),
        body: stripEmailHtml(rawBody),
        bodyHtml: hasContactEmailHtmlTags(rawBody) ? rawBody : plainEmailToHtml(rawBody),
        direction,
        sortTs: Number.isFinite(sortTs) ? sortTs : 0,
        attachments: collectContactEmailAttachments(item),
    };
};

type WaAttachmentKind = 'image' | 'video' | 'audio' | 'pdf' | 'document';

type WaChatMessage = {
    id: string;
    text: string;
    by: string;
    when: string;
    timestamp?: string | number;
    messageType?: string;
    attachmentName?: string;
    attachmentUrl?: string;
    attachmentKind?: WaAttachmentKind;
    direction: 'incoming' | 'outgoing';
};

const WA_MEDIA_TYPES = new Set(['image', 'video', 'audio', 'document', 'file', 'sticker']);

const resolveWaAttachmentKind = (
    messageType?: string,
    mimeType?: string,
    fileName?: string
): WaAttachmentKind | undefined => {
    const type = String(messageType || '').toLowerCase();
    const mime = String(mimeType || '').toLowerCase();
    const name = String(fileName || '').toLowerCase();
    if (
        type.includes('image') ||
        type.includes('sticker') ||
        mime.startsWith('image/') ||
        /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(name)
    ) {
        return 'image';
    }
    if (type.includes('video') || mime.startsWith('video/') || /\.(mp4|mov|avi|webm|mkv)$/i.test(name)) {
        return 'video';
    }
    if (type.includes('audio') || mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(name)) {
        return 'audio';
    }
    if (type.includes('pdf') || mime.includes('pdf') || name.endsWith('.pdf')) {
        return 'pdf';
    }
    if (
        type.includes('document') ||
        type === 'file' ||
        mime.includes('officedocument') ||
        mime.includes('msword') ||
        mime.includes('spreadsheet') ||
        /\.(docx?|xlsx?|pptx?|txt|csv|zip|rar)$/i.test(name)
    ) {
        return 'document';
    }
    return undefined;
};

const resolveWaAttachmentUrl = (item: any) =>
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

const resolveWaAttachmentName = (item: any) =>
    String(
        item?.attachmentName ||
        item?.fileName ||
        item?.filename ||
        item?.documentName ||
        item?.mediaFileName ||
        (typeof item?.file === 'object' ? item?.file?.name : '') ||
        ''
    ).trim();

const downloadWaAttachmentFile = async (url: string, fileName: string) => {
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
        console.log('WA attachment download error:', error);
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

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

const parseWaRawDate = (value?: string | number | null) => {
    if (value == null || value === '') return null;
    if (typeof value === 'number' || /^\d+$/.test(String(value).trim())) {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0) return null;
        const date = new Date(n < 1e12 ? n * 1000 : n);
        return Number.isNaN(date.getTime()) ? null : date;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const parseWaMessageDate = (
    timestamp?: string | number | null,
    timeLabel?: string | null
): Date | null => {
    const fromTimestamp = parseWaRawDate(timestamp);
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
    return parseWaRawDate(raw);
};

const formatWaChatTime = (iso?: string | number | null) => {
    if (iso == null || iso === '') return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return String(iso).trim();
    const datePart = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
    const timePart = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${datePart} · ${timePart}`;
};

const fillWaPlaceholders = (text: string, studentName: string) => {
    const name = String(studentName || 'Contact').trim() || 'Contact';
    return String(text || '')
        .replace(/\{\{\s*1\s*\}\}/g, name)
        .replace(/\{\{\s*student_name\s*\}\}/gi, name)
        .replace(/\{\{\s*name\s*\}\}/gi, name);
};

/** WhatsApp-style *bold* without showing asterisks */
const formatWaMarkdown = (text: string): React.ReactNode[] => {
    const raw = String(text || '');
    if (!raw) return [];
    const nodes: React.ReactNode[] = [];
    const pattern = /\*([^*\n]+)\*/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;
    while ((match = pattern.exec(raw)) !== null) {
        if (match.index > lastIndex) nodes.push(raw.slice(lastIndex, match.index));
        nodes.push(
            <strong key={`wa-b-${key++}`} className="font-semibold">
                {match[1]}
            </strong>
        );
        lastIndex = match.index + match[0].length;
    }
    if (lastIndex < raw.length) nodes.push(raw.slice(lastIndex));
    return nodes.length > 0 ? nodes : [raw];
};

const mapWaApiMessage = (item: any): WaChatMessage => {
    const senderType = String(item?.senderType || '').toLowerCase();
    const isOutgoing = senderType === 'staff' || senderType === 'system' || senderType === 'bot';
    const messageType = item?.messageType ? String(item.messageType) : undefined;
    const mimeType = String(item?.mimeType || item?.contentType || item?.mediaMimeType || '');
    const attachmentUrl = resolveWaAttachmentUrl(item);
    const attachmentName = resolveWaAttachmentName(item);
    const normalizedType = String(messageType || '').toLowerCase();
    const hasMediaPayload =
        Boolean(attachmentName) ||
        Boolean(attachmentUrl) ||
        WA_MEDIA_TYPES.has(normalizedType);
    const attachmentKind = hasMediaPayload
        ? resolveWaAttachmentKind(messageType, mimeType, attachmentName) ||
        (normalizedType === 'document' ? 'document' : undefined)
        : undefined;

    return {
        id: String(item?.id ?? item?.watiMessageId ?? `msg-${Date.now()}`),
        text: String(item?.text || ''),
        by: String(item?.senderName || (isOutgoing ? 'Staff' : 'Contact')),
        when: formatWaChatTime(item?.timestamp) || String(item?.displayTime || ''),
        timestamp: item?.timestamp ?? undefined,
        messageType,
        attachmentName: hasMediaPayload && attachmentName ? attachmentName : undefined,
        attachmentUrl: hasMediaPayload && attachmentUrl ? attachmentUrl : undefined,
        attachmentKind,
        direction: isOutgoing ? 'outgoing' : 'incoming',
    };
};

const extractWaMessageList = (res: any): any[] => {
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.results)) return res.results;
    if (Array.isArray(res?.data?.data)) return res.data.data;
    if (Array.isArray(res?.messages)) return res.messages;
    return [];
};

const sortWaMessages = (rawList: any[]) =>
    [...rawList].sort((a, b) => {
        const aTime = new Date(a?.timestamp || 0).getTime();
        const bTime = new Date(b?.timestamp || 0).getTime();
        if (aTime !== bTime) return aTime - bTime;
        return Number(a?.id || 0) - Number(b?.id || 0);
    });

interface StageHistoryEntry {
    id: string;
    toStage: string;
    fromStage: string;
    summary: string;
    displayTime: string;
    changedByName: string;
    changedByRole: string;
    isCurrent?: boolean;
}

const mapStageHistoryItem = (item: any, index: number, isFirst: boolean): StageHistoryEntry => ({
    id: String(item?.id ?? `stage-${index}`),
    toStage: item?.toStage || '—',
    fromStage: item?.fromStage || '—',
    summary: String(item?.summary || '').trim(),
    displayTime: item?.displayTime || formatDisplayDate(item?.changedAt) || '—',
    changedByName: item?.changedByName || '—',
    changedByRole: item?.changedByRole || '',
    isCurrent: isFirst,
});

const mapStageHistoryList = (res: any): StageHistoryEntry[] => {
    const list = Array.isArray(res) ? res : res?.data ?? [];
    if (!Array.isArray(list)) return [];
    return list.map((item: any, index: number) => mapStageHistoryItem(item, index, index === 0));
};

type TimelineItem = {
    id: string;
    title: string;
    body: string;
    by: string;
    when: string;
    action?: string;
    outcome?: string;
    remarks?: string;
    staffName?: string;
    staffRole?: string;
    status?: string;
    callType?: string;
    duration?: string;
};

const formatCallDuration = (seconds?: number | string | null) => {
    const total = Number(seconds);
    if (!Number.isFinite(total) || total < 0) return '';
    if (total === 0) return '0s';
    const mins = Math.floor(total / 60);
    const secs = Math.floor(total % 60);
    if (mins <= 0) return `${secs}s`;
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
};

const resolveOutcomeBadgeClass = (outcome?: string) => {
    const value = String(outcome || '');
    if (/counselling|interested/i.test(value)) return 'badge-soft-green';
    if (/callback|busy|no answer|missed/i.test(value)) return 'badge-soft-warning';
    if (/not interested|wrong/i.test(value)) return 'badge-soft-danger';
    return 'border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200';
};

const resolveActivityTitle = (item: any) => {
    const actionObj = item?.action && typeof item.action === 'object' ? item.action : null;
    const outcomeObj = item?.outcome && typeof item.outcome === 'object' ? item.outcome : null;
    return (
        item?.actionName ||
        item?.action_name ||
        (typeof item?.action === 'string' ? item.action : null) ||
        actionObj?.name ||
        actionObj?.label ||
        item?.outcomeLabel ||
        item?.outcome_label ||
        (typeof item?.outcome === 'string' ? item.outcome : null) ||
        outcomeObj?.name ||
        outcomeObj?.label ||
        item?.title ||
        item?.type ||
        item?.activityType ||
        'Activity'
    );
};

const resolveActivityBody = (item: any) => {
    const parts = [
        item?.remarks ||
        item?.notes ||
        item?.note ||
        item?.description ||
        item?.body ||
        item?.comment ||
        item?.message ||
        '',
        item?.nextActionText || item?.next_action || item?.nextAction || '',
    ]
        .map((part) => String(part || '').trim())
        .filter(Boolean);
    return parts.join(' · ') || '—';
};

const resolveActivityActor = (item: any) => {
    const userObj =
        item?.createdBy ||
        item?.created_by ||
        item?.user ||
        item?.staff ||
        item?.owner ||
        item?.telecaller ||
        null;
    if (userObj && typeof userObj === 'object') {
        const name =
            userObj.name ||
            `${userObj.first_name || userObj.firstName || ''} ${userObj.last_name || userObj.lastName || ''}`.trim() ||
            userObj.username ||
            userObj.email;
        if (name) return capitalizeFLetter(name);
    }
    return (
        item?.createdByName ||
        item?.created_by_name ||
        item?.by ||
        item?.actor ||
        item?.staffName ||
        item?.telecallerName ||
        (typeof userObj === 'string' ? userObj : '') ||
        '-'
    );
};

const resolveActivityWhen = (item: any) => {
    const raw =
        item?.createdAt ||
        item?.created_at ||
        item?.updatedAt ||
        item?.updated_at ||
        item?.sessionAt ||
        item?.session_at ||
        item?.calledAt ||
        item?.called_at ||
        item?.date ||
        item?.when ||
        null;
    if (!raw) return '—';
    const parsed = parseDob(raw);
    if (parsed) {
        const y = parsed.getFullYear();
        const m = String(parsed.getMonth() + 1).padStart(2, '0');
        const d = String(parsed.getDate()).padStart(2, '0');
        const hh = String(parsed.getHours()).padStart(2, '0');
        const mm = String(parsed.getMinutes()).padStart(2, '0');
        const hasTime = String(raw).includes('T') || String(raw).includes(':');
        return hasTime ? `${y}-${m}-${d} ${hh}:${mm}` : `${y}-${m}-${d}`;
    }
    return String(raw);
};

const mapCallSessionItem = (item: any, index: number): TimelineItem => {
    const outcome = String(
        (typeof item?.outcome === 'string' ? item.outcome : null) ||
        item?.outcome?.name ||
        item?.outcome?.label ||
        item?.outcomeLabel ||
        item?.outcome_label ||
        ''
    ).trim();
    const remarks = String(item?.remarks || item?.notes || item?.note || '').trim();
    const staffNameRaw = String(item?.staffName || item?.staff_name || '').trim();
    const staffName = staffNameRaw ? capitalizeFLetter(staffNameRaw) : '';
    const callTypeRaw = String(item?.callType || item?.call_type || '').trim();
    const callType = callTypeRaw ? capitalizeFLetter(callTypeRaw) : '';
    const statusRaw = String(item?.status || '').trim();
    const status = statusRaw ? capitalizeFLetter(statusRaw) : '';
    const duration = formatCallDuration(item?.durationSeconds ?? item?.duration_seconds);
    const title =
        callType || outcome
            ? [callType ? `${callType} Call` : 'Call', outcome].filter(Boolean).join(' · ')
            : String(resolveActivityTitle(item));
    const when = resolveActivityWhen({
        ...item,
        createdAt: item?.startedAt || item?.started_at || item?.createdAt || item?.created_at,
    });

    return {
        id: String(item?.id ?? item?.callSessionId ?? item?.activityId ?? `session-${index}`),
        title,
        body: remarks || '—',
        by: staffName || resolveActivityActor(item) || '-',
        when: when || '—',
        action: callType ? `${callType} Call` : 'Call',
        outcome: outcome || undefined,
        remarks: remarks || undefined,
        staffName: staffName || undefined,
        status: status || undefined,
        callType: callType || undefined,
        duration: duration || undefined,
    };
};

const mapCallSessionsList = (res: any): TimelineItem[] => {
    const list = Array.isArray(res)
        ? res
        : res?.data ?? res?.results ?? res?.items ?? res?.sessions ?? [];
    if (!Array.isArray(list)) return [];
    return list.map((item: any, index: number) => mapCallSessionItem(item, index));
};

const mapStudentActivityItem = (item: any, index: number): TimelineItem => {
    const action = String(item?.action || '').trim();
    const outcome = String(item?.outcome || item?.outcomeName || '').trim();
    const remarks = String(item?.remarks || item?.notes || '').trim();
    const staffNameRaw = String(item?.staffName || item?.staff_name || '').trim();
    const staffName = staffNameRaw ? capitalizeFLetter(staffNameRaw) : '';
    const staffRole = String(item?.staffRole || item?.staff_role || '').trim();
    const title = action || 'Activity';
    const by = staffName
        ? `${staffName}${staffRole ? ` (${staffRole})` : ''}`
        : resolveActivityActor(item);
    const when =
        String(item?.displayTime || item?.display_time || '').trim() ||
        resolveActivityWhen({
            ...item,
            createdAt: item?.timestamp || item?.createdAt || item?.created_at,
        });

    return {
        id: String(item?.id ?? `activity-${index}`),
        title,
        body: remarks || '—',
        by: by || '-',
        when: when || '—',
        action: action || undefined,
        outcome: outcome || undefined,
        remarks: remarks || undefined,
        staffName: staffName || undefined,
        staffRole: staffRole || undefined,
    };
};

const mapStudentActivitiesList = (res: any): TimelineItem[] => {
    const list = Array.isArray(res)
        ? res
        : res?.data ?? res?.results ?? res?.items ?? res?.activities ?? [];
    if (!Array.isArray(list)) return [];
    return list.map((item: any, index: number) => mapStudentActivityItem(item, index));
};

type CounsellingHistoryItem = {
    id: string;
    action: string;
    outcome: string;
    remarks: string;
    displayTime: string;
    staffName: string;
    staffRole: string;
    stageStatus: string;
    fromStage: string;
    toStage: string;
    counsellorName: string;
};

const mapCounsellingHistoryItem = (item: any, index: number): CounsellingHistoryItem => {
    const action = String(item?.action || item?.title || '').trim();
    const outcome = String(item?.outcome || item?.stageStatus || item?.stage_status || '').trim();
    const remarks = String(item?.remarks || item?.notes || item?.note || '').trim();
    const staffNameRaw = String(
        item?.updatedByName ||
            item?.updated_by_name ||
            item?.staffName ||
            item?.staff_name ||
            ''
    ).trim();
    const staffName = staffNameRaw ? capitalizeFLetter(staffNameRaw) : '';
    const staffRole = String(
        item?.updatedByRole || item?.updated_by_role || item?.staffRole || item?.staff_role || ''
    ).trim();
    const counsellorNameRaw = String(
        item?.counsellorName ||
            item?.counsellor_name ||
            item?.assignedToName ||
            item?.assigned_to_name ||
            ''
    ).trim();
    const counsellorName = counsellorNameRaw ? capitalizeFLetter(counsellorNameRaw) : '';
    const displayTime =
        String(item?.displayTime || item?.display_time || '').trim() ||
        resolveActivityWhen({
            ...item,
            createdAt: item?.timestamp || item?.createdAt || item?.created_at,
        });

    return {
        id: String(item?.id ?? `counselling-history-${index}`),
        action: action || 'Counselling update',
        outcome,
        remarks,
        displayTime: displayTime || '—',
        staffName,
        staffRole,
        stageStatus: String(item?.stageStatus || item?.stage_status || '').trim(),
        fromStage: String(item?.fromStage || item?.from_stage || '').trim(),
        toStage: String(item?.toStage || item?.to_stage || '').trim(),
        counsellorName,
    };
};

const mapCounsellingHistoriesList = (res: any): CounsellingHistoryItem[] => {
    const list = Array.isArray(res)
        ? res
        : res?.data ?? res?.results ?? res?.items ?? res?.histories ?? [];
    if (!Array.isArray(list)) return [];
    return list.map((item: any, index: number) => mapCounsellingHistoryItem(item, index));
};

const emptyContact: ContactDetailData = {
    studentName: '-',
    statusBadge: '-',
    recordNumber: '-',
    academicYear: '-',
    leadSource: '-',
    owner: '-',
    createdBy: null,
    createdByName: null,
    callsAttempted: 0,
    callsConnected: 0,
    callsCompleted: 0,
    lastOutcome: '',
    nextAction: '',
    remarks: null,
    followUpStatus: null,
    nextFollowUpDate: null,
    nextFollowUpTime: null,
    counsellingStatus: null,
    counsellingRemark: null,
    counsellingFollowUpDate: null,
    counsellingFollowUpTime: null,
    referredByStaffName: null,
    referralReason: null,
    upcomingCounsellingAppointment: null,
    admissionStage: null,
    admissionStageId: null,
    resultPending: false,
    assignedOwner: '-',
    assignedToId: null,
    assignedToRole: null,
    followUpOwner: '-',
    assignedDate: '-',
    createdDate: '-',
    mobile: '-',
    email: '-',
    country: '-',
    state: '-',
    district: '-',
    city: '-',
    dob: null,
    age: '-',
    gender: '-',
    parentName: '-',
    parentRelation: '-',
    parentMobile: '-',
    address: '-',
    qualification: '-',
    qualificationId: null,
    resultMarks: '-',
    batch: '-',
    school: '-',
    board: '-',
    majorGroup: '-',
    majorGroupId: null,
    stream: '-',
    marks10th: '-',
    schoolType: '-',
    schoolTypeId: null,
    institution: '-',
    interestStream: '-',
    degreeLevel: '-',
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
        return `${d}/${m}/${y}`;
    }
    return String(raw);
};

const toYyyyMmDd = (d: Date | null) => {
    if (!d || Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const to12HourTime = (value: string) => {
    const match = String(value || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return String(value || '').trim();
    const hour24 = Number(match[1]);
    const hour12 = hour24 % 12 || 12;
    return `${hour12}:${match[2]} ${hour24 < 12 ? 'AM' : 'PM'}`;
};

const to24HourTime = (value: string) => {
    const trimmed = String(value || '').trim();
    const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
    if (match24) {
        return `${String(Number(match24[1])).padStart(2, '0')}:${match24[2]}`;
    }
    const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match12) return '';
    let hour = Number(match12[1]);
    const minutes = match12[2];
    const period = match12[3].toUpperCase();
    if (period === 'AM') {
        if (hour === 12) hour = 0;
    } else if (hour !== 12) {
        hour += 12;
    }
    return `${String(hour).padStart(2, '0')}:${minutes}`;
};

type CounsellingAppointment = {
    id: string;
    date: string;
    time: string;
    mode: string;
    status: string;
    notes: string;
    counsellorId: string | number | null;
    counsellorLabel: string;
    rawDate: Date | null;
};

const mapCounsellingAppointment = (item: any, index: number): CounsellingAppointment => {
    const counsellorObj =
        item?.counsellor && typeof item.counsellor === 'object' ? item.counsellor : null;
    const counsellorLabel =
        item?.counsellorName ||
        item?.counsellor_name ||
        counsellorObj?.name ||
        `${counsellorObj?.first_name || counsellorObj?.firstName || ''} ${counsellorObj?.last_name || counsellorObj?.lastName || ''
            }`.trim() ||
        (typeof item?.counsellor === 'string' ? item.counsellor : '') ||
        '';
    const dateRaw =
        item?.date || item?.appointmentDate || item?.appointment_date || item?.scheduledAt || null;
    const timeRaw =
        item?.time || item?.appointmentTime || item?.appointment_time || item?.scheduledTime || '';
    return {
        id: String(item?.id ?? `appt-${index}`),
        date: formatDisplayDate(dateRaw),
        time: String(timeRaw || ''),
        mode: String(item?.mode || item?.sessionMode || item?.appointmentMode || ''),
        status: String(item?.status || item?.appointmentStatus || ''),
        notes: String(item?.notes || item?.remarks || ''),
        counsellorId:
            item?.counsellorId ??
            item?.counsellor_id ??
            counsellorObj?.id ??
            (typeof item?.counsellor === 'number' || typeof item?.counsellor === 'string'
                ? item.counsellor
                : null),
        counsellorLabel: counsellorLabel ? capitalizeFLetter(counsellorLabel) : '',
        rawDate: parseDob(dateRaw),
    };
};

const mapCounsellingAppointmentsList = (res: any): CounsellingAppointment[] => {
    const list = Array.isArray(res)
        ? res
        : res?.data ?? res?.results ?? res?.items ?? res?.appointments ?? [];
    if (!Array.isArray(list)) return [];
    return list.map((item: any, index: number) => mapCounsellingAppointment(item, index));
};

const isUpcomingAppointment = (appt: CounsellingAppointment) => {
    const status = String(appt.status || '').toLowerCase();
    if (status.includes('cancel') || status.includes('complete')) return false;
    if (!appt.rawDate) return Boolean(appt.date && appt.date !== '-');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const day = new Date(appt.rawDate);
    day.setHours(0, 0, 0, 0);
    return day.getTime() >= today.getTime();
};

const isBlankContactValue = (value: unknown) => {
    if (value === null || value === undefined) return true;
    if (typeof value === 'object') return false;
    const text = String(value).trim();
    return !text || text === '-' || text === '—' || text === '–';
};

const hasContactKey = (source: any, key: string) =>
    Boolean(source) && typeof source === 'object' && Object.prototype.hasOwnProperty.call(source, key);

const contactTextValue = (value: unknown): string => {
    if (isBlankContactValue(value)) return '';
    if (typeof value === 'object') {
        const obj = value as Record<string, any>;
        return contactTextValue(obj.name ?? obj.label ?? obj.value ?? obj.title);
    }
    return String(value).trim();
};

const locationLabel = (source: any, field: 'country' | 'state' | 'district' | 'city') => {
    const raw = source?.[field];
    const nameKeys: Record<typeof field, string[]> = {
        country: ['countryName', 'country_name'],
        state: ['stateName', 'state_name'],
        district: ['districtName', 'district_name'],
        city: ['cityName', 'city_name'],
    };
    if (raw && typeof raw === 'object') {
        const label =
            raw.name ||
            raw.label ||
            raw.country_name ||
            raw.state_name ||
            raw.district_name ||
            raw.city_name;
        if (!isBlankContactValue(label)) return String(label).trim();
    } else if (!isBlankContactValue(raw) && !/^\d+$/.test(String(raw).trim())) {
        return String(raw).trim();
    }
    for (const key of nameKeys[field]) {
        if (!isBlankContactValue(source?.[key]) && typeof source[key] !== 'object') {
            return String(source[key]).trim();
        }
    }
    return '';
};

const locationId = (source: any, field: 'country' | 'state' | 'district' | 'city') => {
    const idKey = `${field}Id`;
    const snakeKey = `${field}_id`;
    if (source?.[idKey] !== null && source?.[idKey] !== undefined && source?.[idKey] !== '') {
        return source[idKey];
    }
    if (source?.[snakeKey] !== null && source?.[snakeKey] !== undefined && source?.[snakeKey] !== '') {
        return source[snakeKey];
    }
    const raw = source?.[field];
    if (raw && typeof raw === 'object' && raw.id !== null && raw.id !== undefined) return raw.id;
    if (typeof raw === 'number' || (typeof raw === 'string' && /^\d+$/.test(raw.trim()))) return raw;
    return null;
};

const pickDetailSource = (detail: any, prop: any) => {
    if (detail && typeof detail === 'object') return detail;
    return prop && typeof prop === 'object' ? prop : {};
};

const normalizeSidebarPersonalFields = (prop: any, detail: any) => {
    const source = pickDetailSource(detail, prop);
    const fallback = prop && typeof prop === 'object' ? prop : {};
    const readLocation = (field: 'country' | 'state' | 'district' | 'city') => {
        const fromSource = locationLabel(source, field);
        if (fromSource) return fromSource;
        if (detail && hasContactKey(detail, field)) {
            const named = locationLabel(detail, field);
            return named || '-';
        }
        return locationLabel(fallback, field) || '-';
    };
    const readId = (field: 'country' | 'state' | 'district' | 'city') =>
        locationId(source, field) ?? locationId(fallback, field);

    const firstPresent = (...values: unknown[]) =>
        values.find((value) => !isBlankContactValue(value)) ?? null;

    const dobRaw = firstPresent(
        source?.dateOfBirth,
        source?.date_of_birth,
        source?.dob,
        fallback?.dateOfBirth,
        fallback?.date_of_birth,
        fallback?.dob
    );
    const dob =
        dobRaw instanceof Date
            ? dobRaw
            : typeof dobRaw === 'string' && !isBlankContactValue(dobRaw)
                ? dobRaw
                : null;

    const genderRaw = firstPresent(
        source?.gender,
        source?.genderName,
        fallback?.gender,
        fallback?.genderName
    );
    const gender = contactTextValue(genderRaw);

    const admissionNotes = contactTextValue(
        firstPresent(
            source?.admissionNotes,
            source?.admission_notes,
            source?.applicationNotes,
            source?.notes,
            fallback?.admissionNotes,
            fallback?.admission_notes,
            fallback?.applicationNotes,
            fallback?.notes
        )
    );

    return {
        country: readLocation('country'),
        countryId: readId('country'),
        state: readLocation('state'),
        stateId: readId('state'),
        district: readLocation('district'),
        districtId: readId('district'),
        city: readLocation('city'),
        cityId: readId('city'),
        dob,
        gender: gender || '-',
        admissionNotes: admissionNotes || '-',
    };
};

const normalizeSidebarDetailFields = (prop: any, detail: any): Partial<ContactDetailData> => {
    const p = prop && typeof prop === 'object' ? prop : {};
    const d = detail && typeof detail === 'object' ? detail : null;
    if (!d) return {};

    const pickText = (keys: string[], fallback: any = '-', emptyValue = '-'): string => {
        let sawKey = false;
        for (const key of keys) {
            if (hasContactKey(d, key)) sawKey = true;
            const text = contactTextValue(d[key]);
            if (text) return text;
        }
        if (sawKey) return emptyValue;
        const fb = contactTextValue(fallback);
        return fb || emptyValue;
    };

    const pickRaw = <T = any>(keys: string[], fallback: T, emptyValue: any = null): T => {
        let sawKey = false;
        for (const key of keys) {
            if (hasContactKey(d, key)) sawKey = true;
            const val = d[key];
            if (val !== undefined && val !== null && val !== '') return val;
        }
        if (sawKey) return emptyValue;
        return fallback;
    };

    const yesNoText = (keys: string[], fallback: any): string | boolean => {
        let sawKey = false;
        for (const key of keys) {
            if (!hasContactKey(d, key)) continue;
            sawKey = true;
            const val = d[key];
            if (val === undefined || val === null || val === '') continue;
            if (val === true || String(val).toLowerCase() === 'true' || String(val).toLowerCase() === 'yes') {
                return 'Yes';
            }
            if (val === false || String(val).toLowerCase() === 'false' || String(val).toLowerCase() === 'no') {
                return 'No';
            }
            const text = contactTextValue(val);
            if (text) return text;
        }
        if (sawKey) return '-';
        return fallback ?? '-';
    };

    const detailSchoolType = extractSchoolType(d);
    const propSchoolType = extractSchoolType(p);
    const hasSchoolTypeInDetail = hasContactKey(d, 'schoolType') || hasContactKey(d, 'school_type') || hasContactKey(d, 'schoolTypeId') || hasContactKey(d, 'school_type_id');

    const rawMajorGroup = d.majorGroup ?? d.major_group;
    const majorGroupName =
        (rawMajorGroup && typeof rawMajorGroup === 'object'
            ? contactTextValue(rawMajorGroup.name ?? rawMajorGroup.label ?? rawMajorGroup.major_group_name)
            : contactTextValue(rawMajorGroup)) ||
        contactTextValue(d.majorGroupName ?? d.major_group_name);
    const hasMajorGroupInDetail =
        hasContactKey(d, 'majorGroup') ||
        hasContactKey(d, 'major_group') ||
        hasContactKey(d, 'majorGroupName') ||
        hasContactKey(d, 'major_group_name') ||
        hasContactKey(d, 'majorGroupId') ||
        hasContactKey(d, 'major_group_id');

    const assignedToId = pickRaw(['assignedToId', 'assigned_to_id'], p.assignedToId ?? null, null);
    const assignedNameRaw = pickText(
        ['assignedToName', 'assigned_to', 'assignedByName', 'owner', 'assignedOwner'],
        '',
        ''
    );
    const assignedStatusRaw = contactTextValue(d.assignmentStatus ?? d.assignment_status);
    const ownerResolved =
        assignedNameRaw ||
        (assignedToId == null ? assignedStatusRaw || 'Unassigned' : '') ||
        p.owner ||
        p.assignedOwner ||
        '-';

    const assignedDateTime = pickRaw(
        ['assignedDateTime', 'assigned_date_time'],
        p.assignedDateTime ?? '',
        ''
    );
    const assignedDate = assignedDateTime
        ? formatDisplayDate(assignedDateTime)
        : pickText(['assignedDate', 'assigned_date'], p.assignedDate ?? '-', '-');

    const createdAtRaw = pickRaw(['createdAt', 'created_at'], '', '');
    const createdDate = createdAtRaw
        ? formatDisplayDate(createdAtRaw)
        : pickText(['createdDate', 'created_date'], p.createdDate ?? '-', '-');

    const createdByFromDetail = extractCreatedByName(d);
    const resultPending =
        hasContactKey(d, 'resultPending') || hasContactKey(d, 'result_pending')
            ? Boolean(d.resultPending ?? d.result_pending)
            : Boolean(p.resultPending);

    const admissionStage = pickRaw(
        ['admissionStage', 'admission_stage', 'status'],
        p.admissionStage ?? p.statusBadge ?? null,
        null
    );

    return {
        studentName: pickText(['studentName', 'student_name'], p.studentName, '-'),
        recordNumber: pickText(['enquiryId', 'enquiry_id', 'recordNumber', 'record_number'], p.recordNumber, '-'),
        academicYear: pickText(['academicYear', 'academic_year'], p.academicYear, '-'),
        academicYearId: pickRaw(['academicYearId', 'academic_year_id'], p.academicYearId ?? null, null),
        mobile: pickText(['mobile', 'phone_number', 'phone'], p.mobile, '-'),
        email: pickText(['email'], p.email, '-'),
        parentName: pickText(['parentName', 'parent_name'], p.parentName, '-'),
        parentMobile: pickText(['parentMobile', 'parent_phone', 'parentPhone'], p.parentMobile, '-'),
        parentRelation: pickText(['parentRelation', 'parent_relation'], p.parentRelation, '-'),
        address: pickText(['address'], p.address, '-'),
        createdDate,
        ...(createdByFromDetail ? { createdByName: createdByFromDetail } : {}),
        qualificationId: pickRaw(
            ['currentQualificationId', 'qualificationId', 'qualification_id'],
            p.qualificationId ?? null,
            null
        ),
        school: pickText(['schoolOrCollege', 'school_or_college', 'school'], p.school, '-'),
        board: pickText(['boardOrUniversity', 'board_or_university', 'board'], p.board, '-'),
        stream: pickText(['streamOrDegree', 'stream_or_degree', 'stream'], p.stream, '-'),
        majorGroup: hasMajorGroupInDetail ? majorGroupName || '-' : p.majorGroup || '-',
        majorGroupId: hasMajorGroupInDetail
            ? d.majorGroupId ??
              d.major_group_id ??
              (rawMajorGroup && typeof rawMajorGroup === 'object' ? rawMajorGroup.id ?? null : null)
            : p.majorGroupId ?? null,
        marks10th: pickText(['tenthPercentage', 'tenth_percentage', 'marks10th'], p.marks10th, '-'),
        twelfthPercentage: pickText(
            ['twelfthPercentage', 'twelfth_percentage', 'twelfthMarks'],
            p.twelfthPercentage ?? '',
            ''
        ),
        marksPercentage: pickText(['marksPercentage', 'marks_percentage'], p.marksPercentage ?? '', ''),
        cutoffScore: pickText(['cutoffScore', 'cutoff_score'], p.cutoffScore ?? '', ''),
        admissionEntryType: pickText(
            ['admissionEntryType', 'admission_entry_type'],
            p.admissionEntryType ?? '',
            ''
        ),
        batch: pickText(['passingYear', 'passing_year', 'batch'], p.batch, '-'),
        resultPending,
        resultMarks: resultPending
            ? 'Result Pending'
            : pickText(['resultMarks', 'result_marks'], p.resultMarks, '-'),
        schoolType: hasSchoolTypeInDetail
            ? detailSchoolType.name || '-'
            : propSchoolType.name || p.schoolType || '-',
        schoolTypeId: hasSchoolTypeInDetail
            ? detailSchoolType.id ?? d.schoolTypeId ?? d.school_type_id ?? null
            : propSchoolType.id ?? p.schoolTypeId ?? null,
        institution: pickText(
            ['interestedInstitution', 'interested_institution', 'institution'],
            p.institution,
            '-'
        ),
        institutionId: pickRaw(
            ['interestedInstitutionId', 'interested_institution_id', 'institutionId'],
            p.institutionId ?? null,
            null
        ),
        interestStream: pickText(
            ['interestedStream', 'interested_stream', 'interestStream', 'streamName'],
            p.interestStream,
            '-'
        ),
        interestStreamId: pickRaw(
            ['interestedStreamId', 'interested_stream_id', 'interestStreamId', 'streamId'],
            p.interestStreamId ?? null,
            null
        ),
        degreeLevel: pickText(
            ['interestedDegreeLevel', 'interested_degree_level', 'degreeLevelName', 'degreeLevel'],
            p.degreeLevel,
            '-'
        ),
        degreeLevelId: pickRaw(
            ['interestedDegreeLevelId', 'interested_degree_level_id', 'degreeLevelId'],
            p.degreeLevelId ?? null,
            null
        ),
        course: pickText(
            ['interestedCourse', 'interested_course', 'target_course', 'course'],
            p.course,
            '-'
        ),
        courseId: pickRaw(
            ['interestedCourseId', 'interested_course_id', 'courseId'],
            p.courseId ?? null,
            null
        ),
        specialization: pickText(
            ['interestedSpecialization', 'interested_specialization', 'specialization'],
            p.specialization,
            '-'
        ),
        leadSource: pickText(
            ['enquirySource', 'enquiry_source', 'lead_source', 'leadSource'],
            p.leadSource,
            '-'
        ),
        leadSourceId: pickRaw(
            ['enquirySourceId', 'enquiry_source_id', 'leadSourceId'],
            p.leadSourceId ?? null,
            null
        ),
        referenceType: pickText(['refSourceType', 'ref_source_type', 'referenceType'], p.referenceType, '-'),
        applicationNo: pickText(
            ['applicationNumber', 'application_number', 'applicationNo', 'application_no'],
            p.applicationNo,
            '-'
        ),
        hostel: yesNoText(['hostelRequired', 'hostel_required', 'hostel'], p.hostel),
        transport: yesNoText(['transportRequired', 'transport_required', 'transport'], p.transport),
        scholarship: yesNoText(['scholarshipInterest', 'scholarship_interest', 'scholarship'], p.scholarship),
        admissionStage,
        admissionStageId: pickRaw(
            ['admissionStageId', 'admission_stage_id'],
            p.admissionStageId ?? null,
            null
        ),
        statusBadge: admissionStage || p.statusBadge || '-',
        owner: ownerResolved,
        assignedOwner: ownerResolved,
        followUpOwner: ownerResolved,
        assignedToId,
        assignedToRole: pickRaw(['assignedToRole', 'assigned_role'], p.assignedToRole ?? null, null),
        assignedDateTime,
        assignedDate,
        callsAttempted: Number(
            pickRaw(['callAttempts', 'calls_count', 'callsAttempted'], p.callsAttempted ?? 0, 0) ?? 0
        ),
        callsConnected: Number(
            pickRaw(['successfulContacts', 'calls_connected', 'callsConnected'], p.callsConnected ?? 0, 0) ?? 0
        ),
        callsCompleted: pickRaw(
            ['callsCompleted', 'calls_completed'],
            p.callsCompleted ?? null,
            null
        ),
        lastOutcome: pickText(['callOutcome', 'outreach_status', 'lastOutcome'], p.lastOutcome ?? '', ''),
        callOutcome: pickText(['callOutcome', 'outreach_status', 'callOutcome'], p.callOutcome ?? '', ''),
        nextAction: pickText(['nextActionText', 'next_action', 'nextAction'], p.nextAction ?? '', ''),
        remarks: pickRaw(['remarks', 'remark'], p.remarks ?? null, null),
        followUpStatus: pickRaw(
            ['followUpStatus', 'follow_up_status', 'followup_status'],
            p.followUpStatus ?? null,
            null
        ),
        nextFollowUpDate: pickRaw(
            ['nextFollowUpDate', 'next_follow_up_date', 'follow_up_date', 'followup_date', 'next_followup'],
            p.nextFollowUpDate ?? null,
            null
        ),
        nextFollowUpTime: pickRaw(
            ['nextFollowUpTime', 'next_follow_up_time', 'follow_up_time', 'followup_time'],
            p.nextFollowUpTime ?? null,
            null
        ),
        counsellingStatus: pickRaw(
            ['counsellingStatus', 'counselling_status'],
            p.counsellingStatus ?? null,
            null
        ),
        counsellingRemark: pickRaw(
            ['counsellingRemark', 'counselling_remark'],
            p.counsellingRemark ?? null,
            null
        ),
        counsellingFollowUpDate: pickRaw(
            ['counsellingFollowUpDate', 'counselling_followUpDate'],
            p.counsellingFollowUpDate ?? null,
            null
        ),
        counsellingFollowUpTime: pickRaw(
            ['counsellingFollowUpTime', 'counselling_followUpTime'],
            p.counsellingFollowUpTime ?? null,
            null
        ),
        referredByStaffName: pickRaw(
            ['referredByStaffName', 'referred_by_staff_name'],
            p.referredByStaffName ?? null,
            null
        ),
        referralReason: pickRaw(
            ['referralReason', 'referral_reason'],
            p.referralReason ?? null,
            null
        ),
        upcomingCounsellingAppointment: pickRaw(
            ['upcomingCounsellingAppointment', 'upcoming_counselling_appointment'],
            p.upcomingCounsellingAppointment ?? null,
            null
        ),
    };
};

const buildPersonalFormFromContact = (c: ContactDetailData) => ({
    studentName: c.studentName && c.studentName !== '-' ? c.studentName : '',
    mobile: c.mobile && c.mobile !== '-' ? c.mobile : '',
    dob: parseDob(c.dob ?? (c as any).dateOfBirth),
    gender: matchOption(GENDER_OPTIONS, c.gender, GENDER_OPTIONS[0]),
    email: c.email && c.email !== '-' ? c.email : '',
    country:
        toOption(c.countryId, c.country && c.country !== '-' ? c.country : undefined) ||
        (c.country && c.country !== '-' ? toOption(c.country, c.country) : null),
    state:
        toOption(c.stateId, c.state && c.state !== '-' ? c.state : undefined) ||
        (c.state && c.state !== '-' ? toOption(c.state, c.state) : null),
    district:
        toOption(c.districtId, c.district && c.district !== '-' ? c.district : undefined) ||
        (c.district && c.district !== '-' ? toOption(c.district, c.district) : null),
    city:
        toOption(c.cityId, c.city && c.city !== '-' ? c.city : undefined) ||
        (c.city && c.city !== '-' ? toOption(c.city, c.city) : null),
    parentName: c.parentName && c.parentName !== '-' ? c.parentName : '',
    relation: matchOption(RELATION_OPTIONS, c.parentRelation, RELATION_OPTIONS[0]),
    parentMobile: c.parentMobile && c.parentMobile !== '-' ? c.parentMobile : '',
    address: !c.address || c.address === '-' || c.address === 'Not recorded' ? '' : c.address,
});

const cleanAcademicText = (value: unknown) => {
    const text = value === null || value === undefined ? '' : String(value).trim();
    if (!text || text === '-' || text === '—' || text === 'Not recorded') return '';
    return text;
};

const qualificationText = (value: unknown): string => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
        const obj = value as Record<string, any>;
        return qualificationText(obj.name ?? obj.label ?? obj.currentQualification ?? '');
    }
    const text = String(value).trim();
    if (!text || text === '-' || text === '—' || text === '–') return '';
    return text;
};

/** Qualification shown in the sidebar comes only from currentQualification. */
const currentQualificationDisplay = (prop: any, detail: any): string => {
    const sources = [detail, prop].filter((source) => source && typeof source === 'object');
    for (const source of sources) {
        if (Object.prototype.hasOwnProperty.call(source, 'currentQualification')) {
            return qualificationText(source.currentQualification) || '-';
        }
        if (Object.prototype.hasOwnProperty.call(source, 'current_qualification')) {
            return qualificationText(source.current_qualification) || '-';
        }
    }

    const fallback = qualificationText(prop?.qualification);
    if (!fallback) return '-';
    const level = qualificationText(prop?.educationLevel).toLowerCase();
    const normalized = fallback.toLowerCase();
    if ((level && normalized === level) || ['ug', 'pg', 'diploma'].includes(normalized)) return '-';
    return fallback;
};

const savedQualificationLabel = (c: ContactDetailData) => {
    const hasId =
        c.qualificationId !== null && c.qualificationId !== undefined && c.qualificationId !== '';
    const label = String(c.qualification || '').trim();
    const usableLabel = label && label !== '-' && label !== '—' ? label : '';
    if (hasId) return usableLabel;
    if (c.currentQualification !== undefined) {
        const current = String(c.currentQualification || '').trim();
        return current && current !== '-' && current !== '—' ? current : '';
    }
    const level = String(c.educationLevel || '').trim().toLowerCase();
    if (usableLabel && level && usableLabel.toLowerCase() === level) return '';
    return usableLabel;
};

const buildAcademicFormFromContact = (c: ContactDetailData) => {
    const track = academicTrackFromEducation(c.educationLevel);
    const hasDegreeResult = track === 'UG Completed / PG Admission' || track === 'Diploma / Lateral Entry';
    const qualificationLabel = savedQualificationLabel(c);
    return {
        qualification:
            toOption(c.qualificationId, qualificationLabel || undefined) ||
            (qualificationLabel ? toOption(qualificationLabel, qualificationLabel) : null),
        school: c.school && c.school !== '-' ? c.school : '',
        board: c.board && c.board !== '-' ? c.board : '',
        majorGroup:
            toOption(
                c.majorGroupId,
                c.majorGroup && c.majorGroup !== '-' ? c.majorGroup : undefined
            ) ||
            (c.majorGroup && c.majorGroup !== '-' ? toOption(c.majorGroup, c.majorGroup) : null),
        stream: c.stream && c.stream !== '-' ? c.stream : '',
        marks10th: cleanAcademicText(c.marks10th),
        marks12th: cleanAcademicText(c.twelfthPercentage),
        cutoffScore: track === 'UG Completed / PG Admission' ? '' : cleanAcademicText(c.cutoffScore),
        degreeMarks: hasDegreeResult ? cleanAcademicText(c.marksPercentage) : '',
        entranceScore: hasDegreeResult ? cleanAcademicText(c.cutoffScore) : '',
        batch: cleanAcademicText(c.batch),
    };
};

const extractCreatedByName = (source: any): string => {
    if (!source || typeof source !== 'object') return '';
    const candidates = [
        source.createdByName,
        source.created_by_name,
        source.createdByUserName,
        source.created_by_user_name,
        source.creatorName,
        source.creator_name,
        source.createdBy,
        source.created_by,
        source.creator,
    ];
    for (const cand of candidates) {
        if (!cand) continue;
        if (typeof cand === 'string') {
            const trimmed = cand.trim();
            if (trimmed && trimmed !== '-' && trimmed !== '—') return trimmed;
        } else if (typeof cand === 'object') {
            const name = String(
                cand.name ||
                `${cand.first_name || ''} ${cand.last_name || ''}`.trim() ||
                cand.username ||
                cand.email ||
                ''
            ).trim();
            if (name && name !== '-' && name !== '—') return name;
        }
    }
    return '';
};

const buildAdmissionFormFromContact = (c: ContactDetailData) => ({
    schoolType:
        toOption(c.schoolTypeId, c.schoolType) ||
        (c.schoolType && c.schoolType !== '-' ? toOption(c.schoolType, c.schoolType) : null),
    institution:
        toOption(c.institutionId, c.institution) ||
        (c.institution && c.institution !== '-' ? toOption(c.institution, c.institution) : null),
    interestStream:
        toOption(c.interestStreamId, c.interestStream) ||
        (c.interestStream && c.interestStream !== '-'
            ? toOption(c.interestStream, c.interestStream)
            : null),
    degreeLevel:
        toOption(c.degreeLevelId, c.degreeLevel) ||
        (c.degreeLevel && c.degreeLevel !== '-' ? toOption(c.degreeLevel, c.degreeLevel) : null),
    course:
        toOption(c.courseId, c.course) ||
        (c.course && c.course !== '-' ? toOption(c.course, c.course) : null),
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
            className={`overflow-hidden rounded-md border ${editing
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
    const isTelecaller = mode === 'telecaller' || mode === 'counsellor';
    const isAdmin = mode === 'admin';
    /** Assignment is admin-login only — ignore forgotten mode defaults on staff pages. */
    const [canAssignStaff, setCanAssignStaff] = useState(false);
    const [fetchedDetail, setFetchedDetail] = useState<{ id: string; detail: any } | null>(null);
    const [callCountDetail, setCallCountDetail] = useState<{
        id: string;
        count: number;
        staffName: string;
        staffRole: string;
    } | null>(null);
    const callCountRequestRef = useRef(0);
    const [detailRefreshKey, setDetailRefreshKey] = useState(0);
    const contactDetailId = contact?.id;
    const detailForContact =
        fetchedDetail &&
        contactDetailId != null &&
        fetchedDetail.id === String(contactDetailId)
            ? fetchedDetail.detail
            : null;
    const personalFields = normalizeSidebarPersonalFields(contact, detailForContact);
    const detailFields = normalizeSidebarDetailFields(contact, detailForContact);
    const data: ContactDetailData = {
        ...emptyContact,
        ...(contact || {}),
        ...detailFields,
        ...personalFields,
        qualification: currentQualificationDisplay(contact, detailForContact),
        currentQualification: currentQualificationDisplay(contact, detailForContact),
        educationLevel:
            (detailForContact as any)?.educationLevel ??
            (contact as any)?.educationLevel ??
            '',
        resultPending:
            detailFields.resultPending !== undefined
                ? Boolean(detailFields.resultPending)
                : Boolean((contact as any)?.resultPending),
        resultMarks:
            detailFields.resultMarks ||
            (contact as any)?.resultMarks ||
            ((contact as any)?.resultPending ? 'Result Pending' : '') ||
            '-',
        parentName:
            detailFields.parentName ||
            (contact as any)?.parentName ||
            (contact as any)?.parent_name ||
            '-',
        parentMobile:
            detailFields.parentMobile ||
            (contact as any)?.parentMobile ||
            (contact as any)?.parent_phone ||
            '-',
        parentRelation:
            detailFields.parentRelation ||
            (contact as any)?.parentRelation ||
            (contact as any)?.parent_relation ||
            '-',
        schoolType: detailFields.schoolType || extractSchoolType(contact).name || '-',
        schoolTypeId:
            detailFields.schoolTypeId ??
            extractSchoolType(contact).id ??
            (contact as any)?.schoolTypeId ??
            null,
        institution:
            detailFields.institution ||
            (contact as any)?.institution ||
            (contact as any)?.interestedInstitution ||
            '-',
        course:
            detailFields.course ||
            (contact as any)?.course ||
            (contact as any)?.target_course ||
            (contact as any)?.interestedCourse ||
            '-',
        interestStream:
            detailFields.interestStream ||
            (contact as any)?.interestStream ||
            (contact as any)?.interestedStream ||
            '-',
        degreeLevel:
            detailFields.degreeLevel ||
            (contact as any)?.degreeLevel ||
            (contact as any)?.interestedDegreeLevel ||
            '-',
        counsellingStatus:
            detailFields.counsellingStatus !== undefined
                ? detailFields.counsellingStatus
                : (contact as any)?.counsellingStatus ||
                  (contact as any)?.counselling_status ||
                  null,
        counsellingRemark:
            detailFields.counsellingRemark !== undefined
                ? detailFields.counsellingRemark
                : (contact as any)?.counsellingRemark ||
                  (contact as any)?.counselling_remark ||
                  null,
        counsellingFollowUpDate:
            detailFields.counsellingFollowUpDate !== undefined
                ? detailFields.counsellingFollowUpDate
                : (contact as any)?.counsellingFollowUpDate ||
                  (contact as any)?.counselling_followUpDate ||
                  null,
        counsellingFollowUpTime:
            detailFields.counsellingFollowUpTime !== undefined
                ? detailFields.counsellingFollowUpTime
                : (contact as any)?.counsellingFollowUpTime ||
                  (contact as any)?.counselling_followUpTime ||
                  null,
        referredByStaffName:
            detailFields.referredByStaffName !== undefined
                ? detailFields.referredByStaffName
                : (contact as any)?.referredByStaffName ||
                  (contact as any)?.referred_by_staff_name ||
                  null,
        referralReason:
            detailFields.referralReason !== undefined
                ? detailFields.referralReason
                : (contact as any)?.referralReason ||
                  (contact as any)?.referral_reason ||
                  null,
        upcomingCounsellingAppointment:
            detailFields.upcomingCounsellingAppointment !== undefined
                ? detailFields.upcomingCounsellingAppointment
                : (contact as any)?.upcomingCounsellingAppointment ||
                  (contact as any)?.upcoming_counselling_appointment ||
                  null,
        admissionStage:
            detailFields.admissionStage !== undefined
                ? detailFields.admissionStage
                : (contact as any)?.admissionStage ||
                  (contact as any)?.status ||
                  null,
        remarks:
            detailFields.remarks !== undefined
                ? detailFields.remarks
                : (contact as any)?.remarks ??
                  (contact as any)?.remark ??
                  null,
        documents: Array.isArray((detailForContact as any)?.documents)
            ? (detailForContact as any).documents
            : Array.isArray((contact as any)?.documents)
                ? (contact as any).documents
                : [],
        followUpStatus:
            detailFields.followUpStatus !== undefined
                ? detailFields.followUpStatus
                : (contact as any)?.followUpStatus ||
                  (contact as any)?.follow_up_status ||
                  (contact as any)?.followup_status ||
                  (detailForContact as any)?.followUpStatus ||
                  (detailForContact as any)?.follow_up_status ||
                  (detailForContact as any)?.followup_status ||
                  null,
        nextFollowUpDate:
            detailFields.nextFollowUpDate !== undefined
                ? detailFields.nextFollowUpDate
                : (contact as any)?.nextFollowUpDate ||
                  (contact as any)?.next_follow_up_date ||
                  (contact as any)?.followup_date ||
                  (contact as any)?.follow_up_date ||
                  (detailForContact as any)?.nextFollowUpDate ||
                  (detailForContact as any)?.next_follow_up_date ||
                  (detailForContact as any)?.follow_up_date ||
                  null,
        nextFollowUpTime:
            detailFields.nextFollowUpTime !== undefined
                ? detailFields.nextFollowUpTime
                : (contact as any)?.nextFollowUpTime ||
                  (contact as any)?.next_follow_up_time ||
                  (contact as any)?.followup_time ||
                  (contact as any)?.follow_up_time ||
                  (detailForContact as any)?.nextFollowUpTime ||
                  (detailForContact as any)?.next_follow_up_time ||
                  (detailForContact as any)?.follow_up_time ||
                  null,
    };
    const visibleTabs = isTelecaller
        ? ([
            { id: 'overview', label: 'Overview' },
            { id: 'counselling', label: 'Counselling Remarks' },
            { id: 'calls', label: 'Calls & Follow-ups' },
            { id: 'timeline', label: 'Activity Log' },
            
            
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
        timelineItems: [] as TimelineItem[],
        timelineLoading: false,
        callFollowUpItems: [] as TimelineItem[],
        callFollowUpLoading: false,
        counsellingHistoryItems: [] as CounsellingHistoryItem[],
        counsellingHistoryLoading: false,
        activeTab: initialTab,
        editPersonal: false,
        editAcademic: false,
        editAdmission: false,
        editReference: false,
        academicTrack: academicTrackFromEducation(data.educationLevel),
        resultPending: Boolean(data.resultPending),
        entryType: fromAdmissionEntryType(data.admissionEntryType),
        docType: DOCUMENT_OPTIONS[0],
        docNote: '',
        documents: data.documents || [],
        showUploadDocForm: false,
        uploadFile: null as File | null,
        isUploadingDoc: false,
        isDeletingDocId: null as string | number | null,
        isSavingSection: false,
        siblingConflict: null as SiblingConflictInfo | null,
        siblingApproving: false,
        pendingSiblingSection: null as 'personal' | 'academic' | 'admission' | null,
        matchedContacts: [] as SiblingMatchedContact[],
        siblingApproved: false,
        viewSiblingMatch: null as SiblingMatchedContact | null,
        timelineNote: '',
        timelineNoteSaving: false,
        showUpdateStage: false,
        resolvedContactId: null as string | number | null,
        contactUpdatedPendingStage: false,
        showCallUpdate: false,
        showReschedule: false,
        callbackDate: parseDob(data.nextFollowUpDate) as Date | null,
        callbackTime: to24HourTime(String(data.nextFollowUpTime || '')) || '',
        callbackNote: '',
        isSavingCallback: false,
        isSavingFollowUpCompleted: false,
        showApptEditor: false,
        counsellingAppointments: [] as CounsellingAppointment[],
        counsellingAppointmentsLoading: false,
        upcomingAppointment: null as CounsellingAppointment | null,
        isSavingAppointment: false,
        counsellorOptions: [] as Option[],
        counsellorPage: 1,
        counsellorHasNext: null as string | null,
        counsellorLoading: false,
        telecallerOptions: [] as Option[],
        telecallerPage: 1,
        telecallerHasNext: null as string | null,
        telecallerLoading: false,
        isAssigningOwner: false,
        assignedOwnerId: null as string | number | null,
        assignedOwnerName: '',
        assignedOwnerRole: 'telecaller' as 'telecaller' | 'counsellor' | null,
        assignmentRole: 'telecaller' as 'telecaller' | 'counsellor',
        fetchedCreatedByName: '',
        stageOptions: [] as Option[],
        stagePage: 1,
        stageHasNext: null as string | null,
        stageLoading: false,
        counsellingStatus: matchOption(
            COUNSELLING_STATUS_OPTIONS,
            data.counsellingStatus,
            null as any
        ),
        admissionStage: toOption(
            data.admissionStageId,
            data.admissionStage || data.statusBadge
        ) as Option | null,
        counsellingNotes:
            (data.counsellingRemark && data.counsellingRemark !== '-'
                ? data.counsellingRemark
                : '') || '',
        postFollowUp: Boolean(data.counsellingFollowUpDate),
        counsellingFollowUpDate: parseDob(data.counsellingFollowUpDate) as Date | null,
        counsellingFollowUpTime: to24HourTime(String(data.counsellingFollowUpTime || '')) || '',
        isSavingCounsellingEval: false,
        apptDate: null as Date | null,
        apptTime: '',
        sessionMode: SESSION_MODE_OPTIONS[0] as Option | null,
        counsellor: null as Option | null,
        apptStatus: APPOINTMENT_STATUS_OPTIONS[0] as Option | null,
        waTemplate: null as ContactWaTemplate | null,
        waTemplateSearch: '',
        waTemplateAttachmentType: TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
        waTemplatesLoading: false,
        showWaTemplatesPopover: false,
        waPendingAttachment: '',
        waPendingAttachmentFile: null as File | null,
        waMessage: '',
        waMessages: [] as WaChatMessage[],
        waLoading: false,
        waMessagesLoaded: false,
        waSending: false,
        whatsappTemplates: [] as ContactWaTemplate[],
        emailMessages: [] as ContactEmailItem[],
        emailLoading: false,
        emailSending: false,
        emailPage: 1,
        emailPageSize: 10,
        emailTotal: 0,
        emailTemplates: [] as ContactEmailTemplate[],
        emailTemplate: null as ContactEmailTemplate | null,
        composeAttachments: [] as ContactComposeAttachment[],
        expandedEmailId: null as string | null,
        showComposeEmail: false,
        showMissingEmailInput: false,
        missingEmailInput: '',
        missingEmailError: '',
        missingEmailSaving: false,
        savedContactEmail: '',
        savedContactEmailId: null as string | number | null,
        composeSubject: '',
        composeBody: '',
        personalForm: {
            studentName: data.studentName,
            mobile: data.mobile || '',
            dob: null as Date | null,
            gender: GENDER_OPTIONS[0],
            email: data.email || '',
            country: null as Option | null,
            state: null as Option | null,
            district: null as Option | null,
            city: null as Option | null,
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
        countryOptions: [] as Option[],
        countryPage: 1,
        countryHasNext: null as string | null,
        countryLoading: false,
        stateOptions: [] as Option[],
        statePage: 1,
        stateHasNext: null as string | null,
        stateLoading: false,
        districtOptions: [] as Option[],
        districtPage: 1,
        districtHasNext: null as string | null,
        districtLoading: false,
        cityOptions: [] as Option[],
        cityPage: 1,
        cityHasNext: null as string | null,
        cityLoading: false,
        institutionOptions: [] as Option[],
        institutionPage: 1,
        institutionHasNext: null as string | null,
        institutionLoading: false,
        streamOptions: [] as Option[],
        streamPage: 1,
        streamHasNext: null as string | null,
        streamLoading: false,
        degreeLevelOptions: [] as Option[],
        degreeLevelPage: 1,
        degreeLevelHasNext: null as string | null,
        degreeLevelLoading: false,
        courseOptions: [] as Option[],
        coursePage: 1,
        courseHasNext: null as string | null,
        courseLoading: false,
        leadSourceOptions: [] as Option[],
        leadSourcePage: 1,
        leadSourceHasNext: null as string | null,
        leadSourceLoading: false,
        qualificationOptions: [] as Option[],
        qualificationPage: 1,
        qualificationHasNext: null as string | null,
        qualificationLoading: false,
        majorGroupOptions: [] as Option[],
        majorGroupPage: 1,
        majorGroupHasNext: null as string | null,
        majorGroupLoading: false,
        schoolTypeOptions: [] as Option[],
        schoolTypePage: 1,
        schoolTypeHasNext: null as string | null,
        schoolTypeLoading: false,
    });

    const docFileInputRef = useRef<HTMLInputElement | null>(null);
    const waFileInputRef = useRef<HTMLInputElement | null>(null);
    const waMessagesEndRef = useRef<HTMLDivElement | null>(null);
    const waMessagesScrollRef = useRef<HTMLDivElement | null>(null);
    const emailAttachmentInputRef = useRef<HTMLInputElement | null>(null);
    const siblingApprovedRef = useRef(false);
    const qualificationClearedRef = useRef(false);
    const pendingEmailSiblingRef = useRef(false);

    const emptyEmailValues = ['', '-', '—', '–', 'n/a', 'na', 'null', 'undefined', 'not recorded'];
    const normalizeContactEmail = (value: unknown) => {
        const text = value === null || value === undefined ? '' : String(value).trim();
        return emptyEmailValues.includes(text.toLowerCase()) ? '' : text;
    };
    const propContactEmail = normalizeContactEmail(data.email);
    if (
        !propContactEmail &&
        state.savedContactEmail &&
        String(state.savedContactEmailId ?? '') === String(data.id ?? '')
    ) {
        data.email = state.savedContactEmail;
    }
    const hasContactEmail = Boolean(normalizeContactEmail(data.email));
    const siblingContactIdRef = useRef<string | number | null>(null);
    const counsellingHistoryRequestRef = useRef(0);
    const counsellingHistoryContactIdRef = useRef<string | number | null>(null);

    const scrollWaToLatest = (behavior: ScrollBehavior = 'smooth') => {
        const end = waMessagesEndRef.current;
        const box = waMessagesScrollRef.current;
        if (end) {
            end.scrollIntoView({ behavior, block: 'end' });
            return;
        }
        if (box) {
            box.scrollTo({ top: box.scrollHeight, behavior });
        }
    };

    useModalScrollLock(open);

    const contactSignature = useMemo(() => {
        try {
            return JSON.stringify(contact ?? null);
        } catch {
            return String(contactDetailId ?? '');
        }
    }, [contact, contactDetailId]);

    useEffect(() => {
        if (!open || contactDetailId == null || contactDetailId === '') {
            setFetchedDetail(null);
            return;
        }
        let cancelled = false;
        const requestedId = String(contactDetailId);
        Models.contacts
            .details(contactDetailId)
            .then((res: any) => {
                if (cancelled) return;
                const detail = res?.data ?? res;
                if (!detail || typeof detail !== 'object') return;
                setFetchedDetail({ id: requestedId, detail });
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [open, contactDetailId, detailRefreshKey, contactSignature]);

    const loadContactCallCount = async (targetId?: string | number | null) => {
        const requestId = ++callCountRequestRef.current;
        if (targetId == null || targetId === '') {
            setCallCountDetail(null);
            return;
        }
        const requestedId = String(targetId);
        try {
            const res: any = await Models.contacts.contact_count_detail(targetId);
            if (requestId !== callCountRequestRef.current) return;
            const detail = res?.data ?? res;
            if (!detail || typeof detail !== 'object') {
                setCallCountDetail(null);
                return;
            }
            setCallCountDetail({
                id: requestedId,
                count: Number(detail.count ?? 0),
                staffName: String(detail.staffName ?? '').trim(),
                staffRole: String(detail.staffRole ?? '').trim(),
            });
        } catch (error) {
            if (requestId !== callCountRequestRef.current) return;
            console.log('contact_count_detail error:', error);
            setCallCountDetail(null);
        }
    };

    useEffect(() => {
        if (!open) {
            setCallCountDetail(null);
            return;
        }
        const targetId = contactDetailId ?? data.id;
        loadContactCallCount(targetId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, contactDetailId, data.id, detailRefreshKey]);

    useEffect(() => {
        if (!open || state.activeTab !== 'calls') return;
        const targetId = contactDetailId ?? data.id;
        if (targetId == null || targetId === '') return;
        loadContactCallCount(targetId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, state.activeTab, contactDetailId, data.id]);

    useEffect(() => {
        if (!open || !detailForContact) return;
        const detailDocuments =
            (detailForContact as any)?.documents ?? (detailForContact as any)?.data?.documents;
        if (!Array.isArray(detailDocuments)) return;
        setState({
            documents: detailDocuments.map((item: any) => ({
                ...item,
                id: item?.id ?? item?.documentId,
                contactId: item?.contactId ?? item?.contact_id,
                type: item?.docType || item?.type || item?.documentType || '',
                docType: item?.docType || item?.type || item?.documentType || '',
                fileName: item?.fileName || item?.file_name || item?.name || 'Document',
                size: item?.fileSizeLabel || item?.file_size_label || item?.size || '',
                fileSizeLabel: item?.fileSizeLabel || item?.file_size_label || item?.size || '',
                notes: item?.notes || '',
                storagePath: item?.storagePath || item?.storage_path || '',
                mimeType: item?.mimeType || item?.mime_type || '',
                uploadedAt: item?.uploadedAt || item?.uploaded_at || item?.createdAt || '',
                uploadedBy:
                    item?.uploadedByName ||
                    item?.uploaded_by_name ||
                    item?.uploadedBy ||
                    item?.uploaded_by ||
                    '',
                uploadedByName: item?.uploadedByName || item?.uploaded_by_name || '',
            })),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, detailForContact]);

    useEffect(() => {
        if (!open || !detailForContact) return;
        const createdName = extractCreatedByName(detailForContact);
        const syncedRole = String(data.assignedToRole || '').toLowerCase();
        const syncedAssignmentRole: 'telecaller' | 'counsellor' =
            syncedRole.includes('counsellor') || syncedRole.includes('counselor')
                ? 'counsellor'
                : 'telecaller';
        const syncedOwnerName =
            (data.owner && data.owner !== '-' ? data.owner : '') ||
            (data.assignedOwner && data.assignedOwner !== '-' ? data.assignedOwner : '') ||
            '';
        const nextTrack = academicTrackFromEducation(data.educationLevel);
        const nextAcademic = buildAcademicFormFromContact(data);
        nextAcademic.qualification = resolveQualificationSelection(
            nextTrack,
            nextAcademic.qualification,
            state.qualificationOptions
        );

        const sharedSyncPatch: Record<string, any> = {
            currentStage: resolvedStage,
            admissionStage: toOption(
                data.admissionStageId,
                data.admissionStage || data.statusBadge
            ),
            assignedOwnerId: data.assignedToId ?? null,
            assignedOwnerName: syncedOwnerName,
            assignedOwnerRole: data.assignedToId != null ? syncedAssignmentRole : null,
            assignmentRole: syncedAssignmentRole,
            counsellingStatus: matchOption(
                COUNSELLING_STATUS_OPTIONS,
                data.counsellingStatus,
                null as any
            ),
            counsellingNotes:
                (data.counsellingRemark && data.counsellingRemark !== '-'
                    ? data.counsellingRemark
                    : '') || '',
            postFollowUp: Boolean(data.counsellingFollowUpDate),
            counsellingFollowUpDate: parseDob(data.counsellingFollowUpDate),
            counsellingFollowUpTime:
                to24HourTime(String(data.counsellingFollowUpTime || '')) || '',
            callbackDate: parseDob(data.nextFollowUpDate),
            callbackTime: to24HourTime(String(data.nextFollowUpTime || '')) || '',
            upcomingAppointment: data.upcomingCounsellingAppointment
                ? mapCounsellingAppointment(data.upcomingCounsellingAppointment, 0)
                : null,
            ...(createdName ? { fetchedCreatedByName: createdName } : {}),
        };

        if (state.editPersonal || state.editAdmission || state.editAcademic) {
            setState(sharedSyncPatch);
            return;
        }

        setState({
            ...sharedSyncPatch,
            personalForm: buildPersonalFormFromContact(data),
            admissionForm: buildAdmissionFormFromContact(data),
            academicTrack: nextTrack,
            entryType: fromAdmissionEntryType(data.admissionEntryType),
            academicForm: nextAcademic,
            resultPending: Boolean(data.resultPending),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, detailForContact]);

    useEffect(() => {
        if (!open) {
            setCanAssignStaff(false);
            return;
        }
        setCanAssignStaff(resolveLoggedInCrmRole().includes('admin'));
    }, [open]);

    useEffect(() => {
        const nextAdmission = buildAdmissionFormFromContact(data);
        qualificationClearedRef.current = false;
        const nextTrack = academicTrackFromEducation(data.educationLevel);
        const nextAcademic = buildAcademicFormFromContact(data);
        nextAcademic.qualification = resolveQualificationSelection(
            nextTrack,
            nextAcademic.qualification,
            state.qualificationOptions
        );
        const initialAssignedRole = String(data.assignedToRole || '').toLowerCase();
        const initialAssignmentRole: 'telecaller' | 'counsellor' =
            initialAssignedRole.includes('counsellor') || initialAssignedRole.includes('counselor')
                ? 'counsellor'
                : 'telecaller';
        const initialOwnerName =
            (data.owner && data.owner !== '-' ? data.owner : '') ||
            (data.assignedOwner && data.assignedOwner !== '-' ? data.assignedOwner : '') ||
            '';

        setState({
            currentStage: resolvedStage,
            documents: (data.documents || []).map((item: any) => ({
                ...item,
                type: item?.docType || item?.type || item?.documentType || '',
                docType: item?.docType || item?.type || item?.documentType || '',
                fileName: item?.fileName || item?.file_name || item?.name || 'Document',
                size: item?.fileSizeLabel || item?.file_size_label || item?.size || '',
                fileSizeLabel: item?.fileSizeLabel || item?.file_size_label || item?.size || '',
                storagePath: item?.storagePath || item?.storage_path || '',
                mimeType: item?.mimeType || item?.mime_type || '',
                uploadedAt: item?.uploadedAt || item?.uploaded_at || item?.createdAt || '',
                uploadedBy:
                    item?.uploadedByName ||
                    item?.uploaded_by_name ||
                    item?.uploadedBy ||
                    item?.uploaded_by ||
                    '',
                uploadedByName: item?.uploadedByName || item?.uploaded_by_name || '',
            })),
            assignedOwnerId: data.assignedToId ?? null,
            assignedOwnerName: initialOwnerName,
            assignedOwnerRole: data.assignedToId != null ? initialAssignmentRole : null,
            assignmentRole: initialAssignmentRole,
            fetchedCreatedByName: '',
            isAssigningOwner: false,
            personalForm: buildPersonalFormFromContact(data),
            academicTrack: nextTrack,
            entryType: fromAdmissionEntryType(data.admissionEntryType),
            academicForm: nextAcademic,
            admissionForm: nextAdmission,
            resultPending: Boolean(data.resultPending),
            counsellingStatus: matchOption(
                COUNSELLING_STATUS_OPTIONS,
                data.counsellingStatus,
                null as any
            ),
            admissionStage: toOption(
                data.admissionStageId,
                data.admissionStage || data.statusBadge
            ),
            counsellingNotes:
                (data.counsellingRemark && data.counsellingRemark !== '-'
                    ? data.counsellingRemark
                    : '') || '',
            postFollowUp: Boolean(data.counsellingFollowUpDate),
            counsellingFollowUpDate: parseDob(data.counsellingFollowUpDate),
            counsellingFollowUpTime:
                to24HourTime(String(data.counsellingFollowUpTime || '')) || '',
            isSavingCounsellingEval: false,
            callbackDate: parseDob(data.nextFollowUpDate),
            callbackTime: to24HourTime(String(data.nextFollowUpTime || '')) || '',
            isSavingCallback: false,
            isSavingFollowUpCompleted: false,
            showReschedule: false,
            apptDate: null,
            apptTime: '',
            sessionMode: SESSION_MODE_OPTIONS[0],
            counsellor: null,
            apptStatus: APPOINTMENT_STATUS_OPTIONS[0],
            showApptEditor: false,
            upcomingAppointment: data.upcomingCounsellingAppointment
                ? mapCounsellingAppointment(data.upcomingCounsellingAppointment, 0)
                : null,
            editPersonal: false,
            editAcademic: false,
            editAdmission: false,
            editReference: false,
            showUploadDocForm: false,
            uploadFile: null,
            docNote: '',
            docType: DOCUMENT_OPTIONS[0],
            streamOptions: [],
            streamPage: 1,
            streamHasNext: null,
            degreeLevelOptions: [],
            degreeLevelPage: 1,
            degreeLevelHasNext: null,
            courseOptions: [],
            coursePage: 1,
            courseHasNext: null,
        });
        if (open) {
            loadAdmissionDropdowns(
                nextAdmission.institution?.value ?? null,
                nextAdmission.interestStream?.value ?? null,
                nextAdmission.degreeLevel?.value ?? null,
                nextAdmission.course?.value ?? null,
                nextAdmission
            );
            loadStageHistory(data.id);
            if (resolveLoggedInCrmRole().includes('admin')) {
                loadTelecallerList();
                loadCounsellorList();
            }
            if (String(siblingContactIdRef.current ?? '') !== String(data.id ?? '')) {
                siblingContactIdRef.current = data.id ?? null;
                siblingApprovedRef.current = false;
                setState({
                    matchedContacts: [],
                    siblingApproved: false,
                    resolvedContactId: /^\d+$/.test(String(data.id ?? '')) ? data.id : null,
                });
            }
            if (data.id != null && data.id !== '') {
                const seedMatches = normalizeMatchedContacts(
                    data.matchedContacts || (contact as any)?.matchedContacts
                );
                if (seedMatches.length) {
                    siblingApprovedRef.current = true;
                    setState({ matchedContacts: seedMatches, siblingApproved: true });
                }
                Models.contacts
                    .details(data.id)
                    .then((res: any) => {
                        const d = res?.data ?? res;
                        const name = extractCreatedByName(d);
                        const matches = normalizeMatchedContacts(
                            d?.matchedContacts || d?.matched_contacts
                        );
                        if (matches.length) siblingApprovedRef.current = true;
                        const numericId = d?.id;
                        setState({
                            ...(name ? { fetchedCreatedByName: name } : {}),
                            ...(matches.length
                                ? { matchedContacts: matches, siblingApproved: true }
                                : {}),
                            ...(numericId != null && /^\d+$/.test(String(numericId))
                                ? { resolvedContactId: numericId }
                                : {}),
                        });
                    })
                    .catch(() => { });
            } else {
                setState({ matchedContacts: [], siblingApproved: false, resolvedContactId: null });
            }
        }
        // Do not clear callFollowUpItems / timelineItems here — they are loaded by
        // their own APIs and would disappear after reschedule / contact refresh.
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
        data.nextFollowUpTime,
        data.remarks,
        data.counsellingStatus,
        data.nextAction,
        data.remarks,
        data.counsellingRemark,
        data.counsellingFollowUpDate,
        data.counsellingFollowUpTime,
        data.referredByStaffName,
        data.referralReason,
        data.upcomingCounsellingAppointment?.id,
        data.admissionStageId,
        data.educationLevel,
        data.admissionEntryType,
    ]);

    useEffect(() => {
        if (!open) return;
        const nextCountry = rematchOption(state.personalForm.country, state.countryOptions);
        const nextState = rematchOption(state.personalForm.state, state.stateOptions);
        const nextDistrict = rematchOption(state.personalForm.district, state.districtOptions);
        const nextCity = rematchOption(state.personalForm.city, state.cityOptions);
        const admissionForm = state.admissionForm;
        const nextStage = rematchOption(state.admissionStage, state.stageOptions);
        const matchedQualification = rematchOption(
            state.academicForm.qualification,
            state.qualificationOptions
        );
        const nextQualification = qualificationClearedRef.current
            ? matchedQualification
            : resolveQualificationSelection(
                  state.academicTrack,
                  matchedQualification,
                  state.qualificationOptions
              );
        const nextMajorGroup = rematchOption(state.academicForm.majorGroup, state.majorGroupOptions);
        setState({
            personalForm: {
                ...state.personalForm,
                country: nextCountry,
                state: nextState,
                district: nextDistrict,
                city: nextCity,
            },
            admissionStage: nextStage || state.admissionStage,
            academicForm: {
                ...state.academicForm,
                qualification: nextQualification,
                majorGroup: nextMajorGroup,
            },
            admissionForm: {
                ...admissionForm,
                institution: rematchOption(admissionForm.institution, state.institutionOptions),
                interestStream: rematchOption(admissionForm.interestStream, state.streamOptions),
                degreeLevel: rematchOption(admissionForm.degreeLevel, state.degreeLevelOptions),
                course: rematchOption(admissionForm.course, state.courseOptions),
                schoolType: rematchOption(admissionForm.schoolType, state.schoolTypeOptions),
                leadSource: rematchOption(admissionForm.leadSource, state.leadSourceOptions),
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        open,
        state.countryOptions,
        state.stateOptions,
        state.districtOptions,
        state.cityOptions,
        state.institutionOptions,
        state.streamOptions,
        state.degreeLevelOptions,
        state.courseOptions,
        state.leadSourceOptions,
        state.qualificationOptions,
        state.majorGroupOptions,
        state.schoolTypeOptions,
        state.stageOptions,
    ]);

    useEffect(() => {
        if (!open) return;
        setState({
            activeTab: initialTab,
            editPersonal: false,
            editAcademic: false,
            editAdmission: false,
            editReference: false,
            showUpdateStage: false,
            contactUpdatedPendingStage: false,
            showCallUpdate: false,
            showReschedule: false,
            showApptEditor: false,
            counsellingNotes: '',
            postFollowUp: false,
            counsellingFollowUpDate: null,
            counsellingFollowUpTime: '',
            isSavingCounsellingEval: false,
            waTemplate: null,
            waTemplateSearch: '',
            waTemplateAttachmentType: TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
            waTemplatesLoading: false,
            showWaTemplatesPopover: false,
            waPendingAttachment: '',
            waPendingAttachmentFile: null,
            waMessage: '',
            waMessages: [],
            waLoading: false,
            waMessagesLoaded: false,
            waSending: false,
            whatsappTemplates: [],
            emailMessages: [],
            emailLoading: false,
            emailSending: false,
            emailPage: 1,
            emailPageSize: 10,
            emailTotal: 0,
            emailTemplates: [],
            emailTemplate: null,
            composeAttachments: [],
            expandedEmailId: null,
            showComposeEmail: false,
            showMissingEmailInput: false,
            missingEmailInput: '',
            missingEmailError: '',
            missingEmailSaving: false,
            savedContactEmail: '',
            savedContactEmailId: null,
            composeSubject: '',
            composeBody: '',
            showUploadDocForm: false,
            uploadFile: null,
            docNote: '',
            docType: DOCUMENT_OPTIONS[0],
            isUploadingDoc: false,
            isDeletingDocId: null,
        });
        // useSetState recreates its setter, so including it would rerun this reset effect continuously.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, initialTab]);

    useEffect(() => {
        pendingEmailSiblingRef.current = false;
        setState({
            showMissingEmailInput: false,
            missingEmailInput: '',
            missingEmailError: '',
            missingEmailSaving: false,
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [contact?.id]);

    useEffect(() => {
        if (open) {
            loadEmailTemplates();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const debouncedWaTemplateSearch = useDebounce(state.waTemplateSearch, 300);
    const effectiveWaTemplateSearch = state.waTemplateSearch.trim()
        ? String(debouncedWaTemplateSearch || '').trim()
        : '';

    useEffect(() => {
        if (!open || state.activeTab !== 'whatsapp') return;
        const attachmentType = String(state.waTemplateAttachmentType?.value || '').trim();
        loadWhatsAppTemplates(effectiveWaTemplateSearch, attachmentType);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, state.activeTab, effectiveWaTemplateSearch, state.waTemplateAttachmentType?.value]);

    useEffect(() => {
        if (!open || state.activeTab !== 'whatsapp') return;
        loadWhatsAppMessages(data.id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, state.activeTab, data.id]);

    useEffect(() => {
        if (!open) return;
        setState({ emailPage: 1, emailTotal: 0, emailMessages: [], waMessages: [], waMessagesLoaded: false });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.id]);

    const [waNowMs, setWaNowMs] = useState(() => Date.now());
    useEffect(() => {
        const timer = window.setInterval(() => setWaNowMs(Date.now()), 60_000);
        return () => window.clearInterval(timer);
    }, []);

    const waTemplateWindowNotice = useMemo(() => {
        if (!state.waMessagesLoaded || state.waLoading) return null;
        const msgs = state.waMessages || [];
        if (msgs.length === 0) {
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

        const lastIncomingDate = parseWaMessageDate(lastIncomingMsg.timestamp, lastIncomingMsg.when);
        const lastMsg = msgs[msgs.length - 1];
        const lastDate = parseWaMessageDate(lastMsg?.timestamp, lastMsg?.when);
        const referenceDate = lastIncomingDate || lastDate;
        if (!referenceDate) return null;

        if (waNowMs - referenceDate.getTime() >= TWENTY_FOUR_HOURS_MS) {
            const lastLabel =
                lastIncomingMsg.when ||
                lastMsg?.when ||
                formatWaChatTime(referenceDate.toISOString());
            return {
                reason: 'expired' as const,
                text: `24 hours have passed since the last message (${lastLabel}). You can only send a template right now until a student reply message is received.`,
            };
        }
        return null;
    }, [state.waMessages, state.waMessagesLoaded, state.waLoading, waNowMs]);

    const isWaTemplateOnlyMode = Boolean(waTemplateWindowNotice);

    useEffect(() => {
        if (!open || state.activeTab !== 'emails') return;
        loadContactEmails(data.id, state.emailPage, state.emailPageSize);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, state.activeTab, data.id, state.emailPage, state.emailPageSize]);

    // Smooth scroll to latest when WhatsApp tab is open and messages update
    useEffect(() => {
        if (!open || state.activeTab !== 'whatsapp' || state.waLoading) return;
        if (!state.waMessages.length) return;
        const t = window.setTimeout(() => scrollWaToLatest('smooth'), 50);
        return () => window.clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, state.activeTab, state.waLoading, state.waMessages.length]);

    const loadCountryList = async () => {
        try {
            setState({ countryLoading: true });
            const res: any = await Models.masters.country_list(null, { pagination: false });
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                countryOptions: opts,
                countryPage: 1,
                countryHasNext: hasNext,
                countryLoading: false,
            });
        } catch (error) {
            setState({ countryLoading: false });
            console.log('loadCountryList error:', error);
        }
    };

    const loadMoreCountryList = async () => {
        if (!state.countryHasNext || state.countryLoading) return;
        try {
            setState({ countryLoading: true });
            const nextPage = (state.countryPage || 1) + 1;
            const res: any = await Models.masters.country_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                countryOptions: [...state.countryOptions, ...opts],
                countryPage: nextPage,
                countryHasNext: hasNext,
                countryLoading: false,
            });
        } catch (error) {
            setState({ countryLoading: false });
            console.log('loadMoreCountryList error:', error);
        }
    };

    const loadStateList = async (countryId?: string | number | null) => {
        try {
            setState({ stateLoading: true });
            const body: Record<string, any> = { pagination: false };
            if (countryId) body.countryId = countryId;
            const res: any = await Models.masters.state_list(null, body);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stateOptions: opts,
                statePage: 1,
                stateHasNext: hasNext,
                stateLoading: false,
            });
        } catch (error) {
            setState({ stateLoading: false });
            console.log('loadStateList error:', error);
        }
    };

    const loadMoreStateList = async () => {
        if (!state.stateHasNext || state.stateLoading) return;
        try {
            setState({ stateLoading: true });
            const nextPage = (state.statePage || 1) + 1;
            const countryId = state.personalForm.country?.value ?? null;
            const body = countryId ? { countryId } : undefined;
            const res: any = await Models.masters.state_list(nextPage, body);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stateOptions: [...state.stateOptions, ...opts],
                statePage: nextPage,
                stateHasNext: hasNext,
                stateLoading: false,
            });
        } catch (error) {
            setState({ stateLoading: false });
            console.log('loadMoreStateList error:', error);
        }
    };

    const loadDistrictList = async (
        stateId?: string | number | null,
        countryId?: string | number | null
    ) => {
        try {
            setState({ districtLoading: true });
            const body: Record<string, any> = {};
            if (countryId) body.countryId = countryId;
            if (stateId) body.stateId = stateId;
            const res: any = await Models.masters.district_list(
                1,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                districtOptions: opts,
                districtPage: 1,
                districtHasNext: hasNext,
                districtLoading: false,
            });
        } catch (error) {
            setState({ districtLoading: false });
            console.log('loadDistrictList error:', error);
        }
    };

    const loadMoreDistrictList = async () => {
        if (!state.districtHasNext || state.districtLoading) return;
        try {
            setState({ districtLoading: true });
            const nextPage = (state.districtPage || 1) + 1;
            const body: Record<string, any> = {};
            if (state.personalForm.country?.value) body.countryId = state.personalForm.country.value;
            if (state.personalForm.state?.value) body.stateId = state.personalForm.state.value;
            const res: any = await Models.masters.district_list(
                nextPage,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                districtOptions: [...state.districtOptions, ...opts],
                districtPage: nextPage,
                districtHasNext: hasNext,
                districtLoading: false,
            });
        } catch (error) {
            setState({ districtLoading: false });
            console.log('loadMoreDistrictList error:', error);
        }
    };

    const loadCityList = async (
        districtId?: string | number | null,
        stateId?: string | number | null,
        countryId?: string | number | null
    ) => {
        try {
            setState({ cityLoading: true });
            const body: Record<string, any> = {};
            if (countryId) body.countryId = countryId;
            if (stateId) body.stateId = stateId;
            if (districtId) body.districtId = districtId;
            const res: any = await Models.masters.city_list(
                1,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ cityOptions: opts, cityPage: 1, cityHasNext: hasNext, cityLoading: false });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadCityList error:', error);
        }
    };

    const loadMoreCityList = async () => {
        if (!state.cityHasNext || state.cityLoading) return;
        try {
            setState({ cityLoading: true });
            const nextPage = (state.cityPage || 1) + 1;
            const body: Record<string, any> = {};
            if (state.personalForm.country?.value) body.countryId = state.personalForm.country.value;
            if (state.personalForm.state?.value) body.stateId = state.personalForm.state.value;
            if (state.personalForm.district?.value) body.districtId = state.personalForm.district.value;
            const res: any = await Models.masters.city_list(
                nextPage,
                Object.keys(body).length ? body : undefined
            );
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                cityOptions: [...state.cityOptions, ...opts],
                cityPage: nextPage,
                cityHasNext: hasNext,
                cityLoading: false,
            });
        } catch (error) {
            setState({ cityLoading: false });
            console.log('loadMoreCityList error:', error);
        }
    };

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
            console.log('loadInstitutionList error:', error);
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
            console.log('loadMoreInstitutionList error:', error);
        }
    };

    const loadStreamList = async (institutionId?: string | number | null) => {
        if (!institutionId) {
            setState({
                streamOptions: [],
                streamPage: 1,
                streamHasNext: null,
                streamLoading: false,
                degreeLevelOptions: [],
                degreeLevelPage: 1,
                degreeLevelHasNext: null,
                courseOptions: [],
                coursePage: 1,
                courseHasNext: null,
            });
            return;
        }
        try {
            setState({ streamLoading: true });
            const res: any = await Models.masters.stream_list(1, { institution_id: institutionId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                streamOptions: opts,
                streamPage: 1,
                streamHasNext: hasNext,
                streamLoading: false,
            });
        } catch (error) {
            setState({ streamOptions: [], streamLoading: false });
            console.error('loadStreamList error:', error);
        }
    };

    const loadMoreStreamList = async () => {
        if (!state.streamHasNext || state.streamLoading) return;
        const institutionId = state.admissionForm?.institution?.value;
        if (!institutionId) return;
        try {
            setState({ streamLoading: true });
            const nextPage = (state.streamPage || 1) + 1;
            const res: any = await Models.masters.stream_list(nextPage, { institution_id: institutionId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                streamOptions: [...state.streamOptions, ...opts],
                streamPage: nextPage,
                streamHasNext: hasNext,
                streamLoading: false,
            });
        } catch (error) {
            setState({ streamLoading: false });
            console.error('loadMoreStreamList error:', error);
        }
    };

    const loadDegreeLevelList = async (streamId?: string | number | null) => {
        if (!streamId) {
            setState({
                degreeLevelOptions: [],
                degreeLevelPage: 1,
                degreeLevelHasNext: null,
                degreeLevelLoading: false,
                courseOptions: [],
                coursePage: 1,
                courseHasNext: null,
            });
            return;
        }
        try {
            setState({ degreeLevelLoading: true });
            const res: any = await Models.masters.degree_level_list(1, { stream_id: streamId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                degreeLevelOptions: opts,
                degreeLevelPage: 1,
                degreeLevelHasNext: hasNext,
                degreeLevelLoading: false,
            });
        } catch (error) {
            setState({ degreeLevelOptions: [], degreeLevelLoading: false });
            console.error('loadDegreeLevelList error:', error);
        }
    };

    const loadMoreDegreeLevelList = async () => {
        if (!state.degreeLevelHasNext || state.degreeLevelLoading) return;
        const streamId = state.admissionForm?.interestStream?.value;
        if (!streamId) return;
        try {
            setState({ degreeLevelLoading: true });
            const nextPage = (state.degreeLevelPage || 1) + 1;
            const res: any = await Models.masters.degree_level_list(nextPage, { stream_id: streamId });
            const list = res?.data ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                degreeLevelOptions: [...state.degreeLevelOptions, ...opts],
                degreeLevelPage: nextPage,
                degreeLevelHasNext: hasNext,
                degreeLevelLoading: false,
            });
        } catch (error) {
            setState({ degreeLevelLoading: false });
            console.error('loadMoreDegreeLevelList error:', error);
        }
    };

    const loadCourseList = async (
        institutionId?: string | number | null,
        streamId?: string | number | null,
        degreeLevelId?: string | number | null
    ) => {
        if (!institutionId) {
            setState({ courseOptions: [], coursePage: 1, courseHasNext: null, courseLoading: false });
            return;
        }
        try {
            setState({ courseLoading: true });
            const body: Record<string, any> = { institution_id: institutionId };
            if (streamId) body.stream_id = streamId;
            if (degreeLevelId) body.degree_level_id = degreeLevelId;
            const res: any = await Models.masters.course_list(1, body);
            const list = res?.data ?? [];
            const opts = mapCourseOptions(list);
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({ courseOptions: opts, coursePage: 1, courseHasNext: hasNext, courseLoading: false });
        } catch (error) {
            setState({ courseOptions: [], courseLoading: false });
            console.log('loadCourseList error:', error);
        }
    };

    const loadMoreCourseList = async () => {
        if (!state.courseHasNext || state.courseLoading) return;
        const institutionId = state.admissionForm?.institution?.value;
        if (!institutionId) return;
        try {
            setState({ courseLoading: true });
            const nextPage = (state.coursePage || 1) + 1;
            const body: Record<string, any> = { institution_id: institutionId };
            if (state.admissionForm?.interestStream?.value) {
                body.stream_id = state.admissionForm.interestStream.value;
            }
            if (state.admissionForm?.degreeLevel?.value) {
                body.degree_level_id = state.admissionForm.degreeLevel.value;
            }
            const res: any = await Models.masters.course_list(nextPage, body);
            const list = res?.data ?? [];
            const opts = mapCourseOptions(list);
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                courseOptions: [...state.courseOptions, ...opts],
                coursePage: nextPage,
                courseHasNext: hasNext,
                courseLoading: false,
            });
        } catch (error) {
            setState({ courseLoading: false });
            console.log('loadMoreCourseList error:', error);
        }
    };

    const hydrateAdmissionFromCourse = async (
        courseId?: string | number | null,
        institutionId?: string | number | null,
        baseForm?: typeof state.admissionForm | null
    ) => {
        const form = baseForm || state.admissionForm;
        if (!courseId || !institutionId) {
            if (institutionId) {
                await loadCourseList(
                    institutionId,
                    form?.interestStream?.value,
                    form?.degreeLevel?.value
                );
            }
            return;
        }
        try {
            const res: any = await Models.masters.course_details(courseId);
            const item = res?.data ?? res;
            const streamOpt = extractStreamOption(item) || form?.interestStream || null;
            const degreeOpt = extractDegreeLevelOption(item) || form?.degreeLevel || null;
            setState({
                admissionForm: {
                    ...form,
                    interestStream: streamOpt,
                    degreeLevel: degreeOpt,
                },
            });
            await loadStreamList(institutionId);
            if (streamOpt?.value) {
                await loadDegreeLevelList(streamOpt.value);
            }
            await loadCourseList(institutionId, streamOpt?.value, degreeOpt?.value);
        } catch (error) {
            console.error('hydrateAdmissionFromCourse error:', error);
            await loadStreamList(institutionId);
            if (form?.interestStream?.value) {
                await loadDegreeLevelList(form.interestStream.value);
            }
            await loadCourseList(
                institutionId,
                form?.interestStream?.value,
                form?.degreeLevel?.value
            );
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
            console.log('loadLeadSourceList error:', error);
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
            console.log('loadMoreLeadSourceList error:', error);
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

    const loadSchoolTypeList = async () => {
        try {
            setState({ schoolTypeLoading: true });
            const res: any = await Models.masters.school_type_list(1, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                schoolTypeOptions: opts,
                schoolTypePage: 1,
                schoolTypeHasNext: hasNext,
                schoolTypeLoading: false,
            });
        } catch (error) {
            setState({ schoolTypeOptions: [], schoolTypeLoading: false });
            console.log('loadSchoolTypeList error:', error);
        }
    };

    const loadMoreSchoolTypeList = async () => {
        if (!state.schoolTypeHasNext || state.schoolTypeLoading) return;
        try {
            setState({ schoolTypeLoading: true });
            const nextPage = (state.schoolTypePage || 1) + 1;
            const res: any = await Models.masters.school_type_list(nextPage, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                schoolTypeOptions: [...state.schoolTypeOptions, ...opts],
                schoolTypePage: nextPage,
                schoolTypeHasNext: hasNext,
                schoolTypeLoading: false,
            });
        } catch (error) {
            setState({ schoolTypeLoading: false });
            console.log('loadMoreSchoolTypeList error:', error);
        }
    };

    const loadMajorGroupList = async () => {
        try {
            setState({ majorGroupLoading: true });
            const res: any = await Models.masters.parent_group_list(1, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                majorGroupOptions: opts,
                majorGroupPage: 1,
                majorGroupHasNext: hasNext,
                majorGroupLoading: false,
            });
        } catch (error) {
            setState({ majorGroupOptions: [], majorGroupLoading: false });
            console.log('loadMajorGroupList error:', error);
        }
    };

    const loadMoreMajorGroupList = async () => {
        if (!state.majorGroupHasNext || state.majorGroupLoading) return;
        try {
            setState({ majorGroupLoading: true });
            const nextPage = (state.majorGroupPage || 1) + 1;
            const res: any = await Models.masters.parent_group_list(nextPage, { active: true });
            const raw = res?.data ?? res?.results ?? [];
            const list = Array.isArray(raw) ? raw : Array.isArray(raw?.results) ? raw.results : [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                majorGroupOptions: [...state.majorGroupOptions, ...opts],
                majorGroupPage: nextPage,
                majorGroupHasNext: hasNext,
                majorGroupLoading: false,
            });
        } catch (error) {
            setState({ majorGroupLoading: false });
            console.log('loadMoreMajorGroupList error:', error);
        }
    };

    const loadQualificationList = async () => {
        try {
            setState({ qualificationLoading: true });
            const res: any = await Models.masters.qualification_list(1, { pagination: false });
            const list = res?.data ?? [];
            const opts = mapQualificationOptions(list);
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                qualificationOptions: opts,
                qualificationPage: 1,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.log('loadQualificationList error:', error);
        }
    };

    const loadMoreQualificationList = async () => {
        if (!state.qualificationHasNext || state.qualificationLoading) return;
        try {
            setState({ qualificationLoading: true });
            const nextPage = (state.qualificationPage || 1) + 1;
            const res: any = await Models.masters.qualification_list(nextPage, { pagination: false });
            const list = res?.data ?? [];
            const opts = mapQualificationOptions(list);
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                qualificationOptions: [...state.qualificationOptions, ...opts],
                qualificationPage: nextPage,
                qualificationHasNext: hasNext,
                qualificationLoading: false,
            });
        } catch (error) {
            setState({ qualificationLoading: false });
            console.log('loadMoreQualificationList error:', error);
        }
    };

    const loadAdmissionDropdowns = async (
        institutionId?: string | number | null,
        streamId?: string | number | null,
        degreeLevelId?: string | number | null,
        courseId?: string | number | null,
        baseForm?: typeof state.admissionForm | null
    ) => {
        loadInstitutionList();
        loadSchoolTypeList();
        loadLeadSourceList();
        loadQualificationList();
        if (!institutionId) {
            setState({
                streamOptions: [],
                streamPage: 1,
                streamHasNext: null,
                degreeLevelOptions: [],
                degreeLevelPage: 1,
                degreeLevelHasNext: null,
                courseOptions: [],
                coursePage: 1,
                courseHasNext: null,
            });
            return;
        }
        if (courseId && (!streamId || !degreeLevelId)) {
            await hydrateAdmissionFromCourse(courseId, institutionId, baseForm);
            return;
        }
        await loadStreamList(institutionId);
        if (streamId) {
            await loadDegreeLevelList(streamId);
        }
        if (streamId || degreeLevelId) {
            await loadCourseList(institutionId, streamId, degreeLevelId);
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
            console.log('stage_histories error:', error);
            setState({ stageHistory: [], stageHistoryLoading: false });
        }
    };

    const loadWhatsAppTemplates = async (search = '', attachmentType = '') => {
        try {
            setState({ waTemplatesLoading: true });
            const res: any = await Models.whatsapp.template_list(1, search, attachmentType);
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(list) ? list : [])
                .filter((item: any) => String(item?.watiStatus || '').trim().toUpperCase() !== 'DELETED')
                .map((item: any): ContactWaTemplate | null => {
                    const value = item?.id ?? item?.code ?? item?.name ?? item?.templateName;
                    const name = String(
                        item?.name ||
                        item?.watiTemplateName ||
                        item?.templateName ||
                        item?.label ||
                        item?.code ||
                        ''
                    ).trim();
                    const title = String(item?.title || item?.defaultHeading || item?.heading || '').trim();
                    const label = name || title || '';
                    if (value == null || !label) return null;
                    const watiStatus = String(item?.watiStatus || item?.status || '').toUpperCase();
                    const approved =
                        item?.approved === true ||
                        watiStatus === 'APPROVED' ||
                        item?.active === true;
                    const attachmentUrl = String(item?.attachmentUrl || item?.attachment_url || '').trim();
                    const attachmentName = String(item?.attachmentName || item?.attachment || '').trim();
                    const headerType = String(item?.headerType || item?.header_type || '').trim().toLowerCase();
                    const tplAttachmentType = String(
                        item?.attachmentType || item?.attachment_type || headerType || ''
                    )
                        .trim()
                        .toLowerCase();

                    return {
                        id: String(value),
                        value,
                        label,
                        category: String(item?.category || item?.watiStatus || item?.status || 'Approved'),
                        tag: item?.purpose || item?.tag || item?.trigger_stage || item?.triggerStage || undefined,
                        description:
                            item?.purpose || item?.description
                                ? String(item.purpose || item.description)
                                : undefined,
                        defaultHeading: title || undefined,
                        body: String(
                            item?.body ||
                            item?.content ||
                            item?.message ||
                            item?.text ||
                            item?.description ||
                            ''
                        ).trim(),
                        headerType: headerType || undefined,
                        hasAttachment: Boolean(item?.hasAttachment ?? (attachmentUrl || attachmentName)),
                        attachmentType: tplAttachmentType || undefined,
                        attachmentName: attachmentName || undefined,
                        attachmentUrl: attachmentUrl || undefined,
                        language: item?.language ? String(item.language) : undefined,
                        approved,
                    };
                })
                .filter((item): item is ContactWaTemplate => item !== null);
            const approvedOnly = mapped.filter((t) => t.approved !== false);
            setState({
                whatsappTemplates: approvedOnly.length > 0 ? approvedOnly : mapped,
                waTemplatesLoading: false,
            });
        } catch (error) {
            console.log('whatsapp.template_list error:', error);
            setState({ whatsappTemplates: [], waTemplatesLoading: false });
        }
    };

    const handleApplyWaTemplate = (tpl: ContactWaTemplate) => {
        setState({
            waTemplate: tpl,
            waPendingAttachment: '',
            waPendingAttachmentFile: null,
            showWaTemplatesPopover: false,
        });
    };

    const handleClearWaTemplate = () => {
        setState({
            waTemplate: null,
            waTemplateSearch: '',
            waTemplateAttachmentType: TEMPLATE_ATTACHMENT_FILTER_OPTIONS[0],
            showWaTemplatesPopover: true,
        });
    };

    const handleWaAttachmentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setState({
            waPendingAttachment: file.name,
            waPendingAttachmentFile: file,
            waTemplate: null,
        });
        e.target.value = '';
    };

    const loadWhatsAppMessages = async (contactId?: string | number | null) => {
        if (contactId == null || contactId === '') {
            setState({ waMessages: [], waLoading: false, waMessagesLoaded: true });
            return;
        }
        try {
            setState({ waLoading: true });
            const res: any = await Models.whatsapp.message_list(contactId);
            const sorted = sortWaMessages(extractWaMessageList(res));
            setState({
                waMessages: sorted.map(mapWaApiMessage),
                waLoading: false,
                waMessagesLoaded: true,
            });
            // Mark thread read (same as apps/chat)
            Models.whatsapp.read_msg(contactId).catch(() => null);
            requestAnimationFrame(() => scrollWaToLatest('smooth'));
        } catch (error) {
            console.log('whatsapp.message_list error:', error);
            setState({ waMessages: [], waLoading: false, waMessagesLoaded: true });
        }
    };

    const handleSendWhatsAppMessage = async () => {
        const contactId = Number(data.id);
        if (!Number.isFinite(contactId)) {
            Failure('Invalid contact selected.');
            return;
        }
        const canSendFreeText = !isWaTemplateOnlyMode;
        const trimmed = canSendFreeText ? String(state.waMessage || '').trim() : '';
        const attachmentFile = canSendFreeText ? (state.waPendingAttachmentFile as File | null) : null;
        const attachmentName = canSendFreeText
            ? String(state.waPendingAttachment || attachmentFile?.name || '').trim()
            : '';
        const templateRaw = String(state.waTemplate?.body || '').trim();
        const templateId = Number(state.waTemplate?.value);
        const hasTemplate =
            state.waTemplate != null && Number.isFinite(templateId) && !attachmentFile;
        const hasText = canSendFreeText && Boolean(trimmed);
        if (!hasTemplate && !hasText && !attachmentFile) return;

        const staffName = data.owner && data.owner !== '-' ? data.owner : 'Staff';
        const templateBody = fillWaPlaceholders(
            templateRaw || String(state.waTemplate?.label || '').trim(),
            data.studentName
        );
        const textBody = fillWaPlaceholders(trimmed, data.studentName);
        const fileLabel = attachmentName || attachmentFile?.name || '';

        try {
            setState({ waSending: true });
            const nowIso = new Date().toISOString();
            const nowLabel = formatWaChatTime(nowIso) || 'Just now';
            const sentMessages: WaChatMessage[] = [];

            if (attachmentFile) {
                const messageText = textBody || `Shared file: ${fileLabel}`;
                const formData = new FormData();
                formData.append('contactId', String(contactId));
                formData.append('messageType', 'document');
                formData.append('text', messageText);
                formData.append('attachmentName', fileLabel);
                formData.append('file', attachmentFile);
                formData.append('isBot', 'false');
                formData.append('assigneeEmail', 'subbu@karpagam.com');
                await Models.whatsapp.send_msg(formData);
                sentMessages.push({
                    id: `wa-out-doc-${Date.now()}`,
                    text: messageText,
                    by: staffName,
                    when: nowLabel,
                    timestamp: nowIso,
                    messageType: 'document',
                    attachmentName: fileLabel || undefined,
                    direction: 'outgoing',
                });
            } else {
                if (hasTemplate) {
                    await Models.whatsapp.send_msg({
                        contactId,
                        messageType: 'template',
                        text: templateBody,
                        templateId,
                        isBot: false,
                        assigneeEmail: 'subbu@karpagam.com',
                    });
                    sentMessages.push({
                        id: `wa-out-tpl-${Date.now()}`,
                        text: templateBody || String(state.waTemplate?.label || 'Template'),
                        by: staffName,
                        when: nowLabel,
                        timestamp: nowIso,
                        messageType: 'template',
                        direction: 'outgoing',
                    });
                }
                if (hasText) {
                    await Models.whatsapp.send_msg({
                        contactId,
                        messageType: 'text',
                        text: textBody,
                        isBot: false,
                        assigneeEmail: 'subbu@karpagam.com',
                    });
                    sentMessages.push({
                        id: `wa-out-txt-${Date.now()}`,
                        text: textBody,
                        by: staffName,
                        when: nowLabel,
                        timestamp: nowIso,
                        messageType: 'text',
                        direction: 'outgoing',
                    });
                }
            }

            setState({
                waMessages: [...state.waMessages, ...sentMessages],
                waMessage: '',
                waTemplate: null,
                waPendingAttachment: '',
                waPendingAttachmentFile: null,
                showWaTemplatesPopover: false,
                waSending: false,
            });
            Success('Message sent.');
            requestAnimationFrame(() => scrollWaToLatest('smooth'));
            loadWhatsAppMessages(contactId);
        } catch (error) {
            console.log('whatsapp.send_msg error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to send WhatsApp message.');
            setState({ waSending: false });
        }
    };

    const loadEmailTemplates = async () => {
        try {
            const res: any = await Models.email.email_templates(1, 50, '');
            const list = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const templates = (Array.isArray(list) ? list : [])
                .map((item: any): ContactEmailTemplate | null => {
                    const value = item?.id ?? item?.name;
                    const label = item?.name || item?.title || item?.label;
                    if (value == null || !label) return null;
                    const rawBody = String(item?.body || '');
                    return {
                        value,
                        label: String(label),
                        subject: cleanContactEmailSubject(item?.subject),
                        body: stripEmailHtml(rawBody),
                        bodyHtml: hasContactEmailHtmlTags(rawBody) ? rawBody : plainEmailToHtml(rawBody),
                    };
                })
                .filter((item): item is ContactEmailTemplate => item !== null);
            setState({ emailTemplates: templates });
        } catch (error) {
            console.log('email.email_templates error:', error);
            setState({ emailTemplates: [] });
        }
    };

    const loadContactEmails = async (
        contactId?: string | number | null,
        page = state.emailPage,
        pageSize = state.emailPageSize
    ) => {
        if (contactId == null || contactId === '') {
            setState({ emailMessages: [], emailLoading: false, emailTotal: 0 });
            return;
        }
        try {
            setState({ emailLoading: true });
            const res: any = await Models.email.email_list(
                null,
                page,
                pageSize,
                '',
                'all',
                null,
                null,
                contactId
            );
            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const meta = res?.meta || {};
            const contactKey = String(contactId);
            const contactEmail = String(data.email || '')
                .trim()
                .toLowerCase();
            const list = Array.isArray(rawList) ? rawList : [];
            // Prefer API contactId filter; only fall back to email match when contactId missing on items
            const filtered = list.filter((item: any) => {
                const itemContact = String(item?.contactId ?? item?.contact_id ?? '');
                if (itemContact) return itemContact === contactKey;
                if (!contactEmail) return true;
                const to = String(item?.toEmail || '').trim().toLowerCase();
                const from = String(item?.fromEmail || '').trim().toLowerCase();
                return to === contactEmail || from === contactEmail;
            });
            const mapped = filtered
                .map(mapApiContactEmail)
                .sort((a, b) => b.sortTs - a.sortTs);
            const total = Number(meta.total ?? meta.count ?? mapped.length) || 0;
            // If current page is empty but total says earlier pages exist, snap back
            if (mapped.length === 0 && total > 0 && page > 1) {
                setState({ emailPage: 1, emailLoading: false });
                return;
            }
            setState({
                emailMessages: mapped,
                emailTotal: total,
                emailLoading: false,
            });
        } catch (error) {
            console.log('email.email_list error:', error);
            setState({ emailMessages: [], emailTotal: 0, emailLoading: false });
        }
    };

    const openComposeOrMissingEmail = () => {
        if (!hasContactEmail) {
            setState({
                activeTab: 'emails',
                showComposeEmail: false,
                showMissingEmailInput: true,
            });
            return;
        }
        setState({
            activeTab: 'emails',
            showComposeEmail: true,
            showMissingEmailInput: false,
        });
    };

    const toggleComposeEmail = () => {
        if (!hasContactEmail) {
            setState({
                showComposeEmail: false,
                showMissingEmailInput: !state.showMissingEmailInput,
                missingEmailError: '',
            });
            return;
        }
        setState({
            showComposeEmail: !state.showComposeEmail,
            showMissingEmailInput: false,
        });
    };

    const finishMissingEmailUpdate = async (savedEmail: string, approvedSibling = false) => {
        pendingEmailSiblingRef.current = false;
        const contactId = data.id;
        setState({
            savedContactEmail: savedEmail,
            savedContactEmailId: contactId ?? null,
            showMissingEmailInput: false,
            missingEmailInput: '',
            missingEmailError: '',
            missingEmailSaving: false,
            showComposeEmail: true,
            siblingConflict: null,
            siblingApproving: false,
            contactUpdatedPendingStage: true,
            ...(approvedSibling ? { siblingApproved: true } : {}),
            personalForm: {
                ...state.personalForm,
                email: savedEmail,
            },
        });
        if (approvedSibling) siblingApprovedRef.current = true;
        Success('Email updated successfully. Continuing to send email.');
        refreshSidebarRelatedData(contactId);
        if (contactId != null && contactId !== '') {
            try {
                await Promise.resolve(onContactUpdated?.(contactId));
            } catch (refreshError) {
                console.log('refresh after email update error:', refreshError);
            }
        }
    };

    const saveMissingEmail = async (approveSibling = false) => {
        const nextEmail = String(state.missingEmailInput || '').trim();
        if (!nextEmail) {
            setState({ missingEmailError: 'Please enter an email address' });
            return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
            setState({ missingEmailError: 'Enter a valid email address' });
            return;
        }

        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        const skipSiblingPrompt = approveSibling || alreadyLinkedAsSibling();
        try {
            if (approveSibling) setState({ siblingApproving: true });
            else setState({ missingEmailSaving: true });
            setState({ missingEmailError: '' });
            try {
                await Models.contacts.update(
                    {
                        email: nextEmail,
                        ...(skipSiblingPrompt ? { approveSibling: true } : {}),
                    },
                    contactId
                );
            } catch (updateError: any) {
                const sibling = parseSiblingConflict(updateError);
                if (sibling && skipSiblingPrompt && !approveSibling) {
                    await Models.contacts.update(
                        { email: nextEmail, approveSibling: true },
                        contactId
                    );
                } else {
                    throw updateError;
                }
            }
            await finishMissingEmailUpdate(nextEmail, approveSibling);
        } catch (updateError: any) {
            const sibling = parseSiblingConflict(updateError);
            if (sibling && !skipSiblingPrompt) {
                pendingEmailSiblingRef.current = true;
                setState({
                    siblingConflict: sibling,
                    siblingApproving: false,
                    missingEmailSaving: false,
                });
                return;
            }
            const message =
                typeof updateError === 'string'
                    ? updateError
                    : updateError?.message || updateError?.error || 'Failed to update email';
            setState({ missingEmailError: message });
            Failure(message);
        } finally {
            setState({ missingEmailSaving: false, siblingApproving: false });
        }
    };

    const clearEmailCompose = () => {
        setState({
            emailTemplate: null,
            composeSubject: '',
            composeBody: '',
            composeAttachments: [],
            showComposeEmail: false,
        });
        if (emailAttachmentInputRef.current) emailAttachmentInputRef.current.value = '';
    };

    const handleSelectEmailTemplate = (o: Option | null) => {
        if (!o) {
            setState({ emailTemplate: null, composeSubject: '', composeBody: '' });
            return;
        }
        const next = state.emailTemplates.find((t) => String(t.value) === String(o.value));
        if (!next) {
            setState({ emailTemplate: null });
            return;
        }
        const filledSubject = cleanContactEmailSubject(applyContactEmailVars(next.subject, data));
        const filledBody = plainEmailToHtml(applyContactEmailVars(next.bodyHtml || next.body, data));
        setState({
            emailTemplate: next,
            composeSubject: filledSubject,
            composeBody: filledBody,
            showComposeEmail: true,
        });
    };

    const handleAttachEmailFiles = (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        const current = state.composeAttachments || [];
        const next: ContactComposeAttachment[] = [...current];
        let skipped = 0;

        for (const file of Array.from(fileList)) {
            if (next.length >= CONTACT_EMAIL_MAX_ATTACHMENTS) {
                skipped += 1;
                continue;
            }
            if (file.size > CONTACT_EMAIL_MAX_ATTACHMENT_BYTES) {
                Failure(`"${file.name}" exceeds 10 MB limit.`);
                continue;
            }
            const alreadyAdded = next.some(
                (a) => a.name === file.name && a.size === file.size && a.type === file.type
            );
            if (alreadyAdded) continue;
            next.push({
                id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                file,
                name: file.name,
                size: file.size,
                type: file.type || 'application/octet-stream',
            });
        }

        setState({ composeAttachments: next, showComposeEmail: true });
        if (emailAttachmentInputRef.current) emailAttachmentInputRef.current.value = '';
        if (skipped > 0) {
            Failure(`Maximum ${CONTACT_EMAIL_MAX_ATTACHMENTS} attachments allowed.`);
        }
    };

    const handleRemoveEmailAttachment = (id: string) => {
        setState({
            composeAttachments: (state.composeAttachments || []).filter((a) => a.id !== id),
        });
    };

    const handleSendContactEmail = async () => {
        const contactId = Number(data.id);
        if (!Number.isFinite(contactId)) {
            Failure('Invalid contact selected.');
            return;
        }
        const toEmail = String(data.email || '').trim();
        if (!toEmail) {
            Failure('Recipient email is required.');
            return;
        }
        const subject = cleanContactEmailSubject(state.composeSubject);
        const bodyHtml = String(state.composeBody || '');
        if (!subject) {
            Failure('Email subject is required.');
            return;
        }
        if (isEmptyContactEmailHtml(bodyHtml)) {
            Failure('Message body is required.');
            return;
        }

        const templateId = Number(state.emailTemplate?.value);
        const hasTemplate = state.emailTemplate != null && Number.isFinite(templateId) && templateId > 0;
        const files = (state.composeAttachments || []).map((a) => a.file);
        const attachmentCount = files.length;
        const wasOnFirstPage = state.emailPage === 1;

        try {
            setState({ emailSending: true });
            const payload: Record<string, any> = {
                contactId,
                toEmail,
                subject: subject || '(No Subject)',
                body: bodyHtml,
                isHtml: true,
            };
            if (hasTemplate) {
                payload.templateId = templateId;
            } else {
                payload.templateName = 'Custom Email';
            }

            await Models.email.send_email(payload, attachmentCount > 0 ? files : undefined);

            setState({
                emailTemplate: null,
                composeSubject: '',
                composeBody: '',
                composeAttachments: [],
                showComposeEmail: false,
                emailSending: false,
                emailPage: 1,
            });
            if (emailAttachmentInputRef.current) emailAttachmentInputRef.current.value = '';
            Success(
                attachmentCount > 0
                    ? `Email sent to ${toEmail} with ${attachmentCount} attachment${attachmentCount > 1 ? 's' : ''}`
                    : `Email sent to ${toEmail}`
            );
            // If already on page 1, effect won't re-run — refresh explicitly
            if (wasOnFirstPage) {
                loadContactEmails(contactId, 1, state.emailPageSize);
            }
        } catch (error) {
            console.log('email.send_email error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to send email.');
            setState({ emailSending: false });
        }
    };

    const loadCallSessions = async (contactId?: string | number | null) => {
        if (contactId == null || contactId === '') {
            setState({ callFollowUpItems: [], callFollowUpLoading: false });
            return;
        }
        try {
            setState({ callFollowUpLoading: true });
            const res: any = await Models.contacts.call_sessions(contactId, { pagination: false });
            setState({
                callFollowUpItems: mapCallSessionsList(res),
                callFollowUpLoading: false,
            });
        } catch (error) {
            console.log('call_sessions error:', error);
            setState({ callFollowUpItems: [], callFollowUpLoading: false });
        }
    };

    const loadCounsellingHistories = async (contactId?: string | number | null) => {
        const requestId = ++counsellingHistoryRequestRef.current;
        if (contactId == null || contactId === '') {
            counsellingHistoryContactIdRef.current = null;
            setState({ counsellingHistoryItems: [], counsellingHistoryLoading: false });
            return;
        }
        const isSameContact =
            String(counsellingHistoryContactIdRef.current ?? '') === String(contactId);
        counsellingHistoryContactIdRef.current = contactId;
        try {
            setState({
                counsellingHistoryLoading: true,
                ...(isSameContact ? {} : { counsellingHistoryItems: [] }),
            });
            const res: any = await Models.contacts.counselling_histories(contactId, {
                pagination: false,
            });
            if (requestId !== counsellingHistoryRequestRef.current) return;
            setState({
                counsellingHistoryItems: mapCounsellingHistoriesList(res),
                counsellingHistoryLoading: false,
            });
        } catch (error) {
            if (requestId !== counsellingHistoryRequestRef.current) return;
            console.log('counselling_histories error:', error);
            setState({ counsellingHistoryItems: [], counsellingHistoryLoading: false });
        }
    };

    const loadStudentActivities = async (contactId?: string | number | null) => {
        if (contactId == null || contactId === '') {
            setState({ timelineItems: [], timelineLoading: false });
            return;
        }
        try {
            setState({ timelineLoading: true });
            const res: any = await Models.contacts.student_activities_list(contactId, {
                pagination: false,
            });
            setState({
                timelineItems: mapStudentActivitiesList(res),
                timelineLoading: false,
            });
        } catch (error) {
            console.log('student_activities_list error:', error);
            setState({ timelineItems: [], timelineLoading: false });
        }
    };

    const loadStageList = async () => {
        try {
            setState({ stageLoading: true });
            const res: any = await Models.masters.stage_list(1);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            const current =
                state.admissionStage ||
                toOption(data.admissionStageId, data.admissionStage || data.statusBadge);
            const matched = rematchOption(current, opts) || current;
            setState({
                stageOptions: opts,
                stagePage: 1,
                stageHasNext: hasNext,
                stageLoading: false,
                admissionStage: matched,
            });
        } catch (error) {
            setState({ stageLoading: false });
            console.log('loadStageList error:', error);
        }
    };

    const loadMoreStageList = async () => {
        if (!state.stageHasNext || state.stageLoading) return;
        try {
            setState({ stageLoading: true });
            const nextPage = (state.stagePage || 1) + 1;
            const res: any = await Models.masters.stage_list(nextPage);
            const list = res?.data ?? res?.results ?? [];
            const opts = Dropdown(list, 'name');
            const hasNext = res?.meta?.next ? res?.meta?.next : null;
            setState({
                stageOptions: [...state.stageOptions, ...opts],
                stagePage: nextPage,
                stageHasNext: hasNext,
                stageLoading: false,
            });
        } catch (error) {
            setState({ stageLoading: false });
            console.log('loadMoreStageList error:', error);
        }
    };

    const formatStaffLabel = (item: any) =>
        capitalizeFLetter(
            item?.name ||
            `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
            item?.username ||
            (item?.id != null ? `Staff #${item.id}` : '')
        );

    const loadTelecallerList = async () => {
        try {
            setState({ telecallerLoading: true });
            const res: any = await Models.user.userList(1, { role: 'telecaller' });
            const list = res?.data ?? res?.results ?? [];
            const opts = (Array.isArray(list) ? list : []).map((item: any) => ({
                value: item?.id,
                label: formatStaffLabel(item),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : res?.next || null;
            setState({
                telecallerOptions: opts,
                telecallerPage: 1,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.log('loadTelecallerList error:', error);
        }
    };

    const loadMoreTelecallerList = async () => {
        if (!state.telecallerHasNext || state.telecallerLoading) return;
        try {
            setState({ telecallerLoading: true });
            const nextPage = (state.telecallerPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: 'telecaller' });
            const list = res?.data ?? res?.results ?? [];
            const opts = (Array.isArray(list) ? list : []).map((item: any) => ({
                value: item?.id,
                label: formatStaffLabel(item),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : res?.next || null;
            setState({
                telecallerOptions: [...state.telecallerOptions, ...opts],
                telecallerPage: nextPage,
                telecallerHasNext: hasNext,
                telecallerLoading: false,
            });
        } catch (error) {
            setState({ telecallerLoading: false });
            console.log('loadMoreTelecallerList error:', error);
        }
    };

    const assignContactToStaff = async (
        staffId: string | number,
        staffName: string,
        role: 'telecaller' | 'counsellor'
    ) => {
        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }
        const numericContactId = Number(contactId);
        const normalizedContactId =
            Number.isFinite(numericContactId) && String(numericContactId) === String(contactId)
                ? numericContactId
                : contactId;
        const assigneeId =
            typeof staffId === 'string' && /^\d+$/.test(staffId) ? Number(staffId) : staffId;

        try {
            setState({ isAssigningOwner: true });
            await Models.contacts.assignBulk({
                contactIds: [normalizedContactId],
                assigneeId,
                note: '',
            });
            setState({
                isAssigningOwner: false,
                assignedOwnerId: staffId,
                assignedOwnerName: staffName,
                assignedOwnerRole: role,
                assignmentRole: role,
            });
            Success(`Assigned 1 contact to ${staffName}`);
            refreshSidebarRelatedData(contactId);
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ isAssigningOwner: false });
            Failure(error?.message || error?.error || 'Failed to assign contact');
        }
    };

    const requestAssignStaff = (
        staffId: string | number,
        staffName: string,
        role: 'telecaller' | 'counsellor'
    ) => {
        if (staffId == null || staffId === '') return;
        const currentOwnerId = state.assignedOwnerId ?? data.assignedToId ?? null;
        const currentOwnerLabel = String(
            state.assignedOwnerName || (data.owner && data.owner !== '-' ? data.owner : '')
        ).trim();
        if (
            state.assignedOwnerRole === role &&
            ((currentOwnerId != null && String(currentOwnerId) === String(staffId)) ||
                (currentOwnerLabel &&
                    currentOwnerLabel.toLowerCase() !== 'unassigned' &&
                    currentOwnerLabel.toLowerCase() === staffName.trim().toLowerCase()))
        ) {
            return;
        }

        const roleLabel = role === 'counsellor' ? 'counsellor' : 'telecaller';
        confirmAction({
            title: 'Confirm reassignment?',
            text: `Are you sure to assign ${staffName} as ${roleLabel}?`,
            confirmButtonText: 'Yes, assign',
            cancelButtonText: 'Cancel',
            onConfirm: () => assignContactToStaff(staffId, staffName, role),
        });
    };

    const SELECT_USER_OPTION: Option = { value: '__unassign__', label: 'Select User' };

    const unassignContactFromStaff = async () => {
        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }
        const numericContactId = Number(contactId);
        const normalizedContactId =
            Number.isFinite(numericContactId) && String(numericContactId) === String(contactId)
                ? numericContactId
                : contactId;

        try {
            setState({ isAssigningOwner: true });
            await Models.contacts.assignBulk({
                contactIds: [normalizedContactId],
                assigneeId: null,
                note: '',
            });
            setState({
                isAssigningOwner: false,
                assignedOwnerId: null,
                assignedOwnerName: 'Unassigned',
                assignedOwnerRole: null,
            });
            Success('Unassigned 1 contact');
            refreshSidebarRelatedData(contactId);
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ isAssigningOwner: false });
            Failure(error?.message || error?.error || 'Failed to unassign contact');
        }
    };

    const requestUnassignStaff = () => {
        const currentOwnerName = String(
            state.assignedOwnerName ||
                (data.owner && data.owner !== '-' ? data.owner : '') ||
                (data.assignedOwner && data.assignedOwner !== '-' ? data.assignedOwner : '')
        ).trim();
        const isAssigned =
            state.assignedOwnerId != null ||
            (Boolean(currentOwnerName) && currentOwnerName.toLowerCase() !== 'unassigned');
        if (!isAssigned) {
            return;
        }

        confirmAction({
            title: 'Confirm unassignment?',
            text: `Are you sure to unassign ${currentOwnerName || 'this user'} from this contact?`,
            confirmButtonText: 'Yes, unassign',
            cancelButtonText: 'Cancel',
            onConfirm: () => unassignContactFromStaff(),
        });
    };

    const loadCounsellorList = async () => {
        try {
            setState({ counsellorLoading: true });
            const res: any = await Models.user.userList(1, { role: 'counsellor' });
            const list = res?.data ?? res?.results ?? [];
            const opts = (list || []).map((item: any) => ({
                value: item?.id,
                label: capitalizeFLetter(
                    item?.name ||
                    `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
                    item?.username ||
                    `Staff #${item?.id}`
                ),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : res?.next || null;
            setState({
                counsellorOptions: opts,
                counsellorPage: 1,
                counsellorHasNext: hasNext,
                counsellorLoading: false,
            });
        } catch (error) {
            setState({ counsellorLoading: false });
            console.log('loadCounsellorList error:', error);
        }
    };

    const loadMoreCounsellorList = async () => {
        if (!state.counsellorHasNext || state.counsellorLoading) return;
        try {
            setState({ counsellorLoading: true });
            const nextPage = (state.counsellorPage || 1) + 1;
            const res: any = await Models.user.userList(nextPage, { role: 'counsellor' });
            const list = res?.data ?? res?.results ?? [];
            const opts = (list || []).map((item: any) => ({
                value: item?.id,
                label: capitalizeFLetter(
                    item?.name ||
                    `${item?.first_name || ''} ${item?.last_name || ''}`.trim() ||
                    item?.username ||
                    `Staff #${item?.id}`
                ),
            }));
            const hasNext = res?.meta?.next ? res?.meta?.next : res?.next || null;
            setState({
                counsellorOptions: [...state.counsellorOptions, ...opts],
                counsellorPage: nextPage,
                counsellorHasNext: hasNext,
                counsellorLoading: false,
            });
        } catch (error) {
            setState({ counsellorLoading: false });
            console.log('loadMoreCounsellorList error:', error);
        }
    };

    const applyUpcomingAppointmentToForm = (appt: CounsellingAppointment | null) => {
        if (!appt) {
            setState({
                upcomingAppointment: null,
                apptDate: null,
                apptTime: '',
                sessionMode: SESSION_MODE_OPTIONS[0],
                counsellor: null,
                apptStatus: APPOINTMENT_STATUS_OPTIONS[0],
            });
            return;
        }
        const mode =
            SESSION_MODE_OPTIONS.find(
                (o) =>
                    String(o.label).toLowerCase() === String(appt.mode).toLowerCase() ||
                    String(o.value).toLowerCase() === String(appt.mode).toLowerCase()
            ) || SESSION_MODE_OPTIONS[0];
        const status =
            APPOINTMENT_STATUS_OPTIONS.find(
                (o) =>
                    String(o.label).toLowerCase() === String(appt.status).toLowerCase() ||
                    String(o.value).toLowerCase() === String(appt.status).toLowerCase()
            ) || APPOINTMENT_STATUS_OPTIONS[0];
        const counsellor =
            appt.counsellorId != null
                ? toOption(appt.counsellorId, appt.counsellorLabel || String(appt.counsellorId))
                : appt.counsellorLabel
                    ? toOption(appt.counsellorLabel, appt.counsellorLabel)
                    : null;
        setState({
            upcomingAppointment: appt,
            apptDate: appt.rawDate,
            apptTime: to24HourTime(appt.time) || appt.time || '',
            sessionMode: mode,
            counsellor,
            apptStatus: status,
            counsellingNotes: appt.notes || state.counsellingNotes,
        });
    };

    const loadCounsellingAppointments = async (contactId?: string | number | null) => {
        if (contactId == null || contactId === '') {
            setState({
                counsellingAppointments: [],
                counsellingAppointmentsLoading: false,
                upcomingAppointment: null,
            });
            return;
        }
        const fromDetails = data.upcomingCounsellingAppointment
            ? mapCounsellingAppointment(data.upcomingCounsellingAppointment, 0)
            : null;
        try {
            setState({ counsellingAppointmentsLoading: true });
            const res: any = await Models.contacts.counselling_appointments_list(contactId, {
                pagination: false,
            });
            const list = mapCounsellingAppointmentsList(res);
            const upcoming =
                fromDetails ||
                list.find((item) => isUpcomingAppointment(item)) ||
                null;
            setState({
                counsellingAppointments: list,
                counsellingAppointmentsLoading: false,
                upcomingAppointment: upcoming,
            });
            if (upcoming) applyUpcomingAppointmentToForm(upcoming);
            else if (!state.showApptEditor) applyUpcomingAppointmentToForm(null);
        } catch (error) {
            console.log('counselling_appointments_list error:', error);
            setState({
                counsellingAppointments: [],
                counsellingAppointmentsLoading: false,
                upcomingAppointment: fromDetails,
            });
            if (fromDetails) applyUpcomingAppointmentToForm(fromDetails);
        }
    };

    const handleSaveCounsellingAppointment = async () => {
        if (data.id == null || data.id === '') {
            Failure('Contact id not found.');
            return;
        }
        const date = toYyyyMmDd(state.apptDate);
        const time = to12HourTime(state.apptTime);
        const mode = String(state.sessionMode?.label || state.sessionMode?.value || '').trim();
        const counsellorId = state.counsellor?.value;
        const status = String(state.apptStatus?.label || state.apptStatus?.value || 'Scheduled').trim();

        if (!date) {
            Failure('Please select appointment date.');
            return;
        }
        if (!time) {
            Failure('Please select appointment time.');
            return;
        }
        if (!mode) {
            Failure('Please select session mode.');
            return;
        }
        if (counsellorId == null || counsellorId === '') {
            Failure('Please select a counsellor.');
            return;
        }

        try {
            setState({ isSavingAppointment: true });
            await Models.contacts.counselling_appointments({
                contactId: data.id,
                date,
                time,
                mode,
                counsellorId,
                status: status || 'Scheduled',
                notes: state.counsellingNotes?.trim() || '',
            });
            setState({ isSavingAppointment: false, showApptEditor: false });
            Success(
                state.upcomingAppointment
                    ? 'Appointment updated successfully'
                    : 'Appointment added successfully'
            );
            await loadCounsellingAppointments(data.id);
            refreshSidebarRelatedData(data.id);
            if (onContactUpdated) {
                Promise.resolve(onContactUpdated(data.id)).catch(() => null);
            }
        } catch (error: any) {
            setState({ isSavingAppointment: false });
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to save appointment'
            );
        }
    };

    const refreshSidebarRelatedData = (targetId?: string | number | null) => {
        const contactId = targetId ?? contact?.id ?? data.id;
        if (contactId == null || contactId === '') return;
        setDetailRefreshKey((key) => key + 1);
        loadStageHistory(contactId);
        loadCallSessions(contactId);
        loadContactCallCount(contactId);
        loadStudentActivities(contactId);
        loadCounsellingHistories(contactId);
        loadCounsellingAppointments(contactId);
    };

    const prevActiveTabRef = useRef(state.activeTab);

    useEffect(() => {
        if (!open) {
            prevActiveTabRef.current = initialTab;
            return;
        }
        const contactId = contact?.id ?? data.id;
        if (contactId == null || contactId === '') return;
        loadCallSessions(contactId);
        loadStudentActivities(contactId);
        loadCounsellingHistories(contactId);
        loadCounsellingAppointments(contactId);
        loadCounsellorList();
        loadStageList();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, contact?.id, data.id]);

    useEffect(() => {
        if (!open) return;
        if (prevActiveTabRef.current === state.activeTab) return;
        prevActiveTabRef.current = state.activeTab;
        const contactId = contact?.id ?? data.id;
        if (contactId == null || contactId === '') return;
        if (state.activeTab === 'overview') {
            setDetailRefreshKey((key) => key + 1);
        } else if (state.activeTab === 'calls') {
            setDetailRefreshKey((key) => key + 1);
            loadCallSessions(contactId);
        } else if (state.activeTab === 'timeline') {
            loadStageHistory(contactId);
            loadStudentActivities(contactId);
        } else if (state.activeTab === 'counselling') {
            setDetailRefreshKey((key) => key + 1);
            loadCounsellingHistories(contactId);
            loadCounsellingAppointments(contactId);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, state.activeTab, contact?.id, data.id]);

    const startInlineEdit = (section: 'personal' | 'academic' | 'admission' | 'reference') => {
        if (section === 'personal') {
            const nextPersonal = buildPersonalFormFromContact(data);
            setState({
                editPersonal: true,
                editAcademic: false,
                editAdmission: false,
                editReference: false,
                personalForm: nextPersonal,
            });
            loadCountryList();
            loadStateList(nextPersonal.country?.value ?? null);
            loadDistrictList(nextPersonal.state?.value ?? null, nextPersonal.country?.value ?? null);
            loadCityList(
                nextPersonal.district?.value ?? null,
                nextPersonal.state?.value ?? null,
                nextPersonal.country?.value ?? null
            );
            return;
        }
        if (section === 'academic') {
            qualificationClearedRef.current = false;
            setState({
                editPersonal: false,
                editAcademic: true,
                editAdmission: false,
                editReference: false,
                academicForm: buildAcademicFormFromContact(data),
            });
            loadQualificationList();
            loadMajorGroupList();
            return;
        }
        if (section === 'admission') {
            const nextAdmission = buildAdmissionFormFromContact(data);
            const nextPersonal = buildPersonalFormFromContact(data);
            setState({
                editPersonal: false,
                editAcademic: false,
                editAdmission: true,
                editReference: false,
                personalForm: {
                    ...nextPersonal,
                    // Keep any in-progress personal edits if the user already typed a name/mobile
                    studentName:
                        resolveContactText(state.personalForm.studentName, nextPersonal.studentName) ||
                        nextPersonal.studentName,
                    mobile:
                        resolveContactText(state.personalForm.mobile, nextPersonal.mobile) ||
                        nextPersonal.mobile,
                    email:
                        resolveContactText(state.personalForm.email, nextPersonal.email) ||
                        nextPersonal.email,
                    parentMobile:
                        resolveContactText(state.personalForm.parentMobile, nextPersonal.parentMobile) ||
                        nextPersonal.parentMobile,
                },
                admissionForm: nextAdmission,
            });
            loadAdmissionDropdowns(
                nextAdmission.institution?.value ?? null,
                nextAdmission.interestStream?.value ?? null,
                nextAdmission.degreeLevel?.value ?? null,
                nextAdmission.course?.value ?? null,
                nextAdmission
            );
            return;
        }
        setState({
            editPersonal: false,
            editAcademic: false,
            editAdmission: false,
            editReference: true,
        });
    };

    const resolveContactText = (formValue: unknown, dataValue?: unknown) => {
        const fromForm = String(formValue ?? '').trim();
        if (fromForm && fromForm !== '-' && fromForm !== '—') return fromForm;
        const fromData = String(dataValue ?? '').trim();
        if (fromData && fromData !== '-' && fromData !== '—') return fromData;
        return '';
    };

    /** Use the current form value as entered. A cleared field stays empty so the update can clear it. */
    const formTextValue = (formValue: unknown) => {
        const fromForm = String(formValue ?? '').trim();
        if (!fromForm || fromForm === '-' || fromForm === '—' || fromForm === 'Not recorded') return '';
        return fromForm;
    };

    const formOptionValue = (option?: Option | null) => {
        const value = option?.value;
        if (value === null || value === undefined || value === '' || value === '-') return null;
        return value;
    };

    /** Same field mapping as AddStudentContactModal → all_contacts buildContactPayload */
    const buildUpdatePayload = (section?: 'personal' | 'academic' | 'admission') => {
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
        // Academic and admission saves do not edit personal details. If the personal
        // form has not kept the saved name or mobile, use the values already on the contact.
        const personalText = (formValue: unknown, dataValue?: unknown) =>
            section === 'personal'
                ? formTextValue(formValue)
                : resolveContactText(formValue, dataValue);
        const studentName = personalText(state.personalForm.studentName, data.studentName);
        const mobile = personalText(state.personalForm.mobile, data.mobile)
            .replace(/\D/g, '')
            .slice(0, 10);
        const email = formTextValue(state.personalForm.email);
        const parentName = formTextValue(state.personalForm.parentName);
        const parentMobile = formTextValue(state.personalForm.parentMobile)
            .replace(/\D/g, '')
            .slice(0, 10);
        const address = formTextValue(state.personalForm.address);
        const country = formOptionValue(state.personalForm.country);
        const stateValue = formOptionValue(state.personalForm.state);
        const district = formOptionValue(state.personalForm.district);
        const city = formOptionValue(state.personalForm.city);

        return {
            studentName,
            mobile,
            email,
            parentName,
            parentRelation: formOptionValue(state.personalForm.relation),
            parentMobile,
            country,
            state: stateValue,
            district,
            countryId: country,
            stateId: stateValue,
            districtId: district,
            city,
            gender: formOptionValue(state.personalForm.gender),
            dateOfBirth,
            address,
            educationLevel,
            ...buildAcademicContactFields({
                academicTrack: track,
                resultPending: state.resultPending,
                qualification: state.academicForm.qualification,
                includeEmptyQualification: contactHasSavedQualification({
                    ...data,
                    currentQualification:
                        data.currentQualification !== undefined
                            ? data.currentQualification
                            : contact?.currentQualification,
                }),
                schoolOrCollege: state.academicForm.school,
                boardOrUniversity: state.academicForm.board,
                streamOrDegree: state.academicForm.stream,
                majorGroupId: state.academicForm.majorGroup?.value ?? null,
                tenthPercentage: state.academicForm.marks10th,
                twelfthPercentage: state.academicForm.marks12th,
                passingYear: state.academicForm.batch,
                cutoffScore: state.academicForm.cutoffScore,
                degreeMarks: state.academicForm.degreeMarks,
                entranceScore: state.academicForm.entranceScore,
                admissionEntryType: state.entryType,
            }),
            schoolTypeId: formOptionValue(state.admissionForm.schoolType),
            interestedInstitution: formOptionValue(state.admissionForm.institution),
            interestedStreamId: formOptionValue(state.admissionForm.interestStream),
            degreeLevelId: formOptionValue(state.admissionForm.degreeLevel),
            interestedCourse: formOptionValue(state.admissionForm.course),
            enquirySource: formOptionValue(state.admissionForm.leadSource),
            applicationNumber: formTextValue(state.admissionForm.applicationNo),
            admissionNotes: formTextValue(state.admissionForm.notes),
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

    const pendingSiblingSectionRef = useRef<'personal' | 'academic' | 'admission' | null>(null);

    const alreadyLinkedAsSibling = () =>
        siblingApprovedRef.current ||
        state.matchedContacts.length > 0 ||
        normalizeMatchedContacts(data.matchedContacts).length > 0;

    const clearSiblingConflict = () => {
        pendingSiblingSectionRef.current = null;
        pendingEmailSiblingRef.current = false;
        setState({
            siblingConflict: null,
            siblingApproving: false,
            pendingSiblingSection: null,
        });
    };

    const applySectionSaveSuccess = (section: 'personal' | 'academic' | 'admission') => {
        pendingSiblingSectionRef.current = null;
        setState({
            isSavingSection: false,
            siblingConflict: null,
            siblingApproving: false,
            pendingSiblingSection: null,
            contactUpdatedPendingStage: true,
            editPersonal: section === 'personal' ? false : state.editPersonal,
            editAcademic: section === 'academic' ? false : state.editAcademic,
            editAdmission: section === 'admission' ? false : state.editAdmission,
        });
    };

    const saveSectionPayload = async (
        contactId: string | number,
        approveSibling: boolean,
        section: 'personal' | 'academic' | 'admission'
    ) => {
        const body = {
            ...buildUpdatePayload(section),
            ...(approveSibling ? { approveSibling: true } : {}),
        };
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
        return body;
    };

    const handleSaveSection = async (section: 'personal' | 'academic' | 'admission') => {
        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        try {
            setState({ isSavingSection: true });
            const skipSiblingPrompt = alreadyLinkedAsSibling();
            try {
                await saveSectionPayload(contactId, skipSiblingPrompt, section);
            } catch (error: any) {
                const sibling = parseSiblingConflict(error);
                if (sibling && skipSiblingPrompt) {
                    await saveSectionPayload(contactId, true, section);
                } else {
                    throw error;
                }
            }
            applySectionSaveSuccess(section);
            Success('Contact updated successfully');
            refreshSidebarRelatedData(contactId);
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ isSavingSection: false });
            if (error instanceof Yup.ValidationError) {
                Failure(error.inner?.[0]?.message || 'Please enter all required fields');
                return;
            }
            const sibling = parseSiblingConflict(error);
            if (sibling && !alreadyLinkedAsSibling()) {
                pendingSiblingSectionRef.current = section;
                setState({
                    siblingConflict: sibling,
                    pendingSiblingSection: section,
                    siblingApproving: false,
                });
                return;
            }
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to update contact'
            );
        }
    };

    const handleApproveSiblingUpdate = async () => {
        if (pendingEmailSiblingRef.current) {
            await saveMissingEmail(true);
            return;
        }
        const contactId = data.id;
        const section =
            pendingSiblingSectionRef.current || state.pendingSiblingSection || 'personal';
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        try {
            setState({ siblingApproving: true, isSavingSection: true });
            // Backend requires explicit approveSibling=true to proceed past sibling check.
            const body = {
                ...buildUpdatePayload(section),
                approveSibling: true,
            };
            await Models.contacts.update(body, contactId);
            const linked = normalizeMatchedContacts(
                state.siblingConflict?.matchedContacts ||
                    (state.siblingConflict?.matchedContact
                        ? [state.siblingConflict.matchedContact]
                        : [])
            );
            siblingApprovedRef.current = true;
            applySectionSaveSuccess(section);
            setState({
                siblingApproved: true,
                matchedContacts: linked.length ? linked : state.matchedContacts,
            });
            Success('Contact updated as sibling');
            refreshSidebarRelatedData(contactId);
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ siblingApproving: false, isSavingSection: false });
            const sibling = parseSiblingConflict(error);
            if (sibling && !alreadyLinkedAsSibling()) {
                pendingSiblingSectionRef.current = section;
                setState({
                    siblingConflict: sibling,
                    pendingSiblingSection: section,
                });
                return;
            }
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to approve sibling update'
            );
        }
    };

    const handleSaveCallbackSchedule = async () => {
        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        const next_follow_up_date = toYyyyMmDd(state.callbackDate);
        const next_follow_up_time = to12HourTime(state.callbackTime);
        if (!next_follow_up_date) {
            Failure('Please select callback date.');
            return;
        }
        if (!next_follow_up_time) {
            Failure('Please select callback time.');
            return;
        }

        try {
            setState({ isSavingCallback: true });
            await Models.contacts.update(
                {
                    next_follow_up_date,
                    next_follow_up_time,
                    next_action_text: state.callbackNote?.trim() || '',
                    follow_up_status: 'Scheduled',
                },
                contactId
            );
            setState({
                isSavingCallback: false,
                contactUpdatedPendingStage: true,
                showReschedule: false,
                callbackNote: '',
            });
            Success('Callback schedule updated');
            refreshSidebarRelatedData(contactId);
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ isSavingCallback: false });
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to update callback schedule'
            );
        }
    };

    const isFollowUpCompleted =
        String(data.followUpStatus || '')
            .trim()
            .toLowerCase() === 'completed';

    const nextScheduledCallbackDate = String(data.nextFollowUpDate ?? '').trim();
    const hasNextScheduledCallback =
        nextScheduledCallbackDate !== '' &&
        nextScheduledCallbackDate !== '-' &&
        nextScheduledCallbackDate !== '—' &&
        nextScheduledCallbackDate !== '–';

    const handleFollowUpCompletedChange = async (checked: boolean) => {
        if (!checked || !hasNextScheduledCallback || isFollowUpCompleted || state.isSavingFollowUpCompleted) return;

        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        try {
            setState({ isSavingFollowUpCompleted: true });
            await Models.contacts.update(
                {
                    follow_up_status: 'Completed',
                    followUpStatus: 'Completed',
                },
                contactId
            );
            setState({
                isSavingFollowUpCompleted: false,
                contactUpdatedPendingStage: true,
            });
            Success('Follow-up marked as completed');
            refreshSidebarRelatedData(contactId);
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ isSavingFollowUpCompleted: false });
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to mark follow-up completed'
            );
        }
    };

    const handleSaveCounsellingEvaluation = async () => {
        const contactId = data.id;
        if (contactId == null || contactId === '') {
            Failure('Contact id not found.');
            return;
        }

        const counselling_status = String(
            state.counsellingStatus?.label || state.counsellingStatus?.value || ''
        ).trim();
        if (!counselling_status) {
            Failure('Please select counselling status.');
            return;
        }

        let counselling_followUpDate = '';
        let counselling_followUpTime = '';
        if (state.postFollowUp) {
            counselling_followUpDate = toYyyyMmDd(state.counsellingFollowUpDate);
            counselling_followUpTime = to12HourTime(state.counsellingFollowUpTime);
            if (!counselling_followUpDate) {
                Failure('Please select follow-up date.');
                return;
            }
            if (!counselling_followUpTime) {
                Failure('Please select follow-up time.');
                return;
            }
        }

        try {
            setState({ isSavingCounsellingEval: true });
            await Models.contacts.update(
                {
                    counselling_status,
                    counselling_remark: state.counsellingNotes?.trim() || '',
                    counselling_followUpDate,
                    counselling_followUpTime,
                },
                contactId
            );

            const resolvedStage =
                rematchOption(state.admissionStage, state.stageOptions) || state.admissionStage;
            const selectedStageId = resolvedStage?.value;
            const isNumericStageId =
                selectedStageId != null &&
                selectedStageId !== '' &&
                /^\d+$/.test(String(selectedStageId));
            const currentStageId = data.admissionStageId;
            const stageChanged =
                isNumericStageId &&
                (currentStageId == null || currentStageId === ''
                    ? String(resolvedStage?.label || '').toLowerCase() !==
                    String(data.admissionStage || data.statusBadge || '').toLowerCase()
                    : String(selectedStageId) !== String(currentStageId));

            if (state.admissionStage && !isNumericStageId && state.stageOptions.length) {
                Failure('Please reselect admission stage before updating.');
                setState({ isSavingCounsellingEval: false });
                return;
            }

            let stageUpdated = false;
            if (stageChanged && isNumericStageId) {
                await Models.contacts.update_stage(contactId, {
                    stageId: Number(selectedStageId),
                    targetStageId: Number(selectedStageId),
                    remarks: state.counsellingNotes?.trim() || null,
                });
                stageUpdated = true;
                setState({
                    currentStage: String(resolvedStage?.label || state.currentStage),
                    admissionStage: resolvedStage,
                });
                loadStageHistory(contactId);
            }

            setState({
                isSavingCounsellingEval: false,
                contactUpdatedPendingStage: stageUpdated
                    ? false
                    : true,
            });
            Success('Counselling evaluation saved');
            refreshSidebarRelatedData(contactId);
            await Promise.resolve(onContactUpdated?.(contactId));
        } catch (error: any) {
            setState({ isSavingCounsellingEval: false });
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to save counselling evaluation'
            );
        }
    };

    const handleCloseAttempt = () => {
        if (!state.contactUpdatedPendingStage) {
            onClose();
            return;
        }
        confirmAction({
            title: 'Do you want to update the stage?',
            text: 'Contact details were updated. You can update the admission stage now, or cancel to close.',
            confirmButtonText: 'Update stage',
            cancelButtonText: 'Cancel',
            onConfirm: () => setState({ showUpdateStage: true }),
            onCancel: () => {
                setState({ contactUpdatedPendingStage: false });
                onClose();
            },
        });
    };

    const statusBadgeClass = getStageBadgeClass(String(state.currentStage || ''));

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
            uploadedBy:
                item?.uploadedByName ||
                item?.uploaded_by_name ||
                item?.uploadedBy ||
                item?.uploaded_by ||
                '',
            uploadedByName: item?.uploadedByName || item?.uploaded_by_name || '',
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

    const handleAddTimelineNote = async () => {
        const trimmed = state.timelineNote.trim();
        if (!trimmed || state.timelineNoteSaving) return;
        if (data.id == null || data.id === '') {
            Failure('Contact id not found.');
            return;
        }

        try {
            setState({ timelineNoteSaving: true });
            await Models.contacts.student_activities({
                contactId: data.id,
                action: 'Internal Note',
                remarks: trimmed,
            });
            setState({
                timelineNoteSaving: false,
                timelineNote: '',
            });
            Success('Note added to timeline');
            await Promise.all([loadCallSessions(data.id), loadStudentActivities(data.id)]);
        } catch (error: any) {
            setState({ timelineNoteSaving: false });
            Failure(
                typeof error === 'string'
                    ? error
                    : error?.message || error?.error || 'Failed to add note'
            );
        }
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
                        body: `Uploaded ${mapped.type || mapped.docType} (${mapped.fileName})${mapped.notes ? ` — ${mapped.notes}` : ''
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
            refreshSidebarRelatedData(data.id);
            if (onContactUpdated) {
                Promise.resolve(onContactUpdated(data.id)).catch(() => null);
            }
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
                    refreshSidebarRelatedData(data.id);
                    if (onContactUpdated) {
                        Promise.resolve(onContactUpdated(data.id)).catch(() => null);
                    }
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

    if (!open) return null;

    const patchAcademic = (patch: Record<string, any>) =>
        setState({ academicForm: { ...state.academicForm, ...patch } });

    const changeQualification = (opt: Option | null) => {
        qualificationClearedRef.current = !opt;
        patchAcademic({ qualification: opt });
    };

    const selectAcademicTrack = (track: (typeof ACADEMIC_TRACKS)[number]) => {
        if (track === state.academicTrack) return;
        qualificationClearedRef.current = true;
        const qualification = null;
        setState({
            academicTrack: track,
            resultPending: false,
            entryType: 'regular',
            academicForm: {
                qualification,
                school: '',
                board: '',
                majorGroup: null,
                stream: '',
                marks10th: '',
                marks12th: '',
                cutoffScore: '',
                degreeMarks: '',
                entranceScore: '',
                batch: '',
            },
        });
    };

    const academicQualificationOptions = qualificationOptionsForTrack<Option>(
        state.academicTrack,
        state.qualificationOptions
    );

    const showSavedText = (value?: string) => {
        const text = String(value || '').trim();
        return Boolean(text && text !== '-' && text !== '—');
    };
    const savedEducation = String(data.educationLevel || '').toLowerCase();
    const savedQualificationName = String(data.qualification || '').trim();
    const savedQualificationOption = state.qualificationOptions.find(
        (option) =>
            (data.qualificationId !== null &&
                data.qualificationId !== undefined &&
                String(option.value) === String(data.qualificationId)) ||
            String(option.label || '').trim().toLowerCase() === savedQualificationName.toLowerCase()
    );
    const savedQualificationLevel = String(savedQualificationOption?.level || '').trim().toLowerCase();
    const savedQualificationIsTwelfth =
        isTwelfthQualificationOption({ label: savedQualificationName }) ||
        (savedQualificationLevel
            ? savedQualificationLevel.includes('hsc') ||
              savedQualificationLevel.includes('12th') ||
              savedQualificationLevel.includes('+2')
            : false);
    const savedIsDiploma =
        !savedQualificationIsTwelfth &&
        (savedEducation.includes('diploma') ||
            savedQualificationLevel.includes('diploma') ||
            savedQualificationName.toLowerCase().includes('diploma'));
    const savedIsUg =
        !savedQualificationIsTwelfth &&
        !savedIsDiploma &&
        (savedEducation.includes('pg') ||
            savedEducation.includes('post') ||
            savedQualificationLevel === 'ug' ||
            savedQualificationLevel === 'pg' ||
            savedQualificationLevel.includes('undergraduate') ||
            isUgDegreeQualificationName(savedQualificationName));

    const academicViewLabels = savedIsDiploma
        ? {
              qualification: 'Diploma Course',
              school: 'Diploma Institution / Polytechnic',
              board: 'Board (e.g. DOTE)',
              group: 'Stream / Branch',
              passingYear: 'Passing Year',
          }
        : savedIsUg
          ? {
                qualification: 'UG Qualification / Degree',
                school: 'UG Institution / College',
                board: 'University',
                group: 'Stream / Branch',
                passingYear: 'UG Passing Year',
            }
          : {
                qualification: 'Qualifying Board / Exam',
                school: 'School Name',
                board: 'Board',
                group: 'Group Name',
                passingYear: '12th Passing Year',
            };

    const pendingLabel =
        state.academicTrack === '12th Completed / UG Admission'
            ? '12th Result Pending'
            : state.academicTrack === 'UG Completed / PG Admission'
                ? 'UG Final Result Pending'
                : 'Diploma Result Pending';

    const drawerContent = (
        <div className="modal-drawer-backdrop" onClick={handleCloseAttempt}>
            <div
                className="flex h-full w-full max-w-6xl flex-col bg-white shadow-2xl dark:bg-[#0b1220]"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="shrink-0 border-b border-gray-200 bg-[#F5F7F8] px-5 py-4 dark:border-gray-800 dark:bg-[#0e1726]">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <h2 className="detail-contact-name">{data.studentName}</h2>
                                <span
                                    className={`inline-flex items-center rounded-md px-2.5 ${statusBadgeClass} !py-0.5 !text-[11px] font-semibold`}
                                >
                                    {state.currentStage}
                                </span>
                                {/* {!isTelecaller && (
                                    <span className="badge-stage-warning !py-0.5 !text-[11px]">Pending</span>
                                )} */}
                            </div>
                            <p className="text-[12px] leading-relaxed text-gray-600 dark:text-gray-400">
                                Record No. <span className="font-bold text-gray-900 dark:text-white">{data.recordNumber || '-'}</span>
                                {/* <span className="detail-meta-sep">·</span> */}
                                {/* {data.academicYear && data.academicYear !== '-'
                                    ? data.academicYear
                                    : getActiveAcademicYearLabel('-')}
                                <span className="detail-meta-sep">·</span>
                                Lead Source: <span className="font-bold text-gray-900 dark:text-white">{data.leadSource || '-'}</span>
                                <span className="detail-meta-sep">·</span>
                                Owner:{' '}*/}
                                {/* <span className="font-bold text-gray-900 dark:text-white">
                                    {extractCreatedByName(data) || state.fetchedCreatedByName || '-'}
                                </span>  */}
                            </p>
                        </div>
                        <button type="button" onClick={handleCloseAttempt} className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {data.nextAction && <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                        <p className="text-[13px] leading-snug text-gray-700 dark:text-gray-300">
                            <span className="font-semibold text-gray-900 dark:text-white">Next Action:</span>{' '}
                            {data.nextAction !== '-' ? data.nextAction : ''}
                        </p>
                    </div>
                    }

                    {/* Action buttons — telecaller: primary row only; admin: + owner / verify */}
                    <div className="mt-3 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" className="btn-modal-solid " onClick={() => setState({ showUpdateStage: true })}>
                                <LogIn className="!h-3.5 !w-3.5 !text-[#fff] !stroke-[#fff]" />
                                Update Stage
                            </button>
                            {/* <button
                                type="button"
                                className="btn-soft-green"
                                onClick={() => {
                                    setState({ activeTab: 'overview' });
                                    startInlineEdit('personal');
                                }}
                            >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Contact
                            </button> */}
                            <button
                                type="button"
                                className="btn-modal-outline !px-2.5 !py-1.5 border "
                                aria-label="WhatsApp Chat"
                                title="WhatsApp Chat"
                                onClick={() => setState({ activeTab: 'whatsapp' })}
                            >
                                <img src="/assets/Whatsapp.png" alt="" className="h-6 w-6 " />
                            </button>
                            <button
                                type="button"
                                className="btn-modal-outline !px-2.5 !py-1.5 !text-gray-900"
                                aria-label="Send Email"
                                title="Send Email"
                                onClick={openComposeOrMissingEmail}
                            >
                                <img src="/assets/Mail.png" alt="" className="h-6 w-6 " />
                            </button>
                            {state.matchedContacts.length > 0 && (
                                <button
                                    type="button"
                                    className="btn-modal-outline !text-gray-900"
                                    onClick={() =>
                                        setState({
                                            viewSiblingMatch: state.matchedContacts[0],
                                        })
                                    }
                                >
                                    <Users className="!h-3.5 !w-3.5 !text-[#125d3b] !stroke-[#125d3b]" />
                                    View sibling record
                                    {state.matchedContacts.length > 1
                                        ? ` (${state.matchedContacts.length})`
                                        : ''}
                                </button>
                            )}
                        </div>

                        {canAssignStaff && (() => {
                            const rawOwnerName =
                                state.assignedOwnerName ||
                                (data.owner && data.owner !== '-' ? data.owner : '') ||
                                (data.assignedOwner && data.assignedOwner !== '-'
                                    ? data.assignedOwner
                                    : '');
                            const hasAssignedOwner =
                                Boolean(rawOwnerName) &&
                                rawOwnerName.trim().toLowerCase() !== 'unassigned';
                            const staffOptions =
                                state.assignmentRole === 'counsellor'
                                    ? state.counsellorOptions
                                    : state.telecallerOptions;
                            const staffLoading =
                                state.assignmentRole === 'counsellor'
                                    ? state.counsellorLoading
                                    : state.telecallerLoading;
                            const loadMoreStaff =
                                state.assignmentRole === 'counsellor'
                                    ? loadMoreCounsellorList
                                    : loadMoreTelecallerList;
                            const roleMatches =
                                state.assignedOwnerRole == null ||
                                state.assignedOwnerRole === state.assignmentRole;
                            const ownerValue = !roleMatches
                                ? null
                                : (state.assignedOwnerId != null
                                      ? staffOptions.find(
                                            (o) =>
                                                String(o.value) === String(state.assignedOwnerId)
                                        )
                                      : null) ||
                                  (hasAssignedOwner
                                      ? staffOptions.find(
                                            (o) =>
                                                o.label.trim().toLowerCase() ===
                                                rawOwnerName.trim().toLowerCase()
                                        ) || {
                                            value: data.assignedToId ?? 'owner',
                                            label: rawOwnerName,
                                        }
                                      : null);
                            const currentRoleLabel =
                                state.assignedOwnerRole === 'counsellor'
                                    ? 'Counsellor'
                                    : state.assignedOwnerRole === 'telecaller'
                                      ? 'Telecaller'
                                      : null;

                            return (
                                <div className="flex flex-wrap items-center gap-2 rounded-md border border-[#c5d8cc] bg-white px-2.5 py-2 dark:border-gray-700 dark:bg-[#121e32]">
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                                        <Users className="h-3.5 w-3.5 text-dgreen" />
                                        Assign
                                    </span>
                                    <div className="inline-flex rounded-md bg-[#F3F6F4] p-0.5 dark:bg-[#0e1726]">
                                        <button
                                            type="button"
                                            disabled={state.isAssigningOwner}
                                            onClick={() => setState({ assignmentRole: 'telecaller' })}
                                            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[12px] font-semibold transition ${
                                                state.assignmentRole === 'telecaller'
                                                    ? 'bg-white text-dgreen shadow-sm dark:bg-[#1a3326]'
                                                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                                            }`}
                                        >
                                            <Headset className="h-3 w-3" />
                                            Telecaller
                                        </button>
                                        <button
                                            type="button"
                                            disabled={state.isAssigningOwner}
                                            onClick={() => setState({ assignmentRole: 'counsellor' })}
                                            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[12px] font-semibold transition ${
                                                state.assignmentRole === 'counsellor'
                                                    ? 'bg-white text-dgreen shadow-sm dark:bg-[#1a3326]'
                                                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
                                            }`}
                                        >
                                            <UserRound className="h-3 w-3" />
                                            Counsellor
                                        </button>
                                    </div>
                                    <div className="min-w-[160px] flex-1 basis-[160px]">
                                        <CustomSelect
                                            options={[SELECT_USER_OPTION, ...staffOptions]}
                                            value={ownerValue}
                                            onChange={(opt) => {
                                                if (!opt || opt.value === SELECT_USER_OPTION.value) {
                                                    requestUnassignStaff();
                                                    return;
                                                }
                                                if (opt.value != null) {
                                                    requestAssignStaff(
                                                        opt.value,
                                                        String(opt.label || ''),
                                                        state.assignmentRole
                                                    );
                                                }
                                            }}
                                            placeholder={
                                                state.assignmentRole === 'counsellor'
                                                    ? 'Select counsellor'
                                                    : 'Select telecaller'
                                            }
                                            isClearable={false}
                                            isSearchable={false}
                                            loading={staffLoading}
                                            disabled={state.isAssigningOwner}
                                            loadMore={loadMoreStaff}
                                        />
                                    </div>
                                    <span
                                        className={`inline-flex max-w-[180px] items-center gap-1 truncate rounded-md px-2 py-1 text-[12px] font-bold ${
                                            hasAssignedOwner
                                                ? 'bg-[#EAF5ED] text-dgreen ring-1 ring-[#246B45]/25'
                                                : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'
                                        }`}
                                        title={
                                            hasAssignedOwner
                                                ? `${currentRoleLabel ? `${currentRoleLabel}: ` : ''}${rawOwnerName}`
                                                : 'Unassigned'
                                        }
                                    >
                                        <UserRound className="h-3 w-3 shrink-0" />
                                        <span className="truncate">
                                            {hasAssignedOwner ? rawOwnerName : 'Unassigned'}
                                        </span>
                                    </span>
                                </div>
                            );
                        })()}
                    </div>
                </div>

                {/* Tabs — rounded pill style */}
                <div className="shrink-0 border-b border-gray-200 bg-white px-5 py-3 dark:border-gray-800 dark:bg-[#0b1220]">
                    <div className="contacts-category-tabs max-w-full overflow-x-auto">
                        {visibleTabs.map((tab) => {
                            const active = state.activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setState({ activeTab: tab.id })}
                                    className={`contacts-category-tab shrink-0 ${active ? 'is-active' : ''}`}
                                >
                                    <span>
                                        {tab.label}
                                        {'count' in tab && tab.count !== undefined ? ` (${tab.count})` : ''}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Body */}
                <div
                    className={`flex-1 px-5 py-4 ${state.activeTab === 'whatsapp'
                        ? 'flex min-h-0 flex-col overflow-hidden'
                        : 'overflow-y-auto'
                        }`}
                >
                    {state.activeTab === 'calls' ? (
                        <div className="space-y-5">
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Call Attempts</div>
                                    <div className="mt-1 text-[20px] font-bold leading-tight text-gray-900 dark:text-white">
                                        {callCountDetail &&
                                        String(callCountDetail.id) === String(contactDetailId ?? data.id ?? '')
                                            ? callCountDetail.count
                                            : 0}
                                    </div>
                                    {callCountDetail &&
                                        String(callCountDetail.id) === String(contactDetailId ?? data.id ?? '') &&
                                        callCountDetail.staffName && (
                                            <div className="mt-1 text-[11.5px] font-medium text-secondary">
                                                Last call by :{' '}
                                                <span className="font-semibold text-primary dark:text-white">
                                                    {callCountDetail.staffName}
                                                </span>
                                                {callCountDetail.staffRole
                                                    ? ` (${capitalizeFLetter(callCountDetail.staffRole)})`
                                                    : ''}
                                            </div>
                                        )}
                                </div>
                                {/* <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Successful Calls</div>
                                    <div className="mt-1 text-[20px] font-bold leading-tight text-dgreen">
                                        {data.callsConnected ?? 0}
                                    </div>
                                </div> */}
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Last Call Status</div>
                                    <div className="mt-1.5 text-[15px] font-bold leading-tight text-dgreen">
                                        {displayValue(data.lastOutcome, '')}
                                    </div>
                                </div>
                                <div className="detail-strip rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                    <div className="detail-field-label">Scheduled Follow-up Status</div>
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
                                                ? [
                                                    formatDisplayDate(data.nextFollowUpDate),
                                                    data.nextFollowUpTime || null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ')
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
                                        {data.remarks ? (
                                            <p className="detail-field-label mt-1">
                                                {data.owner && data.owner !== '-' ? (
                                                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                                                        {data.owner}:{' '}
                                                    </span>
                                                ) : null}
                                                {data.remarks}
                                            </p>
                                        ) : data.nextAction && data.nextAction !== '-' ? (
                                            <p className="detail-field-label mt-1">
                                                Next action: {data.nextAction}
                                            </p>
                                        ) : null}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            className="btn-modal-outline !text-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                                            disabled={!hasNextScheduledCallback}
                                            onClick={() => {
                                                if (!hasNextScheduledCallback) return;
                                                setState({
                                                    showReschedule: !state.showReschedule,
                                                    callbackDate: parseDob(data.nextFollowUpDate),
                                                    callbackTime:
                                                        to24HourTime(String(data.nextFollowUpTime || '')) ||
                                                        state.callbackTime,
                                                });
                                            }}
                                        >
                                            <CalendarClock className="!h-3.5 !w-3.5 !text-[#125d3b] !stroke-[#125d3b]" />
                                            Reschedule
                                        </button>
                                        <CheckboxInput
                                            className="flex items-center rounded-md border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-[#0e1726]"
                                            checked={isFollowUpCompleted}
                                            disabled={
                                                !hasNextScheduledCallback ||
                                                isFollowUpCompleted ||
                                                state.isSavingFollowUpCompleted
                                            }
                                            onChange={handleFollowUpCompletedChange}
                                            label={
                                                state.isSavingFollowUpCompleted
                                                    ? 'Saving…'
                                                    : 'Follow up completed'
                                            }
                                        />
                                    </div>
                                </div>

                                {state.showReschedule && hasNextScheduledCallback && (
                                    <div className="space-y-3 border-t border-gray-100 px-4 py-4 dark:border-gray-800">
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                            <div>
                                                <label className="field-label">
                                                    Date <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="date"
                                                    required
                                                    value={toYyyyMmDd(state.callbackDate)}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        const next = /^\d{4}-\d{2}-\d{2}$/.test(value)
                                                            ? new Date(`${value}T00:00:00`)
                                                            : null;
                                                        setState({
                                                            callbackDate:
                                                                next && !Number.isNaN(next.getTime())
                                                                    ? next
                                                                    : null,
                                                        });
                                                    }}
                                                    className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                                />
                                            </div>
                                            <TextInput
                                                title="Time"
                                                type="time"
                                                required
                                                value={state.callbackTime}
                                                onChange={(v: string) => setState({ callbackTime: v })}
                                            />
                                            <TextInput
                                                title="Callback Note"
                                                value={state.callbackNote}
                                                onChange={(v) => setState({ callbackNote: v })}
                                                placeholder="Optional reminder..."
                                            />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-3">
                                            <button
                                                type="button"
                                                className="btn-modal-solid"
                                                disabled={state.isSavingCallback}
                                                onClick={handleSaveCallbackSchedule}
                                            >
                                                {state.isSavingCallback ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    'Save Schedule'
                                                )}
                                            </button>
                                            <button
                                                type="button"
                                                className="text-[13px] font-semibold text-gray-600 hover:text-gray-900"
                                                disabled={state.isSavingCallback}
                                                onClick={() => setState({ showReschedule: false })}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2">
                                <h3 className="detail-section-title">
                                    Call &amp; Follow-up Summary (
                                    {state.callFollowUpLoading ? '…' : state.callFollowUpItems.length})
                                </h3>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {state.callFollowUpLoading ? (
                                        <div className="flex items-center gap-2 px-4 py-3.5 text-[13px] text-gray-500">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Loading call &amp; follow-up activities…
                                        </div>
                                    ) : state.callFollowUpItems.length === 0 ? (
                                        <p className="body-sub-text text-muted m-0 px-4 py-3.5">
                                            No call or follow-up activity recorded yet.
                                        </p>
                                    ) : (
                                        state.callFollowUpItems.map((item, idx) => (
                                            <div
                                                key={item.id}
                                                className={`px-4 py-3.5 ${idx > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                                                    }`}
                                            >
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                        <span className="detail-timeline-title !leading-snug">
                                                            {item.action || item.title || 'Call'}
                                                        </span>
                                                        {item.outcome ? (
                                                            <span
                                                                className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${resolveOutcomeBadgeClass(
                                                                    item.outcome
                                                                )}`}
                                                            >
                                                                Outcome: {item.outcome}
                                                            </span>
                                                        ) : null}
                                                        {item.status ? (
                                                            <span
                                                                className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize ${/missed/i.test(item.status)
                                                                    ? 'badge-soft-warning'
                                                                    : /ended|completed/i.test(item.status)
                                                                        ? 'badge-soft-green'
                                                                        : 'border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200'
                                                                    }`}
                                                            >
                                                                {item.status}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <span className="detail-field-label !mb-0 shrink-0 whitespace-nowrap font-mono text-[12px]">
                                                        {item.when || '—'}
                                                    </span>
                                                </div>

                                                <div className="mt-2.5">
                                                    <div className="detail-field-label">Remarks</div>
                                                    <p className="detail-timeline-body m-0 mt-0.5 leading-relaxed">
                                                        {item.remarks || item.body || 'No remarks recorded.'}
                                                    </p>
                                                </div>

                                                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-100 pt-2 dark:border-gray-800">
                                                    <span className="detail-field-label !mb-0">Staff</span>
                                                    <span className="text-[13px] font-semibold text-gray-800 dark:text-gray-100">
                                                        {item.staffName || item.by || '—'}
                                                    </span>
                                                    {item.duration ? (
                                                        <>
                                                            <span className="detail-field-label !mb-0">Duration</span>
                                                            <span className="text-[13px] font-medium text-gray-700 dark:text-gray-200">
                                                                {item.duration}
                                                            </span>
                                                        </>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : state.activeTab === 'timeline' ? (
                        <div className="space-y-5">
                            {/* <div className="detail-strip flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 px-4 py-3 dark:border-gray-700">
                                <p className="detail-banner-text">
                                    Activity Timeline for <span className="detail-meta-strong">{data.studentName}</span>
                                </p>
                                <span className="detail-banner-record">Record No. {data.recordNumber}</span>
                            </div> */}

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
                                    disabled={state.timelineNoteSaving || !state.timelineNote.trim()}
                                    onClick={handleAddTimelineNote}
                                >
                                    {state.timelineNoteSaving ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        'Add Note'
                                    )}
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
                                                className={`space-y-2.5 px-4 py-3.5 ${idx > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                                                    }`}
                                            >
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="detail-field-label !mb-0">Changed to</span>
                                                    <span
                                                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-semibold ${getStageBadgeClass(
                                                            stage.toStage
                                                        )}`}
                                                    >
                                                        {stage.toStage}
                                                    </span>
                                                    {stage.isCurrent && (
                                                        <span className="badge-soft-green !py-0.5 !text-[10.5px] font-semibold">
                                                            Current
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                                    <div>
                                                        <div className="detail-field-label">Previous stage</div>
                                                        <div className="detail-field-value">{stage.fromStage}</div>
                                                    </div>
                                                    <div>
                                                        <div className="detail-field-label">Changed on</div>
                                                        <div className="detail-field-value">{stage.displayTime}</div>
                                                    </div>
                                                    <div>
                                                        <div className="detail-field-label">Changed by</div>
                                                        <div className="detail-field-value">
                                                            {stage.changedByName}
                                                            {stage.changedByRole
                                                                ? ` (${stage.changedByRole})`
                                                                : ''}
                                                        </div>
                                                    </div>
                                                    {stage.summary ? (
                                                        <div>
                                                            <div className="detail-field-label">Remark</div>
                                                            <div className="detail-field-value">{stage.summary}</div>
                                                        </div>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="detail-section-title">Activity Summary</h3>
                                    {!state.timelineLoading && state.timelineItems.length > 0 ? (
                                        <span className="detail-field-label !mb-0">
                                            {state.timelineItems.length}{' '}
                                            {state.timelineItems.length === 1 ? 'entry' : 'entries'}
                                        </span>
                                    ) : null}
                                </div>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {state.timelineLoading ? (
                                        <div className="flex items-center gap-2 px-4 py-3.5 text-[13px] text-gray-500">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Loading activities…
                                        </div>
                                    ) : state.timelineItems.length === 0 ? (
                                        <p className="body-sub-text text-muted m-0 px-4 py-3.5">
                                            No activity recorded for this contact yet.
                                        </p>
                                    ) : (
                                        <div className="px-4 py-2">
                                            {state.timelineItems.map((item, idx) => {
                                                const actionLabel = item.action || item.title || 'Activity';
                                                const isNote = /note/i.test(actionLabel);
                                                const isCall = /call/i.test(actionLabel);
                                                const isFirst = idx === 0;
                                                const isLast = idx === state.timelineItems.length - 1;
                                                return (
                                                    <div key={item.id} className="flex gap-3">
                                                        <div className="relative flex w-4 shrink-0 flex-col items-center">
                                                            {!isFirst ? (
                                                                <div className="absolute left-1/2 top-0 h-5 w-px -translate-x-1/2 bg-[#d7e5dd] dark:bg-gray-700" />
                                                            ) : null}
                                                            {!isLast ? (
                                                                <div className="absolute bottom-0 left-1/2 top-5 w-px -translate-x-1/2 bg-[#d7e5dd] dark:bg-gray-700" />
                                                            ) : null}
                                                            <div
                                                                className={`relative z-[1] mt-5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 bg-white dark:bg-[#0e1726] ${isCall
                                                                    ? 'border-dgreen'
                                                                    : isNote
                                                                        ? 'border-[#b45309]'
                                                                        : 'border-gray-400'
                                                                    }`}
                                                            >
                                                                <span
                                                                    className={`h-1.5 w-1.5 rounded-full ${isCall
                                                                        ? 'bg-dgreen'
                                                                        : isNote
                                                                            ? 'bg-[#b45309]'
                                                                            : 'bg-gray-400'
                                                                        }`}
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="min-w-0 flex-1 py-2.5">
                                                            <div className="rounded-md border border-gray-100 bg-[#f8faf9] px-3.5 py-3 dark:border-gray-800 dark:bg-[#121a29]">
                                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                                        <span className="detail-timeline-title !leading-snug">
                                                                            {actionLabel}
                                                                        </span>
                                                                        {item.outcome ? (
                                                                            <span
                                                                                className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${resolveOutcomeBadgeClass(
                                                                                    item.outcome
                                                                                )}`}
                                                                            >
                                                                                Outcome: {item.outcome}
                                                                            </span>
                                                                        ) : null}
                                                                    </div>
                                                                    <span className="detail-field-label !mb-0 shrink-0 whitespace-nowrap font-mono text-[12px]">
                                                                        {item.when || '—'}
                                                                    </span>
                                                                </div>

                                                                <div className="mt-2.5">
                                                                    <div className="detail-field-label">Remarks</div>
                                                                    <p className="detail-timeline-body m-0 mt-0.5 leading-relaxed">
                                                                        {item.remarks ||
                                                                            item.body ||
                                                                            'No remarks recorded.'}
                                                                    </p>
                                                                </div>

                                                                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-100 pt-2 dark:border-gray-800">
                                                                    <span className="detail-field-label !mb-0">Staff</span>
                                                                    <span className="text-[13px] font-semibold text-gray-800 dark:text-gray-100">
                                                                        {item.staffName || item.by || '—'}
                                                                    </span>
                                                                    {item.staffRole ? (
                                                                        <span className="inline-flex rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[11px] font-medium capitalize text-gray-600 dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-300">
                                                                            {item.staffRole}
                                                                        </span>
                                                                    ) : null}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : state.activeTab === 'counselling' ? (
                        <div className="space-y-5">
                            <div className="space-y-2">
                                <h3 className="detail-section-title">Case Context Summary</h3>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    <div className="grid grid-cols-1 gap-x-8 gap-y-5 px-5 py-5 sm:grid-cols-3">
                                        <FieldView
                                            label="Academics"
                                            value={
                                                <>
                                                    {data.qualification && data.qualification !== '-'
                                                        ? data.qualification
                                                        : '-'}
                                                    {data.resultPending
                                                        ? ' (Result Pending)'
                                                        : data.resultMarks && data.resultMarks !== '-'
                                                            ? ` · ${data.resultMarks}`
                                                            : ''}
                                                </>
                                            }
                                        />
                                        <FieldView
                                            label="Parent Details"
                                            value={
                                                <>
                                                    {displayValue(data.parentName)}
                                                    {data.parentMobile && data.parentMobile !== '-'
                                                        ? ` · ${data.parentMobile}`
                                                        : ''}
                                                    {data.parentRelation && data.parentRelation !== '-'
                                                        ? ` (${data.parentRelation})`
                                                        : ''}
                                                </>
                                            }
                                        />
                                        <FieldView label="Email" value={displayValue(data.email)} />
                                        <FieldView
                                            label="Interest"
                                            valueClassName="text-dgreen"
                                            value={
                                                [
                                                    data.institution && data.institution !== '-'
                                                        ? data.institution
                                                        : null,
                                                    data.course && data.course !== '-' ? data.course : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ') || '-'
                                            }
                                        />
                                        <FieldView
                                            label="Admission Stage"
                                            value={
                                                <span
                                                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-semibold ${getStageBadgeClass(
                                                        String(
                                                            (state.currentStage && state.currentStage !== '-'
                                                                ? state.currentStage
                                                                : '') ||
                                                                data.admissionStage ||
                                                                data.statusBadge ||
                                                                ''
                                                        )
                                                    )}`}
                                                >
                                                    {displayValue(
                                                        (state.currentStage && state.currentStage !== '-'
                                                            ? state.currentStage
                                                            : '') ||
                                                            data.admissionStage ||
                                                            data.statusBadge
                                                    )}
                                                </span>
                                            }
                                        />
                                        <FieldView
                                            label="Counselling Status"
                                            value={
                                                displayValue(data.counsellingStatus) !== '-' ? (
                                                    <span
                                                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[12px] font-semibold ${
                                                            {
                                                                Pending:
                                                                    'bg-[#fef3c7] text-[#b45309] dark:bg-amber-950/40 dark:text-amber-300',
                                                                'In Progress':
                                                                    'bg-[#dbeafe] text-[#1d4ed8] dark:bg-blue-950/40 dark:text-blue-400',
                                                                Completed:
                                                                    'bg-[#d1fae5] text-[#047857] dark:bg-emerald-950/40 dark:text-emerald-400',
                                                            }[String(data.counsellingStatus)] ||
                                                            'bg-[#f3f4f6] text-[#4b5563] dark:bg-gray-800 dark:text-gray-300'
                                                        }`}
                                                    >
                                                        {displayValue(data.counsellingStatus)}
                                                    </span>
                                                ) : (
                                                    '-'
                                                )
                                            }
                                        />
                                        <FieldView
                                            label="Referred By"
                                            value={displayValue(data.referredByStaffName)}
                                        />
                                        {/* <FieldView
                                            label="Referral Reason"
                                            value={displayValue(data.referralReason)}
                                        /> */}
                                        <FieldView
                                            label="Counselling Remark"
                                            value={displayValue(data.counsellingRemark)}
                                        />
                                        {/* <FieldView
                                            label="Counselling Follow-up Call"
                                            value={
                                                [
                                                    data.counsellingFollowUpDate
                                                        ? formatDisplayDate(data.counsellingFollowUpDate)
                                                        : null,
                                                    data.counsellingFollowUpTime || null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(' · ') || '-'
                                            }
                                        /> */}
                                        <div className="sm:col-span-2">
                                            <FieldView
                                                label="Upcoming Appointment"
                                                value={
                                                    data.upcomingCounsellingAppointment
                                                        ? [
                                                            formatDisplayDate(
                                                                data.upcomingCounsellingAppointment.date
                                                            ),
                                                            data.upcomingCounsellingAppointment.time,
                                                            data.upcomingCounsellingAppointment.mode,
                                                            data.upcomingCounsellingAppointment
                                                                .counsellorName,
                                                            data.upcomingCounsellingAppointment.status,
                                                        ]
                                                            .filter(Boolean)
                                                            .join(' · ')
                                                        : '-'
                                                }
                                            />
                                        </div>
                                    </div>
                                    {/* <div className="detail-strip border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                                        <FieldView
                                            label="Previous Telecaller Remarks"
                                            value={
                                                <>
                                                    {data.owner && data.owner !== '-' ? (
                                                        <span className="font-bold">{data.owner}: </span>
                                                    ) : data.assignedOwner && data.assignedOwner !== '-' ? (
                                                        <span className="font-bold">{data.assignedOwner}: </span>
                                                    ) : null}
                                                    {displayValue(data.remarks, 'No remarks recorded.')}
                                                </>
                                            }
                                        />
                                    </div> */}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <h3 className="detail-section-title">
                                    Counselling History (
                                    {state.counsellingHistoryLoading
                                        ? '…'
                                        : state.counsellingHistoryItems.length}
                                    )
                                </h3>
                                <div className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                    {state.counsellingHistoryLoading ? (
                                        <div className="flex items-center gap-2 px-4 py-3.5 text-[13px] text-gray-500">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Loading counselling history…
                                        </div>
                                    ) : state.counsellingHistoryItems.length === 0 ? (
                                        <p className="body-sub-text text-muted m-0 px-4 py-3.5">
                                            No counselling history recorded yet.
                                        </p>
                                    ) : (
                                        state.counsellingHistoryItems.map((item, idx) => (
                                            <div
                                                key={item.id}
                                                className={`px-4 py-3.5 ${
                                                    idx > 0 ? 'border-t border-gray-100 dark:border-gray-800' : ''
                                                }`}
                                            >
                                                <div className="flex flex-wrap items-start justify-between gap-2">
                                                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                                                        <span className="detail-timeline-title !leading-snug">
                                                            {item.action}
                                                        </span>
                                                        {item.outcome ? (
                                                            <span
                                                                className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${resolveOutcomeBadgeClass(
                                                                    item.outcome
                                                                )}`}
                                                            >
                                                                Outcome: {item.outcome}
                                                            </span>
                                                        ) : null}
                                                        {item.stageStatus &&
                                                        item.stageStatus !== item.outcome ? (
                                                            <span className="inline-flex rounded-md border border-gray-200 bg-white px-2 py-0.5 text-[11px] font-semibold capitalize text-gray-700 dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200">
                                                                {item.stageStatus}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                    <span className="detail-field-label !mb-0 shrink-0 whitespace-nowrap font-mono text-[12px]">
                                                        {item.displayTime || '—'}
                                                    </span>
                                                </div>

                                                {item.fromStage &&
                                                item.toStage &&
                                                item.fromStage !== item.toStage ? (
                                                    <p className="mt-2 text-[12px] font-medium text-gray-600 dark:text-gray-300">
                                                        {item.fromStage} → {item.toStage}
                                                    </p>
                                                ) : null}

                                                <div className="mt-2.5">
                                                    <div className="detail-field-label">Remarks</div>
                                                    <p className="detail-timeline-body m-0 mt-0.5 leading-relaxed">
                                                        {item.remarks || 'No remarks recorded.'}
                                                    </p>
                                                </div>

                                                <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gray-100 pt-2 dark:border-gray-800">
                                                    <span className="detail-field-label !mb-0">Staff</span>
                                                    <span className="text-[13px] font-semibold text-gray-800 dark:text-gray-100">
                                                        {item.staffName || '—'}
                                                    </span>
                                                    {item.staffRole ? (
                                                        <span className="inline-flex rounded border border-gray-200 bg-white px-1.5 py-0.5 text-[11px] font-medium capitalize text-gray-600 dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-300">
                                                            {item.staffRole}
                                                        </span>
                                                    ) : null}
                                                    {item.counsellorName &&
                                                    item.counsellorName.toLowerCase() !==
                                                        item.staffName.toLowerCase() ? (
                                                        <>
                                                            <span className="detail-field-label !mb-0">Counsellor</span>
                                                            <span className="text-[13px] font-medium text-gray-700 dark:text-gray-200">
                                                                {item.counsellorName}
                                                            </span>
                                                        </>
                                                    ) : null}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            {/* {isAdmin && (
                                <div className="space-y-4 overflow-hidden rounded-md border border-[#bacfc4] bg-[#f3f6f5] p-4 dark:border-gray-700 dark:bg-[#14281c]">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="detail-section-title">Counselling Evaluation</h3>
                                        <button
                                            type="button"
                                            className="detail-action-link"
                                            onClick={() => {
                                                const opening = !state.showApptEditor;
                                                if (opening) {
                                                    loadCounsellorList();
                                                    if (state.upcomingAppointment) {
                                                        applyUpcomingAppointmentToForm(state.upcomingAppointment);
                                                    } else {
                                                        applyUpcomingAppointmentToForm(null);
                                                    }
                                                }
                                                setState({ showApptEditor: opening });
                                            }}
                                        >
                                            {state.showApptEditor
                                                ? 'Hide Appointment Editor'
                                                : state.upcomingAppointment
                                                    ? 'Reschedule / Update Appointment'
                                                    : 'Add Appointment'}
                                        </button>
                                    </div>

                                    {!state.showApptEditor ? (
                                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 bg-white px-3 py-2.5 dark:border-gray-700 dark:bg-[#0e1726]">
                                            <p className="detail-banner-text">
                                                {state.counsellingAppointmentsLoading
                                                    ? 'Loading appointment…'
                                                    : state.upcomingAppointment
                                                        ? `Upcoming: ${state.upcomingAppointment.date}${state.upcomingAppointment.time
                                                            ? ` · ${state.upcomingAppointment.time}`
                                                            : ''
                                                        }${state.upcomingAppointment.mode
                                                            ? ` · ${state.upcomingAppointment.mode}`
                                                            : ''
                                                        }${state.upcomingAppointment.counsellorLabel
                                                            ? ` · ${state.upcomingAppointment.counsellorLabel}`
                                                            : ''
                                                        }`
                                                        : 'No upcoming appointment scheduled'}
                                            </p>
                                            <span className="badge-soft-green">
                                                {displayValue(
                                                    state.upcomingAppointment?.status || data.counsellingStatus,
                                                    'Not set'
                                                )}
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="space-y-4 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-[#0e1726]">
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div>
                                                    <label className="field-label">
                                                        Appointment Date <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        type="date"
                                                        required
                                                        value={toYyyyMmDd(state.apptDate)}
                                                        onChange={(e) => {
                                                            const value = e.target.value;
                                                            const next =
                                                                /^\d{4}-\d{2}-\d{2}$/.test(value)
                                                                    ? new Date(`${value}T00:00:00`)
                                                                    : null;
                                                            setState({
                                                                apptDate:
                                                                    next && !Number.isNaN(next.getTime())
                                                                        ? next
                                                                        : null,
                                                            });
                                                        }}
                                                        className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                                    />
                                                </div>
                                                <TextInput
                                                    title="Appointment Time"
                                                    type="time"
                                                    required
                                                    value={state.apptTime}
                                                    onChange={(v: string) => setState({ apptTime: v })}
                                                />
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                                <div>
                                                    <label className="field-label">Mode &amp; Counsellor</label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <CustomSelect
                                                            options={SESSION_MODE_OPTIONS}
                                                            value={state.sessionMode}
                                                            onChange={(o) =>
                                                                setState({
                                                                    sessionMode: o,
                                                                })
                                                            }
                                                            isClearable
                                                        />
                                                        <CustomSelect
                                                            options={state.counsellorOptions}
                                                            value={state.counsellor}
                                                            onChange={(o) => setState({ counsellor: o })}
                                                            loading={state.counsellorLoading}
                                                            loadMore={loadMoreCounsellorList}
                                                            isClearable
                                                            placeholder="Select counsellor"
                                                        />
                                                    </div>
                                                </div>
                                                <CustomSelect
                                                    title="Appointment Status"
                                                    options={APPOINTMENT_STATUS_OPTIONS}
                                                    value={state.apptStatus}
                                                    onChange={(o) =>
                                                        setState({
                                                            apptStatus: o,
                                                        })
                                                    }
                                                    isClearable
                                                />
                                            </div>
                                            <div className="flex justify-end">
                                                <button
                                                    type="button"
                                                    className="btn-modal-solid"
                                                    disabled={state.isSavingAppointment}
                                                    onClick={handleSaveCounsellingAppointment}
                                                >
                                                    {state.isSavingAppointment ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : state.upcomingAppointment ? (
                                                        'Save Appointment'
                                                    ) : (
                                                        'Add Appointment'
                                                    )}
                                                </button>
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
                                            options={state.stageOptions}
                                            value={state.admissionStage}
                                            onChange={(o) => setState({ admissionStage: o })}
                                            loading={state.stageLoading}
                                            loadMore={loadMoreStageList}
                                            isClearable
                                            placeholder="Select admission stage"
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

                                    {state.postFollowUp && (
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <div>
                                                <label className="field-label">
                                                    Follow-up Date <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="date"
                                                    required
                                                    value={toYyyyMmDd(state.counsellingFollowUpDate)}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        const next = /^\d{4}-\d{2}-\d{2}$/.test(value)
                                                            ? new Date(`${value}T00:00:00`)
                                                            : null;
                                                        setState({
                                                            counsellingFollowUpDate:
                                                                next && !Number.isNaN(next.getTime())
                                                                    ? next
                                                                    : null,
                                                        });
                                                    }}
                                                    className="w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-medium text-gray-800 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                                />
                                            </div>
                                            <TextInput
                                                title="Follow-up Time"
                                                type="time"
                                                required
                                                value={state.counsellingFollowUpTime}
                                                onChange={(v: string) =>
                                                    setState({ counsellingFollowUpTime: v })
                                                }
                                            />
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                                        <p className="detail-field-label">Admitted status requires Admin verification.</p>
                                        <button
                                            type="button"
                                            className="btn-modal-solid"
                                            disabled={state.isSavingCounsellingEval}
                                            onClick={handleSaveCounsellingEvaluation}
                                        >
                                            {state.isSavingCounsellingEval ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                'Save Counselling Evaluation'
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )} */}
                        </div>
                    ) : state.activeTab === 'whatsapp' ? (
                        <div className="flex min-h-0 flex-1 flex-col gap-3">
                            <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h3 className="detail-section-title">WhatsApp Conversation</h3>
                                    <p className="detail-section-helper">
                                        {data.mobile || '—'}
                                        <span className="detail-meta-sep">·</span>
                                        Live chat via WhatsApp API
                                    </p>
                                </div>
                                <Link
                                    href={`/apps/chat?contactId=${encodeURIComponent(String(data.id ?? ''))}`}
                                    className="btn-soft-green inline-flex items-center gap-1.5"
                                >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    Open Full WhatsApp View
                                </Link>
                            </div>

                            <div className="relative flex min-h-0 flex-1 flex-col">
                                <div
                                    ref={waMessagesScrollRef}
                                    className="detail-strip custom-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-md border border-gray-200 p-4 dark:border-gray-700"
                                >
                                    {state.waLoading ? (
                                        <div className="flex flex-1 items-center justify-center gap-2 text-[13px] text-gray-500">
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                            Loading messages...
                                        </div>
                                    ) : state.waMessages.length === 0 ? (
                                        <div className="flex flex-1 items-center justify-center text-[13px] text-gray-500">
                                            No WhatsApp messages yet for this contact.
                                        </div>
                                    ) : (
                                        <>
                                            {state.waMessages.map((msg) => {
                                                const isOutgoing = msg.direction === 'outgoing';
                                                const hasAttachment = Boolean(
                                                    msg.attachmentKind &&
                                                    (msg.attachmentUrl || msg.attachmentName)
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
                                                        className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'}`}
                                                    >
                                                        <div
                                                            className={`max-w-[85%] rounded-md border px-3 py-2.5 sm:max-w-[75%] ${isOutgoing
                                                                ? 'border-[#c2d6cd] bg-[#e8f3ee]'
                                                                : 'border-gray-200 bg-white dark:border-gray-600 dark:bg-[#0e1726]'
                                                                }`}
                                                        >
                                                            {hasAttachment && (
                                                                <div className="mb-2 space-y-2">
                                                                    {msg.attachmentKind === 'image' &&
                                                                        msg.attachmentUrl ? (
                                                                        <a
                                                                            href={msg.attachmentUrl}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="block overflow-hidden rounded-md"
                                                                        >
                                                                            <img
                                                                                src={msg.attachmentUrl}
                                                                                alt={
                                                                                    msg.attachmentName ||
                                                                                    'Image'
                                                                                }
                                                                                className="max-h-52 w-full object-cover"
                                                                            />
                                                                        </a>
                                                                    ) : null}

                                                                    {msg.attachmentKind === 'video' &&
                                                                        msg.attachmentUrl ? (
                                                                        <video
                                                                            src={msg.attachmentUrl}
                                                                            controls
                                                                            className="max-h-52 w-full rounded-md"
                                                                        />
                                                                    ) : null}

                                                                    {msg.attachmentKind === 'audio' &&
                                                                        msg.attachmentUrl ? (
                                                                        <audio
                                                                            src={msg.attachmentUrl}
                                                                            controls
                                                                            className="w-full"
                                                                        />
                                                                    ) : null}

                                                                    <div className="split-chat-attachment">
                                                                        <AttachmentIcon className="h-4 w-4 shrink-0 text-green" />
                                                                        <span className="flex-1 truncate">
                                                                            {msg.attachmentName ||
                                                                                'Attachment'}
                                                                        </span>
                                                                        {msg.attachmentUrl ? (
                                                                            <button
                                                                                type="button"
                                                                                className="btn-icon-ghost shrink-0"
                                                                                title="Download"
                                                                                aria-label={`Download ${msg.attachmentName ||
                                                                                    'attachment'
                                                                                    }`}
                                                                                onClick={() =>
                                                                                    downloadWaAttachmentFile(
                                                                                        msg.attachmentUrl ||
                                                                                        '',
                                                                                        msg.attachmentName ||
                                                                                        'download'
                                                                                    )
                                                                                }
                                                                            >
                                                                                <Download className="h-3.5 w-3.5" />
                                                                            </button>
                                                                        ) : null}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {msg.text ? (
                                                                <p
                                                                    className={`whitespace-pre-line text-[13px] font-medium ${isOutgoing
                                                                        ? 'text-gray-900 dark:text-gray-900'
                                                                        : 'text-gray-900 dark:text-gray-100'
                                                                        }`}
                                                                >
                                                                    {formatWaMarkdown(msg.text)}
                                                                </p>
                                                            ) : null}
                                                            <p className="mt-1.5 text-right text-[11px] text-gray-500">
                                                                {msg.by}
                                                                {msg.when ? ` · ${msg.when}` : ''}
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                            <div ref={waMessagesEndRef} />
                                        </>
                                    )}
                                </div>

                                {state.showWaTemplatesPopover && (
                                    <div className="absolute bottom-2 left-2 right-2 z-30 flex max-h-[92%] flex-col overflow-hidden rounded-xl border border-[#e5e7eb] bg-white shadow-[0_14px_34px_rgba(15,23,42,0.14)] dark:border-[#26332c] dark:bg-[#0e1726]">
                                        <div className="flex shrink-0 flex-col gap-2.5 border-b border-[#e5e7eb] bg-[#f8faf9] px-4 py-3 dark:border-[#1f2937] dark:bg-[#111b2b]">
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="chat-heading">
                                                        Approved WhatsApp Templates
                                                    </span>
                                                    <span className="rounded-full bg-[#e5f3eb] px-2 py-0.5 text-[11px] font-semibold text-[#1b5e3a] dark:bg-[#14281c] dark:text-[#86efac]">
                                                        {state.whatsappTemplates.length}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setState({ showWaTemplatesPopover: false })}
                                                    className={WA_CLEAR_CLOSE_BTN_CLASS}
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
                                                        value={state.waTemplateSearch}
                                                        onChange={(e) =>
                                                            setState({ waTemplateSearch: e.target.value })
                                                        }
                                                        placeholder="Search templates by name, title, or content..."
                                                        className="w-full rounded-lg border border-[#d1d5db] bg-white py-2 pl-9 pr-8 text-[13px] text-primary placeholder:text-[#9ca3af] focus:border-[#246b45] focus:outline-none focus:ring-1 focus:ring-[#246b45] dark:border-[#374151] dark:bg-[#0e1726] dark:text-white"
                                                    />
                                                    {state.waTemplateSearch && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setState({ waTemplateSearch: '' })}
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
                                                        value={state.waTemplateAttachmentType}
                                                        onChange={(opt) =>
                                                            setState({
                                                                waTemplateAttachmentType:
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
                                            {state.waTemplatesLoading ? (
                                                <div className="px-4 py-6 text-center chat-meta">
                                                    Loading templates...
                                                </div>
                                            ) : state.whatsappTemplates.length === 0 ? (
                                                <div className="px-4 py-6 text-center chat-meta">
                                                    {state.waTemplateSearch.trim()
                                                        ? `No templates found matching "${state.waTemplateSearch.trim()}".`
                                                        : 'No templates found.'}
                                                </div>
                                            ) : (
                                                state.whatsappTemplates.map((tpl) => {
                                                    const mediaKind = resolveBroadcastTemplateMediaKind(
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
                                                            onClick={() => handleApplyWaTemplate(tpl)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter' || e.key === ' ') {
                                                                    e.preventDefault();
                                                                    handleApplyWaTemplate(tpl);
                                                                }
                                                            }}
                                                            className="flex w-full cursor-pointer flex-col gap-2.5 px-4 py-3.5 text-left transition-colors hover:bg-[#f4faf6] dark:hover:bg-[#14281c]/70"
                                                        >
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <div className="flex min-w-0 flex-1 items-center gap-2">
                                                                    <span className="truncate text-[15px] font-bold text-[#1b5e3a] dark:text-[#86efac]">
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
                                                                    {formatWaMarkdown(tpl.body)}
                                                                </p>
                                                                {renderTemplateMediaPreview(tpl, true)}
                                                            </div>
                                                        </div>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="shrink-0 overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]">
                                {/* Selected template preview — above composer (same as apps/chat) */}
                                {state.waTemplate && (() => {
                                    const selectedTpl = state.waTemplate;
                                    const selectedMediaKind = resolveBroadcastTemplateMediaKind(
                                        selectedTpl.attachmentType,
                                        selectedTpl.headerType,
                                        selectedTpl.attachmentUrl,
                                        selectedTpl.attachmentName
                                    );
                                    const hasSelectedMedia = Boolean(
                                        selectedMediaKind &&
                                        (selectedTpl.attachmentUrl || selectedTpl.attachmentName)
                                    );

                                    return (
                                        <div className="border-b border-[#e5e7eb] bg-[#f3f6f5] px-4 py-3 dark:border-[#1f2937] dark:bg-[#14281c]">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
                                                    <span className="chat-label !mb-0 inline-flex items-center leading-5">
                                                        Selected template
                                                    </span>
                                                    <span className="inline-flex items-center truncate text-[15px] font-bold leading-5 text-[#1b5e3a] dark:text-[#86efac]">
                                                        {selectedTpl.label}
                                                    </span>
                                                    {selectedTpl.defaultHeading && (
                                                        <span className="inline-flex items-center rounded bg-white px-2 py-0.5 text-[11px] font-semibold leading-4 text-primary shadow-sm dark:bg-[#0e1726] dark:text-gray-200">
                                                            {selectedTpl.defaultHeading}
                                                        </span>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleClearWaTemplate}
                                                    className={WA_CLEAR_CLOSE_BTN_CLASS}
                                                    aria-label="Remove template"
                                                    title="Close selected template"
                                                >
                                                    <X className="h-4 w-4 stroke-[2.25]" />
                                                </button>
                                            </div>

                                            {(selectedTpl.body || hasSelectedMedia) && (
                                                <div className="custom-scroll mt-2 max-h-[180px] space-y-2.5 overflow-y-auto overscroll-contain pr-1">
                                                    {selectedTpl.body ? (
                                                        <p className="m-0 chat-sub-text whitespace-pre-line">
                                                            {formatWaMarkdown(
                                                                fillWaPlaceholders(
                                                                    selectedTpl.body,
                                                                    data.studentName
                                                                )
                                                            )}
                                                        </p>
                                                    ) : null}

                                                    {renderTemplateMediaPreview(selectedTpl, true)}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })()}

                                {/* Pending Attachment Preview */}
                                {state.waPendingAttachment && (
                                    <div className="flex items-center justify-between gap-2 border-b border-[#e5e7eb] bg-[#f3f6f5] px-4 py-2 dark:border-[#1f2937] dark:bg-[#14281c]">
                                        <div className="flex items-center gap-2 truncate chat-accent">
                                            <FileText className="h-4 w-4 shrink-0" />
                                            <span className="truncate">
                                                Attached: {state.waPendingAttachment}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setState({
                                                    waPendingAttachment: '',
                                                    waPendingAttachmentFile: null,
                                                })
                                            }
                                            className={WA_CLEAR_CLOSE_BTN_CLASS}
                                            aria-label="Remove attachment"
                                            title="Remove attachment"
                                        >
                                            <X className="h-4 w-4 stroke-[2.25]" />
                                        </button>
                                    </div>
                                )}

                                {/* 24-Hour / First Message Template Info Banner */}
                                {waTemplateWindowNotice && (
                                    <div className="flex items-center gap-2 border-b border-[#fde68a] bg-[#fffbeb] px-4 py-2 text-[12.5px] text-[#92400e] dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
                                        <Info className="h-4 w-4 shrink-0 text-[#d97706] dark:text-amber-300" />
                                        <span className="leading-snug">{waTemplateWindowNotice.text}</span>
                                    </div>
                                )}

                                <div className="flex flex-wrap items-center gap-2 p-3 sm:flex-nowrap">
                                    <input
                                        ref={waFileInputRef}
                                        type="file"
                                        className="hidden"
                                        onChange={handleWaAttachmentChange}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => waFileInputRef.current?.click()}
                                        disabled={isWaTemplateOnlyMode}
                                        className="btn-icon shrink-0 disabled:cursor-not-allowed disabled:opacity-50"
                                        title={
                                            isWaTemplateOnlyMode
                                                ? 'Only template messages are allowed until a student reply is received'
                                                : 'Attach brochure or document'
                                        }
                                        aria-label="Attach file"
                                    >
                                        <Paperclip className="h-4 w-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setState({
                                                showWaTemplatesPopover: !state.showWaTemplatesPopover,
                                            })
                                        }
                                        className="btn-sm-outline shrink-0"
                                    >
                                        <span>Templates</span>
                                    </button>
                                    <div
                                        className={`flex min-h-[40px] min-w-0 flex-1 items-center rounded-md border border-gray-200 px-3 dark:border-gray-700 ${isWaTemplateOnlyMode
                                            ? 'bg-gray-100 dark:bg-gray-800/60'
                                            : 'bg-white dark:bg-[#0e1726]'
                                            }`}
                                    >
                                        <input
                                            type="text"
                                            value={isWaTemplateOnlyMode ? '' : state.waMessage}
                                            disabled={isWaTemplateOnlyMode}
                                            onChange={(e) => {
                                                if (isWaTemplateOnlyMode) return;
                                                setState({ waMessage: e.target.value });
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter' && !e.shiftKey) {
                                                    e.preventDefault();
                                                    handleSendWhatsAppMessage();
                                                }
                                            }}
                                            placeholder={
                                                isWaTemplateOnlyMode
                                                    ? 'You can only send a template until a student reply message is received...'
                                                    : state.waTemplate
                                                        ? 'Add another message (optional)...'
                                                        : `Send WhatsApp message to ${data.studentName}...`
                                            }
                                            className="min-w-[120px] flex-1 border-0 bg-transparent py-1 text-[13px] text-gray-800 outline-none placeholder:text-gray-400 disabled:cursor-not-allowed disabled:text-gray-400 dark:text-white dark:disabled:text-gray-500"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        className="btn-modal-solid shrink-0 disabled:opacity-60"
                                        disabled={
                                            state.waSending ||
                                            (isWaTemplateOnlyMode
                                                ? !state.waTemplate
                                                : !state.waTemplate &&
                                                !String(state.waMessage || '').trim() &&
                                                !state.waPendingAttachmentFile)
                                        }
                                        onClick={handleSendWhatsAppMessage}
                                    >
                                        {state.waSending ? (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        ) : (
                                            <Send />
                                        )}
                                        {state.waSending ? 'Sending...' : 'Send'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : state.activeTab === 'emails' ? (
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h3 className="detail-section-title">Student Email History</h3>
                                    <p className="detail-section-helper">{normalizeContactEmail(data.email) || '—'}</p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Link
                                        href={`/email?contactId=${encodeURIComponent(String(data.id ?? ''))}`}
                                        className="btn-soft-green inline-flex items-center gap-1.5"
                                    >
                                        <Mail className="h-3.5 w-3.5" />
                                        Open Full Email View
                                    </Link>
                                    <button
                                        type="button"
                                        className="btn-modal-solid"
                                        onClick={toggleComposeEmail}
                                    >
                                        <Mail />
                                        {state.showComposeEmail ? 'Hide Compose' : 'Compose Email'}
                                    </button>
                                </div>
                            </div>

                            {!hasContactEmail && state.showMissingEmailInput && (
                                <form
                                    className="space-y-3 rounded-md border border-[#f3dfb0] bg-[#fff8e8] p-4 dark:border-yellow-900/40 dark:bg-yellow-950/20"
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        saveMissingEmail(false);
                                    }}
                                >
                                    <div className="flex items-start gap-3">
                                        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#b7791f]" />
                                        <p className="text-[13px] leading-5 text-gray-700 dark:text-gray-200">
                                            {data.studentName && data.studentName !== '-'
                                                ? `${data.studentName} has no email. Please update the email to send email.`
                                                : 'This contact has no email. Please update the email to send email.'}
                                        </p>
                                    </div>
                                    <TextInput
                                        title="Email"
                                        name="sidebar-missing-email"
                                        type="text"
                                        inputMode="email"
                                        value={state.missingEmailInput}
                                        placeholder="Enter email address"
                                        error={state.missingEmailError}
                                        autoFocus
                                        disabled={state.missingEmailSaving}
                                        onChange={(value: string) =>
                                            setState({
                                                missingEmailInput: value,
                                                ...(state.missingEmailError ? { missingEmailError: '' } : {}),
                                            })
                                        }
                                    />
                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                        <button
                                            type="button"
                                            className="btn-modal-outline"
                                            disabled={state.missingEmailSaving}
                                            onClick={() =>
                                                setState({
                                                    showMissingEmailInput: false,
                                                    missingEmailInput: '',
                                                    missingEmailError: '',
                                                })
                                            }
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn-modal-solid disabled:opacity-60"
                                            disabled={state.missingEmailSaving}
                                        >
                                            {state.missingEmailSaving && (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            )}
                                            {state.missingEmailSaving ? 'Updating...' : 'Update Email'}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {state.showComposeEmail && hasContactEmail && (
                                <div className="space-y-3 rounded-md border border-[#cce5d5] bg-[#f8faf9] p-4 dark:border-gray-700 dark:bg-[#121e32]">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <TextInput
                                            title="To (Recipient Email)"
                                            value={data.email || ''}
                                            onChange={() => { }}
                                            placeholder="student@email.com"
                                            readOnly
                                        />
                                        <CustomSelect
                                            title="Email Template"
                                            placeholder="Select template or write custom..."
                                            options={state.emailTemplates}
                                            value={state.emailTemplate}
                                            menuPlacement="bottom"
                                            onChange={handleSelectEmailTemplate}
                                            isClearable
                                            isSearchable
                                        />
                                    </div>

                                    <TextInput
                                        title="Subject"
                                        value={state.composeSubject}
                                        onChange={(v) => setState({ composeSubject: v })}
                                        placeholder="e.g. Admission Enquiry Follow-up"
                                    />

                                    <div>
                                        <label className="field-label">
                                            Message Body <span className="text-red-500">*</span>
                                        </label>
                                        <div className="email-compose-editor mt-1.5">
                                            <ReactQuill
                                                theme="snow"
                                                value={state.composeBody || ''}
                                                onChange={(content: string) =>
                                                    setState({ composeBody: content })
                                                }
                                                modules={CONTACT_EMAIL_EDITOR_MODULES}
                                                formats={CONTACT_EMAIL_EDITOR_FORMATS}
                                                placeholder={`Write email to ${data.studentName || 'student'}...`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <input
                                            ref={emailAttachmentInputRef}
                                            type="file"
                                            className="hidden"
                                            multiple
                                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.ppt,.pptx"
                                            onChange={(e) => handleAttachEmailFiles(e.target.files)}
                                        />
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                className="btn-sm-outline"
                                                onClick={() => emailAttachmentInputRef.current?.click()}
                                            >
                                                <Paperclip className="h-4 w-4" />
                                                <span>Attach files</span>
                                            </button>
                                            <span className="text-[12px] text-gray-500">
                                                Max {CONTACT_EMAIL_MAX_ATTACHMENTS} files · 10 MB each
                                            </span>
                                        </div>

                                        {(state.composeAttachments || []).length > 0 && (
                                            <div className="mt-2.5 flex flex-col gap-2">
                                                {(state.composeAttachments || []).map((att) => (
                                                    <div
                                                        key={att.id}
                                                        className="flex items-center justify-between gap-3 rounded-md border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-[#0e1726]"
                                                    >
                                                        <div className="flex min-w-0 items-center gap-2.5">
                                                            <FileText className="h-4 w-4 shrink-0 text-[#39854a]" />
                                                            <div className="min-w-0">
                                                                <p className="truncate text-[13px] font-medium text-gray-900 dark:text-white">
                                                                    {att.name}
                                                                </p>
                                                                <p className="text-[11px] text-gray-500">
                                                                    {formatContactEmailFileSize(att.size)}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            className="btn-icon-ghost shrink-0"
                                                            aria-label={`Remove ${att.name}`}
                                                            onClick={() =>
                                                                handleRemoveEmailAttachment(att.id)
                                                            }
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </button>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 pt-3 dark:border-gray-700">
                                        <button
                                            type="button"
                                            className="btn-modal-outline"
                                            disabled={state.emailSending}
                                            onClick={clearEmailCompose}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-modal-solid disabled:opacity-60"
                                            disabled={
                                                state.emailSending ||
                                                !String(state.composeSubject || '').trim() ||
                                                isEmptyContactEmailHtml(state.composeBody) ||
                                                !String(data.email || '').trim()
                                            }
                                            onClick={handleSendContactEmail}
                                        >
                                            {state.emailSending ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Send />
                                            )}
                                            {state.emailSending ? 'Sending...' : 'Send Email'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="space-y-3">
                                {state.emailLoading ? (
                                    <div className="flex items-center justify-center gap-2 rounded-md border border-dashed border-gray-200 bg-white px-4 py-12 text-[13px] text-gray-500 dark:border-gray-700 dark:bg-[#0e1726]">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Loading emails...
                                    </div>
                                ) : state.emailMessages.length === 0 ? (
                                    <div className="rounded-md border border-dashed border-gray-200 bg-white px-4 py-12 text-center text-[13px] text-gray-500 dark:border-gray-700 dark:bg-[#0e1726]">
                                        No emails yet for this contact.
                                    </div>
                                ) : (
                                    state.emailMessages.map((email) => {
                                        const expanded = state.expandedEmailId === email.id;
                                        return (
                                            <div
                                                key={email.id}
                                                className="overflow-hidden rounded-md border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#0e1726]"
                                            >
                                                <div className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="badge-soft-green">
                                                                {email.direction === 'Received'
                                                                    ? email.status
                                                                    : email.status || 'Sent'}
                                                            </span>
                                                            <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                                                                {email.direction}
                                                            </span>
                                                            <span className="detail-timeline-title">
                                                                {email.subject}
                                                            </span>
                                                        </div>
                                                        <p className="detail-field-label mt-1">
                                                            {email.direction === 'Sent'
                                                                ? `To: ${email.to || '—'}`
                                                                : `From: ${email.from || email.by}`}
                                                            <span className="detail-meta-sep">·</span>
                                                            By {email.by}
                                                            <span className="detail-meta-sep">·</span>
                                                            {email.when}
                                                            {email.attachments?.length ? (
                                                                <>
                                                                    <span className="detail-meta-sep">·</span>
                                                                    <span className="inline-flex items-center gap-1 text-[#39854a]">
                                                                        <Paperclip className="h-3 w-3" />
                                                                        {email.attachments.length}
                                                                    </span>
                                                                </>
                                                            ) : null}
                                                        </p>
                                                        {!expanded && email.body ? (
                                                            <p className="mt-1.5 line-clamp-2 text-[13px] text-gray-600 dark:text-gray-300">
                                                                {email.body}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                    <button
                                                        type="button"
                                                        className="detail-action-link shrink-0"
                                                        onClick={() =>
                                                            setState({
                                                                expandedEmailId: expanded
                                                                    ? null
                                                                    : email.id,
                                                            })
                                                        }
                                                    >
                                                        {expanded ? 'Hide' : 'Show'}
                                                    </button>
                                                </div>
                                                {expanded && (
                                                    <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
                                                        <div className="detail-strip rounded-md border border-gray-200 px-3 py-2.5 dark:border-gray-700">
                                                            <ContactEmailHtmlBody
                                                                html={email.bodyHtml || email.body}
                                                            />
                                                            <ContactEmailAttachmentsList
                                                                attachments={email.attachments || []}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {!state.emailLoading && state.emailTotal > 0 && (
                                <Pagination
                                    totalPage={state.emailTotal}
                                    pageSize={state.emailPageSize}
                                    currentPages={state.emailPage}
                                    activeNumber={(page: number) => setState({ emailPage: page })}
                                    infoLabel="emails"
                                    showInfo
                                    leftExtra={
                                        <div className="pagination__rows">
                                            <span className="pagination__rows-label">Rows:</span>
                                            <div className="pagination__rows-select">
                                                <CustomSelect
                                                    options={[5, 10, 20, 50].map((n) => ({
                                                        value: n,
                                                        label: String(n),
                                                    }))}
                                                    value={{
                                                        value: state.emailPageSize,
                                                        label: String(state.emailPageSize),
                                                    }}
                                                    onChange={(opt) => {
                                                        const nextSize = Number(opt?.value) || 10;
                                                        setState({
                                                            emailPageSize: nextSize,
                                                            emailPage: 1,
                                                        });
                                                    }}
                                                    isClearable={false}
                                                    isSearchable={false}
                                                    menuPlacement="top"
                                                />
                                            </div>
                                        </div>
                                    }
                                />
                            )}
                        </div>
                    ) : state.activeTab !== 'overview' ? (
                        <div className="rounded-md border border-dashed border-gray-200 bg-white px-4 py-16 text-center text-[13px] text-gray-400 dark:border-gray-700 dark:bg-[#0e1726]">
                            {TABS.find((t) => t.id === state.activeTab)?.label} content coming soon
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {/* Assignment record strip */}
                            <div className="detail-strip grid grid-cols-2 gap-4 rounded-md border border-gray-200 p-4 sm:grid-cols-4 dark:border-gray-700">
                                <FieldView
                                    label="Assigned Owner"
                                    value={state.assignedOwnerName || data.assignedOwner || '-'}
                                />
                                <FieldView label="Created Owner" value={extractCreatedByName(data) || state.fetchedCreatedByName} />
                                <FieldView
                                    label="Assigned Date"
                                    value={formatDisplayDate(data.assignedDate || data.assignedDateTime) || '-'}
                                />
                                <FieldView
                                    label="Created Date"
                                    value={`${formatDisplayDate(data.createdDate) || '-'}`}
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
                                                    label="Date of Birth"
                                                    value={`${(data.dob ? formatDisplayDate(data.dob) : '') || '-'} `}
                                                />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="Email" value={data.email || '-'} />
                                                <FieldView label="Gender" value={data.gender || '-'} />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView
                                                    label="Parent / Guardian"
                                                    value={
                                                        data.parentName && data.parentName !== '-'
                                                            ? `${data.parentName}${data.parentRelation && data.parentRelation !== '-'
                                                                ? ` (${data.parentRelation})`
                                                                : ''
                                                            }`
                                                            : '-'
                                                    }
                                                />
                                                <FieldView label="Parent Mobile" value={data.parentMobile || '-'} />
                                            </div>
                                        </div>
                                        <div className="detail-strip border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                                            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-4">
                                                <FieldView label="Country" value={data.country || '-'} />
                                                <FieldView label="State" value={data.state || '-'} />
                                                <FieldView label="District" value={data.district || '-'} />
                                                <FieldView label="City" value={data.city || '-'} />
                                            </div>
                                            <div className="mt-4">
                                                <FieldView label="Residential Address" value={data.address || '-'} />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <TextInput title="Student Name" required value={state.personalForm.studentName} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, studentName: v }) })} />
                                            <TextInput
                                                title="Mobile Number"
                                                required
                                                type="tel"
                                                inputMode="numeric"
                                                maxLength={10}
                                                value={state.personalForm.mobile}
                                                onChange={(v: string) =>
                                                    setState({
                                                        personalForm: {
                                                            ...state.personalForm,
                                                            mobile: v.replace(/\D/g, '').slice(0, 10),
                                                        },
                                                    })
                                                }
                                                placeholder="10-digit mobile number"
                                            />
                                            <CustomeDatePicker
                                                title="Date of Birth"
                                                value={state.personalForm.dob}
                                                onChange={(d: Date | null) => setState({ personalForm: ({ ...state.personalForm, dob: d }) })}
                                                placeholder="DD/MM/YYYY"
                                                showTimeSelect={false}
                                                dateFormat="dd/MM/yyyy"
                                            />
                                            <CustomSelect title="Gender" options={GENDER_OPTIONS} value={state.personalForm.gender} onChange={(o) => setState({ personalForm: ({ ...state.personalForm, gender: o }) })} isClearable />
                                            <div className="sm:col-span-2">
                                                <TextInput title="Email Address" value={state.personalForm.email} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, email: v }) })} />
                                            </div>
                                            <CustomSelect
                                                title="Country"
                                                options={state.countryOptions}
                                                value={state.personalForm.country}
                                                onChange={(o) => {
                                                    setState({
                                                        personalForm: {
                                                            ...state.personalForm,
                                                            country: o,
                                                            state: null,
                                                            district: null,
                                                            city: null,
                                                        },
                                                    });
                                                    const cid = o?.value ?? null;
                                                    loadStateList(cid);
                                                    loadDistrictList(null, cid);
                                                    loadCityList(null, null, cid);
                                                }}
                                                isClearable
                                                isSearchable
                                                loading={state.countryLoading}
                                                loadMore={loadMoreCountryList}
                                                placeholder="Select country"
                                            />
                                            <CustomSelect
                                                title="State"
                                                options={state.stateOptions}
                                                value={state.personalForm.state}
                                                onChange={(o) => {
                                                    setState({
                                                        personalForm: {
                                                            ...state.personalForm,
                                                            state: o,
                                                            district: null,
                                                            city: null,
                                                        },
                                                    });
                                                    const sid = o?.value ?? null;
                                                    const cid = state.personalForm.country?.value ?? null;
                                                    loadDistrictList(sid, cid);
                                                    loadCityList(null, sid, cid);
                                                }}
                                                isClearable
                                                isSearchable
                                                loading={state.stateLoading}
                                                loadMore={loadMoreStateList}
                                                placeholder="Select state"
                                            />
                                            <CustomSelect
                                                title="District"
                                                options={state.districtOptions}
                                                value={state.personalForm.district}
                                                onChange={(o) => {
                                                    setState({
                                                        personalForm: {
                                                            ...state.personalForm,
                                                            district: o,
                                                            city: null,
                                                        },
                                                    });
                                                    loadCityList(
                                                        o?.value ?? null,
                                                        state.personalForm.state?.value ?? null,
                                                        state.personalForm.country?.value ?? null
                                                    );
                                                }}
                                                isClearable
                                                isSearchable
                                                loading={state.districtLoading}
                                                loadMore={loadMoreDistrictList}
                                                placeholder="Select district"
                                            />
                                            <CustomSelect
                                                title="City"
                                                options={state.cityOptions}
                                                value={state.personalForm.city}
                                                onChange={(o) => setState({ personalForm: { ...state.personalForm, city: o } })}
                                                isClearable
                                                isSearchable
                                                loading={state.cityLoading}
                                                loadMore={loadMoreCityList}
                                                placeholder="Select or type city"
                                            />
                                            <TextInput title="Parent / Guardian Name" value={state.personalForm.parentName} onChange={(v: string) => setState({ personalForm: ({ ...state.personalForm, parentName: v }) })} />
                                            <div>
                                                <label className="field-label">Parent Relation &amp; Mobile</label>
                                                <div className="flex gap-2">
                                                    <div className="w-28 shrink-0">
                                                        <CustomSelect options={RELATION_OPTIONS} value={state.personalForm.relation} onChange={(o) => setState({ personalForm: ({ ...state.personalForm, relation: o }) })} isClearable />
                                                    </div>
                                                    <TextInput
                                                        type="tel"
                                                        inputMode="numeric"
                                                        maxLength={10}
                                                        value={state.personalForm.parentMobile}
                                                        onChange={(v: string) =>
                                                            setState({
                                                                personalForm: {
                                                                    ...state.personalForm,
                                                                    parentMobile: v.replace(/\D/g, '').slice(0, 10),
                                                                },
                                                            })
                                                        }
                                                        placeholder="10-digit mobile"
                                                    />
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
                                            <FieldView label={academicViewLabels.qualification} value={data.qualification} />
                                            {/* <FieldView label="Result / Marks" value={data.resultMarks} valueClassName="detail-field-value--warning" /> */}
                                            <FieldView
                                                label="10th Mark "
                                                value={`${data.marks10th && data.marks10th !== '—' ? data.marks10th : '—'}`}
                                            />
                                            <FieldView label={academicViewLabels.school} value={data.school} />
                                            <FieldView label={academicViewLabels.board} value={data.board} />
                                            {data.majorGroup && <FieldView label="Parent Group" value={data.majorGroup} />}
                                            <FieldView label={academicViewLabels.group} value={data.stream} />
                                            {showSavedText(data.twelfthPercentage) && (
                                                <FieldView label="12th Marks / Percentage" value={data.twelfthPercentage} />
                                            )}
                                            {!data.resultPending && savedIsUg && showSavedText(data.marksPercentage) && (
                                                <FieldView label="Degree Marks / CGPA" value={data.marksPercentage} />
                                            )}
                                            {!data.resultPending && savedIsDiploma && showSavedText(data.marksPercentage) && (
                                                <FieldView label="Diploma Marks / CGPA" value={data.marksPercentage} />
                                            )}
                                            {!data.resultPending && showSavedText(data.cutoffScore) && (
                                                <FieldView
                                                    label={savedIsUg ? 'Entrance Exam Score' : 'Cutoff / Entrance Score'}
                                                    value={data.cutoffScore}
                                                />
                                            )}
                                            <FieldView label={academicViewLabels.passingYear} value={data.batch || '-'} />
                                             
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
                                                        onClick={() => selectAcademicTrack(track)}
                                                        className={`rounded-md px-3 py-1.5 text-[12px] transition ${state.academicTrack === track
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
                                                        className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${state.entryType === 'regular' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
                                                            }`}
                                                    >
                                                        Regular
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setState({ entryType: 'lateral' })}
                                                        className={`rounded-md px-3 py-1.5 text-[12px] font-semibold ${state.entryType === 'lateral' ? 'border border-[#246B45] bg-white text-dgreen' : 'text-gray-500'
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
                                                    <CustomSelect
                                                        title="Qualifying Board / Exam"
                                                        options={state.qualificationOptions.filter(isHscQualificationOption)}
                                                        value={state.academicForm.qualification}
                                                        onChange={(opt) => changeQualification(opt)}
                                                        placeholder="Select qualification"
                                                        loadMore={loadMoreQualificationList}
                                                        loading={state.qualificationLoading}
                                                    />
                                                    <TextInput title="School Name" value={state.academicForm.school} onChange={(v: string) => patchAcademic({ school: v })} />
                                                    <TextInput title="Board" value={state.academicForm.board} onChange={(v: string) => patchAcademic({ board: v })} />
                                                    <CustomSelect
                                                        title="Select Parent Group"
                                                        options={state.majorGroupOptions}
                                                        value={state.academicForm.majorGroup}
                                                        onChange={(opt) =>
                                                            patchAcademic({
                                                                majorGroup: opt,
                                                                stream: opt ? state.academicForm.stream : '',
                                                            })
                                                        }
                                                        placeholder="Select Parent Group"
                                                        loadMore={loadMoreMajorGroupList}
                                                        loading={state.majorGroupLoading}
                                                    />
                                                    <TextInput
                                                        title="Group Name"
                                                        value={state.academicForm.stream}
                                                        onChange={(v: string) => patchAcademic({ stream: v })}
                                                        disabled={!state.academicForm.majorGroup?.value}
                                                        placeholder={
                                                            state.academicForm.majorGroup?.value
                                                                ? 'e.g. Maths, Physics, Chemistry, CS'
                                                                : 'Select group first'
                                                        }
                                                    />
                                                    <TextInput title="10th Marks / Percentage" value={state.academicForm.marks10th} onChange={(v: string) => patchAcademic({ marks10th: v })} />
                                                    <TextInput title="12th Passing Year" value={state.academicForm.batch} onChange={(v: string) => patchAcademic({ batch: v })} />
                                                    {!state.resultPending && (
                                                        <>
                                                            <TextInput
                                                                title="12th Marks (%)"
                                                                value={state.academicForm.marks12th}
                                                                onChange={(v: string) => patchAcademic({ marks12th: v })}
                                                                placeholder="e.g. 89.5%"
                                                            />
                                                            <TextInput
                                                                title="Cutoff / Entrance Score"
                                                                value={state.academicForm.cutoffScore}
                                                                onChange={(v: string) => patchAcademic({ cutoffScore: v })}
                                                                placeholder="e.g. 178.5 / 200"
                                                            />
                                                        </>
                                                    )}
                                                </>
                                            )}
                                            {state.academicTrack === 'UG Completed / PG Admission' && (
                                                <>
                                                    <CustomSelect
                                                        title="UG Qualification / Degree"
                                                        options={academicQualificationOptions}
                                                        value={state.academicForm.qualification}
                                                        onChange={(opt) => changeQualification(opt)}
                                                        placeholder="Select qualification"
                                                        loadMore={loadMoreQualificationList}
                                                        loading={state.qualificationLoading}
                                                    />
                                                    <TextInput title="UG Institution / College" value={state.academicForm.school} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, school: v }) })} />
                                                    <TextInput title="University" value={state.academicForm.board} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, board: v }) })} />
                                                    <TextInput title="Stream / Branch" value={state.academicForm.stream} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, stream: v }) })} />
                                                    <TextInput title="10th Marks / Percentage" value={state.academicForm.marks10th} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, marks10th: v }) })} />
                                                    <TextInput title="12th Marks / Percentage (Optional)" value={state.academicForm.marks12th} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, marks12th: v }) })} />
                                                    <TextInput title="UG Passing Year" value={state.academicForm.batch} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, batch: v }) })} />
                                                    {!state.resultPending && (
                                                        <>
                                                            <TextInput
                                                                title="Degree Marks / CGPA"
                                                                value={state.academicForm.degreeMarks}
                                                                onChange={(v: string) => patchAcademic({ degreeMarks: v })}
                                                                placeholder="e.g. 8.2 CGPA or 82%"
                                                            />
                                                            <TextInput
                                                                title="Entrance Exam Score (TANCET / MAT / GATE)"
                                                                value={state.academicForm.entranceScore}
                                                                onChange={(v: string) => patchAcademic({ entranceScore: v })}
                                                                placeholder="e.g. TANCET 58"
                                                            />
                                                        </>
                                                    )}
                                                </>
                                            )}
                                            {state.academicTrack === 'Diploma / Lateral Entry' && (
                                                <>
                                                    <CustomSelect
                                                        title="Diploma Course"
                                                        options={qualificationOptionsForTrack(
                                                            'Diploma / Lateral Entry',
                                                            state.qualificationOptions
                                                        )}
                                                        value={state.academicForm.qualification}
                                                        onChange={(opt) => changeQualification(opt)}
                                                        placeholder="Select qualification"
                                                        loadMore={loadMoreQualificationList}
                                                        loading={state.qualificationLoading}
                                                    />
                                                    <TextInput title="Diploma Institution / Polytechnic" value={state.academicForm.school} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, school: v }) })} />
                                                    <TextInput title="Board (e.g. DOTE)" value={state.academicForm.board} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, board: v }) })} />
                                                    <TextInput title="Stream / Branch" value={state.academicForm.stream} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, stream: v }) })} />
                                                    <TextInput title="10th Marks / Percentage" value={state.academicForm.marks10th} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, marks10th: v }) })} />
                                                    <TextInput title="Passing Year" value={state.academicForm.batch} onChange={(v: string) => setState({ academicForm: ({ ...state.academicForm, batch: v }) })} />
                                                    {!state.resultPending && (
                                                        <>
                                                            <TextInput
                                                                title="Diploma Marks / CGPA"
                                                                value={state.academicForm.degreeMarks}
                                                                onChange={(v: string) => patchAcademic({ degreeMarks: v })}
                                                                placeholder="e.g. 8.2 CGPA or 82%"
                                                            />
                                                            <TextInput
                                                                title="Cutoff / Entrance Score"
                                                                value={state.academicForm.entranceScore}
                                                                onChange={(v: string) => patchAcademic({ entranceScore: v })}
                                                                placeholder="e.g. 87.5%"
                                                            />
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
                                                onClick={() => {
                                                    qualificationClearedRef.current = false;
                                                    setState({
                                                        editAcademic: false,
                                                        academicForm: buildAcademicFormFromContact(data),
                                                    });
                                                }}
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
                                                <FieldView label="School Type" value={data.schoolType || '-'} />
                                                <FieldView label="Institution" value={data.institution || '-'} />
                                                <FieldView
                                                    label="Stream"
                                                    value={
                                                        data.interestStream ||
                                                        state.admissionForm.interestStream?.label ||
                                                        '-'
                                                    }
                                                />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView
                                                    label="Degree Level"
                                                    value={
                                                        data.degreeLevel ||
                                                        state.admissionForm.degreeLevel?.label ||
                                                        '-'
                                                    }
                                                />
                                                <FieldView label="Course" value={data.course} valueClassName="detail-field-value--accent" />
                                                <FieldView label="Lead Source" value={data.leadSource || '-'   } />
                                            </div>
                                            <div className="space-y-5">
                                                <FieldView label="Application No." value={data.applicationNo || '-'} />
                                                <FieldView label="Hostel" value={data.hostel || '-'} />
                                            </div>
                                        </div>
                                        <div className="detail-strip border-t border-gray-100 px-5 py-4 dark:border-gray-800">
                                            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-3">
                                                <FieldView label="Transport" value={data.transport || '-'} />
                                                <FieldView label="Scholarship" value={data.scholarship || '-'} />
                                                <FieldView label="Admission Notes" value={data.admissionNotes || '-'} />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            <CustomSelect
                                                title="School Type"
                                                options={state.schoolTypeOptions}
                                                value={state.admissionForm.schoolType}
                                                onChange={(o) =>
                                                    setState({
                                                        admissionForm: {
                                                            ...state.admissionForm,
                                                            schoolType: o,
                                                        },
                                                    })
                                                }
                                                isClearable
                                                loading={state.schoolTypeLoading}
                                                loadMore={loadMoreSchoolTypeList}
                                            />
                                            <CustomSelect
                                                title="Preferred Institution"
                                                options={state.institutionOptions}
                                                value={state.admissionForm.institution}
                                                onChange={(o) => {
                                                    setState({
                                                        admissionForm: {
                                                            ...state.admissionForm,
                                                            institution: o,
                                                            interestStream: null,
                                                            degreeLevel: null,
                                                            course: null,
                                                        },
                                                        streamOptions: [],
                                                        streamPage: 1,
                                                        streamHasNext: null,
                                                        degreeLevelOptions: [],
                                                        degreeLevelPage: 1,
                                                        degreeLevelHasNext: null,
                                                        courseOptions: [],
                                                        coursePage: 1,
                                                        courseHasNext: null,
                                                    });
                                                    loadStreamList(o?.value ?? null);
                                                }}
                                                isClearable
                                                loading={state.institutionLoading}
                                                loadMore={loadMoreInstitutionList}
                                            />
                                            <CustomSelect
                                                title="Stream"
                                                options={state.streamOptions}
                                                value={state.admissionForm.interestStream}
                                                onChange={(o) => {
                                                    setState({
                                                        admissionForm: {
                                                            ...state.admissionForm,
                                                            interestStream: o,
                                                            degreeLevel: null,
                                                            course: null,
                                                        },
                                                        degreeLevelOptions: [],
                                                        degreeLevelPage: 1,
                                                        degreeLevelHasNext: null,
                                                        courseOptions: [],
                                                        coursePage: 1,
                                                        courseHasNext: null,
                                                    });
                                                    loadDegreeLevelList(o?.value ?? null);
                                                }}
                                                isClearable
                                                loading={state.streamLoading}
                                                loadMore={loadMoreStreamList}
                                                disabled={!state.admissionForm.institution?.value}
                                            />
                                            <CustomSelect
                                                title="Degree Level"
                                                options={state.degreeLevelOptions}
                                                value={state.admissionForm.degreeLevel}
                                                onChange={(o) => {
                                                    setState({
                                                        admissionForm: {
                                                            ...state.admissionForm,
                                                            degreeLevel: o,
                                                            course: null,
                                                        },
                                                    });
                                                    loadCourseList(
                                                        state.admissionForm.institution?.value,
                                                        state.admissionForm.interestStream?.value,
                                                        o?.value ?? null
                                                    );
                                                }}
                                                isClearable
                                                loading={state.degreeLevelLoading}
                                                loadMore={loadMoreDegreeLevelList}
                                                disabled={!state.admissionForm.interestStream?.value}
                                            />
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
                                                disabled={!state.admissionForm.degreeLevel?.value}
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
                                        <CustomSelect title="Reference Source" options={REFERENCE_OPTIONS} value={state.referenceForm.source} onChange={(o) => setState({ referenceForm: ({ ...state.referenceForm, source: o }) })} isClearable />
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
                                        <h3 className="detail-section-title">Documents ({state.documents.length}) <span className="!text-sm text-secondary !font-medium">(Optional)</span></h3>
                                        <p className="detail-section-helper">
                                             Upload 10th/12th/Diploma/UG Marksheet, Aadhaar Card, Transfer Certificate, or Other Documents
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
                                    className={`space-y-3 rounded-md border p-4 ${state.showUploadDocForm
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
                                                onChange={(o) => setState({ docType: o })}
                                                isClearable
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
                                                const uploadedByName =
                                                    doc.uploadedByName || doc.uploadedBy || '';
                                                const uploadedAtLabel = (() => {
                                                    if (!doc.uploadedAt) return '';
                                                    const uploaded = new Date(doc.uploadedAt);
                                                    if (Number.isNaN(uploaded.getTime())) return String(doc.uploadedAt);
                                                    const date = formatDisplayDate(doc.uploadedAt);
                                                    const time = uploaded.toLocaleTimeString('en-US', {
                                                        hour: 'numeric',
                                                        minute: '2-digit',
                                                    });
                                                    return `${date}, ${time}`;
                                                })();
                                                const uploadMeta = [
                                                    uploadedAtLabel ? `Uploaded ${uploadedAtLabel}` : '',
                                                    uploadedByName ? `by ${uploadedByName}` : '',
                                                ]
                                                    .filter(Boolean)
                                                    .join(' ');
                                                const fileUrl = (() => {
                                                    if (!doc.storagePath) return '';
                                                    if (/^https?:\/\//i.test(doc.storagePath)) return doc.storagePath;
                                                    const path = doc.storagePath.startsWith('/')
                                                        ? doc.storagePath
                                                        : `/${doc.storagePath}`;
                                                    try {
                                                        const apiBase = String(process.env.NEXT_PUBLIC_BASE_URL || '');
                                                        const origin = apiBase
                                                            ? new URL(apiBase, typeof window !== 'undefined' ? window.location.origin : 'http://localhost').origin
                                                            : '';
                                                        return `${origin}${path}`;
                                                    } catch {
                                                        return path;
                                                    }
                                                })();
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
                                                                {docTypeLabel} ·{' '}
                                                                {fileUrl ? (
                                                                    <a
                                                                        href={fileUrl}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-green hover:underline"
                                                                    >
                                                                        {doc.fileName}
                                                                    </a>
                                                                ) : (
                                                                    doc.fileName
                                                                )}
                                                                {sizeLabel ? ` (${sizeLabel})` : ''}
                                                            </div>
                                                            <div className="detail-field-label mt-0.5">
                                                                {[uploadMeta, doc.mimeType, doc.notes]
                                                                    .filter(Boolean)
                                                                    .join(' · ') || 'Uploaded'}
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

                <div className="shrink-0 border-t border-gray-200 bg-white px-5 py-3 dark:border-gray-800 dark:bg-[#0e1726]">
                    <div className="flex justify-end">
                        <button
                            type="button"
                            className="btn-modal-solid"
                            onClick={() => setState({ showUpdateStage: true })}
                        >
                            <LogIn className="!h-3.5 !w-3.5" />
                            Update Stage
                        </button>
                    </div>
                </div>
            </div>

            <UpdateAdmissionStageModal
                open={state.showUpdateStage}
                onClose={() => setState({ showUpdateStage: false })}
                contactId={
                    state.resolvedContactId ??
                    (/^\d+$/.test(String(data.id ?? '')) ? data.id : null)
                }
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
                    state.admissionForm.institution ||
                    (data.institutionId != null
                        ? {
                            value: data.institutionId,
                            label: data.institution || String(data.institutionId),
                        }
                        : data.institution &&
                            data.institution !== '-' &&
                            data.institution !== '—'
                            ? { value: data.institution, label: data.institution }
                            : null)
                }
                initialCourse={
                    state.admissionForm.course ||
                    (data.courseId != null
                        ? {
                            value: data.courseId,
                            label:
                                data.course && data.course !== '-' && data.course !== '—'
                                    ? data.course
                                    : String(data.courseId),
                        }
                        : data.course && data.course !== '-' && data.course !== '—'
                            ? { value: data.course, label: data.course }
                            : null)
                }
                initialCallOutcome={data.lastOutcome || data.callOutcome || null}
                initialRemarks={data.remarks || null}
                initialConversationSummary={data.remarks || data.nextAction || null}
                initialReason={data.remarks || null}
                initialFollowUpDate={data.nextFollowUpDate || data.counsellingFollowUpDate || null}
                initialFollowUpTime={data.nextFollowUpTime || data.counsellingFollowUpTime || null}
                initialScheduleFollowUp={Boolean(data.nextFollowUpDate || data.counsellingFollowUpDate)}
                initialCounsellorId={
                    data.upcomingCounsellingAppointment?.counsellorId ??
                    (data as any)?.counsellorId ??
                    (data as any)?.counsellor_id ??
                    null
                }
                initialCounsellorName={
                    data.upcomingCounsellingAppointment?.counsellorName ||
                    (data as any)?.counsellorName ||
                    data.referredByStaffName ||
                    null
                }
                initialSessionMode={data.upcomingCounsellingAppointment?.mode || null}
                initialAppointmentDate={data.upcomingCounsellingAppointment?.date || null}
                initialAppointmentTime={data.upcomingCounsellingAppointment?.time || null}
                initialCounsellingReason={
                    data.referralReason || data.counsellingRemark || data.remarks || null
                }
                initialApplicationNo={
                    data.applicationNo && data.applicationNo !== '-' ? data.applicationNo : null
                }
                initialApplicationNotes={data.admissionNotes && data.admissionNotes !== '-' ? data.admissionNotes : null}
                mode={mode}
                onConfirm={({ stage, reason }) => {
                    const nextLabel = String(stage.label || '').trim();
                    if (!nextLabel) return;
                    setState({
                        contactUpdatedPendingStage: false,
                        currentStage: nextLabel,
                        stageHistory: [
                            {
                                id: `stage-${Date.now()}`,
                                toStage: nextLabel,
                                fromStage: state.currentStage || '—',
                                summary: reason?.trim() || '',
                                displayTime: new Date().toLocaleString('en-GB', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                }),
                                changedByName:
                                    data.owner && data.owner !== '-' ? data.owner : 'Admin',
                                changedByRole: '',
                                isCurrent: true,
                            },
                            ...state.stageHistory.map((s) => ({ ...s, isCurrent: false })),
                        ],
                    });
                    refreshSidebarRelatedData(data.id);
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
                qualificationId={data.qualificationId}
                statusBadge={state.currentStage}
                institutionShort={
                    data.institution && data.institution !== '-'
                        ? data.institution.split('—')[0]?.trim().split(' ')[0] || data.institution
                        : undefined
                }
                institutionId={data.institutionId}
                course={data.course && data.course !== '-' ? data.course : undefined}
                courseId={data.courseId}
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
                callsAttempted={
                    callCountDetail && String(callCountDetail.id) === String(contactDetailId ?? data.id ?? '')
                        ? callCountDetail.count
                        : 0
                }
                callsConnected={data.callsConnected}
                scheduledAt={
                    data.nextFollowUpDate ? formatDisplayDate(data.nextFollowUpDate) : undefined
                }
                onSaved={() => {
                    setState({ contactUpdatedPendingStage: true });
                    refreshSidebarRelatedData(data.id);
                    if (data.id != null && onContactUpdated) {
                        Promise.resolve(onContactUpdated(data.id)).catch(() => null);
                    }
                }}
            />

            <SiblingConflictModal
                open={Boolean(state.siblingConflict)}
                conflict={state.siblingConflict}
                approving={state.siblingApproving}
                onCancel={clearSiblingConflict}
                onApproveSibling={() => {
                    void handleApproveSiblingUpdate();
                }}
            />

            <SiblingOverviewModal
                open={Boolean(state.viewSiblingMatch)}
                match={state.viewSiblingMatch}
                onClose={() => setState({ viewSiblingMatch: null })}
            />
        </div>
    );

    const portalTarget = typeof document !== 'undefined' ? document.getElementById('modal-portal') || document.body : null;
    return portalTarget ? ReactDOM.createPortal(drawerContent, portalTarget) : drawerContent;
};

export default ContactDetailSidebar;
