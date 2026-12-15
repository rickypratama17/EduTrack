use laravel::model::{BelongsToMany, Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::{Student, TeachingAssignment, User};

#[model]
pub struct AcademicYear {
    pub id: i64,
    pub name: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub students: HasMany<Student>,
    #[belongs_to_many]
    pub teachers: BelongsToMany<User, TeachingAssignment>,
}

#[factory(AcademicYear)]
pub struct AcademicYearFactory;

impl AcademicYearFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<AcademicYear> {
        create!(AcademicYear {
            name: fake.unique().word(),
        })
    }
}
