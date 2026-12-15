import type { ScheduleEntry } from '../../types/dashboard';
import { ChevronRightIcon } from '../icons';
import { ActionLink, SectionCard, StatusText } from './ui';

export function ScheduleList({ entries }: { entries: ScheduleEntry[] }) {
    const groups = entries.reduce<{ day: string; entries: ScheduleEntry[] }[]>((groups, entry) => {
        const last = groups[groups.length - 1];

        if (last && last.day === entry.day) {
            last.entries.push(entry);
        } else {
            groups.push({ day: entry.day, entries: [entry] });
        }

        return groups;
    }, []);

    return (
        <SectionCard
            title="Jadwal pelajaran dan kegiatan"
            description="Hari ini dan beberapa hari ke depan"
            action={
                <ActionLink href="/kegiatan" variant="quiet">
                    Lihat semua
                    <ChevronRightIcon className="h-4 w-4" />
                </ActionLink>
            }
        >
            <div className="px-5 py-4">
                {groups.length === 0 && (
                    <p className="py-2 text-[15px] text-[#5D6B63]">Belum ada kegiatan yang dicatat.</p>
                )}
                {groups.map((group) => (
                    <div key={group.day} className="mt-5 first:mt-0">
                        <p className="text-[13px] font-semibold text-[#6B7A72]">{group.day}</p>
                        <ul className="mt-2 divide-y divide-[#EDEFEA]">
                            {group.entries.map((entry) => (
                                <li
                                    key={entry.id}
                                    className="flex flex-col gap-3 py-3 first:pt-0 sm:flex-row sm:items-center"
                                >
                                    <div className="flex w-[104px] shrink-0 items-baseline gap-2 whitespace-nowrap sm:w-[96px] sm:flex-col sm:items-start sm:gap-0">
                                        <span className="text-[18px] leading-none font-semibold tabular-nums text-[#17251F]">
                                            {entry.time}
                                        </span>
                                        <span className="text-[13px] text-[#6B7A72]">{entry.date}</span>
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="text-[16px] leading-snug font-semibold text-[#17251F]">
                                            {entry.subject}
                                        </p>
                                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-[#5D6B63]">
                                            <span>{entry.className}</span>
                                            <span aria-hidden="true" className="text-[#B7C0B9]">
                                                ·
                                            </span>
                                            <StatusText status={entry.status} />
                                        </p>
                                    </div>

                                    <ActionLink href={entry.href} className="shrink-0 self-start sm:self-auto">
                                        {entry.status === 'needs_grading'
                                            ? 'Input nilai'
                                            : entry.status === 'graded'
                                              ? 'Lihat nilai'
                                              : 'Buka'}
                                        <ChevronRightIcon className="h-4 w-4" />
                                    </ActionLink>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </SectionCard>
    );
}
