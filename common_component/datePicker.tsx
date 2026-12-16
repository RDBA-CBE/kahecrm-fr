import React from 'react';
import DatePicker from 'react-datepicker';
import { Calendar } from 'lucide-react';
import 'react-datepicker/dist/react-datepicker.css';

const CustomeDatePicker = (props: any) => {
    const {
        value,
        onChange,
        title,
        name,
        required,
        className,
        error,
        placeholder,
        minDate,
        showTimeSelect = true,
        dateFormat,
        showCalendarIcon = false,
        isClearable,
        ...rest
    } = props;

    const CustomInput = ({ value: inputValue, onClick }: any) => (
        <div className="relative w-full">
            <input
                className={`w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-normal text-gray-800 placeholder:text-gray-400 focus:border-[#39854a] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white ${
                    showCalendarIcon ? 'pr-9' : ''
                } ${error ? 'border-red-500' : ''} ${className ?? ''}`}
                onClick={onClick}
                value={inputValue || ''}
                readOnly
                style={{ width: '100%' }}
                placeholder={placeholder ? placeholder : 'Follow Up Date'}
            />
            {showCalendarIcon && (
                <Calendar className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
            )}
        </div>
    );

    // Parse DD/MM/YYYY or DD-MM-YYYY, with an optional time
    const parseCustomDate = (dateString: string) => {
        if (!dateString) return null;

        const match = dateString.match(/^(\d{2})[/-](\d{2})[/-](\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
        if (match) {
            const [, day, month, year, hours = '0', minutes = '0', seconds = '0'] = match;
            return new Date(
                parseInt(year),
                parseInt(month) - 1, // Months are 0-indexed in JavaScript
                parseInt(day),
                parseInt(hours),
                parseInt(minutes),
                parseInt(seconds)
            );
        }
        
        // Try parsing as ISO format or let JavaScript handle it
        const parsedDate = new Date(dateString);
        return isNaN(parsedDate.getTime()) ? null : parsedDate;
    };

    const getValidDate = (date: any) => {
        if (!date) return null;
        
        if (typeof date === 'string') {
            return parseCustomDate(date);
        }
        
        if (date instanceof Date) {
            return isNaN(date.getTime()) ? null : date;
        }
        
        return null;
    };

    const handleChange = (date: Date | null) => {
        onChange(date || null);
    };

    return (
        <div className="w-full">
            {title && (
                <label className="field-label">
                    {title} {required && <span className="text-red-500">*</span>}
                </label>
            )}
            <div className="w-full [&_.react-datepicker-wrapper]:!w-full [&_.react-datepicker__input-container]:!w-full">
                <DatePicker
                    selected={getValidDate(value)}
                    onChange={handleChange}
                    showTimeSelect={showTimeSelect}
                    dateFormat={dateFormat || (showTimeSelect ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy')}
                    timeFormat="HH:mm"
                    timeIntervals={15}
                    timeCaption="Time"
                    name={name}
                    isClearable={isClearable !== undefined ? isClearable : !showCalendarIcon}
                    shouldCloseOnSelect
                    customInput={<CustomInput />}
                    required={required}
                    minDate={minDate || null}
                    popperClassName="!z-[9999]"
                    portalId="root-portal"
                    popperProps={{ strategy: 'fixed' }}
                    wrapperClassName="!w-full"
                    {...rest}
                />
                {error && (
                    <p className="mt-1.5 text-xs text-red-600" id={`${name}-error`}>
                        {error}
                    </p>
                )}
            </div>
        </div>
    );
};

export default CustomeDatePicker;