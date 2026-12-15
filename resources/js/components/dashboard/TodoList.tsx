import { Link } from '@inertiajs/react';

import type { TodoItem } from '../../types/dashboard';
import { AlertTriangleIcon, CameraIcon, ChevronRightIcon } from '../icons';
import { SectionCard } from './ui';

export function TodoList({ items }: { items: TodoItem[] }) {
    return (
        <SectionCard
            title="Perlu tindakan"
            description="Tindak lanjut yang menunggu"
            action={<span className="text-[14px] tabular-nums text-[#6B7A72]">{items.length} item</span>}
        >
            {items.length === 0 ? (
                <p className="px-5 py-6 text-[15px] text-[#5D6B63]">Semua tugas sudah selesai.</p>
            ) : (
                <ul className="divide-y divide-[#EDEFEA]">
                    {items.map((item) => {
                        const warning = item.tone === 'warning';

                        return (
                            <li key={item.id}>
                                <Link
                                    href={item.href}
                                    className="flex min-h-[72px] items-center gap-3 px-5 py-3 transition-colors hover:bg-[#FBF9F4] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#14603F]"
                                >
                                    <span
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                                            warning ? 'bg-[#FDF1EE] text-[#B42318]' : 'bg-[#F1F2EC] text-[#5D6B63]'
                                        }`}
                                    >
                                        {warning ? (
                                            <AlertTriangleIcon className="h-[18px] w-[18px]" />
                                        ) : (
                                            <CameraIcon className="h-[18px] w-[18px]" />
                                        )}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block text-[16px] leading-snug font-semibold text-[#17251F]">
                                            {item.title}
                                        </span>
                                        <span className="mt-0.5 block text-[14px] leading-snug text-[#5D6B63]">
                                            {item.detail}
                                        </span>
                                    </span>
                                    <ChevronRightIcon className="h-5 w-5 shrink-0 text-[#8A968E]" />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </SectionCard>
    );
}
