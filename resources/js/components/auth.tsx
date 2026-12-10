import { Head, Link } from '@inertiajs/react';
import { type ReactNode, useState } from 'react';

interface AuthLayoutProps {
    title: string;
    heading: string;
    description: string;
    children: ReactNode;
    footer?: ReactNode;
}

export function AuthLayout({ title, heading, description, children, footer }: AuthLayoutProps) {
    return (
        <>
            <Head title={title} />

            <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F4EF] px-4 py-10 text-[#1E2A24] sm:px-6">
                <div className="w-full max-w-[440px]">
                    <header className="mb-6 flex items-center gap-3">
                        <span
                            aria-hidden="true"
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#14603F] text-white"
                        >
                            <BookIcon />
                        </span>
                        <div>
                            <p className="text-[20px] leading-tight font-bold text-[#14603F]">Jejak Belajar</p>
                            <p className="text-[15px] text-[#4B5B53]">Sistem manajemen data siswa</p>
                        </div>
                    </header>

                    <main className="rounded-2xl border border-[#D8DDD6] bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.06),0_16px_40px_-24px_rgba(16,24,40,0.28)] sm:p-8">
                        <h1 className="text-[28px] leading-tight font-bold text-[#17251F]">{heading}</h1>
                        <p className="mt-2 text-[16px] leading-relaxed text-[#4B5B53]">{description}</p>

                        {children}
                    </main>

                    {footer && (
                        <div className="mt-6 text-center text-[14px] leading-relaxed text-[#4B5B53]">{footer}</div>
                    )}
                </div>
            </div>
        </>
    );
}

interface TextFieldProps {
    id: string;
    name: string;
    label: string;
    type?: string;
    autoComplete?: string;
    placeholder?: string;
    autoFocus?: boolean;
    required?: boolean;
    revealable?: boolean;
    error?: string;
}

export function TextField({
    id,
    name,
    label,
    type = 'text',
    autoComplete,
    placeholder,
    autoFocus,
    required,
    revealable = false,
    error,
}: TextFieldProps) {
    const [revealed, setRevealed] = useState(false);
    const inputType = revealable ? (revealed ? 'text' : 'password') : type;

    return (
        <div>
            <label htmlFor={id} className="mb-2 block text-[15px] font-semibold text-[#25332C]">
                {label}
            </label>
            <div className={revealable ? 'relative' : undefined}>
                <input
                    id={id}
                    name={name}
                    type={inputType}
                    autoComplete={autoComplete}
                    autoFocus={autoFocus}
                    required={required}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    placeholder={placeholder}
                    className={`h-12 w-full rounded-lg border-2 border-[#C7CEC8] bg-white px-3.5 text-[16px] text-[#17251F] placeholder-[#6B7A72] transition-colors outline-none focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15 aria-[invalid=true]:border-[#D92D20] aria-[invalid=true]:focus:border-[#D92D20] aria-[invalid=true]:focus:ring-[#D92D20]/15${revealable ? ' pr-32' : ''}`}
                />
                {revealable && (
                    <button
                        type="button"
                        onClick={() => setRevealed((visible) => !visible)}
                        aria-controls={id}
                        className="absolute inset-y-0 right-0 my-1 mr-1 h-10 rounded-md px-3 text-[15px] font-semibold text-[#14603F] hover:bg-[#E7F0EA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        {revealed ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                )}
            </div>
            {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
        </div>
    );
}

export function FieldError({ id, children }: { id: string; children: ReactNode }) {
    return (
        <p id={id} role="alert" className="mt-2 flex items-start gap-2 text-[15px] font-medium text-[#B42318]">
            <span aria-hidden="true" className="mt-0.5 shrink-0">
                <AlertIcon />
            </span>
            <span>{children}</span>
        </p>
    );
}

export function AuthDivider() {
    return (
        <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[#D8DDD6]" />
            <span className="text-[15px] font-medium text-[#4B5B53]">atau</span>
            <span className="h-px flex-1 bg-[#D8DDD6]" />
        </div>
    );
}

export function GoogleLink({ href, label }: { href: string; label: string }) {
    return (
        <Link
            href={href}
            className="flex h-12 w-full items-center justify-center gap-3 rounded-lg border-2 border-[#C7CEC8] bg-white px-4 text-[16px] font-semibold text-[#25332C] transition-colors hover:border-[#9AA79F] hover:bg-[#F6F8F6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
        >
            <GoogleIcon />
            {label}
        </Link>
    );
}

export const primaryButtonClass =
    'h-12 w-full rounded-lg bg-[#14603F] px-4 text-[16px] font-semibold text-white transition-colors hover:bg-[#0E4A30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60';

export const inlineLinkClass =
    'font-semibold text-[#14603F] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]';

function AlertIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="8.25" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 6v4.75" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            <circle cx="10" cy="14" r="1" fill="currentColor" />
        </svg>
    );
}

function BookIcon() {
    return (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
                d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
            />
            <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M9 7.5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    );
}

function GoogleIcon() {
    return (
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path
                fill="#4285F4"
                d="M19.6 10.23c0-.68-.06-1.34-.18-1.96H10v3.7h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.9-1.75 2.98-4.33 2.98-7.26Z"
            />
            <path
                fill="#34A853"
                d="M10 20c2.7 0 4.96-.9 6.62-2.42l-3.24-2.51c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H1.06v2.6A10 10 0 0 0 10 20Z"
            />
            <path fill="#FBBC05" d="M4.41 11.91a6 6 0 0 1 0-3.82v-2.6H1.06a10 10 0 0 0 0 9.02l3.35-2.6Z" />
            <path
                fill="#EA4335"
                d="M10 3.97c1.47 0 2.79.5 3.82 1.5l2.87-2.87A9.6 9.6 0 0 0 10 0 10 10 0 0 0 1.06 5.49l3.35 2.6C5.2 5.73 7.4 3.97 10 3.97Z"
            />
        </svg>
    );
}
