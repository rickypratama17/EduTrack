export interface GalleryStudentLink {
    id: number;
    name: string;
}

export interface GalleryActivityLink {
    id: number;
    title: string;
}

export interface GalleryPhoto {
    id: number;
    originalName: string;
    sizeKilobytes: number;
    students: GalleryStudentLink[];
    activities: GalleryActivityLink[];
}

export interface GalleryIndexProps {
    photos: GalleryPhoto[];
    totalPhotos: number;
}

export interface GalleryStudentOption {
    id: number;
    name: string;
    academicYear: string;
}

export interface GalleryCreateProps {
    students: GalleryStudentOption[];
    selectedStudent: number | null;
}
