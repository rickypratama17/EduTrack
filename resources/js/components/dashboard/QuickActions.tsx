import { Link } from '@inertiajs/react';

import type { QuickAction } from '../../types/dashboard';
import { CalendarPlusIcon, ChevronRightIcon, ClipboardCheckIcon, UploadIcon, UserPlusIcon } from '../icons';

const icons = {
    student: UserPlusIcon,
    photo: UploadIcon,
    activity: CalendarPlusIcon,
    grade: ClipboardCheckIcon,
};

export function QuickActions({ actions }: { actions: QuickAction[] }) {
    return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {actions.map((action) => {
                const Icon = icons[action.icon];

                return (
                    <Link
                        key={action.label}
                        href={action.href}
                        className={`group flex min-h-[72px] items-center gap-3 rounded-xl border px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] ${
                            action.primary
                                ? 'border-[#14603F] bg-[#14603F] text-white hover:bg-[#0E4A30]'
                                : 'border-[#D9DDD5] bg-white text-[#17251F] hover:border-[#B9C3B7] hover:bg-[#FBF9F4]'
                        }`}
                    >
                        <Icon className={`h-5 w-5 shrink-0 ${action.primary ? 'text-white' : 'text-[#5D6B63]'}`} />
                        <span className="min-w-0 flex-1">
                            <span className="block text-[16px] leading-tight font-semibold">{action.label}</span>
                            <span
                                className={`mt-1 block text-[13px] leading-snug ${
                                    action.primary ? 'text-white/80' : 'text-[#5D6B63]'
                                }`}
                            >
                                {action.description}
                            </span>
                        </span>
                        <ChevronRightIcon
                            className={`h-5 w-5 shrink-0 ${action.primary ? 'text-white/70' : 'text-[#8A968E]'}`}
                        />
                    </Link>
                );
            })}
        </div>
    );
}
