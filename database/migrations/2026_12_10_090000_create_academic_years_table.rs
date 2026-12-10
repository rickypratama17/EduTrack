use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("academic_years", |table| {
            table.id();
            table.string("name").unique();
            table.timestamps();
        })
        .await
}
