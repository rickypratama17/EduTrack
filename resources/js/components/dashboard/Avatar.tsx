import { initials } from '../../lib/format';

export function Avatar({ name, className = 'h-9 w-9 text-[13px]' }: { name: string; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={`flex shrink-0 items-center justify-center rounded-full bg-[#E7F0EA] font-semibold text-[#14603F] ${className}`}
        >
            {initials(name)}
        </span>
    );
}
