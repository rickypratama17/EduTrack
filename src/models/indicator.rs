use laravel::model::{BelongsTo, model};
use laravel::time::Timestamp;

use crate::models::IndicatorAspect;

#[model]
pub struct Indicator {
    pub id: i64,
    pub aspect_id: i64,
    pub name: String,
    pub position: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub aspect: BelongsTo<IndicatorAspect>,
}
