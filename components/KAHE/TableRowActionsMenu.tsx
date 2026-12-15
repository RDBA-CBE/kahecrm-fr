import React from 'react';
import ReactDOM from 'react-dom';

export type RowMenuPosition = {
    top: number;
    left: number;
    openUp: boolean;
};

/** Measure trigger button and pick drop-down vs drop-up so last rows stay visible. */
export const getTableRowMenuPosition = (
    anchor: HTMLElement,
    menuWidth = 176,
    menuHeight = 180
): RowMenuPosition => {
    const rect = anchor.getBoundingClientRect();
    const openUp = rect.bottom + menuHeight > window.innerHeight - 12;
    return {
        top: openUp ? rect.top - 6 : rect.bottom + 6,
        left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
        openUp,
    };
};

type TableRowActionsMenuProps = {
    open: boolean;
    position: RowMenuPosition | null;
    onClose: () => void;
    children: React.ReactNode;
    /** Menu width in px (used for positioning alignment). */
    width?: number;
    className?: string;
};

/**
 * Portal-based DataTable row ⋮ menu — escapes overflow:hidden on table wrappers
 * so the last-row dropdown is never clipped by the footer.
 */
const TableRowActionsMenu: React.FC<TableRowActionsMenuProps> = ({
    open,
    position,
    onClose,
    children,
    width = 176,
    className = '',
}) => {
    if (!open || !position || typeof window === 'undefined' || typeof document === 'undefined') {
        return null;
    }

    return ReactDOM.createPortal(
        <>
            <button
                type="button"
                className="fixed inset-0 z-[90] cursor-default"
                aria-label="Close row menu"
                onClick={onClose}
            />
            <div
                className={`row-actions-menu row-actions-menu--portal ${className}`.trim()}
                style={{
                    position: 'fixed',
                    top: position.openUp ? undefined : position.top,
                    bottom: position.openUp ? window.innerHeight - position.top : undefined,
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
