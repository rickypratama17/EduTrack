import { useMemo, useState } from 'react';

import type { GalleryPhoto } from '../../types/gallery';

export type StatusFilter = 'all' | 'linked' | 'unlinked';
export type StudentOption = { id: string; name: string };

export const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'Semua' },
    { value: 'linked', label: 'Sudah terhubung' },
    { value: 'unlinked', label: 'Belum terhubung' },
];

const normalize = (value: string) => value.toLowerCase().trim();

export function useGalleryFilters(photos: GalleryPhoto[]) {
    const [query, setQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [studentFilter, setStudentFilter] = useState('');

    const studentOptions = useMemo<StudentOption[]>(() => {
        const map = new Map<string, StudentOption>();
        photos.forEach((photo) =>
            photo.students.forEach((student) => {
                map.set(String(student.id), { id: String(student.id), name: student.name });
            }),
        );
        return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'id'));
    }, [photos]);

    const filteredPhotos = useMemo(() => {
        const keyword = normalize(query);

        return photos.filter((photo) => {
            if (statusFilter === 'linked' && photo.students.length === 0) return false;
            if (statusFilter === 'unlinked' && photo.students.length > 0) return false;
            if (studentFilter && !photo.students.some((s) => String(s.id) === studentFilter)) return false;

            if (keyword) {
                const haystack = [
                    photo.originalName,
                    ...photo.students.map((s) => s.name),
                    ...photo.activities.map((a) => a.title),
                ]
                    .map(normalize)
                    .join(' ');
                if (!haystack.includes(keyword)) return false;
            }

            return true;
        });
    }, [photos, query, statusFilter, studentFilter]);

    const hasActiveFilter = query !== '' || statusFilter !== 'all' || studentFilter !== '';

    function reset() {
        setQuery('');
        setStatusFilter('all');
        setStudentFilter('');
    }

    return {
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
    };
}

export type GalleryFilters = ReturnType<typeof useGalleryFilters>;
