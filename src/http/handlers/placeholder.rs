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

pub async fn settings() -> Page {
    page("Pengaturan", "Pengaturan akun dan sekolah akan tampil di halaman ini.")
}
