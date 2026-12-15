use laravel::model::{BelongsTo, BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Activity, Student, User};

#[model]
pub struct Photo {
    pub id: i64,
    pub user_id: Option<u64>,
    pub path: String,
    pub original_name: String,
    pub size: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to(foreign_key = "user_id")]
    pub owner: BelongsTo<Option<User>>,
    #[belongs_to_many]
    pub students: BelongsToMany<Student>,
    #[belongs_to_many]
    pub activities: BelongsToMany<Activity>,
}

#[factory(Photo)]
pub struct PhotoFactory;

impl PhotoFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Photo> {
        create!(Photo {
            path: format!("photos/{}.jpg", fake.unique().word()),
            original_name: format!("{}.jpg", fake.word()),
            size: 100_000,
        })
    }
}
