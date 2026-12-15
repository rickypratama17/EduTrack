use laravel::model::{BelongsTo, HasMany, model};
use laravel::time::Timestamp;

use crate::models::{Indicator, IndicatorTemplate};

#[model]
pub struct IndicatorAspect {
    pub id: i64,
    pub template_id: i64,
    pub name: String,
    pub position: i32,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub template: BelongsTo<IndicatorTemplate>,
    #[has_many(foreign_key = "aspect_id")]
    pub indicators: HasMany<Indicator>,
}
