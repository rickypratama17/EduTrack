use laravel::auth::{Authenticatable, RememberToken};
use laravel::hash::PasswordHash;
use laravel::model::{BelongsToMany, Faker, IntoCreate, create, factory, model};
use laravel::prelude::Enum;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

use crate::models::{AcademicYear, TeachingAssignment};

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Role {
    Admin,
    User,
}

#[derive(Clone, Copy, Debug, PartialEq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum UserStatus {
    Pending,
    Approved,
    Rejected,
}

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: u64,
    pub google_id: Option<String>,
    #[default]
    pub role: Role,
    #[default]
    pub status: UserStatus,
    pub name: String,
    pub email: String,
    pub email_verified_at: Option<Timestamp>,
    pub last_login_at: Option<Timestamp>,
    pub activated_at: Option<Timestamp>,
    pub expires_at: Option<Timestamp>,
    #[serde(skip)]
    pub password: Option<PasswordHash>,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,

    #[belongs_to_many]
    pub assignments: BelongsToMany<AcademicYear, TeachingAssignment>,
}

impl User {
    pub fn is_admin(&self) -> bool {
        self.role == Role::Admin
    }

    pub fn is_expired(&self) -> bool {
        self.expires_at.is_some_and(|expires_at| expires_at <= Timestamp::now())
    }

    pub fn has_active_access(&self) -> bool {
        self.role == Role::User && self.status == UserStatus::Approved && !self.is_expired()
    }

    /// Where the user lands after signing in: admins see the platform overview, approved
    /// teachers with an active period use the dashboard, and everyone else waits or renews.
    pub fn home(&self) -> &'static str {
        if self.is_admin() {
            return "/admin/dashboard";
        }
        if self.has_active_access() {
            "/dashboard"
        } else {
            "/menunggu-persetujuan"
        }
    }
}

#[factory(User)]
pub struct UserFactory;

impl UserFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
        create!(User {
            name: fake.name(),
            email: fake.unique().email(),
            email_verified_at: laravel::now(),
            password: "password",
        })
    }

    pub fn unverified(self) -> Self {
        self.state(|user, _| user.email_verified_at(None::<Timestamp>))
    }
}
