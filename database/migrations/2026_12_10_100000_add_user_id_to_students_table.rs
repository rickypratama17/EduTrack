use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("students", |table| {
            table
                .foreign_id("user_id")
                .nullable()
                .constrained()
                .null_on_delete();
        })
        .await?;

    // Students created before ownership existed belong to the first teacher account.
    tx.query(
        "UPDATE students SET user_id = (SELECT id FROM users WHERE role = 'user' ORDER BY id LIMIT 1) \
         WHERE user_id IS NULL",
    )
    .statement()
    .await?;

    Ok(())
}
