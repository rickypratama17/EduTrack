use app::models::{Role, User};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_see_the_login_page(app: Application) {
    app.get("/login").await.assert_inertia().component("auth/Login");
}

#[laravel::test]
async fn guests_see_the_register_page(app: Application) {
    app.get("/register").await.assert_inertia().component("auth/Register");
}

#[laravel::test]
async fn guests_can_register(app: Application) {
    app.post("/register")
        .form([
            ("name", "New Teacher"),
            ("email", "new@example.com"),
            ("password", "secret-password"),
            ("password_confirmation", "secret-password"),
        ])
        .await
        .assert_redirect_to("/menunggu-persetujuan")
        .assert_authenticated();

    app.assert_database_has(
        "users",
        json!({ "email": "new@example.com", "role": "user", "status": "pending" }),
    )
    .await;
}

#[laravel::test]
async fn pending_teachers_cannot_access_the_dashboard(app: Application) -> laravel::Result<()> {
    let teacher = create!(User {
        name: "Pending Teacher",
        email: "pending@example.com",
        password: "secret-password",
        role: Role::User,
        status: app::models::UserStatus::Pending,
    })
    .await?;

    app.get("/dashboard")
        .acting_as(&teacher)
        .await
        .assert_redirect_to("/menunggu-persetujuan");

    app.get("/menunggu-persetujuan")
        .acting_as(&teacher)
        .await
        .assert_inertia()
        .component("auth/PendingApproval")
        .equals("accountStatus", "pending");

    Ok(())
}

#[laravel::test]
async fn registration_requires_a_unique_email(app: Application) -> laravel::Result<()> {
    create!(User {
        name: "Existing",
        email: "taken@example.com",
        password: "secret-password",
        role: Role::User,
    })
    .await?;

    app.post("/register")
        .from("/register")
        .form([
            ("name", "New Teacher"),
            ("email", "taken@example.com"),
            ("password", "secret-password"),
            ("password_confirmation", "secret-password"),
        ])
        .await
        .assert_redirect_back_with_errors(&["email"])
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn registration_requires_matching_passwords(app: Application) {
    app.post("/register")
        .from("/register")
        .form([
            ("name", "New Teacher"),
            ("email", "new@example.com"),
            ("password", "secret-password"),
            ("password_confirmation", "different-password"),
        ])
        .await
        .assert_redirect_back_with_errors(&["password"])
        .assert_guest();
}

#[laravel::test]
async fn authenticated_users_are_redirected_away_from_the_register_page(app: Application) -> laravel::Result<()> {
    let user = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;

    app.get("/register")
        .acting_as(&user)
        .await
        .assert_redirect_to("/dashboard");

    Ok(())
}

#[laravel::test]
async fn users_can_log_in_with_a_password(app: Application) -> laravel::Result<()> {
    let user = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;

    app.post("/login")
        .form([("email", "admin@example.com"), ("password", "secret-password")])
        .await
        .assert_redirect_to("/dashboard")
        .assert_authenticated_as(&user);

    Ok(())
}

#[laravel::test]
async fn invalid_credentials_are_rejected(app: Application) -> laravel::Result<()> {
    create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;

    app.post("/login")
        .from("/login")
        .form([("email", "admin@example.com"), ("password", "wrong-password")])
        .await
        .assert_redirect_back_with_errors(&["email"])
        .assert_guest();

    Ok(())
}

#[laravel::test]
async fn authenticated_users_are_redirected_away_from_the_login_page(app: Application) -> laravel::Result<()> {
    let user = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;

    app.get("/login")
        .acting_as(&user)
        .await
        .assert_redirect_to("/dashboard");

    Ok(())
}

#[laravel::test]
async fn users_can_log_out(app: Application) -> laravel::Result<()> {
    let user = create!(User {
        name: "Admin",
        email: "admin@example.com",
        password: "secret-password",
        role: Role::Admin,
    })
    .await?;

    app.post("/logout")
        .acting_as(&user)
        .await
        .assert_redirect_to("/")
        .assert_guest();

    Ok(())
}
