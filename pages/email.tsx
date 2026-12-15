import React, { useEffect, useMemo, useRef } from 'react';
import ReactDOM from 'react-dom';
import Head from 'next/head';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import moment from 'moment';
import {
    Inbox,
    Send,
    FileEdit,
    Pencil,
    BookOpen,
    History,
    Mail,
    Search,
    Calendar,
    Eye,
    MoreHorizontal,
    CornerUpLeft,
    RotateCcw,
    User,
    Trash2,
    Save,
    X,
    Paperclip,
    FileText,
    ArrowLeft,
    ArrowLeftCircle,
    Download,
    Film,
    Image as ImageIcon,
    Music,
} from 'lucide-react';
import { DataTable } from 'mantine-datatable';
import DatePicker from 'react-datepicker';
import TextInput from '@/components/TextInput';
import CustomSelect from '@/components/Select';
import Pagination from '@/common_component/pagination';
import Modal from '@/common_component/modal';
import ContactDetailSidebar, { ContactDetailData } from '@/components/KAHE/ContactDetailSidebar';
import { confirmAction, Failure, Success, useSetState } from '@/utils/functions.utils';
import useDebounce from '@/common_component/useDebounce';
import Models from '@/imports/models.import';
import 'react-quill/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

const EMAIL_EDITOR_MODULES = {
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

const EMAIL_EDITOR_FORMATS = ['header', 'bold', 'italic', 'underline', 'strike', 'color', 'background', 'list', 'bullet', 'indent', 'align', 'link'];

const isEmptyHtmlBody = (html?: string) => {
    if (!html) return true;
    const text = String(html)
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return !text;
};

const hasRealHtmlTags = (value?: string) => {
    const str = String(value || '');
    return /<\/(?:p|div|br|span|strong|em|b|i|u|ul|ol|li|a|table|thead|tbody|tr|td|th|h[1-6]|blockquote|pre)\b[^>]*>|<(?:p|div|br|hr|span|strong|em|b|i|u|ul|ol|li|a|table|tr|td|th|h[1-6]|blockquote|pre|html|body)(?:\s+[^>]*)?\/?>/i.test(
        str
    );
};

const normalizePlainEmailText = (text?: string) =>
    String(text || '')
        .replace(/\r\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

const htmlToPlainText = (html?: string) => {
    if (!html) return '';
    const raw = String(html).replace(/\r\n/g, '\n');
    if (!hasRealHtmlTags(raw)) {
        return raw.replace(/\n{3,}/g, '\n\n').trim();
    }
    return raw
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<\/div>/gi, '\n')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\s+\n/g, '\n')
        .replace(/\n\s+/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .trim();
};

const plainTextToHtml = (text?: string) => {
    const value = normalizePlainEmailText(text);
    if (!value) return '';
    if (hasRealHtmlTags(value)) return value;
    return value
        .split(/\n/)
        .map((line) => `<p>${line ? line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : '<br>'}</p>`)
        .join('');
};

const cleanEmailSubject = (subject?: string) => {
    return String(subject || '')
        .replace(/^\s*\*{0,2}\s*Subject\s*:\s*\*{0,2}\s*/i, '')
        .trim();
};

const EmailHtmlBody = ({
    html,
    isHtml,
    className = '',
}: {
    html?: string;
    isHtml?: boolean;
    className?: string;
}) => {
    const content = String(html || '').trim();
    if (!content) {
        return (
            <div className={className}>
                <p className="text-secondary">(Empty message body)</p>
            </div>
        );
    }
    const renderAsHtml = isHtml === true || (isHtml !== false && hasRealHtmlTags(content));
    if (!renderAsHtml) {
        return (
            <div className={`email-compose-preview ql-editor whitespace-pre-line ${className}`}>
                {normalizePlainEmailText(content)}
            </div>
        );
    }
    return <div className={`email-compose-preview ql-editor ${className}`} dangerouslySetInnerHTML={{ __html: content }} />;
};

type EmailThreadDirection = 'outgoing' | 'incoming';

interface EmailThreadPart {
    id: string;
    direction: EmailThreadDirection;
    author: string;
    timeLabel: string;
    body: string;
}

interface EmailAttachmentItem {
    id: string;
    fileName: string;
    contentType: string;
    size: number;
    url: string;
}

interface EmailThreadMessage {
    id: string;
    direction: EmailThreadDirection;
    author: string;
    from_email: string;
    to_email: string;
    subject: string;
    timeLabel: string;
    body: string;
    isHtml: boolean;
    status: string;
    templateName?: string;
    attachments?: EmailAttachmentItem[];
}

const guessEmailAttachmentContentType = (fileName: string, contentType?: string) => {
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
    return 'application/octet-stream';
};

const mapEmailAttachments = (source: any): EmailAttachmentItem[] => {
    if (!source) return [];
    const out: EmailAttachmentItem[] = [];
    const seenUrls = new Set<string>();
    const push = (raw: any, fallbackUrl?: string) => {
        const url = String(raw?.url || raw?.fileUrl || fallbackUrl || '').trim();
        const fileName = String(
            raw?.fileName || raw?.filename || raw?.name || url.split('/').pop() || 'Attachment'
        ).trim();
        if (!url && !fileName) return;
        // Dedupe by URL — attachmentUrls mirrors attachments with storage filenames
        const urlKey = url || `name:${fileName}`;
        if (seenUrls.has(urlKey)) return;
        seenUrls.add(urlKey);
        out.push({
            id: String(raw?.id ?? urlKey),
            fileName,
            contentType: guessEmailAttachmentContentType(fileName, raw?.contentType || raw?.mimeType),
            size: Number(raw?.size || 0) || 0,
            url,
        });
    };
    const list = source?.attachments ?? source?.files ?? [];
    if (Array.isArray(list)) list.forEach((att) => push(att));
    const urls = source?.attachmentUrls ?? source?.attachment_urls ?? [];
    if (Array.isArray(urls)) {
        urls.forEach((u) => {
            if (typeof u === 'string' && u.trim()) push({ url: u.trim() }, u.trim());
        });
    }
    return out;
};

const getEmailAttachmentKind = (contentType: string, fileName: string) => {
    const type = String(contentType || '').toLowerCase();
    const name = String(fileName || '').toLowerCase();
    if (type.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name)) return 'image';
    if (type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(name)) return 'video';
    if (type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|aac)$/i.test(name)) return 'audio';
    if (type.includes('pdf') || name.endsWith('.pdf')) return 'pdf';
    return 'file';
};

const EmailAttachmentsBlock = ({ attachments }: { attachments?: EmailAttachmentItem[] }) => {
    if (!attachments?.length) return null;
    return (
        <div className="mt-3 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-secondary">
                Attachments ({attachments.length})
            </p>
            <div className="flex flex-col gap-2">
                {attachments.map((att) => {
                    const kind = getEmailAttachmentKind(att.contentType, att.fileName);
                    const Icon =
                        kind === 'image'
                            ? ImageIcon
                            : kind === 'video'
                              ? Film
                              : kind === 'audio'
                                ? Music
                                : kind === 'pdf'
                                  ? FileText
                                  : Paperclip;
                    return (
                        <div
                            key={att.id}
                            className="flex items-center justify-between gap-3 rounded-md border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-[#0e1726]"
                        >
                            <div className="flex min-w-0 items-center gap-2.5">
                                <Icon className="text-dgreen h-4 w-4 shrink-0" />
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-medium text-primary dark:text-white">
                                        {att.fileName}
                                    </p>
                                    <p className="text-[11px] text-secondary">
                                        {att.contentType || 'file'}
                                        {att.size > 0 ? ` · ${formatFileSize(att.size)}` : ''}
                                    </p>
                                </div>
                            </div>
                            {att.url ? (
                                <a
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download={att.fileName}
                                    className="btn-sm-outline inline-flex shrink-0 items-center gap-1.5"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download</span>
                                </a>
                            ) : null}
                        </div>
                    );
                })}
            </div>
            <div className="space-y-2">
                {attachments.map((att) => {
                    const kind = getEmailAttachmentKind(att.contentType, att.fileName);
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
                                    className="max-h-56 w-full bg-[#f8faf9] object-contain"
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
                                className="max-h-64 w-full rounded-md border border-gray-200 bg-black dark:border-gray-700"
                            >
                                <track kind="captions" />
                            </video>
                        );
                    }
                    if (kind === 'audio') {
                        return <audio key={`preview-${att.id}`} src={att.url} controls className="w-full" />;
                    }
                    return null;
                })}
            </div>
        </div>
    );
};

/** Split a body that contains quoted reply history into Gmail-style thread parts (newest → oldest). */
const parseEmailThreadParts = (
    bodyHtml: string,
    opts: {
        rootDirection: EmailThreadDirection;
        rootAuthor: string;
        rootTime?: string;
        peerAuthor?: string;
        staffAuthor?: string;
    }
): EmailThreadPart[] => {
    const plain = htmlToPlainText(bodyHtml);
    if (!plain.trim()) return [];

    // Matches: "---\nOn ... wrote:" or "On ... wrote:"
    const headerRe = /(?:^|\n)(?:-{2,}\s*\n)?On\s+(.+?)\s+wrote:\s*(?=\n|$)/gi;
    const headers: { index: number; end: number; meta: string }[] = [];
    let match: RegExpExecArray | null;
    while ((match = headerRe.exec(plain)) !== null) {
        headers.push({
            index: match.index + (match[0].startsWith('\n') ? 1 : 0),
            end: match.index + match[0].length,
            meta: String(match[1] || '').trim(),
        });
    }

    const stripQuoteMarks = (text: string) =>
        String(text || '')
            .replace(/^>\s?/gm, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();

    const authorFromMeta = (meta: string, direction: EmailThreadDirection) => {
        const afterComma = meta.match(/,\s*([^,]+)$/);
        if (afterComma?.[1]?.trim()) return afterComma[1].trim();
        if (direction === 'incoming') return opts.peerAuthor || 'Student';
        return opts.staffAuthor || opts.rootAuthor || 'Staff';
    };

    if (headers.length === 0) {
        return [
            {
                id: 'part-0',
                direction: opts.rootDirection,
                author: opts.rootAuthor,
                timeLabel: opts.rootTime || '',
                body: plain,
            },
        ];
    }

    const newestFirst: EmailThreadPart[] = [];
    const firstRaw = plain.slice(0, headers[0].index).replace(/\n?-{2,}\s*$/, '').trim();
    if (firstRaw) {
        newestFirst.push({
            id: 'part-0',
            direction: opts.rootDirection,
            author: opts.rootAuthor,
            timeLabel: opts.rootTime || '',
            body: stripQuoteMarks(firstRaw),
        });
    }

    for (let i = 0; i < headers.length; i++) {
        const start = headers[i].end;
        const end = i + 1 < headers.length ? headers[i + 1].index : plain.length;
        const segmentBody = stripQuoteMarks(plain.slice(start, end));
        if (!segmentBody) continue;

        // After an outgoing root, first quote is usually the peer (incoming), then staff, …
        const direction: EmailThreadDirection =
            i % 2 === 0
                ? opts.rootDirection === 'outgoing'
                    ? 'incoming'
                    : 'outgoing'
                : opts.rootDirection;

        newestFirst.push({
            id: `part-${i + 1}`,
            direction,
            author: authorFromMeta(headers[i].meta, direction),
            timeLabel: headers[i].meta,
            body: segmentBody,
        });
    }

    return newestFirst;
};

/** Gmail-style conversation: oldest at top, newest near reply. */
const EmailThreadView = ({
    body,
    threadMessages,
    rootDirection,
    rootAuthor,
    rootTime,
    peerAuthor,
    staffAuthor,
    className = '',
}: {
    body?: string;
    threadMessages?: EmailThreadMessage[];
    rootDirection: EmailThreadDirection;
    rootAuthor: string;
    rootTime?: string;
    peerAuthor?: string;
    staffAuthor?: string;
    className?: string;
}) => {
    const parts: (EmailThreadPart & {
        isHtml?: boolean;
        templateName?: string;
        from_email?: string;
        attachments?: EmailAttachmentItem[];
    })[] =
        threadMessages && threadMessages.length > 0
            ? threadMessages.map((m) => ({
                  id: m.id,
                  direction: m.direction,
                  author: m.author,
                  timeLabel: m.timeLabel,
                  body: m.body,
                  isHtml: m.isHtml,
                  templateName: m.templateName,
                  from_email: m.from_email,
                  attachments: m.attachments || [],
              }))
            : [
                  ...parseEmailThreadParts(String(body || ''), {
                      rootDirection,
                      rootAuthor,
                      rootTime,
                      peerAuthor,
                      staffAuthor,
                  }),
              ].reverse();

    if (parts.length === 0) {
        return (
            <div className={className}>
                <p className="text-secondary">(Empty message body)</p>
            </div>
        );
    }

    // Single part with no quote history — keep simple body render
    if (parts.length === 1) {
        return (
            <div
                className={`rounded-md border border-gray-200 bg-white p-3.5 text-[13px] leading-relaxed text-primary dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200 ${className}`}
            >
                <EmailHtmlBody html={parts[0].body} isHtml={parts[0].isHtml} className="!p-0" />
                <EmailAttachmentsBlock attachments={parts[0].attachments} />
            </div>
        );
    }

    return (
        <div className={`custom-scroll space-y-3 overflow-y-auto ${className}`}>
            {parts.map((part) => {
                const isOut = part.direction === 'outgoing';
                return (
                    <div
                        key={part.id}
                        className={`rounded-md border p-3.5 text-[13px] leading-relaxed ${
                            isOut
                                ? 'ml-4 border-[#c5e0d0] bg-[#f3faf6] dark:border-[#2c4a39] dark:bg-[#14281c]'
                                : 'mr-4 border-gray-200 bg-[#f8faf9] dark:border-gray-700 dark:bg-[#121e32]'
                        }`}
                    >
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className={`inline-flex rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                        isOut
                                            ? 'bg-[#d1e5d8] text-[#1a5c38] dark:bg-[#1f3d2c] dark:text-[#8fd4ad]'
                                            : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                                    }`}
                                >
                                    {isOut ? 'Sent' : 'Received'}
                                </span>
                                <span className="font-semibold text-primary dark:text-white">{part.author}</span>
                                {part.from_email ? (
                                    <span className="text-[11px] text-secondary">&lt;{part.from_email}&gt;</span>
                                ) : null}
                                {part.attachments && part.attachments.length > 0 ? (
                                    <span className="text-dgreen inline-flex items-center gap-1 text-[11px] font-medium">
                                        <Paperclip className="h-3 w-3" />
                                        {part.attachments.length}
                                    </span>
                                ) : null}
                            </div>
                            {part.timeLabel ? (
                                <span className="text-[11px] text-secondary">{part.timeLabel}</span>
                            ) : null}
                        </div>
                        <EmailHtmlBody html={part.body} isHtml={part.isHtml} className="!p-0" />
                        <EmailAttachmentsBlock attachments={part.attachments} />
                    </div>
                );
            })}
        </div>
    );
};

/** Preview snippet = newest message only (hide quoted history in tables). */
const getLatestEmailSnippet = (body?: string) => {
    const parts = parseEmailThreadParts(String(body || ''), {
        rootDirection: 'outgoing',
        rootAuthor: '',
    });
    return htmlToPlainText(parts[0]?.body || body || '');
};

interface ComposeAttachment {
    id: string;
    file: File;
    name: string;
    size: number;
    type: string;
}

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB per file
const MAX_ATTACHMENTS = 10;

const formatFileSize = (bytes: number) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

// =============================================================================
// TYPES & SAMPLE DATA
// =============================================================================

type EmailTab = 'inbox' | 'sent' | 'drafts' | 'compose' | 'templates' | 'history';
type PeriodOption = 'All' | 'Today' | 'This Week' | 'This Month' | 'This Year' | 'Custom';

interface StudentRecipient {
    id: string;
    student_name: string;
    record_number: string;
    email: string;
    mobile: string;
    city: string;
    institution: string;
    course: string;
    statusBadge: string;
}

interface InboxEmail {
    id: string;
    student_id: string;
    student_name: string;
    record_number: string;
    from_email: string;
    to_email: string;
    subject: string;
    body: string;
    received_at: string;
    received_date: string;
    state: 'Read' | 'Unread';
    message_count?: number;
    thread_messages?: EmailThreadMessage[];
}

interface SentEmail {
    id: string;
    student_id: string;
    student_name: string;
    record_number: string;
    from_email: string;
    to_email: string;
    subject: string;
    template_name: string;
    body: string;
    sent_by: string;
    sent_at: string;
    sent_date: string;
    status: string;
    message_count?: number;
    thread_messages?: EmailThreadMessage[];
}

interface DraftEmail {
    id: string;
    student_id: string;
    student_name: string;
    record_number: string;
    to_email: string;
    subject: string;
    template_name: string;
    body: string;
    saved_at: string;
}

interface EmailTemplate {
    id: string;
    name: string;
    category: string;
    subject: string;
    body: string;
}

interface HistoryEmail {
    id: string;
    direction: 'Received' | 'Sent';
    student_id: string;
    student_name: string;
    record_number: string;
    email: string;
    subject: string;
    body: string;
    staff_or_sender: string;
    timestamp: string;
    date: string;
    status: string;
    inboxRef?: InboxEmail;
    sentRef?: SentEmail;
}

const PERIOD_OPTIONS: PeriodOption[] = ['All', 'Today', 'This Week', 'This Month', 'This Year', 'Custom'];

const EMPTY_STUDENT: StudentRecipient = {
    id: '',
    student_name: 'Select a student',
    record_number: '—',
    email: '',
    mobile: '',
    city: '',
    institution: '',
    course: '',
    statusBadge: '',
};

const mapContactToStudentRecipient = (item: any): StudentRecipient => {
    const cityRaw = item?.city?.city_name || item?.city || '';
    return {
        id: String(item?.id ?? ''),
        student_name: String(item?.studentName || item?.student_name || 'Student'),
        record_number: String(item?.enquiryId || item?.record_number || item?.record_no || item?.enquiry_id || (item?.id ? `KRP-2026-${String(item.id).padStart(5, '0')}` : '—')),
        email: String(item?.email || item?.student_email || item?.email_id || ''),
        mobile: String(item?.mobile || item?.phone_number || ''),
        city: String(cityRaw || '—'),
        institution: String(item?.interestedInstitution || item?.preferred_institution?.name || item?.institution || '—'),
        course: String(item?.interestedCourse || item?.target_course || item?.course_specialization?.name || '—'),
        statusBadge: String(item?.admissionStage || item?.status?.status || item?.status || ''),
    };
};

const mapApiEmailTemplate = (item: any): EmailTemplate => ({
    id: String(item?.id ?? ''),
    name: String(item?.name || 'Untitled template'),
    category: String(item?.category || 'General'),
    subject: String(item?.subject || ''),
    body: String(item?.body || ''),
});

// =============================================================================
// HELPERS
// =============================================================================

const getPeriodDates = (period: PeriodOption): { from: Date | null; to: Date | null } => {
    const today = moment().endOf('day');
    switch (period) {
        case 'Today':
            return { from: moment().startOf('day').toDate(), to: today.toDate() };
        case 'This Week':
            return { from: moment().startOf('week').toDate(), to: today.toDate() };
        case 'This Month':
            return { from: moment().startOf('month').toDate(), to: today.toDate() };
        case 'This Year':
            return { from: moment().startOf('year').toDate(), to: today.toDate() };
        default:
            return { from: null, to: null };
    }
};

const formatCategoryLabel = (category?: string) => {
    const value = String(category || '').trim();
    if (!value) return 'General';
    return value.charAt(0).toUpperCase() + value.slice(1);
};

const applyTemplateVars = (text: string, student: StudentRecipient) =>
    text
        .replace(/\{\{student_name\}\}/g, student.student_name)
        .replace(/\{\{course\}\}/g, student.course)
        .replace(/\{\{institution\}\}/g, student.institution)
        .replace(/\{\{record_number\}\}/g, student.record_number)
        .replace(/\{\{enquiry_id\}\}/g, student.record_number)
        .replace(/\{\{academic_year\}\}/g, 'AY 2026–27')
        .replace(/\{name\}/g, student.student_name)
        .replace(/\{email\}/g, student.email || '')
        .replace(/\{course\}/g, student.course)
        .replace(/\{institution\}/g, student.institution)
        .replace(/\{enquiry_id\}/g, student.record_number);

const formatEmailTimestamp = (iso?: string | null) => {
    if (!iso) return '';
    const m = moment(iso);
    if (!m.isValid()) return String(iso);
    return m.format('YYYY-MM-DD · hh:mm A');
};

const formatEmailDate = (iso?: string | null) => {
    if (!iso) return '';
    const m = moment(iso);
    if (!m.isValid()) return String(iso);
    return m.format('YYYY-MM-DD');
};

const resolveEmailDirection = (item: any): 'Received' | 'Sent' => {
    const raw = String(item?.folder || item?.direction || item?.type || '').toLowerCase();
    if (['inbox', 'received', 'incoming', 'receive', 'in'].includes(raw)) return 'Received';
    if (['sent', 'outgoing', 'outbox', 'send', 'out'].includes(raw)) return 'Sent';
    if (item?.receivedAt || item?.read !== undefined) return 'Received';
    return 'Sent';
};

const stripQuotedReplyBody = (rawBody: string, isHtml: boolean) => {
    if (isHtml) {
        return String(rawBody || '').trim();
    }
    const normalized = normalizePlainEmailText(rawBody);
    const match = normalized.match(
        /(?:^|\n)(?:-{2,}\s*\n)?On\s+[^\n]+(?:\n[^\n]{0,120})?\s+wrote:\s*(?=\n|$)/i
    );
    if (!match || match.index === undefined) return normalized;
    const head = normalized.slice(0, match.index).replace(/\n?-{2,}\s*$/, '').trim();
    return head || normalized;
};

const mapApiThreadMessages = (rawList: any): EmailThreadMessage[] => {
    if (!Array.isArray(rawList) || rawList.length === 0) return [];
    const mapped = rawList.map((msg: any, idx: number) => {
        const direction: EmailThreadDirection =
            resolveEmailDirection(msg) === 'Received' ? 'incoming' : 'outgoing';
        const rawBody = String(msg?.body ?? msg?.html ?? msg?.text ?? '');
        const isHtml = msg?.isHtml === true || (msg?.isHtml !== false && hasRealHtmlTags(rawBody));
        const cleanBody = rawList.length > 1 ? stripQuotedReplyBody(rawBody, isHtml) : isHtml ? rawBody : normalizePlainEmailText(rawBody);
        const when = msg?.sentAt || msg?.receivedAt || msg?.createdAt || '';
        const author =
            direction === 'incoming'
                ? String(msg?.sentByName || msg?.studentName || msg?.fromEmail || 'Student').trim()
                : String(msg?.sentByName || msg?.fromEmail || 'Staff').trim();

        return {
            id: String(msg?.id ?? `thread-${idx}`),
            direction,
            author,
            from_email: String(msg?.fromEmail || ''),
            to_email: String(msg?.toEmail || ''),
            subject: String(msg?.subject || ''),
            timeLabel: formatEmailTimestamp(when),
            _sortTs: when ? new Date(when).getTime() : idx,
            body: cleanBody,
            isHtml,
            status: String(msg?.status || (direction === 'incoming' ? 'Received' : 'Sent')),
            templateName: msg?.templateName ? String(msg.templateName) : undefined,
            attachments: mapEmailAttachments(msg),
        };
    });

    return mapped
        .sort((a, b) => (Number.isFinite(a._sortTs) && Number.isFinite(b._sortTs) ? a._sortTs - b._sortTs : 0))
        .map(({ _sortTs, ...rest }) => rest);
};

const mapApiEmailToInbox = (item: any): InboxEmail => {
    const sentAt = item?.sentAt || item?.receivedAt || item?.createdAt || '';
    return {
        id: String(item?.id ?? ''),
        student_id: String(item?.contactId ?? ''),
        student_name: String(item?.studentName || 'Unknown'),
        record_number: String(item?.enquiryId || item?.contactId || '—'),
        from_email: String(item?.fromEmail || ''),
        to_email: String(item?.toEmail || ''),
        subject: String(item?.subject || ''),
        body: String(item?.body || ''),
        received_at: formatEmailTimestamp(sentAt),
        received_date: formatEmailDate(sentAt),
        state: item?.read === true || String(item?.status || '').toLowerCase() === 'read' ? 'Read' : 'Unread',
        message_count:
            typeof (item?.messageCount ?? item?.message_count) === 'number'
                ? (item?.messageCount ?? item?.message_count)
                : undefined,
        thread_messages: mapApiThreadMessages(item?.threadMessages ?? item?.thread_messages),
    };
};

const mapApiEmailToSent = (item: any): SentEmail => {
    const sentAt = item?.sentAt || item?.createdAt || '';
    return {
        id: String(item?.id ?? ''),
        student_id: String(item?.contactId ?? ''),
        student_name: String(item?.studentName || 'Unknown'),
        record_number: String(item?.enquiryId || item?.contactId || '—'),
        from_email: String(item?.fromEmail || ''),
        to_email: String(item?.toEmail || ''),
        subject: String(item?.subject || ''),
        template_name: String(item?.templateName || item?.template_name || ''),
        body: String(item?.body || ''),
        sent_by: String(item?.sentByName || item?.fromEmail || 'Staff'),
        sent_at: formatEmailTimestamp(sentAt),
        sent_date: formatEmailDate(sentAt),
        status: String(item?.status || 'Sent'),
        message_count:
            typeof (item?.messageCount ?? item?.message_count) === 'number'
                ? (item?.messageCount ?? item?.message_count)
                : undefined,
        thread_messages: mapApiThreadMessages(item?.threadMessages ?? item?.thread_messages),
    };
};

const mapApiEmailToDraft = (item: any): DraftEmail => {
    // API: id, contactId, staffId, studentName, toEmail, subject, body, templateName, updatedAt
    const savedAt = item?.updatedAt || '';
    return {
        id: String(item?.id ?? ''),
        student_id: String(item?.contactId ?? ''),
        student_name: String(item?.studentName || 'Unknown'),
        record_number: String(item?.contactId || '—'),
        to_email: String(item?.toEmail || ''),
        subject: String(item?.subject || ''),
        template_name: String(item?.templateName || ''),
        body: String(item?.body || ''),
        saved_at: formatEmailTimestamp(savedAt),
    };
};

const mapApiEmailToHistory = (item: any): HistoryEmail => {
    const direction = resolveEmailDirection(item);
    const when = item?.sentAt || item?.receivedAt || item?.createdAt || '';
    const inboxRef = direction === 'Received' ? mapApiEmailToInbox(item) : undefined;
    const sentRef = direction === 'Sent' ? mapApiEmailToSent(item) : undefined;
    return {
        id: String(item?.id ?? ''),
        direction,
        student_id: String(item?.contactId ?? ''),
        student_name: String(item?.studentName || 'Unknown'),
        record_number: String(item?.enquiryId || item?.contactId || '—'),
        email: direction === 'Received' ? String(item?.fromEmail || '') : String(item?.toEmail || ''),
        subject: String(item?.subject || ''),
        body: String(item?.body || ''),
        staff_or_sender: direction === 'Received' ? String(item?.studentName || item?.fromEmail || 'Student') : String(item?.sentByName || item?.fromEmail || 'Staff'),
        timestamp: formatEmailTimestamp(when),
        date: formatEmailDate(when),
        status: direction === 'Received' ? (item?.read === true || String(item?.status || '').toLowerCase() === 'read' ? 'Read' : 'Unread') : String(item?.status || 'Sent'),
        inboxRef,
        sentRef,
    };
};

const RangeDateButton = React.forwardRef<HTMLButtonElement, { date?: Date | null; onClick?: () => void }>(({ onClick, date }, ref) => (
    <button type="button" ref={ref} onClick={onClick} className="btn-date">
        <span>{date ? moment(date).format('DD / MM / YYYY') : 'DD / MM / YYYY'}</span>
        <Calendar />
    </button>
));
RangeDateButton.displayName = 'RangeDateButton';

// =============================================================================
// PAGE COMPONENT
// =============================================================================

const EmailPage = () => {
    const router = useRouter();
    const [state, setState] = useSetState({
        activeTab: 'inbox' as EmailTab,
        datePeriod: 'All' as PeriodOption,
        from_date: null as Date | null,
        to_date: null as Date | null,
        search: '',
        studentSearch: '',
        templateSearch: '',
        templateCategory: 'All',
        currentPage: 1,
        recordsPerPage: 10,

        inbox: [] as InboxEmail[],
        sent: [] as SentEmail[],
        drafts: [] as DraftEmail[],
        history: [] as HistoryEmail[],
        inboxTotal: 0,
        sentTotal: 0,
        draftsTotal: 0,
        historyTotal: 0,
        isLoadingEmails: false,

        // Row action menu portal
        openMenuId: null as string | null,
        menuKind: null as 'inbox' | 'sent' | 'history' | null,
        menuPos: null as { top: number; left: number; openUp: boolean } | null,

        // View modals
        viewingInbox: null as InboxEmail | null,
        viewingSent: null as SentEmail | null,

        // Profile sidebar
        profileStudent: null as StudentRecipient | null,

        // Compose recipients (from contacts.list)
        students: [] as StudentRecipient[],
        studentsTotal: 0,
        isLoadingStudents: false,

        // Email templates (from email_templates API)
        templates: [] as EmailTemplate[],
        templatesTotal: 0,
        isLoadingTemplates: false,

        // Compose state
        selectedStudentId: '',
        composeTo: '',
        composeTemplate: '',
        composeTemplateId: '' as string,
        composeSubject: '',
        composeBody: '',
        composeAttachments: [] as ComposeAttachment[],
        editingDraftId: null as string | null,
        isOpenPreview: false,
        isSavingDraft: false,
        isSendingEmail: false,
        /** Compose form inside inbox/sent view modal */
        modalComposeMode: false,
    });

    const attachmentInputRef = useRef<HTMLInputElement | null>(null);

    // useSetState recreates its setter, so only route changes should rerun this effect.
    useEffect(() => {
        const recipient = router.query.to;
        if (!router.isReady || router.query.tab !== 'compose') return;

        setState({
            activeTab: 'compose',
            ...(typeof recipient === 'string' ? { composeTo: recipient } : {}),
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [router.isReady, router.query.tab, router.query.to]);

    const debouncedSearch = useDebounce(state.search, 250);
    const debouncedStudentSearch = useDebounce(state.studentSearch, 200);
    const debouncedTemplateSearch = useDebounce(state.templateSearch, 250);

    const loadStudentRecipients = async (search = debouncedStudentSearch) => {
        setState({ isLoadingStudents: true });
        try {
            const body: any = {
                page_size: 50,
                pagination: true,
            };
            if (search && String(search).trim()) {
                body.search = String(search).trim();
            }
            const res: any = await Models.contacts.list(1, body);
            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(rawList) ? rawList : []).map(mapContactToStudentRecipient);
            const meta = res?.meta || {};
            const total = Number(meta.total ?? res?.count ?? mapped.length);

            const stillSelected = mapped.find((s: StudentRecipient) => s.id === state.selectedStudentId);
            const matchByEmail = state.composeTo ? mapped.find((s: StudentRecipient) => s.email && s.email.toLowerCase() === String(state.composeTo).toLowerCase()) : null;
            const preferred = stillSelected || matchByEmail || mapped.find((s: StudentRecipient) => s.email) || mapped[0] || null;

            setState({
                students: mapped,
                studentsTotal: total,
                isLoadingStudents: false,
                ...(preferred && !stillSelected
                    ? {
                          selectedStudentId: preferred.id,
                          ...(!state.composeTo ? { composeTo: preferred.email || '' } : {}),
                      }
                    : {}),
                ...(!preferred ? { selectedStudentId: '' } : {}),
            });
        } catch (error) {
            console.error('loadStudentRecipients error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to load student recipients.');
            setState({ students: [], studentsTotal: 0, isLoadingStudents: false });
        }
    };

    useEffect(() => {
        if (state.activeTab !== 'compose') return;
        loadStudentRecipients(debouncedStudentSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.activeTab, debouncedStudentSearch]);

    const DATE_PRESET_MAP: Record<PeriodOption, string> = {
        All: 'all',
        Today: 'today',
        'This Week': 'this_week',
        'This Month': 'this_month',
        'This Year': 'this_year',
        Custom: 'custom',
    };

    const getDateFilterParams = () => {
        const datePreset = DATE_PRESET_MAP[state.datePeriod as PeriodOption] || 'all';
        const dateFrom =
            datePreset === 'custom' && state.from_date
                ? moment(state.from_date).format('YYYY-MM-DD')
                : null;
        const dateTo =
            datePreset === 'custom' && state.to_date
                ? moment(state.to_date).format('YYYY-MM-DD')
                : null;
        return { datePreset, dateFrom, dateTo };
    };

    const loadEmails = async (
        folder: 'inbox' | 'sent',
        page = state.currentPage,
        pageSize = state.recordsPerPage,
        search = debouncedSearch
    ) => {
        setState({ isLoadingEmails: true });
        try {
            const { datePreset, dateFrom, dateTo } = getDateFilterParams();
            const res: any = await Models.email.email_list(
                folder,
                page,
                pageSize,
                search,
                datePreset,
                dateFrom,
                dateTo
            );
            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const meta = res?.meta || {};
            const total = Number(meta.total ?? (Array.isArray(rawList) ? rawList.length : 0));

            if (folder === 'inbox') {
                setState({
                    inbox: (Array.isArray(rawList) ? rawList : []).map(mapApiEmailToInbox),
                    inboxTotal: total,
                    isLoadingEmails: false,
                });
            } else {
                setState({
                    sent: (Array.isArray(rawList) ? rawList : []).map(mapApiEmailToSent),
                    sentTotal: total,
                    isLoadingEmails: false,
                });
            }
        } catch (error) {
            console.error(`email_list (${folder}) error:`, error);
            Failure(typeof error === 'string' ? error : `Unable to load ${folder} emails.`);
            setState({ isLoadingEmails: false });
        }
    };

    const loadEmailHistory = async (
        page = state.currentPage,
        pageSize = state.recordsPerPage,
        search = debouncedSearch
    ) => {
        setState({ isLoadingEmails: true });
        try {
            const { datePreset, dateFrom, dateTo } = getDateFilterParams();
            // No folder filter — total sent + received
            const res: any = await Models.email.email_list(
                null,
                page,
                pageSize,
                search,
                datePreset,
                dateFrom,
                dateTo
            );
            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const meta = res?.meta || {};
            setState({
                history: (Array.isArray(rawList) ? rawList : []).map(mapApiEmailToHistory),
                historyTotal: Number(meta.total ?? (Array.isArray(rawList) ? rawList.length : 0)),
                isLoadingEmails: false,
            });
        } catch (error) {
            console.error('email_list (history) error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to load email history.');
            setState({ history: [], historyTotal: 0, isLoadingEmails: false });
        }
    };

    const loadDrafts = async (
        page = state.currentPage,
        pageSize = state.recordsPerPage,
        search = debouncedSearch
    ) => {
        setState({ isLoadingEmails: true });
        try {
            const { datePreset, dateFrom, dateTo } = getDateFilterParams();
            const res: any = await Models.email.email_drafts(
                page,
                pageSize,
                search,
                datePreset,
                dateFrom,
                dateTo
            );
            const rawList = res?.data ?? [];
            const meta = res?.meta || {};
            setState({
                drafts: (Array.isArray(rawList) ? rawList : []).map(mapApiEmailToDraft),
                draftsTotal: Number(meta.total ?? (Array.isArray(rawList) ? rawList.length : 0)),
                isLoadingEmails: false,
            });
        } catch (error) {
            console.error('email_drafts error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to load email drafts.');
            setState({ isLoadingEmails: false });
        }
    };

    // Prefetch totals for tab badges; inbox loads via active-tab effect below
    useEffect(() => {
        const prefetch = async () => {
            try {
                const [sentRes, draftsRes, historyRes, templatesRes]: any[] = await Promise.all([
                    Models.email.email_list('sent', 1, state.recordsPerPage, ''),
                    Models.email.email_drafts(1, state.recordsPerPage, ''),
                    Models.email.email_list(null, 1, 1, ''),
                    Models.email.email_templates(1, 50, ''),
                ]);
                const sentRaw = sentRes?.data ?? sentRes?.results ?? [];
                const draftsRaw = draftsRes?.data ?? [];
                const historyRaw = historyRes?.data ?? historyRes?.results ?? [];
                const templatesRaw = templatesRes?.data ?? templatesRes?.results ?? [];
                const templatesMapped = (Array.isArray(templatesRaw) ? templatesRaw : []).map(mapApiEmailTemplate);
                setState({
                    sent: (Array.isArray(sentRaw) ? sentRaw : []).map(mapApiEmailToSent),
                    sentTotal: Number(sentRes?.meta?.total ?? (Array.isArray(sentRaw) ? sentRaw.length : 0)),
                    drafts: (Array.isArray(draftsRaw) ? draftsRaw : []).map(mapApiEmailToDraft),
                    draftsTotal: Number(draftsRes?.meta?.total ?? (Array.isArray(draftsRaw) ? draftsRaw.length : 0)),
                    historyTotal: Number(historyRes?.meta?.total ?? (Array.isArray(historyRaw) ? historyRaw.length : 0)),
                    templates: templatesMapped,
                    templatesTotal: Number(templatesRes?.meta?.total ?? templatesMapped.length),
                });
            } catch (error) {
                console.error('email prefetch error:', error);
            }
        };
        prefetch();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadEmailTemplates = async (search = debouncedTemplateSearch) => {
        setState({ isLoadingTemplates: true });
        try {
            const res: any = await Models.email.email_templates(1, 50, search);
            const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
            const mapped = (Array.isArray(rawList) ? rawList : []).map(mapApiEmailTemplate);
            const meta = res?.meta || {};
            setState({
                templates: mapped,
                templatesTotal: Number(meta.total ?? mapped.length),
                isLoadingTemplates: false,
            });
        } catch (error) {
            console.error('email_templates error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to load email templates.');
            setState({ templates: [], templatesTotal: 0, isLoadingTemplates: false });
        }
    };

    // Reload active folder when tab / page / page size / search / date filters change
    useEffect(() => {
        if (state.activeTab === 'inbox' || state.activeTab === 'sent') {
            loadEmails(state.activeTab, state.currentPage, state.recordsPerPage, debouncedSearch);
            return;
        }
        if (state.activeTab === 'drafts') {
            loadDrafts(state.currentPage, state.recordsPerPage, debouncedSearch);
            return;
        }
        if (state.activeTab === 'history') {
            loadEmailHistory(state.currentPage, state.recordsPerPage, debouncedSearch);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.activeTab, state.currentPage, state.recordsPerPage, debouncedSearch, state.datePeriod, state.from_date, state.to_date]);

    // Load templates when Templates/Compose tab opens or template search changes
    useEffect(() => {
        if (state.activeTab !== 'templates' && state.activeTab !== 'compose') return;
        loadEmailTemplates(debouncedTemplateSearch);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state.activeTab, debouncedTemplateSearch]);

    const unreadCount = useMemo(() => state.inbox.filter((m) => m.state === 'Unread').length, [state.inbox]);

    const selectedStudent = useMemo(() => state.students.find((s) => s.id === state.selectedStudentId) || state.students[0] || EMPTY_STUDENT, [state.selectedStudentId, state.students]);

    // Date + search handled by API (date_preset / date_from / date_to / search)
    const filteredInbox = state.inbox;
    const filteredSent = state.sent;
    const filteredDrafts = state.drafts;
    const historyItems = state.history as HistoryEmail[];

    const templateCategoryOptions = useMemo(() => {
        const unique = Array.from(new Set((state.templates as EmailTemplate[]).map((t) => String(t.category || '').trim()).filter(Boolean)));
        return [
            { value: 'All', label: 'Category: All' },
            ...unique.map((cat) => ({
                value: cat,
                label: `Category: ${formatCategoryLabel(cat)}`,
            })),
        ];
    }, [state.templates]);

    const filteredTemplates = useMemo(() => {
        return (state.templates as EmailTemplate[]).filter((t) => {
            if (state.templateCategory !== 'All' && t.category !== state.templateCategory) return false;
            return true;
        });
    }, [state.templates, state.templateCategory]);

    // Inbox/Sent come server-paginated — do not re-slice
    const paginatedInbox = filteredInbox;
    const paginatedSent = filteredSent;

    // Drafts come server-paginated — do not re-slice
    const paginatedDrafts = filteredDrafts;
    const draftsListTotal = state.draftsTotal || filteredDrafts.length;

    // History comes server-paginated — do not re-slice
    const paginatedHistory = historyItems;
    const historyListTotal = state.historyTotal || historyItems.length;

    const inboxListTotal = state.inboxTotal || filteredInbox.length;
    const sentListTotal = state.sentTotal || filteredSent.length;

    // Handlers
    const handlePeriodChange = (period: PeriodOption) => {
        if (period === 'Custom') {
            const today = moment().startOf('day').toDate();
            setState({
                datePeriod: period,
                from_date: state.from_date || today,
                to_date: state.to_date || today,
                currentPage: 1,
            });
            return;
        }
        const { from, to } = getPeriodDates(period);
        setState({ datePeriod: period, from_date: from, to_date: to, currentPage: 1 });
    };

    const clearCustomDates = () => {
        setState({ datePeriod: 'All', from_date: null, to_date: null, currentPage: 1 });
    };

    const switchTab = (tab: EmailTab) => {
        setState({
            activeTab: tab,
            currentPage: 1,
            search: '',
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const findStudent = (studentId?: string, email?: string, name?: string): StudentRecipient => {
        return (
            state.students.find((s) => (studentId && s.id === studentId) || (email && s.email === email) || (name && s.student_name === name)) || {
                id: studentId || '',
                student_name: name || 'Student',
                record_number: '—',
                email: email || '',
                mobile: '',
                city: '',
                institution: '',
                course: '',
                statusBadge: '',
            }
        );
    };

    const openProfileByRef = (studentId?: string, email?: string, name?: string) => {
        const stu = findStudent(studentId, email, name);
        setState({
            profileStudent: stu,
            viewingInbox: null,
            viewingSent: null,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const openInboxModal = (email: InboxEmail) => {
        const wasUnread = email.state === 'Unread';
        setState({
            inbox: state.inbox.map((m) => (m.id === email.id ? { ...m, state: 'Read' } : m)),
            viewingInbox: { ...email, state: 'Read' },
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
        if (wasUnread && email.id) {
            Models.email.email_read(email.id).catch((error) => {
                console.error('email_read error:', error);
            });
        }
    };

    const openSentModal = (email: SentEmail) => {
        setState({
            viewingSent: email,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
        });
    };

    const openReplyInCompose = (email: InboxEmail, inModal = false) => {
        const stu = findStudent(email.student_id, email.from_email, email.student_name);
        const subj = cleanEmailSubject(email.subject);
        const replySubj = subj.startsWith('Re:') ? subj : `Re: ${subj}`;
        // Gmail-style: never embed quoted history into the new message body
        setState({
            selectedStudentId: stu.id,
            composeTo: email.from_email,
            composeTemplate: '',
            composeTemplateId: '',
            composeSubject: replySubj,
            composeBody: '',
            composeAttachments: [],
            editingDraftId: null,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
            ...(inModal
                ? {
                      modalComposeMode: true,
                      viewingInbox: email,
                  }
                : {
                      activeTab: 'compose',
                      viewingInbox: null,
                      modalComposeMode: false,
                  }),
        });
        if (state.templates.length === 0) {
            loadEmailTemplates('');
        }
    };

    const openResendInCompose = (email: SentEmail, inModal = false) => {
        const stu = findStudent(email.student_id, email.to_email, email.student_name);
        const matchedTpl = (state.templates as EmailTemplate[]).find((t) => t.name === email.template_name);
        const subj = cleanEmailSubject(email.subject);
        const replySubj = subj.startsWith('Re:') ? subj : `Re: ${subj}`;
        setState({
            selectedStudentId: stu.id,
            composeTo: email.to_email,
            composeTemplate: inModal ? '' : email.template_name || '',
            composeTemplateId: inModal ? '' : matchedTpl?.id || '',
            // Gmail-style: reply uses Re: subject; body stays empty (thread shown above in modal)
            composeSubject: replySubj,
            composeBody: '',
            composeAttachments: [],
            editingDraftId: null,
            openMenuId: null,
            menuKind: null,
            menuPos: null,
            ...(inModal
                ? {
                      modalComposeMode: true,
                      viewingSent: email,
                  }
                : {
                      activeTab: 'compose',
                      viewingSent: null,
                      modalComposeMode: false,
                  }),
        });
        if (state.templates.length === 0) {
            loadEmailTemplates('');
        }
    };

    const closeViewModals = () => {
        setState({
            viewingInbox: null,
            viewingSent: null,
            modalComposeMode: false,
        });
    };

    const openDraftInCompose = (draft: DraftEmail) => {
        const stu = findStudent(draft.student_id, draft.to_email, draft.student_name);
        const matchedTpl = (state.templates as EmailTemplate[]).find((t) => t.name === draft.template_name);
        setState({
            activeTab: 'compose',
            selectedStudentId: stu.id,
            composeTo: draft.to_email,
            composeTemplate: draft.template_name || '',
            composeTemplateId: matchedTpl?.id || '',
            composeSubject: cleanEmailSubject(draft.subject),
            composeBody: plainTextToHtml(draft.body),
            editingDraftId: draft.id,
        });
    };

    const handleSelectRecipient = (student: StudentRecipient) => {
        setState({
            selectedStudentId: student.id,
            composeTo: student.email,
        });
    };

    const handleTemplateSelect = (templateName: string) => {
        const tpl = (state.templates as EmailTemplate[]).find((t) => t.name === templateName);
        if (!tpl) {
            setState({ composeTemplate: '', composeTemplateId: '' });
            return;
        }
        setState({
            composeTemplate: tpl.name,
            composeTemplateId: tpl.id,
            composeSubject: cleanEmailSubject(applyTemplateVars(tpl.subject, selectedStudent)),
            composeBody: plainTextToHtml(applyTemplateVars(tpl.body, selectedStudent)),
        });
    };

    const handleAttachFiles = (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;

        const current: ComposeAttachment[] = state.composeAttachments || [];
        const incoming = Array.from(fileList);
        const next: ComposeAttachment[] = [...current];
        let skipped = 0;

        for (const file of incoming) {
            if (next.length >= MAX_ATTACHMENTS) {
                skipped += 1;
                continue;
            }
            if (file.size > MAX_ATTACHMENT_BYTES) {
                Failure(`"${file.name}" exceeds 10 MB limit.`);
                continue;
            }
            const alreadyAdded = next.some((a) => a.name === file.name && a.size === file.size && a.type === file.type);
            if (alreadyAdded) continue;
            next.push({
                id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                file,
                name: file.name,
                size: file.size,
                type: file.type || 'application/octet-stream',
            });
        }

        setState({ composeAttachments: next });
        if (attachmentInputRef.current) attachmentInputRef.current.value = '';
        if (skipped > 0) {
            Failure(`Maximum ${MAX_ATTACHMENTS} attachments allowed.`);
        }
    };

    const handleRemoveAttachment = (id: string) => {
        setState({
            composeAttachments: (state.composeAttachments as ComposeAttachment[]).filter((a) => a.id !== id),
        });
    };

    const buildComposePayload = (requireSubject = false) => {
        const contactId = Number(selectedStudent.id || state.selectedStudentId);
        const toEmail = state.composeTo.trim() || selectedStudent.email;
        const selectedTpl = (state.templates as EmailTemplate[]).find((t) => t.id === state.composeTemplateId || t.name === state.composeTemplate);
        const hasTemplate = Boolean(selectedTpl?.id);

        if (!contactId) {
            Failure('Select a student recipient');
            return null;
        }
        if (!toEmail) {
            Failure('Recipient email is required');
            return null;
        }
        if (requireSubject && !state.composeSubject.trim()) {
            Failure('Email subject is required');
            return null;
        }

        const payload: Record<string, any> = {
            contactId,
            toEmail,
            subject: cleanEmailSubject(state.composeSubject) || '(No Subject)',
            body: state.composeBody || '',
            isHtml: true,
        };

        if (hasTemplate) {
            payload.templateId = Number(selectedTpl!.id);
            // template chosen → do not send templateName
        } else {
            payload.templateName = 'Custom Email';
        }

        const files = (state.composeAttachments as ComposeAttachment[]).map((a) => a.file);
        return { payload, files, toEmail };
    };

    const handleSaveDraft = async () => {
        if (!state.composeTo.trim() && !state.composeSubject.trim() && isEmptyHtmlBody(state.composeBody)) {
            Failure('Enter subject or message before saving draft');
            return;
        }

        const built = buildComposePayload(false);
        if (!built) return;

        setState({ isSavingDraft: true });
        try {
            const res: any = await Models.email.add_email_drafts(built.payload, built.files.length > 0 ? built.files : undefined);
            const saved = res?.data || res;
            const draftId = String(saved?.id ?? state.editingDraftId ?? '');

            setState({
                editingDraftId: draftId || state.editingDraftId,
                isSavingDraft: false,
            });
            Success('Email draft saved');

            // Refresh drafts list / badge
            loadDrafts(1, state.recordsPerPage, '');
        } catch (error) {
            console.error('add_email_drafts error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to save email draft.');
            setState({ isSavingDraft: false });
        }
    };

    const handleDeleteDraft = (id: string) => {
        confirmAction({
            title: 'Delete email draft?',
            text: 'This draft will be permanently removed.',
            confirmButtonText: 'Yes, Delete',
            onConfirm: () => {
                setState({
                    drafts: state.drafts.filter((d) => d.id !== id),
                    editingDraftId: state.editingDraftId === id ? null : state.editingDraftId,
                });
                Success('Draft deleted');
            },
        });
    };

    const handleSendEmail = async () => {
        if (isEmptyHtmlBody(state.composeBody)) {
            Failure('Message body is required');
            return;
        }

        const built = buildComposePayload(true);
        if (!built) return;

        const sendPayload = { ...built.payload };
        // draftId only when editing a draft and sending mail
        if (state.editingDraftId) {
            const draftIdNum = Number(state.editingDraftId);
            sendPayload.draftId = Number.isFinite(draftIdNum) && draftIdNum > 0 ? draftIdNum : state.editingDraftId;
        }

        const attachmentCount = built.files.length;
        const wasEditingDraft = Boolean(state.editingDraftId);
        setState({ isSendingEmail: true });
        try {
            await Models.email.send_email(sendPayload, built.files.length > 0 ? built.files : undefined);

            setState({
                editingDraftId: null,
                composeSubject: '',
                composeBody: '',
                composeTemplate: '',
                composeTemplateId: '',
                composeAttachments: [],
                isOpenPreview: false,
                isSendingEmail: false,
                modalComposeMode: false,
                viewingInbox: null,
                viewingSent: null,
                activeTab: 'sent',
                currentPage: 1,
            });

            Success(attachmentCount > 0 ? `Email sent to ${built.toEmail} with ${attachmentCount} attachment${attachmentCount > 1 ? 's' : ''}` : `Email sent to ${built.toEmail}`);

            // Refresh sent list / badge
            loadEmails('sent', 1, state.recordsPerPage, '');
            if (wasEditingDraft) {
                loadDrafts(1, state.recordsPerPage, '');
            }
        } catch (error) {
            console.error('send_email error:', error);
            Failure(typeof error === 'string' ? error : 'Unable to send email.');
            setState({ isSendingEmail: false });
        }
    };

    const renderModalComposeForm = () => (
        <div className="space-y-4 rounded-md border border-[#cce5d5] bg-[#f8faf9] p-4 dark:border-gray-700 dark:bg-[#121e32]">
            <div className="flex items-center gap-2 border-b border-gray-200 pb-3 dark:border-gray-700">
                <CornerUpLeft className="h-4 w-4 text-dgreen" />
                <h3 className="section-title !text-[14px]">New Reply</h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <TextInput
                        title="To (Recipient Email)"
                        required
                        value={state.composeTo}
                        onChange={(v: string) => setState({ composeTo: v })}
                        placeholder="student@email.com"
                    />
                </div>
                <div>
                    <label className="field-label">Email Template</label>
                    <CustomSelect
                        options={[
                            { value: '', label: 'Select template or write custom...' },
                            ...(state.templates as EmailTemplate[]).map((t) => ({
                                value: t.name,
                                label: t.name,
                            })),
                        ]}
                        value={
                            state.composeTemplate
                                ? { value: state.composeTemplate, label: state.composeTemplate }
                                : { value: '', label: 'Select template or write custom...' }
                        }
                        onChange={(opt) => handleTemplateSelect(String(opt?.value || ''))}
                        isClearable={false}
                        isSearchable
                        bgColor="#ffffff"
                    />
                </div>
            </div>

            <TextInput
                title="Subject"
                required
                value={state.composeSubject}
                onChange={(v: string) => setState({ composeSubject: v })}
                placeholder="e.g. Re: Admission Enquiry Follow-up"
            />

            <div>
                <label className="field-label">
                    Message Body <span className="text-red-500">*</span>
                </label>
                <div className="email-compose-editor mt-1.5">
                    <ReactQuill
                        theme="snow"
                        value={state.composeBody || ''}
                        onChange={(content: string) => setState({ composeBody: content })}
                        modules={EMAIL_EDITOR_MODULES}
                        formats={EMAIL_EDITOR_FORMATS}
                        placeholder="Write your reply..."
                    />
                </div>
            </div>

            <div>
                <input
                    ref={attachmentInputRef}
                    type="file"
                    className="hidden"
                    multiple
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.ppt,.pptx"
                    onChange={(e) => handleAttachFiles(e.target.files)}
                />
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        className="btn-sm-outline"
                        onClick={() => attachmentInputRef.current?.click()}
                    >
                        <Paperclip className="h-4 w-4" />
                        <span>Attach files</span>
                    </button>
                    <span className="text-[12px] text-secondary">
                        Max {MAX_ATTACHMENTS} files · 10 MB each
                    </span>
                </div>

                {(state.composeAttachments as ComposeAttachment[]).length > 0 && (
                    <div className="mt-2.5 flex flex-col gap-2">
                        {(state.composeAttachments as ComposeAttachment[]).map((att) => (
                            <div
                                key={att.id}
                                className="flex items-center justify-between gap-3 rounded-md border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-[#0e1726]"
                            >
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <FileText className="text-dgreen h-4 w-4 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="truncate text-[13px] font-medium text-primary dark:text-white">
                                            {att.name}
                                        </p>
                                        <p className="text-[11px] text-secondary">{formatFileSize(att.size)}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn-icon-ghost shrink-0"
                                    aria-label={`Remove ${att.name}`}
                                    onClick={() => handleRemoveAttachment(att.id)}
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
                <button
                    type="button"
                    className="btn-modal-outline"
                    onClick={() => setState({ modalComposeMode: false, composeAttachments: [] })}
                >
                    Cancel
                </button>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        className="btn-modal-outline"
                        onClick={handleSaveDraft}
                        disabled={state.isSavingDraft}
                    >
                        <Save />
                        <span>{state.isSavingDraft ? 'Saving...' : 'Save Draft'}</span>
                    </button>
                    <button
                        type="button"
                        className="btn-modal-outline"
                        onClick={() => setState({ isOpenPreview: true })}
                    >
                        <Eye />
                        <span>Preview</span>
                    </button>
                    <button
                        type="button"
                        className="btn-modal-solid"
                        onClick={handleSendEmail}
                        disabled={state.isSendingEmail || state.isSavingDraft}
                    >
                        <Send />
                        <span>{state.isSendingEmail ? 'Sending...' : 'Send Email'}</span>
                    </button>
                </div>
            </div>
        </div>
    );

    const mapToSidebar = (stu: StudentRecipient | null): ContactDetailData | null => {
        if (!stu) return null;
        return {
            id: stu.id,
            studentName: stu.student_name,
            recordNumber: stu.record_number,
            statusBadge: stu.statusBadge,
            mobile: stu.mobile,
            email: stu.email,
            city: stu.city,
            institution: stu.institution,
            course: stu.course,
            academicYear: 'AY 2026–27',
        };
    };

    const openMenu = (e: React.MouseEvent, id: string, kind: 'inbox' | 'sent' | 'history') => {
        if (state.openMenuId === id) {
            setState({ openMenuId: null, menuKind: null, menuPos: null });
            return;
        }
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const menuHeight = 110;
        const openUp = rect.bottom + menuHeight > window.innerHeight - 12;
        setState({
            openMenuId: id,
            menuKind: kind,
            menuPos: {
                top: openUp ? rect.top - 6 : rect.bottom + 6,
                left: Math.max(8, rect.right - 208),
                openUp,
            },
        });
    };

    // Table columns
    const inboxColumns = [
        {
            accessor: 'student_name',
            title: 'Student',
            width: 180,
            render: (row: InboxEmail) => (
                <button type="button" onClick={() => openProfileByRef(row.student_id, row.from_email, row.student_name)} className="flex max-w-full items-center gap-2 text-left">
                    {row.state === 'Unread' && <span className="bg-green h-2 w-2 shrink-0 rounded-full" />}
                    <span className={`hover:text-dgreen truncate text-[14px] text-primary dark:text-white ${row.state === 'Unread' ? 'font-semibold' : 'font-normal'}`}>{row.student_name}</span>
                </button>
            ),
        },
        {
            accessor: 'from_email',
            title: 'From',
            width: 200,
            render: (row: InboxEmail) => (
                <span className="block max-w-full truncate text-[14px] font-normal text-secondary" title={row.from_email}>
                    {row.from_email}
                </span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            width: 280,
            render: (row: InboxEmail) => (
                <div className="min-w-0 max-w-full overflow-hidden">
                    <span className="block truncate text-[14px] font-semibold text-primary dark:text-white" title={cleanEmailSubject(row.subject)}>
                        {cleanEmailSubject(row.subject)}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-secondary" title={getLatestEmailSnippet(row.body)}>
                        {getLatestEmailSnippet(row.body)}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'received_at',
            title: 'Received At',
            render: (row: InboxEmail) => <span className="whitespace-nowrap font-mono text-[13px] text-secondary">{row.received_at}</span>,
        },
        {
            accessor: 'state',
            title: 'State',
            render: (row: InboxEmail) => (
                <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[12.5px] font-semibold ${
                        row.state === 'Unread' ? 'text-dgreen border-[#cce5d5] bg-[#eaf5ed]' : 'border-gray-200 bg-gray-50 text-secondary dark:border-gray-700 dark:bg-gray-800'
                    }`}
                >
                    {row.state}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 160,
            render: (row: InboxEmail) => (
                <div
                    className="relative flex items-center justify-end gap-2 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button type="button" className="btn-sm-outline" onClick={() => openInboxModal(row)}>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Read</span>
                    </button>
                    <button
                        type="button"
                        className="btn-icon shrink-0"
                        aria-label="More actions"
                        onClick={(e) => openMenu(e, row.id, 'inbox')}
                    >
                        <MoreHorizontal className="h-4 w-4 text-secondary" />
                    </button>
                </div>
            ),
        },
    ];

    const sentColumns = [
        {
            accessor: 'student_name',
            title: 'Student',
            width: 160,
            render: (row: SentEmail) => (
                <button
                    type="button"
                    onClick={() => openProfileByRef(row.student_id, row.to_email, row.student_name)}
                    className="hover:text-dgreen block max-w-full truncate text-left text-[14px] font-semibold text-primary dark:text-white"
                    title={row.student_name}
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'to_email',
            title: 'To Email',
            width: 200,
            render: (row: SentEmail) => (
                <span className="block max-w-full truncate text-[14px] text-secondary" title={row.to_email}>
                    {row.to_email}
                </span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            width: 240,
            render: (row: SentEmail) => (
                <span className="block max-w-full truncate text-[14px] font-medium text-primary dark:text-white" title={row.subject}>
                    {row.subject}
                </span>
            ),
        },
        {
            accessor: 'template_name',
            title: 'Template',
            width: 140,
            render: (row: SentEmail) => (
                <span className="block max-w-full truncate text-[13px] text-secondary" title={row.template_name}>
                    {row.template_name}
                </span>
            ),
        },
        {
            accessor: 'sent_by',
            title: 'Sent By',
            width: 130,
            render: (row: SentEmail) => (
                <span className="block max-w-full truncate text-[14px] text-secondary" title={row.sent_by}>
                    {row.sent_by}
                </span>
            ),
        },
        {
            accessor: 'sent_at',
            title: 'Sent At',
            width: 160,
            render: (row: SentEmail) => (
                <span className="block max-w-full truncate font-mono text-[13px] text-secondary" title={row.sent_at}>
                    {row.sent_at}
                </span>
            ),
        },
        {
            accessor: 'status',
            title: 'Status',
            width: 110,
            render: (row: SentEmail) => (
                <span className="text-dgreen inline-flex max-w-full items-center truncate rounded-md border border-[#cce5d5] bg-[#eaf5ed] px-2.5 py-0.5 text-[12.5px] font-semibold">{row.status}</span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 160,
            render: (row: SentEmail) => (
                <div
                    className="relative flex items-center justify-end gap-2 whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                >
                    <button type="button" className="btn-sm-outline" onClick={() => openSentModal(row)}>
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                    </button>
                    <button
                        type="button"
                        className="btn-icon shrink-0"
                        aria-label="More actions"
                        onClick={(e) => openMenu(e, row.id, 'sent')}
                    >
                        <MoreHorizontal className="h-4 w-4 text-secondary" />
                    </button>
                </div>
            ),
        },
    ];

    const draftColumns = [
        {
            accessor: 'student_name',
            title: 'Student',
            width: 180,
            render: (row: DraftEmail) => (
                <button
                    type="button"
                    onClick={() => openProfileByRef(row.student_id, row.to_email, row.student_name)}
                    className="hover:text-dgreen block max-w-full truncate text-left text-[14px] font-semibold text-primary dark:text-white"
                    title={row.student_name}
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'to_email',
            title: 'To Email',
            width: 200,
            render: (row: DraftEmail) => (
                <span className="block max-w-full truncate text-[14px] text-secondary" title={row.to_email}>
                    {row.to_email}
                </span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            width: 260,
            render: (row: DraftEmail) => (
                <div className="min-w-0 max-w-full overflow-hidden">
                    <span className="block truncate text-[14px] font-semibold text-primary dark:text-white" title={cleanEmailSubject(row.subject)}>
                        {cleanEmailSubject(row.subject)}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] text-secondary" title={getLatestEmailSnippet(row.body)}>
                        {getLatestEmailSnippet(row.body)}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'template_name',
            title: 'Template',
            width: 150,
            render: (row: DraftEmail) => (
                <span className="block max-w-full truncate text-[14px] text-secondary" title={row.template_name}>
                    {row.template_name}
                </span>
            ),
        },
        {
            accessor: 'saved_at',
            title: 'Last Saved',
            width: 160,
            render: (row: DraftEmail) => (
                <span className="block max-w-full truncate font-mono text-[13px] text-secondary" title={row.saved_at}>
                    {row.saved_at}
                </span>
            ),
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 210,
            render: (row: DraftEmail) => (
                <div className="flex items-center justify-end gap-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="btn-sm-green" onClick={() => openDraftInCompose(row)}>
                        <Pencil />
                        <span>Continue Editing</span>
                    </button>
                    <button type="button" className="btn-icon text-red-500 hover:bg-red-50" aria-label="Delete draft" onClick={() => handleDeleteDraft(row.id)}>
                        <Trash2 className="h-4 w-4" />
                    </button>
                </div>
            ),
        },
    ];

    const historyColumns = [
        {
            accessor: 'direction',
            title: 'Direction',
            width: 115,
            render: (row: (typeof historyItems)[number]) => (
                <span
                    className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-[12px] font-semibold ${
                        row.direction === 'Received' ? 'border-[#f3d9a4] bg-[#fef7e6] text-[#b45309]' : 'text-dgreen border-[#cce5d5] bg-[#eaf5ed]'
                    }`}
                >
                    {row.direction}
                </span>
            ),
        },
        {
            accessor: 'student_name',
            title: 'Student',
            width: 215,
            render: (row: (typeof historyItems)[number]) => (
                <button
                    type="button"
                    onClick={() => openProfileByRef(row.student_id, row.email, row.student_name)}
                    className="hover:text-dgreen text-left text-[14px] font-semibold text-primary dark:text-white"
                >
                    {row.student_name}
                </button>
            ),
        },
        {
            accessor: 'email',
            title: 'Email Address',
            width: 205,
            render: (row: (typeof historyItems)[number]) => <span className="text-[14px] text-secondary">{row.email}</span>,
        },
        {
            accessor: 'subject',
            title: 'Subject',
            width: 280,
            render: (row: (typeof historyItems)[number]) => <span className="line-clamp-1 max-w-[265px] text-[14px] font-medium text-primary dark:text-white">{row.subject}</span>,
        },
        {
            accessor: 'staff_or_sender',
            title: 'Staff / Sender',
            width: 175,
            render: (row: (typeof historyItems)[number]) => <span className="text-[14px] text-secondary">{row.staff_or_sender}</span>,
        },
        {
            accessor: 'timestamp',
            title: 'Date & Time',
            width: 185,
            render: (row: (typeof historyItems)[number]) => <span className="whitespace-nowrap font-mono text-[13px] text-secondary">{row.timestamp}</span>,
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-right',
            textAlignment: 'right' as const,
            width: 110,
            render: (row: (typeof historyItems)[number]) => (
                <div className="flex items-center justify-end gap-2">
                    <button
                        type="button"
                        className="btn-sm-outline"
                        onClick={() => {
                            if (row.inboxRef) openInboxModal(row.inboxRef);
                            else if (row.sentRef) openSentModal(row.sentRef);
                        }}
                    >
                        <Eye />
                        <span>View</span>
                    </button>
                </div>
            ),
        },
    ];

    // Menu portal target lookup
    const menuInboxRow = state.menuKind === 'inbox' && state.openMenuId ? state.inbox.find((r) => r.id === state.openMenuId) || null : null;
    const menuSentRow = state.menuKind === 'sent' && state.openMenuId ? state.sent.find((r) => r.id === state.openMenuId) || null : null;

    const closeRowMenu = () => setState({ openMenuId: null, menuKind: null, menuPos: null });

    const rowMenuPortal =
        typeof window !== 'undefined' && state.menuPos && (menuInboxRow || menuSentRow)
            ? ReactDOM.createPortal(
                  <>
                      <button
                          type="button"
                          className="fixed inset-0 z-[90] cursor-default"
                          aria-label="Close menu"
                          onClick={closeRowMenu}
                      />
                      <div
                          className="fixed z-[100] w-52 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-[#0e1726]"
                          style={{
                              top: state.menuPos.openUp ? undefined : state.menuPos.top,
                              bottom: state.menuPos.openUp
                                  ? Math.max(8, window.innerHeight - state.menuPos.top)
                                  : undefined,
                              left: state.menuPos.left,
                          }}
                      >
                          {menuInboxRow && (
                              <>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() => {
                                          closeRowMenu();
                                          openReplyInCompose(menuInboxRow, true);
                                      }}
                                  >
                                      <CornerUpLeft className="h-4 w-4" />
                                      <span>Reply in Compose</span>
                                  </button>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() => {
                                          closeRowMenu();
                                          openProfileByRef(
                                              menuInboxRow.student_id,
                                              menuInboxRow.from_email,
                                              menuInboxRow.student_name
                                          );
                                      }}
                                  >
                                      <User className="h-4 w-4" />
                                      <span>View Student Profile</span>
                                  </button>
                              </>
                          )}
                          {menuSentRow && (
                              <>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() => {
                                          closeRowMenu();
                                          // Open sent modal + Gmail-style reply compose below
                                          openResendInCompose(menuSentRow, true);
                                      }}
                                  >
                                      <RotateCcw className="h-4 w-4" />
                                      <span>Recompose</span>
                                  </button>
                                  <button
                                      type="button"
                                      className="btn-menu-item"
                                      onClick={() => {
                                          closeRowMenu();
                                          openProfileByRef(
                                              menuSentRow.student_id,
                                              menuSentRow.to_email,
                                              menuSentRow.student_name
                                          );
                                      }}
                                  >
                                      <User className="h-4 w-4" />
                                      <span>View Student Profile</span>
                                  </button>
                              </>
                          )}
                      </div>
                  </>,
                  document.body
              )
            : null;

    const periodFilterBar = (
        <div className="flex flex-wrap items-center gap-2.5">
            <div className="contacts-period border border-gray-200 bg-[#f1f5f3] dark:border-gray-700">
                {PERIOD_OPTIONS.map((period) => (
                    <button key={period} type="button" onClick={() => handlePeriodChange(period)} className={`contacts-period__btn !px-2.5 ${state.datePeriod === period ? 'is-active' : ''}`}>
                        {period === 'Custom' && <Calendar />}
                        <span>{period}</span>
                    </button>
                ))}
            </div>
            {state.datePeriod === 'Custom' && (
                <div className="contacts-custom-range">
                    <DatePicker
                        selected={state.from_date}
                        onChange={(date: Date | null) =>
                            setState({
                                from_date: date,
                                to_date: state.to_date && date && moment(state.to_date).isBefore(date) ? date : state.to_date,
                                currentPage: 1,
                            })
                        }
                        selectsStart
                        startDate={state.from_date}
                        endDate={state.to_date}
                        dateFormat="dd / MM / yyyy"
                        customInput={<RangeDateButton date={state.from_date} />}
                        wrapperClassName="!w-auto"
                        shouldCloseOnSelect
                        portalId="root-portal"
                        popperClassName="z-[9999]"
                    />
                    <span className="contacts-custom-range__sep">to</span>
                    <DatePicker
                        selected={state.to_date}
                        onChange={(date: Date | null) => setState({ to_date: date, currentPage: 1 })}
                        selectsEnd
                        startDate={state.from_date}
                        endDate={state.to_date}
                        minDate={state.from_date || undefined}
                        dateFormat="dd / MM / yyyy"
                        customInput={<RangeDateButton date={state.to_date} />}
                        wrapperClassName="!w-auto"
                        shouldCloseOnSelect
                        portalId="root-portal"
                        popperClassName="z-[9999]"
                    />
                    <button type="button" onClick={clearCustomDates} className="btn-icon-ghost" aria-label="Clear custom dates">
                        <X className="h-4 w-4" />
                    </button>
                </div>
            )}
        </div>
    );

    const renderPaginationFooter = (totalCount: number, label: string) => (
        <div className="contacts-data-table-footer">
            <Pagination
                totalPage={totalCount || 1}
                pageSize={state.recordsPerPage}
                currentPages={state.currentPage}
                activeNumber={(page: number) => setState({ currentPage: page })}
                infoLabel={label}
                showInfo
                leftExtra={
                    <div className="pagination__rows">
                        <span className="pagination__rows-label">Rows:</span>
                        <div className="pagination__rows-select">
                            <CustomSelect
                                options={[10, 20, 50, 100].map((n) => ({
                                    value: String(n),
                                    label: String(n),
                                }))}
                                value={{
                                    value: String(state.recordsPerPage),
                                    label: String(state.recordsPerPage),
                                }}
                                onChange={(opt) =>
                                    setState({
                                        recordsPerPage: Number(opt?.value || 10),
                                        currentPage: 1,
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
    );

    return (
        <div className="main-page">
            <Head>
                <title>Email - KAHE CRM</title>
            </Head>
            {rowMenuPortal}

            {/* ============================================================== */}
            {/* HEADER                                                         */}
            {/* ============================================================== */}
            <div className="space-y-3">
                <div>
                    <h1 className="page-title">Email</h1>
                    <p className="page-subtitle">Inbox, Sent, Drafts, Templates, and student-linked communication log · Academic Year AY 2026–27</p>
                </div>

                {/* Tabs + Compose Email CTA */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="contacts-category-tabs">
                        <button type="button" onClick={() => switchTab('inbox')} className={`contacts-category-tab ${state.activeTab === 'inbox' ? 'is-active' : ''}`}>
                            <Inbox className="text-dgreen h-4 w-4" />
                            <span>
                                Inbox <span className="contacts-category-tab__count">({state.inboxTotal})</span>
                            </span>
                            {unreadCount > 0 && (
                                <span className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none ${state.activeTab === 'inbox' ? 'text-dgreen bg-white' : 'bg-green text-white'}`}>
                                    {unreadCount}
                                </span>
                            )}
                        </button>

                        <button type="button" onClick={() => switchTab('sent')} className={`contacts-category-tab ${state.activeTab === 'sent' ? 'is-active' : ''}`}>
                            <Send className="text-dgreen h-4 w-4" />
                            <span>
                                Sent <span className="contacts-category-tab__count">({state.sentTotal})</span>
                            </span>
                        </button>

                        <button type="button" onClick={() => switchTab('drafts')} className={`contacts-category-tab ${state.activeTab === 'drafts' ? 'is-active' : ''}`}>
                            <FileEdit className="text-dgreen h-4 w-4" />
                            <span>
                                Drafts <span className="contacts-category-tab__count">({state.draftsTotal})</span>
                            </span>
                        </button>

                        <button type="button" onClick={() => switchTab('compose')} className={`contacts-category-tab ${state.activeTab === 'compose' ? 'is-active' : ''}`}>
                            <Pencil className="text-dgreen h-4 w-4" />
                            <span>Compose</span>
                        </button>

                        <button type="button" onClick={() => switchTab('templates')} className={`contacts-category-tab ${state.activeTab === 'templates' ? 'is-active' : ''}`}>
                            <BookOpen className="text-dgreen h-4 w-4" />
                            <span>
                                Templates <span className="contacts-category-tab__count">({state.templatesTotal})</span>
                            </span>
                        </button>

                        <button type="button" onClick={() => switchTab('history')} className={`contacts-category-tab ${state.activeTab === 'history' ? 'is-active' : ''}`}>
                            <History className="text-dgreen h-4 w-4" />
                            <span>
                                Email History <span className="contacts-category-tab__count">({state.historyTotal})</span>
                            </span>
                        </button>
                    </div>

                    {state.activeTab !== 'compose' && (
                        <button type="button" onClick={() => switchTab('compose')} className="btn-action-solid !h-10 !px-4">
                            <Mail />
                            <span>Compose Email</span>
                        </button>
                    )}
                </div>
            </div>

            {/* ============================================================== */}
            {/* TAB 1: INBOX                                                   */}
            {/* ============================================================== */}
            {state.activeTab === 'inbox' && (
                <div className="overview-panel contacts-data-table-wrap">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            Student Inbox ({inboxListTotal}){state.isLoadingEmails ? <span className="text-muted ml-2 text-[12px] font-normal">Loading...</span> : null}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                            {periodFilterBar}
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder="Search student, sender or subject..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedInbox}
                        columns={inboxColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No incoming student emails match your filters."
                        onRowClick={(row: any) => openInboxModal((row?.record || row) as InboxEmail)}
                    />
                    {renderPaginationFooter(inboxListTotal, 'emails')}
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 2: SENT                                                    */}
            {/* ============================================================== */}
            {state.activeTab === 'sent' && (
                <div className="overview-panel contacts-data-table-wrap">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            Sent Emails ({sentListTotal}){state.isLoadingEmails ? <span className="text-muted ml-2 text-[12px] font-normal">Loading...</span> : null}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                            {periodFilterBar}
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder="Search student, email or subject..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedSent}
                        columns={sentColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No sent emails match your filters."
                        onRowClick={(row: any) => openSentModal((row?.record || row) as SentEmail)}
                    />
                    {renderPaginationFooter(sentListTotal, 'emails')}
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 3: DRAFTS                                                  */}
            {/* ============================================================== */}
            {state.activeTab === 'drafts' && (
                <div className="overview-panel contacts-data-table-wrap">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            Saved Email Drafts ({draftsListTotal}){state.isLoadingEmails ? <span className="text-muted ml-2 text-[12px] font-normal">Loading...</span> : null}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                            {periodFilterBar}
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder="Search saved drafts..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedDrafts}
                        columns={draftColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        noRecordsText="No saved email drafts."
                    />
                    {renderPaginationFooter(draftsListTotal, 'drafts')}
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 4: COMPOSE                                                 */}
            {/* ============================================================== */}
            {state.activeTab === 'compose' && (
                <div className="grid w-full grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
                    {/* Left: Student Recipient List — height follows right compose panel */}
                    <div className="overview-panel flex h-full max-h-full w-full min-w-0 flex-col overflow-hidden !p-0 lg:col-span-4">
                        <div className="shrink-0 space-y-2.5 border-b border-gray-200 p-4 dark:border-gray-800">
                            <h2 className="section-title !text-[15px]">
                                Select Student Recipient ({state.studentsTotal}){state.isLoadingStudents ? <span className="text-muted ml-2 text-[12px] font-normal">Loading...</span> : null}
                            </h2>
                            <TextInput
                                value={state.studentSearch}
                                onChange={(v: string) => setState({ studentSearch: v })}
                                placeholder="Search name, Record No., email or mobile..."
                                bgColor="#f7f9f7"
                                icon={<Search />}
                            />
                        </div>

                        <div className="custom-scroll min-h-0 flex-1 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
                            {!state.isLoadingStudents && state.students.length === 0 ? <div className="px-4 py-8 text-center text-[13px] text-secondary">No students found.</div> : null}
                            {state.students.map((stu) => {
                                const isSelected = stu.id === selectedStudent.id;
                                return (
                                    <button
                                        key={stu.id}
                                        type="button"
                                        onClick={() => handleSelectRecipient(stu)}
                                        className={`block w-full px-4 py-3 text-left transition ${
                                            isSelected ? 'border-l-2 border-l-[#246B45] bg-[#eaf5ed]/70 dark:bg-[#14281c]' : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                                        }`}
                                    >
                                        <div className="flex w-full min-w-0 items-center justify-between gap-2">
                                            <span className="truncate text-[13px] font-semibold text-primary dark:text-white">{stu.student_name}</span>
                                            <span className="shrink-0 font-mono text-[11px] text-secondary">Record No. {stu.record_number}</span>
                                        </div>
                                        <div className={`mt-0.5 truncate text-[12px] font-medium ${stu.email ? 'text-dgreen' : 'text-[#b45309]'}`}>{stu.email || 'No email recorded'}</div>
                                        <div className="mt-0.5 truncate text-[12px] text-secondary">
                                            {stu.institution} · {stu.course}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Right: Compose Editor — content height drives both columns */}
                    <div className="overview-panel flex w-full min-w-0 flex-col lg:col-span-8">
                        <div className="w-full">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="section-title !text-[16px]">Email to {selectedStudent.student_name}</h2>
                                        {state.editingDraftId && (
                                            <span className="inline-flex items-center rounded border border-[#f3d9a4] bg-[#fef7e6] px-2 py-0.5 text-[11px] font-semibold text-[#b45309]">
                                                Editing Draft
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-0.5 text-[12px] text-secondary">
                                        Record No. {selectedStudent.record_number} · {selectedStudent.city} · {selectedStudent.course}
                                    </p>
                                </div>
                                <button type="button" className="btn-sm-outline" onClick={() => setState({ profileStudent: selectedStudent })}>
                                    <User />
                                    <span>View Details</span>
                                </button>
                            </div>

                            <div className="mt-4 space-y-4">
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <TextInput title="To (Recipient Email)" required value={state.composeTo} onChange={(v: string) => setState({ composeTo: v })} placeholder="student@email.com" />
                                        {!selectedStudent.email && (
                                            <p className="mt-1.5 text-[11.5px] font-medium text-[#b45309]">Student record has no saved email. Enter one above or update in Student Profile.</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="field-label">Email Template</label>
                                        <CustomSelect
                                            options={[
                                                { value: '', label: 'Select template or write custom...' },
                                                ...(state.templates as EmailTemplate[]).map((t) => ({
                                                    value: t.name,
                                                    label: t.name,
                                                })),
                                            ]}
                                            value={
                                                state.composeTemplate
                                                    ? {
                                                          value: state.composeTemplate,
                                                          label: state.composeTemplate,
                                                      }
                                                    : { value: '', label: 'Select template or write custom...' }
                                            }
                                            onChange={(opt) => handleTemplateSelect(String(opt?.value || ''))}
                                            isClearable={false}
                                            isSearchable
                                            bgColor="#ffffff"
                                        />
                                    </div>
                                </div>

                                <TextInput
                                    title="Subject"
                                    required
                                    value={state.composeSubject}
                                    onChange={(v: string) => setState({ composeSubject: v })}
                                    placeholder="e.g. Karpagam Institutions — Admission Enquiry Follow-up"
                                />

                                <div>
                                    <label className="field-label">
                                        Message Body <span className="text-red-500">*</span>
                                    </label>
                                    <div className="email-compose-editor mt-1.5">
                                        <ReactQuill
                                            theme="snow"
                                            value={state.composeBody || ''}
                                            onChange={(content: string) => setState({ composeBody: content })}
                                            modules={EMAIL_EDITOR_MODULES}
                                            formats={EMAIL_EDITOR_FORMATS}
                                            placeholder="Compose admission email message..."
                                        />
                                    </div>
                                </div>

                                {/* Attachments */}
                                <div>
                                    <input
                                        ref={attachmentInputRef}
                                        type="file"
                                        className="hidden"
                                        multiple
                                        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.ppt,.pptx"
                                        onChange={(e) => handleAttachFiles(e.target.files)}
                                    />
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button type="button" className="btn-sm-outline" onClick={() => attachmentInputRef.current?.click()}>
                                            <Paperclip className="h-4 w-4" />
                                            <span>Attach files</span>
                                        </button>
                                        <span className="text-[12px] text-secondary">Max {MAX_ATTACHMENTS} files · 10 MB each</span>
                                    </div>

                                    {(state.composeAttachments as ComposeAttachment[]).length > 0 && (
                                        <div className="mt-2.5 flex flex-col gap-2">
                                            {(state.composeAttachments as ComposeAttachment[]).map((att) => (
                                                <div
                                                    key={att.id}
                                                    className="flex items-center justify-between gap-3 rounded-md border border-gray-200 bg-[#f8faf9] px-3 py-2 dark:border-gray-700 dark:bg-[#121e32]"
                                                >
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <FileText className="text-dgreen h-4 w-4 shrink-0" />
                                                        <div className="min-w-0">
                                                            <p className="truncate text-[13px] font-medium text-primary dark:text-white">{att.name}</p>
                                                            <p className="text-[11px] text-secondary">{formatFileSize(att.size)}</p>
                                                        </div>
                                                    </div>
                                                    <button type="button" className="btn-icon-ghost shrink-0" aria-label={`Remove ${att.name}`} onClick={() => handleRemoveAttachment(att.id)}>
                                                        <X className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                            <span className="text-[12px] text-secondary">
                                {(state.composeAttachments as ComposeAttachment[]).length > 0
                                    ? `${(state.composeAttachments as ComposeAttachment[]).length} attachment${(state.composeAttachments as ComposeAttachment[]).length > 1 ? 's' : ''} ready`
                                    : 'Simulated email messaging linked directly to the student profile.'}
                            </span>
                            <div className="flex flex-wrap items-center gap-2">
                                <button type="button" className="btn-modal-outline" onClick={handleSaveDraft} disabled={state.isSavingDraft}>
                                    <Save />
                                    <span>{state.isSavingDraft ? 'Saving...' : 'Save Draft'}</span>
                                </button>
                                <button type="button" className="btn-modal-outline" onClick={() => setState({ isOpenPreview: true })}>
                                    <Eye />
                                    <span>Preview</span>
                                </button>
                                <button type="button" className="btn-modal-solid" onClick={handleSendEmail} disabled={state.isSendingEmail || state.isSavingDraft}>
                                    <Send />
                                    <span>{state.isSendingEmail ? 'Sending...' : 'Send Email'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 5: TEMPLATES                                               */}
            {/* ============================================================== */}
            {state.activeTab === 'templates' && (
                <div className="space-y-4">
                    <div className="overview-panel flex flex-wrap items-center justify-between gap-3 !py-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.templateSearch}
                                    onChange={(v: string) => setState({ templateSearch: v })}
                                    placeholder="Search email templates..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                            <div className="w-full sm:w-48">
                                <CustomSelect
                                    options={templateCategoryOptions}
                                    value={templateCategoryOptions.find((o) => o.value === state.templateCategory) || templateCategoryOptions[0]}
                                    onChange={(opt) => setState({ templateCategory: String(opt?.value || 'All') })}
                                    isClearable={false}
                                    isSearchable={false}
                                    bgColor="#f7f9f7"
                                />
                            </div>
                        </div>
                        <span className="text-[12px] text-secondary">
                            {state.isLoadingTemplates ? 'Loading templates...' : `${filteredTemplates.length} template${filteredTemplates.length === 1 ? '' : 's'}`}
                        </span>
                    </div>

                    {!state.isLoadingTemplates && filteredTemplates.length === 0 ? <div className="overview-panel py-10 text-center text-[13px] text-secondary">No email templates found.</div> : null}

                    <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2">
                        {filteredTemplates.map((tpl) => (
                            <div key={tpl.id} className="overview-panel flex h-full flex-col justify-between gap-3.5 !p-5">
                                <div className="space-y-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h3 className="section-title !text-[16px]">{tpl.name}</h3>
                                            <span className="mt-1.5 inline-flex items-center rounded border border-gray-200 bg-[#f8faf9] px-2.5 py-0.5 text-[12px] font-medium text-secondary dark:border-gray-700 dark:bg-gray-800">
                                                {formatCategoryLabel(tpl.category)}
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            className="btn-modal-solid shrink-0"
                                            onClick={() => {
                                                handleTemplateSelect(tpl.name);
                                                setState({ activeTab: 'compose', editingDraftId: null });
                                            }}
                                        >
                                            <span>Use in Compose</span>
                                        </button>
                                    </div>

                                    <div className="text-[13.5px] leading-snug text-secondary">
                                        <span className="font-normal">Subject:</span> <span className="font-semibold text-primary dark:text-white">{tpl.subject}</span>
                                    </div>
                                </div>

                                <div className="rounded-md border border-gray-200 bg-[#f8faf9] px-4 py-3.5 text-[13.5px] leading-relaxed text-primary dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-200">
                                    <p className="line-clamp-4 whitespace-pre-line">{tpl.body}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ============================================================== */}
            {/* TAB 6: EMAIL HISTORY                                           */}
            {/* ============================================================== */}
            {state.activeTab === 'history' && (
                <div className="overview-panel contacts-data-table-wrap">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-3.5 dark:border-gray-800">
                        <h2 className="section-title !text-[15px]">
                            All Email History ({historyListTotal}){state.isLoadingEmails ? <span className="text-muted ml-2 text-[12px] font-normal">Loading...</span> : null}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3">
                            {periodFilterBar}
                            <div className="w-full sm:w-64">
                                <TextInput
                                    value={state.search}
                                    onChange={(v: string) => setState({ search: v, currentPage: 1 })}
                                    placeholder="Search student, email or subject..."
                                    bgColor="#f7f9f7"
                                    icon={<Search />}
                                />
                            </div>
                        </div>
                    </div>

                    <DataTable
                        className="contacts-data-table email-data-table table-responsive no-rounded"
                        records={paginatedHistory}
                        columns={historyColumns as any}
                        minHeight={220}
                        withBorder={false}
                        highlightOnHover
                        fetching={state.isLoadingEmails}
                        noRecordsText="No email history records match your filters."
                        onRowClick={(row: any) => {
                            const item = (row?.record || row) as HistoryEmail;
                            if (item?.inboxRef) openInboxModal(item.inboxRef);
                            else if (item?.sentRef) openSentModal(item.sentRef);
                        }}
                    />
                    {renderPaginationFooter(historyListTotal, 'records')}
                </div>
            )}

            {/* ============================================================== */}
            {/* MODALS & STUDENT PROFILE DRAWER                                */}
            {/* ============================================================== */}
            {/* Incoming Student Email Modal — Gmail-style: old message stays, reply fields below */}
            <Modal
                open={Boolean(state.viewingInbox)}
                close={closeViewModals}
                maxWidth={state.modalComposeMode ? 'max-w-3xl' : 'max-w-xl'}
                addHeader={
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[17px]">
                            Incoming Student Email — {state.viewingInbox?.student_name}
                        </div>
                        <p className="page-subtitle !mt-1">
                            From {state.viewingInbox?.student_name} · {state.viewingInbox?.received_at}
                            {(state.viewingInbox?.thread_messages?.length || state.viewingInbox?.message_count || 0) > 1
                                ? ` · ${state.viewingInbox?.thread_messages?.length || state.viewingInbox?.message_count} messages in thread`
                                : ''}
                        </p>
                    </div>
                }
                renderComponent={() =>
                    state.viewingInbox ? (
                        <div className="space-y-4">
                            <div className="space-y-1.5 rounded-md border border-gray-200 bg-[#f8faf9] p-4 text-[13px] dark:border-gray-700 dark:bg-[#121e32]">
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">From:</span>{' '}
                                    <span className="text-secondary">{state.viewingInbox.from_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">To:</span>{' '}
                                    <span className="text-secondary">{state.viewingInbox.to_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">Subject:</span>{' '}
                                    <span className="font-semibold text-primary dark:text-white">
                                        {cleanEmailSubject(state.viewingInbox.subject)}
                                    </span>
                                </div>
                            </div>

                            <EmailThreadView
                                body={state.viewingInbox.body}
                                threadMessages={state.viewingInbox.thread_messages}
                                rootDirection="incoming"
                                rootAuthor={state.viewingInbox.student_name}
                                rootTime={state.viewingInbox.received_at}
                                peerAuthor={state.viewingInbox.student_name}
                                staffAuthor="Staff"
                                className={
                                    state.modalComposeMode ? 'max-h-[220px] min-h-[80px]' : 'max-h-[360px] min-h-[120px]'
                                }
                            />

                            {state.modalComposeMode ? (
                                renderModalComposeForm()
                            ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <button
                                        type="button"
                                        className="detail-action-link"
                                        onClick={() =>
                                            state.viewingInbox &&
                                            openProfileByRef(
                                                state.viewingInbox.student_id,
                                                state.viewingInbox.from_email,
                                                state.viewingInbox.student_name
                                            )
                                        }
                                    >
                                        Open Student Profile →
                                    </button>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            className="btn-modal-solid"
                                            onClick={() =>
                                                state.viewingInbox && openReplyInCompose(state.viewingInbox, true)
                                            }
                                        >
                                            <CornerUpLeft />
                                            <span>Reply in Compose</span>
                                        </button>
                                        <button type="button" className="btn-modal-outline" onClick={closeViewModals}>
                                            Close
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : null
                }
            />

            {/* Sent Email Record Modal — Gmail-style: old message stays, reply fields below */}
            <Modal
                open={Boolean(state.viewingSent)}
                close={closeViewModals}
                maxWidth={state.modalComposeMode ? 'max-w-3xl' : 'max-w-xl'}
                addHeader={
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[17px]">
                            Sent Email Record — {state.viewingSent?.student_name}
                        </div>
                        <p className="page-subtitle !mt-1">
                            Sent by {state.viewingSent?.sent_by} · {state.viewingSent?.sent_at}
                            {(state.viewingSent?.thread_messages?.length || state.viewingSent?.message_count || 0) > 1
                                ? ` · ${state.viewingSent?.thread_messages?.length || state.viewingSent?.message_count} messages in thread`
                                : ''}
                        </p>
                    </div>
                }
                renderComponent={() =>
                    state.viewingSent ? (
                        <div className="space-y-4">
                            <div className="space-y-1.5 rounded-md border border-gray-200 bg-[#f8faf9] p-4 text-[13px] dark:border-gray-700 dark:bg-[#121e32]">
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">From:</span>{' '}
                                    <span className="text-secondary">{state.viewingSent.from_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">To:</span>{' '}
                                    <span className="text-secondary">{state.viewingSent.to_email}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">Subject:</span>{' '}
                                    <span className="font-semibold text-primary dark:text-white">
                                        {cleanEmailSubject(state.viewingSent.subject)}
                                    </span>
                                </div>
                                <div>
                                    <span className="font-semibold text-primary dark:text-white">Template:</span>{' '}
                                    <span className="text-secondary">{state.viewingSent.template_name}</span>
                                </div>
                            </div>

                            <EmailThreadView
                                body={state.viewingSent.body}
                                threadMessages={state.viewingSent.thread_messages}
                                rootDirection="outgoing"
                                rootAuthor={state.viewingSent.sent_by}
                                rootTime={state.viewingSent.sent_at}
                                peerAuthor={state.viewingSent.student_name}
                                staffAuthor={state.viewingSent.sent_by}
                                className={
                                    state.modalComposeMode ? 'max-h-[220px] min-h-[80px]' : 'max-h-[360px] min-h-[120px]'
                                }
                            />

                            {state.modalComposeMode ? (
                                renderModalComposeForm()
                            ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                                    <button
                                        type="button"
                                        className="detail-action-link"
                                        onClick={() =>
                                            state.viewingSent &&
                                            openProfileByRef(
                                                state.viewingSent.student_id,
                                                state.viewingSent.to_email,
                                                state.viewingSent.student_name
                                            )
                                        }
                                    >
                                        Open Student Profile →
                                    </button>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            className="btn-modal-solid"
                                            onClick={() =>
                                                state.viewingSent && openResendInCompose(state.viewingSent, true)
                                            }
                                        >
                                            <CornerUpLeft />
                                            <span>Reply in Compose</span>
                                        </button>
                                        <button type="button" className="btn-modal-outline" onClick={closeViewModals}>
                                            Close
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : null
                }
            />

            {/* Compose Email Preview Modal */}
            <Modal
                open={state.isOpenPreview}
                close={() => setState({ isOpenPreview: false })}
                maxWidth="max-w-xl"
                addHeader={
                    <div className="py-1 pr-6">
                        <div className="section-title !text-[17px]">Email Preview (Before Sending)</div>
                    </div>
                }
                renderComponent={() => (
                    <div className="space-y-4">
                        <div className="space-y-1.5 rounded-md border border-gray-200 bg-[#f8faf9] p-4 text-[13px] dark:border-gray-700 dark:bg-[#121e32]">
                            <div>
                                <span className="font-semibold text-primary dark:text-white">To:</span>{' '}
                                <span className="font-semibold text-primary dark:text-white">
                                    {selectedStudent.student_name} &lt;{state.composeTo.trim() || 'No email entered'}&gt;
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-primary dark:text-white">Subject:</span>{' '}
                                <span className="font-semibold text-primary dark:text-white">{state.composeSubject || '(No Subject)'}</span>
                            </div>
                        </div>

                        <div
                            className="email-compose-preview ql-editor custom-scroll max-h-[320px] min-h-[140px] overflow-y-auto rounded-md border border-gray-200 bg-white text-[13px] leading-relaxed text-primary dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200"
                            dangerouslySetInnerHTML={{
                                __html: isEmptyHtmlBody(state.composeBody) ? '<p>(Empty message body)</p>' : state.composeBody,
                            }}
                        />

                        {(state.composeAttachments as ComposeAttachment[]).length > 0 && (
                            <div className="space-y-2">
                                <p className="text-[12px] font-semibold text-secondary">Attachments ({(state.composeAttachments as ComposeAttachment[]).length})</p>
                                <div className="flex flex-col gap-1.5">
                                    {(state.composeAttachments as ComposeAttachment[]).map((att) => (
                                        <div
                                            key={att.id}
                                            className="flex items-center gap-2 rounded border border-gray-200 bg-[#f8faf9] px-3 py-1.5 text-[12px] dark:border-gray-700 dark:bg-[#121e32]"
                                        >
                                            <Paperclip className="text-dgreen h-3.5 w-3.5" />
                                            <span className="truncate font-medium text-primary dark:text-white">{att.name}</span>
                                            <span className="shrink-0 text-secondary">{formatFileSize(att.size)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                            <button type="button" className="btn-modal-outline" onClick={() => setState({ isOpenPreview: false })}>
                                Back to Edit
                            </button>
                        </div>
                    </div>
                )}
            />

            {/* Student Profile Sidebar */}
            <ContactDetailSidebar open={Boolean(state.profileStudent)} onClose={() => setState({ profileStudent: null })} contact={mapToSidebar(state.profileStudent)} />
        </div>
    );
};

export default EmailPage;
