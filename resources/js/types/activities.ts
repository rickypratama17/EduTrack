export interface ActivityPhotoLink {
    id: number;
    originalName: string;
}

export interface ActivityStudentLink {
    id: number;
    name: string;
}

export interface ActivityCard {
    id: number;
    title: string;
    category: string | null;
    description: string | null;
    activityDate: string;
    photos: ActivityPhotoLink[];
    students: ActivityStudentLink[];
}

export interface ActivitiesIndexProps {
    activities: ActivityCard[];
    totalActivities: number;
}

export interface ActivityStudentOption {
    id: number;
    name: string;
    academicYear: string;
}

export interface ActivityPhotoOption {
    id: number;
    originalName: string;
}

export interface ActivitiesCreateProps {
    students: ActivityStudentOption[];
    photos: ActivityPhotoOption[];
}
