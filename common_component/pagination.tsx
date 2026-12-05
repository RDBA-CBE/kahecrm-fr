import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Pagination = (props) => {
    const {
        activeNumber,
        totalPage,
        currentPages,
        pageSize = 10,
        infoLabel = 'results',
        showInfo = true,
        className = '',
        leftExtra = null,
    } = props;
    const totalPages = Math.ceil((totalPage || 0) / pageSize);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        setCurrentPage(currentPages || 1);
    }, [currentPages]);

    const handlePrevClick = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
            activeNumber(currentPage - 1);
        }
    };

    const handleNextClick = () => {
        if (currentPage < Math.max(totalPages, 1)) {
            setCurrentPage(currentPage + 1);
            activeNumber(currentPage + 1);
        }
    };

    const handlePageClick = (pageNumber) => {
        setCurrentPage(pageNumber);
        activeNumber(pageNumber);
    };

    const renderPageNumbers = () => {
        let pageNumbers = [];
        const pageBuffer = 1;
        const pages = Math.max(totalPages, 1);

        if (pages <= 5) {
            for (let i = 1; i <= pages; i++) {
                pageNumbers.push(i);
            }
        } else if (currentPage <= 3) {
            for (let i = 1; i <= 4; i++) {
                pageNumbers.push(i);
            }
            pageNumbers.push('...', pages);
        } else if (currentPage >= pages - 2) {
            pageNumbers.push(1, '...');
            for (let i = pages - 3; i <= pages; i++) {
                pageNumbers.push(i);
            }
        } else {
            pageNumbers.push(1, '...');
            for (let i = currentPage - pageBuffer; i <= currentPage + pageBuffer; i++) {
                pageNumbers.push(i);
            }
            pageNumbers.push('...', pages);
        }

        return pageNumbers;
    };

    const safeTotalPages = Math.max(totalPages, 1);
    const startRecord = totalPage === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const endRecord = Math.min(currentPage * pageSize, totalPage || 0);

    const btnBase =
        'inline-flex items-center justify-center gap-1 rounded-md border text-[12px] font-medium transition';
    const btnIdle =
        'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-[#121e32] dark:text-gray-300';
    const btnDisabled =
        'cursor-not-allowed border-gray-200 bg-white text-gray-400 opacity-70 dark:border-gray-700 dark:bg-[#121e32]';

    return (
        <div className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`}>
            <div className="flex flex-wrap items-center gap-3">
                {showInfo && (
                    <p className="m-0 whitespace-nowrap text-[13px] font-normal text-[#6b7280]">
                        Showing{' '}
                        <span className="font-bold text-[#111827]">
                            {startRecord}–{endRecord}
                        </span>{' '}
                        of <span className="font-bold text-[#111827]">{totalPage || 0}</span> {infoLabel}
                    </p>
                )}
                {leftExtra}
            </div>

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={handlePrevClick}
                    disabled={currentPage === 1}
                    className={`${btnBase} px-2.5 py-1.5 ${currentPage === 1 ? btnDisabled : btnIdle}`}
                >
                    <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>Prev</span>
                </button>

                {renderPageNumbers().map((pageNumber, index) => {
                    if (pageNumber === '...') {
                        return (
                            <span
                                key={`dots-${index}`}
                                className="inline-flex h-8 min-w-[2rem] items-center justify-center text-[12px] text-gray-400"
                            >
                                …
                            </span>
                        );
                    }

                    const isActive = pageNumber === currentPage;
                    return (
                        <button
                            key={index}
                            type="button"
                            onClick={() => handlePageClick(pageNumber)}
                            className={`${btnBase} h-8 min-w-[2rem] px-2 ${
                                isActive
                                    ? 'border-[#246B45] bg-[#246B45] font-semibold text-white'
                                    : btnIdle
                            }`}
                        >
                            {pageNumber}
                        </button>
                    );
                })}

                <button
                    type="button"
                    onClick={handleNextClick}
                    disabled={currentPage >= safeTotalPages}
                    className={`${btnBase} px-2.5 py-1.5 ${currentPage >= safeTotalPages ? btnDisabled : btnIdle}`}
                >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
            </div>
        </div>
    );
};

export default Pagination;
