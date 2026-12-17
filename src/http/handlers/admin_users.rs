use laravel::inertia::{self, Page};
use laravel::time::Timestamp;
use serde::Serialize;

use crate::models::{Role, User, UserStatus};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct IndexProps {
    users: Vec<UserRow>,
    pending_count: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct UserRow {
    id: u64,
    name: String,
    email: String,
    role: Role,
    status: UserStatus,
    via_google: bool,
    registered_at: Timestamp,
    activated_at: Option<Timestamp>,
    expires_at: Option<Timestamp>,
}

pub async fn index() -> laravel::Result<Page> {
    let mut users = User::query().order_by(User::id.desc()).get().await?;

    // Accounts that need a decision come first, newest registrations on top.
    users.sort_by_key(|user| user.status != UserStatus::Pending);

    let pending_count = users.iter().filter(|user| user.status == UserStatus::Pending).count();

    let users = users
        .into_iter()
        .map(|user| UserRow {
            id: user.id,
            via_google: user.google_id.is_some(),
            registered_at: user.created_at,
            activated_at: user.activated_at,
            expires_at: user.expires_at,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
        })
        .collect();

    Ok(inertia::render(
        "admin/users/Index",
        IndexProps { users, pending_count },
    ))
}
