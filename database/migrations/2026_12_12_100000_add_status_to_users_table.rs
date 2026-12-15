use laravel::db::Transaction;

// Accounts that existed before approvals were introduced keep their access, so the column
// defaults to `approved`; self-registration sets `pending` explicitly.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("users", |table| {
            table
                .enumeration("status", ["pending", "approved", "rejected"])
                .default("approved");
        })
        .await
}
