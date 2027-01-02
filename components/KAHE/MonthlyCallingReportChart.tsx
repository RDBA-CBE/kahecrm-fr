import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSelector } from 'react-redux';
import type { ApexOptions } from 'apexcharts';
import moment from 'moment';
import { BarChart3, CalendarClock, PhoneCall, Table2 } from 'lucide-react';
import { IRootState } from '@/store';

const ReactApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

const FONT = 'Inter, sans-serif';
const BAR_COLOR = '#246b45';

const num = (value: any) => {
    const n = Number(value ?? 0);
    return Number.isFinite(n) ? n : 0;
};

const list = (value: any): any[] => (Array.isArray(value) ? value : []);
const sum = (values: number[]) => values.reduce((acc, v) => acc + v, 0);

const initials = (name: string) =>
    String(name || '?')
        .replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p.charAt(0).toUpperCase())
        .join('') || '?';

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

const periodCallsValue = (period: any) => {
    const users = list(period?.userWise);
    if (users.length > 0) return sum(users.map((u) => num(u?.callsMade)));
    return num(period?.totalCalls ?? num(period?.telecallerCalls) + num(period?.counsellorCalls));
};

const timelineLabels = (labels: string[]) =>
    labels.map((label) => {
        const match = label.match(/^(.+)\s+(\d{4})$/);
        return match ? [match[1], match[2]] : label;
    });

export interface MonthlyCallingReportChartProps {
    report: any[];
    title?: string;
    subtitle?: string;
    valueTitle?: string;
    userName?: string | null;
    roleBadge?: string | null;
    fromDate?: Date | null;
    toDate?: Date | null;
    groupByUser?: boolean;
}

const MonthlyCallingReportChart: React.FC<MonthlyCallingReportChartProps> = ({
    report,
    title = 'Monthly Calling Report',
    subtitle,
    valueTitle = 'Number of Calls',
    userName,
    roleBadge,
    fromDate,
    toDate,
    groupByUser = false,
}) => {
    const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
    const isDark = useSelector(
        (state: IRootState) => state.themeConfig.theme === 'dark' || state.themeConfig.isDarkMode
    );

    const theme = useMemo(
        () => ({
            text: isDark ? '#94a3b8' : '#64748b',
            strong: isDark ? '#f8fafc' : '#0f172a',
            grid: isDark ? '#1e293b' : '#eef2f6',
            axis: isDark ? '#334155' : '#d1d5db',
        }),
        [isDark]
    );

    const periods = useMemo(
        () =>
            list(report)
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

    const hasAnyUsers = periods.some((p) => p.users.length > 0);
    const usePeriodBars = !groupByUser || !hasAnyUsers;

    const rows = useMemo(() => {
        if (usePeriodBars) {
            return periods.map((p, idx) => ({
                key: `${p.key}-${idx}`,
                label: p.label,
                role: '',
                calls: periodCallsValue(p.period),
            }));
        }
        const byUser: Record<string, { key: string; label: string; role: string; calls: number }> = {};
        periods.forEach((p) =>
            p.users.forEach((u: any) => {
                const key = String(u?.staffId ?? u?.name);
                if (!byUser[key]) {
                    byUser[key] = {
                        key,
                        label: String(u?.name || 'User'),
                        role: String(u?.role || ''),
                        calls: 0,
                    };
                }
                byUser[key].calls += num(u?.callsMade);
            })
        );
        return Object.values(byUser).sort((a, b) => b.calls - a.calls);
    }, [periods, usePeriodBars]);

    const periodType = String(report?.[0]?.periodType || 'month').toLowerCase();
    const periodLabel =
        periodType === 'month' ? 'Month' : periodType === 'week' ? 'Week' : periodType === 'day' ? 'Date' : 'Period';
    const categories = useMemo(() => rows.map((r) => r.label), [rows]);
    const seriesData = useMemo(() => rows.map((r) => r.calls), [rows]);
    const maxValue = useMemo(() => Math.max(0, ...seriesData), [seriesData]);
    const horizontal = !usePeriodBars && rows.length > 8;
    const height = horizontal ? Math.min(520, Math.max(340, rows.length * 52)) : 340;
    const dateLabel = formatFilteredDateLabel(fromDate, toDate);
    const totalCalls = useMemo(() => sum(seriesData), [seriesData]);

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
            colors: [BAR_COLOR],
            plotOptions: {
                bar: {
                    horizontal,
                    columnWidth: categories.length <= 3 ? '40%' : '55%',
                    barHeight: '55%',
                    borderRadius: 5,
                    borderRadiusApplication: 'end',
                    dataLabels: { position: 'top' },
                },
            },
            stroke: { show: true, width: 2, colors: ['transparent'] },
            fill: { opacity: 1 },
            dataLabels: {
                enabled: categories.length <= (usePeriodBars ? 12 : 10),
                offsetY: horizontal ? 0 : -18,
                offsetX: horizontal ? 18 : 0,
                style: { fontSize: '11px', fontWeight: 600, colors: [theme.strong] },
                formatter: (v: any) => (Number(v) > 0 ? String(v) : ''),
            },
            xaxis: {
                categories: usePeriodBars ? timelineLabels(categories) : categories,
                ...(horizontal ? valueAxis : {}),
                labels: {
                    style: { colors: theme.text, fontSize: '11.5px' },
                    ...(horizontal
                        ? { formatter: valueFormatter }
                        : usePeriodBars
                          ? { rotate: 0, trim: false, hideOverlappingLabels: false, minHeight: 44 }
                          : { rotate: -30, trim: categories.length > 4, hideOverlappingLabels: false }),
                },
                title: {
                    text: horizontal ? valueTitle : usePeriodBars ? periodLabel : 'User',
                    offsetY: usePeriodBars ? 8 : 0,
                    style: { color: theme.text, fontSize: '12px', fontWeight: 600 },
                },
                axisBorder: { show: true, color: theme.axis, height: 1 },
                axisTicks: { show: false },
            },
            yaxis: {
                ...(horizontal ? {} : valueAxis),
                title: {
                    text: horizontal ? 'User' : valueTitle,
                    style: { color: theme.text, fontSize: '12px', fontWeight: 600 },
                },
                axisBorder: { show: true, color: theme.axis, width: 1 },
                labels: {
                    style: { colors: theme.text, fontSize: '11.5px' },
                    maxWidth: 180,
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
                ...(usePeriodBars
                    ? { x: { formatter: (_v: any, opts: any) => categories[opts?.dataPointIndex] ?? String(_v) } }
                    : {}),
            },
            states: { active: { filter: { type: 'none' } } },
        };
    }, [categories, horizontal, maxValue, periodLabel, theme, usePeriodBars, valueTitle]);

    const apexSeries = useMemo(() => [{ name: 'Calls Made', data: seriesData }], [seriesData]);

    const resolvedSubtitle =
        subtitle ||
        (userName
            ? `Calls Made by ${periodLabel.toLowerCase()} for ${userName}`
            : `Calls Made by ${periodLabel.toLowerCase()}`);

    return (
        <section className="overview-panel flex min-w-0 flex-col overflow-hidden !p-0">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-gray-800">
                <div className="flex min-w-0 flex-1 basis-56 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf5ed] text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac] [&>svg]:h-5 [&>svg]:w-5">
                        <PhoneCall />
                    </span>
                    <div className="min-w-0">
                        <h2 className="section-title text-primary">{title}</h2>
                        <p className="mt-1 text-[12.5px] text-secondary">{resolvedSubtitle}</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-3 py-1.5 text-[12.5px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                        <CalendarClock className="h-3.5 w-3.5" />
                        {dateLabel}
                    </span>
                    {userName && (
                        <span className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-1.5 text-[12.5px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#eaf5ed] text-[9px] font-bold text-[#1b5e3a] dark:bg-[#14532d]/40 dark:text-[#86efac]">
                                {initials(userName)}
                            </span>
                            {userName}
                            {roleBadge && (
                                <span className="inline-flex rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10.5px] font-semibold capitalize text-[#1b5e3a] dark:bg-emerald-900/30 dark:text-emerald-300">
                                    {roleBadge}
                                </span>
                            )}
                        </span>
                    )}
                    <div className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 p-0.5 dark:border-gray-700 dark:bg-gray-800/60">
                        <button
                            type="button"
                            onClick={() => setViewMode('chart')}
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
                            onClick={() => setViewMode('table')}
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
                </div>
            </header>

            <div className="flex-1 p-5">
                {rows.length === 0 ? (
                    <div
                        className="flex flex-col items-center justify-center gap-2 text-center text-sm text-gray-400"
                        style={{ minHeight: 220 }}
                    >
                        <BarChart3 className="h-8 w-8 text-gray-300 dark:text-gray-600" />
                        <span>No data available for this period</span>
                    </div>
                ) : viewMode === 'chart' ? (
                    <div className={usePeriodBars ? 'overflow-x-auto overflow-y-hidden' : ''}>
                        <div className={usePeriodBars ? 'pb-2' : ''} style={usePeriodBars ? { minWidth: rows.length * 56 } : undefined}>
                            <ReactApexChart
                                key={horizontal ? 'h' : 'v'}
                                type="bar"
                                height={height}
                                options={options}
                                series={apexSeries}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="contacts-data-table max-h-[420px] !overflow-auto border border-[#dce8e0] dark:border-[#1f2937] [&.contacts-data-table]:!min-h-0">
                        <table className="!overflow-visible">
                            <thead className="sticky top-0 z-[1] bg-white dark:bg-[#0e1726]">
                                <tr>
                                    <th className="!text-left">{usePeriodBars ? periodLabel : 'User'}</th>
                                    <th className="!text-right">Calls Made</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.key}>
                                        <td className="!text-left">
                                            <span className="whitespace-nowrap font-medium text-gray-900 dark:text-white">
                                                {r.label}
                                            </span>
                                        </td>
                                        <td className="!text-right">
                                            <span
                                                className={`font-semibold tabular-nums ${
                                                    r.calls === 0 ? 'text-gray-400' : 'text-gray-900 dark:text-white'
                                                }`}
                                            >
                                                {r.calls.toLocaleString()}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot className="sticky bottom-0">
                                <tr>
                                    <td className="border-t border-[#dce8e0] bg-[#f7faf8] px-3 py-2.5 text-sm font-semibold text-gray-900 dark:border-[#1f2937] dark:bg-[#121e32] dark:text-white !text-left">
                                        Total
                                    </td>
                                    <td className="border-t border-[#dce8e0] bg-[#f7faf8] px-3 py-2.5 text-sm font-semibold tabular-nums text-gray-900 dark:border-[#1f2937] dark:bg-[#121e32] dark:text-white !text-right">
                                        {totalCalls.toLocaleString()}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
            </div>
        </section>
    );
};

export default MonthlyCallingReportChart;
