use laravel::db::seeder;
use laravel::model::create;

use crate::models::{Role, User};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    User::update_or_create(
        User::email.eq("mrickyp1@gmail.com"),
        create!(User {
            name: "Admin",
            password: "1234qweR",
            role: Role::Admin,
            email_verified_at: laravel::now(),
            ..
        }),
    )
    .await?;

    User::update_or_create(
        User::email.eq("test@example.com"),
        create!(User {
            name: "Test User",
            password: "password",
            email_verified_at: laravel::now(),
            ..
        }),
    )
    .await?;

    Ok(())
}
