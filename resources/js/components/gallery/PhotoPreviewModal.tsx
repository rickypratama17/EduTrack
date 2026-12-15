import { useEffect, useId, useRef } from 'react';

import type { GalleryPhoto } from '../../types/gallery';
import { PhotoThumbnail } from './PhotoThumbnail';
import { StudentTagList } from './StudentTagList';

type PhotoPreviewModalProps = {
    photo: GalleryPhoto;
    position: number;
    total: number;
    onClose: () => void;
    onPrev: () => void;
    onNext: () => void;
};

const NAV_BUTTON_CLASS =
    'inline-flex min-h-12 items-center rounded-lg border border-[#C9D1C8] px-5 text-[16px] font-semibold text-[#17251F] transition-colors hover:border-[#14603F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]';

export function PhotoPreviewModal({ photo, position, total, onClose, onPrev, onNext }: PhotoPreviewModalProps) {
    const dialogRef = useRef<HTMLDivElement>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();

    // Kunci scroll halaman, fokus ke tombol tutup, kembalikan fokus saat ditutup
    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();

        return () => {
            document.body.style.overflow = previousOverflow;
            previouslyFocused?.focus();
        };
    }, []);

    // Keyboard: Esc tutup, panah kiri/kanan pindah foto, Tab tetap di dalam modal
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                event.preventDefault();
                onClose();
                return;
            }

            if (event.key === 'ArrowLeft' && total > 1) {
                onPrev();
                return;
            }

            if (event.key === 'ArrowRight' && total > 1) {
                onNext();
                return;
            }

            if (event.key === 'Tab' && dialogRef.current) {
                const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
                );
                if (focusable.length === 0) return;

                const first = focusable[0];
                const last = focusable[focusable.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        }

        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [onClose, onPrev, onNext, total]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1814]/75 p-3 sm:p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            >
                <div className="flex items-start justify-between gap-4 border-b border-[#E3E6DF] px-5 py-4">
                    <div className="min-w-0">
                        <h2 id={titleId} className="truncate text-[20px] leading-tight font-semibold text-[#17251F]">
                            {photo.originalName}
                        </h2>
                        <p className="mt-1 text-[14px] text-[#5D6B63]">
                            Foto {position} dari {total} · {photo.sizeKilobytes} KB
                        </p>
                    </div>

                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup pratinjau"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-[#17251F] transition-colors hover:bg-[#EAF4EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14603F]"
                    >
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            className="h-6 w-6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                        >
                            <path d="M6 6l12 12M18 6 6 18" />
                        </svg>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto">
                    <div className="bg-[#0E1814] p-3 sm:p-4">
                        <PhotoThumbnail
                            id={photo.id}
                            alt={photo.originalName}
                            className="h-[55vh] w-full"
                            fit="contain"
                            loading="eager"
                            zoomOnHover={false}
                        />
                    </div>

                    <div className="space-y-3 px-5 py-4">
                        <h3 className="text-[16px] font-semibold text-[#17251F]">Siswa pada foto ini</h3>
                        <StudentTagList students={photo.students} photoName={photo.originalName} size="md" />
                    </div>
                </div>

                {total > 1 && (
                    <div className="flex items-center justify-between gap-3 border-t border-[#E3E6DF] px-5 py-3">
                        <button type="button" onClick={onPrev} className={NAV_BUTTON_CLASS}>
                            ← Sebelumnya
                        </button>
                        <button type="button" onClick={onNext} className={NAV_BUTTON_CLASS}>
                            Berikutnya →
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
