export type UserRole = 'admin' | 'user';

export type UserStatus = 'pending' | 'approved' | 'rejected';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    activated_at?: string | null;
    expires_at?: string | null;
    created_at?: string;
}

export type BannerTone = 'success' | 'error' | 'warning' | 'info';

export interface SharedProps {
    auth: {
        user: AuthUser | null;
    };
    status?: string | null;
    statusTone?: BannerTone | null;
    [key: string]: unknown;
}

export type StatTone = 'default' | 'attention';

export interface DashboardStat {
    label: string;
    value: number;
    hint: string;
    tone: StatTone;
}

export type QuickActionIcon = 'student' | 'photo' | 'activity' | 'grade';

export interface QuickAction {
    label: string;
    description: string;
    href: string;
    icon: QuickActionIcon;
    primary: boolean;
}

export type TodoTone = 'warning' | 'info';

export interface TodoItem {
    id: string;
    title: string;
    detail: string;
    href: string;
    tone: TodoTone;
}

export type ScheduleStatus = 'needs_grading' | 'graded' | 'upcoming';

export interface ScheduleEntry {
    id: string;
    day: string;
    date: string;
    time: string;
    subject: string;
    className: string;
    status: ScheduleStatus;
    href: string;
}

export type ActivityKind = 'grade' | 'photo' | 'activity' | 'student';

export interface ActivityEntry {
    id: string;
    text: string;
    time: string;
    kind: ActivityKind;
}

export interface StudentSummary {
    id: number;
    name: string;
    className: string;
    hasPhoto: boolean;
    average: number | null;
}

export interface SubjectAverage {
    subject: string;
    average: number;
}

export interface BelowStandardStudent {
    id: number;
    name: string;
    subject: string;
    score: number;
}

export interface DashboardData {
    className: string;
    studentCount: number;
    stats: DashboardStat[];
    quickActions: QuickAction[];
    todos: TodoItem[];
    schedule: ScheduleEntry[];
    activities: ActivityEntry[];
    students: StudentSummary[];
    subjects: SubjectAverage[];
    belowStandard: BelowStandardStudent[];
    standard: number;
}
