use laravel::auth::Auth;
use laravel::auth::social::{self, Provider};
use laravel::model::{create, update};
use laravel::prelude::*;

use crate::http::handlers::welcome;
use crate::models::{User, UserStatus};

pub async fn redirect() -> laravel::Result<Redirect> {
    social::redirect(Provider::GOOGLE)
}

pub async fn callback(auth: Auth<User>) -> laravel::Result<Redirect> {
    let profile = match social::user(Provider::GOOGLE).await {
        Ok(profile) => profile,
        Err(social::Error::Denied) => return Ok(redirect!(welcome::show)),
        Err(error) => return Err(error.into()),
    };

    let Some(mut user) = find_or_create_user(&profile).await? else {
        return Ok(redirect!(welcome::show)
            .with("status", "We couldn't confirm your email address.")
            .with("status_tone", "error"));
    };

    update!(user {
        last_login_at: Some(laravel::now().timestamp())
    })
    .await?;

    auth.login(&user).remember(true).await?;

    Ok(Redirect::to(user.home()))
}

async fn find_or_create_user(profile: &social::User) -> laravel::Result<Option<User>> {
    if let Some(user) = User::first_where(User::google_id.eq(&profile.id)).await? {
        return Ok(Some(user));
    }

    let Some(email) = profile.verified_email() else {
        return Ok(None);
    };

    if let Some(mut user) = User::first_where(User::email.eq(email)).await? {
        if user.email_verified_at.is_none() {
            update!(user {
                password: None,
                email_verified_at: laravel::now()
            })
            .await?;
        }

        if user.google_id.is_none() {
            update!(user { google_id: &profile.id }).await?;
        }

        return Ok(Some(user));
    }

    let user = create!(User {
        name: profile.name.as_deref().unwrap_or(email),
        email,
        email_verified_at: laravel::now(),
        google_id: &profile.id,
        status: UserStatus::Pending,
    })
    .await?;

    Ok(Some(user))
}
