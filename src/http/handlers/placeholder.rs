use laravel::inertia::{self, Page};
use serde::Serialize;

#[derive(Serialize)]
struct PlaceholderProps {
    title: &'static str,
    description: String,
}

fn page(title: &'static str, description: impl Into<String>) -> Page {
    inertia::render(
        "dashboard/Placeholder",
        PlaceholderProps {
            title,
            description: description.into(),
        },
    )
}

pub async fn activities() -> Page {
    page(
        "Kegiatan",
        "Daftar kegiatan dan kalender kelas akan tampil di halaman ini.",
    )
}

pub async fn create_activity() -> Page {
    page(
        "Tambah kegiatan",
        "Form untuk membuat kegiatan baru akan tampil di halaman ini.",
    )
}

pub async fn grades() -> Page {
    page(
        "Penilaian",
        "Halaman input dan rekap nilai kegiatan akan tampil di halaman ini.",
    )
}

pub async fn settings() -> Page {
    page("Pengaturan", "Pengaturan akun dan sekolah akan tampil di halaman ini.")
}
