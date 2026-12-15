use app::models::{AcademicYear, Activity, Photo, Role, Student, User};
use laravel::http::client::Attachment;
use laravel::model::create;
use laravel::storage;
use laravel::testing::prelude::*;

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

async fn admin(email: &str) -> User {
    create!(User {
        name: "Admin",
        email: email,
        password: "secret-password",
        role: Role::Admin,
    })
    .await
    .expect("the admin should be created")
}

async fn student(year: &AcademicYear, owner: &User, name: &str) -> laravel::Result<Student> {
    create!(Student {
        academic_year: year,
        user_id: Some(owner.id),
        name: name,
    })
    .await
}

async fn photo(owner: &User, name: &str) -> laravel::Result<Photo> {
    create!(Photo {
        user_id: Some(owner.id),
        path: format!("photos/{name}.jpg"),
        original_name: format!("{name}.jpg"),
        size: 100_000,
    })
    .await
}

#[laravel::test]
async fn guests_are_redirected_from_activities(app: Application) {
    app.get("/kegiatan").await.assert_redirect_to("/login");
    app.get("/kegiatan/create").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn teachers_can_create_an_activity_with_uploaded_and_gallery_photos(app: Application) -> laravel::Result<()> {
    let disk = storage::fake("r2")?;
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &user, "Ani Lestari").await?;
    let existing = photo(&user, "upacara").await?;
    let student_id = ani.id.to_string();
    let existing_photo_id = existing.id.to_string();

    app.post("/kegiatan")
        .acting_as(&user)
        .attach("photos[]", Attachment::fake_image("pramuka.png", 640, 480))
        .form([
            ("title", "Pramuka siaga"),
            ("category", "Pramuka"),
            ("activityDate", "2026-12-11"),
            ("description", "Latihan simpul dan baris-berbaris."),
            ("students[]", student_id.as_str()),
            ("photoIds[]", existing_photo_id.as_str()),
        ])
        .await
        .assert_redirect_to("/kegiatan");

    app.assert_database_count("activities", 1).await;
    app.assert_database_count("photos", 2).await;
    app.assert_database_count("activity_photo", 2).await;
    app.assert_database_count("activity_student", 1).await;
    app.assert_database_count("photo_student", 1).await;

    let activity = Activity::query().first().await?.expect("the activity should exist");
    assert_eq!(activity.title, "Pramuka siaga");
    assert_eq!(activity.category.as_deref(), Some("Pramuka"));
    assert_eq!(activity.activity_date.to_string(), "2026-12-11");
    assert_eq!(activity.user_id, Some(user.id));

    let uploaded = Photo::query()
        .filter(Photo::original_name.eq("pramuka.png"))
        .first()
        .await?
        .expect("the uploaded photo should exist");
    assert_eq!(uploaded.user_id, Some(user.id));
    disk.assert_exists(&uploaded.path).await;

    Ok(())
}

#[laravel::test]
async fn the_activity_index_lists_activities_with_photos_and_participants(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &user, "Ani Lestari").await?;
    let gallery_photo = photo(&user, "seni").await?;
    let activity = create!(Activity {
        user_id: Some(user.id),
        title: "Seni rupa",
        category: "Seni",
        activity_date: "2026-12-10".parse::<laravel::time::civil::Date>().expect("valid date"),
    })
    .await?;
    activity.photos().attach(&[gallery_photo.id]).await?;
    activity.students().attach(&[ani.id]).await?;

    app.get("/kegiatan")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("activities/Index")
        .equals("totalActivities", 1)
        .equals("activities.0.title", "Seni rupa")
        .equals("activities.0.category", "Seni")
        .equals("activities.0.activityDate", "2026-12-10")
        .equals("activities.0.photos.0.originalName", "seni.jpg")
        .equals("activities.0.students.0.name", "Ani Lestari");

    Ok(())
}

#[laravel::test]
async fn activity_photos_also_appear_in_the_gallery(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let gallery_photo = photo(&user, "kegiatan").await?;
    let activity = create!(Activity {
        user_id: Some(user.id),
        title: "Pramuka siaga",
        activity_date: "2026-12-11".parse::<laravel::time::civil::Date>().expect("valid date"),
    })
    .await?;
    activity.photos().attach(&[gallery_photo.id]).await?;

    app.get("/galeri")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("gallery/Index")
        .equals("photos.0.originalName", "kegiatan.jpg")
        .equals("photos.0.activities.0.title", "Pramuka siaga");

    Ok(())
}

#[laravel::test]
async fn activity_title_and_date_are_required(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;

    app.post("/kegiatan")
        .acting_as(&user)
        .form([("title", ""), ("activityDate", "")])
        .await
        .assert_invalid(&["title", "activityDate"]);

    app.assert_database_count("activities", 0).await;

    Ok(())
}

#[laravel::test]
async fn teachers_cannot_see_or_use_another_teachers_activity_records(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let first_student = student(&year, &first, "Ani Lestari").await?;
    let first_photo = photo(&first, "milik-guru-a").await?;
    let activity = create!(Activity {
        user_id: Some(first.id),
        title: "Kegiatan guru A",
        activity_date: "2026-12-11".parse::<laravel::time::civil::Date>().expect("valid date"),
    })
    .await?;
    activity.photos().attach(&[first_photo.id]).await?;

    let student_id = first_student.id.to_string();
    let photo_id = first_photo.id.to_string();

    app.get("/kegiatan")
        .acting_as(&second)
        .await
        .assert_inertia()
        .component("activities/Index")
        .equals("activities", json!([]));

    app.post("/kegiatan")
        .acting_as(&second)
        .form([
            ("title", "Mengambil data guru lain"),
            ("activityDate", "2026-12-11"),
            ("students[]", student_id.as_str()),
            ("photoIds[]", photo_id.as_str()),
        ])
        .await
        .assert_invalid(&["students", "photoIds"]);

    app.assert_database_count("activities", 1).await;

    Ok(())
}

#[laravel::test]
async fn admins_see_every_teachers_activities(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let admin = admin("admin@example.com").await;

    create!(Activity {
        user_id: Some(first.id),
        title: "Kegiatan A",
        activity_date: "2026-12-10".parse::<laravel::time::civil::Date>().expect("valid date"),
    })
    .await?;
    create!(Activity {
        user_id: Some(second.id),
        title: "Kegiatan B",
        activity_date: "2026-12-11".parse::<laravel::time::civil::Date>().expect("valid date"),
    })
    .await?;

    app.get("/kegiatan")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("activities/Index")
        .equals("totalActivities", 2)
        .equals("activities.0.title", "Kegiatan B")
        .equals("activities.1.title", "Kegiatan A");

    Ok(())
}
