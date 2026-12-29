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

export interface TelecallerStatCardItem {
    id?: string | number;
    title: string;
    value: string | number;
    subtitle?: string;
    icon?: React.ReactNode;
    valueClassName?: string;
    onClick?: () => void;
    clickable?: boolean;
    className?: string;
}

export interface TelecallerOverviewStatCardsProps {
    title?: string;
    cols?: number | string;
    cards: TelecallerStatCardItem[];
    selectedCard?: string | number | null;
    onCardClick?: (card: TelecallerStatCardItem, index: number) => void;
    className?: string;
}

const iconClass = 'h-8 w-8';
const iconStroke = 1.5;

const resolveTelecallerStatIcon = (card: Pick<TelecallerStatCardItem, 'id' | 'title' | 'icon'>): React.ReactNode => {
    if (card.icon) return card.icon;

    const key = `${card.id ?? ''} ${card.title ?? ''}`.toLowerCase();

    if (key.includes('call') && (key.includes('log') || key.includes('made') || key.includes('attempt'))) {
        return <PhoneCall className={iconClass} strokeWidth={iconStroke} />;
    }
    if (key.includes('not contacted') || key.includes('not_contacted') || key.includes('unassigned')) {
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

const TelecallerOverviewStatCards: React.FC<TelecallerOverviewStatCardsProps> = ({
    title,
    cols,
    cards,
    selectedCard,
    onCardClick,
    className = '',
}) => {
    const targetCols = cols !== undefined ? Number(cols) : cards.length;
    const activeCols = Math.min(Math.max(targetCols, 1), 6);
    const gridColsClass = gridColsClassMap[activeCols] || 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    const isCompact = activeCols === 6;

    return (
        <div className={`space-y-4 !rounded-md ${className}`}>
            {/* {title && <h2 className="section-title">{title}</h2>} */}

            <div className={`grid ${gridColsClass} ${isCompact ? 'gap-3' : 'gap-4'}`}>
                {cards.map((card, index) => {
                    const isSelected =
                        selectedCard !== undefined &&
                        selectedCard !== null &&
                        (selectedCard === card.id || selectedCard === card.title);
                    const isClickable = card.clickable !== false && Boolean(card.onClick || onCardClick);
                    const icon = resolveTelecallerStatIcon(card);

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
                            className={`stat-card rounded-2xl ${isCompact ? '!p-3.5' : ''} ${isSelected ? 'active' : ''} ${
                                isClickable ? 'cursor-pointer select-none hover:border-[#39854a]/60' : ''
                            } ${card.className || ''}`}
                        >
                            {isCompact ? (
                                <div className="min-w-0">
                                    <div className="flex min-h-[36px] items-start justify-between gap-2">
                                        <span className="stat-card-title min-w-0 !text-[13px] !leading-[18px]">
                                            {card.title}
                                        </span>
                                        <span className="shrink-0 text-[#39854a] [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
                                    </div>
                                    <div
                                        className={`stat-card-value mt-1.5 !text-[1.75rem] !leading-8 ${
                                            card.valueClassName || ''
                                        }`}
                                    >
                                        {card.value}
                                    </div>
                                    {card.subtitle && (
                                        <p className="stat-card-subtitle !mt-1 !text-[11.5px] !leading-4">
                                            {card.subtitle}
                                        </p>
                                    )}
                                </div>
                            ) : (
                                <div className="flex gap-4">
                                    <div className="min-w-0 flex-1">
                                        <span className="stat-card-title">{card.title}</span>
                                        <div className={`stat-card-value mt-1 ${card.valueClassName || ''}`}>
                                            {card.value}
                                        </div>
                                        {card.subtitle && (
                                            <p className="stat-card-subtitle mt-1">{card.subtitle}</p>
                                        )}
                                    </div>
                                    <div className="flex h-14 w-14 shrink-0 justify-center text-[#39854a] [&>svg]:h-8 [&>svg]:w-8">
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

export default TelecallerOverviewStatCards;
