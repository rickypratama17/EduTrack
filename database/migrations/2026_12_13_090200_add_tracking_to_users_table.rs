use laravel::db::Transaction;

// `last_login_at` powers the "active teachers" metric, and `activated_at` records when an
// account gained access so the activation funnel can report how long it took.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table.timestamp("last_login_at").nullable();
            table.timestamp("activated_at").nullable();
        })
        .await
}
