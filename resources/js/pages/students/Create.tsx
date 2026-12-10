import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { FormField, primaryActionClass, secondaryActionClass } from '../../components/form';
import { ArrowLeftIcon, PlusIcon, TrashIcon, UserPlusIcon } from '../../components/icons';
import type { StudentsCreateProps } from '../../types/students';

export default function Create({ years }: StudentsCreateProps) {
    const { data, setData, post, processing, errors, reset } = useForm('tambah-siswa', {
        year: '',
        names: [''],
    });
    const errorMap = errors as Record<string, string | undefined>;
    const errorCount = Object.keys(errors).length;

    function updateName(index: number, value: string) {
        const names = [...data.names];
        names[index] = value;
        setData('names', names);
    }

    function addRow() {
        setData('names', [...data.names, '']);
    }

    function removeRow(index: number) {
        setData(
            'names',
            data.names.filter((_, position) => position !== index),
        );
    }

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        post('/siswa', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    }

    return (
        <>
            <Head title="Tambah siswa" />

            <DashboardShell>
                <div className="mx-auto w-full max-w-[760px]">
                    <Link
                        href="/siswa"
                        className="inline-flex min-h-11 items-center gap-2 rounded-lg px-1 text-[15px] font-semibold text-[#14603F] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        <ArrowLeftIcon className="h-4 w-4" />
                        Kembali ke data siswa
                    </Link>

                    <header className="mt-3">
                        <h1 className="text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                            Tambah siswa
                        </h1>
                        <p className="mt-2 text-[16px] leading-relaxed text-[#4B5B53]">
                            Isi tahun ajaran terlebih dahulu, lalu masukkan nama siswa yang terdaftar pada tahun ajaran
                            tersebut.
                        </p>
                    </header>

                    <form onSubmit={submit} noValidate className="mt-6 rounded-xl border border-[#E3E6DF] bg-white">
                        <div className="space-y-6 p-5 sm:p-6">
                            {errorCount > 0 && (
                                <div
                                    role="alert"
                                    className="rounded-lg border border-[#F2C6C2] bg-[#FDF3F2] px-4 py-3 text-[15px] leading-relaxed font-medium text-[#B42318]"
                                >
                                    Periksa kembali data yang ditandai di bawah, lalu simpan lagi.
                                </div>
                            )}

                            <section aria-labelledby="academic-year-heading">
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14603F] text-[15px] font-bold text-white"
                                    >
                                        1
                                    </span>
                                    <div>
                                        <h2
                                            id="academic-year-heading"
                                            className="text-[18px] leading-tight font-semibold text-[#17251F]"
                                        >
                                            Tahun ajaran
                                        </h2>
                                        <p className="mt-1 text-[15px] leading-relaxed text-[#5D6B63]">
                                            Pilih tahun ajaran yang sudah ada atau ketik tahun ajaran baru.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 sm:pl-12">
                                    <FormField
                                        id="year"
                                        name="year"
                                        label="Tahun ajaran"
                                        value={data.year}
                                        onChange={(event) => setData('year', event.target.value)}
                                        list="academic-years"
                                        placeholder="Contoh: 2025/2026"
                                        hint="Gunakan format tahun ajaran yang biasa dipakai sekolah, misalnya 2025/2026."
                                        autoComplete="off"
                                        maxLength={50}
                                        required
                                        autoFocus
                                        error={errors.year}
                                    />
                                    <datalist id="academic-years">
                                        {years.map((year) => (
                                            <option key={year} value={year} />
                                        ))}
                                    </datalist>
                                </div>
                            </section>

                            <section aria-labelledby="student-names-heading" className="border-t border-[#EDEFEA] pt-6">
                                <div className="flex items-start gap-3">
                                    <span
                                        aria-hidden="true"
                                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#14603F] text-[15px] font-bold text-white"
                                    >
                                        2
                                    </span>
                                    <div>
                                        <h2
                                            id="student-names-heading"
                                            className="text-[18px] leading-tight font-semibold text-[#17251F]"
                                        >
                                            Nama siswa
                                        </h2>
                                        <p className="mt-1 text-[15px] leading-relaxed text-[#5D6B63]">
                                            Masukkan satu nama per baris. Tambahkan baris bila siswa lebih dari satu.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-4 space-y-4 sm:pl-12">
                                    {data.names.map((name, index) => (
                                        <div key={index} className="flex items-end gap-2">
                                            <div className="min-w-0 flex-1">
                                                <FormField
                                                    id={`student-name-${index}`}
                                                    name="names[]"
                                                    label={`Siswa ${index + 1}`}
                                                    value={name}
                                                    onChange={(event) => updateName(index, event.target.value)}
                                                    placeholder="Nama lengkap siswa"
                                                    autoComplete="off"
                                                    maxLength={255}
                                                    required
                                                    error={errorMap[`names.${index}`]}
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => removeRow(index)}
                                                disabled={data.names.length === 1}
                                                aria-label={`Hapus siswa ${index + 1}`}
                                                className="mb-0 inline-flex h-12 shrink-0 items-center gap-1.5 rounded-lg border border-[#C9D1C8] bg-white px-3 text-[15px] font-semibold text-[#25332C] transition-colors hover:border-[#B42318] hover:text-[#B42318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-[#C9D1C8] disabled:hover:text-[#25332C]"
                                            >
                                                <TrashIcon className="h-4 w-4" />
                                                Hapus
                                            </button>
                                        </div>
                                    ))}

                                    {errors.names && (
                                        <p role="alert" className="text-[15px] font-medium text-[#B42318]">
                                            {errors.names}
                                        </p>
                                    )}

                                    <button
                                        type="button"
                                        onClick={addRow}
                                        className={`${secondaryActionClass} w-full sm:w-auto`}
                                    >
                                        <PlusIcon className="h-5 w-5" />
                                        Tambah baris
                                    </button>
                                </div>
                            </section>
                        </div>

                        <div className="flex flex-col-reverse gap-3 border-t border-[#EDEFEA] bg-[#FBF9F4] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                            <Link href="/siswa" className={`${secondaryActionClass} w-full sm:w-auto`}>
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing}
                                className={`${primaryActionClass} w-full sm:w-auto`}
                            >
                                <UserPlusIcon className="h-5 w-5" />
                                {processing ? 'Menyimpan…' : 'Simpan siswa'}
                            </button>
                        </div>
                    </form>
                </div>
            </DashboardShell>
        </>
    );
}
