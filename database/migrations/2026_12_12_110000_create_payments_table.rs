use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("payments", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.string("order_id").unique();
            table.big_integer("amount");
            table
                .enumeration("status", ["pending", "paid", "failed", "expired"])
                .default("pending");
            table.string("snap_token").nullable();
            table.string("snap_redirect_url").nullable();
            table.string("payment_type").nullable();
            table.timestamp("paid_at").nullable();
            table.timestamps();
        })
        .await
}
