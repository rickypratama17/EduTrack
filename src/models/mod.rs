mod academic_year;
mod photo;
mod student;
mod user;

pub use academic_year::{AcademicYear, AcademicYearFactory};
pub use photo::{Photo, PhotoFactory};
pub use student::{Student, StudentFactory};
pub use user::{Role, User, UserFactory};
