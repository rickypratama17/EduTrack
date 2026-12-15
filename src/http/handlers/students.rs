use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::inertia::{self, Page};
use laravel::model::create;
use laravel::prelude::*;
use laravel::validation::InvalidInput;
use serde::Serialize;

use crate::models::{AcademicYear, Student, User};
use crate::support::access::owner_scope;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct IndexProps {
    years: Vec<YearGroup>,
    total_students: usize,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct YearGroup {
    id: i64,
    name: String,
    students: Vec<StudentSummary>,
}

#[derive(Serialize)]
struct StudentSummary {
    id: i64,
    name: String,
}

pub async fn index(user: Authenticated<User>) -> laravel::Result<Page> {
    let mut query = Student::query().with(Student::academic_year);
    if let Some(owner) = owner_scope(&user) {
        query = query.filter(Student::user_id.eq(owner));
    }

    let students = query.order_by(Student::name).get().await?;

    let mut groups: HashMap<i64, YearGroup> = HashMap::new();
    for student in students {
        let year = groups.entry(student.academic_year_id).or_insert_with(|| YearGroup {
            id: student.academic_year_id,
            name: student.academic_year.name.clone(),
            students: Vec::new(),
        });

        year.students.push(StudentSummary {
            id: student.id,
            name: student.name,
        });
    }

    let total_students: usize = groups.values().map(|year| year.students.len()).sum();
    let mut years = groups.into_values().collect::<Vec<_>>();
    years.sort_by(|left, right| right.name.cmp(&left.name));

    Ok(inertia::render("students/Index", IndexProps { years, total_students }))
}

#[derive(Serialize)]
struct CreateProps {
    years: Vec<String>,
}

pub async fn create() -> laravel::Result<Page> {
    let years = AcademicYear::query()
        .order_by(AcademicYear::name.desc())
        .pluck(AcademicYear::name)
        .await?;

    Ok(inertia::render("students/Create", CreateProps { years }))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ShowProps {
    student: StudentProfile,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StudentProfile {
    id: i64,
    name: String,
    academic_year: String,
    photos: Vec<PhotoLink>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PhotoLink {
    id: i64,
    original_name: String,
}

pub async fn show(user: Authenticated<User>, student: Student) -> laravel::Result<Page> {
    let mut query = Student::query().with((Student::academic_year, Student::photos));
    if let Some(owner) = owner_scope(&user) {
        query = query.filter(Student::user_id.eq(owner));
    }

    let student = query.find_or_fail(student.id).await?;

    let academic_year = student.academic_year.name.clone();
    let mut photos = student
        .photos
        .iter()
        .map(|photo| PhotoLink {
            id: photo.id,
            original_name: photo.original_name.clone(),
        })
        .collect::<Vec<_>>();
    photos.sort_by_key(|photo| std::cmp::Reverse(photo.id));

    Ok(inertia::render(
        "students/Show",
        ShowProps {
            student: StudentProfile {
                id: student.id,
                name: student.name,
                academic_year,
                photos,
            },
        },
    ))
}

#[laravel::input]
#[validate(authenticated)]
pub struct StoreStudents {
    #[validate(
        required.message("Isi tahun ajaran terlebih dahulu."),
        max_length(50).message("Tahun ajaran maksimal 50 karakter.")
    )]
    year: String,
    #[validate(
        required.message("Isi minimal satu nama siswa."),
        max_items(100).message("Maksimal 100 siswa dalam sekali simpan."),
        distinct.message("Ada nama siswa yang sama. Hapus salah satunya."),
        each(
            required.message("Nama siswa tidak boleh kosong."),
            max_length(255).message("Nama siswa maksimal 255 karakter.")
        )
    )]
    names: Vec<String>,
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<StoreStudents>) -> laravel::Result<Redirect> {
    let year_name = form.year.trim();
    let names = form
        .names
        .iter()
        .map(|name| name.trim())
        .filter(|name| !name.is_empty())
        .collect::<Vec<_>>();

    if names.is_empty() {
        let mut errors = InvalidInput::new();
        errors.add("names", "Isi minimal satu nama siswa.");
        return Err(errors.into());
    }

    let year = AcademicYear::first_or_create(
        AcademicYear::name.eq(year_name),
        create!(AcademicYear { name: year_name }),
    )
    .await?;

    let count = names.len();
    let owner = owner_scope(&user);
    year.students()
        .create_many(
            names
                .into_iter()
                .map(|name| Student::create().name(name).user_id(owner)),
        )
        .await?;

    Ok(Redirect::to("/siswa").with(
        "status",
        format!("{count} siswa ditambahkan ke tahun ajaran {year_name}."),
    ))
}
