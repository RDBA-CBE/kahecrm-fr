import React from 'react';
import type { NextRouter } from 'next/router';
import moment from 'moment';
import type { DataTableColumn } from 'mantine-datatable';
import { Eye, MessageCircle, Paperclip } from 'lucide-react';
import Models from '@/imports/models.import';
import Modal from '@/common_component/modal';
import { getStageBadgeClass } from '@/utils/functions.utils';
import { navigateToContactChat } from '@/utils/contactCommunication.utils';

const WHATSAPP_SUPPORTED_PERIODS: Record<string, string> = {
    All: 'all',
    Today: 'today',
    'This Week': 'this_week',
    'This Month': 'this_month',
    'This Year': 'this_year',
};

export const cleanWhatsappPreview = (text?: string) =>
    String(text || '')
        .replace(/\s+/g, ' ')
        .trim();

export const stripEmailHtml = (body?: string, isHtml?: boolean) => {
    const raw = String(body || '').replace(/\r\n/g, '\n');
    if (!raw.trim()) return '';
    const looksHtml =
        isHtml === true || /<\/?(?:p|div|br|span|strong|em|b|i|u|ul|ol|li|a|table|tr|td|th|h[1-6])\b/i.test(raw);
    if (!looksHtml) return raw.replace(/\n{3,}/g, '\n\n').trim();
    return raw
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(?:p|div|li|tr|h[1-6])>/gi, '\n')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n[ \t]+/g, '\n')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
};

export const formatEmailDateTime = (iso?: string | null) => {
    if (!iso) return '—';
    const m = moment(iso);
    return m.isValid() ? m.format('DD/MM/YYYY · hh:mm A') : String(iso);
};

interface FetchCommTableParams {
    datePeriod: string;
    fromDate: Date | null;
    toDate: Date | null;
    search?: string;
    staffId?: string | number | null;
    team?: boolean | null;
    staffRole?: string | null;
    page?: number;
    pageSize?: number;
}

export async function fetchWhatsappChatsData({
    datePeriod,
    fromDate,
    toDate,
    search = '',
    staffId = null,
    team = null,
    staffRole = null,
    page = 1,
    pageSize = 10,
}: FetchCommTableParams) {
    const supportedPreset = WHATSAPP_SUPPORTED_PERIODS[datePeriod];
    const apiPreset = supportedPreset || 'all';
    const res: any = await Models.whatsapp.whatsapp_contact_list(
        1,
        'permitted',
        apiPreset,
        search.trim(),
        staffId || null,
        team,
        staffRole || null
    );
    const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
    let rows = Array.isArray(rawList) ? rawList : [];

    // For periods not directly supported as a date_preset by whatsapp/chats, filter client-side
    if (!supportedPreset && datePeriod !== 'All' && (fromDate || toDate)) {
        const start = fromDate ? moment(fromDate).startOf('day') : null;
        const end = toDate ? moment(toDate).endOf('day') : null;
        rows = rows.filter((item: any) => {
            const ts = item?.lastMessageTime ?? item?.updatedAt ?? item?.createdAt;
            if (!ts) return false;
            const m = moment(ts);
            if (!m.isValid()) return false;
            if (start && m.isBefore(start)) return false;
            if (end && m.isAfter(end)) return false;
            return true;
        });
    }

    const total = rows.length;
    const safePage = Math.max(1, Math.min(page, Math.max(1, Math.ceil(total / pageSize))));
    const startIdx = (safePage - 1) * pageSize;

    return {
        allRows: rows,
        pageRows: rows.slice(startIdx, startIdx + pageSize),
        total,
        page: safePage,
    };
}

export async function fetchEmailSentData({
    datePeriod,
    fromDate,
    toDate,
    search = '',
    staffId = null,
    team = null,
    staffRole = null,
    page = 1,
    pageSize = 10,
}: FetchCommTableParams) {
    const supportedPreset = WHATSAPP_SUPPORTED_PERIODS[datePeriod];
    const datePreset = supportedPreset || 'custom';
    const dateFrom = datePreset === 'custom' && fromDate ? moment(fromDate).format('YYYY-MM-DD') : null;
    const dateTo = datePreset === 'custom' && toDate ? moment(toDate).format('YYYY-MM-DD') : null;
    const res: any = await Models.email.email_list(
        'sent',
        page,
        pageSize,
        search.trim(),
        datePreset,
        dateFrom,
        dateTo,
        null,
        staffId || null,
        team,
        staffRole || null
    );
    const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
    const rows = Array.isArray(rawList) ? rawList : [];
    const meta = res?.meta || {};
    return {
        rows,
        total: Number(meta.total ?? rows.length),
        page: Number(meta.page ?? page),
    };
}

export function buildWhatsappTableColumns({
    router,
    chatPath,
    onViewContact,
}: {
    router: NextRouter;
    chatPath: string;
    onViewContact: (contact: any) => void;
}): DataTableColumn<any>[] {
    return [
        {
            accessor: 'studentName',
            title: 'Student Name',
            render: (row: any) => (
                <button type="button" onClick={() => onViewContact(row)} className="flex flex-col text-left">
                    <span className="font-semibold text-gray-900 hover:text-[#39854a] dark:text-white">
                        {row.studentName || 'Unknown'}
                    </span>
                    <span className="mt-0.5 text-xs text-gray-400">
                        {[
                            row.enquiryId || (row.id ? `ID: ${row.id}` : ''),
                            row.currentQualification || row.educationLevel,
                        ]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                    </span>
                </button>
            ),
        },
        {
            accessor: 'mobile',
            title: 'Mobile',
            render: (row: any) => (
                <span className="whitespace-nowrap font-semibold text-gray-900 dark:text-white">
                    {row.mobile || row.mobileNormalized || '—'}
                </span>
            ),
        },
        {
            accessor: 'lastMessage',
            title: 'Last Message',
            render: (row: any) => {
                const preview = cleanWhatsappPreview(row.lastMessage);
                const isOutgoing = String(row.lastMessageDirection || '').toLowerCase() === 'outgoing';
                return (
                    <div className="flex max-w-[300px] flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                            {row.lastMessageDirection && (
                                <span
                                    className={`inline-flex shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                                        isOutgoing
                                            ? 'bg-[#eaf5ed] text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac]'
                                            : 'bg-[#fef7e6] text-[#b45309] dark:bg-amber-950/40 dark:text-amber-300'
                                    }`}
                                >
                                    {isOutgoing ? 'Sent' : 'Received'}
                                </span>
                            )}
                            {row.lastMessageAttachment && (
                                <span
                                    className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-[#39854a]"
                                    title={String(row.lastMessageAttachment)}
                                >
                                    <Paperclip className="h-3 w-3" />
                                </span>
                            )}
                        </div>
                        <span className="truncate text-xs text-gray-700 dark:text-gray-300" title={row.lastMessage || ''}>
                            {preview || (row.lastMessageAttachment ? String(row.lastMessageAttachment) : '—')}
                        </span>
                    </div>
                );
            },
        },
        {
            accessor: 'lastMessageSenderName',
            title: 'Sent By',
            render: (row: any) => (
                <span className="whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {row.lastMessageSenderName || row.assignedToName || '—'}
                </span>
            ),
        },
        {
            accessor: 'lastMessageTime',
            title: 'Last Activity',
            render: (row: any) => (
                <span className="whitespace-nowrap font-mono text-xs text-gray-600 dark:text-gray-300">
                    {row.lastMessageDisplay ||
                        (row.lastMessageTime ? moment(row.lastMessageTime).format('DD MMM, hh:mm A') : '—')}
                </span>
            ),
        },
        {
            accessor: 'admissionStage',
            title: 'Stage',
            render: (row: any) => {
                const statusStr = row.admissionStage || 'New';
                return (
                    <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${getStageBadgeClass(
                            String(statusStr)
                        )}`}
                    >
                        {statusStr}
                    </span>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: any) => (
                <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                    <button
                        type="button"
                        onClick={() =>
                            navigateToContactChat(router, chatPath, row, row.mobile || row.mobileNormalized)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[#cce5d5] bg-[#eaf5ed] px-2.5 py-1 text-xs font-semibold text-[#1b5e3a] transition hover:bg-[#d8eedf]"
                    >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Chat</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => onViewContact(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                    </button>
                </div>
            ),
        },
    ];
}

export function buildEmailTableColumns({
    onViewContact,
    onPreviewEmail,
}: {
    router?: NextRouter;
    emailPath?: string;
    onViewContact: (contact: any) => void;
    onPreviewEmail: (email: any) => void;
}): DataTableColumn<any>[] {
    return [
        {
            accessor: 'studentName',
            title: 'Student',
            render: (row: any) => (
                <button
                    type="button"
                    disabled={!row.contactId}
                    onClick={() => {
                        if (row.contactId) {
                            onViewContact({ id: row.contactId, student_name: row.studentName });
                        }
                    }}
                    className={`text-left text-sm font-semibold text-gray-900 dark:text-white ${
                        row.contactId ? 'hover:text-[#39854a]' : 'cursor-default'
                    }`}
                >
                    {row.studentName || 'Unknown'}
                </button>
            ),
        },
        {
            accessor: 'toEmail',
            title: 'To Email',
            render: (row: any) => (
                <span
                    className="block max-w-[210px] truncate text-sm text-gray-600 dark:text-gray-300"
                    title={row.toEmail || ''}
                >
                    {row.toEmail || '—'}
                </span>
            ),
        },
        {
            accessor: 'subject',
            title: 'Subject',
            render: (row: any) => {
                const subject = String(row.subject || '(No Subject)').trim();
                const snippet = stripEmailHtml(row.body, row.isHtml).replace(/\s+/g, ' ').trim();
                return (
                    <div className="flex max-w-[280px] flex-col">
                        <span className="truncate text-sm font-semibold text-gray-900 dark:text-white" title={subject}>
                            {subject}
                        </span>
                        <span className="mt-0.5 truncate text-xs text-secondary" title={snippet}>
                            {snippet || '—'}
                        </span>
                    </div>
                );
            },
        },
        {
            accessor: 'sentByName',
            title: 'Sent By',
            render: (row: any) => (
                <span className="whitespace-nowrap text-sm text-gray-600 dark:text-gray-300">
                    {row.sentByName || row.fromEmail || '—'}
                </span>
            ),
        },
        {
            accessor: 'sentAt',
            title: 'Sent At',
            render: (row: any) => (
                <span className="whitespace-nowrap font-mono text-xs text-gray-600 dark:text-gray-300">
                    {formatEmailDateTime(row.sentAt)}
                </span>
            ),
        },
        {
            accessor: 'status',
            title: 'Status',
            render: (row: any) => {
                const isInbox =
                    String(row.folder || '').toLowerCase() === 'inbox' ||
                    String(row.status || '').toLowerCase() === 'received';
                const label = row.status || (isInbox ? 'Received' : 'Sent');
                return (
                    <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                            isInbox
                                ? 'border-[#f3d9a4] bg-[#fef7e6] text-[#b45309]'
                                : 'border-[#cce5d5] bg-[#eaf5ed] text-[#1b5e3a]'
                        }`}
                    >
                        {label}
                    </span>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: any) => (
                <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                    <button
                        type="button"
                        onClick={() => onPreviewEmail(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                    </button>
                </div>
            ),
        },
    ];
}

export const DashboardEmailPreviewModal: React.FC<{
    email: any | null;
    emailPath?: string;
    router?: NextRouter;
    onClose: () => void;
}> = ({ email, onClose }) => (
    <Modal open={Boolean(email)} close={onClose} title={email?.subject || '(No Subject)'} maxWidth="max-w-2xl">
        {email && (
            <div className="space-y-4">
                <div className="grid grid-cols-1 gap-2 rounded-lg border border-gray-100 bg-gray-50 p-3 text-xs sm:grid-cols-2 dark:border-gray-800 dark:bg-[#121e32]">
                    <div>
                        <span className="font-semibold text-gray-500">Student: </span>
                        <span className="font-semibold text-gray-900 dark:text-white">
                            {email.studentName || 'Unknown'}
                        </span>
                    </div>
                    <div>
                        <span className="font-semibold text-gray-500">Status: </span>
                        <span
                            className={`font-semibold ${
                                String(email.folder || '').toLowerCase() === 'inbox' ||
                                String(email.status || '').toLowerCase() === 'received'
                                    ? 'text-[#b45309]'
                                    : 'text-[#1b5e3a]'
                            }`}
                        >
                            {email.status || 'Sent'}
                        </span>
                    </div>
                    <div className="truncate">
                        <span className="font-semibold text-gray-500">From: </span>
                        <span className="text-gray-800 dark:text-gray-200">{email.fromEmail || '—'}</span>
                    </div>
                    <div className="truncate">
                        <span className="font-semibold text-gray-500">To: </span>
                        <span className="text-gray-800 dark:text-gray-200">{email.toEmail || '—'}</span>
                    </div>
                    <div>
                        <span className="font-semibold text-gray-500">Sent By: </span>
                        <span className="text-gray-800 dark:text-gray-200">
                            {email.sentByName || email.fromEmail || '—'}
                        </span>
                    </div>
                    <div>
                        <span className="font-semibold text-gray-500">Date & Time: </span>
                        <span className="font-mono text-gray-800 dark:text-gray-200">
                            {formatEmailDateTime(email.sentAt)}
                        </span>
                    </div>
                </div>

                {Array.isArray(email.threadMessages) && email.threadMessages.length > 1 ? (
                    <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
                        {email.threadMessages.map((msg: any, idx: number) => (
                            <div
                                key={msg?.id ?? idx}
                                className="rounded-lg border border-gray-200 bg-white p-3.5 text-sm dark:border-gray-700 dark:bg-[#0e1726]"
                            >
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                                    <span className="font-semibold text-gray-900 dark:text-white">
                                        {msg?.sentByName || msg?.fromEmail || '—'}
                                    </span>
                                    <span className="font-mono">{formatEmailDateTime(msg?.sentAt)}</span>
                                </div>
                                <p className="whitespace-pre-line text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                                    {stripEmailHtml(msg?.body, msg?.isHtml) || '(Empty message body)'}
                                </p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="max-h-[420px] overflow-y-auto whitespace-pre-line rounded-lg border border-gray-200 bg-white p-4 text-sm leading-relaxed text-gray-800 dark:border-gray-700 dark:bg-[#0e1726] dark:text-gray-200">
                        {stripEmailHtml(email.body, email.isHtml) || '(Empty message body)'}
                    </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-gray-200 px-3.5 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        Close
                    </button>
                </div>
            </div>
        )}
    </Modal>
);
