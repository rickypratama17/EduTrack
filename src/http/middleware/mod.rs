mod handle_inertia_requests;

use laravel::auth::Authenticated;
use laravel::http::{Next, middleware};
use laravel::prelude::*;

use crate::models::{Role, User, UserStatus};

pub use handle_inertia_requests::HandleInertiaRequests;

#[middleware]
pub async fn example_middleware(request: Request, next: Next) -> Response {
    next.run(request).await
}

/// Teacher pages are only for teachers an admin has approved. Admins may browse them to
/// review every teacher's data; everyone else is sent to the page that fits their account.
#[middleware]
pub async fn ensure_approved_teacher(user: Authenticated<User>, request: Request, next: Next) -> Response {
    if user.is_admin() || (user.role == Role::User && user.status == UserStatus::Approved) {
        return next.run(request).await;
    }

    Redirect::to(user.home()).into_response()
}

#[middleware]
pub async fn ensure_admin(user: Authenticated<User>, request: Request, next: Next) -> laravel::Result<Response> {
    laravel::abort_unless(user.is_admin(), 403)?;

    Ok(next.run(request).await)
}
