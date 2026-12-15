import { useId } from 'react';

import { STATUS_OPTIONS, type GalleryFilters } from './useGalleryFilters';

type GalleryFilterBarProps = {
    filters: GalleryFilters;
    totalCount: number;
};

const FIELD_CLASS =
    'min-h-12 w-full rounded-lg border border-[#C9D1C8] bg-white text-[16px] text-[#17251F] focus-visible:border-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]';

export function GalleryFilterBar({ filters, totalCount }: GalleryFilterBarProps) {
    const searchId = useId();
    const studentId = useId();

    const {
        query,
        setQuery,
        statusFilter,
        setStatusFilter,
        studentFilter,
        setStudentFilter,
        studentOptions,
        filteredPhotos,
        hasActiveFilter,
        reset,
    } = filters;

    return (
        <section
            aria-label="Cari dan filter foto"
            className="space-y-4 rounded-xl border border-[#E3E6DF] bg-white p-4"
        >
            <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
                <div>
                    <label htmlFor={searchId} className="text-[15px] font-semibold text-[#17251F]">
                        Cari foto atau siswa
                    </label>
                    <div className="relative mt-2">
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-[#5D6B63]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m20 20-3.5-3.5" />
                        </svg>
                        <input
                            id={searchId}
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Ketik nama siswa atau nama file"
                            className={`${FIELD_CLASS} pr-4 pl-10 placeholder:text-[#7B877F]`}
                        />
                    </div>
                </div>

                <div>
                    <label htmlFor={studentId} className="text-[15px] font-semibold text-[#17251F]">
                        Siswa
                    </label>
                    <select
                        id={studentId}
                        value={studentFilter}
                        onChange={(event) => setStudentFilter(event.target.value)}
                        className={`${FIELD_CLASS} mt-2 px-3`}
                    >
                        <option value="">Semua siswa</option>
                        {studentOptions.map((student) => (
                            <option key={student.id} value={student.id}>
                                {student.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="group" aria-label="Status koneksi siswa" className="flex flex-wrap gap-2">
                    {STATUS_OPTIONS.map((option) => {
                        const selected = statusFilter === option.value;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => setStatusFilter(option.value)}
                                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] ${
                                    selected
                                        ? 'border-[#14603F] bg-[#14603F] text-white'
                                        : 'border-[#C9D1C8] bg-white text-[#17251F] hover:border-[#14603F]'
                                }`}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex items-center gap-4">
                    <p aria-live="polite" className="text-[15px] text-[#4B5B53]">
                        Menampilkan <strong className="text-[#17251F]">{filteredPhotos.length}</strong> dari{' '}
                        {totalCount} foto
                    </p>
                    {hasActiveFilter && (
                        <button
                            type="button"
                            onClick={reset}
                            className="min-h-11 rounded-lg px-3 text-[15px] font-semibold text-[#14603F] underline underline-offset-2 hover:bg-[#EAF4EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                        >
                            Atur ulang
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
}
