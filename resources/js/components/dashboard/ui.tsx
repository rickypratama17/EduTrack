import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type { BannerTone, ScheduleStatus, SharedProps } from '../../types/dashboard';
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

const bannerStyles: Record<BannerTone, { className: string; role: 'alert' | 'status'; Icon: typeof CheckCircleIcon }> =
    {
        success: {
            className: 'border-[#B7D7C5] bg-[#EAF4EE] text-[#14603F]',
            role: 'status',
            Icon: CheckCircleIcon,
        },
        error: {
            className: 'border-[#F2C6C2] bg-[#FDF3F2] text-[#B42318]',
            role: 'alert',
            Icon: AlertTriangleIcon,
        },
        warning: {
            className: 'border-[#F1D9A6] bg-[#FDF6E7] text-[#8A5A00]',
            role: 'status',
            Icon: AlertTriangleIcon,
        },
        info: {
            className: 'border-[#D8DDD6] bg-[#FBF9F4] text-[#25332C]',
            role: 'status',
            Icon: ClockIcon,
        },
    };

function inferBannerTone(children: ReactNode): BannerTone {
    if (typeof children !== 'string') {
        return 'success';
    }
    const text = children.toLowerCase();
    if (/\b(gagal|ditolak|dibatalkan|kesalahan|error|tidak bisa|couldn't)\b/.test(text)) {
        return 'error';
    }
    if (/\b(menunggu|kedaluwarsa|belum ada|peringatan)\b/.test(text)) {
        return 'warning';
    }
    return 'success';
}

export function StatusBanner({ children, tone }: { children: ReactNode; tone?: BannerTone }) {
    const sharedTone = usePage<SharedProps>().props.statusTone ?? undefined;
    const resolvedTone = tone ?? sharedTone ?? inferBannerTone(children);
    const { className, role, Icon } = bannerStyles[resolvedTone];

    return (
        <div
            role={role}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-[15px] leading-relaxed font-medium ${className}`}
        >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" />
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
