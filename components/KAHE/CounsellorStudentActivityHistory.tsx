import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import moment from 'moment';
import { Activity, ArrowRight, Clock, FileMinus, FileUp, GitBranch, PencilLine, Search, UserPlus, X } from 'lucide-react';
import { capitalizeFLetter } from '@/utils/functions.utils';

type ActivityKind = 'stage' | 'created' | 'updated' | 'document' | 'other';

const PREVIEW_LIMIT = 15;

const activityKind = (action: string): ActivityKind => {
    const a = action.toLowerCase();
    if (a.includes('stage')) return 'stage';
    if (a.includes('document')) return 'document';
    if (a.includes('created')) return 'created';
    if (a.includes('updated')) return 'updated';
    return 'other';
};

const ROLE_BADGE: Record<string, string> = {
    telecaller: 'bg-emerald-50 text-dgreen dark:bg-emerald-900/30 dark:text-emerald-300',
    counsellor: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    admin: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
};

const initials = (name: string) =>
    String(name || '?')
        .replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p.charAt(0).toUpperCase())
        .join('') || '?';

const activityVisual = (action: string, kind: ActivityKind) => {
    const a = action.toLowerCase();
    if (kind === 'stage') return { icon: <GitBranch />, cls: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300' };
    if (kind === 'created') return { icon: <UserPlus />, cls: 'bg-emerald-50 text-dgreen dark:bg-emerald-900/30 dark:text-emerald-300' };
    if (kind === 'updated') return { icon: <PencilLine />, cls: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300' };
    if (kind === 'document') {
        return a.includes('remov') || a.includes('delet')
            ? { icon: <FileMinus />, cls: 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300' }
            : { icon: <FileUp />, cls: 'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-300' };
    }
    return { icon: <Activity />, cls: 'bg-gray-100 text-secondary dark:bg-gray-800' };
};

const outcomeClass = (outcome: string) => {
    const o = outcome.toLowerCase();
    if (/wrong|cancel|not attended|no response|not interested|out of scope/.test(o)) {
        return 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-300';
    }
    if (/complete|interested|connected|admitted/.test(o)) {
        return 'bg-emerald-50 text-dgreen dark:bg-emerald-900/30 dark:text-emerald-300';
    }
    if (/pending|busy|required|on hold/.test(o)) {
        return 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300';
    }
    return 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
};

const splitDateTime = (displayTime?: string, timestamp?: string) => {
    if (displayTime && displayTime.includes(',')) {
        const [date, ...rest] = displayTime.split(',');
        return { date: date.trim(), time: rest.join(',').trim() };
    }
    if (timestamp && moment(timestamp).isValid()) {
        return { date: moment(timestamp).format('DD MMM YYYY'), time: moment(timestamp).format('hh:mm A') };
    }
    return { date: displayTime || '—', time: '' };
};

const EmptyActivity: React.FC<{ message: string; height?: number }> = ({ message, height = 220 }) => (
    <div className="body-text flex flex-col items-center justify-center gap-2 text-center text-secondary" style={{ minHeight: height }}>
        <Activity className="h-8 w-8 text-muted" />
        <span>{message}</span>
    </div>
);

const RemarkValue: React.FC<{ value: string }> = ({ value }) => {
    const parts = value.split('->');
    if (parts.length === 2) {
        return (
            <span className="inline-flex flex-wrap items-center gap-1">
                <span className="text-secondary line-through">{parts[0].trim()}</span>
                <ArrowRight className="h-3 w-3 text-secondary" />
                <span className="font-semibold text-primary">{parts[1].trim()}</span>
            </span>
        );
    }
    return <span className="font-semibold text-primary">{value}</span>;
};

const Remarks: React.FC<{ remarks: string; structured: boolean }> = ({ remarks, structured }) => {
    if (!remarks) return null;
    if (!structured) {
        return <p className="body-text mt-2 rounded-lg bg-gray-50 px-3 py-2 italic text-primary dark:bg-gray-800/50">{remarks}</p>;
    }
    const entries = remarks
        .split(/;\s*/)
        .map((e) => e.trim())
        .filter(Boolean);
    return (
        <div className="mt-2 flex flex-wrap gap-1.5">
            {entries.map((entry, idx) => {
                const sep = entry.indexOf(':');
                return (
                    <span
                        key={idx}
                        className="body-sub-text inline-flex max-w-full flex-wrap items-center gap-1 break-words rounded-md border border-gray-100 bg-gray-50 px-2 py-1 text-secondary dark:border-gray-700 dark:bg-gray-800/50"
                    >
                        {sep > 0 ? (
                            <>
                                <span>{entry.slice(0, sep)}:</span>
                                <RemarkValue value={entry.slice(sep + 1).trim()} />
                            </>
                        ) : (
                            <RemarkValue value={entry} />
                        )}
                    </span>
                );
            })}
        </div>
    );
};

interface CounsellorStudentActivityHistoryProps {
    items: any[];
    onViewContact?: (contact: any) => void;
    showAll?: boolean;
    viewAllQuery?: Record<string, any>;
    subtitle?: string;
}

const CounsellorStudentActivityHistory: React.FC<CounsellorStudentActivityHistoryProps> = ({
    items,
    onViewContact,
    showAll = false,
    viewAllQuery,
    subtitle,
}) => {
    const router = useRouter();
    const [search, setSearch] = useState('');

    const activities = useMemo(
        () =>
            items.map((item, idx) => {
                const action = String(item?.action || 'Updated');
                const kind = activityKind(action);
                const { date, time } = splitDateTime(item?.displayTime, item?.timestamp);
                let outcome = String(item?.outcome || '');
                let title = action;
                if (kind === 'stage') {
                    const [stage = '', ...status] = action.split(':').slice(1).join(':').split('/');
                    title = stage.trim() ? `Stage updated to ${stage.trim()}` : action;
                    outcome = outcome || status.join('/').trim();
                    if (outcome.toLowerCase() === stage.trim().toLowerCase()) outcome = '';
                }
                return {
                    id: item?.id ?? idx,
                    contactId: item?.contactId,
                    enquiryId: String(item?.enquiryId || ''),
                    student: capitalizeFLetter(String(item?.studentName || '')) || 'Student',
                    staff: String(item?.staffName || 'Staff'),
                    role: String(item?.staffRole || '').toLowerCase(),
                    action,
                    title,
                    kind,
                    outcome,
                    remarks: String(item?.remarks || '').trim(),
                    date,
                    time,
                };
            }),
        [items]
    );

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return activities.filter(
            (a) =>
                !q ||
                [a.student, a.enquiryId, a.staff, a.action, a.remarks, a.outcome].some((v) =>
                    v.toLowerCase().includes(q)
                )
        );
    }, [activities, search]);

    const visible = useMemo(() => (showAll ? filtered : filtered.slice(0, PREVIEW_LIMIT)), [filtered, showAll]);

    const groups = useMemo(() => {
        const result: { date: string; items: typeof activities }[] = [];
        visible.forEach((a) => {
            const last = result[result.length - 1];
            if (last && last.date === a.date) last.items.push(a);
            else result.push({ date: a.date, items: [a] });
        });
        return result;
    }, [visible]);

    return (
        <section className="overview-panel flex min-w-0 flex-col overflow-hidden !p-0">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ed] text-dgreen dark:bg-[#14532d]/40 dark:text-[#86efac] [&>svg]:h-5 [&>svg]:w-5">
                        <Activity />
                    </span>
                    <div className="min-w-0">
                        <h2 className="section-title !text-[16px]">
                            {showAll ? 'All Activities' : 'My Student Activity History'}
                        </h2>
                        <p className="section-sub-title">
                            {subtitle ||
                                (showAll
                                    ? `${activities.length} ${activities.length === 1 ? 'activity' : 'activities'} recorded`
                                    : 'Recent updates made on your counselling and student contacts')}
                        </p>
                    </div>
                </div>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search student or activity"
                        className="body-text w-72 max-w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-8 text-primary placeholder:text-muted focus:border-[#39854a] focus:outline-none focus:ring-1 focus:ring-[#39854a] dark:border-gray-700 dark:bg-[#121e32]"
                    />
                    {search && (
                        <button
                            type="button"
                            aria-label="Clear search"
                            onClick={() => setSearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-primary"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>
            </header>

            <div className="flex-1 p-5">
                {activities.length === 0 ? (
                    <EmptyActivity message="No student activity recorded yet" />
                ) : (
                    <>
                        {filtered.length === 0 ? (
                            <EmptyActivity message="No activity matches your search" height={140} />
                        ) : (
                            <div className="space-y-6">
                                {groups.map((group, gIdx) => (
                                    <div key={`${group.date}-${gIdx}`}>
                                        <div className="mb-3 flex items-center gap-3">
                                            <span className="body-sub-text rounded-md bg-gray-100 px-2.5 py-1 font-semibold uppercase tracking-wide text-primary dark:bg-gray-800">
                                                {group.date}
                                            </span>
                                            <span className="h-px flex-1 bg-gray-100 dark:bg-gray-800" />
                                        </div>
                                        <ol className="relative">
                                            {group.items.map((a, idx) => {
                                                const visual = activityVisual(a.action, a.kind);
                                                const isLast = idx === group.items.length - 1;
                                                return (
                                                    <li key={a.id} className="relative flex gap-4 pb-4 last:pb-0">
                                                        {!isLast && (
                                                            <span className="absolute bottom-0 left-[19px] top-11 w-px bg-gray-200 dark:bg-gray-700" />
                                                        )}
                                                        <span
                                                            className={`relative z-[1] flex h-10 w-10 shrink-0 items-center justify-center rounded-full [&>svg]:h-[18px] [&>svg]:w-[18px] ${visual.cls}`}
                                                        >
                                                            {visual.icon}
                                                        </span>
                                                        <div className="min-w-0 flex-1 rounded-xl border border-gray-100 bg-white px-4 py-3 transition hover:border-gray-200 hover:shadow-sm dark:border-gray-800 dark:bg-transparent dark:hover:border-gray-700">
                                                            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                                                                <div className="min-w-0">
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        {onViewContact && a.contactId ? (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    onViewContact({
                                                                                        id: a.contactId,
                                                                                        student_name: a.student,
                                                                                        enquiry_id: a.enquiryId,
                                                                                        record_number: a.enquiryId,
                                                                                    })
                                                                                }
                                                                                className="body-text font-semibold text-primary hover:text-green hover:underline"
                                                                            >
                                                                                {a.student}
                                                                            </button>
                                                                        ) : (
                                                                            <span className="body-text font-semibold text-primary">
                                                                                {a.student}
                                                                            </span>
                                                                        )}
                                                                        {a.enquiryId && (
                                                                            <span className="body-sub-text text-secondary">
                                                                                {a.enquiryId}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className="body-text mt-1 flex flex-wrap items-center gap-2 text-primary">
                                                                        <span>{a.title}</span>
                                                                        {a.outcome && (
                                                                            <span
                                                                                className={`body-sub-text rounded-md px-2 py-0.5 font-semibold ${outcomeClass(
                                                                                    a.outcome
                                                                                )}`}
                                                                            >
                                                                                {a.outcome}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                                <span className="body-sub-text inline-flex shrink-0 items-center gap-1 text-secondary">
                                                                    <Clock className="h-3.5 w-3.5" />
                                                                    {a.time}
                                                                </span>
                                                            </div>
                                                            <Remarks
                                                                remarks={a.remarks}
                                                                structured={a.kind === 'updated' || a.kind === 'document'}
                                                            />
                                                            <div className="body-sub-text mt-2.5 flex flex-wrap items-center gap-2 text-secondary">
                                                                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-100 text-[9px] font-bold text-primary dark:bg-gray-800">
                                                                    {initials(a.staff)}
                                                                </span>
                                                                <span className="font-semibold text-primary">{a.staff}</span>
                                                                {a.role && (
                                                                    <span
                                                                        className={`inline-flex rounded-md px-1.5 py-0.5 text-[11px] font-semibold capitalize ${
                                                                            ROLE_BADGE[a.role] ||
                                                                            'bg-gray-100 text-secondary dark:bg-gray-800'
                                                                        }`}
                                                                    >
                                                                        {a.role}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </li>
                                                );
                                            })}
                                        </ol>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
                            <span className="body-sub-text text-secondary">
                                Showing {visible.length} of {filtered.length} activities
                            </span>
                            {!showAll && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        router.push({ pathname: '/student_activity_history', query: viewAllQuery })
                                    }
                                    className="btn-action-outline"
                                >
                                    <span>View All</span>
                                    <ArrowRight />
                                </button>
                            )}
                        </div>
                    </>
                )}
            </div>
        </section>
    );
};

export default CounsellorStudentActivityHistory;
