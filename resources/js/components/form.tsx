import type { InputHTMLAttributes } from 'react';

import { FieldError } from './auth';

interface FormFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
    id: string;
    label: string;
    hint?: string;
    error?: string;
}

export function FormField({ id, label, hint, error, className, ...inputProps }: FormFieldProps) {
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = errorId ?? hintId;

    return (
        <div>
            <label htmlFor={id} className="mb-2 block text-[15px] font-semibold text-[#25332C]">
                {label}
            </label>
            <input
                id={id}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
                className={`h-12 w-full rounded-lg border-2 border-[#C7CEC8] bg-white px-3.5 text-[16px] text-[#17251F] placeholder-[#6B7A72] transition-colors outline-none focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15 aria-[invalid=true]:border-[#D92D20] aria-[invalid=true]:focus:border-[#D92D20] aria-[invalid=true]:focus:ring-[#D92D20]/15 ${className ?? ''}`}
                {...inputProps}
            />
            {error ? (
                <FieldError id={errorId as string}>{error}</FieldError>
            ) : (
                hint && (
                    <p id={hintId} className="mt-2 text-[14px] leading-relaxed text-[#5D6B63]">
                        {hint}
                    </p>
                )
            )}
        </div>
    );
}

export const primaryActionClass =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#14603F] px-5 text-[16px] font-semibold text-white transition-colors hover:bg-[#0E4A30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60';

export const secondaryActionClass =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[#C9D1C8] bg-white px-4 text-[15px] font-semibold text-[#25332C] transition-colors hover:border-[#14603F] hover:text-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60';
