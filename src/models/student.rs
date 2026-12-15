use laravel::model::{BelongsTo, BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{AcademicYear, Photo, User};

#[model]
pub struct Student {
    pub id: i64,
    pub academic_year_id: i64,
    pub user_id: Option<u64>,
    pub name: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to]
    pub academic_year: BelongsTo<AcademicYear>,
    #[belongs_to(foreign_key = "user_id")]
    pub owner: BelongsTo<Option<User>>,
    #[belongs_to_many]
    pub photos: BelongsToMany<Photo>,
}

#[factory(Student)]
pub struct StudentFactory;

impl StudentFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<Student> {
        create!(Student {
            academic_year: AcademicYear::factory(),
            name: fake.name(),
        })
    }
}
