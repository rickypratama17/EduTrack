use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("photos", |table| {
            table
                .foreign_id("user_id")
                .nullable()
                .constrained()
                .null_on_delete();
        })
        .await?;

    // A photo belongs to the teacher who owns the students it is attached to.
    tx.query(
        "UPDATE photos SET user_id = (SELECT MIN(s.user_id) FROM photo_student ps \
         JOIN students s ON s.id = ps.student_id WHERE ps.photo_id = photos.id) \
         WHERE user_id IS NULL",
    )
    .statement()
    .await?;

    Ok(())
}
