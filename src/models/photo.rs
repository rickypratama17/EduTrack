use laravel::model::{BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Student;

#[model]
pub struct Photo {
    pub id: i64,
    pub path: String,
    pub original_name: String,
    pub size: i64,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many]
    pub students: BelongsToMany<Student>,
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
