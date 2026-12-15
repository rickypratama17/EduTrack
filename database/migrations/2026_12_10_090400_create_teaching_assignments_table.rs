use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("teaching_assignments", |table| {
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.foreign_id("academic_year_id").constrained().cascade_on_delete();
            table.string("role");
            table.timestamps();

            table.unique(["user_id", "academic_year_id", "role"]);
        })
        .await
}
