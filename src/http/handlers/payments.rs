use laravel::auth::Authenticated;
use laravel::config::Section;
use laravel::model::{create, update};
use laravel::prelude::*;
use serde::Serialize;

use crate::config::services::Doku;
use crate::models::{Payment, PaymentEvent, PaymentStatus, User, UserStatus};
use crate::support::doku;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PayResponse {
    pub order_id: String,
    pub redirect_url: String,
}

#[laravel::query]
pub struct PayQuery {
    #[default]
    fresh: bool,
}

pub async fn store(
    user: Authenticated<User>,
    doku_cfg: Section<Doku>,
    Query(query): Query<PayQuery>,
) -> laravel::Result<Response> {
    if user.is_admin() || user.status == UserStatus::Approved {
        return Ok(Redirect::to(user.home()).into_response());
    }

    if let Some(mut existing) = Payment::query()
        .filter(Payment::user_id.eq(user.id))
        .filter(Payment::status.eq(PaymentStatus::Pending))
        .order_by(Payment::id.desc())
        .first()
        .await?
    {
        if query.fresh {
            update!(existing {
                status: PaymentStatus::Expired,
            })
            .await?;
        } else if let Some(redirect_url) = &existing.snap_redirect_url {
            return Ok(Json(PayResponse {
                order_id: existing.order_id,
                redirect_url: redirect_url.clone(),
            })
            .into_response());
        }
    }

    let order_id = format!("EDU-{}-{}", user.id, laravel::str::uuid7());
    let app_cfg = laravel::config();
    let app_url = app_cfg.app.url.trim_end_matches('/');
    let callback_url = (!app_url.is_empty()).then(|| format!("{app_url}/menunggu-persetujuan"));
    let (token_id, redirect_url) = doku::create_checkout_payment(&doku_cfg, &order_id, &user, callback_url).await?;

    create!(Payment {
        user_id: user.id,
        order_id: &order_id,
        amount: doku_cfg.price() as i64,
        status: PaymentStatus::Pending,
        snap_token: token_id,
        snap_redirect_url: Some(redirect_url.clone()),
    })
    .await?;

    Ok(Json(PayResponse { order_id, redirect_url }).into_response())
}

pub async fn check(user: Authenticated<User>, doku_cfg: Section<Doku>) -> laravel::Result<Redirect> {
    if user.is_admin() || user.status == UserStatus::Approved {
        return Ok(Redirect::to(user.home()));
    }

    let Some(payment) = Payment::query()
        .filter(Payment::user_id.eq(user.id))
        .order_by(Payment::id.desc())
        .first()
        .await?
    else {
        return Ok(Redirect::to("/menunggu-persetujuan")
            .with(
                "status",
                "Belum ada transaksi pembayaran. Klik Bayar Sekarang terlebih dahulu.",
            )
            .with("status_tone", "warning"));
    };

    let remote = doku::fetch_transaction_status(&doku_cfg, &payment.order_id).await?;
    let channel = remote.channel.as_ref().and_then(|ch| ch.id.as_deref());

    let payment_id = payment.id;
    let order_id = payment.order_id.clone();
    let transaction_status = remote.transaction.status.clone();

    let next_status = doku::sync_payment_status(payment, &transaction_status, channel).await?;

    create!(PaymentEvent {
        payment_id: Some(payment_id),
        order_id: &order_id,
        status: &transaction_status,
        source: "manual",
    })
    .await?;

    match next_status {
        PaymentStatus::Paid => Ok(Redirect::to("/dashboard")
            .with(
                "status",
                "Pembayaran berhasil diverifikasi. Selamat datang di Jejak Belajar!",
            )
            .with("status_tone", "success")),
        PaymentStatus::Pending => Ok(Redirect::to("/menunggu-persetujuan")
            .with(
                "status",
                "Pembayaran masih menunggu penyelesaian. Selesaikan pembayaran lalu cek kembali.",
            )
            .with("status_tone", "warning")),
        PaymentStatus::Expired => Ok(Redirect::to("/menunggu-persetujuan")
            .with(
                "status",
                "Transaksi kedaluwarsa. Silakan klik Bayar Sekarang untuk membuat transaksi baru.",
            )
            .with("status_tone", "warning")),
        PaymentStatus::Failed => Ok(Redirect::to("/menunggu-persetujuan")
            .with("status", "Pembayaran gagal atau dibatalkan. Silakan coba lagi.")
            .with("status_tone", "error")),
    }
}
