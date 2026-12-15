use app::models::{Role, User, UserStatus};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn admins_are_redirected_to_the_user_list_and_see_registrations(app: Application) -> laravel::Result<()> {
    let admin = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;
    let pending = create!(User {
        name: "Guru Baru",
        email: "baru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Pending,
    })
    .await?;

    app.get("/")
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/dashboard");

    app.get("/dashboard")
        .acting_as(&admin)
        .await
        .assert_redirect_to("/admin/dashboard");

    app.get("/admin/pengguna")
        .acting_as(&admin)
        .await
        .assert_inertia()
        .component("admin/users/Index")
        .equals("pendingCount", 1)
        .equals("users.0.id", pending.id);

    Ok(())
}

#[laravel::test]
async fn teachers_cannot_access_admin_user_management(app: Application) -> laravel::Result<()> {
    let teacher = create!(User {
        name: "Guru",
        email: "guru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Approved,
    })
    .await?;

    app.get("/admin/pengguna").acting_as(&teacher).await.assert_status(403);

    Ok(())
}

#[laravel::test]
async fn admins_can_approve_and_reject_teachers(app: Application) -> laravel::Result<()> {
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

    app.assert_database_has("users", json!({ "id": teacher.id, "status": "approved" }))
        .await;

    let refreshed = User::find(teacher.id).await?.expect("teacher exists");
    app.get("/dashboard")
        .acting_as(&refreshed)
        .await
        .assert_inertia()
        .component("dashboard/Index");

    app.put(format!("/admin/pengguna/{}/status", teacher.id))
        .acting_as(&admin)
        .form([("status", "rejected")])
        .await
        .assert_redirect_to("/admin/pengguna");

    app.assert_database_has("users", json!({ "id": teacher.id, "status": "rejected" }))
        .await;

    Ok(())
}
