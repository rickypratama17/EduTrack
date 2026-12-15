use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("activity_student", |table| {
            table.foreign_id("activity_id").constrained().cascade_on_delete();
            table.foreign_id("student_id").constrained().cascade_on_delete();

            table.unique(["activity_id", "student_id"]);
        })
        .await
}
