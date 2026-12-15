import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

import type {
    AdminDashboardStat,
    HealthStats,
    PaidWithoutAccess,
    PaymentAttention,
    PendingApproval,
} from '../../../types/admin_dashboard';
import { AlertTriangleIcon, CheckCircleIcon } from '../../icons';

interface AttentionPanelProps {
    pendingUsers: PendingApproval[];
    payments: PaymentAttention;
    health: HealthStats;
    stats: AdminDashboardStat;
}

export function AttentionPanel({ pendingUsers, payments, health, stats }: AttentionPanelProps) {
    const storageWarning = stats.storagePercent >= 80;
    const nothingToDo =
        stats.pending === 0 &&
        payments.stalePending === 0 &&
        payments.paidWithoutAccess === 0 &&
        health.failedJobs === 0 &&
        !storageWarning;

    if (nothingToDo) {
        return (
            <section className="rounded-xl border border-[#B7D7C5] bg-[#EAF4EE] px-5 py-4">
                <p className="flex items-center gap-2 text-[15px] font-semibold text-[#14603F]">
                    <CheckCircleIcon className="h-5 w-5" />
                    Tidak ada yang perlu ditindaklanjuti
                </p>
                <p className="mt-1 text-[14px] text-[#3F5A4B]">
                    Pendaftaran, pembayaran, antrean pekerjaan, dan penyimpanan dalam keadaan baik.
                </p>
            </section>
        );
    }

    return (
        <section className="overflow-hidden rounded-xl border border-[#F1D9A6] bg-[#FDF6E7]">
            <header className="px-5 py-4">
                <h2 className="flex items-center gap-2 text-[18px] font-semibold text-[#8A5A00]">
                    <AlertTriangleIcon className="h-5 w-5" />
                    Perlu tindakan
                </h2>
            </header>

            <ul className="divide-y divide-[#F2E3C4] border-t border-[#F1D9A6]">
                {stats.pending > 0 && (
                    <AttentionRow
                        title={`${stats.pending} pendaftaran menunggu persetujuan`}
                        href="/admin/pengguna"
                        action="Tinjau"
                    >
                        {pendingUsers.length > 0 && (
                            <ul className="mt-2 space-y-1.5">
                                {pendingUsers.map((user) => (
                                    <li key={user.id} className="text-[14px] text-[#5C4A22]">
                                        <span className="font-semibold text-[#3F3A2A]">{user.name}</span> · {user.email}
                                        <span className="text-[#8A7450]">
                                            {' '}
                                            · menunggu {formatWaiting(user.waitingHours)}
                                            {user.viaGoogle ? ' · via Google' : ''}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </AttentionRow>
                )}

                {(payments.stalePending > 0 || payments.failed > 0 || payments.expired > 0) && (
                    <AttentionRow title="Pembayaran bermasalah" action="Lihat transaksi" href="#transaksi">
                        <p className="mt-1 text-[14px] text-[#5C4A22]">
                            {payments.stalePending} menunggu lebih dari {payments.staleHours} jam · {payments.failed}{' '}
                            gagal · {payments.expired} kedaluwarsa
                        </p>
                    </AttentionRow>
                )}

                {payments.paidWithoutAccess > 0 && (
                    <AttentionRow title={`${payments.paidWithoutAccess} pembayaran lunas tetapi akun belum aktif`}>
                        <ul className="mt-2 space-y-1.5">
                            {payments.users.map((payment) => (
                                <PaidUser key={payment.orderId} payment={payment} />
                            ))}
                        </ul>
                    </AttentionRow>
                )}

                {health.failedJobs > 0 && (
                    <AttentionRow title={`${health.failedJobs} pekerjaan latar gagal`}>
                        <p className="mt-1 text-[14px] text-[#5C4A22]">
                            Periksa tabel failed_jobs lalu jalankan ulang setelah penyebabnya diperbaiki.
                        </p>
                    </AttentionRow>
                )}

                {storageWarning && (
                    <AttentionRow title="Penyimpanan hampir penuh">
                        <p className="mt-1 text-[14px] text-[#5C4A22]">
                            {formatStorage(stats)} terpakai ({stats.storagePercent}%).{' '}
                            {health.storageMode === 'local'
                                ? 'Unggahan saat ini disimpan di disk lokal, bukan R2.'
                                : 'Naikkan batas penyimpanan atau bersihkan foto lama.'}
                        </p>
                    </AttentionRow>
                )}
            </ul>
        </section>
    );
}

function AttentionRow({
    title,
    action,
    href,
    children,
}: {
    title: string;
    action?: string;
    href?: string;
    children?: ReactNode;
}) {
    return (
        <li className="px-5 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[15px] font-semibold text-[#5C4A22]">{title}</p>
                {action && href && (
                    <Link
                        href={href}
                        className="text-[14px] font-semibold text-[#8A5A00] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8A5A00]"
                    >
                        {action}
                    </Link>
                )}
            </div>
            {children}
        </li>
    );
}

function PaidUser({ payment }: { payment: PaidWithoutAccess }) {
    return (
        <li className="text-[14px] text-[#5C4A22]">
            <span className="font-semibold text-[#3F3A2A]">{payment.name}</span> · {payment.orderId}
            {payment.paidAt && <span className="text-[#8A7450]"> · lunas {payment.paidAt}</span>}
        </li>
    );
}

function formatWaiting(hours: number): string {
    if (hours < 1) {
        return 'kurang dari 1 jam';
    }

    if (hours < 24) {
        return `${hours} jam`;
    }

    const days = Math.floor(hours / 24);

    return `${days} hari`;
}

function formatStorage(stats: AdminDashboardStat): string {
    const used = stats.storageBytes / (1024 * 1024);
    const limit = stats.storageLimitBytes / (1024 * 1024);

    return `${used.toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB dari ${limit.toLocaleString('id-ID', {
        maximumFractionDigits: 0,
    })} MB`;
}
