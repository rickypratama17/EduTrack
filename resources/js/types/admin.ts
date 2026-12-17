import type { UserRole, UserStatus } from './dashboard';

export interface AdminUserRow {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    viaGoogle: boolean;
    registeredAt: string;
    activatedAt: string | null;
    expiresAt: string | null;
}

export interface AdminUsersIndexProps {
    users: AdminUserRow[];
    pendingCount: number;
}
