import { Head, Link } from '@inertiajs/react';

import { Avatar } from '../../components/dashboard/Avatar';
import DashboardShell from '../../components/dashboard/DashboardShell';
import { ActionLink } from '../../components/dashboard/ui';
import { PhotoThumbnail } from '../../components/gallery/PhotoThumbnail';
import { ArrowLeftIcon, CameraIcon, UploadIcon } from '../../components/icons';
import type { StudentsShowProps } from '../../types/students';

export default function Show({ student }: StudentsShowProps) {
    return (
        <>
            <Head title={student.name} />

            <DashboardShell>
                <div className="mx-auto w-full max-w-[720px]">
                    <Link
                        href="/siswa"
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-[15px] font-semibold text-[#14603F] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        <ArrowLeftIcon className="h-4 w-4" />
                        Kembali ke data siswa
                    </Link>

                    <section className="mt-3 rounded-xl border border-[#E3E6DF] bg-white">
                        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
                            <Avatar name={student.name} className="h-20 w-20 text-[26px]" />
                            <div className="min-w-0">
                                <p className="text-[15px] font-medium text-[#5D6B63]">Profil siswa</p>
                                <h1 className="mt-1 text-[28px] leading-tight font-bold text-[#17251F]">
                                    {student.name}
                                </h1>
                                <p className="mt-2 text-[16px] leading-relaxed text-[#4B5B53]">
                                    Tahun ajaran{' '}
                                    <span className="font-semibold text-[#14603F]">{student.academicYear}</span>
                                </p>
                            </div>
                        </div>

                        <div className="border-t border-[#EDEFEA] px-6 py-5 sm:px-8">
                            <dl className="grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
                                <div>
                                    <dt className="text-[15px] font-semibold text-[#25332C]">Nama lengkap</dt>
                                    <dd className="mt-1 text-[16px] text-[#17251F]">{student.name}</dd>
                                </div>
                                <div>
                                    <dt className="text-[15px] font-semibold text-[#25332C]">Tahun ajaran</dt>
                                    <dd className="mt-1 text-[16px] text-[#17251F]">{student.academicYear}</dd>
                                </div>
                            </dl>
                        </div>
                    </section>

                    <section className="mt-6 rounded-xl border border-[#E3E6DF] bg-white">
                        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EDEFEA] px-5 py-4 sm:px-6">
                            <div className="min-w-0">
                                <h2 className="text-[18px] leading-tight font-semibold text-[#17251F]">Foto siswa</h2>
                                <p className="mt-1 text-[14px] leading-relaxed text-[#5D6B63]">
                                    {student.photos.length > 0
                                        ? `${student.photos.length} foto terhubung ke siswa ini.`
                                        : 'Belum ada foto yang dihubungkan ke siswa ini.'}
                                </p>
                            </div>
                            <ActionLink href={`/galeri/upload?student=${student.id}`} variant="secondary">
                                <UploadIcon className="h-4 w-4" />
                                Unggah foto
                            </ActionLink>
                        </header>

                        {student.photos.length === 0 ? (
                            <div className="px-6 py-10 text-center">
                                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E7F0EA] text-[#14603F]">
                                    <CameraIcon className="h-6 w-6" />
                                </span>
                                <p className="mx-auto mt-3 max-w-[420px] text-[15px] leading-relaxed text-[#4B5B53]">
                                    Unggah foto kegiatan, lalu pilih siswa ini saat mengunggah agar fotonya tampil di
                                    sini.
                                </p>
                            </div>
                        ) : (
                            <ul className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 sm:p-6">
                                {student.photos.map((photo) => (
                                    <li key={photo.id} className="space-y-2">
                                        <PhotoThumbnail
                                            id={photo.id}
                                            alt={photo.originalName}
                                            className="aspect-square"
                                        />
                                        <p className="truncate text-[14px] text-[#4B5B53]" title={photo.originalName}>
                                            {photo.originalName}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </DashboardShell>
        </>
    );
}
