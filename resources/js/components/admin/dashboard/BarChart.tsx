import type { ChartBar } from '../../../types/admin_dashboard';

interface BarChartProps {
    data: ChartBar[];
    format?: (value: number) => string;
    emptyLabel: string;
}

/** A compact CSS bar chart: the dashboards only need trends, not an entire chart library. */
export function BarChart({ data, format = String, emptyLabel }: BarChartProps) {
    const max = Math.max(...data.map((bar) => bar.value), 0);

    if (max === 0) {
        return <p className="px-5 py-10 text-center text-[15px] text-[#5D6B63]">{emptyLabel}</p>;
    }

    return (
        <div className="px-5 py-5">
            <div className="flex h-32 items-end gap-1" role="list" aria-label="Grafik harian">
                {data.map((bar, index) => {
                    const height = bar.value === 0 ? 0 : Math.max((bar.value / max) * 100, 4);
                    const showLabel = index === 0 || index === data.length - 1 || index % 4 === 0;

                    return (
                        <div
                            key={bar.label}
                            role="listitem"
                            className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                        >
                            <span className="sr-only">
                                {bar.label}: {format(bar.value)}
                            </span>
                            <div className="flex h-28 w-full items-end">
                                <div
                                    title={`${bar.label}: ${format(bar.value)}`}
                                    className="w-full rounded-t bg-[#14603F]"
                                    style={{ height: `${height}%` }}
                                />
                            </div>
                            <span className="h-4 text-[11px] leading-none text-[#6B7A72] tabular-nums">
                                {showLabel ? bar.label : ''}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
