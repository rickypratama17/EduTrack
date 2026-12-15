use app::models::{AcademicYear, Photo, Role, Student, User};
use laravel::http::client::Attachment;
use laravel::model::create;
use laravel::storage;
use laravel::testing::prelude::*;

const MAX_BYTES: i64 = 100 * 1024;

async fn teacher(email: &str) -> User {
    create!(User {
        name: "Guru",
        email: email,
        password: "secret-password",
        role: Role::User,
    })
    .await
    .expect("the teacher should be created")
}

async fn student(year: &AcademicYear, owner: &User, name: &str) -> laravel::Result<Student> {
    create!(Student {
        academic_year: year,
        user_id: Some(owner.id),
        name: name,
    })
    .await
}

#[laravel::test]
async fn guests_are_redirected_from_the_gallery(app: Application) {
    app.get("/galeri").await.assert_redirect_to("/login");
    app.get("/galeri/upload").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn the_upload_page_lists_students_and_preselects_one(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &user, "Ani Lestari").await?;

    app.get(format!("/galeri/upload?student={}", ani.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("gallery/Create")
        .equals("students.0.name", "Ani Lestari")
        .equals("selectedStudent", ani.id);

    Ok(())
}

#[laravel::test]
async fn teachers_can_upload_photos_for_several_students(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("r2")?;
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &user, "Ani Lestari").await?;
    let budi = student(&year, &user, "Budi Santoso").await?;

    app.post("/galeri")
        .acting_as(&user)
        .attach("photos[]", Attachment::fake_image("kegiatan-1.png", 3000, 2000))
        .attach("photos[]", Attachment::fake_image("kegiatan-2.png", 640, 480))
        .form([("students[]", ani.id.to_string()), ("students[]", budi.id.to_string())])
        .await
        .assert_redirect_to("/galeri");

    app.assert_database_count("photos", 2).await;
    app.assert_database_count("photo_student", 4).await;

    let photos = Photo::query().get().await?;
    assert_eq!(photos.len(), 2);
    assert!(
        photos.iter().all(|photo| photo.user_id == Some(user.id)),
        "every uploaded photo should belong to the uploading teacher"
    );

    for photo in photos {
        disk.assert_exists(&photo.path).await;

        let stored = disk.get(&photo.path).await?;
        assert!(
            stored.len() as i64 <= MAX_BYTES,
            "{} was stored as {} bytes",
            photo.original_name,
            stored.len()
        );
        assert_eq!(photo.size, stored.len() as i64);
    }

    Ok(())
}

#[laravel::test]
async fn photos_and_students_are_required(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &user, "Ani Lestari").await?;

    app.post("/galeri")
        .acting_as(&user)
        .form([("students[]", ani.id.to_string())])
        .await
        .assert_invalid(&["photos"]);

    app.post("/galeri")
        .acting_as(&user)
        .attach("photos[]", Attachment::fake_image("kegiatan.png", 640, 480))
        .await
        .assert_invalid(&["students"]);

    app.post("/galeri")
        .acting_as(&user)
        .attach("photos[]", Attachment::fake("catatan.txt", 4))
        .form([("students[]", ani.id.to_string())])
        .await
        .assert_invalid(&["photos.0"]);

    app.assert_database_count("photos", 0).await;

    Ok(())
}

#[laravel::test]
async fn the_gallery_lists_photos_with_their_students(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &user, "Ani Lestari").await?;
    let photo = create!(Photo {
        user_id: Some(user.id),
        path: "photos/kegiatan.jpg",
        original_name: "kegiatan.jpg",
        size: 80_000,
    })
    .await?;
    photo.students().attach(&[ani.id]).await?;

    app.get("/galeri")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("gallery/Index")
        .equals("totalPhotos", 1)
        .equals("photos.0.originalName", "kegiatan.jpg")
        .equals("photos.0.students.0.name", "Ani Lestari");

    Ok(())
}

#[laravel::test]
async fn photos_are_streamed_from_the_r2_disk(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("r2")?;
    let user = teacher("guru@example.com").await;
    let photo = create!(Photo {
        user_id: Some(user.id),
        path: "photos/kegiatan.jpg",
        original_name: "kegiatan.jpg",
        size: 15,
    })
    .await?;
    disk.put(&photo.path, b"fake-jpeg-bytes".as_slice()).await?;

    app.get(format!("/galeri/{}/file", photo.id))
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_header("content-type", "image/jpeg");

    Ok(())
}

#[laravel::test]
async fn the_upload_page_only_offers_the_teachers_own_students(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    student(&year, &first, "Ani Lestari").await?;

    app.get("/galeri/upload")
        .acting_as(&second)
        .await
        .assert_inertia()
        .component("gallery/Create")
        .has_count("students", 0);

    Ok(())
}

#[laravel::test]
async fn teachers_only_see_photos_they_uploaded(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &first, "Ani Lestari").await?;
    let photo = create!(Photo {
        user_id: Some(first.id),
        path: "photos/kegiatan.jpg",
        original_name: "kegiatan.jpg",
        size: 80_000,
    })
    .await?;
    photo.students().attach(&[ani.id]).await?;

    app.get("/galeri")
        .acting_as(&first)
        .await
        .assert_inertia()
        .component("gallery/Index")
        .equals("totalPhotos", 1);

    app.get("/galeri")
        .acting_as(&second)
        .await
        .assert_inertia()
        .component("gallery/Index")
        .equals("totalPhotos", 0);

    Ok(())
}

#[laravel::test]
async fn a_teacher_cannot_stream_another_teachers_photo(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("r2")?;
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let photo = create!(Photo {
        user_id: Some(first.id),
        path: "photos/kegiatan.jpg",
        original_name: "kegiatan.jpg",
        size: 15,
    })
    .await?;
    disk.put(&photo.path, b"fake-jpeg-bytes".as_slice()).await?;

    app.get(format!("/galeri/{}/file", photo.id))
        .acting_as(&second)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn photos_cannot_be_attached_to_another_teachers_students(app: Application) -> laravel::Result<()> {
    let _disk = storage::fake("r2")?;
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &first, "Ani Lestari").await?;

    app.post("/galeri")
        .acting_as(&second)
        .attach("photos[]", Attachment::fake_image("kegiatan.png", 640, 480))
        .form([("students[]", ani.id.to_string())])
        .await
        .assert_invalid(&["students"]);

    app.assert_database_count("photos", 0).await;

    Ok(())
}
