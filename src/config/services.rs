use laravel::config::Section;

#[derive(Debug, Clone, Section)]
pub struct Sentry {
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct Google {
    #[env("GOOGLE_CLIENT_ID")]
    pub client_id: Option<String>,
    #[env("GOOGLE_CLIENT_SECRET")]
    pub client_secret: Option<String>,
    #[env("GOOGLE_REDIRECT_URI")]
    pub redirect: Option<String>,
}

#[derive(Debug, Clone, Section)]
pub struct Doku {
    #[env("DOKU_CLIENT_ID")]
    pub client_id: Option<String>,
    #[env("DOKU_SECRET_KEY")]
    pub secret_key: Option<String>,
    #[env("DOKU_IS_PRODUCTION")]
    pub is_production: Option<bool>,
    #[env("DOKU_PRODUCT_NAME")]
    pub product_name: Option<String>,
    #[env("DOKU_PRICE")]
    pub price: Option<u64>,
    #[env("DOKU_ACTIVE_DAYS")]
    pub active_days: Option<u64>,
}

impl Doku {
    pub fn is_configured(&self) -> bool {
        self.client_id.as_deref().is_some_and(|id| !id.trim().is_empty())
            && self.secret_key.as_deref().is_some_and(|key| !key.trim().is_empty())
    }

    pub fn is_production(&self) -> bool {
        self.is_production.unwrap_or(false)
    }

    pub fn product_name(&self) -> &str {
        self.product_name
            .as_deref()
            .filter(|name| !name.trim().is_empty())
            .unwrap_or("Aktivasi Akun Guru — Jejak Belajar")
    }

    pub fn price(&self) -> u64 {
        self.price.filter(|&price| price > 0).unwrap_or(45_000)
    }

    pub fn active_days(&self) -> u64 {
        self.active_days.filter(|&days| days > 0).unwrap_or(365)
    }
}

/// Thresholds the admin overview uses to flag work that needs attention.
#[derive(Debug, Clone, Section)]
pub struct Admin {
    #[env("ADMIN_STORAGE_LIMIT_MB")]
    pub storage_limit_mb: Option<u64>,
    #[env("ADMIN_STALE_PAYMENT_HOURS")]
    pub stale_payment_hours: Option<u64>,
    #[env("R2_ENDPOINT")]
    pub r2_endpoint: Option<String>,
    #[env("R2_ACCESS_KEY_ID")]
    pub r2_access_key_id: Option<String>,
    #[env("R2_SECRET_ACCESS_KEY")]
    pub r2_secret_access_key: Option<String>,
    /// The first admin account `db:seed` creates, so production never seeds the password that
    /// lives in the repository.
    #[env("ADMIN_EMAIL")]
    pub seed_email: Option<String>,
    #[env("ADMIN_PASSWORD")]
    pub seed_password: Option<String>,
}

impl Admin {
    /// The email and password for the seeded admin, when both are configured.
    pub fn seed_credentials(&self) -> Option<(&str, &str)> {
        let email = self.seed_email.as_deref().filter(|value| !value.trim().is_empty())?;
        let password = self.seed_password.as_deref().filter(|value| !value.trim().is_empty())?;

        Some((email, password))
    }

    pub fn storage_limit_bytes(&self) -> i64 {
        self.storage_limit_mb.filter(|mb| *mb > 0).unwrap_or(5_120) as i64 * 1024 * 1024
    }

    pub fn stale_payment_hours(&self) -> i64 {
        self.stale_payment_hours.filter(|hours| *hours > 0).unwrap_or(24) as i64
    }

    /// Mirrors the `r2` disk fallback in `src/config/filesystems.rs`, so the overview can
    /// warn when uploads silently land on the local disk in production.
    pub fn storage_mode(&self) -> &'static str {
        let configured = self
            .r2_endpoint
            .as_deref()
            .is_some_and(|endpoint| !endpoint.is_empty() && !endpoint.contains("ACCOUNT_ID"))
            && self.r2_access_key_id.as_deref().is_some_and(|key| !key.is_empty())
            && self.r2_secret_access_key.as_deref().is_some_and(|key| !key.is_empty());

        if configured { "r2" } else { "local" }
    }
}
