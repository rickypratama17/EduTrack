use laravel::model::{HasMany, model};
use laravel::time::Timestamp;

use crate::models::IndicatorAspect;

#[model]
pub struct IndicatorTemplate {
    pub id: i64,
    pub user_id: u64,
    pub name: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many(foreign_key = "template_id")]
    pub aspects: HasMany<IndicatorAspect>,
}
