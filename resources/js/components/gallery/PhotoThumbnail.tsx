interface PhotoThumbnailProps {
    id: number;
    alt: string;
    className?: string;
    fit?: 'cover' | 'contain';
    loading?: 'lazy' | 'eager';
    zoomOnHover?: boolean;
}

export function PhotoThumbnail({
    id,
    alt,
    className = '',
    fit = 'cover',
    loading = 'lazy',
    zoomOnHover = true,
}: PhotoThumbnailProps) {
    return (
        <div className={`group block overflow-hidden rounded-lg border border-[#E3E6DF] bg-[#F1EFE8] ${className}`}>
            <img
                src={`/galeri/${id}/file`}
                alt={alt}
                loading={loading}
                className={`h-full w-full ${fit === 'contain' ? 'object-contain' : 'object-cover'} ${
                    zoomOnHover ? 'transition-transform duration-200 group-hover:scale-[1.02]' : ''
                }`}
            />
        </div>
    );
}
