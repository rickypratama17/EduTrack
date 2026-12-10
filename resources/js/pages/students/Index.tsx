import { Head, Link, usePage } from '@inertiajs/react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { Avatar } from '../../components/dashboard/Avatar';
import { ActionLink, SectionCard, StatusBanner } from '../../components/dashboard/ui';
import { ChevronRightIcon, UserPlusIcon, UsersIcon } from '../../components/icons';
import type { SharedProps } from '../../types/dashboard';
import type { StudentsIndexProps } from '../../types/students';

export default function Index({ years, totalStudents }: StudentsIndexProps) {
    const status = usePage<SharedProps>().props.status;

    return (
        <>
            <Head title="Data siswa" />

            <DashboardShell>
                <div className="space-y-6">
                    <header className="flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-[15px] font-medium text-[#5D6B63]">Data siswa</p>
                            <h1 className="mt-1 text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                                Siswa
                            </h1>
                            <p className="mt-2 max-w-[640px] text-[16px] leading-relaxed text-[#4B5B53]">
                                {totalStudents > 0
                                    ? `${totalStudents} siswa terdaftar dalam ${years.length} tahun ajaran.`
                                    : 'Daftarkan siswa per tahun ajaran agar data kelas tetap rapi.'}
                            </p>
                        </div>

                        <ActionLink href="/siswa/create" variant="primary" className="min-h-12 px-5 text-[16px]">
                            <UserPlusIcon className="h-5 w-5" />
                            Tambah siswa
                        </ActionLink>
                    </header>

                    {status && <StatusBanner>{status}</StatusBanner>}

                    {years.length === 0 ? (
                        <section className="rounded-xl border border-dashed border-[#C9D1C8] bg-white px-6 py-12 text-center">
                            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E7F0EA] text-[#14603F]">
                                <UsersIcon className="h-7 w-7" />
                            </span>
                            <h2 className="mt-4 text-[20px] leading-tight font-semibold text-[#17251F]">
                                Belum ada siswa
                            </h2>
                            <p className="mx-auto mt-2 max-w-[460px] text-[16px] leading-relaxed text-[#4B5B53]">
                                Mulai dengan mengisi tahun ajaran, lalu masukkan nama siswa pada tahun ajaran tersebut.
                            </p>
                            <ActionLink
                                href="/siswa/create"
                                variant="primary"
                                className="mt-6 min-h-12 px-5 text-[16px]"
                            >
                                <UserPlusIcon className="h-5 w-5" />
                                Tambah siswa pertama
                            </ActionLink>
                        </section>
                    ) : (
                        years.map((year) => (
                            <SectionCard key={year.id} title={year.name} description={`${year.students.length} siswa`}>
                                {year.students.length === 0 ? (
                                    <p className="px-5 py-6 text-[15px] leading-relaxed text-[#5D6B63]">
                                        Belum ada siswa di tahun ajaran ini.
                                    </p>
                                ) : (
                                    <ul className="divide-y divide-[#EDEFEA]">
                                        {year.students.map((student) => (
                                            <li key={student.id}>
                                                <Link
                                                    href={`/siswa/${student.id}`}
                                                    className="flex min-h-[64px] items-center gap-3 px-5 py-3 transition-colors hover:bg-[#FBF9F4] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#14603F]"
                                                >
                                                    <Avatar name={student.name} className="h-10 w-10 text-[14px]" />
                                                    <span className="min-w-0 flex-1 truncate text-[16px] font-medium text-[#17251F]">
                                                        {student.name}
                                                    </span>
                                                    <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-[#14603F]">
                                                        <span className="hidden sm:inline">Lihat profil</span>
                                                        <ChevronRightIcon className="h-4 w-4" />
                                                    </span>
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </SectionCard>
                        ))
                    )}
                </div>
            </DashboardShell>
        </>
    );
}
