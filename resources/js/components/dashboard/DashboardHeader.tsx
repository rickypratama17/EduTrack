import { formatLongDate, greetingFor } from '../../lib/format';

interface DashboardHeaderProps {
    name: string;
    className: string;
    studentCount: number;
}

export function DashboardHeader({ name, className, studentCount }: DashboardHeaderProps) {
    const now = new Date();

    return (
        <header>
            <p className="text-[15px] font-medium text-[#5D6B63]">{formatLongDate(now)}</p>
            <h1 className="mt-1 text-[26px] leading-tight font-semibold text-[#17251F] sm:text-[30px]">
                {greetingFor(now)}, {name}
            </h1>
            <p className="mt-2 text-[16px] leading-relaxed text-[#4B5B53]">
                Anda mengampu{' '}
                <span className="relative inline-block font-semibold whitespace-nowrap text-[#14603F]">
                    {className}
                    <svg
                        aria-hidden="true"
                        className="absolute -bottom-1 left-0 h-2 w-full text-[#8FBFA6]"
                        viewBox="0 0 120 8"
                        preserveAspectRatio="none"
                        fill="none"
                    >
                        <path
                            d="M2 5.5C22 2.5 48 2 72 4.5c16 1.6 30 1.4 46-1"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                        />
                    </svg>
                </span>{' '}
                · {studentCount} siswa
            </p>
        </header>
    );
}
