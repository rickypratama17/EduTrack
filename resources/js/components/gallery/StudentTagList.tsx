import { Link } from '@inertiajs/react';

import type { GalleryPhoto } from '../../types/gallery';

type StudentTagListProps = {
    students: GalleryPhoto['students'];
    photoName: string;
    size?: 'sm' | 'md';
};

const SIZE_CLASSES = {
    sm: { tag: 'min-h-9 px-3 text-[14px]', empty: 'text-[14px]' },
    md: { tag: 'min-h-11 px-4 text-[16px]', empty: 'text-[16px]' },
} as const;

export function StudentTagList({ students, photoName, size = 'sm' }: StudentTagListProps) {
    const classes = SIZE_CLASSES[size];

    if (students.length === 0) {
        return <p className={`${classes.empty} leading-relaxed text-[#5D6B63]`}>Belum dihubungkan ke siswa.</p>;
    }

    return (
        <ul className="flex flex-wrap gap-2" aria-label={`Siswa pada ${photoName}`}>
            {students.map((student) => (
                <li key={student.id}>
                    <Link
                        href={`/siswa/${student.id}`}
                        className={`inline-flex items-center rounded-full border border-[#B7D7C5] bg-[#EAF4EE] font-semibold text-[#14603F] transition-colors hover:border-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] ${classes.tag}`}
                    >
                        {student.name}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
