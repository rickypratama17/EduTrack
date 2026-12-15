import { Head, usePage } from '@inertiajs/react';
import { useCallback, useState } from 'react';

import DashboardShell from '../../components/dashboard/DashboardShell';
import { ActionLink, StatusBanner } from '../../components/dashboard/ui';
import { GalleryFilterBar } from '../../components/gallery/GalleryFilterBar';
import { PhotoCard } from '../../components/gallery/PhotoCard';
import { PhotoPreviewModal } from '../../components/gallery/PhotoPreviewModal';
import { useGalleryFilters } from '../../components/gallery/useGalleryFilters';
import { CameraIcon, UploadIcon } from '../../components/icons';
import type { SharedProps } from '../../types/dashboard';
import type { GalleryIndexProps, GalleryPhoto } from '../../types/gallery';

export default function Index({ photos, totalPhotos }: GalleryIndexProps) {
    const status = usePage<SharedProps>().props.status;

    const filters = useGalleryFilters(photos);
    const { filteredPhotos, reset } = filters;

    const [activePhotoId, setActivePhotoId] = useState<GalleryPhoto['id'] | null>(null);

    const activeIndex = activePhotoId === null ? -1 : filteredPhotos.findIndex((p) => p.id === activePhotoId);
    const activePhoto = activeIndex >= 0 ? filteredPhotos[activeIndex] : null;

    const closePreview = useCallback(() => setActivePhotoId(null), []);

    const showPrev = useCallback(() => {
        if (filteredPhotos.length === 0 || activeIndex < 0) return;
        setActivePhotoId(filteredPhotos[(activeIndex - 1 + filteredPhotos.length) % filteredPhotos.length].id);
    }, [filteredPhotos, activeIndex]);

    const showNext = useCallback(() => {
        if (filteredPhotos.length === 0 || activeIndex < 0) return;
        setActivePhotoId(filteredPhotos[(activeIndex + 1) % filteredPhotos.length].id);
    }, [filteredPhotos, activeIndex]);

    return (
        <>
            <Head title="Galeri foto" />

            <DashboardShell>
                <div className="space-y-6">
                    <header className="flex flex-wrap items-end justify-between gap-4">
                        <div className="min-w-0">
                            <p className="text-[15px] font-medium text-[#5D6B63]">Galeri foto</p>
                            <h1 className="mt-1 text-[28px] leading-tight font-bold text-[#17251F] sm:text-[30px]">
                                Galeri
                            </h1>
                            <p className="mt-2 max-w-[640px] text-[16px] leading-relaxed text-[#4B5B53]">
                                {totalPhotos > 0
                                    ? `${totalPhotos} foto tersimpan dan terhubung ke siswa.`
                                    : 'Unggah foto kegiatan, lalu hubungkan setiap foto ke siswa yang ada di dalamnya.'}
                            </p>
                        </div>

                        <ActionLink href="/galeri/upload" variant="primary" className="min-h-12 px-5 text-[16px]">
                            <UploadIcon className="h-5 w-5" />
                            Unggah foto
                        </ActionLink>
                    </header>

                    {status && <StatusBanner>{status}</StatusBanner>}

                    {photos.length > 0 && <GalleryFilterBar filters={filters} totalCount={photos.length} />}

                    {photos.length === 0 ? (
                        <section className="rounded-xl border border-dashed border-[#C9D1C8] bg-white px-6 py-12 text-center">
                            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E7F0EA] text-[#14603F]">
                                <CameraIcon className="h-7 w-7" />
                            </span>
                            <h2 className="mt-4 text-[20px] leading-tight font-semibold text-[#17251F]">
                                Belum ada foto
                            </h2>
                            <p className="mx-auto mt-2 max-w-[460px] text-[16px] leading-relaxed text-[#4B5B53]">
                                Mulai dengan mengunggah foto, lalu pilih siswa yang ingin dihubungkan ke foto tersebut.
                            </p>
                            <ActionLink
                                href="/galeri/upload"
                                variant="primary"
                                className="mt-6 min-h-12 px-5 text-[16px]"
                            >
                                <UploadIcon className="h-5 w-5" />
                                Unggah foto pertama
                            </ActionLink>
                        </section>
                    ) : filteredPhotos.length === 0 ? (
                        <section className="rounded-xl border border-dashed border-[#C9D1C8] bg-white px-6 py-12 text-center">
                            <h2 className="text-[20px] leading-tight font-semibold text-[#17251F]">
                                Foto tidak ditemukan
                            </h2>
                            <p className="mx-auto mt-2 max-w-[460px] text-[16px] leading-relaxed text-[#4B5B53]">
                                Tidak ada foto yang cocok dengan pencarian atau filter Anda. Coba kata kunci lain.
                            </p>
                            <button
                                type="button"
                                onClick={reset}
                                className="mt-6 inline-flex min-h-12 items-center rounded-lg border border-[#14603F] px-5 text-[16px] font-semibold text-[#14603F] transition-colors hover:bg-[#EAF4EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                            >
                                Hapus semua filter
                            </button>
                        </section>
                    ) : (
                        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                            {filteredPhotos.map((photo) => (
                                <li key={photo.id}>
                                    <PhotoCard photo={photo} onPreview={(p) => setActivePhotoId(p.id)} />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </DashboardShell>

            {activePhoto && (
                <PhotoPreviewModal
                    photo={activePhoto}
                    position={activeIndex + 1}
                    total={filteredPhotos.length}
                    onClose={closePreview}
                    onPrev={showPrev}
                    onNext={showNext}
                />
            )}
        </>
    );
}
