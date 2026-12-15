use laravel::auth::Auth;
use laravel::prelude::*;

use crate::models::User;

pub async fn show(auth: Auth<User>) -> laravel::Result<Redirect> {
    Ok(match auth.user().await? {
        Some(user) => Redirect::to(user.home()),
        None => Redirect::to("/login"),
    })
}
