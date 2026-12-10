use laravel::db;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page};
use laravel::model::create;
use laravel::prelude::*;
use laravel::storage;
use laravel::validation::InvalidInput;
use serde::Serialize;

use crate::models::{Photo, Student};
use crate::support::photos::compress_photo;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct IndexProps {
    photos: Vec<PhotoCard>,
    total_photos: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PhotoCard {
    id: i64,
    original_name: String,
    size_kilobytes: i64,
    students: Vec<StudentLink>,
}

#[derive(Serialize)]
struct StudentLink {
    id: i64,
    name: String,
}

pub async fn index() -> laravel::Result<Page> {
    let photos = Photo::query()
        .with(Photo::students)
        .order_by(Photo::id.desc())
        .get()
        .await?;

    let total_photos = photos.len();
    let photos = photos
        .into_iter()
        .map(|photo| {
            let mut students = photo
                .students
                .iter()
                .map(|student| StudentLink {
                    id: student.id,
                    name: student.name.clone(),
                })
                .collect::<Vec<_>>();
            students.sort_by(|left, right| left.name.cmp(&right.name));

            PhotoCard {
                id: photo.id,
                original_name: photo.original_name,
                size_kilobytes: (photo.size + 1023) / 1024,
                students,
            }
        })
        .collect();

    Ok(inertia::render("gallery/Index", IndexProps { photos, total_photos }))
}

#[laravel::query]
pub struct UploadFilters {
    student: Option<i64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CreateProps {
    students: Vec<StudentOption>,
    selected_student: Option<i64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StudentOption {
    id: i64,
    name: String,
    academic_year: String,
}

pub async fn create(Query(filters): Query<UploadFilters>) -> laravel::Result<Page> {
    let students = Student::query()
        .with(Student::academic_year)
        .order_by(Student::name)
        .get()
        .await?
        .into_iter()
        .map(|student| StudentOption {
            id: student.id,
            name: student.name,
            academic_year: student.academic_year.name.clone(),
        })
        .collect::<Vec<_>>();

    let selected_student = filters
        .student
        .filter(|id| students.iter().any(|student| student.id == *id));

    Ok(inertia::render(
        "gallery/Create",
        CreateProps {
            students,
            selected_student,
        },
    ))
}

#[laravel::input]
#[validate(authenticated)]
pub struct StorePhotos {
    #[validate(
        required.message("Pilih minimal satu foto."),
        max_items(10).message("Maksimal 10 foto dalam sekali unggah."),
        each(
            image.message("Berkas harus berupa gambar JPG, PNG, WebP, GIF, atau BMP."),
            max_kilobytes(10240).message("Ukuran setiap foto maksimal 10 MB.")
        )
    )]
    photos: Vec<UploadedFile>,
    #[validate(
        bail,
        required.message("Pilih minimal satu siswa."),
        max_items(50).message("Maksimal 50 siswa untuk sekali unggah."),
        distinct.message("Ada siswa yang dipilih lebih dari sekali."),
        each(exists(Student::id).message("Siswa yang dipilih tidak ditemukan."))
    )]
    students: Vec<i64>,
}

pub async fn store(Valid(form): Valid<StorePhotos>) -> laravel::Result<Redirect> {
    if form.students.is_empty() {
        let mut errors = InvalidInput::new();
        errors.add("students", "Pilih minimal satu siswa.");
        return Err(errors.into());
    }

    let disk = storage::disk("r2")?;

    let mut uploads = Vec::with_capacity(form.photos.len());
    for photo in &form.photos {
        let bytes = photo.bytes().await.map_err(|error| {
            laravel::Error::msg(format!("the photo {} can't be read: {error}", photo.client_name()))
        })?;
        let jpeg = compress_photo(&bytes)?;

        uploads.push((photo.client_name().to_owned(), jpeg));
    }

    let mut paths = Vec::with_capacity(uploads.len());
    for (_, jpeg) in &uploads {
        let path = format!("photos/{}.jpg", laravel::str::uuid7());
        disk.put(&path, jpeg.as_slice()).await?;
        paths.push(path);
    }

    let photo_count = uploads.len();
    let student_count = form.students.len();

    let stored = db::transaction(async |_| {
        for ((original_name, jpeg), path) in uploads.iter().zip(&paths) {
            let photo = create!(Photo {
                path: path.clone(),
                original_name: original_name.clone(),
                size: jpeg.len() as i64,
            })
            .await?;

            photo.students().attach(&form.students).await?;
        }

        Ok(())
    })
    .await;

    if stored.is_err() {
        for path in &paths {
            let _ = disk.delete(path).await;
        }
    }
    stored?;

    Ok(Redirect::to("/galeri").with(
        "status",
        format!("{photo_count} foto diunggah dan dihubungkan ke {student_count} siswa."),
    ))
}

const PHOTO_CACHE_CONTROL: &str = "private, max-age=31536000, immutable";

pub async fn file(photo: Photo) -> laravel::Result<laravel::http::Response> {
    Ok(storage::disk("r2")?
        .response(&photo.path)?
        .content_type("image/jpeg")
        .with_header("Cache-Control", PHOTO_CACHE_CONTROL))
}
