use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("admin_actions", |table| {
            table.id();
            table.foreign_id("actor_id").references("users").cascade_on_delete();
            table
                .foreign_id("target_user_id")
                .references("users")
                .cascade_on_delete();
            table.string("action");
            table.string("from_value").nullable();
            table.string("to_value").nullable();
            table.timestamps();

            table.index(["target_user_id", "created_at"]);
        })
        .await
}
