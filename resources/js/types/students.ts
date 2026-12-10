export interface StudentListItem {
    id: number;
    name: string;
}

export interface AcademicYearGroup {
    id: number;
    name: string;
    students: StudentListItem[];
}

export interface StudentsIndexProps {
    years: AcademicYearGroup[];
    totalStudents: number;
}

export interface StudentsCreateProps {
    years: string[];
}

export interface StudentPhoto {
    id: number;
    originalName: string;
}

export interface StudentProfile {
    id: number;
    name: string;
    academicYear: string;
    photos: StudentPhoto[];
}

export interface StudentsShowProps {
    student: StudentProfile;
}
