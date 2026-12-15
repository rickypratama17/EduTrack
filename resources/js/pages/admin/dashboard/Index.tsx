import { Head } from '@inertiajs/react';

import AdminShell from '../../../components/admin/AdminShell';
import { BarChart } from '../../../components/admin/dashboard/BarChart';
import { AttentionPanel } from '../../../components/admin/dashboard/AttentionPanel';
import { formatBytes, formatNumber, formatRupiah, StatCards } from '../../../components/admin/dashboard/StatCards';
import { SectionCard } from '../../../components/dashboard/ui';
import type {
    AdminDashboardProps,
    AssessmentStats,
    AuditEntry,
    ContentStats,
    FunnelStep,
    HealthStats,
    PaymentEventRow,
    PaymentStats,
    RegistrationEntry,
    TeacherUsage,
    UserBreakdown,
} from '../../../types/admin_dashboard';
import type { UserStatus } from '../../../types/dashboard';

export default function Index(props: AdminDashboardProps) {
    const { stats, content, health } = props;

    return (
        <>
            <Head title="Ringkasan admin" />

            <AdminShell>
                <div className="space-y-6">
                    <header>
                        <h1 className="text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                            Ringkasan platform
                        </h1>
                        <p className="mt-2 max-w-[720px] text-[16px] leading-relaxed text-[#4B5B53]">
                            Gambaran penggunaan Jejak Belajar. Hanya angka agregat — nama siswa dan foto tidak pernah
                            ditampilkan di sini.
                        </p>
                        <p className="mt-1 text-[13px] text-[#6B7A72]">
                            Diperbarui {props.generatedAt} WIB · disegarkan setiap 2 menit
                        </p>
                    </header>

                    <StatCards stats={stats} />

                    <AttentionPanel
                        pendingUsers={props.pendingUsers}
                        payments={props.paymentsAttention}
                        health={health}
                        stats={stats}
                    />

                    <div className="grid gap-6 lg:grid-cols-2">
                        <SectionCard title="Pendaftaran guru" description="14 hari terakhir">
                            <BarChart
                                data={props.signupChart}
                                format={formatNumber}
                                emptyLabel="Belum ada pendaftaran."
                            />
                        </SectionCard>

                        <SectionCard title="Pendapatan" description="Pembayaran lunas, 14 hari terakhir">
                            <BarChart
                                data={props.revenueChart}
                                format={formatRupiah}
                                emptyLabel="Belum ada pembayaran lunas."
                            />
                        </SectionCard>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-2">
                        <SectionCard
                            title="Corong aktivasi"
                            description={
                                props.averageActivationHours === null
                                    ? 'Dari mendaftar sampai akun aktif'
                                    : `Rata-rata aktif ${formatHours(props.averageActivationHours)} setelah mendaftar`
                            }
                        >
                            <Funnel steps={props.funnel} />
                        </SectionCard>

                        <SectionCard title="Adopsi fitur" description="Persentase guru aktif yang memakai fitur">
                            <Adoption items={props.adoption} />
                        </SectionCard>
                    </div>

                    <ContentSection content={content} users={props.users} />

                    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                        <AssessmentSection assessments={props.assessments} />
                        <StorageSection users={props.storageUsers} health={health} />
                    </div>

                    <PaymentSection payments={props.payments} events={props.paymentEvents} />

                    <div className="grid gap-6 lg:grid-cols-2">
                        <UsageSection topTeachers={props.topTeachers} emptyTeachers={props.emptyTeachers} />
                        <AuditSection audit={props.audit} registrations={props.registrations} />
                    </div>
                </div>
            </AdminShell>
        </>
    );
}

function Funnel({ steps }: { steps: FunnelStep[] }) {
    return (
        <ol className="space-y-3 px-5 py-5">
            {steps.map((step) => (
                <li key={step.label}>
                    <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[15px] font-medium text-[#25332C]">{step.label}</span>
                        <span className="text-[14px] text-[#5D6B63] tabular-nums">
                            {formatNumber(step.count)} · {step.percent}%
                        </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#EDEFEA]">
                        <div
                            className="h-full rounded-full bg-[#14603F]"
                            style={{ width: `${Math.min(step.percent, 100)}%` }}
                        />
                    </div>
                </li>
            ))}
        </ol>
    );
}

function Adoption({ items }: { items: AdminDashboardProps['adoption'] }) {
    return (
        <ul className="space-y-3 px-5 py-5">
            {items.map((item) => (
                <li key={item.label}>
                    <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[15px] font-medium text-[#25332C]">{item.label}</span>
                        <span className="text-[14px] text-[#5D6B63] tabular-nums">
                            {item.teachers} guru · {item.percent}%
                        </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#EDEFEA]">
                        <div
                            className="h-full rounded-full bg-[#7B8F82]"
                            style={{ width: `${Math.min(item.percent, 100)}%` }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
}

function ContentSection({ content, users }: { content: ContentStats; users: UserBreakdown }) {
    const totals = [
        { label: 'Siswa', value: content.students, added: content.newStudents },
        { label: 'Tahun ajaran', value: content.academicYears, added: null },
        { label: 'Foto', value: content.photos, added: content.newPhotos },
        { label: 'Kegiatan', value: content.activities, added: content.newActivities },
        { label: 'Penilaian', value: content.assessments, added: content.newAssessments },
    ];

    return (
        <SectionCard title="Penggunaan konten" description="Total platform dan pertambahan 7 hari terakhir">
            <div className="grid grid-cols-2 gap-px bg-[#EDEFEA] sm:grid-cols-3 lg:grid-cols-5">
                {totals.map((total) => (
                    <div key={total.label} className="bg-white px-5 py-4">
                        <p className="text-[14px] font-medium text-[#5D6B63]">{total.label}</p>
                        <p className="mt-1 text-[26px] leading-none font-semibold text-[#17251F] tabular-nums">
                            {formatNumber(total.value)}
                        </p>
                        <p className="mt-1.5 text-[13px] text-[#6B7A72]">
                            {total.added === null ? 'Data dasar' : `+${formatNumber(total.added)} minggu ini`}
                        </p>
                    </div>
                ))}
            </div>

            <div className="grid gap-4 border-t border-[#EDEFEA] px-5 py-4 sm:grid-cols-3">
                <Fact label="Rata-rata siswa per guru" value={formatNumber(content.averageStudentsPerTeacher)} />
                <Fact
                    label="Akun guru"
                    value={`${formatNumber(users.approved)} aktif · ${formatNumber(users.pending)} menunggu · ${formatNumber(
                        users.rejected,
                    )} ditolak`}
                />
                <Fact
                    label="Cara mendaftar"
                    value={`${formatNumber(users.viaEmail)} email · ${formatNumber(users.viaGoogle)} Google`}
                />
            </div>
        </SectionCard>
    );
}

function Fact({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'attention' }) {
    return (
        <div>
            <p className="text-[13px] font-medium text-[#6B7A72]">{label}</p>
            <p
                className={`mt-0.5 text-[15px] font-semibold ${
                    tone === 'attention' ? 'text-[#B42318]' : 'text-[#25332C]'
                }`}
            >
                {value}
            </p>
        </div>
    );
}

function AssessmentSection({ assessments }: { assessments: AssessmentStats }) {
    return (
        <SectionCard title="Penilaian" description="Template dan distribusi nilai semester ini">
            <div className="grid grid-cols-3 gap-px border-b border-[#EDEFEA] bg-[#EDEFEA]">
                <MiniStat label="Template bawaan" value={formatNumber(assessments.templatesStarter)} />
                <MiniStat label="Template guru" value={formatNumber(assessments.templatesCustom)} />
                <MiniStat
                    label="Sudah mengisi"
                    value={`${formatNumber(assessments.gradedTeachers)}/${formatNumber(assessments.teachersTotal)}`}
                />
            </div>

            <div className="px-5 py-4">
                <p className="text-[14px] font-medium text-[#5D6B63]">
                    {assessments.gradedPercent}% guru mengisi nilai semester berjalan
                </p>
                <ul className="mt-3 space-y-2.5">
                    {assessments.distribution.map((grade) => (
                        <li key={grade.grade} className="flex items-center gap-3">
                            <span className="w-10 shrink-0 text-[13px] font-bold text-[#14603F]">{grade.grade}</span>
                            <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#EDEFEA]">
                                <div
                                    className="h-full rounded-full bg-[#14603F]"
                                    style={{ width: `${Math.min(grade.percent, 100)}%` }}
                                />
                            </div>
                            <span className="w-20 shrink-0 text-right text-[13px] text-[#5D6B63] tabular-nums">
                                {formatNumber(grade.count)} · {grade.percent}%
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        </SectionCard>
    );
}

function MiniStat({ label, value }: { label: string; value: string }) {
    return (
        <div className="bg-white px-4 py-3">
            <p className="text-[13px] font-medium text-[#5D6B63]">{label}</p>
            <p className="mt-0.5 text-[20px] leading-tight font-semibold text-[#17251F] tabular-nums">{value}</p>
        </div>
    );
}

function StorageSection({ users, health }: { users: AdminDashboardProps['storageUsers']; health: HealthStats }) {
    return (
        <SectionCard
            title="Penyimpanan & sistem"
            description={`Penyimpanan aktif: ${health.storageMode.toUpperCase()}`}
        >
            {users.length === 0 ? (
                <p className="px-5 py-6 text-[15px] text-[#5D6B63]">Belum ada foto yang diunggah.</p>
            ) : (
                <ul className="divide-y divide-[#EDEFEA]">
                    {users.map((user) => (
                        <li key={user.name} className="flex items-center justify-between gap-3 px-5 py-3">
                            <span className="min-w-0 truncate text-[15px] text-[#25332C]">{user.name}</span>
                            <span className="shrink-0 text-[14px] text-[#5D6B63] tabular-nums">
                                {formatBytes(user.bytes)} · {formatNumber(user.photos)} foto
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            <div className="grid gap-3 border-t border-[#EDEFEA] px-5 py-4 sm:grid-cols-3">
                <Fact label="Versi aplikasi" value={health.version} />
                <Fact label="Antrean pekerjaan" value={formatNumber(health.queueJobs)} />
                <Fact
                    label="Pekerjaan gagal"
                    value={formatNumber(health.failedJobs)}
                    tone={health.failedJobs > 0 ? 'attention' : 'default'}
                />
            </div>
        </SectionCard>
    );
}

function PaymentSection({ payments, events }: { payments: PaymentStats; events: PaymentEventRow[] }) {
    return (
        <SectionCard title="Pembayaran" description="Aktivasi akun guru melalui DOKU" className="scroll-mt-6">
            <div id="transaksi" className="grid grid-cols-3 gap-px border-b border-[#EDEFEA] bg-[#EDEFEA]">
                <MiniStat label="Hari ini" value={formatRupiah(payments.today)} />
                <MiniStat label="Bulan ini" value={formatRupiah(payments.month)} />
                <MiniStat label="Total" value={formatRupiah(payments.total)} />
            </div>

            <div className="grid gap-6 border-b border-[#EDEFEA] px-5 py-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <div>
                    <p className="text-[14px] font-medium text-[#5D6B63]">Transaksi terbaru</p>
                    {payments.recent.length === 0 ? (
                        <p className="mt-2 text-[15px] text-[#5D6B63]">Belum ada transaksi.</p>
                    ) : (
                        <div className="mt-2 overflow-x-auto">
                            <table className="w-full text-left text-[14px]">
                                <thead className="text-[13px] text-[#6B7A72]">
                                    <tr>
                                        <th className="py-1.5 pr-3 font-medium">Pengguna</th>
                                        <th className="py-1.5 pr-3 font-medium">Nominal</th>
                                        <th className="py-1.5 pr-3 font-medium">Status</th>
                                        <th className="py-1.5 font-medium">Dibuat</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#F1F2EE]">
                                    {payments.recent.map((transaction) => (
                                        <tr key={transaction.orderId}>
                                            <td className="max-w-[180px] truncate py-2 pr-3 text-[#25332C]">
                                                {transaction.userName}
                                                <span className="block text-[12px] text-[#6B7A72]">
                                                    {transaction.orderId}
                                                </span>
                                            </td>
                                            <td className="py-2 pr-3 text-[#25332C] tabular-nums">
                                                {formatRupiah(transaction.amount)}
                                            </td>
                                            <td className="py-2 pr-3">
                                                <PaymentBadge status={transaction.status} />
                                            </td>
                                            <td className="py-2 whitespace-nowrap text-[#5D6B63]">
                                                {transaction.createdAt}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div>
                    <p className="text-[14px] font-medium text-[#5D6B63]">Ringkasan status</p>
                    <ul className="mt-2 space-y-1.5 text-[14px] text-[#25332C]">
                        <li className="flex justify-between gap-3">
                            <span>Lunas</span>
                            <span className="tabular-nums">{formatNumber(payments.paid)}</span>
                        </li>
                        <li className="flex justify-between gap-3">
                            <span>Menunggu</span>
                            <span className="tabular-nums">{formatNumber(payments.pending)}</span>
                        </li>
                        <li className="flex justify-between gap-3">
                            <span>Gagal</span>
                            <span className="tabular-nums">{formatNumber(payments.failed)}</span>
                        </li>
                        <li className="flex justify-between gap-3">
                            <span>Kedaluwarsa</span>
                            <span className="tabular-nums">{formatNumber(payments.expired)}</span>
                        </li>
                    </ul>
                </div>
            </div>

            <div className="px-5 py-4">
                <p className="text-[14px] font-medium text-[#5D6B63]">Log notifikasi DOKU terakhir</p>
                {events.length === 0 ? (
                    <p className="mt-2 text-[15px] text-[#5D6B63]">
                        Belum ada notifikasi. Log akan terisi saat DOKU mengirim webhook atau admin memeriksa status.
                    </p>
                ) : (
                    <ul className="mt-2 space-y-1.5 text-[14px]">
                        {events.map((event) => (
                            <li key={`${event.orderId}-${event.at}-${event.status}`} className="flex flex-wrap gap-x-2">
                                <span className="font-medium text-[#25332C]">{event.status}</span>
                                <span className="text-[#5D6B63]">· {event.source}</span>
                                <span className="text-[#6B7A72]">· {event.orderId}</span>
                                <span className="ml-auto text-[#6B7A72]">{event.at}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </SectionCard>
    );
}

function UsageSection({
    topTeachers,
    emptyTeachers,
}: {
    topTeachers: TeacherUsage[];
    emptyTeachers: AdminDashboardProps['emptyTeachers'];
}) {
    return (
        <SectionCard title="Guru paling aktif" description="Berdasarkan isi yang dibuat">
            {topTeachers.length === 0 ? (
                <p className="px-5 py-6 text-[15px] text-[#5D6B63]">Belum ada guru yang membuat data.</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-[14px]">
                        <thead className="text-[13px] text-[#6B7A72]">
                            <tr>
                                <th className="px-5 py-2 font-medium">Guru</th>
                                <th className="px-3 py-2 text-right font-medium">Siswa</th>
                                <th className="px-3 py-2 text-right font-medium">Foto</th>
                                <th className="px-3 py-2 text-right font-medium">Kegiatan</th>
                                <th className="px-5 py-2 text-right font-medium">Nilai</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F2EE]">
                            {topTeachers.map((teacher) => (
                                <tr key={teacher.name}>
                                    <td className="max-w-[180px] truncate px-5 py-2 text-[#25332C]">{teacher.name}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">
                                        {formatNumber(teacher.students)}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums">
                                        {formatNumber(teacher.photos)}
                                    </td>
                                    <td className="px-3 py-2 text-right tabular-nums">
                                        {formatNumber(teacher.activities)}
                                    </td>
                                    <td className="px-5 py-2 text-right tabular-nums">
                                        {formatNumber(teacher.assessments)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {emptyTeachers.length > 0 && (
                <div className="border-t border-[#EDEFEA] px-5 py-4">
                    <p className="text-[14px] font-medium text-[#5D6B63]">
                        {emptyTeachers.length} guru aktif belum menambah siswa
                    </p>
                    <p className="mt-1 text-[14px] text-[#6B7A72]">
                        {emptyTeachers.map((teacher) => teacher.name).join(', ')}
                    </p>
                </div>
            )}
        </SectionCard>
    );
}

function AuditSection({ audit, registrations }: { audit: AuditEntry[]; registrations: RegistrationEntry[] }) {
    return (
        <SectionCard title="Aktivitas admin & pendaftaran" description="Jejak keputusan terakhir">
            {audit.length === 0 ? (
                <p className="px-5 py-6 text-[15px] text-[#5D6B63]">Belum ada tindakan admin yang tercatat.</p>
            ) : (
                <ul className="divide-y divide-[#EDEFEA]">
                    {audit.map((entry) => (
                        <li key={entry.id} className="px-5 py-3 text-[14px]">
                            <p className="text-[#25332C]">
                                <span className="font-semibold">{entry.actor}</span>{' '}
                                {entry.action === 'status_changed' ? 'mengubah status' : entry.action}{' '}
                                <span className="font-semibold">{entry.target}</span>
                            </p>
                            <p className="mt-0.5 text-[13px] text-[#6B7A72]">
                                {entry.fromValue || '—'} → {entry.toValue || '—'} · {entry.at}
                            </p>
                        </li>
                    ))}
                </ul>
            )}

            <div className="border-t border-[#EDEFEA] px-5 py-4">
                <p className="text-[14px] font-medium text-[#5D6B63]">Pendaftaran terbaru</p>
                {registrations.length === 0 ? (
                    <p className="mt-2 text-[15px] text-[#5D6B63]">Belum ada pendaftaran.</p>
                ) : (
                    <ul className="mt-2 space-y-2 text-[14px]">
                        {registrations.map((registration) => (
                            <li
                                key={`${registration.email}-${registration.at}`}
                                className="flex flex-wrap items-center gap-2"
                            >
                                <span className="font-medium text-[#25332C]">{registration.name}</span>
                                <span className="text-[#6B7A72]">{registration.email}</span>
                                {registration.viaGoogle && (
                                    <span className="rounded-full border border-[#D8DDD6] px-2 text-[12px] text-[#5D6B63]">
                                        Google
                                    </span>
                                )}
                                <span className="ml-auto flex items-center gap-2">
                                    <StatusBadge status={registration.status} />
                                    <span className="text-[13px] text-[#6B7A72]">{registration.at}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </SectionCard>
    );
}

function PaymentBadge({ status }: { status: PaymentStats['recent'][number]['status'] }) {
    const styles: Record<string, string> = {
        paid: 'border-[#B7D7C5] bg-[#EAF4EE] text-[#14603F]',
        pending: 'border-[#F1D9A6] bg-[#FDF6E7] text-[#8A5A00]',
        failed: 'border-[#F2C6C2] bg-[#FDF3F2] text-[#B42318]',
        expired: 'border-[#D8DDD6] bg-[#F6F5F1] text-[#5D6B63]',
    };
    const labels: Record<string, string> = {
        paid: 'Lunas',
        pending: 'Menunggu',
        failed: 'Gagal',
        expired: 'Kedaluwarsa',
    };

    return (
        <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${
                styles[status] ?? styles.expired
            }`}
        >
            {labels[status] ?? status}
        </span>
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
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${styles[status].className}`}
        >
            {styles[status].label}
        </span>
    );
}

function formatHours(hours: number): string {
    if (hours < 1) {
        return `${Math.round(hours * 60)} menit`;
    }

    if (hours < 24) {
        return `${hours.toLocaleString('id-ID', { maximumFractionDigits: 1 })} jam`;
    }

    return `${(hours / 24).toLocaleString('id-ID', { maximumFractionDigits: 1 })} hari`;
}
