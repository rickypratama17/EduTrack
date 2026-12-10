use laravel::config::filesystems::{Filesystems, LaravelCloudDisk, LocalDisk};
use laravel::config::{self, Env};

#[config::section]
fn filesystems(env: &Env) -> Filesystems {
    let mut filesystems = Filesystems::from_env(env);

    let endpoint = env.get::<String>("R2_ENDPOINT").unwrap_or_default();
    let bucket = env.get::<String>("R2_BUCKET").unwrap_or_default();
    let access_key = env.get::<String>("R2_ACCESS_KEY_ID").unwrap_or_default();
    let secret_key = env.get::<String>("R2_SECRET_ACCESS_KEY").unwrap_or_default();

    // Cloudflare R2 talks the S3 API directly, so it needs no AWS SDK feature. Until the
    // account endpoint and keys are filled in, keep the app usable with a local disk.
    if endpoint.is_empty() || endpoint.contains("ACCOUNT_ID") || access_key.is_empty() || secret_key.is_empty() {
        filesystems.add_disk("r2", LocalDisk::new("storage/app/r2"));
    } else {
        let mut disk = LaravelCloudDisk::new(bucket, endpoint, access_key, secret_key);
        disk.region = env.get::<String>("R2_REGION").unwrap_or_else(|| "auto".into());

        if let Some(public_url) = env.get::<String>("R2_PUBLIC_URL").filter(|url| !url.is_empty()) {
            disk = disk.public_url(public_url);
        }

        filesystems.add_disk("r2", disk);
    }

    filesystems
}
