use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("activities", |table| {
            table.id();
            table
                .foreign_id("user_id")
                .nullable()
                .constrained()
                .null_on_delete();
            table.string("title");
            table.string("category").nullable();
            table.date("activity_date");
            table.text("description").nullable();
            table.timestamps();

            table.index(["user_id", "activity_date"]);
        })
        .await
}
