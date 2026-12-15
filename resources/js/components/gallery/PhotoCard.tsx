import type { GalleryPhoto } from '../../types/gallery';
import { PhotoThumbnail } from './PhotoThumbnail';
import { StudentTagList } from './StudentTagList';

type PhotoCardProps = {
    photo: GalleryPhoto;
    /** Jika diisi, thumbnail menjadi tombol yang membuka preview. */
    onPreview?: (photo: GalleryPhoto) => void;
};

export function PhotoCard({ photo, onPreview }: PhotoCardProps) {
    const thumbnail = <PhotoThumbnail id={photo.id} alt={photo.originalName} className="aspect-[4/3]" />;

    return (
        <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#E3E6DF] bg-white">
            {onPreview ? (
                <button
                    type="button"
                    onClick={() => onPreview(photo)}
                    aria-label={`Lihat foto ${photo.originalName}`}
                    className="group relative block w-full cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#14603F]"
                >
                    {thumbnail}
                    <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-black/65 px-3 py-1 text-[13px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                        Lihat foto
                    </span>
                </button>
            ) : (
                thumbnail
            )}

            <div className="flex flex-1 flex-col gap-3 p-4">
                <div>
                    <p className="truncate text-[16px] font-semibold text-[#17251F]" title={photo.originalName}>
                        {photo.originalName}
                    </p>
                    <p className="mt-0.5 text-[14px] text-[#5D6B63]">{photo.sizeKilobytes} KB</p>
                </div>

                <StudentTagList students={photo.students} photoName={photo.originalName} size="sm" />

                {photo.activities.length > 0 && (
                    <ul className="flex flex-wrap gap-2" aria-label={`Kegiatan pada ${photo.originalName}`}>
                        {photo.activities.map((activity) => (
                            <li
                                key={activity.id}
                                className="inline-flex min-h-9 items-center rounded-full border border-[#D8D3BE] bg-[#F4EFDF] px-3 text-[14px] font-semibold text-[#6B5417]"
                            >
                                {activity.title}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </article>
    );
}
