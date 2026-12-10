import { useMemo, useState } from 'react';

import type { GalleryStudentOption } from '../../types/gallery';
import { SearchIcon } from '../icons';

interface StudentPickerProps {
    students: GalleryStudentOption[];
    selected: number[];
    onChange: (ids: number[]) => void;
    error?: string;
}

export function StudentPicker({ students, selected, onChange, error }: StudentPickerProps) {
    const [query, setQuery] = useState('');

    const trimmed = query.trim().toLowerCase();
    const results = useMemo(
        () =>
            trimmed
                ? students.filter(
                      (student) =>
                          student.name.toLowerCase().includes(trimmed) ||
                          student.academicYear.toLowerCase().includes(trimmed),
                  )
                : students,
        [students, trimmed],
    );

    const selectedStudents = selected
        .map((id) => students.find((student) => student.id === id))
        .filter((student): student is GalleryStudentOption => Boolean(student));

    function toggle(id: number) {
        onChange(selected.includes(id) ? selected.filter((selectedId) => selectedId !== id) : [...selected, id]);
    }

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="student-search" className="text-[15px] font-semibold text-[#25332C]">
                    Pilih siswa
                </label>
                <span className="text-[14px] font-medium text-[#5D6B63]">
                    {selected.length > 0 ? `${selected.length} siswa dipilih` : 'Belum ada siswa dipilih'}
                </span>
            </div>

            {selectedStudents.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Siswa yang dipilih">
                    {selectedStudents.map((student) => (
                        <li key={student.id}>
                            <button
                                type="button"
                                onClick={() => toggle(student.id)}
                                aria-label={`Hapus ${student.name} dari pilihan`}
                                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#B7D7C5] bg-[#EAF4EE] px-3 text-[14px] font-semibold text-[#14603F] transition-colors hover:border-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                            >
                                {student.name}
                                <span aria-hidden="true" className="text-[16px] leading-none">
                                    ×
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <div className="relative mt-3">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-[#6B7A72]" />
                <input
                    id="student-search"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Cari nama atau tahun ajaran"
                    autoComplete="off"
                    className="h-12 w-full rounded-lg border-2 border-[#C7CEC8] bg-white pr-3 pl-10 text-[16px] text-[#17251F] placeholder-[#6B7A72] transition-colors outline-none focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15"
                />
            </div>

            {students.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-[#C9D1C8] bg-[#FBF9F4] px-4 py-4 text-[15px] leading-relaxed text-[#4B5B53]">
                    Belum ada siswa. Tambahkan siswa terlebih dahulu sebelum mengunggah foto.
                </p>
            ) : (
                <ul className="mt-3 max-h-[320px] divide-y divide-[#EDEFEA] overflow-y-auto rounded-lg border border-[#DDE1D9] bg-white">
                    {results.length === 0 ? (
                        <li className="px-4 py-4 text-[15px] text-[#5D6B63]">Tidak ada siswa yang cocok.</li>
                    ) : (
                        results.map((student) => {
                            const checked = selected.includes(student.id);

                            return (
                                <li key={student.id}>
                                    <label
                                        className={`flex min-h-[56px] cursor-pointer items-center gap-3 px-4 py-3 transition-colors ${
                                            checked ? 'bg-[#F4F7F3]' : 'hover:bg-[#FBF9F4]'
                                        }`}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggle(student.id)}
                                            className="h-5 w-5 shrink-0 rounded border-2 border-[#8A968E] accent-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[16px] font-medium text-[#17251F]">
                                                {student.name}
                                            </span>
                                            <span className="block text-[14px] text-[#5D6B63]">
                                                Tahun ajaran {student.academicYear}
                                            </span>
                                        </span>
                                    </label>
                                </li>
                            );
                        })
                    )}
                </ul>
            )}

            {error && (
                <p role="alert" className="mt-2 text-[15px] font-medium text-[#B42318]">
                    {error}
                </p>
            )}
        </div>
    );
}
