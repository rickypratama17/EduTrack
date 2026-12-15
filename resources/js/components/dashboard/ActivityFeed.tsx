import type { ActivityEntry, ActivityKind } from '../../types/dashboard';
import { CalendarIcon, CameraIcon, ClipboardCheckIcon, UsersIcon } from '../icons';
import { SectionCard } from './ui';

const icons = {
    grade: ClipboardCheckIcon,
    photo: CameraIcon,
    activity: CalendarIcon,
    student: UsersIcon,
} satisfies Record<ActivityKind, typeof ClipboardCheckIcon>;

export function ActivityFeed({ items }: { items: ActivityEntry[] }) {
    return (
        <SectionCard title="Aktivitas terbaru" description="Catatan pekerjaan yang baru disimpan">
            {items.length === 0 ? (
                <p className="px-5 py-6 text-[15px] text-[#5D6B63]">Belum ada aktivitas tercatat.</p>
            ) : (
                <ul className="divide-y divide-[#EDEFEA]">
                    {items.map((item) => {
                        const Icon = icons[item.kind];

                        return (
                            <li key={item.id} className="flex items-start gap-3 px-5 py-3.5">
                                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F2EC] text-[#5D6B63]">
                                    <Icon className="h-4 w-4" />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-[15px] leading-snug text-[#25332C]">{item.text}</p>
                                    <p className="mt-1 text-[13px] text-[#6B7A72]">{item.time}</p>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </SectionCard>
    );
}
