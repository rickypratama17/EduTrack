import type { BelowStandardStudent, SubjectAverage } from '../../types/dashboard';
import { AlertTriangleIcon } from '../icons';
import { SectionCard } from './ui';

interface GradeSummaryProps {
    subjects: SubjectAverage[];
    belowStandard: BelowStandardStudent[];
    standard: number;
}

export function GradeSummary({ subjects, belowStandard, standard }: GradeSummaryProps) {
    return (
        <SectionCard title="Ringkasan penilaian" description={`Rata-rata kelas per pelajaran · KKM ${standard}`}>
            <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <div>
                    {subjects.length === 0 ? (
                        <p className="text-[15px] text-[#5D6B63]">Belum ada data penilaian.</p>
                    ) : (
                        <>
                            <ul className="space-y-3">
                                {subjects.map((subject) => (
                                    <li
                                        key={subject.subject}
                                        className="grid grid-cols-[minmax(0,104px)_minmax(0,1fr)_40px] items-center gap-3 sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)_48px]"
                                    >
                                        <span className="text-[15px] leading-snug text-[#25332C]">
                                            {subject.subject}
                                        </span>
                                        <span
                                            className="h-2.5 overflow-hidden rounded-full bg-[#EDEFE8]"
                                            aria-hidden="true"
                                        >
                                            <span
                                                className="block h-full rounded-full bg-[#14603F]"
                                                style={{ width: `${clamp(subject.average)}%` }}
                                            />
                                        </span>
                                        <span className="text-right text-[15px] font-semibold tabular-nums text-[#17251F]">
                                            {subject.average}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            <p className="mt-4 text-[13px] text-[#6B7A72]">Skala nilai 0–100</p>
                        </>
                    )}
                </div>

                <div className="rounded-lg border border-[#EDEFEA] bg-[#FBF9F4] p-4">
                    <p className="text-[15px] font-semibold text-[#17251F]">Di bawah standar</p>
                    <p className="mt-1 text-[13px] text-[#6B7A72]">Nilai di bawah KKM {standard}</p>
                    <ul className="mt-3 space-y-3">
                        {belowStandard.length === 0 && (
                            <li className="text-[14px] text-[#5D6B63]">Belum ada siswa di bawah KKM.</li>
                        )}
                        {belowStandard.map((student) => (
                            <li key={student.id} className="flex items-start gap-2.5">
                                <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#B42318]" />
                                <div className="min-w-0">
                                    <p className="text-[15px] leading-snug font-medium text-[#17251F]">
                                        {student.name}
                                    </p>
                                    <p className="mt-0.5 text-[13px] leading-snug text-[#5D6B63]">
                                        {student.subject} ·{' '}
                                        <span className="font-semibold tabular-nums text-[#17251F]">
                                            {student.score}
                                        </span>{' '}
                                        · Di bawah standar
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </SectionCard>
    );
}

function clamp(value: number) {
    return Math.max(0, Math.min(100, value));
}
