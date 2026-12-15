use laravel::model::{BelongsTo, model};
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{Indicator, Student};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize, Enum)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Grade {
    Bb,
    Mb,
    Bsh,
    Bsb,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Semester {
    One,
    Two,
}

#[model]
pub struct Assessment {
    pub id: i64,
    pub student_id: i64,
    pub indicator_id: i64,
    pub semester: Semester,
    pub value: Grade,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub student: BelongsTo<Student>,
    #[belongs_to]
    pub indicator: BelongsTo<Indicator>,
}
