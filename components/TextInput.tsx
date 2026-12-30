import React from 'react';

const TextInput = (props: any) => {
    const {
        value,
        onChange,
        placeholder,
        type,
        title,
        name,
        required,
        className,
        error,
        bgColor,
        icon,
        iconRight,
        ...rest
    } = props;

    const hasLeftIcon = Boolean(icon);
    const hasRightIcon = Boolean(iconRight);

    return (
        <div className="w-full">
            {title && (
                <label className="field-label">
                    {title} {required && <span className="text-red-500">*</span>}
                </label>
            )}
            <div className="relative w-full">
                {hasLeftIcon && (
                    <span className="pointer-events-none absolute left-3 top-1/2 z-[1] flex h-4 w-4 -translate-y-1/2 items-center justify-center text-gray-400 [&>svg]:h-4 [&>svg]:w-4">
                        {icon}
                    </span>
                )}
                <input
                    type={type || 'text'}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    name={name}
                    required={required}
                    style={bgColor ? { backgroundColor: bgColor } : undefined}
                    className={`w-full rounded-md border border-gray-200 bg-white text-[13px] font-medium text-gray-800 placeholder:font-normal placeholder:text-gray-400 focus:border-[#246B45] focus:outline-none focus:ring-1 focus:ring-[#246B45] disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-65 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-500 dark:disabled:bg-gray-700/60 ${
                        hasLeftIcon ? 'py-[0.55rem] pl-9 pr-3' : 'p-2.5'
                    } ${hasRightIcon ? 'pr-9' : ''} ${
                        error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''
                    } ${className ?? ''}`}
                    {...rest}
                />
                {hasRightIcon && (
                    <span className="absolute right-3 top-1/2 z-[1] flex -translate-y-1/2 items-center justify-center text-gray-400">
                        {iconRight}
                    </span>
                )}
            </div>
            {error && (
                <p className="mt-1.5 text-xs text-red-600" id={`${name}-error`}>
                    {error}
                </p>
            )}
        </div>
    );
};

export default TextInput;
