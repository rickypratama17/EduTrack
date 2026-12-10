use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("photo_student", |table| {
            table.foreign_id("photo_id").constrained().cascade_on_delete();
            table.foreign_id("student_id").constrained().cascade_on_delete();

            table.unique(["photo_id", "student_id"]);
        })
        .await
}
