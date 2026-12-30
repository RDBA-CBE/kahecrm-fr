import React, { useLayoutEffect, useRef } from 'react';
import ReactDOM from 'react-dom';

export type RowMenuPosition = {
    /** Initial top — refined after menu mounts with real height */
    top: number;
    left: number;
    anchorTop: number;
    anchorBottom: number;
    anchorRight: number;
};

const MENU_GAP = 4;
const ESTIMATED_MENU_HEIGHT = 168;

/** Place menu just below the ⋮ button (or just above if not enough space below). */
export const getTableRowMenuPosition = (
    anchor: HTMLElement,
    menuWidth = 192,
    _menuHeight = ESTIMATED_MENU_HEIGHT
): RowMenuPosition => {
    const rect = anchor.getBoundingClientRect();
    const estimatedHeight = _menuHeight || ESTIMATED_MENU_HEIGHT;
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const top = openUp
        ? Math.max(8, rect.top - estimatedHeight - MENU_GAP)
        : rect.bottom + MENU_GAP;

    const left = Math.max(
        8,
        Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)
    );

    return {
        top,
        left,
        anchorTop: rect.top,
        anchorBottom: rect.bottom,
        anchorRight: rect.right,
    };
};

const fitMenuToAnchor = (
    menuEl: HTMLElement,
    position: RowMenuPosition,
    menuWidth: number
) => {
    const h = menuEl.offsetHeight || ESTIMATED_MENU_HEIGHT;
    const w = menuEl.offsetWidth || menuWidth;
    const spaceBelow = window.innerHeight - position.anchorBottom - 8;
    const spaceAbove = position.anchorTop - 8;
    const openUp = spaceBelow < h && spaceAbove >= spaceBelow;

    let top = openUp
        ? position.anchorTop - h - MENU_GAP
        : position.anchorBottom + MENU_GAP;

    // Keep fully on-screen without creating a large dead gap from the button
    if (top < 8) top = 8;
    if (top + h > window.innerHeight - 8) {
        top = Math.max(8, window.innerHeight - h - 8);
    }

    // If clamped so far that gap to button exceeds ~12px the wrong way, prefer flip
    if (!openUp && top + 12 < position.anchorBottom) {
        const flipped = position.anchorTop - h - MENU_GAP;
        if (flipped >= 8) top = flipped;
    }
    if (openUp && top > position.anchorTop + 12) {
        const flipped = position.anchorBottom + MENU_GAP;
        if (flipped + h <= window.innerHeight - 8) top = flipped;
    }

    const left = Math.max(
        8,
        Math.min(position.anchorRight - w, window.innerWidth - w - 8)
    );

    menuEl.style.top = `${top}px`;
    menuEl.style.left = `${left}px`;
};

type TableRowActionsMenuProps = {
    open: boolean;
    position: RowMenuPosition | null;
    onClose: () => void;
    children: React.ReactNode;
    width?: number;
    className?: string;
};

/**
 * Portal menu fixed to the viewport, anchored tightly to the ⋮ button.
 */
const TableRowActionsMenu: React.FC<TableRowActionsMenuProps> = ({
    open,
    position,
    onClose,
    children,
    width = 192,
    className = '',
}) => {
    const menuRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        if (!open || !position || !menuRef.current) return;
        fitMenuToAnchor(menuRef.current, position, width);
    }, [open, position, width, children]);

    React.useEffect(() => {
        if (!open || typeof window === 'undefined') return;
        const handleScroll = (event: Event) => {
            if (menuRef.current && event.target instanceof Node && menuRef.current.contains(event.target)) {
                return;
            }
            onClose();
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('scroll', handleScroll, true);
        window.addEventListener('resize', onClose);
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', onClose);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open || !position || typeof window === 'undefined' || typeof document === 'undefined') {
        return null;
    }

    return ReactDOM.createPortal(
        <>
            <button
                type="button"
                className="fixed inset-0 z-[90] cursor-default bg-transparent"
                aria-label="Close row menu"
                onClick={onClose}
                onWheel={onClose}
                onTouchMove={onClose}
            />
            <div
                ref={menuRef}
                role="menu"
                className={`overflow-hidden rounded-lg border border-[#e5e7eb] bg-white py-1 shadow-[0_10px_30px_rgba(15,23,42,0.12)] dark:border-[#26332c] dark:bg-[#0e1726] ${className}`.trim()}
                style={{
                    position: 'fixed',
                    top: position.top,
                    left: position.left,
                    width,
                    zIndex: 100,
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {children}
            </div>
        </>,
        document.body
    );
};

export default TableRowActionsMenu;
