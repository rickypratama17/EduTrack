use app::models::{AcademicYear, Role, TeachingAssignment, TeachingRole, User};
use laravel::model::{create, joined};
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

#[laravel::test]
async fn a_teacher_is_assigned_to_an_academic_year(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;

    user.assignments()
        .attach((
            &year,
            joined!(TeachingAssignment {
                role: TeachingRole::Homeroom,
            }),
        ))
        .await?;

    app.assert_database_has(
        "teaching_assignments",
        json!({
            "user_id": user.id,
            "academic_year_id": year.id,
            "role": "homeroom",
        }),
    )
    .await;

    let mut user = User::find_or_fail(user.id).await?;
    user.load(User::assignments).await?;

    assert_eq!(user.assignments.len(), 1);
    assert_eq!(user.assignments[0].name, "2025/2026");
    assert_eq!(user.assignments[0].join.role, TeachingRole::Homeroom);

    let mut year = AcademicYear::find_or_fail(year.id).await?;
    year.load(AcademicYear::teachers).await?;

    assert_eq!(year.teachers.len(), 1);
    assert_eq!(year.teachers[0].name, "Guru");

    Ok(())
}

#[laravel::test]
async fn a_role_is_assigned_to_a_year_only_once(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;

    user.assignments()
        .attach((
            &year,
            joined!(TeachingAssignment {
                role: TeachingRole::Homeroom,
            }),
        ))
        .await?;

    let duplicate = user
        .assignments()
        .attach((
            &year,
            joined!(TeachingAssignment {
                role: TeachingRole::Homeroom,
            }),
        ))
        .await;

    assert!(duplicate.is_err(), "the same role and year must not be attached twice");
    app.assert_database_count("teaching_assignments", 1).await;

    Ok(())
}

#[laravel::test]
async fn deleting_a_year_removes_its_assignments(app: Application) -> laravel::Result<()> {
    let user = teacher("guru@example.com").await;
    let year = create!(AcademicYear { name: "2025/2026" }).await?;

    user.assignments()
        .attach((
            &year,
            joined!(TeachingAssignment {
                role: TeachingRole::Subject,
            }),
        ))
        .await?;

    year.delete().await?;

    app.assert_database_count("teaching_assignments", 0).await;

    Ok(())
}
