use std::collections::{HashMap, HashSet};

use laravel::cache;
use laravel::config::Section;
use laravel::db;
use laravel::inertia::{self, Page};
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::config::services::Admin;
use crate::http::handlers::assessments::STARTER_TEMPLATE_NAME;
use crate::models::{
    AcademicYear, AdminAction, IndicatorTemplate, Payment, PaymentEvent, PaymentStatus, Role, User, UserStatus,
};

/// Indonesian school days are counted in WIB so the charts and "today" figures match the
/// people using the application rather than UTC.
const TZ: &str = "Asia/Jakarta";
const CHART_DAYS: i64 = 14;
const WEEK_SECONDS: i64 = 7 * 24 * 60 * 60;

pub async fn show(admin: Section<Admin>) -> laravel::Result<Page> {
    let settings: Admin = (*admin).clone();

    // Aggregating every table on each visit would make the overview the heaviest page in the
    // app; two minutes is fresh enough for a management dashboard.
    let data: DashboardProps =
        cache::remember("admin:overview:v1", 2.minutes(), async || build(settings).await).await?;

    Ok(inertia::render("admin/dashboard/Index", data))
}

async fn build(settings: Admin) -> laravel::Result<DashboardProps> {
    let now = laravel::now();
    let local_now = now.in_tz(TZ)?;
    let now_seconds = now.timestamp().as_second();
    let today_start = local_now.start_of_day()?.timestamp().as_second();
    let month_start = local_now.first_of_month()?.timestamp().as_second();
    let week_start = now_seconds - WEEK_SECONDS;
    let stale_cutoff = now_seconds - settings.stale_payment_hours() * 60 * 60;
    let current_semester = current_semester(&local_now)?;

    let users = User::query().order_by(User::id).get().await?;
    let payments = Payment::query().order_by(Payment::id.desc()).get().await?;
    let templates = IndicatorTemplate::query().get().await?;
    let academic_years = AcademicYear::query().count().await?;

    let photos: Vec<PhotoUsage> = db::table("photos")
        .select(["user_id", "size", "created_at"])
        .get()
        .await?;
    let students: Vec<StudentOwner> = db::table("students")
        .select(["id", "user_id", "created_at"])
        .get()
        .await?;
    let activities: Vec<OwnerStamp> = db::table("activities").select(["user_id", "created_at"]).get().await?;
    let assessments: Vec<AssessmentUsage> = db::table("assessments")
        .select(["student_id", "semester", "value", "created_at"])
        .get()
        .await?;

    let queued_jobs = db::table("jobs").count().await?.try_into().unwrap_or(u32::MAX);
    let failed_jobs = db::table("failed_jobs").count().await?.try_into().unwrap_or(u32::MAX);

    let user_names: HashMap<u64, String> = users.iter().map(|user| (user.id, user.name.clone())).collect();
    let user_statuses: HashMap<u64, UserStatus> = users.iter().map(|user| (user.id, user.status)).collect();

    let teachers: Vec<&User> = users.iter().filter(|user| user.role == Role::User).collect();
    let approved: Vec<&User> = teachers
        .iter()
        .copied()
        .filter(|user| user.status == UserStatus::Approved)
        .collect();
    let approved_ids: HashSet<u64> = approved.iter().map(|user| user.id).collect();
    let teacher_total = teachers.len() as u32;
    let approved_total = approved.len() as u32;

    let pending_total = teachers
        .iter()
        .filter(|user| user.status == UserStatus::Pending)
        .count() as u32;
    let rejected_total = teachers
        .iter()
        .filter(|user| user.status == UserStatus::Rejected)
        .count() as u32;
    let via_google = teachers.iter().filter(|user| user.google_id.is_some()).count() as u32;
    let active_7 = approved
        .iter()
        .filter(|user| {
            user.last_login_at
                .is_some_and(|login| login.as_second() >= now_seconds - WEEK_SECONDS)
        })
        .count() as u32;
    let active_30 = approved
        .iter()
        .filter(|user| {
            user.last_login_at
                .is_some_and(|login| login.as_second() >= now_seconds - 30 * 24 * 60 * 60)
        })
        .count() as u32;

    let mut pending_users: Vec<PendingUser> = teachers
        .iter()
        .filter(|user| user.status == UserStatus::Pending)
        .map(|user| PendingUser {
            id: user.id,
            name: user.name.clone(),
            email: user.email.clone(),
            via_google: user.google_id.is_some(),
            registered_at: format_day(user.created_at),
            waiting_hours: ((now_seconds - user.created_at.as_second()).max(0)) / 3600,
        })
        .collect();
    pending_users.sort_by_key(|user| std::cmp::Reverse(user.waiting_hours));
    pending_users.truncate(6);

    let student_counts = count_by_owner(students.iter().map(|student| student.user_id));
    let photo_counts = count_by_owner(photos.iter().map(|photo| photo.user_id));
    let activity_counts = count_by_owner(activities.iter().map(|activity| activity.user_id));

    let student_owner: HashMap<i64, u64> = students
        .iter()
        .filter_map(|student| student.user_id.map(|owner| (student.id, owner)))
        .collect();

    let mut assessment_counts: HashMap<u64, u32> = HashMap::new();
    let mut graded_this_semester: HashSet<u64> = HashSet::new();
    let mut grade_counts: HashMap<&str, u32> = HashMap::new();

    for assessment in &assessments {
        *grade_counts.entry(grade_bucket(&assessment.value)).or_default() += 1;

        if let Some(&owner) = student_owner.get(&assessment.student_id) {
            *assessment_counts.entry(owner).or_default() += 1;

            if assessment.semester == current_semester && approved_ids.contains(&owner) {
                graded_this_semester.insert(owner);
            }
        }
    }

    let student_count = students.len();
    let photo_count = photos.len();
    let activity_count = activities.len();
    let assessment_count = assessments.len();

    let mut storage_by_owner: HashMap<u64, (i64, u32)> = HashMap::new();
    for photo in &photos {
        if let Some(owner) = photo.user_id {
            let entry = storage_by_owner.entry(owner).or_default();
            entry.0 += photo.size;
            entry.1 += 1;
        }
    }

    let storage_bytes: i64 = photos.iter().map(|photo| photo.size).sum();
    let storage_limit = settings.storage_limit_bytes();
    let storage_percent = if storage_limit > 0 {
        ((storage_bytes.max(0) * 100) / storage_limit).min(100) as u32
    } else {
        0
    };

    let mut storage_users: Vec<StorageUser> = storage_by_owner
        .into_iter()
        .filter_map(|(owner, (bytes, photos))| {
            user_names.get(&owner).map(|name| StorageUser {
                name: name.clone(),
                bytes,
                photos,
            })
        })
        .collect();
    storage_users.sort_by_key(|entry| std::cmp::Reverse(entry.bytes));
    storage_users.truncate(5);

    let mut top_teachers: Vec<TeacherUsage> = approved
        .iter()
        .map(|teacher| {
            let students = *student_counts.get(&teacher.id).unwrap_or(&0);
            let photos = *photo_counts.get(&teacher.id).unwrap_or(&0);
            let activities = *activity_counts.get(&teacher.id).unwrap_or(&0);
            let assessments = *assessment_counts.get(&teacher.id).unwrap_or(&0);

            TeacherUsage {
                name: teacher.name.clone(),
                students,
                photos,
                activities,
                assessments,
                total: students + photos + activities + assessments,
            }
        })
        .filter(|usage| usage.total > 0)
        .collect();
    top_teachers.sort_by_key(|usage| std::cmp::Reverse(usage.total));
    top_teachers.truncate(5);

    let empty_teachers: Vec<NamedUser> = approved
        .iter()
        .filter(|teacher| student_counts.get(&teacher.id).copied().unwrap_or(0) == 0)
        .map(|teacher| NamedUser {
            name: teacher.name.clone(),
            email: teacher.email.clone(),
        })
        .collect();

    let adopted = |counts: &HashMap<u64, u32>| -> u32 {
        approved_ids
            .iter()
            .filter(|owner| counts.get(owner).copied().unwrap_or(0) > 0)
            .count() as u32
    };
    let assessment_owners: HashMap<u64, u32> = assessment_counts.clone();
    let adoption = vec![
        AdoptionStat::new("Menambah siswa", adopted(&student_counts), approved_total),
        AdoptionStat::new("Mengunggah foto", adopted(&photo_counts), approved_total),
        AdoptionStat::new("Mencatat kegiatan", adopted(&activity_counts), approved_total),
        AdoptionStat::new("Mengisi penilaian", adopted(&assessment_owners), approved_total),
    ];

    let starter_templates = templates
        .iter()
        .filter(|template| template.name == STARTER_TEMPLATE_NAME)
        .count() as u32;
    let template_total = templates.len() as u32;
    let graded_teachers = graded_this_semester.len() as u32;

    let total_grades: u32 = grade_counts.values().sum();
    let distribution = [
        ("BB", "Belum berkembang"),
        ("MB", "Mulai berkembang"),
        ("BSH", "Berkembang sesuai harapan"),
        ("BSB", "Berkembang sangat baik"),
    ]
    .into_iter()
    .map(|(grade, label)| {
        let count = grade_counts.get(grade).copied().unwrap_or(0);
        GradeStat {
            grade: grade.to_owned(),
            label: label.to_owned(),
            count,
            percent: percentage(count, total_grades),
        }
    })
    .collect();

    let mut status_counts: HashMap<PaymentStatus, u32> = HashMap::new();
    for payment in &payments {
        *status_counts.entry(payment.status).or_default() += 1;
    }

    let mut paid_total = 0i64;
    let mut revenue_today = 0i64;
    let mut revenue_month = 0i64;
    for payment in &payments {
        if payment.status != PaymentStatus::Paid {
            continue;
        }

        paid_total += payment.amount;

        if let Some(paid_at) = payment.paid_at {
            let paid_seconds = paid_at.as_second();

            if paid_seconds >= today_start {
                revenue_today += payment.amount;
            }

            if paid_seconds >= month_start {
                revenue_month += payment.amount;
            }
        }
    }

    let stale_pending = payments
        .iter()
        .filter(|payment| payment.status == PaymentStatus::Pending && payment.created_at.as_second() <= stale_cutoff)
        .count() as u32;

    let mut seen_paid_users = HashSet::new();
    let mut paid_without_access = Vec::new();
    for payment in &payments {
        if payment.status != PaymentStatus::Paid
            || user_statuses.get(&payment.user_id).copied() == Some(UserStatus::Approved)
            || !seen_paid_users.insert(payment.user_id)
        {
            continue;
        }

        paid_without_access.push(PaidWithoutAccess {
            name: user_names
                .get(&payment.user_id)
                .cloned()
                .unwrap_or_else(|| "Pengguna tidak dikenal".to_owned()),
            order_id: payment.order_id.clone(),
            paid_at: payment.paid_at.map(format_datetime),
        });
    }
    let paid_without_access_total = paid_without_access.len() as u32;
    paid_without_access.truncate(5);

    let recent_transactions = payments
        .iter()
        .take(8)
        .map(|payment| TransactionRow {
            order_id: payment.order_id.clone(),
            user_name: user_names
                .get(&payment.user_id)
                .cloned()
                .unwrap_or_else(|| "Pengguna tidak dikenal".to_owned()),
            amount: payment.amount,
            status: payment.status,
            created_at: format_datetime(payment.created_at),
        })
        .collect();

    let signup_chart = daily_counts(teachers.iter().map(|user| user.created_at))?;
    let revenue_chart = daily_sums(
        payments
            .iter()
            .filter(|payment| payment.status == PaymentStatus::Paid)
            .filter_map(|payment| payment.paid_at.map(|paid_at| (paid_at, payment.amount))),
    )?;

    let invoice_users: HashSet<u64> = payments.iter().map(|payment| payment.user_id).collect();
    let paid_users: HashSet<u64> = payments
        .iter()
        .filter(|payment| payment.status == PaymentStatus::Paid)
        .map(|payment| payment.user_id)
        .collect();
    let funnel = vec![
        FunnelStep::new("Mendaftar", teacher_total, teacher_total),
        FunnelStep::new("Membuat tagihan", invoice_users.len() as u32, teacher_total),
        FunnelStep::new("Membayar", paid_users.len() as u32, teacher_total),
        FunnelStep::new("Akun aktif", approved_total, teacher_total),
    ];

    let activation_times: Vec<i64> = approved
        .iter()
        .filter_map(|user| {
            user.activated_at
                .map(|activated| activated.as_second() - user.created_at.as_second())
        })
        .filter(|seconds| *seconds >= 0)
        .collect();
    let average_activation_hours = if activation_times.is_empty() {
        None
    } else {
        let total: i64 = activation_times.iter().sum();
        Some(total as f64 / activation_times.len() as f64 / 3600.0)
    };

    let audit = AdminAction::query()
        .order_by(AdminAction::id.desc())
        .limit(8)
        .get()
        .await?
        .into_iter()
        .map(|action| AuditEntry {
            id: action.id,
            actor: user_names
                .get(&action.actor_id)
                .cloned()
                .unwrap_or_else(|| "Admin".to_owned()),
            target: user_names
                .get(&action.target_user_id)
                .cloned()
                .unwrap_or_else(|| "Pengguna".to_owned()),
            action: action.action,
            from_value: action.from_value.unwrap_or_default(),
            to_value: action.to_value.unwrap_or_default(),
            at: format_datetime(action.created_at),
        })
        .collect();

    let mut registrations: Vec<RegistrationEntry> = teachers
        .iter()
        .rev()
        .take(5)
        .map(|user| RegistrationEntry {
            name: user.name.clone(),
            email: user.email.clone(),
            via_google: user.google_id.is_some(),
            status: user.status,
            at: format_datetime(user.created_at),
        })
        .collect();
    registrations.truncate(5);

    let payment_events = PaymentEvent::query()
        .order_by(PaymentEvent::id.desc())
        .limit(8)
        .get()
        .await?
        .into_iter()
        .map(|event| PaymentEventRow {
            order_id: event.order_id,
            status: event.status,
            source: event.source,
            at: format_datetime(event.created_at),
        })
        .collect();

    let new_students = students
        .iter()
        .filter(|student| student.created_at.as_second() >= week_start)
        .count() as u32;
    let new_photos = photos
        .iter()
        .filter(|photo| photo.created_at.as_second() >= week_start)
        .count() as u32;
    let new_activities = activities
        .iter()
        .filter(|activity| activity.created_at.as_second() >= week_start)
        .count() as u32;
    let new_assessments = assessments
        .iter()
        .filter(|assessment| assessment.created_at.as_second() >= week_start)
        .count() as u32;

    let average_students_per_teacher = (student_count as u32).checked_div(approved_total).unwrap_or(0);

    Ok(DashboardProps {
        generated_at: format_datetime(now.timestamp()),
        stats: HeadlineStats {
            teachers: teacher_total,
            pending: pending_total,
            revenue_month,
            active_teachers: active_30,
            storage_bytes,
            storage_limit_bytes: storage_limit,
            storage_percent,
        },
        pending_users,
        payments_attention: PaymentsAttention {
            stale_pending,
            failed: status_counts.get(&PaymentStatus::Failed).copied().unwrap_or(0),
            expired: status_counts.get(&PaymentStatus::Expired).copied().unwrap_or(0),
            paid_without_access: paid_without_access_total,
            stale_hours: settings.stale_payment_hours(),
            users: paid_without_access,
        },
        signup_chart,
        revenue_chart,
        funnel,
        average_activation_hours,
        users: UserBreakdown {
            total: users.len() as u32,
            admins: users.iter().filter(|user| user.role == Role::Admin).count() as u32,
            teachers: teacher_total,
            pending: pending_total,
            approved: approved_total,
            rejected: rejected_total,
            via_google,
            via_email: teacher_total.saturating_sub(via_google),
            active_7,
            active_30,
        },
        payments: PaymentStats {
            today: revenue_today,
            month: revenue_month,
            total: paid_total,
            paid: status_counts.get(&PaymentStatus::Paid).copied().unwrap_or(0),
            pending: status_counts.get(&PaymentStatus::Pending).copied().unwrap_or(0),
            failed: status_counts.get(&PaymentStatus::Failed).copied().unwrap_or(0),
            expired: status_counts.get(&PaymentStatus::Expired).copied().unwrap_or(0),
            recent: recent_transactions,
        },
        content: ContentStats {
            students: student_count as u32,
            academic_years: academic_years as u32,
            photos: photo_count as u32,
            activities: activity_count as u32,
            assessments: assessment_count as u32,
            new_students,
            new_photos,
            new_activities,
            new_assessments,
            average_students_per_teacher,
        },
        adoption,
        top_teachers,
        empty_teachers,
        assessments: AssessmentStats {
            templates_total: template_total,
            templates_starter: starter_templates,
            templates_custom: template_total.saturating_sub(starter_templates),
            graded_teachers,
            teachers_total: approved_total,
            graded_percent: percentage(graded_teachers, approved_total),
            distribution,
        },
        health: HealthStats {
            version: laravel::VERSION.to_owned(),
            storage_mode: settings.storage_mode().to_owned(),
            queue_jobs: queued_jobs,
            failed_jobs,
        },
        storage_users,
        audit,
        registrations,
        payment_events,
    })
}

fn count_by_owner<I>(owners: I) -> HashMap<u64, u32>
where
    I: IntoIterator<Item = Option<u64>>,
{
    let mut counts = HashMap::new();
    for owner in owners.into_iter().flatten() {
        *counts.entry(owner).or_default() += 1;
    }
    counts
}

fn percentage(part: u32, whole: u32) -> u32 {
    (part.saturating_mul(100) + whole / 2).checked_div(whole).unwrap_or(0)
}

fn grade_bucket(value: &str) -> &str {
    match value {
        "BB" | "MB" | "BSH" | "BSB" => value,
        _ => "lainnya",
    }
}

fn current_semester(now: &laravel::time::ZonedDateTime) -> laravel::Result<String> {
    let month = now
        .format("%m")
        .parse::<u32>()
        .map_err(|_| laravel::Error::msg("the current month can't be read"))?;

    Ok(if (7..=12).contains(&month) { "one" } else { "two" }.to_owned())
}

fn format_day(timestamp: Timestamp) -> String {
    timestamp
        .in_tz(TZ)
        .map_or_else(|_| String::new(), |local| local.format("%d/%m/%Y"))
}

fn format_datetime(timestamp: Timestamp) -> String {
    timestamp
        .in_tz(TZ)
        .map_or_else(|_| String::new(), |local| local.format("%d/%m/%Y %H:%M"))
}

fn chart_days() -> laravel::Result<Vec<(String, String)>> {
    let today = laravel::now().in_tz(TZ)?.date();

    Ok((0..CHART_DAYS)
        .map(|offset| {
            let day = today.minus((CHART_DAYS - 1 - offset).days());
            (day.format("%Y-%m-%d"), day.format("%d/%m"))
        })
        .collect())
}

fn daily_counts<I>(timestamps: I) -> laravel::Result<Vec<ChartBar>>
where
    I: IntoIterator<Item = Timestamp>,
{
    let mut totals: HashMap<String, i64> = HashMap::new();
    for timestamp in timestamps {
        *totals
            .entry(timestamp.in_tz(TZ)?.date().format("%Y-%m-%d"))
            .or_default() += 1;
    }

    Ok(chart_days()?
        .into_iter()
        .map(|(key, label)| ChartBar {
            label,
            value: totals.get(&key).copied().unwrap_or(0),
        })
        .collect())
}

fn daily_sums<I>(entries: I) -> laravel::Result<Vec<ChartBar>>
where
    I: IntoIterator<Item = (Timestamp, i64)>,
{
    let mut totals: HashMap<String, i64> = HashMap::new();
    for (timestamp, amount) in entries {
        *totals
            .entry(timestamp.in_tz(TZ)?.date().format("%Y-%m-%d"))
            .or_default() += amount;
    }

    Ok(chart_days()?
        .into_iter()
        .map(|(key, label)| ChartBar {
            label,
            value: totals.get(&key).copied().unwrap_or(0),
        })
        .collect())
}

#[derive(db::FromRow)]
struct PhotoUsage {
    user_id: Option<u64>,
    size: i64,
    created_at: Timestamp,
}

#[derive(db::FromRow)]
struct StudentOwner {
    id: i64,
    user_id: Option<u64>,
    created_at: Timestamp,
}

#[derive(db::FromRow)]
struct OwnerStamp {
    user_id: Option<u64>,
    created_at: Timestamp,
}

#[derive(db::FromRow)]
struct AssessmentUsage {
    student_id: i64,
    semester: String,
    value: String,
    created_at: Timestamp,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct DashboardProps {
    generated_at: String,
    stats: HeadlineStats,
    pending_users: Vec<PendingUser>,
    payments_attention: PaymentsAttention,
    signup_chart: Vec<ChartBar>,
    revenue_chart: Vec<ChartBar>,
    funnel: Vec<FunnelStep>,
    average_activation_hours: Option<f64>,
    users: UserBreakdown,
    payments: PaymentStats,
    content: ContentStats,
    adoption: Vec<AdoptionStat>,
    top_teachers: Vec<TeacherUsage>,
    empty_teachers: Vec<NamedUser>,
    assessments: AssessmentStats,
    health: HealthStats,
    storage_users: Vec<StorageUser>,
    audit: Vec<AuditEntry>,
    registrations: Vec<RegistrationEntry>,
    payment_events: Vec<PaymentEventRow>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct HeadlineStats {
    teachers: u32,
    pending: u32,
    revenue_month: i64,
    active_teachers: u32,
    storage_bytes: i64,
    storage_limit_bytes: i64,
    storage_percent: u32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PendingUser {
    id: u64,
    name: String,
    email: String,
    via_google: bool,
    registered_at: String,
    waiting_hours: i64,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PaymentsAttention {
    stale_pending: u32,
    failed: u32,
    expired: u32,
    paid_without_access: u32,
    stale_hours: i64,
    users: Vec<PaidWithoutAccess>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PaidWithoutAccess {
    name: String,
    order_id: String,
    paid_at: Option<String>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ChartBar {
    label: String,
    value: i64,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct FunnelStep {
    label: String,
    count: u32,
    percent: u32,
}

impl FunnelStep {
    fn new(label: &str, count: u32, base: u32) -> Self {
        Self {
            label: label.to_owned(),
            count,
            percent: percentage(count, base),
        }
    }
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct UserBreakdown {
    total: u32,
    admins: u32,
    teachers: u32,
    pending: u32,
    approved: u32,
    rejected: u32,
    via_google: u32,
    via_email: u32,
    active_7: u32,
    active_30: u32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PaymentStats {
    today: i64,
    month: i64,
    total: i64,
    paid: u32,
    pending: u32,
    failed: u32,
    expired: u32,
    recent: Vec<TransactionRow>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TransactionRow {
    order_id: String,
    user_name: String,
    amount: i64,
    status: PaymentStatus,
    created_at: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct ContentStats {
    students: u32,
    academic_years: u32,
    photos: u32,
    activities: u32,
    assessments: u32,
    new_students: u32,
    new_photos: u32,
    new_activities: u32,
    new_assessments: u32,
    average_students_per_teacher: u32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AdoptionStat {
    label: String,
    teachers: u32,
    percent: u32,
}

impl AdoptionStat {
    fn new(label: &str, teachers: u32, base: u32) -> Self {
        Self {
            label: label.to_owned(),
            teachers,
            percent: percentage(teachers, base),
        }
    }
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct TeacherUsage {
    name: String,
    students: u32,
    photos: u32,
    activities: u32,
    assessments: u32,
    total: u32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct NamedUser {
    name: String,
    email: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AssessmentStats {
    templates_total: u32,
    templates_starter: u32,
    templates_custom: u32,
    graded_teachers: u32,
    teachers_total: u32,
    graded_percent: u32,
    distribution: Vec<GradeStat>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct GradeStat {
    grade: String,
    label: String,
    count: u32,
    percent: u32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct HealthStats {
    version: String,
    storage_mode: String,
    queue_jobs: u32,
    failed_jobs: u32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct StorageUser {
    name: String,
    bytes: i64,
    photos: u32,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct AuditEntry {
    id: i64,
    actor: String,
    target: String,
    action: String,
    from_value: String,
    to_value: String,
    at: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RegistrationEntry {
    name: String,
    email: String,
    via_google: bool,
    status: UserStatus,
    at: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PaymentEventRow {
    order_id: String,
    status: String,
    source: String,
    at: String,
}
