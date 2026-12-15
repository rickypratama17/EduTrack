use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("activity_photo", |table| {
            table.foreign_id("activity_id").constrained().cascade_on_delete();
            table.foreign_id("photo_id").constrained().cascade_on_delete();

            table.unique(["activity_id", "photo_id"]);
        })
        .await
}
