use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::http::handlers::{auth, dashboard, gallery, google_auth, placeholder, students, welcome};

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
        route.get("/dashboard", dashboard::show);

        route.get("/siswa", students::index);
        route.get("/siswa/create", students::create);
        route.post("/siswa", students::store);
        route.get("/siswa/{student}", students::show);

        route.get("/galeri", gallery::index);
        route.get("/galeri/upload", gallery::create);
        route.post("/galeri", gallery::store);
        route.get("/galeri/{photo}/file", gallery::file);

        route.get("/kegiatan", placeholder::activities);
        route.get("/kegiatan/create", placeholder::create_activity);

        route.get("/penilaian", placeholder::grades);
        route.get("/pengaturan", placeholder::settings);

        route.post("/logout", auth::logout);
    });

    route.fallback(async || laravel::abort(404));
}
