import type { UserStatus } from './dashboard';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired';

export interface AdminDashboardStat {
    teachers: number;
    pending: number;
    revenueMonth: number;
    activeTeachers: number;
    storageBytes: number;
    storageLimitBytes: number;
    storagePercent: number;
}

export interface PendingApproval {
    id: number;
    name: string;
    email: string;
    viaGoogle: boolean;
    registeredAt: string;
    waitingHours: number;
}

export interface PaidWithoutAccess {
    name: string;
    orderId: string;
    paidAt: string | null;
}

export interface PaymentAttention {
    stalePending: number;
    failed: number;
    expired: number;
    paidWithoutAccess: number;
    staleHours: number;
    users: PaidWithoutAccess[];
}

export interface ChartBar {
    label: string;
    value: number;
}

export interface FunnelStep {
    label: string;
    count: number;
    percent: number;
}

export interface UserBreakdown {
    total: number;
    admins: number;
    teachers: number;
    pending: number;
    approved: number;
    rejected: number;
    viaGoogle: number;
    viaEmail: number;
    active7: number;
    active30: number;
}

export interface TransactionRow {
    orderId: string;
    userName: string;
    amount: number;
    status: PaymentStatus;
    createdAt: string;
}

export interface PaymentStats {
    today: number;
    month: number;
    total: number;
    paid: number;
    pending: number;
    failed: number;
    expired: number;
    recent: TransactionRow[];
}

export interface ContentStats {
    students: number;
    academicYears: number;
    photos: number;
    activities: number;
    assessments: number;
    newStudents: number;
    newPhotos: number;
    newActivities: number;
    newAssessments: number;
    averageStudentsPerTeacher: number;
}

export interface AdoptionStat {
    label: string;
    teachers: number;
    percent: number;
}

export interface TeacherUsage {
    name: string;
    students: number;
    photos: number;
    activities: number;
    assessments: number;
    total: number;
}

export interface NamedUser {
    name: string;
    email: string;
}

export interface GradeStat {
    grade: string;
    label: string;
    count: number;
    percent: number;
}

export interface AssessmentStats {
    templatesTotal: number;
    templatesStarter: number;
    templatesCustom: number;
    gradedTeachers: number;
    teachersTotal: number;
    gradedPercent: number;
    distribution: GradeStat[];
}

export interface HealthStats {
    version: string;
    storageMode: string;
    queueJobs: number;
    failedJobs: number;
}

export interface StorageUser {
    name: string;
    bytes: number;
    photos: number;
}

export interface AuditEntry {
    id: number;
    actor: string;
    target: string;
    action: string;
    fromValue: string;
    toValue: string;
    at: string;
}

export interface RegistrationEntry {
    name: string;
    email: string;
    viaGoogle: boolean;
    status: UserStatus;
    at: string;
}

export interface PaymentEventRow {
    orderId: string;
    status: string;
    source: string;
    at: string;
}

export interface AdminDashboardProps {
    generatedAt: string;
    stats: AdminDashboardStat;
    pendingUsers: PendingApproval[];
    paymentsAttention: PaymentAttention;
    signupChart: ChartBar[];
    revenueChart: ChartBar[];
    funnel: FunnelStep[];
    averageActivationHours: number | null;
    users: UserBreakdown;
    payments: PaymentStats;
    content: ContentStats;
    adoption: AdoptionStat[];
    topTeachers: TeacherUsage[];
    emptyTeachers: NamedUser[];
    assessments: AssessmentStats;
    health: HealthStats;
    storageUsers: StorageUser[];
    audit: AuditEntry[];
    registrations: RegistrationEntry[];
    paymentEvents: PaymentEventRow[];
}
