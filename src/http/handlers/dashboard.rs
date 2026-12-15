use std::collections::{BTreeSet, HashMap};

use laravel::auth::Authenticated;
use laravel::http::{IntoResponse, Redirect, Response};
use laravel::inertia;
use serde::Serialize;

use crate::models::{Activity, Assessment, Grade, Indicator, IndicatorAspect, Photo, Student, User};
use crate::support::access::owner_scope;

const STANDARD_SCORE: u32 = 75;

#[laravel::auth::page(home)]
pub async fn show(user: Authenticated<User>) -> laravel::Result<Response> {
    if user.is_admin() {
        return Ok(Redirect::to(user.home()).into_response());
    }

    let owner = owner_scope(&user);

    let mut student_query = Student::query().with((Student::academic_year, Student::photos));
    let mut photo_query = Photo::query();
    let mut activity_query = Activity::query();

    if let Some(owner_id) = owner {
        student_query = student_query.filter(Student::user_id.eq(owner_id));
        photo_query = photo_query.filter(Photo::user_id.eq(owner_id));
        activity_query = activity_query.filter(Activity::user_id.eq(owner_id));
    }

    let students_raw = student_query.order_by(Student::name).get().await?;
    let photos = photo_query.order_by(Photo::id.desc()).get().await?;
    let activities_raw = activity_query.order_by(Activity::activity_date.desc()).get().await?;

    let student_ids = students_raw.iter().map(|s| s.id).collect::<Vec<_>>();
    let assessments = if student_ids.is_empty() {
        Vec::new()
    } else {
        Assessment::query()
            .filter(Assessment::student_id.is_in(&student_ids))
            .get()
            .await?
    };

    let indicator_ids = assessments.iter().map(|a| a.indicator_id).collect::<Vec<_>>();
    let indicators = if indicator_ids.is_empty() {
        Vec::new()
    } else {
        Indicator::query()
            .filter(Indicator::id.is_in(&indicator_ids))
            .get()
            .await?
    };
    let aspect_ids = indicators.iter().map(|i| i.aspect_id).collect::<Vec<_>>();
    let aspects = if aspect_ids.is_empty() {
        Vec::new()
    } else {
        IndicatorAspect::query()
            .filter(IndicatorAspect::id.is_in(&aspect_ids))
            .get()
            .await?
    };

    let aspect_names: HashMap<i64, String> = aspects.into_iter().map(|a| (a.id, a.name)).collect();
    let indicator_aspect: HashMap<i64, (i64, String)> = indicators
        .into_iter()
        .filter_map(|ind| {
            aspect_names
                .get(&ind.aspect_id)
                .map(|name| (ind.id, (ind.aspect_id, name.clone())))
        })
        .collect();

    let mut student_scores: HashMap<i64, Vec<u32>> = HashMap::new();
    let mut aspect_scores: HashMap<String, Vec<u32>> = HashMap::new();
    let mut student_aspect_scores: HashMap<(i64, String), Vec<u32>> = HashMap::new();

    for assessment in &assessments {
        let score = grade_score(assessment.value);
        student_scores.entry(assessment.student_id).or_default().push(score);

        if let Some((_, aspect_name)) = indicator_aspect.get(&assessment.indicator_id) {
            aspect_scores.entry(aspect_name.clone()).or_default().push(score);
            student_aspect_scores
                .entry((assessment.student_id, aspect_name.clone()))
                .or_default()
                .push(score);
        }
    }

    let student_names: HashMap<i64, String> = students_raw.iter().map(|s| (s.id, s.name.clone())).collect();

    let year_names: BTreeSet<String> = students_raw.iter().map(|s| s.academic_year.name.clone()).collect();
    let class_name = match year_names.len() {
        0 => "Belum ada kelas".to_owned(),
        1 => year_names.into_iter().next().unwrap_or_default(),
        _ => "Semua Tahun Ajaran".to_owned(),
    };

    let students: Vec<StudentSummary> = students_raw
        .iter()
        .map(|student| {
            let avg = student_scores
                .get(&student.id)
                .filter(|scores| !scores.is_empty())
                .map(|scores| scores.iter().sum::<u32>() / scores.len() as u32);

            StudentSummary {
                id: student.id,
                name: student.name.clone(),
                class_name: student.academic_year.name.clone(),
                has_photo: !student.photos.is_empty(),
                average: avg,
            }
        })
        .collect();

    let student_count = students.len() as u32;
    let photo_count = photos.len() as u32;
    let activity_count = activities_raw.len() as u32;
    let unassessed_count = students.iter().filter(|s| s.average.is_none()).count() as u32;
    let without_photo_count = students.iter().filter(|s| !s.has_photo).count() as u32;

    let stats = vec![
        Stat {
            label: "Total siswa",
            value: student_count,
            hint: if student_count == 0 {
                "Belum ada siswa".to_owned()
            } else {
                format!("Terdaftar di {class_name}")
            },
            tone: StatTone::Default,
        },
        Stat {
            label: "Foto kegiatan",
            value: photo_count,
            hint: "Tersimpan di galeri".to_owned(),
            tone: StatTone::Default,
        },
        Stat {
            label: "Catatan kegiatan",
            value: activity_count,
            hint: "Kegiatan tercatat".to_owned(),
            tone: StatTone::Default,
        },
        Stat {
            label: "Belum dinilai",
            value: unassessed_count,
            hint: if unassessed_count == 0 {
                "Semua siswa sudah dinilai".to_owned()
            } else {
                "Perlu input penilaian".to_owned()
            },
            tone: if unassessed_count > 0 {
                StatTone::Attention
            } else {
                StatTone::Default
            },
        },
    ];

    let mut todos = Vec::new();
    if student_count == 0 {
        todos.push(Todo {
            id: "add-student".to_owned(),
            title: "Tambahkan data siswa pertama".to_owned(),
            detail: "Mulai dengan mendaftarkan siswa ke tahun ajaran aktif.".to_owned(),
            href: "/siswa/create".to_owned(),
            tone: TodoTone::Info,
        });
    } else {
        if unassessed_count > 0 {
            todos.push(Todo {
                id: "unassessed-students".to_owned(),
                title: format!("{unassessed_count} siswa belum memiliki penilaian"),
                detail: "Lengkapi capaian indikator perkembangan siswa di halaman penilaian.".to_owned(),
                href: "/penilaian".to_owned(),
                tone: TodoTone::Warning,
            });
        }
        if without_photo_count > 0 {
            todos.push(Todo {
                id: "missing-photos".to_owned(),
                title: format!("{without_photo_count} siswa belum memiliki foto"),
                detail: "Unggah foto kegiatan lalu tandai siswa terkait.".to_owned(),
                href: "/galeri/upload".to_owned(),
                tone: TodoTone::Info,
            });
        }
    }

    let schedule: Vec<ScheduleEntry> = activities_raw
        .iter()
        .take(5)
        .map(|activity| ScheduleEntry {
            id: format!("activity-{}", activity.id),
            day: activity.activity_date.to_string(),
            date: activity.activity_date.to_string(),
            time: "Kegiatan".to_owned(),
            subject: activity.title.clone(),
            class_name: activity
                .category
                .clone()
                .unwrap_or_else(|| "Kegiatan belajar".to_owned()),
            status: ScheduleStatus::Upcoming,
            href: "/kegiatan".to_owned(),
        })
        .collect();

    let mut feed: Vec<(i64, ActivityEntry)> = Vec::new();
    for activity in activities_raw.iter().take(4) {
        feed.push((
            activity.created_at.as_second(),
            ActivityEntry {
                id: format!("act-{}", activity.id),
                text: format!("Kegiatan \"{}\" dicatat", activity.title),
                time: activity.activity_date.to_string(),
                kind: ActivityKind::Activity,
            },
        ));
    }
    for photo in photos.iter().take(4) {
        feed.push((
            photo.created_at.as_second(),
            ActivityEntry {
                id: format!("photo-{}", photo.id),
                text: format!("Foto \"{}\" diunggah ke galeri", photo.original_name),
                time: photo.created_at.to_string(),
                kind: ActivityKind::Photo,
            },
        ));
    }
    for student in students_raw.iter().take(4) {
        feed.push((
            student.created_at.as_second(),
            ActivityEntry {
                id: format!("student-{}", student.id),
                text: format!("Siswa {} terdaftar", student.name),
                time: student.created_at.to_string(),
                kind: ActivityKind::Student,
            },
        ));
    }
    feed.sort_by_key(|entry| std::cmp::Reverse(entry.0));
    let activities = feed.into_iter().take(6).map(|(_, entry)| entry).collect();

    let mut subjects: Vec<SubjectAverage> = aspect_scores
        .into_iter()
        .map(|(subject, scores)| SubjectAverage {
            subject,
            average: scores.iter().sum::<u32>() / scores.len() as u32,
        })
        .collect();
    subjects.sort_by(|a, b| a.subject.cmp(&b.subject));

    let mut below_standard: Vec<BelowStandardStudent> = student_aspect_scores
        .into_iter()
        .filter_map(|((student_id, subject), scores)| {
            let avg = scores.iter().sum::<u32>() / scores.len() as u32;
            (avg < STANDARD_SCORE).then(|| BelowStandardStudent {
                id: student_id as u64,
                name: student_names.get(&student_id).cloned().unwrap_or_default(),
                subject,
                score: avg,
            })
        })
        .collect();
    below_standard.sort_by_key(|entry| entry.score);
    below_standard.truncate(6);

    let quick_actions = vec![
        QuickAction {
            label: "Tambah siswa",
            description: "Daftarkan siswa baru ke tahun ajaran",
            href: "/siswa/create",
            icon: QuickActionIcon::Student,
            primary: true,
        },
        QuickAction {
            label: "Unggah foto",
            description: "Simpan foto kegiatan ke galeri",
            href: "/galeri/upload",
            icon: QuickActionIcon::Photo,
            primary: false,
        },
        QuickAction {
            label: "Catat kegiatan",
            description: "Buat catatan kegiatan belajar",
            href: "/kegiatan/create",
            icon: QuickActionIcon::Activity,
            primary: false,
        },
        QuickAction {
            label: "Input penilaian",
            description: "Isi capaian indikator siswa",
            href: "/penilaian",
            icon: QuickActionIcon::Grade,
            primary: false,
        },
    ];

    Ok(inertia::render(
        "dashboard/Index",
        DashboardProps {
            class_name,
            student_count,
            stats,
            quick_actions,
            todos,
            schedule,
            activities,
            students,
            subjects,
            below_standard,
            standard: STANDARD_SCORE,
        },
    )
    .into_response())
}

fn grade_score(grade: Grade) -> u32 {
    match grade {
        Grade::Bb => 25,
        Grade::Mb => 50,
        Grade::Bsh => 75,
        Grade::Bsb => 100,
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DashboardProps {
    class_name: String,
    student_count: u32,
    stats: Vec<Stat>,
    quick_actions: Vec<QuickAction>,
    todos: Vec<Todo>,
    schedule: Vec<ScheduleEntry>,
    activities: Vec<ActivityEntry>,
    students: Vec<StudentSummary>,
    subjects: Vec<SubjectAverage>,
    below_standard: Vec<BelowStandardStudent>,
    standard: u32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Stat {
    label: &'static str,
    value: u32,
    hint: String,
    tone: StatTone,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
enum StatTone {
    Default,
    Attention,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct QuickAction {
    label: &'static str,
    description: &'static str,
    href: &'static str,
    icon: QuickActionIcon,
    primary: bool,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
enum QuickActionIcon {
    Student,
    Photo,
    Activity,
    Grade,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Todo {
    id: String,
    title: String,
    detail: String,
    href: String,
    tone: TodoTone,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
enum TodoTone {
    Warning,
    Info,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ScheduleEntry {
    id: String,
    day: String,
    date: String,
    time: String,
    subject: String,
    class_name: String,
    status: ScheduleStatus,
    href: String,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
#[allow(dead_code)]
enum ScheduleStatus {
    NeedsGrading,
    Graded,
    Upcoming,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ActivityEntry {
    id: String,
    text: String,
    time: String,
    kind: ActivityKind,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
#[allow(dead_code)]
enum ActivityKind {
    Grade,
    Photo,
    Activity,
    Student,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct StudentSummary {
    id: i64,
    name: String,
    class_name: String,
    has_photo: bool,
    average: Option<u32>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SubjectAverage {
    subject: String,
    average: u32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BelowStandardStudent {
    id: u64,
    name: String,
    subject: String,
    score: u32,
}
