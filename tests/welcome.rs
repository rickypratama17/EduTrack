use app::models::{Role, User, UserStatus};
use laravel::model::create;
use laravel::testing::prelude::*;

#[laravel::test]
async fn guests_are_redirected_from_the_root_page_to_login(app: Application) {
    app.get("/").await.assert_redirect_to("/login");
}

#[laravel::test]
async fn teachers_are_redirected_from_the_root_page_to_their_dashboard(app: Application) -> laravel::Result<()> {
    let teacher = create!(User {
        name: "Guru",
        email: "guru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Approved,
    })
    .await?;

    app.get("/").acting_as(&teacher).await.assert_redirect_to("/dashboard");

    Ok(())
}
