import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { primaryActionClass, secondaryActionClass } from '../../components/form';
import { StudentPicker } from '../../components/gallery/StudentPicker';
import { ArrowLeftIcon, TrashIcon, UploadIcon } from '../../components/icons';
import type { GalleryCreateProps } from '../../types/gallery';

export default function Create({ students, selectedStudent }: GalleryCreateProps) {
    const { data, setData, post, processing, errors, reset } = useForm('unggah-foto', {
        photos: [] as File[],
        students: selectedStudent ? [selectedStudent] : ([] as number[]),
    });

    const errorEntries = Object.entries(errors) as Array<[string, string]>;
    const photoErrors = uniqueMessages(
        errorEntries.filter(([field]) => field === 'photos' || field.startsWith('photos.')),
    );
    const studentErrors = uniqueMessages(
        errorEntries.filter(([field]) => field === 'students' || field.startsWith('students.')),
    );

    function selectFiles(files: FileList | null) {
        setData('photos', Array.from(files ?? []));
    }

    function removeFile(index: number) {
        setData(
            'photos',
            data.photos.filter((_, position) => position !== index),
        );
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        post('/galeri', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    }

    return (
        <>
            <Head title="Unggah foto" />

            <DashboardShell>
                <div className="mx-auto w-full max-w-[760px]">
                    <Link
                        href="/galeri"
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-[15px] font-semibold text-[#14603F] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        <ArrowLeftIcon className="h-4 w-4" />
                        Kembali ke galeri
                    </Link>

                    <header className="mt-3">
                        <h1 className="text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                            Unggah foto
                        </h1>
                        <p className="mt-2 text-[16px] leading-relaxed text-[#4B5B53]">
                            Pilih satu atau beberapa foto, lalu hubungkan ke siswa yang ada di dalam foto tersebut.
                        </p>
                    </header>

                    <form onSubmit={submit} noValidate className="mt-6 rounded-xl border border-[#E3E6DF] bg-white">
                        <div className="space-y-6 p-5 sm:p-6">
                            {errorEntries.length > 0 && (
                                <div
                                    role="alert"
                                    className="rounded-lg border border-[#F2C6C2] bg-[#FDF3F2] px-4 py-3 text-[15px] leading-relaxed font-medium text-[#B42318]"
                                >
                                    Periksa kembali data yang ditandai di bawah, lalu unggah lagi.
                                </div>
                            )}

                            <section aria-labelledby="photo-files-heading">
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14603F] text-[15px] font-bold text-white"
                                    >
                                        1
                                    </span>
                                    <div>
                                        <h2
                                            id="photo-files-heading"
                                            className="text-[18px] leading-tight font-semibold text-[#17251F]"
                                        >
                                            Pilih foto
                                        </h2>
                                        <p className="mt-1 text-[15px] leading-relaxed text-[#5D6B63]">
                                            Format JPG, PNG, WebP, GIF, atau BMP. Setiap foto otomatis diperkecil hingga
                                            sekitar 100 KB sebelum disimpan.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 sm:pl-12">
                                    <label
                                        htmlFor="photo-files"
                                        className="mb-2 block text-[15px] font-semibold text-[#25332C]"
                                    >
                                        Berkas foto
                                    </label>
                                    <input
                                        id="photo-files"
                                        name="photos[]"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
                                        multiple
                                        aria-describedby={photoErrors.length > 0 ? 'photo-files-error' : undefined}
                                        aria-invalid={photoErrors.length > 0}
                                        onChange={(event) => selectFiles(event.target.files)}
                                        className="block w-full cursor-pointer rounded-lg border-2 border-[#C7CEC8] bg-white p-2.5 text-[15px] text-[#25332C] transition-colors outline-none file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-[#14603F] file:px-4 file:py-2 file:text-[15px] file:font-semibold file:text-white hover:border-[#8A968E] focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15 aria-[invalid=true]:border-[#D92D20]"
                                    />

                                    {data.photos.length > 0 ? (
                                        <ul className="mt-3 divide-y divide-[#EDEFEA] overflow-hidden rounded-lg border border-[#DDE1D9]">
                                            <li className="flex items-center justify-between gap-3 bg-[#F4F7F3] px-4 py-2.5 text-[14px] font-semibold text-[#25332C]">
                                                {data.photos.length} foto dipilih
                                            </li>
                                            {data.photos.map((file, index) => (
                                                <li
                                                    key={`${file.name}-${index}`}
                                                    className="flex min-h-[56px] items-center gap-3 px-4 py-2.5"
                                                >
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate text-[15px] font-medium text-[#17251F]">
                                                            {file.name}
                                                        </span>
                                                        <span className="block text-[14px] text-[#5D6B63]">
                                                            {formatKilobytes(file.size)}
                                                        </span>
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => removeFile(index)}
                                                        aria-label={`Hapus ${file.name}`}
                                                        className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#C9D1C8] bg-white px-2.5 text-[14px] font-semibold text-[#25332C] transition-colors hover:border-[#B42318] hover:text-[#B42318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                                                    >
                                                        <TrashIcon className="h-4 w-4" />
                                                        Hapus
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="mt-2 text-[14px] leading-relaxed text-[#5D6B63]">
                                            Belum ada foto dipilih. Kamu bisa memilih beberapa foto sekaligus.
                                        </p>
                                    )}

                                    {photoErrors.length > 0 && (
                                        <p
                                            id="photo-files-error"
                                            role="alert"
                                            className="mt-2 text-[15px] font-medium text-[#B42318]"
                                        >
                                            {photoErrors.join(' ')}
                                        </p>
                                    )}
                                </div>
                            </section>

                            <section aria-labelledby="students-heading" className="border-t border-[#EDEFEA] pt-6">
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14603F] text-[15px] font-bold text-white"
                                    >
                                        2
                                    </span>
                                    <div>
                                        <h2
                                            id="students-heading"
                                            className="text-[18px] leading-tight font-semibold text-[#17251F]"
                                        >
                                            Pilih siswa
                                        </h2>
                                        <p className="mt-1 text-[15px] leading-relaxed text-[#5D6B63]">
                                            Satu foto bisa dihubungkan ke beberapa siswa, dan satu siswa bisa punya
                                            banyak foto.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 sm:pl-12">
                                    <StudentPicker
                                        students={students}
                                        selected={data.students}
                                        onChange={(ids) => setData('students', ids)}
                                        error={studentErrors.length > 0 ? studentErrors.join(' ') : undefined}
                                    />
                                </div>
                            </section>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-[#EDEFEA] bg-[#FBF9F4] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                            <Link href="/galeri" className={`${secondaryActionClass} w-full sm:w-auto`}>
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className={`${primaryActionClass} w-full sm:w-auto`}
                            >
                                <UploadIcon className="h-5 w-5" />
                                {processing ? 'Mengunggah…' : 'Unggah foto'}
                            </button>
                        </div>
                    </form>
                </div>
            </DashboardShell>
        </>
    );
}

function uniqueMessages(entries: Array<[string, string]>): string[] {
    return [...new Set(entries.map(([, message]) => message))];
}

function formatKilobytes(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    const kilobytes = bytes / 1024;

    return kilobytes >= 1024 ? `${(kilobytes / 1024).toFixed(1)} MB` : `${Math.round(kilobytes)} KB`;
}
