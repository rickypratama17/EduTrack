use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("photos", |table| {
            table.id();
            table.string("path").unique();
            table.string("original_name");
            table.big_integer("size");
            table.timestamps();
        })
        .await
}
