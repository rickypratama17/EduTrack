use app::models::{Role, User, UserStatus};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn admins_see_aggregated_platform_metrics(app: Application) -> laravel::Result<()> {
    let admin = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;
    let active = create!(User {
        name: "Guru Aktif",
        email: "aktif@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Approved,
        activated_at: Some(laravel::now().timestamp()),
    })
    .await?;
    create!(User {
        name: "Guru Baru",
        email: "baru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Pending,
    })
    .await?;

    app.get("/admin/dashboard")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("admin/dashboard/Index")
        .equals("stats.teachers", 2)
        .equals("stats.pending", 1)
        .equals("users.approved", 1)
        .equals("users.pending", 1)
        .equals("content.students", 0)
        .equals("pendingUsers.0.name", "Guru Baru")
        .equals("auth.user.name", "Admin");

    app.get("/")
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/dashboard");

    app.get("/admin/dashboard").acting_as(&active).await.assert_status(403);

    Ok(())
}

#[laravel::test]
async fn approving_a_teacher_is_recorded_in_the_admin_activity_log(app: Application) -> laravel::Result<()> {
    let admin = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;
    let teacher = create!(User {
        name: "Guru Baru",
        email: "baru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Pending,
    })
    .await?;

    app.put(format!("/admin/pengguna/{}/status", teacher.id))
        .acting_as(&admin)
        .form([("status", "approved")])
        .await
        .assert_redirect_to("/admin/pengguna");

    let refreshed = User::find(teacher.id).await?.expect("teacher exists");
    assert_eq!(refreshed.status, UserStatus::Approved);
    assert!(refreshed.activated_at.is_some());

    app.assert_database_has(
        "admin_actions",
        json!({
            "actor_id": admin.id,
            "target_user_id": teacher.id,
            "action": "status_changed",
            "from_value": "pending",
            "to_value": "approved",
        }),
    )
    .await;

    app.get("/admin/dashboard")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("admin/dashboard/Index")
        .equals("audit.0.action", "status_changed")
        .equals("audit.0.fromValue", "pending")
        .equals("audit.0.toValue", "approved")
        .equals("users.approved", 1);

    Ok(())
}
