import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { ScheduleStatus } from '../../types/dashboard';
import { AlertTriangleIcon, CheckCircleIcon, ClockIcon } from '../icons';

interface SectionCardProps {
    title: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}

export function SectionCard({ title, description, action, children, className = '' }: SectionCardProps) {
    return (
        <section className={`rounded-xl border border-[#E3E6DF] bg-white ${className}`}>
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EDEFEA] px-5 py-4">
                <div className="min-w-0">
                    <h2 className="text-[18px] leading-tight font-semibold text-[#17251F]">{title}</h2>
                    {description && <p className="mt-1 text-[14px] leading-relaxed text-[#5D6B63]">{description}</p>}
                </div>
                {action}
            </header>
            {children}
        </section>
    );
}

interface ActionLinkProps {
    href: string;
    children: ReactNode;
    variant?: 'primary' | 'secondary' | 'quiet';
    className?: string;
}

export function ActionLink({ href, children, variant = 'secondary', className = '' }: ActionLinkProps) {
    const variants = {
        primary: 'bg-[#14603F] text-white hover:bg-[#0E4A30] focus-visible:outline-[#14603F]',
        secondary:
            'border border-[#C9D1C8] bg-white text-[#14603F] hover:border-[#14603F] hover:bg-[#F4F7F3] focus-visible:outline-[#14603F]',
        quiet: 'text-[#14603F] hover:bg-[#E7F0EA] focus-visible:outline-[#14603F]',
    };

    return (
        <Link
            href={href}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${variants[variant]} ${className}`}
        >
            {children}
        </Link>
    );
}

export function StatusBanner({ children }: { children: ReactNode }) {
    return (
        <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-[#B7D7C5] bg-[#EAF4EE] px-4 py-3 text-[15px] leading-relaxed font-medium text-[#14603F]"
        >
            <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{children}</span>
        </div>
    );
}

export function StatusText({ status }: { status: ScheduleStatus }) {
    if (status === 'needs_grading') {
        return (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#8A5A00]">
                <AlertTriangleIcon className="h-4 w-4" />
                Belum dinilai
            </span>
        );
    }

    if (status === 'graded') {
        return (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#14603F]">
                <CheckCircleIcon className="h-4 w-4" />
                Sudah dinilai
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1.5 font-medium text-[#5D6B63]">
            <ClockIcon className="h-4 w-4" />
            Akan datang
        </span>
    );
}
