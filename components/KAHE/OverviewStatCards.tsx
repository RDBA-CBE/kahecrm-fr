import React from 'react';
import {
    Users,
    UserCheck,
    UserX,
    PhoneCall,
    Phone,
    PhoneOff,
    Clock,
    Calendar,
    HandHeart,
    ClipboardList,
    CheckCircle2,
    AlertCircle,
    UserPlus,
    GraduationCap,
    FileSpreadsheet,
    BarChart3,
} from 'lucide-react';

export interface StatCardItem {
    id?: string | number;
    title: string;
    value: string | number;
    subtitle?: string;
    icon?: React.ReactNode;
    /** Tailwind / custom class for the value (e.g. text-amber-600, text-dgreen) */
    valueClassName?: string;
    onClick?: () => void;
    /** Set to false to make this card non-interactive. */
    clickable?: boolean;
    className?: string;
}

export interface OverviewStatCardsProps {
    /** Section heading above the cards (e.g. "Contacts Overview") */
    title?: string;
    count?: number | string;
    cols?: number | string;
    cards?: StatCardItem[];
    selectedCard?: string | number | null;
    onCardClick?: (card: StatCardItem, index: number) => void;
    data?: {
        total_contacts?: number;
        assigned?: number;
        pending_tasks?: number;
        total_leads?: number;
        [key: string]: any;
    };
    className?: string;
}

const iconClass = 'h-8 w-8';
const iconStroke = 1.5;

const resolveStatIcon = (card: Pick<StatCardItem, 'id' | 'title' | 'icon'>): React.ReactNode => {
    if (card.icon) return card.icon;

    const key = `${card.id ?? ''} ${card.title ?? ''}`.toLowerCase();

    if (key.includes('call') && (key.includes('log') || key.includes('made') || key.includes('attempt'))) {
        return <PhoneCall className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('not contacted') || key.includes('not_contacted') || key.includes('new /')) {
        return <UserX className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('assign')) {
        return <UserCheck className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('contact') || key.includes('enquiry') || key.includes('student')) {
        return <Users className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('follow')) {
        return <Clock className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('appointment') || key.includes('schedule')) {
        return <Calendar className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('counselling') || key.includes('pending')) {
        return <ClipboardList className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('interested') || key.includes('heart')) {
        return <HandHeart className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('completed') || key.includes('success') || key.includes('verified')) {
        return <CheckCircle2 className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('overdue') || key.includes('duplicate') || key.includes('review')) {
        return <AlertCircle className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('phone') || key.includes('connect')) {
        return <Phone className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('missed') || key.includes('no answer')) {
        return <PhoneOff className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('import') || key.includes('row') || key.includes('source')) {
        return <FileSpreadsheet className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('admit') || key.includes('applied') || key.includes('graduation')) {
        return <GraduationCap className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('user') || key.includes('owner')) {
        return <UserPlus className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('rate') || key.includes('report') || key.includes('analytic')) {
        return <BarChart3 className={iconClass} strokeWidth={iconStroke} />;
    }

    return <Users className={iconClass} strokeWidth={iconStroke} />;
};

const gridColsClassMap: Record<number, string> = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5',
    6: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 2xl:grid-cols-6',
};

const OverviewStatCards: React.FC<OverviewStatCardsProps> = ({
    title,
    count,
    cols,
    cards,
    selectedCard,
    onCardClick,
    data,
    className = '',
}) => {
    const defaultCards: StatCardItem[] = [
        {
            id: 'total_contacts',
            title: 'Total Contacts',
            value: data?.total_contacts && data.total_contacts > 0 ? data.total_contacts : 32,
            subtitle: 'All student records in AY 2027–28',
        },
        {
            id: 'assigned',
            title: 'Assigned Contacts',
            value: data?.assigned && data.assigned > 0 ? data.assigned : 27,
            subtitle: 'Allocated across 3 telecallers',
        },
        {
            id: 'not_contacted',
            title: 'Not Contacted Yet',
            value: data?.pending_tasks && data.pending_tasks > 0 ? data.pending_tasks : 7,
            subtitle: 'Awaiting initial outreach call',
            valueClassName: 'text-[#EA580C]',
        },
        {
            id: 'calls_logged',
            title: 'Total Calls Logged',
            value: data?.total_leads && data.total_leads > 0 ? data.total_leads : 54,
            subtitle: '25 contacts reached by team',
            valueClassName: 'text-dgreen',
        },
    ];

    const sourceCards = cards && cards.length > 0 ? cards : defaultCards;
    const targetCount = count !== undefined ? Number(count) : undefined;
    const displayCards = targetCount ? sourceCards.slice(0, targetCount) : sourceCards;
    const targetCols = cols !== undefined ? Number(cols) : targetCount || displayCards.length;
    const activeCols = Math.min(Math.max(targetCols, 1), 6);
    const gridColsClass = gridColsClassMap[activeCols] || 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    const isCompact = activeCols === 6;

    return (
        <div className={`space-y-4 !rounded-md ${className}`}>
            {/* {title && <h2 className="section-title">{title}</h2>} */}

            <div className={`grid ${gridColsClass} ${isCompact ? 'gap-3' : 'gap-4'}`}>
                {displayCards.map((card, index) => {
                    const isSelected =
                        selectedCard !== undefined &&
                        selectedCard !== null &&
                        (selectedCard === card.id || selectedCard === card.title);
                    const isClickable = card.clickable !== false && Boolean(card.onClick || onCardClick);
                    const icon = resolveStatIcon(card);

                    return (
                        <div
                            key={card.id || index}
                            onClick={
                                isClickable
                                    ? () => {
                                          if (card.onClick) card.onClick();
                                          if (onCardClick) onCardClick(card, index);
                                      }
                                    : undefined
                            }
                            className={`stat-card rounded-2xl ${isCompact ? '!p-3.5' : ''} ${isSelected ? 'active' : ''} ${isClickable ? 'cursor-pointer select-none hover:border-[#39854a]/60' : ''
                                } ${card.className || ''}`}
                        >
                            {isCompact ? (
                                <div className="min-w-0">
                                    <div className="flex min-h-[36px] items-start justify-between gap-2">
                                        <span className="stat-card-title min-w-0 !text-[13px] !leading-[18px]">{card.title}</span>
                                        <span className="shrink-0 text-[#39854a] [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
                                    </div>
                                    <div className={`stat-card-value mt-1.5 !text-[1.75rem] !leading-8 ${card.valueClassName || ''}`}>{card.value}</div>
                                    {card.subtitle && <p className="stat-card-subtitle !mt-1 !text-[11.5px] !leading-4">{card.subtitle}</p>}
                                </div>
                            ) : (
                            <div className="flex  gap-4">

                                <div className="min-w-0 flex-1">
                                    <span className="stat-card-title">{card.title}</span>
                                    <div className={`stat-card-value mt-1 ${card.valueClassName || ''}`}>{card.value}</div>
                                    {card.subtitle && <p className="stat-card-subtitle mt-1">{card.subtitle}</p>}
                                </div>
                                <div className="flex h-14 w-14 shrink-0  justify-center  text-[#39854a] [&>svg]:h-8 [&>svg]:w-8">
                                    {icon}
                                </div>
                            </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export { resolveStatIcon };
export default OverviewStatCards;
