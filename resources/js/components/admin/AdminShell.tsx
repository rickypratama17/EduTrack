import { Form, Link, usePage } from '@inertiajs/react';
import type { ComponentType, ReactNode } from 'react';

import type { SharedProps } from '../../types/dashboard';
import { Avatar } from '../dashboard/Avatar';
import { BookOpenIcon, GridIcon, LogOutIcon, UsersIcon } from '../icons';

interface AdminNavItem {
    href: string;
    label: string;
    icon: ComponentType<{ className?: string }>;
}

const adminNav: AdminNavItem[] = [
    { href: '/admin/dashboard', label: 'Ringkasan', icon: GridIcon },
    { href: '/admin/pengguna', label: 'Pengguna', icon: UsersIcon },
];

function isActive(href: string, path: string) {
    return path === href || path.startsWith(`${href}/`);
}

/** Admins manage the platform, so their layout pairs a short nav with the account header. */
export default function AdminShell({ children }: { children: ReactNode }) {
    const page = usePage<SharedProps>();
    const user = page.props.auth?.user ?? null;
    const path = page.url.split('?')[0];

    return (
        <div className="min-h-screen bg-[#F6F4EF] text-[#17251F]">
            <header className="border-b border-[#E3E6DF] bg-[#FBF9F4]">
                <div className="mx-auto flex w-full max-w-[1120px] items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
                    <Link
                        href="/admin/dashboard"
                        className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#14603F] text-white">
                            <BookOpenIcon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0">
                            <span className="block text-[17px] leading-tight font-bold text-[#14603F]">
                                Jejak Belajar
                            </span>
                            <span className="block text-[13px] leading-tight text-[#5D6B63]">Panel admin</span>
                        </span>
                    </Link>

                    <nav aria-label="Navigasi admin" className="ml-4 hidden items-center gap-1 sm:flex">
                        {adminNav.map((item) => (
                            <AdminNavLink key={item.href} item={item} active={isActive(item.href, path)} />
                        ))}
                    </nav>

                    <div className="ml-auto flex items-center gap-3">
                        <div className="hidden items-center gap-2.5 sm:flex">
                            <Avatar name={user?.name ?? 'Admin'} className="h-9 w-9 text-[13px]" />
                            <span className="max-w-[200px] truncate text-[15px] font-semibold text-[#17251F]">
                                {user?.name ?? 'Admin'}
                            </span>
                        </div>

                        <Form action="/logout" method="post">
                            {({ processing }) => (
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#C9D1C8] bg-white px-3 text-[15px] font-semibold text-[#25332C] transition-colors hover:border-[#14603F] hover:text-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <LogOutIcon className="h-[18px] w-[18px]" />
                                    Keluar
                                </button>
                            )}
                        </Form>
                    </div>
                </div>

                <nav
                    aria-label="Navigasi admin"
                    className="mx-auto flex w-full max-w-[1120px] items-center gap-1 overflow-x-auto px-4 pb-2 sm:hidden"
                >
                    {adminNav.map((item) => (
                        <AdminNavLink key={item.href} item={item} active={isActive(item.href, path)} />
                    ))}
                </nav>
            </header>

            <main className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
    );
}

function AdminNavLink({ item, active }: { item: AdminNavItem; active: boolean }) {
    const Icon = item.icon;

    return (
        <Link
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-[15px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F] ${
                active ? 'bg-[#E7F0EA] text-[#14603F]' : 'text-[#3F4E46] hover:bg-[#F1EFE8] hover:text-[#17251F]'
            }`}
        >
            <Icon className="h-[18px] w-[18px]" />
            {item.label}
        </Link>
    );
}
