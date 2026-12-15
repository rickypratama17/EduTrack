import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Fragment, useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { StatusBanner } from '../../components/dashboard/ui';
import { primaryActionClass, secondaryActionClass } from '../../components/form';
import { ClipboardCheckIcon, PlusIcon, TrashIcon, UsersIcon } from '../../components/icons';
import type {
    AspectPayload,
    AssessmentEntry,
    AssessmentsIndexProps,
    AssessmentTemplate,
    Grade,
    IndicatorPayload,
    Semester,
    TemplatePayload,
} from '../../types/assessments';
import type { SharedProps } from '../../types/dashboard';

const GRADES: Array<{ value: Grade; description: string }> = [
    { value: 'BB', description: 'Belum Berkembang' },
    { value: 'MB', description: 'Mulai Berkembang' },
    { value: 'BSH', description: 'Berkembang Sesuai Harapan' },
    { value: 'BSB', description: 'Berkembang Sangat Baik' },
];

const SEMESTERS: Array<{ value: Semester; label: string }> = [
    { value: 'one', label: 'Semester Satu' },
    { value: 'two', label: 'Semester Dua' },
];

const selectClass =
    'h-12 w-full rounded-lg border-2 border-[#C7CEC8] bg-white px-3.5 text-[16px] text-[#17251F] transition-colors outline-none focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15 disabled:cursor-not-allowed disabled:bg-[#F1F3EF] disabled:text-[#5D6B63]';

const textInputClass =
    'h-12 w-full rounded-lg border-2 border-[#C7CEC8] bg-white px-3.5 text-[16px] text-[#17251F] placeholder-[#6B7A72] transition-colors outline-none focus:border-[#14603F] focus:ring-4 focus:ring-[#14603F]/15 aria-[invalid=true]:border-[#D92D20]';

const dangerActionClass =
    'inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#C9D1C8] bg-white px-3 text-[15px] font-semibold text-[#25332C] transition-colors hover:border-[#B42318] hover:text-[#B42318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]';

type Scores = Record<string, Grade>;

interface DraftIndicator extends IndicatorPayload {
    key: string;
}

interface DraftAspect extends Omit<AspectPayload, 'indicators'> {
    key: string;
    indicators: DraftIndicator[];
}

interface TemplateDraft {
    name: string;
    aspects: DraftAspect[];
}

let draftKeyCounter = 0;

function draftKey(prefix: string) {
    draftKeyCounter += 1;
    return `${prefix}-${draftKeyCounter}`;
}

function scoreKey(indicatorId: number, semester: Semester) {
    return `${indicatorId}:${semester}`;
}

function scoresFromTemplate(template: AssessmentTemplate | null): Scores {
    const scores: Scores = {};

    template?.aspects.forEach((aspect) => {
        aspect.indicators.forEach((indicator) => {
            if (indicator.semesterOne) {
                scores[scoreKey(indicator.id, 'one')] = indicator.semesterOne;
            }
            if (indicator.semesterTwo) {
                scores[scoreKey(indicator.id, 'two')] = indicator.semesterTwo;
            }
        });
    });

    return scores;
}

function entriesFromScores(scores: Scores): AssessmentEntry[] {
    return Object.entries(scores).map(([key, value]) => {
        const [indicatorId, semester] = key.split(':');

        return {
            indicatorId: Number(indicatorId),
            semester: semester as Semester,
            value,
        };
    });
}

function draftFromTemplate(template: AssessmentTemplate): TemplateDraft {
    return {
        name: template.name,
        aspects: template.aspects.map((aspect) => ({
            key: draftKey('aspect'),
            id: aspect.id,
            name: aspect.name,
            indicators: aspect.indicators.map((indicator) => ({
                key: draftKey('indicator'),
                id: indicator.id,
                name: indicator.name,
            })),
        })),
    };
}

function payloadFromDraft(draft: TemplateDraft): TemplatePayload {
    return {
        name: draft.name,
        aspects: draft.aspects.map((aspect) => ({
            id: aspect.id,
            name: aspect.name,
            indicators: aspect.indicators.map((indicator) => ({
                id: indicator.id,
                name: indicator.name,
            })),
        })),
    };
}

function errorMessages(errors: Record<string, string | string[] | undefined>): string[] {
    const messages = Object.values(errors).flatMap((value) => {
        if (Array.isArray(value)) {
            return value;
        }

        return value ? [value] : [];
    });

    return [...new Set(messages)];
}

export default function Index({ students, templates, selectedStudent, selectedTemplate }: AssessmentsIndexProps) {
    const status = usePage<SharedProps>().props.status;

    const [scores, setScores] = useState<Scores>(() => scoresFromTemplate(selectedTemplate));
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState<TemplateDraft | null>(null);
    const [creating, setCreating] = useState(false);

    const scoreForm = useForm<{ templateId: number }>('simpan-nilai', {
        templateId: selectedTemplate?.id ?? 0,
    });
    scoreForm.transform(() => ({
        templateId: selectedTemplate?.id ?? 0,
        entries: entriesFromScores(scores),
    }));

    const templateForm = useForm<TemplatePayload>('simpan-indikator', {
        name: '',
        aspects: [],
    });
    templateForm.transform(() => (draft ? payloadFromDraft(draft) : { name: '', aspects: [] }));

    useEffect(() => {
        setScores(scoresFromTemplate(selectedTemplate));
    }, [selectedTemplate]);

    useEffect(() => {
        setEditing(false);
    }, [selectedTemplate?.id]);

    const scoreErrorMessages = errorMessages(scoreForm.errors as Record<string, string | string[] | undefined>);
    const templateErrors = templateForm.errors as Record<string, string | undefined>;
    const templateErrorMessages = errorMessages(templateErrors);

    const selectedStudentName = students.find((student) => student.id === selectedStudent)?.name;

    function chooseStudent(value: string) {
        if (!value) {
            return;
        }

        const query: Record<string, number> = { student: Number(value) };
        if (selectedTemplate) {
            query.template = selectedTemplate.id;
        }

        router.get('/penilaian', query, { preserveScroll: true });
    }

    function chooseTemplate(value: string) {
        if (!value) {
            return;
        }

        const query: Record<string, number> = { template: Number(value) };
        if (selectedStudent) {
            query.student = selectedStudent;
        }

        router.get('/penilaian', query, { preserveScroll: true });
    }

    function createTemplate() {
        router.post(
            '/penilaian/templates',
            {},
            {
                preserveScroll: true,
                onStart: () => setCreating(true),
                onFinish: () => setCreating(false),
            },
        );
    }

    function selectGrade(indicatorId: number, semester: Semester, grade: Grade) {
        setScores((current) => ({
            ...current,
            [scoreKey(indicatorId, semester)]: grade,
        }));
    }

    function submitScores(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!selectedStudent || !selectedTemplate) {
            return;
        }

        scoreForm.put(`/penilaian/${selectedStudent}`, { preserveScroll: true });
    }

    function startEditing() {
        if (!selectedTemplate) {
            return;
        }

        templateForm.reset();
        setDraft(draftFromTemplate(selectedTemplate));
        setEditing(true);
    }

    function cancelEditing() {
        templateForm.reset();
        setDraft(null);
        setEditing(false);
    }

    function updateTemplateName(name: string) {
        if (!draft) {
            return;
        }

        setDraft({ ...draft, name });
    }

    function updateAspect(aspectKey: string, name: string) {
        if (!draft) {
            return;
        }

        setDraft({
            ...draft,
            aspects: draft.aspects.map((aspect) => (aspect.key === aspectKey ? { ...aspect, name } : aspect)),
        });
    }

    function updateIndicator(aspectKey: string, indicatorKey: string, name: string) {
        if (!draft) {
            return;
        }

        setDraft({
            ...draft,
            aspects: draft.aspects.map((aspect) =>
                aspect.key === aspectKey
                    ? {
                          ...aspect,
                          indicators: aspect.indicators.map((indicator) =>
                              indicator.key === indicatorKey ? { ...indicator, name } : indicator,
                          ),
                      }
                    : aspect,
            ),
        });
    }

    function addAspect() {
        if (!draft) {
            return;
        }

        setDraft({
            ...draft,
            aspects: [...draft.aspects, { key: draftKey('aspect'), id: null, name: '', indicators: [] }],
        });
    }

    function removeAspect(aspectKey: string) {
        if (!draft) {
            return;
        }

        setDraft({ ...draft, aspects: draft.aspects.filter((aspect) => aspect.key !== aspectKey) });
    }

    function addIndicator(aspectKey: string) {
        if (!draft) {
            return;
        }

        setDraft({
            ...draft,
            aspects: draft.aspects.map((aspect) =>
                aspect.key === aspectKey
                    ? {
                          ...aspect,
                          indicators: [...aspect.indicators, { key: draftKey('indicator'), id: null, name: '' }],
                      }
                    : aspect,
            ),
        });
    }

    function removeIndicator(aspectKey: string, indicatorKey: string) {
        if (!draft) {
            return;
        }

        setDraft({
            ...draft,
            aspects: draft.aspects.map((aspect) =>
                aspect.key === aspectKey
                    ? { ...aspect, indicators: aspect.indicators.filter((indicator) => indicator.key !== indicatorKey) }
                    : aspect,
            ),
        });
    }

    function submitTemplate(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!selectedTemplate) {
            return;
        }

        templateForm.put(`/penilaian/templates/${selectedTemplate.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setEditing(false);
                setDraft(null);
            },
        });
    }

    return (
        <>
            <Head title="Input penilaian" />

            <DashboardShell>
                <div className="space-y-6">
                    <header className="flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-[15px] font-medium text-[#5D6B63]">Penilaian</p>
                            <h1 className="mt-1 text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                                Input Penilaian
                            </h1>
                            <p className="mt-2 max-w-[720px] text-[16px] leading-relaxed text-[#4B5B53]">
                                Pilih siswa dan template indikator, lalu isi capaian untuk Semester Satu dan Semester
                                Dua.
                            </p>
                        </div>
                    </header>

                    {status && <StatusBanner>{status}</StatusBanner>}

                    <section
                        aria-labelledby="assessment-toolbar-heading"
                        className="rounded-xl border border-[#E3E6DF] bg-white p-5 sm:p-6"
                    >
                        <h2 id="assessment-toolbar-heading" className="sr-only">
                            Pilih siswa dan template
                        </h2>

                        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
                            <div>
                                <label
                                    htmlFor="assessment-student"
                                    className="mb-2 block text-[15px] font-semibold text-[#25332C]"
                                >
                                    Pilih siswa
                                </label>
                                <select
                                    id="assessment-student"
                                    value={selectedStudent ?? ''}
                                    onChange={(event) => chooseStudent(event.target.value)}
                                    disabled={students.length === 0}
                                    className={selectClass}
                                >
                                    {students.length === 0 ? (
                                        <option value="">Belum ada siswa</option>
                                    ) : (
                                        students.map((student) => (
                                            <option key={student.id} value={student.id}>
                                                {student.name}
                                            </option>
                                        ))
                                    )}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="assessment-template"
                                    className="mb-2 block text-[15px] font-semibold text-[#25332C]"
                                >
                                    Template indikator
                                </label>
                                <select
                                    id="assessment-template"
                                    value={selectedTemplate?.id ?? ''}
                                    onChange={(event) => chooseTemplate(event.target.value)}
                                    disabled={templates.length === 0}
                                    className={selectClass}
                                >
                                    {templates.map((template) => (
                                        <option key={template.id} value={template.id}>
                                            {template.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={createTemplate}
                                    disabled={creating}
                                    className={secondaryActionClass}
                                >
                                    <PlusIcon className="h-5 w-5" />
                                    {creating ? 'Membuat…' : 'Template baru'}
                                </button>

                                {!editing && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={startEditing}
                                            disabled={!selectedTemplate}
                                            className={secondaryActionClass}
                                        >
                                            Ubah indikator
                                        </button>
                                        <button
                                            type="submit"
                                            form="assessment-form"
                                            disabled={!selectedStudent || !selectedTemplate || scoreForm.processing}
                                            className={primaryActionClass}
                                        >
                                            <ClipboardCheckIcon className="h-5 w-5" />
                                            {scoreForm.processing ? 'Menyimpan…' : 'Simpan Penilaian'}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    </section>

                    {!editing && scoreErrorMessages.length > 0 && (
                        <div
                            role="alert"
                            className="rounded-xl border border-[#F2C6C2] bg-[#FDF3F2] px-4 py-3 text-[15px] leading-relaxed font-medium text-[#B42318]"
                        >
                            <ul className="list-inside list-disc space-y-1">
                                {scoreErrorMessages.map((message) => (
                                    <li key={message}>{message}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {editing ? (
                        <form
                            onSubmit={submitTemplate}
                            noValidate
                            className="overflow-hidden rounded-xl border border-[#E3E6DF] bg-white"
                        >
                            <header className="border-b border-[#EDEFEA] px-5 py-4">
                                <h2 className="text-[18px] leading-tight font-semibold text-[#17251F]">
                                    Ubah indikator
                                </h2>
                                <p className="mt-1 text-[14px] leading-relaxed text-[#5D6B63]">
                                    Ubah nama, tambah, atau hapus aspek dan indikator. Nilai yang sudah diisi tetap
                                    tersimpan untuk indikator yang tidak dihapus.
                                </p>
                            </header>

                            <div className="space-y-6 p-5 sm:p-6">
                                {templateErrorMessages.length > 0 && (
                                    <div
                                        role="alert"
                                        className="rounded-lg border border-[#F2C6C2] bg-[#FDF3F2] px-4 py-3 text-[15px] leading-relaxed font-medium text-[#B42318]"
                                    >
                                        Periksa kembali data yang ditandai di bawah, lalu simpan lagi.
                                    </div>
                                )}

                                <div>
                                    <label
                                        htmlFor="template-name"
                                        className="mb-2 block text-[15px] font-semibold text-[#25332C]"
                                    >
                                        Nama template
                                    </label>
                                    <input
                                        id="template-name"
                                        value={draft?.name ?? ''}
                                        onChange={(event) => updateTemplateName(event.target.value)}
                                        placeholder="Contoh: Nilai Agama dan Budi Pekerti"
                                        maxLength={100}
                                        className={textInputClass}
                                    />
                                    {templateErrors.name && (
                                        <p role="alert" className="mt-2 text-[15px] font-medium text-[#B42318]">
                                            {templateErrors.name}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-4">
                                    {draft?.aspects.length === 0 && (
                                        <p className="rounded-lg border border-dashed border-[#C9D1C8] bg-[#FBF9F4] px-4 py-8 text-center text-[15px] leading-relaxed text-[#5D6B63]">
                                            Template masih kosong. Klik <strong>Tambah aspek</strong> untuk mulai
                                            menyusun indikator.
                                        </p>
                                    )}

                                    {draft?.aspects.map((aspect, aspectIndex) => (
                                        <section
                                            key={aspect.key}
                                            aria-label={`Aspek ${aspectIndex + 1}`}
                                            className="rounded-lg border border-[#DDE1D9] bg-[#FBF9F4]"
                                        >
                                            <div className="flex flex-col gap-2 border-b border-[#E3E6DF] p-3 sm:flex-row sm:items-end">
                                                <div className="min-w-0 flex-1">
                                                    <label
                                                        htmlFor={`aspect-${aspect.key}`}
                                                        className="mb-1.5 block text-[14px] font-semibold text-[#25332C]"
                                                    >
                                                        Aspek {aspectIndex + 1}
                                                    </label>
                                                    <input
                                                        id={`aspect-${aspect.key}`}
                                                        value={aspect.name}
                                                        onChange={(event) =>
                                                            updateAspect(aspect.key, event.target.value)
                                                        }
                                                        placeholder="Contoh: Nilai Agama dan Budi Pekerti"
                                                        maxLength={255}
                                                        className={textInputClass}
                                                    />
                                                    {templateErrors[`aspects.${aspectIndex}.name`] && (
                                                        <p
                                                            role="alert"
                                                            className="mt-2 text-[15px] font-medium text-[#B42318]"
                                                        >
                                                            {templateErrors[`aspects.${aspectIndex}.name`]}
                                                        </p>
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => removeAspect(aspect.key)}
                                                    className={dangerActionClass}
                                                    aria-label={`Hapus aspek ${aspectIndex + 1}`}
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                    Hapus aspek
                                                </button>
                                            </div>

                                            <ul className="space-y-3 p-3">
                                                {aspect.indicators.map((indicator, indicatorIndex) => (
                                                    <li
                                                        key={indicator.key}
                                                        className="flex flex-col gap-2 sm:flex-row sm:items-end"
                                                    >
                                                        <div className="min-w-0 flex-1">
                                                            <label
                                                                htmlFor={`indicator-${indicator.key}`}
                                                                className="mb-1.5 block text-[14px] font-semibold text-[#25332C]"
                                                            >
                                                                Indikator {indicatorIndex + 1}
                                                            </label>
                                                            <input
                                                                id={`indicator-${indicator.key}`}
                                                                value={indicator.name}
                                                                onChange={(event) =>
                                                                    updateIndicator(
                                                                        aspect.key,
                                                                        indicator.key,
                                                                        event.target.value,
                                                                    )
                                                                }
                                                                placeholder="Tulis capaian yang dinilai"
                                                                maxLength={500}
                                                                className={textInputClass}
                                                            />
                                                            {templateErrors[
                                                                `aspects.${aspectIndex}.indicators.${indicatorIndex}.name`
                                                            ] && (
                                                                <p
                                                                    role="alert"
                                                                    className="mt-2 text-[15px] font-medium text-[#B42318]"
                                                                >
                                                                    {
                                                                        templateErrors[
                                                                            `aspects.${aspectIndex}.indicators.${indicatorIndex}.name`
                                                                        ]
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => removeIndicator(aspect.key, indicator.key)}
                                                            className={dangerActionClass}
                                                            aria-label={`Hapus indikator ${indicatorIndex + 1} pada aspek ${aspectIndex + 1}`}
                                                        >
                                                            <TrashIcon className="h-4 w-4" />
                                                            Hapus
                                                        </button>
                                                    </li>
                                                ))}

                                                {aspect.indicators.length === 0 && (
                                                    <li className="px-1 py-2 text-[14px] text-[#5D6B63]">
                                                        Belum ada indikator pada aspek ini.
                                                    </li>
                                                )}
                                            </ul>

                                            <div className="px-3 pb-3">
                                                <button
                                                    type="button"
                                                    onClick={() => addIndicator(aspect.key)}
                                                    className={`${secondaryActionClass} w-full sm:w-auto`}
                                                >
                                                    <PlusIcon className="h-5 w-5" />
                                                    Tambah indikator
                                                </button>
                                            </div>
                                        </section>
                                    ))}
                                </div>

                                <button
                                    type="button"
                                    onClick={addAspect}
                                    className={`${secondaryActionClass} w-full sm:w-auto`}
                                >
                                    <PlusIcon className="h-5 w-5" />
                                    Tambah aspek
                                </button>
                            </div>

                            <footer className="flex flex-col-reverse gap-3 border-t border-[#EDEFEA] bg-[#FBF9F4] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                                <button
                                    type="button"
                                    onClick={cancelEditing}
                                    className={`${secondaryActionClass} w-full sm:w-auto`}
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={templateForm.processing}
                                    className={`${primaryActionClass} w-full sm:w-auto`}
                                >
                                    <ClipboardCheckIcon className="h-5 w-5" />
                                    {templateForm.processing ? 'Menyimpan…' : 'Simpan indikator'}
                                </button>
                            </footer>
                        </form>
                    ) : students.length === 0 ? (
                        <section className="rounded-xl border border-dashed border-[#C9D1C8] bg-white px-6 py-12 text-center">
                            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E7F0EA] text-[#14603F]">
                                <UsersIcon className="h-7 w-7" />
                            </span>
                            <h2 className="mt-4 text-[20px] leading-tight font-semibold text-[#17251F]">
                                Belum ada siswa
                            </h2>
                            <p className="mx-auto mt-2 max-w-[460px] text-[16px] leading-relaxed text-[#4B5B53]">
                                Tambahkan siswa terlebih dahulu agar penilaian bisa diisi.
                            </p>
                            <Link href="/siswa/create" className={`${primaryActionClass} mt-6`}>
                                <PlusIcon className="h-5 w-5" />
                                Tambah siswa
                            </Link>
                        </section>
                    ) : (
                        <form
                            id="assessment-form"
                            onSubmit={submitScores}
                            className="overflow-hidden rounded-xl border border-[#E3E6DF] bg-white"
                        >
                            <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EDEFEA] px-5 py-4">
                                <div className="min-w-0">
                                    <h2 className="text-[18px] leading-tight font-semibold text-[#17251F]">
                                        Indikator Capaian Pembelajaran
                                    </h2>
                                    <p className="mt-1 text-[14px] leading-relaxed text-[#5D6B63]">
                                        Isi capaian tiap indikator untuk semester satu dan semester dua.
                                    </p>
                                </div>
                                <ul
                                    aria-label="Arti singkatan nilai"
                                    className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-relaxed text-[#4B5B53]"
                                >
                                    {GRADES.map((grade) => (
                                        <li key={grade.value}>
                                            <span className="font-semibold text-[#17251F]">{grade.value}</span>{' '}
                                            {grade.description}
                                        </li>
                                    ))}
                                </ul>
                            </header>

                            {!selectedTemplate || selectedTemplate.aspects.length === 0 ? (
                                <div className="px-6 py-12 text-center">
                                    <h3 className="text-[18px] leading-tight font-semibold text-[#17251F]">
                                        Template masih kosong
                                    </h3>
                                    <p className="mx-auto mt-2 max-w-[460px] text-[15px] leading-relaxed text-[#5D6B63]">
                                        Tambahkan aspek dan indikator pada template ini sebelum mengisi penilaian.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={startEditing}
                                        className={`${primaryActionClass} mt-5`}
                                    >
                                        <PlusIcon className="h-5 w-5" />
                                        Tambah indikator
                                    </button>
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[900px] border-collapse text-left">
                                        <thead>
                                            <tr className="bg-[#14603F] text-white">
                                                <th
                                                    rowSpan={2}
                                                    scope="col"
                                                    className="w-[42%] border-r border-white/20 px-4 py-3 text-left text-[15px] font-semibold"
                                                >
                                                    Indikator Capaian Pembelajaran
                                                </th>
                                                {SEMESTERS.map((semester) => (
                                                    <th
                                                        key={semester.value}
                                                        colSpan={GRADES.length}
                                                        scope="colgroup"
                                                        className="px-2 py-2 text-center text-[14px] font-semibold"
                                                    >
                                                        {semester.label}
                                                    </th>
                                                ))}
                                            </tr>
                                            <tr className="bg-[#0E4A30] text-white">
                                                {SEMESTERS.map((semester) => (
                                                    <Fragment key={semester.value}>
                                                        {GRADES.map((grade) => (
                                                            <th
                                                                key={`${semester.value}-${grade.value}`}
                                                                scope="col"
                                                                className={`w-10 px-1 py-2 text-center text-[13px] font-semibold ${
                                                                    grade.value === GRADES[0].value
                                                                        ? 'border-l border-white/20'
                                                                        : ''
                                                                }`}
                                                            >
                                                                <abbr
                                                                    title={grade.description}
                                                                    className="no-underline"
                                                                >
                                                                    {grade.value}
                                                                </abbr>
                                                            </th>
                                                        ))}
                                                    </Fragment>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedTemplate.aspects.map((aspect, aspectIndex) => (
                                                <Fragment key={aspect.id}>
                                                    <tr className="border-b border-[#D5E2D9] bg-[#E7F0EA]">
                                                        <th
                                                            colSpan={9}
                                                            scope="rowgroup"
                                                            className="px-4 py-3 text-left text-[16px] font-semibold text-[#14603F]"
                                                        >
                                                            {aspectIndex + 1}. {aspect.name}
                                                        </th>
                                                    </tr>

                                                    {aspect.indicators.length === 0 ? (
                                                        <tr className="border-b border-[#EDEFEA]">
                                                            <td
                                                                colSpan={9}
                                                                className="px-4 py-4 text-[15px] text-[#5D6B63]"
                                                            >
                                                                Belum ada indikator pada aspek ini.
                                                            </td>
                                                        </tr>
                                                    ) : (
                                                        aspect.indicators.map((indicator) => (
                                                            <tr
                                                                key={indicator.id}
                                                                className="border-b border-[#EDEFEA]"
                                                            >
                                                                <th
                                                                    scope="row"
                                                                    className="px-4 py-3 text-left text-[15px] leading-relaxed font-normal text-[#25332C]"
                                                                >
                                                                    {indicator.name}
                                                                </th>
                                                                {SEMESTERS.map((semester) =>
                                                                    GRADES.map((grade) => {
                                                                        const key = scoreKey(
                                                                            indicator.id,
                                                                            semester.value,
                                                                        );
                                                                        const inputId = `score-${indicator.id}-${semester.value}-${grade.value}`;

                                                                        return (
                                                                            <td
                                                                                key={inputId}
                                                                                className={`px-1 py-2 text-center ${
                                                                                    grade.value === GRADES[0].value
                                                                                        ? 'border-l border-[#EDEFEA]'
                                                                                        : ''
                                                                                }`}
                                                                            >
                                                                                <input
                                                                                    id={inputId}
                                                                                    type="radio"
                                                                                    name={`score-${indicator.id}-${semester.value}`}
                                                                                    value={grade.value}
                                                                                    checked={
                                                                                        scores[key] === grade.value
                                                                                    }
                                                                                    onChange={() =>
                                                                                        selectGrade(
                                                                                            indicator.id,
                                                                                            semester.value,
                                                                                            grade.value,
                                                                                        )
                                                                                    }
                                                                                    aria-label={`${indicator.name}, ${semester.label}, ${grade.value} (${grade.description})`}
                                                                                    className="h-5 w-5 cursor-pointer accent-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                                                                                />
                                                                            </td>
                                                                        );
                                                                    }),
                                                                )}
                                                            </tr>
                                                        ))
                                                    )}
                                                </Fragment>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {selectedTemplate && selectedTemplate.aspects.length > 0 && (
                                <footer className="flex flex-col gap-3 border-t border-[#EDEFEA] bg-[#FBF9F4] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-[14px] leading-relaxed text-[#5D6B63]">
                                        Nilai untuk{' '}
                                        <strong className="text-[#17251F]">{selectedStudentName ?? 'siswa'}</strong>{' '}
                                        disimpan pada template{' '}
                                        <strong className="text-[#17251F]">{selectedTemplate.name}</strong>.
                                    </p>
                                    <button
                                        type="submit"
                                        disabled={scoreForm.processing}
                                        className={`${primaryActionClass} w-full sm:w-auto`}
                                    >
                                        <ClipboardCheckIcon className="h-5 w-5" />
                                        {scoreForm.processing ? 'Menyimpan…' : 'Simpan Penilaian'}
                                    </button>
                                </footer>
                            )}
                        </form>
                    )}
                </div>
            </DashboardShell>
        </>
    );
}
