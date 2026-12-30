import React from 'react';

const TextArea = (props: any) => {
    const {
        value,
        onChange,
        placeholder,
        title,
        name,
        required,
        className,
        error,
        rows = 4,
        height = 'auto',
        ...rest
    } = props;

    return (
        <div className="w-full">
            {title && (
                <label className="field-label">
                    {title} {required && <span className="text-red-500">*</span>}
                </label>
            )}
            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                name={name}
                rows={rows}
                required={required}
                style={{ height }}
                className={`w-full rounded-md border border-gray-200 bg-white p-2.5 text-[13px] font-normal text-gray-800 placeholder:text-gray-400 focus:border-[#39854a] focus:outline-none disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-65 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500 dark:disabled:bg-gray-700/60 ${
                    error ? 'border-red-500 focus:border-red-500' : ''
                } ${className ?? ''}`}
                {...rest}
            />
            {error && (
                <p className="mt-1.5 text-xs text-red-600" id={`${name}-error`}>
                    {error}
                </p>
            )}
        </div>
    );
};

export default TextArea;
