import type { DashboardStat } from '../../types/dashboard';
import { AlertTriangleIcon } from '../icons';

export function StatCard({ stat }: { stat: DashboardStat }) {
    const attention = stat.tone === 'attention';

    return (
        <article className="rounded-xl border border-[#E3E6DF] bg-white p-5">
            <p className="text-[15px] leading-snug font-medium text-[#5D6B63]">{stat.label}</p>
            <p
                className={`mt-2 text-[34px] leading-none font-semibold tabular-nums ${
                    attention ? 'text-[#8A5A00]' : 'text-[#17251F]'
                }`}
            >
                {stat.value}
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[14px] leading-snug text-[#6B7A72]">
                {attention && <AlertTriangleIcon className="h-4 w-4 shrink-0 text-[#8A5A00]" />}
                {stat.hint}
            </p>
        </article>
    );
}

export function StatGrid({ stats }: { stats: DashboardStat[] }) {
    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((stat) => (
                <StatCard key={stat.label} stat={stat} />
            ))}
        </div>
    );
}
