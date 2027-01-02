import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSelector } from 'react-redux';
import type { ApexOptions } from 'apexcharts';
import moment from 'moment';
import {
    AlertCircle,
    Award,
    FileText,
    Heart,
    BarChart3,
    Building2,
    CalendarCheck,
    CalendarClock,
    CheckCircle2,
    ClipboardList,
    Clock,
    GraduationCap,
    Hourglass,
    Layers,
    Loader,
    PhoneCall,
    PieChart,
    Table2,
    UserCheck,
    UserPlus,
    Users,
} from 'lucide-react';
import { IRootState } from '@/store';
import CounsellorStudentActivityHistory from '@/components/KAHE/CounsellorStudentActivityHistory';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const FONT = 'Inter, sans-serif';
const PALETTE = [
    '#246b45',
    '#db6810',
    '#0f5684',
    '#6d0792',
    '#64748b',
    '#b91c1c',
    '#fee32a',
    '#408f65',
    '#0f766e',
    '#15803d',
    '#475569',
];

const STAGE_COLORS: Record<string, string> = {
    new: '#0f5684',
    contacted: '#246b45',
    interested: '#db6810',
    'follow up': '#6d0792',
    counselling: '#408f65',
    'admission process': '#63a983',
    applied: '#63a983',
    admitted: '#14532d',
};

const FOLLOWUP_COLORS: Record<string, string> = {
    scheduled: '#246b45',
    'due today': '#db6810',
    upcoming: '#0f5684',
    overdue: '#b91c1c',
    completed: '#15803d',
};

const num = (value: any) => {
    const n = Number(value ?? 0);
    return Number.isFinite(n) ? n : 0;
};
const list = (value: any): any[] => (Array.isArray(value) ? value : []);
const sum = (values: number[]) => values.reduce((acc, v) => acc + v, 0);
const paletteAt = (idx: number) => PALETTE[idx % PALETTE.length];

const useChartTheme = () => {
    const isDark = useSelector(
        (state: IRootState) => state.themeConfig.theme === 'dark' || state.themeConfig.isDarkMode
    );
    return useMemo(
        () => ({
            text: isDark ? '#94a3b8' : '#64748b',
            strong: isDark ? '#f8fafc' : '#0f172a',
            grid: isDark ? '#1e293b' : '#eef2f6',
            axis: isDark ? '#334155' : '#d1d5db',
            panel: isDark ? '#0e1726' : '#ffffff',
        }),
        [isDark]
    );
};

// =============================================================================
// SHARED BUILDING BLOCKS
// =============================================================================

const ViewModeToggle: React.FC<{ viewMode: 'chart' | 'table'; onChange: (mode: 'chart' | 'table') => void }> = ({
    viewMode,
    onChange,
}) => (
    <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-800/60">
        <button
            type="button"
            onClick={() => onChange('chart')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-semibold transition ${
                viewMode === 'chart'
                    ? 'bg-white text-[#14532d] shadow-sm dark:bg-[#0e1726] dark:text-[#86efac]'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400'
            }`}
        >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Chart</span>
        </button>
        <button
            type="button"
            onClick={() => onChange('table')}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-semibold transition ${
                viewMode === 'table'
                    ? 'bg-white text-[#14532d] shadow-sm dark:bg-[#0e1726] dark:text-[#86efac]'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400'
            }`}
        >
            <Table2 className="h-3.5 w-3.5" />
            <span>Table</span>
        </button>
    </div>
);

const Section: React.FC<{
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    actions?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}> = ({ icon, title, subtitle, actions, children, className = '' }) => (
    <section className={`overview-panel flex min-w-0 flex-col overflow-hidden !p-0 ${className}`}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
            <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ed] text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac] [&>svg]:h-5 [&>svg]:w-5">
                    {icon}
                </span>
                <div className="min-w-0">
                    <h2 className="section-title text-primary">{title}</h2>
                    {subtitle && <p className="mt-1 text-[12.5px] text-secondary">{subtitle}</p>}
                </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
        <div className="flex-1 p-5">{children}</div>
    </section>
);

const EmptyState: React.FC<{ message: string; height?: number }> = ({ message, height = 220 }) => (
    <div
        className="flex flex-col items-center justify-center gap-2 text-center text-sm text-gray-400"
        style={{ minHeight: height }}
    >
        <BarChart3 className="h-8 w-8 text-gray-300 dark:text-gray-600" />
        <span>{message}</span>
    </div>
);

const ToggleSection: React.FC<{
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    extra?: React.ReactNode;
    chart: React.ReactNode;
    table: React.ReactNode;
    empty?: boolean;
    emptyText?: string;
    className?: string;
    showToggle?: boolean;
}> = ({
    icon,
    title,
    subtitle,
    extra,
    chart,
    table,
    empty,
    emptyText = 'No data available',
    className,
    showToggle = true,
}) => {
    const [view, setView] = useState<'chart' | 'table'>('chart');
    return (
        <Section
            className={className}
            icon={icon}
            title={title}
            subtitle={subtitle}
            actions={
                <>
                    {extra}
                    {showToggle && <ViewModeToggle viewMode={view} onChange={setView} />}
                </>
            }
        >
            {empty ? <EmptyState message={emptyText} /> : !showToggle || view === 'chart' ? chart : table}
        </Section>
    );
};

interface Column<T> {
    key: string;
    title: React.ReactNode;
    align?: 'left' | 'right' | 'center';
    render: (row: T, idx: number) => React.ReactNode;
    footer?: React.ReactNode;
}

const alignClass = (align?: Column<any>['align']) =>
    align === 'right' ? '!text-right' : align === 'center' ? '!text-center' : '!text-left';

function ReportTable<T>({
    columns,
    rows,
    rowKey,
    emptyText = 'No data available',
}: {
    columns: Column<T>[];
    rows: T[];
    rowKey: (row: T, idx: number) => string | number;
    emptyText?: string;
}) {
    const hasFooter = rows.length > 0 && columns.some((c) => c.footer !== undefined);
    return (
        <div className="contacts-data-table max-h-[420px] !overflow-auto border border-[#dce8e0] dark:border-[#1f2937] [&.contacts-data-table]:!min-h-0">
            <table className="!overflow-visible">
                <thead className="sticky top-0 z-[1] bg-white dark:bg-[#0e1726]">
                    <tr>
                        {columns.map((c) => (
                            <th key={c.key} className={alignClass(c.align)}>
                                {c.title}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, idx) => (
                        <tr key={rowKey(row, idx)}>
                            {columns.map((c) => (
                                <td key={c.key} className={alignClass(c.align)}>
                                    {c.render(row, idx)}
                                </td>
                            ))}
                        </tr>
                    ))}
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={columns.length} className="!py-8 !text-center text-gray-400">
                                {emptyText}
                            </td>
                        </tr>
                    )}
                </tbody>
                {hasFooter && (
                    <tfoot className="sticky bottom-0">
                        <tr>
                            {columns.map((c) => (
                                <td
                                    key={c.key}
                                    className={`border-t border-[#dce8e0] bg-[#f7faf8] px-3 py-2.5 text-sm font-semibold tabular-nums text-gray-900 dark:border-[#1f2937] dark:bg-[#121e32] dark:text-white ${alignClass(
                                        c.align
                                    )}`}
                                >
                                    {c.footer ?? ''}
                                </td>
                            ))}
                        </tr>
                    </tfoot>
                )}
            </table>
        </div>
    );
}

const Dot: React.FC<{ color: string }> = ({ color }) => (
    <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
);

const LabelCell: React.FC<{ label: string; color?: string }> = ({ label, color }) => (
    <div className="flex items-center gap-2.5">
        {color && <Dot color={color} />}
        <span className="font-medium text-gray-900 dark:text-white">{label}</span>
    </div>
);

const Count: React.FC<{ value: number; className?: string }> = ({ value, className = '' }) => (
    <span
        className={`font-semibold tabular-nums ${
            value === 0 ? 'text-gray-400' : className || 'text-gray-900 dark:text-white'
        }`}
    >
        {value.toLocaleString()}
    </span>
);

const ROLE_BADGE: Record<string, string> = {
    telecaller: 'bg-emerald-50 text-[#1b5e3a] dark:bg-emerald-900/30 dark:text-emerald-300',
    counsellor: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    admin: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
};

const RoleBadge: React.FC<{ role?: string }> = ({ role }) => {
    const key = String(role || '').toLowerCase();
    if (!key) return null;
    return (
        <span
            className={`inline-flex rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold capitalize ${
                ROLE_BADGE[key] || 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
            }`}
        >
            {key}
        </span>
    );
};

const initials = (name: string) =>
    String(name || '?')
        .replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p.charAt(0).toUpperCase())
        .join('') || '?';

interface Metric {
    key: string;
    label: string;
    value: number;
    color: string;
    icon?: React.ReactNode;
}

const MetricIcon: React.FC<{ metric: Metric; size?: string }> = ({
    metric,
    size = 'h-10 w-10 [&>svg]:h-5 [&>svg]:w-5',
}) => (
    <span
        className={`flex shrink-0 items-center justify-center rounded-xl ${size}`}
        style={{ color: metric.color, backgroundColor: `${metric.color}1a` }}
    >
        {metric.icon}
    </span>
);

const CounsellingPanel: React.FC<{ metrics: Metric[] }> = ({ metrics }) => {
    const headline = metrics.slice(0, 2);
    const statuses = metrics.slice(2);
    const statusTotal = sum(statuses.map((s) => s.value));
    return (
        <Section
            icon={<ClipboardList />}
            title="Counselling Report"
            subtitle="Your counselling contacts, appointments and progress"
        >
            <div className="flex h-full flex-col gap-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {headline.map((m) => (
                        <div
                            key={m.key}
                            className="flex items-center gap-3 rounded-xl p-4"
                            style={{ background: `linear-gradient(135deg, ${m.color}1f, ${m.color}08)` }}
                        >
                            <MetricIcon metric={m} size="h-11 w-11 [&>svg]:h-5 [&>svg]:w-5" />
                            <div className="min-w-0">
                                <div className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
                                    {m.value.toLocaleString()}
                                </div>
                                <div className="text-[12.5px] font-medium text-gray-600 dark:text-gray-300">
                                    {m.label}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="flex flex-1 flex-col">
                    <div className="mt-4 flex flex-1 flex-col gap-2.5">
                        {statuses.map((s) => (
                            <div
                                key={s.key}
                                className="flex flex-1 items-center justify-between gap-3 rounded-xl border border-gray-100 px-3 py-2.5 dark:border-gray-800"
                            >
                                <div className="flex items-center gap-3 sm:w-36 sm:shrink-0">
                                    <MetricIcon metric={s} size="h-8 w-8 [&>svg]:h-4 [&>svg]:w-4" />
                                    <span className="whitespace-nowrap text-[13px] font-medium text-gray-700 dark:text-gray-200">
                                        {s.label}
                                    </span>
                                </div>
                                <div className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 sm:block">
                                    <div
                                        className="h-full rounded-full"
                                        style={{
                                            width: `${statusTotal > 0 ? (s.value / statusTotal) * 100 : 0}%`,
                                            backgroundColor: s.color,
                                        }}
                                    />
                                </div>
                                <span
                                    className="min-w-[3rem] rounded-lg px-2.5 py-1 text-center text-sm font-bold tabular-nums"
                                    style={{ color: s.color, backgroundColor: `${s.color}14` }}
                                >
                                    {s.value.toLocaleString()}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </Section>
    );
};

interface SnapshotColumn {
    field: string;
    totalField: string;
    label: string;
    title: string;
    color: string;
    icon: React.ReactNode;
}

const COUNSELLOR_SNAPSHOT_COLUMNS: SnapshotColumn[] = [
    {
        field: 'createdContacts',
        totalField: 'counsellorCreatedContacts',
        label: 'Created',
        title: 'Created contacts',
        color: '#0f766e',
        icon: <UserPlus />,
    },
    {
        field: 'assignedCases',
        totalField: 'counsellorAssignedCases',
        label: 'Assigned',
        title: 'Assigned cases',
        color: '#246b45',
        icon: <UserCheck />,
    },
    {
        field: 'counsellingAllocatedContacts',
        totalField: 'counsellorCounsellingAllocatedContacts',
        label: 'Allocated',
        title: 'Counselling allocated contacts',
        color: '#408f65',
        icon: <ClipboardList />,
    },
    {
        field: 'contactCounts',
        totalField: 'counsellorContactCounts',
        label: 'Calls',
        title: 'Calls made',
        color: '#0f5684',
        icon: <PhoneCall />,
    },
    {
        field: 'scheduledSessions',
        totalField: 'counsellorScheduledSessions',
        label: 'Appointments',
        title: 'Scheduled sessions',
        color: '#0f766e',
        icon: <CalendarCheck />,
    },
    {
        field: 'pendingCounselling',
        totalField: 'counsellorPendingCases',
        label: 'Pending',
        title: 'Pending counselling',
        color: '#db6810',
        icon: <Hourglass />,
    },
    {
        field: 'completedCounselling',
        totalField: 'counsellorCompletedCases',
        label: 'Counselling Done',
        title: 'Completed counselling',
        color: '#408f65',
        icon: <Award />,
    },
    {
        field: 'followUpsScheduled',
        totalField: 'counsellorFollowUpsScheduled',
        label: 'Follow-ups',
        title: 'Follow-ups scheduled',
        color: '#db6810',
        icon: <CalendarClock />,
    },
    {
        field: 'followUpsCompleted',
        totalField: 'counsellorFollowUpsCompleted',
        label: 'Follow-ups Done',
        title: 'Follow-ups completed',
        color: '#0f766e',
        icon: <CheckCircle2 />,
    },
    {
        field: 'followUpsOverdue',
        totalField: 'counsellorFollowUpsOverdue',
        label: 'Overdue',
        title: 'Overdue follow-ups',
        color: '#dc2626',
        icon: <AlertCircle />,
    },
    {
        field: 'appliedContacts',
        totalField: 'counsellorAppliedContacts',
        label: 'Admission Process',
        title: 'Admission Process',
        color: '#246b45',
        icon: <FileText />,
    },
];

const CounsellorPerformanceSnapshot: React.FC<{ snapshot: any }> = ({ snapshot }) => {
    const members = list(snapshot?.counsellors);

    const tableColumns: Column<any>[] = [
        {
            key: 'member',
            title: 'Counsellor',
            render: (m) => {
                const name = String(m?.name || 'Counsellor');
                return (
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eaf5ed] text-[11px] font-bold text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac]">
                            {initials(name)}
                        </span>
                        <div className="min-w-0 leading-tight">
                            <div className="whitespace-nowrap font-semibold text-gray-900 dark:text-white">{name}</div>
                            <div className="mt-0.5 whitespace-nowrap text-[11.5px] text-gray-500 dark:text-gray-400">
                                {num(m?.answeredCalls)} answered
                            </div>
                        </div>
                    </div>
                );
            },
        },
        ...COUNSELLOR_SNAPSHOT_COLUMNS.map<Column<any>>((c) => ({
            key: c.field,
            title: (
                <span title={c.title} className="inline-flex flex-col items-center gap-1 text-center leading-tight">
                    <span className="[&>svg]:h-3.5 [&>svg]:w-3.5" style={{ color: c.color }}>
                        {c.icon}
                    </span>
                    <span>
                        {c.label.split(' ').map((word) => (
                            <span key={word} className="block">
                                {word}
                            </span>
                        ))}
                    </span>
                </span>
            ),
            align: 'center',
            render: (m) => {
                const value = num(m?.[c.field]);
                return (
                    <span title={c.title}>
                        <Count
                            value={value}
                            className={c.field === 'followUpsOverdue' ? 'text-red-600 dark:text-red-400' : ''}
                        />
                    </span>
                );
            },
        })),
    ];

    return (
        <Section
            icon={<Users />}
            title="My Performance Snapshot"
            subtitle="Summary of your assigned cases, counselling allocations, sessions, follow-ups, and admissions"
        >
            {members.length === 0 ? (
                <EmptyState message="No performance data available" height={140} />
            ) : (
                <div className="[&_td:first-child]:!pl-3 [&_td:last-child]:!pr-3 [&_td]:!px-1 [&_th:first-child]:!pl-3 [&_th:last-child]:!pr-3 [&_th]:!px-1 [&_th]:!align-top [&_th]:!text-[11.5px]">
                    <ReportTable
                        columns={tableColumns}
                        rows={members}
                        rowKey={(m, idx) => m?.staffId ?? idx}
                    />
                </div>
            )}
        </Section>
    );
};

// =============================================================================
// CHARTS
// =============================================================================

interface BarSeries {
    name: string;
    data: number[];
    color: string;
}

const timelineLabels = (labels: string[]) =>
    labels.map((label) => {
        const match = label.match(/^(.+)\s+(\d{4})$/);
        return match ? [match[1], match[2]] : label;
    });
const timelineLabelStyle = { rotate: 0, trim: false, hideOverlappingLabels: false, minHeight: 44 };

interface AxisTitles {
    categoryTitle?: string;
    valueTitle?: string;
}

const axisTitle = (text: string | undefined, color: string, offsetY = 0) => ({
    text,
    offsetY,
    style: { color, fontSize: '12px', fontWeight: 600 },
});

const BarChart: React.FC<
    AxisTitles & {
        categories: string[];
        series: BarSeries[];
        horizontal?: boolean;
        height?: number;
        timeline?: boolean;
    }
> = ({
    categories,
    series,
    horizontal = false,
    height = 320,
    timeline = false,
    categoryTitle,
    valueTitle = 'Count',
}) => {
    const theme = useChartTheme();
    const maxValue = Math.max(0, ...series.reduce<number[]>((acc, s) => acc.concat(s.data), []));

    const options: ApexOptions = useMemo(() => {
        const valueAxis = {
            min: 0,
            max: maxValue === 0 ? 5 : undefined,
            forceNiceScale: true,
            decimalsInFloat: 0,
        };
        const valueFormatter = (v: any) => String(Math.round(Number(v)));
        return {
            chart: {
                type: 'bar',
                fontFamily: FONT,
                toolbar: { show: false },
                zoom: { enabled: false },
                background: 'transparent',
            },
            colors: series.map((s) => s.color),
            plotOptions: {
                bar: {
                    horizontal,
                    columnWidth: categories.length <= 3 ? '40%' : '55%',
                    barHeight: series.length > 1 ? '70%' : '55%',
                    borderRadius: 5,
                    borderRadiusApplication: 'end',
                    dataLabels: { position: 'top' },
                },
            },
            stroke: { show: true, width: 2, colors: ['transparent'] },
            fill: { opacity: 1 },
            dataLabels: {
                enabled: categories.length <= (timeline ? 12 : 10),
                offsetY: horizontal ? 0 : -18,
                offsetX: horizontal ? 18 : 0,
                style: { fontSize: '11px', fontWeight: 600, colors: [theme.strong] },
                formatter: (v: any) => (Number(v) > 0 ? String(v) : ''),
            },
            xaxis: {
                categories: timeline ? timelineLabels(categories) : categories,
                ...(horizontal ? valueAxis : {}),
                labels: {
                    style: { colors: theme.text, fontSize: '11.5px' },
                    ...(horizontal
                        ? { formatter: valueFormatter }
                        : timeline
                          ? timelineLabelStyle
                          : { rotate: -30, trim: categories.length > 4, hideOverlappingLabels: false }),
                },
                title: axisTitle(horizontal ? valueTitle : categoryTitle, theme.text, timeline ? 8 : 0),
                axisBorder: { show: true, color: theme.axis, height: 1 },
                axisTicks: { show: false },
            },
            yaxis: {
                ...(horizontal ? {} : valueAxis),
                title: axisTitle(horizontal ? categoryTitle : valueTitle, theme.text),
                axisBorder: { show: true, color: theme.axis, width: 1 },
                labels: {
                    style: { colors: theme.text, fontSize: '11.5px' },
                    maxWidth: 160,
                    ...(horizontal ? {} : { formatter: valueFormatter }),
                },
            },
            grid: {
                borderColor: theme.grid,
                strokeDashArray: 4,
                xaxis: { lines: { show: horizontal } },
                yaxis: { lines: { show: !horizontal } },
                padding: { right: horizontal ? 24 : 8 },
            },
            legend: {
                position: 'top',
                horizontalAlign: 'left',
                fontSize: '12px',
                labels: { colors: theme.text },
                markers: { size: 8, shape: 'circle' },
            },
            tooltip: {
                shared: true,
                intersect: false,
                theme: 'dark',
                ...(timeline
                    ? { x: { formatter: (_v: any, opts: any) => categories[opts?.dataPointIndex] ?? String(_v) } }
                    : {}),
            },
            states: { active: { filter: { type: 'none' } } },
        };
    }, [categories, series, horizontal, theme, maxValue, timeline, categoryTitle, valueTitle]);

    const apexSeries = useMemo(() => series.map((s) => ({ name: s.name, data: s.data })), [series]);

    return <ReactApexChart key={horizontal ? 'h' : 'v'} type="bar" height={height} options={options} series={apexSeries} />;
};

const MixedChart: React.FC<
    AxisTitles & { categories: string[]; bar: BarSeries; line: BarSeries; height?: number; timeline?: boolean }
> = ({ categories, bar, line, height = 340, timeline = false, categoryTitle, valueTitle = 'Count' }) => {
    const theme = useChartTheme();
    const maxValue = Math.max(0, ...bar.data, ...line.data);

    const options: ApexOptions = useMemo(
        () => ({
            chart: {
                type: 'line',
                fontFamily: FONT,
                toolbar: { show: false },
                zoom: { enabled: false },
                background: 'transparent',
            },
            colors: [bar.color, line.color],
            plotOptions: {
                bar: {
                    columnWidth: categories.length <= 3 ? '25%' : categories.length <= 8 ? '40%' : '60%',
                    borderRadius: 6,
                    borderRadiusApplication: 'end',
                    dataLabels: { position: 'top' },
                },
            },
            stroke: { width: [0, 3], curve: 'straight' },
            fill: { opacity: 1 },
            markers: { size: [0, 6], strokeColors: theme.panel, strokeWidth: 2, hover: { sizeOffset: 2 } },
            dataLabels: {
                enabled: categories.length <= 12,
                enabledOnSeries: [0, 1],
                offsetY: -12,
                style: { fontSize: '11px', fontWeight: 600, colors: [bar.color, line.color] },
                background: { enabled: true, foreColor: '#ffffff', padding: 4, borderRadius: 4, borderWidth: 0, opacity: 1 },
                formatter: (v: any, opts: any) => ((opts.seriesIndex === 1 && !timeline) || Number(v) > 0 ? String(v) : ''),
            },
            xaxis: {
                categories: timeline ? timelineLabels(categories) : categories,
                labels: {
                    style: { colors: theme.text, fontSize: '11.5px' },
                    ...(timeline
                        ? timelineLabelStyle
                        : { rotate: -30, trim: categories.length > 4, hideOverlappingLabels: false }),
                },
                title: axisTitle(categoryTitle, theme.text),
                axisBorder: { show: true, color: theme.axis, height: 1 },
                axisTicks: { show: false },
            },
            yaxis: {
                title: axisTitle(valueTitle, theme.text),
                axisBorder: { show: true, color: theme.axis, width: 1 },
                min: 0,
                max: maxValue === 0 ? 5 : undefined,
                forceNiceScale: true,
                decimalsInFloat: 0,
                labels: { style: { colors: theme.text, fontSize: '11.5px' }, formatter: (v: number) => String(Math.round(v)) },
            },
            grid: { borderColor: theme.grid, strokeDashArray: 4 },
            legend: {
                position: 'top',
                horizontalAlign: 'left',
                fontSize: '12px',
                labels: { colors: theme.text },
                markers: { size: 8, shape: 'circle' },
            },
            tooltip: {
                shared: true,
                intersect: false,
                theme: 'dark',
                ...(timeline
                    ? { x: { formatter: (_v: any, opts: any) => categories[opts?.dataPointIndex] ?? String(_v) } }
                    : {}),
            },
            states: { active: { filter: { type: 'none' } } },
        }),
        [categories, bar.color, line.color, theme, maxValue, timeline, categoryTitle, valueTitle]
    );

    const series = useMemo(
        () => [
            { name: bar.name, type: 'column', data: bar.data },
            { name: line.name, type: 'line', data: line.data },
        ],
        [bar, line]
    );

    return <ReactApexChart type="line" height={height} options={options} series={series} />;
};

const SourcePieChart: React.FC<{ items: Metric[]; emptyText: string; donut?: boolean }> = ({
    items,
    emptyText,
    donut = false,
}) => {
    const theme = useChartTheme();
    const visible = useMemo(() => items.filter((i) => i.value > 0), [items]);
    const total = sum(visible.map((i) => i.value));
    const type = donut ? 'donut' : 'pie';

    const options: ApexOptions = useMemo(
        () => ({
            chart: { type, fontFamily: FONT, background: 'transparent' },
            labels: visible.map((i) => i.label),
            colors: visible.map((i) => i.color),
            stroke: { width: 2, colors: [theme.panel] },
            fill: { opacity: 1 },
            dataLabels: {
                enabled: true,
                formatter: (_pct: number, opts: any) => String(visible[opts.seriesIndex]?.value ?? ''),
                style: { fontSize: '12px', fontWeight: 700 },
                dropShadow: { enabled: false },
            },
            plotOptions: {
                pie: {
                    dataLabels: { minAngleToShowLabel: donut ? 24 : 18 },
                    donut: {
                        size: '62%',
                        labels: {
                            show: donut,
                            name: { color: theme.text, fontSize: '12px', fontWeight: 500, offsetY: -4 },
                            value: {
                                color: theme.strong,
                                fontSize: '24px',
                                fontWeight: 700,
                                offsetY: 4,
                                formatter: (v: string) => Number(v).toLocaleString(),
                            },
                            total: {
                                show: true,
                                label: 'Total',
                                color: theme.text,
                                fontSize: '12px',
                                fontWeight: 500,
                                formatter: () => total.toLocaleString(),
                            },
                        },
                    },
                },
            },
            legend: { show: false },
            tooltip: { theme: 'dark', y: { formatter: (v: number) => String(v) } },
            states: { active: { filter: { type: 'none' } } },
        }),
        [visible, theme, type, donut, total]
    );
    const series = useMemo(() => visible.map((i) => i.value), [visible]);

    return (
        <div className="grid h-full grid-cols-1 items-center gap-6 sm:grid-cols-2">
            {total > 0 ? (
                <div className="mx-auto w-full max-w-[280px]">
                    <ReactApexChart type={type} height={260} options={options} series={series} />
                </div>
            ) : (
                <div className="flex h-[260px] flex-col items-center justify-center gap-3 text-center">
                    <div
                        className={`flex h-44 w-44 items-center justify-center rounded-full text-2xl font-bold text-gray-400 ${
                            donut
                                ? 'border-[28px] border-gray-100 dark:border-gray-800'
                                : 'bg-gray-100 dark:bg-gray-800'
                        }`}
                    >
                        0
                    </div>
                    <p className="text-sm text-gray-400">{emptyText}</p>
                </div>
            )}
            <ul className="w-full space-y-2">
                {items.map((i) => (
                    <li
                        key={i.key}
                        className="flex items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[13px] dark:bg-gray-800/40"
                    >
                        <span className="flex min-w-0 items-center gap-2 text-gray-600 dark:text-gray-300">
                            <Dot color={i.color} />
                            <span className="truncate">{i.label}</span>
                        </span>
                        <Count value={i.value} />
                    </li>
                ))}
            </ul>
        </div>
    );
};

const FOLLOWUP_ICONS: Record<string, React.ReactNode> = {
    scheduled: <CalendarCheck />,
    'due today': <CalendarClock />,
    upcoming: <Clock />,
    overdue: <AlertCircle />,
    completed: <CheckCircle2 />,
};

const FollowUpBoard: React.FC<{ items: Metric[] }> = ({ items }) => {
    const total = sum(items.map((i) => i.value));
    const radius = 26;
    const circumference = 2 * Math.PI * radius;
    return (
        <div className="flex h-full flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-[#cfe3d6] bg-[#f7faf8] px-5 py-4 text-primary">
                <div>
                    <div className="text-[12.5px] font-medium text-primary">Total Follow-ups</div>
                    <div className="mt-0.5 text-3xl font-bold tabular-nums">{total.toLocaleString()}</div>
                </div>
                <div className="flex h-2.5 min-w-[140px] flex-1 gap-0.5 overflow-hidden rounded-full bg-white/80">
                    {total > 0 &&
                        items
                            .filter((i) => i.value > 0)
                            .map((i) => (
                                <span
                                    key={i.key}
                                    title={`${i.label}: ${i.value}`}
                                    style={{
                                        width: `${(i.value / total) * 100}%`,
                                        backgroundColor: i.color === '#246b45' ? '#63a983' : i.color,
                                    }}
                                />
                            ))}
                </div>
            </div>
            <div className="flex flex-1 flex-col gap-2">
                {items.map((i) => {
                    const share = total > 0 ? i.value / total : 0;
                    return (
                        <div
                            key={i.key}
                            className="flex flex-1 items-center gap-3 rounded-xl border border-gray-100 bg-white px-3 py-1.5 dark:border-gray-800 dark:bg-gray-800/20"
                        >
                            <div className="relative h-10 w-10 shrink-0">
                                <svg viewBox="0 0 64 64" className="h-10 w-10 -rotate-90">
                                    <circle cx="32" cy="32" r={radius} fill="none" stroke={`${i.color}22`} strokeWidth="6" />
                                    {share > 0 && (
                                        <circle
                                            cx="32"
                                            cy="32"
                                            r={radius}
                                            fill="none"
                                            stroke={i.color}
                                            strokeWidth="6"
                                            strokeLinecap="round"
                                            strokeDasharray={`${share * circumference} ${circumference}`}
                                        />
                                    )}
                                </svg>
                                <span
                                    className="absolute inset-0 flex items-center justify-center [&>svg]:h-4 [&>svg]:w-4"
                                    style={{ color: i.color }}
                                >
                                    {FOLLOWUP_ICONS[i.label.toLowerCase()] || <Clock />}
                                </span>
                            </div>
                            <div className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-gray-700 dark:text-gray-200">
                                {i.label}
                            </div>
                            <div className="text-xl font-bold tabular-nums text-gray-900 dark:text-white">
                                {i.value.toLocaleString()}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const STAGE_ICONS: Record<string, React.ReactNode> = {
    new: <UserPlus />,
    contacted: <PhoneCall />,
    interested: <Heart />,
    'follow up': <Clock />,
    counselling: <ClipboardList />,
    'admission process': <GraduationCap />,
    applied: <FileText />,
    admitted: <Award />,
};

const StagePipeline: React.FC<{ items: Metric[] }> = ({ items }) => (
    <ol className="flex flex-col gap-4">
        {items.map((s, idx) => (
            <li key={s.key} className="relative flex items-center gap-3">
                {idx < items.length - 1 && (
                    <span className="absolute -bottom-4 left-5 top-1/2 w-px bg-gray-200 dark:bg-gray-700" />
                )}
                {idx > 0 && (
                    <span className="absolute -top-4 bottom-1/2 left-5 w-px bg-gray-200 dark:bg-gray-700" />
                )}
                <span className="bg-green relative z-[1] flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm [&>svg]:h-[18px] [&>svg]:w-[18px]">
                    {STAGE_ICONS[s.label.toLowerCase()] || <Layers />}
                </span>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl border border-[#cfe3d6] bg-[#f7faf8] px-4 py-2.5 transition hover:border-[#39854a]/60 dark:border-gray-700 dark:bg-gray-800/30">
                    <span className="truncate text-sm font-medium text-gray-800 dark:text-gray-200">{s.label}</span>
                    <span className="text-xl font-medium tabular-nums text-gray-900 dark:text-white">
                        {s.value.toLocaleString()}
                    </span>
                </div>
            </li>
        ))}
    </ol>
);

interface CollegeRow {
    key: string;
    name: string;
    code: string;
    contacts: number;
    admissions: number;
    conversion: number;
}

const CollegeLineChart: React.FC<{ rows: CollegeRow[] }> = ({ rows }) => {
    const theme = useChartTheme();
    const maxValue = Math.max(0, ...rows.map((r) => Math.max(r.contacts, r.admissions)));

    const options: ApexOptions = useMemo(
        () => ({
            chart: {
                type: 'area',
                fontFamily: FONT,
                toolbar: { show: false },
                zoom: { enabled: false },
                background: 'transparent',
            },
            colors: ['#246b45', '#db6810'],
            stroke: { curve: 'monotoneCubic', width: 3, lineCap: 'round' },
            fill: {
                type: 'gradient',
                gradient: {
                    shade: 'light',
                    type: 'vertical',
                    shadeIntensity: 0,
                    opacityFrom: 0.45,
                    opacityTo: 0.05,
                    stops: [0, 100],
                },
            },
            markers: { size: 5, strokeColors: theme.panel, strokeWidth: 2, hover: { sizeOffset: 2 } },
            dataLabels: {
                enabled: rows.length <= 12,
                offsetY: -8,
                style: { fontSize: '11px', fontWeight: 600, colors: ['#246b45', '#db6810'] },
                background: { enabled: true, foreColor: '#ffffff', padding: 4, borderRadius: 4, borderWidth: 0, opacity: 1 },
                formatter: (v: any, opts: any) => {
                    const value = Number(v);
                    if (value <= 0) return '';
                    const contacts = rows[opts.dataPointIndex]?.contacts ?? 0;
                    return opts.seriesIndex === 1 && Math.abs(contacts - value) < maxValue * 0.12 ? '' : String(value);
                },
            },
            xaxis: {
                categories: rows.map((r) => {
                    if (r.code || r.name.length <= 12) return r.code || r.name;
                    const first = r.name.split(' ')[0];
                    return first.length <= 12 ? `${first}…` : `${r.name.slice(0, 11)}…`;
                }),
                labels: { style: { colors: theme.text, fontSize: '11.5px' }, rotate: -30, hideOverlappingLabels: false },
                title: axisTitle('Institution', theme.text),
                axisBorder: { show: true, color: theme.axis, height: 1 },
                axisTicks: { show: false },
                tooltip: { enabled: false },
            },
            yaxis: {
                title: axisTitle('Student Count', theme.text),
                axisBorder: { show: true, color: theme.axis, width: 1 },
                min: 0,
                max: maxValue === 0 ? 5 : undefined,
                forceNiceScale: true,
                decimalsInFloat: 0,
                labels: { style: { colors: theme.text, fontSize: '11.5px' }, formatter: (v: number) => String(Math.round(v)) },
            },
            grid: { borderColor: theme.grid, strokeDashArray: 4, padding: { left: 16, right: 24 } },
            legend: {
                position: 'top',
                horizontalAlign: 'left',
                fontSize: '12px',
                labels: { colors: theme.text },
                markers: { size: 8, shape: 'circle' },
            },
            tooltip: {
                shared: true,
                intersect: false,
                theme: 'dark',
                x: { formatter: (_v: any, opts: any) => rows[opts?.dataPointIndex]?.name ?? String(_v) },
            },
            states: { active: { filter: { type: 'none' } } },
        }),
        [rows, theme, maxValue]
    );

    const series = useMemo(
        () => [
            { name: 'Contacts', data: rows.map((r) => r.contacts) },
            { name: 'Admissions', data: rows.map((r) => r.admissions) },
        ],
        [rows]
    );

    return (
        <div className="flex h-full flex-col justify-center overflow-x-auto overflow-y-hidden">
            <div className="pb-2" style={{ minWidth: rows.length * 70 }}>
                <ReactApexChart type="area" height={430} options={options} series={series} />
            </div>
        </div>
    );
};

const CountTable: React.FC<{ items: Metric[]; labelTitle: string; countTitle: string }> = ({
    items,
    labelTitle,
    countTitle,
}) => (
    <ReportTable
        rows={items}
        rowKey={(r) => r.key}
        columns={[
            {
                key: 'label',
                title: labelTitle,
                render: (r) => <LabelCell label={r.label} color={r.color} />,
                footer: 'Total',
            },
            {
                key: 'value',
                title: countTitle,
                align: 'right',
                render: (r) => <Count value={r.value} />,
                footer: sum(items.map((i) => i.value)).toLocaleString(),
            },
        ]}
    />
);

// =============================================================================
// SINGLE COUNSELLOR PERIOD-WISE REPORT
// =============================================================================

interface PeriodRow {
    key: string;
    label: string;
    primary: number;
    secondary: number;
}

const periodValue = (period: any, field: string) => {
    const users = list(period?.userWise);
    if (users.length > 0) return sum(users.map((u) => num(u?.[field])));
    if (field === 'callsMade')
        return num(period?.totalCalls ?? num(period?.counsellorCalls) + num(period?.telecallerCalls));
    if (field === 'answeredCalls') return num(period?.counsellorAnswered) + num(period?.telecallerAnswered);
    return num(period?.[field]);
};

const formatFilteredDateLabel = (fromDate?: Date | null, toDate?: Date | null): string => {
    if (fromDate && toDate) {
        const from = moment(fromDate).format('DD/MM/YYYY');
        const to = moment(toDate).format('DD/MM/YYYY');
        return from === to ? from : `${from} – ${to}`;
    }
    if (fromDate) return `From ${moment(fromDate).format('DD/MM/YYYY')}`;
    if (toDate) return `Up to ${moment(toDate).format('DD/MM/YYYY')}`;
    return 'All Dates';
};

const CounsellorMonthlyReport: React.FC<{
    icon: React.ReactNode;
    title: string;
    report: any[];
    primary: { field: string; label: string; color: string };
    secondary?: { field: string; label: string; color: string };
    mixed?: boolean;
    counsellorName?: string | null;
    fromDate?: Date | null;
    toDate?: Date | null;
    valueTitle?: string;
}> = ({ icon, title, report, primary, secondary, mixed = false, counsellorName, fromDate, toDate, valueTitle }) => {
    const periods = useMemo(
        () =>
            report
                .map((m, idx) => ({
                    key: String(
                        m?.startDate || m?.monthKey || (m?.year ? `${m.year}-${String(m.month).padStart(2, '0')}` : idx)
                    ),
                    label: String(m?.label || m?.monthKey || '—'),
                    users: list(m?.userWise),
                    period: m,
                }))
                .sort((a, b) => a.key.localeCompare(b.key)),
        [report]
    );

    const rows: PeriodRow[] = useMemo(
        () =>
            periods.map((m, idx) => ({
                key: `${m.key}-${idx}`,
                label: m.label,
                primary: periodValue(m.period, primary.field),
                secondary: secondary ? periodValue(m.period, secondary.field) : 0,
            })),
        [periods, primary.field, secondary]
    );

    const categories = useMemo(() => rows.map((r) => r.label), [rows]);
    const series = useMemo(
        () => [
            { name: primary.label, data: rows.map((r) => r.primary), color: primary.color },
            ...(secondary
                ? [{ name: secondary.label, data: rows.map((r) => r.secondary), color: secondary.color }]
                : []),
        ],
        [rows, primary.label, primary.color, secondary]
    );

    const member = periods.reduce<any>((found, m) => found || m.users[0], null);
    const displayName = String(member?.name || counsellorName || 'Counsellor');
    const periodType = String(report[0]?.periodType || 'month').toLowerCase();
    const periodLabel =
        periodType === 'month' ? 'Month' : periodType === 'week' ? 'Week' : periodType === 'day' ? 'Date' : 'Period';

    const dateLabel = formatFilteredDateLabel(fromDate, toDate);

    return (
        <ToggleSection
            icon={icon}
            title={title}
            subtitle={
                secondary
                    ? `${primary.label} and ${secondary.label} by ${periodLabel.toLowerCase()} for ${displayName}`
                    : `${primary.label} by ${periodLabel.toLowerCase()} for ${displayName}`
            }
            extra={
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-[12.5px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {dateLabel}
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-1.5 text-[12.5px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#eaf5ed] text-[9px] font-bold text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac]">
                            {initials(displayName)}
                        </span>
                        {displayName}
                        <RoleBadge role={member?.role || 'counsellor'} />
                    </span>
                </div>
            }
            empty={rows.length === 0}
            emptyText="No data available for this period"
            chart={
                <div className="overflow-x-auto overflow-y-hidden">
                    <div className="pb-2" style={{ minWidth: rows.length * 56 }}>
                        {mixed && series[1] ? (
                            <MixedChart
                                categories={categories}
                                bar={series[0]}
                                line={series[1]}
                                timeline
                                categoryTitle={periodLabel}
                                valueTitle={valueTitle}
                            />
                        ) : (
                            <BarChart
                                categories={categories}
                                series={series}
                                height={340}
                                timeline
                                categoryTitle={periodLabel}
                                valueTitle={valueTitle}
                            />
                        )}
                    </div>
                </div>
            }
            table={
                <ReportTable
                    rows={rows}
                    rowKey={(r) => r.key}
                    columns={[
                        {
                            key: 'period',
                            title: periodLabel,
                            render: (r) => (
                                <span className="whitespace-nowrap font-medium text-gray-900 dark:text-white">
                                    {r.label}
                                </span>
                            ),
                            footer: 'Total',
                        },
                        {
                            key: 'primary',
                            title: primary.label,
                            align: 'right',
                            render: (r) => <Count value={r.primary} />,
                            footer: sum(rows.map((r) => r.primary)).toLocaleString(),
                        },
                        ...(secondary
                            ? [
                                  {
                                      key: 'secondary',
                                      title: secondary.label,
                                      align: 'right' as const,
                                      render: (r: PeriodRow) => (
                                          <Count value={r.secondary} className="text-[#1b5e3a] dark:text-[#86efac]" />
                                      ),
                                      footer: sum(rows.map((r) => r.secondary)).toLocaleString(),
                                  },
                              ]
                            : []),
                    ]}
                />
            }
        />
    );
};

// =============================================================================
// MAIN COMPONENT
// =============================================================================

const CounsellorDashboardReports: React.FC<{
    data: any;
    counsellorName?: string | null;
    fromDate?: Date | null;
    toDate?: Date | null;
    onViewContact?: (contact: any) => void;
    activityQuery?: Record<string, any>;
}> = ({ data, counsellorName, fromDate, toDate, onViewContact, activityQuery }) => {
    const api = data || {};

    const monthlyCalling = useMemo(() => list(api.monthlyCallingReport), [api.monthlyCallingReport]);
    const monthlyContacts = useMemo(() => list(api.monthlyContactsAndAdmissions), [api.monthlyContactsAndAdmissions]);

    const counselling: Metric[] = useMemo(() => {
        const c = api.counsellingReport || {};
        return [
            {
                key: 'totalCounsellingContacts',
                label: 'Counselling Contacts',
                value: num(c.totalCounsellingContacts),
                color: '#246b45',
                icon: <Users />,
            },
            {
                key: 'totalScheduledAppointments',
                label: 'Scheduled Appointments',
                value: num(c.totalScheduledAppointments ?? c.scheduledAppointments),
                color: '#0f5684',
                icon: <CalendarCheck />,
            },
            {
                key: 'totalPendingCounselling',
                label: 'Pending',
                value: num(c.totalPendingCounselling),
                color: '#db6810',
                icon: <Hourglass />,
            },
            {
                key: 'totalInProgressCounselling',
                label: 'In Progress',
                value: num(c.totalInProgressCounselling),
                color: '#6d0792',
                icon: <Loader />,
            },
            {
                key: 'totalCompletedCounselling',
                label: 'Completed',
                value: num(c.totalCompletedCounselling),
                color: '#15803d',
                icon: <CheckCircle2 />,
            },
        ];
    }, [api.counsellingReport]);

    const stages: Metric[] = useMemo(
        () =>
            list(api.stageStatusReport).map((s, idx) => {
                const label = String(s?.stage || 'Stage');
                return {
                    key: `${label}-${idx}`,
                    label,
                    value: num(s?.count),
                    color: STAGE_COLORS[label.toLowerCase()] || paletteAt(idx),
                };
            }),
        [api.stageStatusReport]
    );

    const colleges: CollegeRow[] = useMemo(
        () =>
            list(api.collegeWiseReport).map((c, idx) => {
                const name = String(c?.fullName || c?.institution || c?.code || '—').replace(/\s+/g, ' ');
                const code = String(c?.code || '');
                return {
                    key: `${code || name}-${idx}`,
                    name,
                    code: code && code !== name ? code : '',
                    contacts: num(c?.totalContacts),
                    admissions: num(c?.completedAdmissions),
                    conversion: num(c?.conversionPercent),
                };
            }),
        [api.collegeWiseReport]
    );

    const contactSources: Metric[] = useMemo(
        () =>
            list(api.contactSourceReport).map((s, idx) => ({
                key: `${s?.source}-${idx}`,
                label: String(s?.source || 'Unknown'),
                value: num(s?.count),
                color: paletteAt(idx),
            })),
        [api.contactSourceReport]
    );

    const admissionSources: Metric[] = useMemo(
        () =>
            list(api.admissionsBySourceReport).map((s, idx) => {
                const label = String(s?.source || 'Unknown');
                const match = contactSources.find((c) => c.label === label);
                return {
                    key: `${label}-${idx}`,
                    label,
                    value: num(s?.completedAdmissions),
                    color: match?.color || paletteAt(idx),
                };
            }),
        [api.admissionsBySourceReport, contactSources]
    );

    const followUps: Metric[] = useMemo(
        () =>
            list(api.followUpReport?.statusDistribution).map((s, idx) => {
                const label = String(s?.status || 'Other');
                return {
                    key: `${label}-${idx}`,
                    label,
                    value: num(s?.count),
                    color: FOLLOWUP_COLORS[label.toLowerCase()] || paletteAt(idx),
                };
            }),
        [api.followUpReport?.statusDistribution]
    );

    const activity = useMemo(() => list(api.studentActivityHistory), [api.studentActivityHistory]);

    return (
        <div className="space-y-5">
            <div className="grid grid-cols-1 gap-5">
                <CounsellorMonthlyReport
                    icon={<PhoneCall />}
                    title="Monthly Calling Report"
                    report={monthlyCalling}
                    valueTitle="Number of Calls"
                    counsellorName={counsellorName}
                    fromDate={fromDate}
                    toDate={toDate}
                    primary={{ field: 'callsMade', label: 'Calls Made', color: '#246b45' }}
                />
                <CounsellorMonthlyReport
                    icon={<GraduationCap />}
                    title="Total Contacts vs Admission Process Contacts"
                    report={monthlyContacts}
                    valueTitle="Number of Contacts"
                    counsellorName={counsellorName}
                    fromDate={fromDate}
                    toDate={toDate}
                    primary={{ field: 'newContacts', label: 'Total Contacts', color: '#0f5684' }}
                    secondary={{ field: 'completedAdmissions', label: 'Admission Process', color: '#246b45' }}
                    mixed
                />
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <CounsellingPanel metrics={counselling} />
                <ToggleSection
                    icon={<Layers />}
                    title="Stage's Overview"
                    subtitle="Number of your contacts in each admission stage"
                    showToggle={false}
                    empty={stages.length === 0}
                    emptyText="No stage data available"
                    chart={<StagePipeline items={stages} />}
                    table={<CountTable items={stages} labelTitle="Stage" countTitle="Contacts" />}
                />
            </div>

            <CounsellorPerformanceSnapshot snapshot={api.teamSnapshot} />

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
                <ToggleSection
                    className="xl:col-span-8"
                    icon={<Building2 />}
                    title="College-wise Student Contacts Report"
                    subtitle="Your student contacts and admissions across institutions"
                    empty={colleges.length === 0}
                    emptyText="No college data available"
                    chart={<CollegeLineChart rows={colleges} />}
                    table={
                        <ReportTable
                            rows={colleges}
                            rowKey={(r) => r.key}
                            columns={[
                                {
                                    key: 'name',
                                    title: 'Institution',
                                    render: (r) => (
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="font-medium text-gray-900 dark:text-white">{r.name}</span>
                                            {r.code && (
                                                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                                                    {r.code}
                                                </span>
                                            )}
                                        </div>
                                    ),
                                    footer: 'Total',
                                },
                                {
                                    key: 'contacts',
                                    title: 'Contacts',
                                    align: 'right',
                                    render: (r) => <Count value={r.contacts} />,
                                    footer: sum(colleges.map((c) => c.contacts)).toLocaleString(),
                                },
                                {
                                    key: 'admissions',
                                    title: 'Admissions',
                                    align: 'right',
                                    render: (r) => (
                                        <Count value={r.admissions} className="text-[#1b5e3a] dark:text-[#86efac]" />
                                    ),
                                    footer: sum(colleges.map((c) => c.admissions)).toLocaleString(),
                                },
                                {
                                    key: 'conversion',
                                    title: 'Conversion',
                                    align: 'right',
                                    render: (r) => <span className="tabular-nums">{r.conversion}%</span>,
                                },
                            ]}
                        />
                    }
                />
                <ToggleSection
                    className="xl:col-span-4"
                    icon={<CalendarClock />}
                    title="Follow-up Report"
                    subtitle="Your follow-up tasks by status"
                    showToggle={false}
                    empty={followUps.length === 0}
                    emptyText="No follow-up data available"
                    chart={<FollowUpBoard items={followUps} />}
                    table={<CountTable items={followUps} labelTitle="Status" countTitle="Count" />}
                />
            </div>

            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <ToggleSection
                    icon={<PieChart />}
                    title="Contacts by Source"
                    subtitle="Total contacts from each enquiry source"
                    empty={contactSources.length === 0}
                    emptyText="No source data available"
                    chart={<SourcePieChart items={contactSources} emptyText="No contacts recorded" donut />}
                    table={<CountTable items={contactSources} labelTitle="Source" countTitle="Total Contacts" />}
                />
                <ToggleSection
                    icon={<GraduationCap />}
                    title="Admissions by Source"
                    subtitle="Total admissions from each enquiry source"
                    empty={admissionSources.length === 0}
                    emptyText="No admissions data available"
                    chart={<SourcePieChart items={admissionSources} emptyText="No admissions recorded yet" />}
                    table={<CountTable items={admissionSources} labelTitle="Source" countTitle="Total Admissions" />}
                />
            </div>

            <CounsellorStudentActivityHistory
                items={activity}
                onViewContact={onViewContact}
                viewAllQuery={activityQuery}
            />
        </div>
    );
};

export default CounsellorDashboardReports;
