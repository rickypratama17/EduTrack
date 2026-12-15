import { Link } from '@inertiajs/react';

import type { AdminDashboardStat } from '../../../types/admin_dashboard';

interface StatCardsProps {
    stats: AdminDashboardStat;
}

export function StatCards({ stats }: StatCardsProps) {
    const cards = [
        {
            label: 'Guru terdaftar',
            value: formatNumber(stats.teachers),
            hint: `${stats.pending} menunggu persetujuan`,
            tone: 'default' as const,
        },
        {
            label: 'Perlu ditinjau',
            value: formatNumber(stats.pending),
            hint: stats.pending > 0 ? 'Pendaftaran guru baru' : 'Tidak ada antrean',
            tone: stats.pending > 0 ? ('attention' as const) : ('default' as const),
            href: '/admin/pengguna',
        },
        {
            label: 'Pendapatan bulan ini',
            value: formatRupiah(stats.revenueMonth),
            hint: 'Aktivasi akun guru',
            tone: 'default' as const,
        },
        {
            label: 'Guru aktif 30 hari',
            value: formatNumber(stats.activeTeachers),
            hint: 'Pernah masuk dalam 30 hari',
            tone: 'default' as const,
        },
        {
            label: 'Penyimpanan',
            value: formatBytes(stats.storageBytes),
            hint: `${stats.storagePercent}% dari ${formatBytes(stats.storageLimitBytes)}`,
            tone: stats.storagePercent >= 80 ? ('attention' as const) : ('default' as const),
        },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {cards.map((card) => {
                const attention = card.tone === 'attention';
                const content = (
                    <>
                        <p className="text-[14px] leading-snug font-medium text-[#5D6B63]">{card.label}</p>
                        <p
                            className={`mt-2 text-[28px] leading-none font-semibold tabular-nums ${
                                attention ? 'text-[#8A5A00]' : 'text-[#17251F]'
                            }`}
                        >
                            {card.value}
                        </p>
                        <p className="mt-2 text-[13px] leading-snug text-[#6B7A72]">{card.hint}</p>
                    </>
                );

                return card.href ? (
                    <Link
                        key={card.label}
                        href={card.href}
                        className="rounded-xl border border-[#E3E6DF] bg-white p-4 transition-colors hover:border-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        {content}
                    </Link>
                ) : (
                    <article key={card.label} className="rounded-xl border border-[#E3E6DF] bg-white p-4">
                        {content}
                    </article>
                );
            })}
        </div>
    );
}

export function formatNumber(value: number): string {
    return new Intl.NumberFormat('id-ID').format(value);
}

export function formatRupiah(value: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value);
}

export function formatBytes(bytes: number): string {
    if (bytes <= 0) {
        return '0 MB';
    }

    const megabytes = bytes / (1024 * 1024);

    return megabytes >= 1024
        ? `${(megabytes / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} GB`
        : `${megabytes.toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`;
}
