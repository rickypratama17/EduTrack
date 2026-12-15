use laravel::db::seeder;
use laravel::model::create;

use crate::config::services::Admin;
use crate::models::{Role, User};

#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let config = laravel::config();
    let admin = config.section::<Admin>();

    let Some((email, password)) = admin.seed_credentials() else {
        return Err(laravel::Error::msg(
            "set ADMIN_EMAIL and ADMIN_PASSWORD before running db:seed",
        ));
    };

    User::update_or_create(
        User::email.eq(email),
        create!(User {
            name: "Admin",
            password: password,
            role: Role::Admin,
            email_verified_at: laravel::now(),
            ..
        }),
    )
    .await?;

    Ok(())
}
