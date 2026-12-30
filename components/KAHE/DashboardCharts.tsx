import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSelector } from 'react-redux';
import { BarChart3, Table2 } from 'lucide-react';
import { IRootState } from '@/store';
import type { ApexOptions } from 'apexcharts';

const ReactApexChart = dynamic(() => import('react-apexcharts'), {
    ssr: false,
});

const FOREST_PALETTE = {
    deep: '#0f3d26',
    primary: '#1b5e3a',
    brand: '#39854a',
    mint: '#86efac',
    softMint: '#dcfce7',
    muted: '#cbd5e1',
    amber: '#d97706',
    red: '#dc2626',
};

/** Shared Apex bar / line / donut entrance + update animation */
const CHART_ANIMATIONS: ApexOptions['chart'] = {
    animations: {
        enabled: true,
        easing: 'easeinout',
        speed: 900,
        animateGradually: {
            enabled: true,
            delay: 120,
        },
        dynamicAnimation: {
            enabled: true,
            speed: 450,
        },
    },
};

const useIsDark = () =>
    useSelector(
        (state: IRootState) => state.themeConfig.theme === 'dark' || state.themeConfig.isDarkMode
    );

const baseFontFamily = 'Inter, sans-serif';

// =============================================================================
// REUSABLE MODERN PILL BAR CHART (Matches Reference Screenshot UI)
// =============================================================================

export interface PillBarItem {
    label: string;
    value: number;
    secondaryValue?: number;
    secondaryLabel?: string;
    striped?: boolean;
}

export interface PillBarChartProps {
    title: string;
    subtitle?: string;
    items: PillBarItem[];
    unit?: string;
    height?: number;
    hideHeaderToggle?: boolean;
    rightSlot?: React.ReactNode;
}

export const ChartTableToggle: React.FC<{
    viewMode: 'chart' | 'table';
    onChange: (mode: 'chart' | 'table') => void;
}> = ({ viewMode, onChange }) => (
    <div className="inline-flex shrink-0 items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-800/60">
        <button
            type="button"
            onClick={() => onChange('chart')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition ${
                viewMode === 'chart'
                    ? 'bg-white text-[#14532d] shadow-sm dark:bg-[#0e1726] dark:text-[#86efac]'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
        >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Chart</span>
        </button>
        <button
            type="button"
            onClick={() => onChange('table')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11.5px] font-semibold transition ${
                viewMode === 'table'
                    ? 'bg-white text-[#14532d] shadow-sm dark:bg-[#0e1726] dark:text-[#86efac]'
                    : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200'
            }`}
        >
            <Table2 className="h-3.5 w-3.5" />
            <span>Table</span>
        </button>
    </div>
);

export const PillBarChart: React.FC<PillBarChartProps> = ({
    title,
    subtitle,
    items,
    unit = '',
    height = 220,
    hideHeaderToggle = false,
    rightSlot,
}) => {
    const isDark = useIsDark();
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
    const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
    const [barsReady, setBarsReady] = useState(false);

    useEffect(() => {
        setBarsReady(false);
        const id = requestAnimationFrame(() => {
            requestAnimationFrame(() => setBarsReady(true));
        });
        return () => cancelAnimationFrame(id);
    }, [items]);

    const maxVal = useMemo(() => {
        const m = Math.max(...items.map((i) => i.value), 1);
        return m;
    }, [items]);

    const totalVal = useMemo(
        () => items.reduce((sum, item) => sum + item.value, 0),
        [items]
    );

    const hasSecondary = useMemo(
        () => items.some((item) => item.secondaryValue !== undefined),
        [items]
    );

    const peakIdx = useMemo(() => {
        let best = 0;
        items.forEach((item, idx) => {
            if (item.value > items[best].value) best = idx;
        });
        return best;
    }, [items]);

    const activeIdx = hoveredIdx !== null ? hoveredIdx : peakIdx;

    return (
        <div className="overview-panel flex h-full min-w-0 flex-col justify-between overflow-hidden !rounded-2xl !p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                    <h3 className="section-title">{title}</h3>
                    {subtitle && <p className="page-subtitle !mt-0.5">{subtitle}</p>}
                </div>

                {/* Chart / Table Toggle */}
                {rightSlot ? (
                    rightSlot
                ) : !hideHeaderToggle ? (
                    <ChartTableToggle viewMode={viewMode} onChange={setViewMode} />
                ) : null}
            </div>

            {viewMode === 'table' ? (
                <div className="contacts-data-table table-responsive no-rounded overflow-x-auto" style={{ minHeight: height }}>
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-gray-100 dark:border-gray-800">
                                <th className="py-2 pr-3 text-[11.5px] font-semibold tracking-wide text-gray-400">
                                    Category
                                </th>
                                <th className="px-3 py-2 text-right text-[11.5px] font-semibold tracking-wide text-gray-400">
                                    Count
                                </th>
                                {hasSecondary && (
                                    <th className="px-3 py-2 text-right text-[11.5px] font-semibold tracking-wide text-gray-400">
                                        Details
                                    </th>
                                )}
                                <th className="py-2 pl-3 text-right text-[11.5px] font-semibold tracking-wide text-gray-400">
                                    Share
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                            {items.map((item, idx) => {
                                const share =
                                    totalVal > 0 ? Math.round((item.value / totalVal) * 100) : 0;
                                return (
                                    <tr
                                        key={`row-${item.label}-${idx}`}
                                        className="transition hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                                    >
                                        <td className="py-2.5 pr-3 text-[13px] font-semibold text-gray-900 dark:text-white">
                                            {item.label}
                                        </td>
                                        <td className="px-3 py-2.5 text-right font-mono text-[13px] font-bold text-[#14532d] dark:text-[#86efac]">
                                            {item.value}
                                            {unit}
                                        </td>
                                        {hasSecondary && (
                                            <td className="px-3 py-2.5 text-right text-[12px] text-gray-500 dark:text-gray-400">
                                                {item.secondaryValue !== undefined
                                                    ? `${item.secondaryValue} ${item.secondaryLabel || ''}`
                                                    : '—'}
                                            </td>
                                        )}
                                        <td className="py-2.5 pl-3 text-right">
                                            <span className="inline-flex items-center rounded-md bg-[#dcfce7] px-2 py-0.5 text-[11px] font-semibold text-[#14532d] dark:bg-[#14532d]/40 dark:text-[#86efac]">
                                                {share}%
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="flex min-w-0 flex-col" style={{ height }}>
                    <div className="chart-axis-frame flex min-h-0 min-w-0 flex-1 items-end justify-center gap-2 px-2 pt-4 sm:gap-3 sm:px-3">
                        {items.map((item, idx) => {
                            const pct = Math.max(22, Math.round((item.value / maxVal) * 100));
                            const isActive = idx === activeIdx;
                            const useStriped = item.striped ?? (item.value < maxVal * 0.45 && !isActive);
                            const badgeAlignClass =
                                items.length > 1 && idx === 0
                                    ? 'self-start'
                                    : items.length > 1 && idx === items.length - 1
                                      ? 'self-end'
                                      : '';

                            return (
                                <div
                                    key={`${item.label}-${idx}`}
                                    className="group relative flex h-full min-w-0 flex-1 max-w-[68px] flex-col items-center justify-end"
                                    onMouseEnter={() => setHoveredIdx(idx)}
                                    onMouseLeave={() => setHoveredIdx(null)}
                                >
                                    {/* Floating mint-green badge above active/peak bar */}
                                    <div
                                        className={`mb-2 max-w-none transition-all duration-200 ${badgeAlignClass} ${
                                            isActive
                                                ? 'translate-y-0 opacity-100'
                                                : 'pointer-events-none translate-y-1 opacity-0'
                                        }`}
                                    >
                                        <span className="inline-flex items-center whitespace-nowrap rounded-lg bg-[#dcfce7] px-2 py-0.5 text-[11px] font-bold text-[#14532d] shadow-sm dark:bg-[#14532d] dark:text-[#bbf7d0]">
                                            {item.value}
                                            {unit}
                                            {item.secondaryValue !== undefined && item.secondaryLabel
                                                ? ` · ${item.secondaryValue} ${item.secondaryLabel}`
                                                : ''}
                                        </span>
                                    </div>

                                    {/* Pill Bar */}
                                    <div className="relative flex w-full max-w-[54px] flex-1 items-end justify-center pb-1">
                                        <div
                                            className="relative w-full origin-bottom rounded-[14px] sm:rounded-[16px]"
                                            style={{
                                                height: barsReady ? `${pct}%` : '0%',
                                                transition: `height 0.75s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 90}ms, box-shadow 0.25s ease, background 0.25s ease`,
                                                background: useStriped
                                                    ? isDark
                                                        ? 'repeating-linear-gradient(-45deg, #1e293b, #1e293b 4px, #0f172a 4px, #0f172a 8px)'
                                                        : 'repeating-linear-gradient(-45deg, #e5e7eb, #e5e7eb 3px, #f8fafc 3px, #f8fafc 7px)'
                                                    : isActive
                                                      ? 'linear-gradient(180deg, #1b5e3a 0%, #0b2d1b 100%)'
                                                      : 'linear-gradient(180deg, #216e43 0%, #0f3d26 100%)',
                                                border: useStriped
                                                    ? isDark
                                                        ? '1px solid #334155'
                                                        : '1px solid #e2e8f0'
                                                    : 'none',
                                                boxShadow:
                                                    isActive && !useStriped
                                                        ? '0 8px 20px -6px rgba(15, 61, 38, 0.35)'
                                                        : 'none',
                                            }}
                                        >
                                            {isActive && (
                                                <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[#1b5e3a] bg-white shadow-sm" />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* X-axis labels sit below the axis line */}
                    <div className="mt-2 flex min-w-0 justify-center gap-2 px-2 sm:gap-3 sm:px-3">
                        {items.map((item, idx) => {
                            const isActive = idx === activeIdx;
                            return (
                                <span
                                    key={`label-${item.label}-${idx}`}
                                    className={`min-w-0 flex-1 max-w-[68px] truncate text-center text-[11.5px] font-medium transition-colors ${
                                        isActive
                                            ? 'font-semibold text-gray-900 dark:text-white'
                                            : 'text-gray-400 dark:text-gray-500'
                                    }`}
                                    title={item.label}
                                    onMouseEnter={() => setHoveredIdx(idx)}
                                    onMouseLeave={() => setHoveredIdx(null)}
                                >
                                    {item.label}
                                </span>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export interface ComboActivitySeries {
    name: string;
    type: 'column' | 'line';
    data: number[];
    color: string;
}

export interface ComboActivityChartProps {
    title: string;
    subtitle?: string;
    categories: string[];
    xAxisTitle?: string;
    yAxisTitle?: string;
    series: ComboActivitySeries[];
    rightSlot?: React.ReactNode;
    height?: number;
    /** Pill capsule bars with vertical gradients (matches dashboard pill charts). */
    barStyle?: 'default' | 'pill';
}

/** Darker bottom stop for vertical bar gradients */
const darkenHex = (hex: string, amount = 0.45): string => {
    const raw = hex.replace('#', '');
    if (raw.length !== 6) return hex;
    const n = parseInt(raw, 16);
    const r = Math.max(0, Math.round(((n >> 16) & 255) * (1 - amount)));
    const g = Math.max(0, Math.round(((n >> 8) & 255) * (1 - amount)));
    const b = Math.max(0, Math.round((n & 255) * (1 - amount)));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
};

export const ComboActivityChart: React.FC<ComboActivityChartProps> = ({
    title,
    subtitle,
    categories,
    xAxisTitle = 'Team Member',
    yAxisTitle = 'Count',
    series,
    rightSlot,
    height = 290,
    barStyle = 'default',
}) => {
    const isDark = useIsDark();
    const textColor = isDark ? '#94a3b8' : '#475569';
    const gridColor = isDark ? '#1e293b' : '#f1f5f9';
    const axisLineColor = isDark ? '#334155' : '#e8ecf0';
    const panelBg = isDark ? '#0e1726' : '#ffffff';

    const isAllLines = useMemo(() => series.every((s) => s.type === 'line'), [series]);
    const hasColumns = useMemo(() => series.some((s) => s.type === 'column'), [series]);
    const usePillBars = barStyle === 'pill' && hasColumns;

    const options: ApexOptions = useMemo(
        () => ({
            chart: {
                type: isAllLines ? 'area' : 'line',
                fontFamily: baseFontFamily,
                toolbar: { show: false },
                zoom: { enabled: false },
                ...CHART_ANIMATIONS,
            },
            colors: series.map((s) => s.color),
            stroke: {
                // 2px panel-colored stroke creates a clear gap between pill bars
                show: true,
                width: series.map((s) => (s.type === 'column' ? (usePillBars ? 2 : 0) : 2.5)),
                colors: series.map((s) => (s.type === 'column' && usePillBars ? panelBg : s.color)),
                curve: 'smooth',
            },
            plotOptions: {
                bar: {
                    columnWidth: usePillBars ? '20%' : '34%',
                    borderRadius: usePillBars ? 14 : 8,
                    borderRadiusApplication: 'around',
                    borderRadiusWhenStacked: 'all',
                },
            },
            fill: isAllLines
                ? {
                      type: 'gradient',
                      gradient: {
                          shadeIntensity: 1,
                          opacityFrom: 0.22,
                          opacityTo: 0.0,
                          stops: [0, 95, 100],
                      },
                  }
                : usePillBars
                  ? {
                        type: series.map((s) => (s.type === 'column' ? 'gradient' : 'solid')),
                        gradient: {
                            type: 'vertical',
                            shadeIntensity: 0.4,
                            gradientToColors: series.map((s) =>
                                s.type === 'column' ? darkenHex(s.color, 0.55) : s.color
                            ),
                            inverseColors: false,
                            opacityFrom: 1,
                            opacityTo: 1,
                            stops: [0, 100],
                        },
                    }
                  : {
                        opacity: series.map((s) => (s.type === 'column' ? 0.85 : 1)),
                    },
            markers: {
                size: series.map((s) => (s.type === 'line' ? 5 : 0)),
                strokeColors: '#ffffff',
                strokeWidth: 2,
                hover: { sizeOffset: 2 },
            },
            dataLabels: { enabled: false },
            xaxis: {
                categories,
                title: {
                    text: xAxisTitle,
                    style: {
                        color: textColor,
                        fontSize: '12px',
                        fontWeight: 600,
                        fontFamily: baseFontFamily,
                    },
                },
                labels: {
                    style: { colors: textColor, fontSize: '12px' },
                },
                axisBorder: {
                    show: true,
                    color: axisLineColor,
                    height: 1,
                },
                axisTicks: { show: false },
            },
            yaxis: {
                min: 0,
                forceNiceScale: true,
                axisBorder: {
                    show: true,
                    color: axisLineColor,
                    width: 1,
                },
                axisTicks: { show: false },
                title: {
                    text: yAxisTitle,
                    style: {
                        color: textColor,
                        fontSize: '12px',
                        fontWeight: 600,
                        fontFamily: baseFontFamily,
                    },
                },
                labels: {
                    style: { colors: textColor, fontSize: '12px' },
                },
            },
            grid: {
                borderColor: gridColor,
                strokeDashArray: 4,
                padding: { left: 16, right: 16 },
            },
            legend: {
                position: 'top',
                horizontalAlign: 'center',
                fontSize: '12px',
                fontFamily: baseFontFamily,
                labels: { colors: textColor },
                markers: { size: 10, shape: 'square' },
            },
            tooltip: {
                shared: true,
                intersect: false,
                theme: 'dark',
            },
        }),
        [
            axisLineColor,
            categories,
            gridColor,
            isAllLines,
            panelBg,
            series,
            textColor,
            usePillBars,
            xAxisTitle,
            yAxisTitle,
        ]
    );

    const apexSeries = useMemo(
        () =>
            series.map((s) => ({
                name: s.name,
                type: isAllLines ? 'area' : s.type,
                data: s.data,
            })),
        [isAllLines, series]
    );

    const chartHeight = usePillBars ? Math.max(height, 320) : height;

    return (
        <div className="overview-panel min-w-0 overflow-hidden !rounded-2xl !p-5">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="section-title">{title}</h3>
                    {subtitle && <p className="page-subtitle !mt-0.5">{subtitle}</p>}
                </div>
                {rightSlot}
            </div>
            <ReactApexChart
                type={isAllLines ? 'area' : 'line'}
                height={chartHeight}
                options={options}
                series={apexSeries}
            />
        </div>
    );
};

// =============================================================================
// 1. ADMIN DASHBOARD CHARTS (pages/own_dashboard.tsx)
// =============================================================================

export interface AdminChartsProps {
    totalContacts: number;
    assignedContacts: number;
    notContacted: number;
    callsLogged: number;
    telecallers: Array<{
        name: string;
        assigned: number;
        callsCompleted: number;
        interested: number;
        overdue: number;
    }>;
    counsellors: Array<{
        name: string;
        callsMade: number;
        studentsContacted: number;
        pendingFollowUps: number;
        completed: number;
    }>;
    operations: {
        unassigned: number;
        overdue: number;
        dueToday: number;
        pendingCounselling: number;
        todayAppointments: number;
        completedCounselling: number;
    };
}

export const AdminDashboardCharts: React.FC<AdminChartsProps> = ({
    totalContacts,
    assignedContacts,
    notContacted,
    telecallers,
    counsellors,
    operations,
}) => {
    const isDark = useIsDark();
    const textColor = isDark ? '#94a3b8' : '#64748b';

    const contactedCount = Math.max(0, assignedContacts - notContacted);
    const unassignedCount = Math.max(0, totalContacts - assignedContacts);

    const outreachDonutOptions: ApexOptions = useMemo(
        () => ({
            chart: {
                type: 'donut',
                fontFamily: baseFontFamily,
                toolbar: { show: false },
                ...CHART_ANIMATIONS,
            },
            labels: ['Contacted', 'Not Contacted Yet', 'Unassigned'],
            colors: [FOREST_PALETTE.primary, FOREST_PALETTE.brand, '#cbd5e1'],
            legend: {
                position: 'bottom',
                fontSize: '12px',
                labels: { colors: textColor },
            },
            dataLabels: { enabled: false },
            plotOptions: {
                pie: {
                    donut: {
                        size: '70%',
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                label: 'Total Contacts',
                                fontSize: '12px',
                                color: textColor,
                                formatter: () => String(totalContacts),
                            },
                        },
                    },
                },
            },
            stroke: { width: 3, colors: [isDark ? '#0e1726' : '#ffffff'] },
            tooltip: { theme: isDark ? 'dark' : 'light' },
        }),
        [isDark, textColor, totalContacts]
    );

    return (
        <div className="space-y-4">
            <div>
                <h2 className="section-title">Analytics &amp; Insights</h2>
                <p className="page-subtitle">
                    Visual breakdown of outreach coverage, daily operations, and team performance.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
                <div className="overview-panel min-w-0 overflow-hidden !rounded-2xl !p-5">
                    <div className="mb-3">
                        <h3 className="section-title">
                            Contacts Outreach Breakdown
                        </h3>
                        <p className="page-subtitle !mt-0.5">
                            Contacted vs awaiting outreach vs unassigned
                        </p>
                    </div>
                    <ReactApexChart
                        type="donut"
                        height={250}
                        options={outreachDonutOptions}
                        series={[contactedCount, notContacted, unassignedCount]}
                    />
                </div>

                <PillBarChart
                    title="Daily Operations & Counselling"
                    subtitle="Immediate tasks and counselling pipeline snapshot"
                    items={[
                        { label: 'Unassigned', value: operations.unassigned, striped: true },
                        { label: 'Overdue', value: operations.overdue, striped: true },
                        { label: 'Due Today', value: operations.dueToday },
                        { label: 'Pending', value: operations.pendingCounselling },
                        { label: 'Appts', value: operations.todayAppointments, striped: true },
                        { label: 'Completed', value: operations.completedCounselling },
                    ]}
                />

                <PillBarChart
                    title="Telecaller Team Performance"
                    subtitle="Calls completed with interested conversions per telecaller"
                    items={telecallers.map((t) => ({
                        label: t.name.split(' ')[0],
                        value: t.callsCompleted,
                        secondaryValue: t.interested,
                        secondaryLabel: 'int.',
                    }))}
                />

                <PillBarChart
                    title="Counsellor Activity Comparison"
                    subtitle="Completed counselling sessions & calls made"
                    items={counsellors.map((c) => ({
                        label: c.name.replace(/^(Prof\.|Dr\.)\s*/i, '').split(' ')[0],
                        value: c.completed + c.callsMade,
                        secondaryValue: c.completed,
                        secondaryLabel: 'done',
                    }))}
                />
            </div>
        </div>
    );
};

// =============================================================================
// 2. TELECALLER DASHBOARD CHARTS (pages/telecaller/dashboard.tsx)
// =============================================================================

export interface TelecallerChartsProps {
    myContacts: number;
    notContacted: number;
    followUpsDue: number;
    interested: number;
    institutionCounts: Record<string, number>;
    followUpBreakdown: {
        overdue: number;
        dueToday: number;
        scheduled: number;
    };
}

export const TelecallerDashboardCharts: React.FC<TelecallerChartsProps> = ({
    myContacts,
    notContacted,
    followUpsDue,
    interested,
    institutionCounts,
    followUpBreakdown,
}) => {
    const isDark = useIsDark();
    const textColor = isDark ? '#94a3b8' : '#64748b';

    const pipelineDonutOptions: ApexOptions = useMemo(
        () => ({
            chart: {
                type: 'donut',
                fontFamily: baseFontFamily,
                toolbar: { show: false },
                ...CHART_ANIMATIONS,
            },
            labels: ['Interested Students', 'Follow-ups Due', 'New / Not Contacted'],
            colors: [FOREST_PALETTE.primary, FOREST_PALETTE.brand, '#cbd5e1'],
            legend: {
                position: 'bottom',
                fontSize: '12px',
                labels: { colors: textColor },
            },
            dataLabels: { enabled: false },
            plotOptions: {
                pie: {
                    donut: {
                        size: '70%',
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                label: 'My Contacts',
                                fontSize: '12px',
                                color: textColor,
                                formatter: () => String(myContacts),
                            },
                        },
                    },
                },
            },
            stroke: { width: 3, colors: [isDark ? '#0e1726' : '#ffffff'] },
            tooltip: { theme: isDark ? 'dark' : 'light' },
        }),
        [isDark, textColor, myContacts]
    );

    const institutionItems = useMemo(
        () =>
            Object.entries(institutionCounts).map(([label, value], idx) => ({
                label,
                value,
                striped: idx % 2 === 1 && value <= 2,
            })),
        [institutionCounts]
    );

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <div className="overview-panel min-w-0 overflow-hidden !rounded-2xl !p-5">
                <div className="mb-3">
                    <h3 className="section-title">My Desk Pipeline</h3>
                    <p className="page-subtitle !mt-0.5">Distribution of assigned contacts</p>
                </div>
                <ReactApexChart
                    type="donut"
                    height={230}
                    options={pipelineDonutOptions}
                    series={[interested, followUpsDue, notContacted]}
                />
            </div>

            <PillBarChart
                title="Follow-up Urgency"
                subtitle="Overdue, due today & upcoming callbacks"
                height={200}
                items={[
                    { label: 'Overdue', value: followUpBreakdown.overdue, striped: true },
                    { label: 'Due Today', value: followUpBreakdown.dueToday },
                    { label: 'Upcoming', value: followUpBreakdown.scheduled },
                ]}
            />

            <PillBarChart
                title="Contacts by Institution"
                subtitle="Active enquiries across campuses"
                height={200}
                items={institutionItems}
            />
        </div>
    );
};

// =============================================================================
// 3. COUNSELLOR DASHBOARD CHARTS (pages/counsellor/dashboard.tsx)
// =============================================================================

export interface CounsellorChartsProps {
    queueRows: Array<{
        student_name: string;
        counselling_status: string;
        calls_attempted: number;
        calls_connected: number;
    }>;
    appointments: Array<{
        mode: string;
    }>;
    todayCalls: Array<{
        outcome: string;
    }>;
}

export const CounsellorDashboardCharts: React.FC<CounsellorChartsProps> = ({
    queueRows,
    appointments,
    todayCalls,
}) => {
    const isDark = useIsDark();
    const textColor = isDark ? '#94a3b8' : '#64748b';

    const statusCounts = useMemo(() => {
        const counts = { Pending: 0, 'In Progress': 0, Completed: 0 };
        queueRows.forEach((r) => {
            if (r.counselling_status in counts) {
                counts[r.counselling_status as keyof typeof counts] += 1;
            }
        });
        return counts;
    }, [queueRows]);

    const modeCounts = useMemo(() => {
        const counts: Record<string, number> = { 'On-Campus': 0, 'Video Call': 0, Phone: 0 };
        appointments.forEach((a) => {
            counts[a.mode] = (counts[a.mode] || 0) + 1;
        });
        return counts;
    }, [appointments]);

    const outcomeSummary = useMemo(() => {
        const counts: Record<string, number> = {};
        todayCalls.forEach((c) => {
            counts[c.outcome] = (counts[c.outcome] || 0) + 1;
        });
        return (
            Object.entries(counts)
                .map(([k, v]) => `${k} (${v})`)
                .join(' · ') || 'No calls yet'
        );
    }, [todayCalls]);

    const statusDonutOptions: ApexOptions = useMemo(
        () => ({
            chart: {
                type: 'donut',
                fontFamily: baseFontFamily,
                toolbar: { show: false },
                ...CHART_ANIMATIONS,
            },
            labels: ['Pending', 'In Progress', 'Completed'],
            colors: ['#cbd5e1', FOREST_PALETTE.brand, FOREST_PALETTE.primary],
            legend: {
                position: 'bottom',
                fontSize: '12px',
                labels: { colors: textColor },
            },
            dataLabels: { enabled: false },
            plotOptions: {
                pie: {
                    donut: {
                        size: '70%',
                        labels: {
                            show: true,
                            total: {
                                show: true,
                                label: 'In Queue',
                                fontSize: '12px',
                                color: textColor,
                                formatter: () => String(queueRows.length),
                            },
                        },
                    },
                },
            },
            stroke: { width: 3, colors: [isDark ? '#0e1726' : '#ffffff'] },
            tooltip: { theme: isDark ? 'dark' : 'light' },
        }),
        [isDark, textColor, queueRows.length]
    );

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            <div className="overview-panel min-w-0 overflow-hidden !rounded-2xl !p-5">
                <div className="mb-3">
                    <h3 className="section-title">
                        Counselling Queue Status
                    </h3>
                    <p className="page-subtitle !mt-0.5">
                        Pending, in-progress &amp; completed evaluations
                    </p>
                </div>
                <ReactApexChart
                    type="donut"
                    height={230}
                    options={statusDonutOptions}
                    series={[
                        statusCounts.Pending,
                        statusCounts['In Progress'],
                        statusCounts.Completed,
                    ]}
                />
            </div>

            <PillBarChart
                title="Calls Attempted vs Connected"
                subtitle="Outreach connection rate across queue students"
                height={200}
                items={queueRows.map((r) => ({
                    label: r.student_name.split(' ')[0],
                    value: r.calls_attempted,
                    secondaryValue: r.calls_connected,
                    secondaryLabel: 'conn.',
                    striped: r.calls_connected < r.calls_attempted && r.calls_attempted <= 2,
                }))}
            />

            <PillBarChart
                title="Appointments by Mode"
                subtitle={`Today's outcomes: ${outcomeSummary}`}
                height={200}
                items={Object.entries(modeCounts).map(([label, value], idx) => ({
                    label,
                    value,
                    striped: idx === 1,
                }))}
            />
        </div>
    );
};
