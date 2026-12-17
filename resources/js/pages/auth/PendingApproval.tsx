import { Form, usePage } from '@inertiajs/react';
import { useState } from 'react';

import { AuthLayout, primaryButtonClass } from '../../components/auth';
import { StatusBanner } from '../../components/dashboard/ui';
import { formatShortDate } from '../../lib/format';
import type { SharedProps, UserStatus } from '../../types/dashboard';

interface LatestPayment {
    orderId: string;
    status: 'pending' | 'paid' | 'failed' | 'expired';
    redirectUrl: string | null;
}

interface PendingApprovalProps {
    accountStatus: UserStatus;
    expired: boolean;
    expiresAt: string | null;
    productName: string;
    price: number;
    activeDays: number;
    paymentConfigured: boolean;
    latestPayment: LatestPayment | null;
}

function xsrfToken(): string {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(amount);
}

export default function PendingApproval({
    accountStatus,
    expired,
    expiresAt,
    productName,
    price,
    activeDays,
    paymentConfigured,
    latestPayment,
}: PendingApprovalProps) {
    const flashStatus = usePage<SharedProps>().props.status;
    const [paying, setPaying] = useState(false);
    const [payError, setPayError] = useState<string | null>(null);
    const rejected = accountStatus === 'rejected';

    async function handlePay(fresh = false) {
        setPaying(true);
        setPayError(null);

        try {
            const response = await fetch(fresh ? '/aktivasi/bayar?fresh=1' : '/aktivasi/bayar', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': xsrfToken(),
                },
            });

            if (!response.ok) {
                throw new Error('Gagal membuat transaksi pembayaran.');
            }

            const data = (await response.json()) as { redirectUrl: string };
            window.location.href = data.redirectUrl;
        } catch (error) {
            setPayError(error instanceof Error ? error.message : 'Terjadi kesalahan saat memproses pembayaran.');
            setPaying(false);
        }
    }

    return (
        <AuthLayout
            title={rejected ? 'Pendaftaran ditolak' : expired ? 'Masa aktif berakhir' : 'Aktivasi akun guru'}
            heading={rejected ? 'Pendaftaran ditolak' : expired ? 'Masa aktif akun berakhir' : 'Aktifkan akun guru Anda'}
            description={
                rejected
                    ? 'Admin sekolah tidak menyetujui pendaftaran akun ini. Hubungi admin sekolah jika menurut Anda ini keliru.'
                    : expired && expiresAt
                      ? `Masa aktif akun Anda telah berakhir pada ${formatShortDate(expiresAt)}. Perpanjang untuk kembali mengakses dashboard, data siswa, galeri foto, kegiatan, dan penilaian.`
                      : 'Selesaikan pembayaran untuk membuka akses penuh ke dashboard, data siswa, galeri foto, kegiatan, dan penilaian.'
            }
            footer={<p>Butuh bantuan atau sudah transfer manual? Hubungi admin sekolah.</p>}
        >
            {flashStatus && (
                <div className="mt-5">
                    <StatusBanner>{flashStatus}</StatusBanner>
                </div>
            )}

            {payError && (
                <div className="mt-5">
                    <StatusBanner tone="error">{payError}</StatusBanner>
                </div>
            )}

            {!rejected && (
                <div className="mt-6 rounded-xl border border-[#D8DDD6] bg-[#FBF9F4] p-4">
                    <p className="text-[14px] font-medium text-[#5D6B63]">Produk</p>
                    <p className="mt-1 text-[16px] font-semibold text-[#17251F]">{productName}</p>
                    <p className="mt-2 text-[24px] font-bold text-[#14603F]">{formatRupiah(price)}</p>
                    <p className="mt-1 text-[13px] text-[#5D6B63]">
                        Masa aktif {activeDays} hari · QRIS, Virtual Account, &amp; e-Wallet via DOKU
                    </p>
                </div>
            )}

            <div className="mt-6 flex flex-col gap-3">
                {!rejected && paymentConfigured && (
                    <button
                        type="button"
                        onClick={() => handlePay(false)}
                        disabled={paying}
                        className={primaryButtonClass}
                    >
                        {paying
                            ? 'Membuka pembayaran…'
                            : latestPayment?.status === 'pending'
                              ? 'Lanjutkan Pembayaran'
                              : 'Bayar Sekarang'}
                    </button>
                )}

                {!rejected && paymentConfigured && latestPayment?.status === 'pending' && (
                    <button
                        type="button"
                        onClick={() => handlePay(true)}
                        disabled={paying}
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#C9D1C8] bg-white px-4 text-[15px] font-semibold text-[#25332C] transition-colors hover:border-[#14603F] hover:text-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Buat Transaksi Baru / Ganti Metode
                    </button>
                )}

                {!rejected && !paymentConfigured && (
                    <StatusBanner tone="warning">
                        Pembayaran online belum dikonfigurasi. Silakan tunggu persetujuan admin sekolah.
                    </StatusBanner>
                )}

                {!rejected && latestPayment && (
                    <Form action="/aktivasi/cek-status" method="post">
                        {({ processing }) => (
                            <button
                                type="submit"
                                disabled={processing}
                                className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#C9D1C8] bg-white px-4 text-[16px] font-semibold text-[#14603F] transition-colors hover:border-[#14603F] hover:bg-[#F4F7F3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {processing ? 'Memeriksa…' : 'Cek Status Pembayaran'}
                            </button>
                        )}
                    </Form>
                )}

                <Form action="/logout" method="post">
                    {({ processing }) => (
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#D8DDD6] bg-white px-4 text-[15px] font-semibold text-[#4B5B53] transition-colors hover:bg-[#F6F4EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {processing ? 'Memproses…' : 'Keluar'}
                        </button>
                    )}
                </Form>
            </div>
        </AuthLayout>
    );
}
