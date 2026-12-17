import { Form, Link, usePage } from '@inertiajs/react';
import { type ComponentType, type ReactNode, useState } from 'react';

import { formatShortDate } from '../../lib/format';
import type { AuthUser, SharedProps } from '../../types/dashboard';
import {
    BookOpenIcon,
    CalendarIcon,
    ClipboardCheckIcon,
    CloseIcon,
    GridIcon,
    ImageIcon,
    LogOutIcon,
    MenuIcon,
    SettingsIcon,
    UsersIcon,
} from '../icons';
import { Avatar } from './Avatar';

interface NavItem {
    href: string;
    label: string;
    icon: ComponentType<{ className?: string }>;
}

const primaryNav: NavItem[] = [
    { href: '/dashboard', label: 'Dashboard', icon: GridIcon },
    { href: '/siswa', label: 'Siswa', icon: UsersIcon },
    { href: '/galeri', label: 'Galeri Foto', icon: ImageIcon },
    { href: '/kegiatan', label: 'Kegiatan', icon: CalendarIcon },
    { href: '/penilaian', label: 'Penilaian', icon: ClipboardCheckIcon },
];

const secondaryNav: NavItem = { href: '/pengaturan', label: 'Pengaturan', icon: SettingsIcon };

function isActive(href: string, path: string) {
    return href === '/dashboard' ? path === href : path === href || path.startsWith(`${href}/`);
}

function Brand() {
    return (
        <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
        >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#14603F] text-white">
                <BookOpenIcon className="h-6 w-6" />
            </span>
            <span className="min-w-0">
                <span className="block text-[18px] leading-tight font-bold text-[#14603F]">Jejak Belajar</span>
                <span className="block text-[13px] leading-tight text-[#5D6B63]">Sistem data siswa</span>
            </span>
        </Link>
    );
}

function NavLink({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-[16px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] ${
                active ? 'bg-[#E7F0EA] text-[#14603F]' : 'text-[#3F4E46] hover:bg-[#F1EFE8] hover:text-[#17251F]'
            }`}
        >
            <Icon className="h-5 w-5 shrink-0" />
            {item.label}
        </Link>
    );
}

function Account({ user, onNavigate }: { user: AuthUser | null; onNavigate?: () => void }) {
    const activeSince = user?.activated_at ?? user?.created_at ?? null;

    return (
        <div>
            <div className="flex items-center gap-3">
                <Avatar name={user?.name ?? 'Guru'} className="h-10 w-10 text-[14px]" />
                <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] leading-tight font-semibold text-[#17251F]">
                        {user?.name ?? 'Guru'}
                    </p>
                    <p className="truncate text-[13px] text-[#6B7A72]">{user?.role === 'admin' ? 'Admin' : 'Guru'}</p>
                </div>
            </div>

            {(activeSince || user?.expires_at) && (
                <div className="mt-2.5 space-y-0.5 rounded-lg bg-[#F4F7F3] px-2.5 py-1.5 text-[12px] font-medium text-[#14603F]">
                    {activeSince && <p>Aktif sejak {formatShortDate(activeSince)}</p>}
                    {user?.expires_at && <p>Berlaku s/d {formatShortDate(user.expires_at)}</p>}
                </div>
            )}

            <Form action="/logout" method="post" className="mt-3">
                {({ processing }) => (
                    <button
                        type="submit"
                        disabled={processing}
                        onClick={onNavigate}
                        className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-[15px] font-medium text-[#3F4E46] transition-colors hover:bg-[#F1EFE8] hover:text-[#17251F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <LogOutIcon className="h-[18px] w-[18px]" />
                        Keluar
                    </button>
                )}
            </Form>
        </div>
    );
}

interface DashboardShellProps {
    children: ReactNode;
    search?: ReactNode;
}

export default function DashboardShell({ children, search }: DashboardShellProps) {
    const page = usePage<SharedProps>();
    const user = page.props.auth?.user ?? null;
    const path = page.url.split('?')[0];
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div className="min-h-screen bg-[#F6F4EF] text-[#17251F] lg:h-screen lg:overflow-hidden">
            <div className="mx-auto flex min-h-screen w-full max-w-[1544px] lg:h-full lg:min-h-0">
                <aside className="hidden w-[264px] shrink-0 flex-col border-r border-[#E3E6DF] bg-[#FBF9F4] px-4 py-6 lg:flex lg:h-full lg:overflow-y-auto">
                    <Brand />

                    <nav aria-label="Menu utama" className="mt-8 flex flex-1 flex-col">
                        <p className="px-3 pb-2 text-[13px] font-semibold text-[#6B7A72]">Menu</p>
                        <div className="flex flex-col gap-1">
                            {primaryNav.map((item) => (
                                <NavLink key={item.href} item={item} active={isActive(item.href, path)} />
                            ))}
                        </div>

                        <div className="mt-auto border-t border-[#E3E6DF] pt-3">
                            <NavLink item={secondaryNav} active={isActive(secondaryNav.href, path)} />
                            <div className="mt-3 rounded-xl border border-[#E3E6DF] bg-white p-3">
                                <Account user={user} />
                            </div>
                        </div>
                    </nav>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col lg:h-full lg:min-h-0 lg:overflow-y-auto">
                    <header className="sticky top-0 z-30 border-b border-[#E3E6DF] bg-[#F6F4EF] px-4 py-3 sm:px-6 lg:px-8">
                        <div className="mx-auto flex w-full max-w-[1280px] items-center gap-3">
                            <div className="lg:hidden">
                                <Brand />
                            </div>

                            {search && <div className="hidden min-w-0 max-w-[560px] flex-1 lg:block">{search}</div>}

                            <button
                                type="button"
                                onClick={() => setMenuOpen((open) => !open)}
                                aria-expanded={menuOpen}
                                aria-controls="dashboard-mobile-menu"
                                className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#C9D1C8] bg-white px-3 text-[15px] font-semibold text-[#25332C] transition-colors hover:border-[#14603F] hover:text-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] lg:hidden"
                            >
                                {menuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
                                Menu
                            </button>
                        </div>

                        {search && <div className="mx-auto mt-3 w-full max-w-[1280px] lg:hidden">{search}</div>}

                        {menuOpen && (
                            <div
                                id="dashboard-mobile-menu"
                                className="mx-auto mt-3 w-full max-w-[1280px] rounded-xl border border-[#E3E6DF] bg-white p-3 lg:hidden"
                            >
                                <nav aria-label="Menu utama" className="flex flex-col gap-1">
                                    {primaryNav.map((item) => (
                                        <NavLink
                                            key={item.href}
                                            item={item}
                                            active={isActive(item.href, path)}
                                            onNavigate={() => setMenuOpen(false)}
                                        />
                                    ))}
                                    <div className="my-2 border-t border-[#EDEFEA]" />
                                    <NavLink
                                        item={secondaryNav}
                                        active={isActive(secondaryNav.href, path)}
                                        onNavigate={() => setMenuOpen(false)}
                                    />
                                </nav>
                                <div className="mt-3 border-t border-[#EDEFEA] pt-3">
                                    <Account user={user} onNavigate={() => setMenuOpen(false)} />
                                </div>
                            </div>
                        )}
                    </header>

                    <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                        {children}
                    </main>
                </div>
            </div>
        </div>
    );
}
