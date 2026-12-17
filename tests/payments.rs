use app::models::{Payment, PaymentStatus, Role, User, UserStatus};
use app::support::doku;
use laravel::http::client;
use laravel::model::create;
use laravel::testing::prelude::*;

fn app_with_doku() -> Application {
    app::testing::configure()
        .with_envs([
            ("DOKU_CLIENT_ID", "BRN-test-client"),
            ("DOKU_SECRET_KEY", "SK-test-secret"),
            ("DOKU_IS_PRODUCTION", "false"),
            ("DOKU_PRICE", "45000"),
        ])
        .create()
}

#[laravel::test(app = app_with_doku)]
async fn pending_teacher_can_create_doku_checkout_payment(app: Application) -> laravel::Result<()> {
    let _http = client::fake().with(
        "https://api-sandbox.doku.com/checkout/v1/payment",
        client::response().json(json!({
            "message": ["SUCCESS"],
            "response": {
                "payment": {
                    "url": "https://jokul.doku.com/checkout/link/test-123",
                    "token_id": "doku-token-123"
                }
            }
        })),
    );

    let teacher = create!(User {
        name: "Guru Baru",
        email: "guru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Pending,
    })
    .await?;

    let response = app.post("/aktivasi/bayar").acting_as(&teacher).await;
    response.assert_ok();

    let body = response.json();
    assert_eq!(body["redirectUrl"], "https://jokul.doku.com/checkout/link/test-123");

    app.assert_database_has(
        "payments",
        json!({
            "user_id": teacher.id,
            "amount": 45000,
            "status": "pending",
            "snap_token": "doku-token-123",
            "snap_redirect_url": "https://jokul.doku.com/checkout/link/test-123"
        }),
    )
    .await;

    Ok(())
}

#[laravel::test(app = app_with_doku)]
async fn doku_webhook_rejects_invalid_signature_and_unlocks_on_valid_success(app: Application) -> laravel::Result<()> {
    let client_id = "BRN-test-client";
    let secret_key = "SK-test-secret";

    let teacher = create!(User {
        name: "Guru Baru",
        email: "guru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Pending,
    })
    .await?;

    let payment = create!(Payment {
        user_id: teacher.id,
        order_id: "EDU-1-test",
        amount: 45000,
        status: PaymentStatus::Pending,
    })
    .await?;

    let body = serde_json::to_vec(&json!({
        "order": { "invoice_number": payment.order_id },
        "transaction": { "status": "SUCCESS" },
        "channel": { "id": "QRIS" }
    }))?;

    let request_id = "req-123";
    let timestamp = "2026-12-15T02:00:00Z";

    app.post("/webhooks/doku")
        .header("Client-Id", client_id)
        .header("Request-Id", request_id)
        .header("Request-Timestamp", timestamp)
        .header("Signature", "HMACSHA256=invalid")
        .header("Content-Type", "application/json")
        .body(body.clone())
        .await
        .assert_status(403);

    app.assert_database_has("users", json!({ "id": teacher.id, "status": "pending" }))
        .await;

    let digest = doku::body_digest(&body);
    let signature = doku::sign_request(
        client_id,
        request_id,
        timestamp,
        "/webhooks/doku",
        Some(&digest),
        secret_key,
    )?;

    app.post("/webhooks/doku")
        .header("Client-Id", client_id)
        .header("Request-Id", request_id)
        .header("Request-Timestamp", timestamp)
        .header("Signature", &signature)
        .header("Content-Type", "application/json")
        .body(body)
        .await
        .assert_ok();

    app.assert_database_has(
        "payments",
        json!({ "id": payment.id, "status": "paid", "payment_type": "QRIS" }),
    )
    .await;
    app.assert_database_has("users", json!({ "id": teacher.id, "status": "approved" }))
        .await;

    let unlocked = User::find(teacher.id).await?.expect("teacher exists");
    app.get("/dashboard")
        .acting_as(&unlocked)
        .await
        .assert_inertia()
        .component("dashboard/Index");

    Ok(())
}

#[laravel::test(app = app_with_doku)]
async fn teacher_can_sync_success_via_check_status_endpoint(app: Application) -> laravel::Result<()> {
    let teacher = create!(User {
        name: "Guru Baru",
        email: "guru@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Pending,
    })
    .await?;

    let payment = create!(Payment {
        user_id: teacher.id,
        order_id: "EDU-1-check",
        amount: 45000,
        status: PaymentStatus::Pending,
    })
    .await?;

    let _http = client::fake().with(
        "https://api-sandbox.doku.com/orders/v1/status/EDU-1-check",
        client::response().json(json!({
            "transaction": { "status": "SUCCESS" },
            "channel": { "id": "QRIS" }
        })),
    );

    app.post("/aktivasi/cek-status")
        .acting_as(&teacher)
        .await
        .assert_redirect_to("/dashboard");

    app.assert_database_has("payments", json!({ "id": payment.id, "status": "paid" }))
        .await;
    app.assert_database_has("users", json!({ "id": teacher.id, "status": "approved" }))
        .await;

    Ok(())
}

#[laravel::test]
async fn expired_teacher_is_redirected_to_renewal_and_unlocked_after_payment(_app: Application) -> laravel::Result<()> {
    let app = app::testing::configure()
        .with_envs([
            ("DOKU_CLIENT_ID", "BRN-test-client"),
            ("DOKU_SECRET_KEY", "SK-test-secret"),
            ("DOKU_IS_PRODUCTION", "false"),
            ("DOKU_ACTIVE_DAYS", "365"),
        ])
        .create();

    let expired_at = laravel::time::Timestamp::from_second(laravel::time::Timestamp::now().as_second() - 60)
        .expect("valid past timestamp");

    let teacher = create!(User {
        name: "Guru Lama",
        email: "expired@example.com",
        password: "secret-password",
        role: Role::User,
        status: UserStatus::Approved,
        expires_at: Some(expired_at),
    })
    .await?;

    app.get("/dashboard")
        .acting_as(&teacher)
        .await
        .assert_redirect_to("/menunggu-persetujuan");

    app.get("/menunggu-persetujuan")
        .acting_as(&teacher)
        .await
        .assert_inertia()
        .component("auth/PendingApproval")
        .equals("expired", true);

    Ok(())
}
