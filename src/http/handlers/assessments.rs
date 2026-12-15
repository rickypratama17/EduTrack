use std::collections::{HashMap, HashSet};

use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page};
use laravel::model::{create, row};
use laravel::prelude::*;
use laravel::validation::InvalidInput;
use serde::Serialize;

use crate::models::{Assessment, Grade, Indicator, IndicatorAspect, IndicatorTemplate, Semester, Student, User};
use crate::support::access::owner_scope;

pub const STARTER_TEMPLATE_NAME: &str = "Nilai Agama dan Budi Pekerti";

const STARTER_INDICATORS: [&str; 12] = [
    "Murid mempercayai adanya Tuhan Yang Maha Esa melalui Ciptaan-Nya",
    "Murid dapat menyebutkan nama tuhannya dan agama yang dipeluknya",
    "Dapat membedakan Ciptaan Allah (Manusia, Binatang, Tumbuhan, Alam semesta)",
    "Dapat menyebutkan nama-nama Malaikat dan tugasnya.",
    "Dapat menyebutkan nama-nama nabi ulul asmi (5)",
    "Dapat menyebutkan nama-nama kitab dan nabi pembawanya.",
    "Dapat menyebutkan bacaan Asmaul Husna.",
    "Murid Mengenal Kegiatan Ibadah sesuai dengan Agama dan Kepercayaannya",
    "Murid dapat menyebutkan kegiatan Ibadah menurut Agama dan kepercayaannya",
    "Menyebutkan Rukun Islam",
    "Menyebutkan Rukun Iman",
    "Menyebutkan kalimat Thoyyibah dan artinya",
];

#[laravel::query]
pub struct AssessmentFilters {
    student: Option<i64>,
    template: Option<i64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct IndexProps {
    students: Vec<StudentOption>,
    templates: Vec<TemplateSummary>,
    selected_student: Option<i64>,
    selected_template: Option<TemplateDetail>,
}

#[derive(Serialize)]
struct StudentOption {
    id: i64,
    name: String,
}

#[derive(Serialize)]
struct TemplateSummary {
    id: i64,
    name: String,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct TemplateDetail {
    id: i64,
    name: String,
    aspects: Vec<AspectDetail>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AspectDetail {
    id: i64,
    name: String,
    indicators: Vec<IndicatorDetail>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct IndicatorDetail {
    id: i64,
    name: String,
    semester_one: Option<Grade>,
    semester_two: Option<Grade>,
}

pub async fn index(user: Authenticated<User>, Query(filters): Query<AssessmentFilters>) -> laravel::Result<Page> {
    let owner = owner_scope(&user);

    let mut student_query = Student::query();
    if let Some(owner_id) = owner {
        student_query = student_query.filter(Student::user_id.eq(owner_id));
    }
    let students = student_query
        .order_by(Student::name)
        .get()
        .await?
        .into_iter()
        .map(|student| StudentOption {
            id: student.id,
            name: student.name,
        })
        .collect::<Vec<_>>();

    let mut template_query = IndicatorTemplate::query();
    if let Some(owner_id) = owner {
        template_query = template_query.filter(IndicatorTemplate::user_id.eq(owner_id));
    }
    let mut templates = template_query.order_by(IndicatorTemplate::id).get().await?;

    if templates.is_empty() {
        templates.push(create_starter_template(&user).await?);
    }

    let template_summaries = templates
        .iter()
        .map(|template| TemplateSummary {
            id: template.id,
            name: template.name.clone(),
        })
        .collect::<Vec<_>>();

    let selected_student = filters
        .student
        .filter(|id| students.iter().any(|student| student.id == *id))
        .or_else(|| students.first().map(|student| student.id));

    let selected_template_id = filters
        .template
        .filter(|id| templates.iter().any(|template| template.id == *id))
        .or_else(|| templates.first().map(|template| template.id));

    let selected_template = match selected_template_id {
        Some(id) => Some(load_template(id, selected_student).await?),
        None => None,
    };

    Ok(inertia::render(
        "assessments/Index",
        IndexProps {
            students,
            templates: template_summaries,
            selected_student,
            selected_template,
        },
    ))
}

async fn create_starter_template(user: &User) -> laravel::Result<IndicatorTemplate> {
    db::transaction(async |_| {
        let template = create!(IndicatorTemplate {
            user_id: user.id,
            name: STARTER_TEMPLATE_NAME,
        })
        .await?;

        let aspect = template
            .aspects()
            .create()
            .name(STARTER_TEMPLATE_NAME)
            .position(0)
            .await?;

        aspect
            .indicators()
            .create_many(
                STARTER_INDICATORS
                    .iter()
                    .enumerate()
                    .map(|(position, name)| Indicator::create().name(*name).position(position as i32)),
            )
            .await?;

        Ok(template)
    })
    .await
}

async fn load_template(template_id: i64, student_id: Option<i64>) -> laravel::Result<TemplateDetail> {
    let template = IndicatorTemplate::find_or_fail(template_id).await?;

    let aspects = IndicatorAspect::query()
        .filter(IndicatorAspect::template_id.eq(template.id))
        .order_by(IndicatorAspect::position)
        .order_by(IndicatorAspect::id)
        .get()
        .await?;

    let aspect_ids = aspects.iter().map(|aspect| aspect.id).collect::<Vec<_>>();
    let indicators = if aspect_ids.is_empty() {
        Vec::new()
    } else {
        Indicator::query()
            .filter(Indicator::aspect_id.is_in(&aspect_ids))
            .order_by(Indicator::position)
            .order_by(Indicator::id)
            .get()
            .await?
    };

    let indicator_ids = indicators.iter().map(|indicator| indicator.id).collect::<Vec<_>>();
    let assessments = match (student_id, indicator_ids.is_empty()) {
        (Some(student_id), false) => {
            Assessment::query()
                .filter(Assessment::student_id.eq(student_id))
                .filter(Assessment::indicator_id.is_in(&indicator_ids))
                .get()
                .await?
        }
        _ => Vec::new(),
    };

    let scores = assessments
        .into_iter()
        .map(|assessment| ((assessment.indicator_id, assessment.semester), assessment.value))
        .collect::<HashMap<_, _>>();

    let mut indicators_by_aspect: HashMap<i64, Vec<IndicatorDetail>> = HashMap::new();
    for indicator in indicators {
        let semester_one = scores.get(&(indicator.id, Semester::One)).copied();
        let semester_two = scores.get(&(indicator.id, Semester::Two)).copied();

        indicators_by_aspect
            .entry(indicator.aspect_id)
            .or_default()
            .push(IndicatorDetail {
                id: indicator.id,
                name: indicator.name,
                semester_one,
                semester_two,
            });
    }

    Ok(TemplateDetail {
        id: template.id,
        name: template.name,
        aspects: aspects
            .into_iter()
            .map(|aspect| AspectDetail {
                id: aspect.id,
                name: aspect.name,
                indicators: indicators_by_aspect.remove(&aspect.id).unwrap_or_default(),
            })
            .collect(),
    })
}

#[laravel::input]
#[serde(rename_all = "camelCase")]
#[validate(authenticated)]
pub struct SaveAssessments {
    #[validate(required.message("Pilih template penilaian terlebih dahulu."))]
    template_id: i64,
    #[validate(max_items(2000).message("Terlalu banyak nilai dalam sekali simpan."))]
    entries: Vec<AssessmentEntry>,
}

#[laravel::input]
#[serde(rename_all = "camelCase")]
pub struct AssessmentEntry {
    #[validate(required.message("Indikator tidak ditemukan."))]
    indicator_id: i64,
    semester: Semester,
    value: Grade,
}

pub async fn update(
    user: Authenticated<User>,
    student: Student,
    Valid(form): Valid<SaveAssessments>,
) -> laravel::Result<Redirect> {
    let owner = owner_scope(&user);

    let mut student_query = Student::query();
    if let Some(owner_id) = owner {
        student_query = student_query.filter(Student::user_id.eq(owner_id));
    }
    let student = student_query.find_or_fail(student.id).await?;

    let mut template_query = IndicatorTemplate::query();
    if let Some(owner_id) = owner {
        template_query = template_query.filter(IndicatorTemplate::user_id.eq(owner_id));
    }
    let template = template_query.find_or_fail(form.template_id).await?;

    let indicator_ids = template_indicator_ids(template.id).await?;
    let allowed = indicator_ids.iter().copied().collect::<HashSet<_>>();

    let mut errors = InvalidInput::new();
    if form.entries.iter().any(|entry| !allowed.contains(&entry.indicator_id)) {
        errors.add("entries", "Ada indikator yang tidak termasuk template ini.");
    }

    let mut seen = HashSet::new();
    if form
        .entries
        .iter()
        .any(|entry| !seen.insert((entry.indicator_id, entry.semester)))
    {
        errors.add("entries", "Ada nilai ganda untuk indikator dan semester yang sama.");
    }

    if !errors.is_empty() {
        return Err(errors.into());
    }

    db::transaction(async |_| {
        if !indicator_ids.is_empty() {
            Assessment::query()
                .filter(Assessment::student_id.eq(student.id))
                .filter(Assessment::indicator_id.is_in(&indicator_ids))
                .delete()
                .await?;
        }

        if !form.entries.is_empty() {
            Assessment::insert(form.entries.iter().map(|entry| {
                row!(Assessment {
                    student_id: student.id,
                    indicator_id: entry.indicator_id,
                    semester: entry.semester,
                    value: entry.value,
                })
            }))
            .await?;
        }

        Ok(())
    })
    .await?;

    Ok(Redirect::to("/penilaian")
        .with_query([("student", student.id), ("template", template.id)])
        .with("status", "Penilaian disimpan."))
}

async fn template_indicator_ids(template_id: i64) -> laravel::Result<Vec<i64>> {
    let aspect_ids = IndicatorAspect::query()
        .filter(IndicatorAspect::template_id.eq(template_id))
        .pluck(IndicatorAspect::id)
        .await?;

    if aspect_ids.is_empty() {
        return Ok(Vec::new());
    }

    Indicator::query()
        .filter(Indicator::aspect_id.is_in(&aspect_ids))
        .pluck(Indicator::id)
        .await
}
