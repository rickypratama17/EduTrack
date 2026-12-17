use laravel::config::Section;
use laravel::model::create;
use laravel::prelude::*;
use serde::Deserialize;

use crate::config::services::Doku;
use crate::models::{Payment, PaymentEvent};
use crate::support::doku;

#[derive(Debug, Deserialize)]
struct DokuNotification {
    order: DokuOrderPayload,
    transaction: DokuTransactionPayload,
    channel: Option<DokuChannelPayload>,
}

#[derive(Debug, Deserialize)]
struct DokuOrderPayload {
    invoice_number: String,
}

#[derive(Debug, Deserialize)]
struct DokuTransactionPayload {
    status: String,
}

#[derive(Debug, Deserialize)]
struct DokuChannelPayload {
    id: Option<String>,
}

pub async fn notify(doku_cfg: Section<Doku>, request: Request) -> laravel::Result<Response> {
    let client_id_cfg = doku_cfg
        .client_id
        .as_deref()
        .filter(|id| !id.trim().is_empty())
        .ok_or_else(|| laravel::Error::msg("DOKU_CLIENT_ID belum dikonfigurasi."))?;
    let secret_key = doku_cfg
        .secret_key
        .as_deref()
        .filter(|key| !key.trim().is_empty())
        .ok_or_else(|| laravel::Error::msg("DOKU_SECRET_KEY belum dikonfigurasi."))?;

    let client_id = request.header("client-id").unwrap_or_default().to_owned();
    let request_id = request.header("request-id").unwrap_or_default().to_owned();
    let request_timestamp = request.header("request-timestamp").unwrap_or_default().to_owned();
    let signature = request.header("signature").unwrap_or_default().to_owned();

    let body = request.content().or_abort(400)?;
    let valid = client_id == client_id_cfg
        && doku::verify_webhook_signature(
            &client_id,
            &request_id,
            &request_timestamp,
            "/webhooks/doku",
            body,
            secret_key,
            &signature,
        );
    laravel::abort_unless(valid, 403)?;

    let payload: DokuNotification = serde_json::from_slice(body)?;
    let invoice_number = payload.order.invoice_number;
    let transaction_status = payload.transaction.status;

    let payment = Payment::first_where(Payment::order_id.eq(&invoice_number)).await?;
    let payment_id = payment.as_ref().map(|payment| payment.id);

    if let Some(payment) = payment {
        let channel = payload.channel.as_ref().and_then(|ch| ch.id.as_deref());
        doku::sync_payment_status(payment, &transaction_status, channel, doku_cfg.active_days()).await?;
    }

    create!(PaymentEvent {
        payment_id: payment_id,
        order_id: &invoice_number,
        status: &transaction_status,
        source: "webhook",
    })
    .await?;

    Ok(Json(serde_json::json!({ "ok": true })).into_response())
}
