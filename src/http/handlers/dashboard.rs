use laravel::inertia::{self, Page};
use serde::Serialize;

use crate::models::Student;

#[laravel::auth::page(home)]
pub async fn show() -> laravel::Result<Page> {
    let mut dashboard = demo_dashboard();
    dashboard.students = Student::query()
        .with(Student::academic_year)
        .order_by(Student::name)
        .get()
        .await?
        .into_iter()
        .map(|student| {
            let class_name = student.academic_year.name.clone();

            StudentSummary {
                id: student.id,
                name: student.name,
                class_name,
                has_photo: false,
                average: None,
            }
        })
        .collect();

    Ok(inertia::render("dashboard/Index", dashboard))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DashboardProps {
    class_name: &'static str,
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
    hint: &'static str,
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
    id: &'static str,
    title: &'static str,
    detail: &'static str,
    href: &'static str,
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
    id: &'static str,
    day: &'static str,
    date: &'static str,
    time: &'static str,
    subject: &'static str,
    class_name: &'static str,
    status: ScheduleStatus,
    href: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
enum ScheduleStatus {
    NeedsGrading,
    Graded,
    Upcoming,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ActivityEntry {
    id: &'static str,
    text: &'static str,
    time: &'static str,
    kind: ActivityKind,
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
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
    subject: &'static str,
    average: u32,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BelowStandardStudent {
    id: u64,
    name: &'static str,
    subject: &'static str,
    score: u32,
}

// Demo data until the student, activity and grade models exist.
fn demo_dashboard() -> DashboardProps {
    DashboardProps {
        class_name: "Kelas 5A",
        student_count: 28,
        stats: vec![
            Stat {
                label: "Total siswa",
                value: 28,
                hint: "Terdaftar di Kelas 5A",
                tone: StatTone::Default,
            },
            Stat {
                label: "Kegiatan minggu ini",
                value: 6,
                hint: "2 kegiatan hari ini",
                tone: StatTone::Default,
            },
            Stat {
                label: "Nilai belum diinput",
                value: 12,
                hint: "Dari 3 kegiatan",
                tone: StatTone::Attention,
            },
            Stat {
                label: "Siswa tanpa foto",
                value: 5,
                hint: "Perlu dilengkapi",
                tone: StatTone::Attention,
            },
        ],
        quick_actions: vec![
            QuickAction {
                label: "Tambah siswa",
                description: "Daftarkan siswa baru",
                href: "/siswa/create",
                icon: QuickActionIcon::Student,
                primary: false,
            },
            QuickAction {
                label: "Unggah foto",
                description: "Lengkapi foto siswa",
                href: "/galeri/upload",
                icon: QuickActionIcon::Photo,
                primary: false,
            },
            QuickAction {
                label: "Tambah kegiatan",
                description: "Buat jadwal kegiatan",
                href: "/kegiatan/create",
                icon: QuickActionIcon::Activity,
                primary: false,
            },
            QuickAction {
                label: "Input nilai",
                description: "Nilai kegiatan terbaru",
                href: "/penilaian",
                icon: QuickActionIcon::Grade,
                primary: true,
            },
        ],
        todos: vec![
            Todo {
                id: "pramuka",
                title: "5 siswa belum dinilai",
                detail: "Kegiatan Pramuka · kemarin",
                href: "/penilaian?kegiatan=pramuka",
                tone: TodoTone::Warning,
            },
            Todo {
                id: "foto",
                title: "3 siswa belum punya foto",
                detail: "Lengkapi foto untuk profil siswa",
                href: "/siswa?filter=tanpa-foto",
                tone: TodoTone::Info,
            },
            Todo {
                id: "seni-rupa",
                title: "Kegiatan Seni Rupa belum dinilai",
                detail: "Kegiatan kemarin · 28 siswa",
                href: "/penilaian?kegiatan=seni-rupa",
                tone: TodoTone::Warning,
            },
        ],
        schedule: vec![
            ScheduleEntry {
                id: "matematika",
                day: "Hari ini",
                date: "9 Des",
                time: "07.30",
                subject: "Matematika",
                class_name: "Kelas 5A",
                status: ScheduleStatus::NeedsGrading,
                href: "/penilaian?kegiatan=matematika",
            },
            ScheduleEntry {
                id: "bahasa-indonesia",
                day: "Hari ini",
                date: "9 Des",
                time: "09.00",
                subject: "Bahasa Indonesia",
                class_name: "Kelas 5A",
                status: ScheduleStatus::Graded,
                href: "/penilaian?kegiatan=bahasa-indonesia",
            },
            ScheduleEntry {
                id: "ipa",
                day: "Besok",
                date: "10 Des",
                time: "08.00",
                subject: "IPA",
                class_name: "Kelas 5A",
                status: ScheduleStatus::Upcoming,
                href: "/penilaian?kegiatan=ipa",
            },
            ScheduleEntry {
                id: "pramuka",
                day: "Besok",
                date: "10 Des",
                time: "10.00",
                subject: "Pramuka",
                class_name: "Kelas 5A",
                status: ScheduleStatus::Upcoming,
                href: "/penilaian?kegiatan=pramuka",
            },
            ScheduleEntry {
                id: "seni-rupa",
                day: "Lusa",
                date: "11 Des",
                time: "07.30",
                subject: "Seni Rupa",
                class_name: "Kelas 5A",
                status: ScheduleStatus::Upcoming,
                href: "/penilaian?kegiatan=seni-rupa",
            },
        ],
        activities: vec![
            ActivityEntry {
                id: "nilai-budi",
                text: "Nilai Matematika Budi disimpan",
                time: "10 menit lalu",
                kind: ActivityKind::Grade,
            },
            ActivityEntry {
                id: "foto-ani",
                text: "Foto Ani ditambahkan",
                time: "25 menit lalu",
                kind: ActivityKind::Photo,
            },
            ActivityEntry {
                id: "kegiatan-pramuka",
                text: "Kegiatan Pramuka ditambahkan",
                time: "1 jam lalu",
                kind: ActivityKind::Activity,
            },
            ActivityEntry {
                id: "nilai-bahasa",
                text: "Nilai Bahasa Indonesia 24 siswa disimpan",
                time: "2 jam lalu",
                kind: ActivityKind::Grade,
            },
            ActivityEntry {
                id: "data-rina",
                text: "Data siswa Rina diperbarui",
                time: "3 jam lalu",
                kind: ActivityKind::Student,
            },
            ActivityEntry {
                id: "foto-empat-siswa",
                text: "Foto 4 siswa diunggah",
                time: "Kemarin",
                kind: ActivityKind::Photo,
            },
        ],
        students: Vec::new(),
        subjects: vec![
            SubjectAverage {
                subject: "Matematika",
                average: 78,
            },
            SubjectAverage {
                subject: "Bahasa Indonesia",
                average: 84,
            },
            SubjectAverage {
                subject: "IPA",
                average: 76,
            },
            SubjectAverage {
                subject: "IPS",
                average: 82,
            },
            SubjectAverage {
                subject: "Seni Rupa",
                average: 87,
            },
            SubjectAverage {
                subject: "PJOK",
                average: 85,
            },
        ],
        below_standard: vec![
            BelowStandardStudent {
                id: 1,
                name: "Budi Santoso",
                subject: "Matematika",
                score: 68,
            },
            BelowStandardStudent {
                id: 3,
                name: "Rina Wulandari",
                subject: "IPA",
                score: 71,
            },
            BelowStandardStudent {
                id: 12,
                name: "Rudi Hartono",
                subject: "Matematika",
                score: 69,
            },
            BelowStandardStudent {
                id: 6,
                name: "Fajar Nugroho",
                subject: "Bahasa Indonesia",
                score: 73,
            },
        ],
        standard: 75,
    }
}
