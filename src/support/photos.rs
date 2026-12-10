use image::codecs::jpeg::JpegEncoder;
use image::imageops::FilterType;
use image::{DynamicImage, ExtendedColorType, ImageEncoder};

/// Photos are re-encoded as JPEGs of at most 100 KB, roughly the size a school gallery needs.
const TARGET_BYTES: usize = 100 * 1024;
const MAX_EDGE: u32 = 1600;

/// Decodes any image the `image` validation rule accepts and returns a compressed JPEG.
pub fn compress_photo(bytes: &[u8]) -> laravel::Result<Vec<u8>> {
    let image = image::load_from_memory(bytes)
        .map_err(|error| laravel::Error::msg(format!("the photo can't be read: {error}")))?;

    for max_edge in [MAX_EDGE, 1280, 1024, 800, 640, 480] {
        let resized = fit(&image, max_edge);

        for quality in [80, 70, 60, 50, 40] {
            let encoded = encode_jpeg(&resized, quality)?;

            if encoded.len() <= TARGET_BYTES {
                return Ok(encoded);
            }
        }
    }

    encode_jpeg(&fit(&image, 320), 40)
}

fn fit(image: &DynamicImage, max_edge: u32) -> DynamicImage {
    if image.width().max(image.height()) <= max_edge {
        return image.clone();
    }

    image.resize(max_edge, max_edge, FilterType::Lanczos3)
}

fn encode_jpeg(image: &DynamicImage, quality: u8) -> laravel::Result<Vec<u8>> {
    let rgb = image.to_rgb8();
    let mut output = Vec::new();

    JpegEncoder::new_with_quality(&mut output, quality)
        .write_image(rgb.as_raw(), rgb.width(), rgb.height(), ExtendedColorType::Rgb8)
        .map_err(|error| laravel::Error::msg(format!("the photo can't be compressed: {error}")))?;

    Ok(output)
}
