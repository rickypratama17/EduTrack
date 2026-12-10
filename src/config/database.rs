use laravel::config::database::{ConnectionConfig, Database};
use laravel::config::{self, Env};

#[config::section]
fn database(env: &Env) -> Database {
    let mut database = Database::from_env(env);

    database
        .add_connection(
            "postgres",
            ConnectionConfig::new("postgres://postgres@127.0.0.1/laravel"),
        )
        .add_connection(
            "mysql",
            ConnectionConfig::new("mysql://app_user:app_password_123@127.0.0.1:3306/edu_track"),
        )
        .apply_env(env);

    database
}
