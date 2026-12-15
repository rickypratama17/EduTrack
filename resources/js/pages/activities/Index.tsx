import { Head, Link, usePage } from '@inertiajs/react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { ActionLink, StatusBanner } from '../../components/dashboard/ui';
import { PhotoThumbnail } from '../../components/gallery/PhotoThumbnail';
import { CalendarIcon, CalendarPlusIcon } from '../../components/icons';
import type { ActivitiesIndexProps, ActivityCard } from '../../types/activities';
import type { SharedProps } from '../../types/dashboard';

export default function Index({ activities, totalActivities }: ActivitiesIndexProps) {
    const status = usePage<SharedProps>().props.status;

    return (
        <>
            <Head title="Kegiatan" />

            <DashboardShell>
                <div className="space-y-6">
                    <header className="flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-[15px] font-medium text-[#5D6B63]">Pelajaran & kegiatan</p>
                            <h1 className="mt-1 text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                                Kegiatan
                            </h1>
                            <p className="mt-2 max-w-[640px] text-[16px] leading-relaxed text-[#4B5B53]">
                                {totalActivities > 0
                                    ? `${totalActivities} kegiatan tercatat beserta foto dan siswa pesertanya.`
                                    : 'Catat kegiatan kelas, lampirkan foto, dan hubungkan dengan siswa peserta.'}
                            </p>
                        </div>

                        <ActionLink href="/kegiatan/create" variant="primary" className="min-h-12 px-5 text-[16px]">
                            <CalendarPlusIcon className="h-5 w-5" />
                            Tambah kegiatan
                        </ActionLink>
                    </header>

                    {status && <StatusBanner>{status}</StatusBanner>}

                    {activities.length === 0 ? (
                        <section className="rounded-xl border border-dashed border-[#C9D1C8] bg-white px-6 py-12 text-center">
                            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E7F0EA] text-[#14603F]">
                                <CalendarIcon className="h-7 w-7" />
                            </span>
                            <h2 className="mt-4 text-[20px] leading-tight font-semibold text-[#17251F]">
                                Belum ada kegiatan
                            </h2>
                            <p className="mx-auto mt-2 max-w-[460px] text-[16px] leading-relaxed text-[#4B5B53]">
                                Mulai dengan mencatat kegiatan pertama, lalu lampirkan foto kegiatan agar tersimpan juga
                                di galeri.
                            </p>
                            <ActionLink
                                href="/kegiatan/create"
                                variant="primary"
                                className="mt-6 min-h-12 px-5 text-[16px]"
                            >
                                <CalendarPlusIcon className="h-5 w-5" />
                                Tambah kegiatan pertama
                            </ActionLink>
                        </section>
                    ) : (
                        <ul className="grid gap-5 xl:grid-cols-2">
                            {activities.map((activity) => (
                                <li key={activity.id}>
                                    <ActivityItem activity={activity} />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </DashboardShell>
        </>
    );
}

function ActivityItem({ activity }: { activity: ActivityCard }) {
    return (
        <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#E3E6DF] bg-white">
            <div className="flex flex-1 flex-col gap-4 p-5">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex min-h-8 items-center rounded-full bg-[#E7F0EA] px-3 text-[14px] font-semibold text-[#14603F]">
                        {formatDate(activity.activityDate)}
                    </span>
                    {activity.category && (
                        <span className="inline-flex min-h-8 items-center rounded-full border border-[#C9D1C8] px-3 text-[14px] font-medium text-[#4B5B53]">
                            {activity.category}
                        </span>
                    )}
                </div>

                <div>
                    <h2 className="text-[20px] leading-tight font-semibold text-[#17251F]">{activity.title}</h2>
                    {activity.description && (
                        <p className="mt-2 text-[15px] leading-relaxed text-[#4B5B53]">{activity.description}</p>
                    )}
                </div>

                {activity.photos.length > 0 ? (
                    <div>
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {activity.photos.slice(0, 4).map((photo) => (
                                <PhotoThumbnail
                                    key={photo.id}
                                    id={photo.id}
                                    alt={photo.originalName}
                                    className="aspect-[4/3]"
                                />
                            ))}
                        </div>
                        <p className="mt-2 text-[14px] text-[#5D6B63]">
                            {activity.photos.length} foto ·{' '}
                            <Link href="/galeri" className="font-semibold text-[#14603F] hover:underline">
                                lihat di galeri
                            </Link>
                        </p>
                    </div>
                ) : (
                    <p className="text-[14px] text-[#5D6B63]">Belum ada foto pada kegiatan ini.</p>
                )}

                <div className="mt-auto">
                    <p className="text-[14px] font-semibold text-[#25332C]">Siswa peserta</p>
                    {activity.students.length > 0 ? (
                        <ul className="mt-2 flex flex-wrap gap-2">
                            {activity.students.map((student) => (
                                <li
                                    key={student.id}
                                    className="inline-flex min-h-8 items-center rounded-full border border-[#B7D7C5] bg-[#EAF4EE] px-3 text-[14px] font-medium text-[#14603F]"
                                >
                                    {student.name}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-1 text-[14px] text-[#5D6B63]">Belum ada siswa peserta yang dipilih.</p>
                    )}
                </div>
            </div>
        </article>
    );
}

function formatDate(value: string): string {
    const [year, month, day] = value.split('-').map(Number);

    if (!year || !month || !day) {
        return value;
    }

    return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(year, month - 1, day));
}
