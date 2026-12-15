use app::models::{Role, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_redirected_from_the_dashboard(app: Application) {
    app.get("/dashboard").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn authenticated_users_see_the_dashboard(app: Application) -> laravel::Result<()> {
    let user = create!(User {
        name: "Sari",
        email: "sari@example.com",
        password: "secret-password",
        role: Role::User,
    })
    .await?;

    app.get("/dashboard")
        .acting_as(&user)
        .await
        .assert_inertia()
        .component("dashboard/Index")
        .has("stats")
        .equals("className", "Belum ada kelas")
        .equals("studentCount", 0)
        .equals("auth.user.name", "Sari");

    Ok(())
}

#[laravel::test]
async fn dashboard_section_pages_are_reachable(app: Application) -> laravel::Result<()> {
    let user = create!(User {
        name: "Sari",
        email: "sari@example.com",
        password: "secret-password",
        role: Role::User,
    })
    .await?;

    app.get("/penilaian")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("assessments/Index");

    app.get("/siswa")
        .acting_as(&user)
        .await
        .assert_ok()
        .assert_inertia()
        .component("students/Index");

    Ok(())
}
