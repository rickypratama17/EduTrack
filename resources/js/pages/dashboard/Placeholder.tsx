import { Head } from '@inertiajs/react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { ActionLink, SectionCard } from '../../components/dashboard/ui';
import { BookOpenIcon } from '../../components/icons';

export default function Placeholder({ title, description }: { title: string; description: string }) {
    return (
        <>
            <Head title={title} />

            <DashboardShell>
                <div className="mx-auto w-full max-w-[720px] py-6">
                    <SectionCard title={title} description={description}>
                        <div className="flex flex-col items-center px-6 py-12 text-center">
                            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F1F2EC] text-[#5D6B63]">
                                <BookOpenIcon className="h-7 w-7" />
                            </span>
                            <p className="mt-4 max-w-[420px] text-[16px] leading-relaxed text-[#4B5B53]">
                                Halaman ini belum tersedia. Dashboard sudah siap dipakai, bagian ini akan menyusul.
                            </p>
                            <ActionLink href="/dashboard" variant="primary" className="mt-6">
                                Kembali ke Dashboard
                            </ActionLink>
                        </div>
                    </SectionCard>
                </div>
            </DashboardShell>
        </>
    );
}
