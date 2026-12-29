import React from 'react';

export interface HorizontalBarItem {
    id: string;
    label: string;
    subLabel?: string;
    value: number;
    pct: number;
    stepLabel?: string;
    color?: string;
}

export interface DonutSliceItem {
    id: string;
    label: string;
    value: number;
    pct: number;
    color: string;
}

export interface GroupedBarSeries {
    key: string;
    label: string;
    color: string;
}

export interface GroupedBarGroup {
    label: string;
    values: Record<string, number>;
}

export interface AreaTrendPoint {
    label: string;
    value: number;
}

export const ReportHorizontalBars: React.FC<{
    title: string;
    subtitle?: string;
    items: HorizontalBarItem[];
    compact?: boolean;
}> = ({ title, subtitle, items, compact = false }) => {
    return (
        <div className="overview-panel flex flex-col justify-between gap-4 min-w-0">
            <div>
                <h3 className="m-0 text-[15px] font-semibold leading-5 text-primary dark:text-white">{title}</h3>
                {subtitle && <p className="section-sub-title m-0">{subtitle}</p>}
            </div>

            {items.length === 0 ? (
                <div className="py-8 text-center body-sub-text text-muted">
                    No data recorded for this period.
                </div>
            ) : (
                <div className={compact ? 'space-y-3' : 'space-y-3.5'}>
                    {items.map((item) => {
                        const widthPct = Math.max(0, Math.min(100, item.pct));
                        return (
                            <div key={item.id} className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="body-sub-text font-semibold text-primary">
                                            {item.label}
                                        </span>
                                        {item.subLabel && (
                                            <span className="ml-1.5 body-sub-text text-muted">
                                                · {item.subLabel}
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0 whitespace-nowrap">
                                        {item.stepLabel && (
                                            <span className="body-sub-text text-muted">{item.stepLabel}</span>
                                        )}
                                        <span className="body-sub-text font-bold text-primary">
                                            {item.value}
                                        </span>
                                        <span className="body-sub-text text-secondary w-9 text-right">
                                            ({item.pct}%)
                                        </span>
                                    </div>
                                </div>

                                <div
                                    className={`report-progress-track ${
                                        compact ? 'report-progress-track--sm' : ''
                                    }`}
                                >
                                    <div
                                        className="h-full rounded transition-all duration-300"
                                        style={{
                                            width: `${widthPct}%`,
                                            backgroundColor: item.color || '#246b45',
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export const ReportDonutChart: React.FC<{
    title: string;
    subtitle?: string;
    centerValue: string | number;
    centerLabel: string;
    slices: DonutSliceItem[];
    rightSlot?: React.ReactNode;
}> = ({ title, subtitle, centerValue, centerLabel, slices, rightSlot }) => {
    const size = 160;
    const strokeWidth = 22;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const total = slices.reduce((acc, s) => acc + Math.max(0, s.value), 0) || 1;

    let cumulativeOffset = 0;

    return (
        <div className="overview-panel flex flex-col justify-between gap-4 min-w-0 h-full">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="m-0 text-[15px] font-semibold leading-5 text-primary dark:text-white">{title}</h3>
                    {subtitle && <p className="section-sub-title m-0">{subtitle}</p>}
                </div>
                {rightSlot}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
                <div className="relative shrink-0" style={{ width: size, height: size }}>
                    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
                        <circle
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            fill="transparent"
                            stroke="#edf2ee"
                            strokeWidth={strokeWidth}
                        />
                        {slices.map((slice) => {
                            const fraction = Math.max(0, slice.value) / total;
                            const dashLength = fraction * circumference;
                            const dashOffset = -cumulativeOffset;
                            cumulativeOffset += dashLength;
                            return (
                                <circle
                                    key={slice.id}
                                    cx={size / 2}
                                    cy={size / 2}
                                    r={radius}
                                    fill="transparent"
                                    stroke={slice.color}
                                    strokeWidth={strokeWidth}
                                    strokeDasharray={`${dashLength} ${circumference}`}
                                    strokeDashoffset={dashOffset}
                                />
                            );
                        })}
                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                        <span className="text-xl font-bold text-primary leading-tight">
                            {centerValue}
                        </span>
                        <span className="body-sub-text text-secondary">{centerLabel}</span>
                    </div>
                </div>

                <div className="flex-1 min-w-0 w-full space-y-2">
                    {slices.map((slice) => (
                        <div key={slice.id} className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <span
                                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                                    style={{ backgroundColor: slice.color }}
                                />
                                <span className="body-sub-text text-primary truncate">{slice.label}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                                <span className="body-sub-text font-bold text-primary">{slice.value}</span>
                                <span className="body-sub-text text-muted">({slice.pct}%)</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export const ReportGroupedBarChart: React.FC<{
    title: string;
    subtitle?: string;
    series: GroupedBarSeries[];
    groups: GroupedBarGroup[];
    yMaxOverride?: number;
}> = ({ title, subtitle, series, groups, yMaxOverride }) => {
    const rawMax = groups.reduce((maxAcc, g) => {
        const groupMax = series.reduce((m, s) => Math.max(m, g.values[s.key] || 0), 0);
        return Math.max(maxAcc, groupMax);
    }, 0);

    const step = Math.max(1, Math.ceil((yMaxOverride || rawMax || 4) / 4));
    const yMax = step * 4;
    const ticks = [0, step, step * 2, step * 3, yMax];

    const groupMinWidth = Math.max(42, series.length * 14 + Math.max(0, series.length - 1) * 4 + 10);

    return (
        <div className="overview-panel flex flex-col justify-between gap-4 min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="m-0 text-[15px] font-semibold leading-5 text-primary dark:text-white">{title}</h3>
                    {subtitle && <p className="section-sub-title m-0">{subtitle}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {series.map((s) => (
                        <div key={s.key} className="flex items-center gap-1.5">
                            <span
                                className="w-2.5 h-2.5 rounded-sm shrink-0"
                                style={{ backgroundColor: s.color }}
                            />
                            <span className="body-sub-text text-secondary">{s.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {groups.length === 0 ? (
                <div className="py-12 text-center body-sub-text text-muted">
                    No data recorded for this period.
                </div>
            ) : (
                <div className="relative pt-5 min-w-0 w-full">
                    <div className="flex items-start gap-2 min-w-0">
                        {/* Y-Axis Labels */}
                        <div className="flex flex-col-reverse justify-between h-44 w-8 shrink-0 pr-2 text-right body-sub-text text-muted select-none">
                            {ticks.map((t) => (
                                <span key={t} className="leading-none">
                                    {t}
                                </span>
                            ))}
                        </div>

                        {/* Scrollable Grid + Bars + X-Axis Labels */}
                        <div className="flex-1 min-w-0 overflow-x-auto pb-1">
                            <div
                                className="w-full"
                                style={{ minWidth: `${groups.length * groupMinWidth}px` }}
                            >
                                {/* Grid + Bars */}
                                <div className="chart-axis-frame relative h-44 w-full">
                                    {ticks.slice(1).map((t) => (
                                        <div
                                            key={t}
                                            className="absolute inset-x-0 border-t border-[#f3f4f6] dark:border-[#1f2937] pointer-events-none"
                                            style={{ bottom: `${(t / yMax) * 100}%` }}
                                        />
                                    ))}

                                    <div className="relative z-[1] flex items-end justify-around h-full gap-2 px-2">
                                        {groups.map((grp, idx) => (
                                            <div
                                                key={`${grp.label}-${idx}`}
                                                className="flex flex-col items-center justify-end h-full min-w-0 flex-1"
                                            >
                                                <div className="flex items-end justify-center gap-1 h-full w-full min-w-0">
                                                    {series.map((s) => {
                                                        const val = grp.values[s.key] || 0;
                                                        const pct = Math.max(0, (val / yMax) * 100);
                                                        return (
                                                            <div
                                                                key={s.key}
                                                                className="flex flex-col items-center justify-end h-full flex-1 min-w-[10px] max-w-6"
                                                            >
                                                                <span className="text-[11px] leading-4 font-bold text-primary mb-0.5 whitespace-nowrap">
                                                                    {val}
                                                                </span>
                                                                <div
                                                                    className="w-full rounded-t transition-all duration-300"
                                                                    style={{
                                                                        height: `${pct}%`,
                                                                        minHeight: val > 0 ? '4px' : '0px',
                                                                        backgroundColor: s.color,
                                                                    }}
                                                                />
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* X-Axis Labels */}
                                <div className="flex items-center justify-around gap-2 px-2 mt-2">
                                    {groups.map((grp, idx) => (
                                        <span
                                            key={`${grp.label}-${idx}`}
                                            className="flex-1 min-w-0 text-center body-sub-text text-secondary truncate"
                                            title={grp.label}
                                        >
                                            {grp.label}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export const ReportAreaTrendChart: React.FC<{
    title: string;
    subtitle?: string;
    points: AreaTrendPoint[];
    rightSlot?: React.ReactNode;
}> = ({ title, subtitle, points, rightSlot }) => {
    const width = 460;
    const height = 165;
    const padX = 36;
    const padTop = 22;
    const padBottom = 18;
    const usableW = width - padX * 2;
    const usableH = height - padTop - padBottom;

    const coords = points.map((pt, idx) => {
        const x = padX + (points.length <= 1 ? usableW / 2 : (idx / (points.length - 1)) * usableW);
        const y = padTop + usableH - (Math.max(0, Math.min(100, pt.value)) / 100) * usableH;
        return { ...pt, x, y };
    });

    const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
    const areaPath =
        coords.length > 0
            ? `${linePath} L ${coords[coords.length - 1].x} ${padTop + usableH} L ${coords[0].x} ${
                  padTop + usableH
              } Z`
            : '';

    return (
        <div className="overview-panel flex flex-col justify-between gap-4 min-w-0 overflow-hidden h-full">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="m-0 text-[15px] font-semibold leading-5 text-primary dark:text-white">{title}</h3>
                    {subtitle && <p className="section-sub-title m-0">{subtitle}</p>}
                </div>
                {rightSlot}
            </div>

            <div className="w-full">
                <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
                    <defs>
                        <linearGradient id="reportTrendFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#246b45" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="#246b45" stopOpacity="0.03" />
                        </linearGradient>
                    </defs>

                    {/* Light X / Y axis lines */}
                    <line
                        x1={padX}
                        y1={padTop}
                        x2={padX}
                        y2={padTop + usableH}
                        stroke="#e8ecf0"
                        strokeWidth="1"
                    />
                    <line
                        x1={padX}
                        y1={padTop + usableH}
                        x2={width - padX}
                        y2={padTop + usableH}
                        stroke="#e8ecf0"
                        strokeWidth="1"
                    />

                    {[0, 50, 100].map((pct) => {
                        const y = padTop + usableH - (pct / 100) * usableH;
                        return (
                            <g key={pct}>
                                <line
                                    x1={padX}
                                    y1={y}
                                    x2={width - padX}
                                    y2={y}
                                    stroke="#f1f5f9"
                                    strokeDasharray={pct === 0 ? undefined : '3 3'}
                                />
                                <text
                                    x={padX - 8}
                                    y={y + 4}
                                    textAnchor="end"
                                    fontSize="11"
                                    fill="#6b7280"
                                >
                                    {pct}%
                                </text>
                            </g>
                        );
                    })}

                    {areaPath && <path d={areaPath} fill="url(#reportTrendFill)" />}
                    {linePath && (
                        <path
                            d={linePath}
                            fill="none"
                            stroke="#246b45"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                        />
                    )}

                    {coords.map((pt) => (
                        <g key={pt.label}>
                            <circle cx={pt.x} cy={pt.y} r="4.5" fill="#246b45" stroke="#ffffff" strokeWidth="1.5" />
                            <text
                                x={pt.x}
                                y={pt.y - 10}
                                textAnchor="middle"
                                fontSize="11"
                                fontWeight="700"
                                fill="#111827"
                            >
                                {pt.value}%
                            </text>
                            <text
                                x={pt.x}
                                y={height - 1}
                                textAnchor="middle"
                                fontSize="11"
                                fill="#6b7280"
                            >
                                {pt.label}
                            </text>
                        </g>
                    ))}
                </svg>
            </div>
        </div>
    );
};
