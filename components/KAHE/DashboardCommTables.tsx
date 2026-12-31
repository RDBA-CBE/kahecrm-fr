import React from 'react';
import type { NextRouter } from 'next/router';
import moment from 'moment';
import type { DataTableColumn } from 'mantine-datatable';
import { Eye, MessageCircle, Paperclip } from 'lucide-react';
import Models from '@/imports/models.import';
import Modal from '@/common_component/modal';
import { capitalizeFLetter, getStageBadgeClass } from '@/utils/functions.utils';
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
    const datePreset = supportedPreset || 'custom';
    const dateFrom = datePreset === 'custom' && fromDate ? moment(fromDate).format('YYYY-MM-DD') : null;
    const dateTo = datePreset === 'custom' && toDate ? moment(toDate).format('YYYY-MM-DD') : null;
    const res: any = await Models.whatsapp.sent_message_list({
        direction: 'outgoing',
        date_preset: datePreset,
        date_from: dateFrom,
        date_to: dateTo,
        search: search.trim(),
        page,
        pageSize,
        staff_id: staffId || null,
        team,
        staff_role: staffRole || null,
    });
    const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
    const rows = Array.isArray(rawList) ? rawList : [];
    const meta = res?.meta;
    const hasServerPagination = meta?.total != null && rows.length <= pageSize;

    if (hasServerPagination) {
        return {
            allRows: rows,
            pageRows: rows,
            total: Number(meta.total),
            page: Number(meta.page ?? page),
        };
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

export async function fetchCallEntriesData({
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
    const res: any = await Models.contacts.call_entries({
        page,
        pageSize,
        search: search.trim(),
        date_preset: datePreset,
        date_from: dateFrom,
        date_to: dateTo,
        staff_id: staffId || null,
        team,
        staff_role: staffRole || null,
    });
    const rawList = res?.data ?? res?.results ?? (Array.isArray(res) ? res : []);
    const rows = Array.isArray(rawList) ? rawList : [];
    const meta = res?.meta || {};
    return {
        rows,
        total: Number(meta.total ?? rows.length),
        page: Number(meta.page ?? page),
    };
}

export function buildCallEntriesTableColumns({
    onViewContact,
}: {
    onViewContact: (contact: any) => void;
}): DataTableColumn<any>[] {
    return [
        {
            accessor: 'studentName',
            title: 'Student Name',
            render: (row: any) => {
                const contactRef = { ...row, id: row.contactId ?? row.id };
                return (
                    <button type="button" onClick={() => onViewContact(contactRef)} className="flex flex-col text-left">
                        <span className="font-semibold text-primary hover:text-[#39854a] dark:text-white">
                            {row.studentName || 'Unknown'}
                        </span>
                        <span className="mt-0.5 text-xs text-secondary">
                            {[row.enquiryId, row.currentQualification || row.educationLevel].filter(Boolean).join(' · ') ||
                                '—'}
                        </span>
                    </button>
                );
            },
        },
        {
            accessor: 'mobile',
            title: 'Mobile',
            render: (row: any) => (
                <span className="whitespace-nowrap font-semibold text-primary dark:text-white">
                    {row.mobile || row.mobileNormalized || '—'}
                </span>
            ),
        },
        {
            accessor: 'callerName',
            title: 'Caller',
            render: (row: any) => (
                <div className="flex flex-col">
                    <span className="whitespace-nowrap text-sm font-medium text-primary dark:text-white">
                        {row.callerName || '—'}
                    </span>
                    {row.callerRole && (
                        <span className="mt-0.5 text-xs text-secondary">{capitalizeFLetter(row.callerRole)}</span>
                    )}
                </div>
            ),
        },
        {
            accessor: 'lastCallAt',
            title: 'Last Call',
            render: (row: any) => (
                <div className="flex flex-col">
                    <span className="whitespace-nowrap font-mono text-xs text-gray-700 dark:text-gray-300">
                        {row.lastCallDisplayTime ||
                            (row.lastCallAt
                                ? moment(row.lastCallAt).format('DD MMM YYYY, hh:mm A')
                                : row.callDate || '—')}
                    </span>
                    <span className="mt-0.5 text-xs text-secondary">
                        Calls today: {Number(row.callsCountToday ?? 0)}
                    </span>
                </div>
            ),
        },
        {
            accessor: 'callOutcome',
            title: 'Outcome',
            render: (row: any) => (
                <span className="whitespace-nowrap text-sm font-semibold text-primary dark:text-white">
                    {row.callOutcome || row.stageStatus || '—'}
                </span>
            ),
        },
        {
            accessor: 'lastAction',
            title: 'Last Action',
            render: (row: any) => (
                <div className="flex max-w-[260px] flex-col">
                    <span className="truncate text-sm text-gray-700 dark:text-gray-300" title={row.lastAction || ''}>
                        {row.lastAction || '—'}
                    </span>
                    {row.lastCallRemarks && (
                        <span className="mt-0.5 truncate text-xs text-secondary" title={row.lastCallRemarks}>
                            {row.lastCallRemarks}
                        </span>
                    )}
                </div>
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
                        onClick={() => onViewContact({ ...row, id: row.contactId ?? row.id })}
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

const getDeliveryStatusClass = (status?: string) => {
    const s = String(status || '').toLowerCase();
    if (['replied', 'read', 'delivered'].includes(s)) {
        return 'border-[#cce5d5] bg-[#eaf5ed] text-[#1b5e3a] dark:border-[#2c4a39] dark:bg-[#14532d]/40 dark:text-[#86efac]';
    }
    if (['failed', 'error', 'undelivered'].includes(s)) {
        return 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-300';
    }
    return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/40 dark:text-blue-300';
};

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
            render: (row: any) => {
                const contactRef = {
                    ...row,
                    id: row.contactId ?? row.id,
                    mobile: row.waId || row.mobile || '',
                };
                return (
                    <button
                        type="button"
                        disabled={!row.contactId}
                        onClick={() => row.contactId && onViewContact(contactRef)}
                        className={`text-left text-sm font-semibold text-primary dark:text-white ${
                            row.contactId ? 'hover:text-[#39854a]' : 'cursor-default'
                        }`}
                    >
                        {row.studentName || '—'}
                    </button>
                );
            },
        },
        {
            accessor: 'waId',
            title: 'Recipient',
            render: (row: any) => {
                const contactRef = {
                    ...row,
                    id: row.contactId ?? row.id,
                    mobile: row.waId || row.mobile || '',
                };
                return (
                    <button
                        type="button"
                        disabled={!row.contactId}
                        onClick={() => row.contactId && onViewContact(contactRef)}
                        className="flex flex-col text-left"
                    >
                        <span
                            className={`whitespace-nowrap font-semibold text-primary dark:text-white ${
                                row.contactId ? 'hover:text-[#39854a]' : 'cursor-default'
                            }`}
                        >
                            {row.waId || row.mobile || '—'}
                        </span>
                        {/* {row.contactId && (
                            <span className="mt-0.5 text-xs text-secondary">Contact #{row.contactId}</span>
                        )} */}
                    </button>
                );
            },
        },
        {
            accessor: 'text',
            title: 'Message',
            render: (row: any) => {
                const preview = cleanWhatsappPreview(row.text);
                const hasMedia = row.attachmentType && String(row.attachmentType).toLowerCase() !== 'text';
                return (
                    <div className="flex max-w-[340px] flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                            {row.messageType && (
                                <span className="inline-flex shrink-0 rounded bg-[#eaf5ed] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac]">
                                    {row.messageType}
                                </span>
                            )}
                            {hasMedia && (
                                <span
                                    className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-[#39854a]"
                                    title={String(row.attachmentType)}
                                >
                                    <Paperclip className="h-3 w-3" />
                                    <span>{capitalizeFLetter(row.attachmentType)}</span>
                                </span>
                            )}
                        </div>
                        <span className="truncate text-xs text-gray-700 dark:text-gray-300" title={row.text || ''}>
                            {preview || '—'}
                        </span>
                    </div>
                );
            },
        },
        {
            accessor: 'templateName',
            title: 'Template',
            render: (row: any) => (
                <span
                    className="block max-w-[210px] truncate text-xs font-medium text-gray-700 dark:text-gray-300"
                    title={row.templateName || ''}
                >
                    {row.templateName || '—'}
                </span>
            ),
        },
        {
            accessor: 'senderName',
            title: 'Sent By',
            render: (row: any) => (
                <div className="flex flex-col">
                    <span className="whitespace-nowrap text-sm font-medium text-primary dark:text-white">
                        {row.senderName || '—'}
                    </span>
                    {(row.isBot || row.senderType) && (
                        <span className="mt-0.5 text-xs text-secondary">
                            {row.isBot ? 'Bot' : capitalizeFLetter(row.senderType)}
                        </span>
                    )}
                </div>
            ),
        },
        {
            accessor: 'timestamp',
            title: 'Sent At',
            render: (row: any) => (
                <span className="whitespace-nowrap font-mono text-xs text-gray-600 dark:text-gray-300">
                    {row.displayTime || (row.timestamp ? moment(row.timestamp).format('DD MMM, hh:mm A') : '—')}
                </span>
            ),
        },
        {
            accessor: 'deliveryStatus',
            title: 'Status',
            render: (row: any) => {
                const status = String(row.deliveryStatus || 'Sent');
                return (
                    <span
                        className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${getDeliveryStatusClass(
                            status
                        )}`}
                    >
                        {capitalizeFLetter(status)}
                    </span>
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            titleClassName: '!text-center',
            textAlignment: 'center' as const,
            render: (row: any) => {
                const contactRef = {
                    ...row,
                    id: row.contactId ?? row.id,
                    mobile: row.waId || row.mobile || '',
                };
                return (
                    <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                        <button
                            type="button"
                            onClick={() => navigateToContactChat(router, chatPath, contactRef, row.waId || row.mobile)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#cce5d5] bg-[#eaf5ed] px-2.5 py-1 text-xs font-semibold text-[#1b5e3a] transition hover:bg-[#d8eedf]"
                        >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Chat</span>
                        </button>
                        {row.contactId && (
                            <button
                                type="button"
                                onClick={() => onViewContact(contactRef)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                            >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View</span>
                            </button>
                        )}
                    </div>
                );
            },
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
                    className={`text-left text-sm font-semibold text-primary dark:text-white ${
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
                        <span className="truncate text-sm font-semibold text-primary dark:text-white" title={subject}>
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
                        <span className="font-semibold text-primary dark:text-white">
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
                                    <span className="font-semibold text-primary dark:text-white">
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
