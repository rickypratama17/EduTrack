use laravel::model::{BelongsTo, BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::{Timestamp, civil::Date};

use crate::models::{Photo, Student, User};

#[model]
pub struct Activity {
    pub id: i64,
    pub user_id: Option<u64>,
    pub title: String,
    pub category: Option<String>,
    pub activity_date: Date,
    pub description: Option<String>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to(foreign_key = "user_id")]
    pub owner: BelongsTo<Option<User>>,
    #[belongs_to_many]
    pub photos: BelongsToMany<Photo>,
    #[belongs_to_many]
    pub students: BelongsToMany<Student>,
}

#[factory(Activity)]
pub struct ActivityFactory;

impl ActivityFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Activity> {
        create!(Activity {
            title: fake.sentence(),
            category: None,
            activity_date: laravel::time::today(),
            description: None,
        })
    }
}
