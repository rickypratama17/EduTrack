use laravel::model::join_row;
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum TeachingRole {
    Homeroom,
    Subject,
}

/// The join row of `teaching_assignments`, which links a teacher to the academic year they handle.
/// Students belong to a year, so a teacher's students follow from this assignment.
#[join_row(table = "teaching_assignments")]
pub struct TeachingAssignment {
    pub role: TeachingRole,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
