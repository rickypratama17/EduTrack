use laravel::auth::Authenticated;
use laravel::config::Section;
use laravel::inertia::{self, props};
use laravel::prelude::*;
use serde::Serialize;

use crate::config::services::Doku;
use crate::models::{Payment, PaymentStatus, User};
use crate::support::doku;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PaymentSummary {
    order_id: String,
    status: PaymentStatus,
    redirect_url: Option<String>,
}

/// Teachers whose registration hasn't been approved wait or pay here. When DOKU redirects
/// back after checkout, we also check DOKU's status API so localhost/LAN users are
/// approved automatically even without a public webhook.
pub async fn show(user: Authenticated<User>, doku_cfg: Section<Doku>) -> laravel::Result<Response> {
    if user.is_admin() || user.has_active_access() {
        return Ok(Redirect::to(user.home()).into_response());
    }

    let mut latest = Payment::query()
        .filter(Payment::user_id.eq(user.id))
        .order_by(Payment::id.desc())
        .first()
        .await?;

    if let Some(payment) = latest.take() {
        if payment.status == PaymentStatus::Pending && doku_cfg.is_configured() {
            let order_id = payment.order_id.clone();
            if let Ok(remote) = doku::fetch_transaction_status(&doku_cfg, &order_id).await {
                let channel = remote.channel.as_ref().and_then(|ch| ch.id.as_deref());
                if doku::sync_payment_status(payment, &remote.transaction.status, channel, doku_cfg.active_days())
                    .await?
                    == PaymentStatus::Paid
                {
                    return Ok(Redirect::to("/dashboard")
                        .with("status", "Pembayaran berhasil diverifikasi. Selamat datang di Jejak Belajar!")
                        .with("status_tone", "success")
                        .into_response());
                }
                latest = Payment::query()
                    .filter(Payment::user_id.eq(user.id))
                    .order_by(Payment::id.desc())
                    .first()
                    .await?;
            } else {
                latest = Payment::query()
                    .filter(Payment::user_id.eq(user.id))
                    .order_by(Payment::id.desc())
                    .first()
                    .await?;
            }
        } else {
            latest = Some(payment);
        }
    }

    let latest_payment = latest.map(|payment| PaymentSummary {
        order_id: payment.order_id,
        status: payment.status,
        redirect_url: payment.snap_redirect_url,
    });

    Ok(inertia::render(
        "auth/PendingApproval",
        props! {
            accountStatus => user.status,
            expired => user.is_expired(),
            expiresAt => user.expires_at,
            productName => doku_cfg.product_name(),
            price => doku_cfg.price(),
            activeDays => doku_cfg.active_days(),
            paymentConfigured => doku_cfg.is_configured(),
            latestPayment => latest_payment,
        },
    )
    .into_response())
}
