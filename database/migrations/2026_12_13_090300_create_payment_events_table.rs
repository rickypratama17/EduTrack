use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("payment_events", |table| {
            table.id();
            table
                .foreign_id("payment_id")
                .nullable()
                .references("payments")
                .null_on_delete();
            table.string("order_id");
            table.string("status");
            table.string("source").default("webhook");
            table.timestamps();

            table.index(["order_id", "created_at"]);
        })
        .await
}
