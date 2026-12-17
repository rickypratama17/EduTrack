import { Form, Head, usePage } from '@inertiajs/react';
import { useState } from 'react';

import AdminShell from '../../../components/admin/AdminShell';
import { Avatar } from '../../../components/dashboard/Avatar';
import { StatusBanner } from '../../../components/dashboard/ui';
import { formatShortDate } from '../../../lib/format';
import type { AdminUserRow, AdminUsersIndexProps } from '../../../types/admin';
import type { SharedProps, UserStatus } from '../../../types/dashboard';

type Filter = 'all' | UserStatus;

const filters: Array<{ value: Filter; label: string }> = [
    { value: 'all', label: 'Semua' },
    { value: 'pending', label: 'Menunggu' },
    { value: 'approved', label: 'Disetujui' },
    { value: 'rejected', label: 'Ditolak' },
];

export default function Index({ users, pendingCount }: AdminUsersIndexProps) {
    const status = usePage<SharedProps>().props.status;
    const [filter, setFilter] = useState<Filter>(pendingCount > 0 ? 'pending' : 'all');

    const visible = filter === 'all' ? users : users.filter((user) => user.status === filter);

    return (
        <>
            <Head title="Daftar pengguna" />

            <AdminShell>
                <div className="space-y-6">
                    <header>
                        <h1 className="text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                            Daftar pengguna
                        </h1>
                        <p className="mt-2 max-w-[640px] text-[16px] leading-relaxed text-[#4B5B53]">
                            {pendingCount > 0
                                ? `${pendingCount} guru menunggu persetujuan. Guru baru bisa memakai aplikasi setelah Anda setujui.`
                                : 'Tidak ada pendaftaran yang menunggu persetujuan.'}
                        </p>
                    </header>

                    {status && <StatusBanner>{status}</StatusBanner>}

                    <div role="tablist" aria-label="Saring berdasarkan status" className="flex flex-wrap gap-2">
                        {filters.map((option) => {
                            const count =
                                option.value === 'all'
                                    ? users.length
                                    : users.filter((user) => user.status === option.value).length;
                            const active = filter === option.value;

                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setFilter(option.value)}
                                    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] ${
                                        active
                                            ? 'border-[#14603F] bg-[#14603F] text-white'
                                            : 'border-[#C9D1C8] bg-white text-[#25332C] hover:border-[#14603F]'
                                    }`}
                                >
                                    {option.label}
                                    <span className={active ? 'text-white/80' : 'text-[#6B7A72]'}>{count}</span>
                                </button>
                            );
                        })}
                    </div>

                    <section className="overflow-hidden rounded-xl border border-[#E3E6DF] bg-white">
                        {visible.length === 0 ? (
                            <p className="px-5 py-10 text-center text-[16px] text-[#5D6B63]">
                                Tidak ada pengguna dengan status ini.
                            </p>
                        ) : (
                            <ul className="divide-y divide-[#EDEFEA]">
                                {visible.map((user) => (
                                    <UserItem key={user.id} user={user} />
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </AdminShell>
        </>
    );
}

function UserItem({ user }: { user: AdminUserRow }) {
    const isAdmin = user.role === 'admin';

    return (
        <li className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar name={user.name} className="h-10 w-10 text-[14px]" />
                <div className="min-w-0">
                    <p className="truncate text-[16px] font-semibold text-[#17251F]">{user.name}</p>
                    <p className="truncate text-[14px] text-[#5D6B63]">
                        {user.email} · {isAdmin ? 'Admin' : 'Guru'} · Daftar {formatShortDate(user.registeredAt)}
                        {user.activatedAt && ` · Aktif sejak ${formatShortDate(user.activatedAt)}`}
                        {user.expiresAt && ` · Berlaku s/d ${formatShortDate(user.expiresAt)}`}
                        {user.viaGoogle && ' · via Google'}
                    </p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {!isAdmin && <StatusBadge status={user.status} />}

                {!isAdmin && user.status !== 'approved' && (
                    <DecisionButton userId={user.id} decision="approved" label="Setujui" primary />
                )}
                {!isAdmin && user.status === 'pending' && (
                    <DecisionButton userId={user.id} decision="rejected" label="Tolak" />
                )}
            </div>
        </li>
    );
}

function StatusBadge({ status }: { status: UserStatus }) {
    const styles: Record<UserStatus, { label: string; className: string }> = {
        pending: { label: 'Menunggu', className: 'border-[#F1D9A6] bg-[#FDF6E7] text-[#8A5A00]' },
        approved: { label: 'Disetujui', className: 'border-[#B7D7C5] bg-[#EAF4EE] text-[#14603F]' },
        rejected: { label: 'Ditolak', className: 'border-[#F2C6C2] bg-[#FDF3F2] text-[#B42318]' },
    };

    return (
        <span
            className={`inline-flex min-h-8 items-center rounded-full border px-3 text-[14px] font-semibold ${styles[status].className}`}
        >
            {styles[status].label}
        </span>
    );
}

function DecisionButton({
    userId,
    decision,
    label,
    primary = false,
}: {
    userId: number;
    decision: 'approved' | 'rejected';
    label: string;
    primary?: boolean;
}) {
    return (
        <Form action={`/admin/pengguna/${userId}/status`} method="put" options={{ preserveScroll: true }}>
            {({ processing }) => (
                <>
                    <input type="hidden" name="status" value={decision} />
                    <button
                        type="submit"
                        disabled={processing}
                        className={`inline-flex min-h-10 items-center rounded-lg px-4 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60 ${
                            primary
                                ? 'bg-[#14603F] text-white hover:bg-[#0E4A30]'
                                : 'border border-[#C9D1C8] bg-white text-[#25332C] hover:border-[#B42318] hover:text-[#B42318]'
                        }`}
                    >
                        {label}
                    </button>
                </>
            )}
        </Form>
    );
}
