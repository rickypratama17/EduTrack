import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { FormField, primaryActionClass, secondaryActionClass } from '../../components/form';
import { PhotoThumbnail } from '../../components/gallery/PhotoThumbnail';
import { StudentPicker } from '../../components/gallery/StudentPicker';
import { ArrowLeftIcon, CalendarPlusIcon, CheckCircleIcon, TrashIcon } from '../../components/icons';
import type { ActivitiesCreateProps } from '../../types/activities';

export default function Create({ students, photos }: ActivitiesCreateProps) {
    const { data, setData, post, processing, errors, reset } = useForm('tambah-kegiatan', {
        title: '',
        category: '',
        activityDate: '',
        description: '',
        students: [] as number[],
        photoIds: [] as number[],
        photos: [] as File[],
    });

    const errorEntries = Object.entries(errors) as Array<[string, string]>;
    const uploadErrors = uniqueMessages(
        errorEntries.filter(([field]) => field === 'photos' || field.startsWith('photos.')),
    );
    const galleryErrors = uniqueMessages(
        errorEntries.filter(([field]) => field === 'photoIds' || field.startsWith('photoIds.')),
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

    function togglePhoto(id: number) {
        setData(
            'photoIds',
            data.photoIds.includes(id) ? data.photoIds.filter((photoId) => photoId !== id) : [...data.photoIds, id],
        );
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        post('/kegiatan', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    }

    return (
        <>
            <Head title="Tambah kegiatan" />

            <DashboardShell>
                <div className="mx-auto w-full max-w-[860px]">
                    <Link
                        href="/kegiatan"
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-[15px] font-semibold text-[#14603F] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        <ArrowLeftIcon className="h-4 w-4" />
                        Kembali ke daftar kegiatan
                    </Link>

                    <header className="mt-3">
                        <h1 className="text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                            Tambah kegiatan
                        </h1>
                        <p className="mt-2 text-[16px] leading-relaxed text-[#4B5B53]">
                            Catat kegiatan, pilih siswa peserta, lalu lampirkan foto baru atau pilih foto yang sudah ada
                            di galeri.
                        </p>
                    </header>

                    <form onSubmit={submit} noValidate className="mt-6 rounded-xl border border-[#E3E6DF] bg-white">
                        <div className="space-y-6 p-5 sm:p-6">
                            {errorEntries.length > 0 && (
                                <div
                                    role="alert"
                                    className="rounded-lg border border-[#F2C6C2] bg-[#FDF3F2] px-4 py-3 text-[15px] leading-relaxed font-medium text-[#B42318]"
                                >
                                    Periksa kembali data yang ditandai di bawah, lalu simpan lagi.
                                </div>
                            )}

                            <section aria-labelledby="activity-detail-heading">
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14603F] text-[15px] font-bold text-white"
                                    >
                                        1
                                    </span>
                                    <div>
                                        <h2
                                            id="activity-detail-heading"
                                            className="text-[18px] leading-tight font-semibold text-[#17251F]"
                                        >
                                            Detail kegiatan
                                        </h2>
                                        <p className="mt-1 text-[15px] leading-relaxed text-[#5D6B63]">
                                            Isi nama, tanggal, dan keterangan singkat kegiatan.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 space-y-5 sm:pl-12">
                                    <FormField
                                        id="title"
                                        name="title"
                                        label="Nama kegiatan"
                                        value={data.title}
                                        onChange={(event) => setData('title', event.target.value)}
                                        placeholder="Contoh: Pramuka siaga"
                                        maxLength={120}
                                        required
                                        autoFocus
                                        error={errors.title}
                                    />

                                    <div className="grid gap-5 sm:grid-cols-2">
                                        <FormField
                                            id="activity-date"
                                            name="activityDate"
                                            type="date"
                                            label="Tanggal kegiatan"
                                            value={data.activityDate}
                                            onChange={(event) => setData('activityDate', event.target.value)}
                                            required
                                            error={errors.activityDate}
                                        />

                                        <FormField
                                            id="category"
                                            name="category"
                                            label="Kategori (opsional)"
                                            value={data.category}
                                            onChange={(event) => setData('category', event.target.value)}
                                            placeholder="Contoh: Pramuka, Seni, Olahraga"
                                            maxLength={80}
                                            hint="Kategori membantu merapikan daftar kegiatan."
                                            error={errors.category}
                                        />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="description"
                                            className="mb-2 block text-[15px] font-semibold text-[#25332C]"
                                        >
                                            Deskripsi (opsional)
                                        </label>
                                        <textarea
                                            id="description"
                                            name="description"
                                            rows={4}
                                            value={data.description}
                                            onChange={(event) => setData('description', event.target.value)}
                                            placeholder="Ceritakan singkat kegiatan yang berlangsung"
                                            maxLength={2000}
                                            aria-invalid={Boolean(errors.description)}
                                            className="w-full rounded-lg border-2 border-[#C7CEC8] bg-white px-3.5 py-3 text-[16px] text-[#17251F] placeholder-[#6B7A72] transition-colors outline-none focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15 aria-[invalid=true]:border-[#D92D20]"
                                        />
                                        {errors.description ? (
                                            <p role="alert" className="mt-2 text-[15px] font-medium text-[#B42318]">
                                                {errors.description}
                                            </p>
                                        ) : (
                                            <p className="mt-2 text-[14px] leading-relaxed text-[#5D6B63]">
                                                Deskripsi maksimal 2000 karakter.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </section>

                            <section aria-labelledby="participants-heading" className="border-t border-[#EDEFEA] pt-6">
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14603F] text-[15px] font-bold text-white"
                                    >
                                        2
                                    </span>
                                    <div>
                                        <h2
                                            id="participants-heading"
                                            className="text-[18px] leading-tight font-semibold text-[#17251F]"
                                        >
                                            Siswa peserta (opsional)
                                        </h2>
                                        <p className="mt-1 text-[15px] leading-relaxed text-[#5D6B63]">
                                            Pilih siswa yang mengikuti kegiatan. Siswa peserta juga ditandai pada foto
                                            yang diunggah dari halaman ini.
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

                            <section aria-labelledby="photos-heading" className="border-t border-[#EDEFEA] pt-6">
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14603F] text-[15px] font-bold text-white"
                                    >
                                        3
                                    </span>
                                    <div>
                                        <h2
                                            id="photos-heading"
                                            className="text-[18px] leading-tight font-semibold text-[#17251F]"
                                        >
                                            Foto kegiatan
                                        </h2>
                                        <p className="mt-1 text-[15px] leading-relaxed text-[#5D6B63]">
                                            Unggah foto baru atau pilih foto yang sudah tersimpan di galeri. Semua foto
                                            kegiatan otomatis muncul di galeri.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 space-y-6 sm:pl-12">
                                    <div>
                                        <label
                                            htmlFor="photo-files"
                                            className="mb-2 block text-[15px] font-semibold text-[#25332C]"
                                        >
                                            Unggah foto baru
                                        </label>
                                        <input
                                            id="photo-files"
                                            name="photos[]"
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
                                            multiple
                                            onChange={(event) => selectFiles(event.target.files)}
                                            aria-invalid={uploadErrors.length > 0}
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
                                                Belum ada foto baru dipilih. Maksimal 10 foto, masing-masing 10 MB.
                                            </p>
                                        )}

                                        {uploadErrors.length > 0 && (
                                            <p role="alert" className="mt-2 text-[15px] font-medium text-[#B42318]">
                                                {uploadErrors.join(' ')}
                                            </p>
                                        )}
                                    </div>

                                    <div className="border-t border-[#EDEFEA] pt-5">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <p className="text-[15px] font-semibold text-[#25332C]">
                                                Atau pilih dari galeri
                                            </p>
                                            <span className="text-[14px] font-medium text-[#5D6B63]">
                                                {data.photoIds.length > 0
                                                    ? `${data.photoIds.length} foto dipilih`
                                                    : 'Belum ada foto galeri dipilih'}
                                            </span>
                                        </div>

                                        {photos.length === 0 ? (
                                            <p className="mt-3 rounded-lg border border-dashed border-[#C9D1C8] bg-[#FBF9F4] px-4 py-4 text-[15px] leading-relaxed text-[#4B5B53]">
                                                Galeri masih kosong.{' '}
                                                <Link
                                                    href="/galeri/upload"
                                                    className="font-semibold text-[#14603F] hover:underline"
                                                >
                                                    Unggah foto ke galeri
                                                </Link>{' '}
                                                terlebih dahulu, atau gunakan unggah foto baru di atas.
                                            </p>
                                        ) : (
                                            <ul className="mt-3 grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
                                                {photos.map((photo) => {
                                                    const checked = data.photoIds.includes(photo.id);

                                                    return (
                                                        <li key={photo.id}>
                                                            <label
                                                                className={`group relative block cursor-pointer overflow-hidden rounded-xl border-2 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#14603F] ${
                                                                    checked
                                                                        ? 'border-[#14603F]'
                                                                        : 'border-[#E3E6DF] hover:border-[#8A968E]'
                                                                }`}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={checked}
                                                                    onChange={() => togglePhoto(photo.id)}
                                                                    className="sr-only"
                                                                />
                                                                <PhotoThumbnail
                                                                    id={photo.id}
                                                                    alt={photo.originalName}
                                                                    className="aspect-[4/3]"
                                                                    zoomOnHover={false}
                                                                />
                                                                <span className="block truncate bg-white px-2 py-1.5 text-[13px] font-medium text-[#25332C]">
                                                                    {photo.originalName}
                                                                </span>
                                                                {checked && (
                                                                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-[#14603F] px-2 py-1 text-[12px] font-semibold text-white">
                                                                        <CheckCircleIcon className="h-3.5 w-3.5" />
                                                                        Dipilih
                                                                    </span>
                                                                )}
                                                            </label>
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        )}

                                        {galleryErrors.length > 0 && (
                                            <p role="alert" className="mt-2 text-[15px] font-medium text-[#B42318]">
                                                {galleryErrors.join(' ')}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </section>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-[#EDEFEA] bg-[#FBF9F4] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                            <Link href="/kegiatan" className={`${secondaryActionClass} w-full sm:w-auto`}>
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className={`${primaryActionClass} w-full sm:w-auto`}
                            >
                                <CalendarPlusIcon className="h-5 w-5" />
                                {processing ? 'Menyimpan…' : 'Simpan kegiatan'}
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
