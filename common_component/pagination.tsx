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
    const isPrevDisabled = currentPage === 1;
    const isNextDisabled = currentPage >= safeTotalPages;

    return (
        <div className={`pagination ${className}`.trim()}>
            <div className="pagination__left">
                {showInfo && (
                    <p className="pagination__info">
                        Showing <span className="pagination__count">{startRecord}–{endRecord}</span> of{' '}
                        <span className="pagination__count">{totalPage || 0}</span> {infoLabel}
                    </p>
                )}
                {leftExtra}
            </div>

            <div className="pagination__nav">
                <button
                    type="button"
                    onClick={handlePrevClick}
                    disabled={isPrevDisabled}
                    className="pagination__btn"
                >
                    <ChevronLeft strokeWidth={2} />
                    <span>Prev</span>
                </button>

                {renderPageNumbers().map((pageNumber, index) => {
                    if (pageNumber === '...') {
                        return (
                            <span key={`dots-${index}`} className="pagination__ellipsis">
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
                            className={`pagination-box${isActive ? ' active' : ''}`}
                            aria-current={isActive ? 'page' : undefined}
                        >
                            {pageNumber}
                        </button>
                    );
                })}

                <button
                    type="button"
                    onClick={handleNextClick}
                    disabled={isNextDisabled}
                    className="pagination__btn"
                >
                    <span>Next</span>
                    <ChevronRight strokeWidth={2} />
                </button>
            </div>
        </div>
    );
};

export default Pagination;
