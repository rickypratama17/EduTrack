use laravel::auth::Authenticated;
use laravel::config::Section;
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::{Deserialize, Serialize};

use crate::config::services::Doku;
use crate::models::{AdminAction, User, UserStatus};
use crate::support::doku;

#[derive(Clone, Copy, Debug, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Decision {
    Approved,
    Rejected,
}

#[laravel::input]
#[validate(authenticated)]
pub struct UpdateStatus {
    status: Decision,
}

/// Admins approve or reject a teacher's registration. Admin accounts are never touched here.
pub async fn update(
    admin: Authenticated<User>,
    mut user: User,
    doku_cfg: Section<Doku>,
    Valid(form): Valid<UpdateStatus>,
) -> laravel::Result<Redirect> {
    laravel::abort_if(user.is_admin(), 404)?;

    let previous = status_label(user.status);
    let (status, tone, message) = match form.status {
        Decision::Approved => (
            UserStatus::Approved,
            "success",
            format!("{} sekarang bisa memakai aplikasi.", user.name),
        ),
        Decision::Rejected => (
            UserStatus::Rejected,
            "error",
            format!("Pendaftaran {} ditolak.", user.name),
        ),
    };

    let activated_at =
        (status == UserStatus::Approved && user.activated_at.is_none()).then(|| laravel::now().timestamp());
    let expires_at = if status == UserStatus::Approved {
        doku::next_expiry(user.expires_at, doku_cfg.active_days())
    } else {
        user.expires_at
    };
    let target_id = user.id;

    update!(user {
        status: status,
        activated_at: activated_at,
        expires_at: expires_at,
    })
    .await?;

    create!(AdminAction {
        actor_id: admin.id,
        target_user_id: target_id,
        action: "status_changed",
        from_value: Some(previous),
        to_value: Some(status_label(status)),
    })
    .await?;

    Ok(Redirect::to("/admin/pengguna")
        .with("status", message)
        .with("status_tone", tone))
}

fn status_label(status: UserStatus) -> String {
    match status {
        UserStatus::Pending => "pending",
        UserStatus::Approved => "approved",
        UserStatus::Rejected => "rejected",
    }
    .to_owned()
}
