use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("indicator_aspects", |table| {
            table.id();
            table
                .foreign_id("template_id")
                .references("indicator_templates")
                .cascade_on_delete();
            table.string("name");
            table.integer("position").default(0);
            table.timestamps();
        })
        .await
}
