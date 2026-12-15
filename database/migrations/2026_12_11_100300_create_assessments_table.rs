use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("assessments", |table| {
            table.id();
            table.foreign_id("student_id").references("students").cascade_on_delete();
            table.foreign_id("indicator_id").references("indicators").cascade_on_delete();
            table.string("semester");
            table.string("value");
            table.timestamps();

            table.unique(["student_id", "indicator_id", "semester"]);
        })
        .await
}
