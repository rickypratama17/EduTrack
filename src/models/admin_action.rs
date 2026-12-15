use laravel::model::model;
use laravel::time::Timestamp;

/// An admin decision on an account, kept so the admin dashboard can show an audit trail.
#[model]
pub struct AdminAction {
    pub id: i64,
    pub actor_id: u64,
    pub target_user_id: u64,
    pub action: String,
    pub from_value: Option<String>,
    pub to_value: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
