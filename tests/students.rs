use app::models::{AcademicYear, Role, Student, User};
use laravel::model::create;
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

async fn student(year: &AcademicYear, owner: &User, name: &str) -> laravel::Result<Student> {
    create!(Student {
        academic_year: year,
        user_id: Some(owner.id),
        name: name,
    })
    .await
}

#[laravel::test]
async fn guests_are_redirected_from_the_students_page(app: Application) {
    app.get("/siswa").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn the_create_page_offers_existing_academic_years(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    create!(AcademicYear { name: "2025/2026" }).await?;

    app.get("/siswa/create")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("students/Create")
        .equals("years.0", "2025/2026");

    Ok(())
}

#[laravel::test]
async fn teachers_can_add_students_to_an_academic_year(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;

    app.post("/siswa")
        .acting_as(&user)
        .form([
            ("year", "2025/2026"),
            ("names[]", "Ani Lestari"),
            ("names[]", "Budi Santoso"),
        ])
        .await
        .assert_redirect_to("/siswa");

    app.assert_database_has("academic_years", json!({ "name": "2025/2026" }))
        .await;
    app.assert_database_count("students", 2).await;
    app.assert_database_has("students", json!({ "name": "Ani Lestari", "user_id": user.id }))
        .await;
    app.assert_database_has("students", json!({ "name": "Budi Santoso", "user_id": user.id }))
        .await;

    Ok(())
}

#[laravel::test]
async fn adding_students_to_an_existing_year_reuses_it(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;

    app.post("/siswa")
        .acting_as(&user)
        .form([("year", "2025/2026"), ("names[]", "Citra")])
        .await
        .assert_redirect_to("/siswa");

    app.assert_database_count("academic_years", 1).await;
    app.assert_database_count("students", 1).await;
    app.assert_database_has(
        "students",
        json!({ "academic_year_id": year.id, "name": "Citra", "user_id": user.id }),
    )
    .await;

    Ok(())
}

#[laravel::test]
async fn students_are_grouped_by_academic_year(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    student(&year, &user, "Ani Lestari").await?;

    app.get("/siswa")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("students/Index")
        .equals("totalStudents", 1)
        .equals("years.0.name", "2025/2026")
        .equals("years.0.students.0.name", "Ani Lestari");

    Ok(())
}

#[laravel::test]
async fn a_student_profile_shows_its_academic_year(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let student = student(&year, &user, "Ani Lestari").await?;

    app.get(format!("/siswa/{}", student.id))
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("students/Show")
        .equals("student.name", "Ani Lestari")
        .equals("student.academicYear", "2025/2026");

    Ok(())
}

#[laravel::test]
async fn an_academic_year_and_names_are_required(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;

    app.post("/siswa")
        .acting_as(&user)
        .form([("year", "2025/2026")])
        .await
        .assert_invalid(&["names"]);

    app.post("/siswa")
        .acting_as(&user)
        .form([("year", "2025/2026"), ("names[]", "")])
        .await
        .assert_invalid(&["names.0"]);

    app.post("/siswa")
        .acting_as(&user)
        .form([("names[]", "Ani Lestari")])
        .await
        .assert_invalid(&["year"]);

    app.assert_database_count("academic_years", 0).await;
    app.assert_database_count("students", 0).await;

    Ok(())
}

#[laravel::test]
async fn teachers_only_see_students_they_added(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    student(&year, &first, "Ani Lestari").await?;

    app.get("/siswa")
        .acting_as(&first)
        .await
        .assert_inertia()
        .component("students/Index")
        .equals("totalStudents", 1)
        .equals("years.0.students.0.name", "Ani Lestari");

    app.get("/siswa")
        .acting_as(&second)
        .await
        .assert_inertia()
        .component("students/Index")
        .equals("totalStudents", 0);

    Ok(())
}

#[laravel::test]
async fn a_teacher_cannot_open_another_teachers_student(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    let ani = student(&year, &first, "Ani Lestari").await?;

    app.get(format!("/siswa/{}", ani.id))
        .acting_as(&second)
        .await
        .assert_not_found();

    Ok(())
}

#[laravel::test]
async fn admins_see_every_teachers_students(app: Application) -> laravel::Result<()> {
    let first = teacher("guru-a@example.com").await;
    let second = teacher("guru-b@example.com").await;
    let admin = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;
    student(&year, &first, "Ani Lestari").await?;
    student(&year, &second, "Budi Santoso").await?;

    app.get("/siswa")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("students/Index")
        .equals("totalStudents", 2);

    Ok(())
}
