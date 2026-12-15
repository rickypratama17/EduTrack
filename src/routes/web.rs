use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;

use crate::http::handlers::{
    activities, admin_dashboard, admin_users, approval_pending, assessments, auth, dashboard, doku_webhook, gallery,
    google_auth, indicator_templates, payments, placeholder, students, user_statuses, welcome,
};
use crate::http::middleware::{ensure_admin, ensure_approved_teacher};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show);
        route.post("/login", auth::store);

        route.get("/register", auth::show_register);
        route.post("/register", auth::register);

        route.get("/auth/google", google_auth::redirect);
        route.get("/auth/google/callback", google_auth::callback);
    });

    route.middleware(Authenticate).group(|route| {
        route.get("/menunggu-persetujuan", approval_pending::show);
        route.post("/aktivasi/bayar", payments::store);
        route.post("/aktivasi/cek-status", payments::check);
        route.post("/logout", auth::logout);
    });

    route
        .post("/webhooks/doku", doku_webhook::notify)
        .without_middleware::<PreventRequestForgery>();

    route.middleware((Authenticate, ensure_admin)).group(|route| {
        route.get("/admin/dashboard", admin_dashboard::show);
        route.get("/admin/pengguna", admin_users::index);
        route.put("/admin/pengguna/{user}/status", user_statuses::update);
    });

    route
        .middleware((Authenticate, ensure_approved_teacher))
        .group(|route| {
            route.get("/dashboard", dashboard::show);

            route.get("/siswa", students::index);
            route.get("/siswa/create", students::create);
            route.post("/siswa", students::store);
            route.get("/siswa/{student}", students::show);

            route.get("/galeri", gallery::index);
            route.get("/galeri/upload", gallery::create);
            route.post("/galeri", gallery::store);
            route.get("/galeri/{photo}/file", gallery::file);

            route.get("/kegiatan", activities::index);
            route.get("/kegiatan/create", activities::create);
            route.post("/kegiatan", activities::store);

            route.get("/penilaian", assessments::index);
            route.put("/penilaian/{student}", assessments::update);
            route.post("/penilaian/templates", indicator_templates::store);
            route.put("/penilaian/templates/{indicator_template}", indicator_templates::update);
            route.get("/pengaturan", placeholder::settings);
        });

    route.fallback(async || laravel::abort(404));
}
