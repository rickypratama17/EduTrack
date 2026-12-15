use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("indicators", |table| {
            table.id();
            table
                .foreign_id("aspect_id")
                .references("indicator_aspects")
                .cascade_on_delete();
            table.string("name");
            table.integer("position").default(0);
            table.timestamps();
        })
        .await
}
