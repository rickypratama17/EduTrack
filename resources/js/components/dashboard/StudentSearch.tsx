import { Link } from '@inertiajs/react';
import { type FocusEvent, useRef, useState } from 'react';

import type { StudentSummary } from '../../types/dashboard';
import { CameraIcon, ChevronRightIcon, SearchIcon } from '../icons';
import { Avatar } from './Avatar';

export function StudentSearch({ students }: { students: StudentSummary[] }) {
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const trimmed = query.trim();
    const results = trimmed
        ? students.filter((student) => student.name.toLowerCase().includes(trimmed.toLowerCase())).slice(0, 6)
        : [];
    const showResults = open && trimmed.length > 0;

    function handleBlur(event: FocusEvent<HTMLDivElement>) {
        if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
            setOpen(false);
        }
    }

    return (
        <div ref={containerRef} className="relative" onBlur={handleBlur}>
            <form action="/siswa" method="get" role="search" onSubmit={() => setOpen(false)}>
                <label htmlFor="student-search" className="sr-only">
                    Cari siswa
                </label>
                <div className="relative">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-[#6B7A72]" />
                    <input
                        id="student-search"
                        name="q"
                        type="search"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setOpen(true);
                        }}
                        onFocus={() => setOpen(true)}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') {
                                setOpen(false);
                            }
                        }}
                        placeholder="Cari nama siswa"
                        autoComplete="off"
                        aria-expanded={showResults}
                        aria-controls={showResults ? 'student-search-results' : undefined}
                        className="h-11 w-full rounded-lg border border-[#CDD4CB] bg-white pr-3 pl-10 text-[16px] text-[#17251F] placeholder-[#7A877F] outline-none transition-colors focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15"
                    />
                </div>
            </form>

            <p className="sr-only" aria-live="polite">
                {showResults ? `${results.length} siswa ditemukan` : ''}
            </p>

            {showResults && (
                <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-xl border border-[#DDE1D9] bg-white shadow-[0_12px_32px_-16px_rgba(16,24,40,0.35)]">
                    {results.length === 0 ? (
                        <p className="px-4 py-4 text-[15px] text-[#5D6B63]">Tidak ada siswa yang cocok.</p>
                    ) : (
                        <ul
                            id="student-search-results"
                            className="max-h-[320px] divide-y divide-[#EDEFEA] overflow-y-auto"
                        >
                            {results.map((student) => (
                                <li key={student.id}>
                                    <Link
                                        href={`/siswa/${student.id}`}
                                        onClick={() => setOpen(false)}
                                        className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#FBF9F4] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#14603F]"
                                    >
                                        <Avatar name={student.name} className="h-9 w-9 text-[13px]" />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[15px] font-semibold text-[#17251F]">
                                                {student.name}
                                            </span>
                                            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#5D6B63]">
                                                <span>{student.className}</span>
                                                {!student.hasPhoto && (
                                                    <span className="inline-flex items-center gap-1 text-[#8A5A00]">
                                                        <CameraIcon className="h-3.5 w-3.5" />
                                                        Belum ada foto
                                                    </span>
                                                )}
                                            </span>
                                        </span>
                                        {student.average !== null && (
                                            <span className="text-[13px] font-semibold tabular-nums text-[#17251F]">
                                                {student.average}
                                            </span>
                                        )}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}

                    <Link
                        href={`/siswa?q=${encodeURIComponent(trimmed)}`}
                        onClick={() => setOpen(false)}
                        className="flex min-h-11 items-center justify-between border-t border-[#EDEFEA] px-4 text-[14px] font-semibold text-[#14603F] transition-colors hover:bg-[#F4F7F3] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#14603F]"
                    >
                        Cari di semua siswa
                        <ChevronRightIcon className="h-4 w-4" />
                    </Link>
                </div>
            )}
        </div>
    );
}
