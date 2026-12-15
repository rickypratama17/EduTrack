use laravel::auth::Authenticated;
use laravel::db;
use laravel::http::UploadedFile;
use laravel::inertia::{self, Page};
use laravel::model::create;
use laravel::prelude::*;
use laravel::storage;
use laravel::time::civil::Date;
use laravel::validation::InvalidInput;
use serde::Serialize;

use crate::models::{Activity, Photo, Student, User};
use crate::support::access::owner_scope;
use crate::support::photos::compress_photo;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct IndexProps {
    activities: Vec<ActivityCard>,
    total_activities: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ActivityCard {
    id: i64,
    title: String,
    category: Option<String>,
    description: Option<String>,
    activity_date: String,
    photos: Vec<PhotoLink>,
    students: Vec<StudentLink>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PhotoLink {
    id: i64,
    original_name: String,
}

#[derive(Serialize)]
struct StudentLink {
    id: i64,
    name: String,
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    let mut query = Activity::query().with((Activity::photos, Activity::students));
    if let Some(owner) = owner_scope(&user) {
        query = query.filter(Activity::user_id.eq(owner));
    }

    let activities = query
        .order_by(Activity::activity_date.desc())
        .order_by(Activity::id.desc())
        .get()
        .await?;

    let total_activities = activities.len();
    let activities = activities
        .into_iter()
        .map(|activity| {
            let mut photos = activity
                .photos
                .iter()
                .map(|photo| PhotoLink {
                    id: photo.id,
                    original_name: photo.original_name.clone(),
                })
                .collect::<Vec<_>>();
            photos.sort_by_key(|photo| std::cmp::Reverse(photo.id));

            let mut students = activity
                .students
                .iter()
                .map(|student| StudentLink {
                    id: student.id,
                    name: student.name.clone(),
                })
                .collect::<Vec<_>>();
            students.sort_by(|left, right| left.name.cmp(&right.name));

            ActivityCard {
                id: activity.id,
                title: activity.title,
                category: activity.category,
                description: activity.description,
                activity_date: activity.activity_date.to_string(),
                photos,
                students,
            }
        })
        .collect();

    Ok(inertia::render(
        "activities/Index",
        IndexProps {
            activities,
            total_activities,
        },
    ))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CreateProps {
    students: Vec<StudentOption>,
    photos: Vec<GalleryPhotoOption>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StudentOption {
    id: i64,
    name: String,
    academic_year: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct GalleryPhotoOption {
    id: i64,
    original_name: String,
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    let mut student_query = Student::query().with(Student::academic_year);
    if let Some(owner) = owner_scope(&user) {
        student_query = student_query.filter(Student::user_id.eq(owner));
    }

    let students = student_query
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

    let mut photo_query = Photo::query();
    if let Some(owner) = owner_scope(&user) {
        photo_query = photo_query.filter(Photo::user_id.eq(owner));
    }

    let photos = photo_query
        .order_by(Photo::id.desc())
        .get()
        .await?
        .into_iter()
        .map(|photo| GalleryPhotoOption {
            id: photo.id,
            original_name: photo.original_name,
        })
        .collect::<Vec<_>>();

    Ok(inertia::render("activities/Create", CreateProps { students, photos }))
}

#[laravel::input]
#[serde(rename_all = "camelCase")]
#[validate(authenticated)]
pub struct StoreActivity {
    #[validate(
        required.message("Nama kegiatan wajib diisi."),
        max_length(120).message("Nama kegiatan maksimal 120 karakter.")
    )]
    title: String,
    #[validate(max_length(80).message("Kategori maksimal 80 karakter."))]
    category: Option<String>,
    #[validate(required.message("Tanggal kegiatan wajib diisi."))]
    activity_date: Date,
    #[validate(max_length(2000).message("Deskripsi maksimal 2000 karakter."))]
    description: Option<String>,
    #[serde(default)]
    #[validate(
        max_items(50).message("Maksimal 50 siswa peserta."),
        distinct.message("Ada siswa yang dipilih lebih dari sekali."),
        each(exists(Student::id).message("Siswa yang dipilih tidak ditemukan."))
    )]
    students: Vec<i64>,
    #[serde(default)]
    #[validate(
        max_items(20).message("Maksimal 20 foto dari galeri."),
        distinct.message("Ada foto yang dipilih lebih dari sekali."),
        each(exists(Photo::id).message("Foto yang dipilih tidak ditemukan."))
    )]
    photo_ids: Vec<i64>,
    #[serde(default)]
    #[validate(
        max_items(10).message("Maksimal 10 foto dalam sekali unggah."),
        each(
            image.message("Berkas harus berupa gambar JPG, PNG, WebP, GIF, atau BMP."),
            max_kilobytes(10240).message("Ukuran setiap foto maksimal 10 MB.")
        )
    )]
    photos: Vec<UploadedFile>,
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<StoreActivity>) -> laravel::Result<Redirect> {
    let owner = owner_scope(&user);

    if let Some(owner_id) = owner {
        let mut errors = InvalidInput::new();

        let owned_students = Student::query()
            .filter(Student::id.is_in(&form.students))
            .filter(Student::user_id.eq(owner_id))
            .count()
            .await?;

        if owned_students as usize != form.students.len() {
            errors.add("students", "Siswa yang dipilih tidak ditemukan.");
        }

        let owned_photos = Photo::query()
            .filter(Photo::id.is_in(&form.photo_ids))
            .filter(Photo::user_id.eq(owner_id))
            .count()
            .await?;

        if owned_photos as usize != form.photo_ids.len() {
            errors.add("photoIds", "Foto yang dipilih tidak ditemukan.");
        }

        if !errors.is_empty() {
            return Err(errors.into());
        }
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

    let title = form.title.trim().to_owned();
    let category = trim_to_option(form.category.as_deref());
    let description = trim_to_option(form.description.as_deref());
    let activity_date = form.activity_date;
    let students = &form.students;
    let photo_ids = &form.photo_ids;
    let student_count = students.len();
    let photo_count = photo_ids.len() + uploads.len();

    let stored = db::transaction(async |_| {
        let activity = create!(Activity {
            user_id: owner,
            title: title.clone(),
            category: category.clone(),
            activity_date,
            description: description.clone(),
        })
        .await?;

        if !students.is_empty() {
            activity.students().attach(students).await?;
        }

        if !photo_ids.is_empty() {
            activity.photos().attach(photo_ids).await?;
        }

        for ((original_name, jpeg), path) in uploads.iter().zip(&paths) {
            let photo = create!(Photo {
                user_id: owner,
                path: path.clone(),
                original_name: original_name.clone(),
                size: jpeg.len() as i64,
            })
            .await?;

            if !students.is_empty() {
                photo.students().attach(students).await?;
            }

            activity.photos().attach(&[photo.id]).await?;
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

    Ok(Redirect::to("/kegiatan").with(
        "status",
        format!("Kegiatan \"{title}\" disimpan dengan {photo_count} foto dan {student_count} siswa peserta."),
    ))
}

fn trim_to_option(value: Option<&str>) -> Option<String> {
    value
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_owned)
}
