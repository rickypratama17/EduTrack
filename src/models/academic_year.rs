use laravel::model::{Faker, HasMany, IntoCreate, create, factory, model};
use laravel::time::Timestamp;

use crate::models::Student;

#[model]
pub struct AcademicYear {
    pub id: i64,
    pub name: String,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[has_many]
    pub students: HasMany<Student>,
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
