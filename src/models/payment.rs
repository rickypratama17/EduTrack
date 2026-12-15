use laravel::model::{BelongsTo, model};
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::User;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum PaymentStatus {
    Pending,
    Paid,
    Failed,
    Expired,
}

#[model]
pub struct Payment {
    pub id: i64,
    pub user_id: u64,
    pub order_id: String,
    pub amount: i64,
    #[default]
    pub status: PaymentStatus,
    pub snap_token: Option<String>,
    pub snap_redirect_url: Option<String>,
    pub payment_type: Option<String>,
    pub paid_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub user: BelongsTo<User>,
}

/// Every DOKU notification or manual status check is recorded so admins can trace why an
/// account was or was not activated.
#[model]
pub struct PaymentEvent {
    pub id: i64,
    pub payment_id: Option<i64>,
    pub order_id: String,
    pub status: String,
    pub source: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
