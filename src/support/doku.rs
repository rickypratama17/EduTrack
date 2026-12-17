use base64::{Engine as _, engine::general_purpose::STANDARD as BASE64};
use hmac::{Hmac, KeyInit, Mac};
use laravel::db;
use laravel::http::client;
use laravel::model::update;
use laravel::prelude::Dates;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::config::services::Doku;
use crate::models::{Payment, PaymentStatus, User, UserStatus};

type HmacSha256 = Hmac<Sha256>;

#[derive(Debug, Deserialize)]
struct CheckoutEnvelope {
    response: CheckoutResponseBody,
}

#[derive(Debug, Deserialize)]
struct CheckoutResponseBody {
    payment: CheckoutPaymentInfo,
}

#[derive(Debug, Deserialize)]
struct CheckoutPaymentInfo {
    url: String,
    token_id: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct DokuStatusResponse {
    pub transaction: DokuTransactionInfo,
    pub channel: Option<DokuChannelInfo>,
}

#[derive(Debug, Deserialize)]
pub struct DokuTransactionInfo {
    pub status: String,
}

#[derive(Debug, Deserialize)]
pub struct DokuChannelInfo {
    pub id: Option<String>,
}

#[derive(Serialize)]
struct CheckoutRequest<'a> {
    order: OrderDetails<'a>,
    payment: PaymentOptions,
    customer: CustomerDetails<'a>,
}

#[derive(Serialize)]
struct OrderDetails<'a> {
    amount: u64,
    invoice_number: &'a str,
    currency: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    callback_url: Option<String>,
}

#[derive(Serialize)]
struct PaymentOptions {
    payment_due_date: u32,
}

#[derive(Serialize)]
struct CustomerDetails<'a> {
    name: &'a str,
    email: &'a str,
}

fn api_base_url(is_production: bool) -> &'static str {
    if is_production {
        "https://api.doku.com"
    } else {
        "https://api-sandbox.doku.com"
    }
}

fn utc_timestamp() -> String {
    Timestamp::now().format("%Y-%m-%dT%H:%M:%SZ")
}

pub fn body_digest(body: &[u8]) -> String {
    let hash = Sha256::digest(body);
    BASE64.encode(hash)
}

pub fn sign_request(
    client_id: &str,
    request_id: &str,
    request_timestamp: &str,
    request_target: &str,
    digest: Option<&str>,
    secret_key: &str,
) -> laravel::Result<String> {
    let mut raw = format!(
        "Client-Id:{client_id}\nRequest-Id:{request_id}\nRequest-Timestamp:{request_timestamp}\nRequest-Target:{request_target}"
    );
    if let Some(digest) = digest {
        raw.push_str(&format!("\nDigest:{digest}"));
    }

    let mut mac = HmacSha256::new_from_slice(secret_key.as_bytes())
        .map_err(|error| laravel::Error::msg(format!("invalid DOKU secret key: {error}")))?;
    mac.update(raw.as_bytes());
    let signature = BASE64.encode(mac.finalize().into_bytes());

    Ok(format!("HMACSHA256={signature}"))
}

pub fn verify_webhook_signature(
    client_id: &str,
    request_id: &str,
    request_timestamp: &str,
    request_target: &str,
    body: &[u8],
    secret_key: &str,
    signature_header: &str,
) -> bool {
    let digest = body_digest(body);
    let Ok(expected) = sign_request(
        client_id,
        request_id,
        request_timestamp,
        request_target,
        Some(&digest),
        secret_key,
    ) else {
        return false;
    };

    expected == signature_header
}

pub async fn create_checkout_payment(
    config: &Doku,
    invoice_number: &str,
    user: &User,
    callback_url: Option<String>,
) -> laravel::Result<(Option<String>, String)> {
    let client_id = config
        .client_id
        .as_deref()
        .filter(|id| !id.trim().is_empty())
        .ok_or_else(|| laravel::Error::msg("DOKU_CLIENT_ID belum dikonfigurasi."))?;
    let secret_key = config
        .secret_key
        .as_deref()
        .filter(|key| !key.trim().is_empty())
        .ok_or_else(|| laravel::Error::msg("DOKU_SECRET_KEY belum dikonfigurasi."))?;

    let payload = CheckoutRequest {
        order: OrderDetails {
            amount: config.price(),
            invoice_number,
            currency: "IDR",
            callback_url,
        },
        payment: PaymentOptions { payment_due_date: 60 },
        customer: CustomerDetails {
            name: &user.name,
            email: &user.email,
        },
    };
    let body = serde_json::to_string(&payload)?;
    let request_id = laravel::str::uuid7().to_string();
    let timestamp = utc_timestamp();
    let target = "/checkout/v1/payment";
    let digest = body_digest(body.as_bytes());
    let signature = sign_request(client_id, &request_id, &timestamp, target, Some(&digest), secret_key)?;

    let url = format!("{}{target}", api_base_url(config.is_production()));
    let response = client::post(&url)
        .header("Client-Id", client_id)
        .header("Request-Id", &request_id)
        .header("Request-Timestamp", &timestamp)
        .header("Signature", &signature)
        .body(body, "application/json")
        .await?;

    if response.client_error() || response.server_error() {
        let status = response.status();
        let text = response.text();
        return Err(laravel::Error::msg(format!("DOKU Checkout error ({status}): {text}")));
    }

    let envelope = response.json::<CheckoutEnvelope>()?;
    Ok((envelope.response.payment.token_id, envelope.response.payment.url))
}

pub async fn fetch_transaction_status(config: &Doku, invoice_number: &str) -> laravel::Result<DokuStatusResponse> {
    let client_id = config
        .client_id
        .as_deref()
        .filter(|id| !id.trim().is_empty())
        .ok_or_else(|| laravel::Error::msg("DOKU_CLIENT_ID belum dikonfigurasi."))?;
    let secret_key = config
        .secret_key
        .as_deref()
        .filter(|key| !key.trim().is_empty())
        .ok_or_else(|| laravel::Error::msg("DOKU_SECRET_KEY belum dikonfigurasi."))?;

    let request_id = laravel::str::uuid7().to_string();
    let timestamp = utc_timestamp();
    let target = format!("/orders/v1/status/{invoice_number}");
    let signature = sign_request(client_id, &request_id, &timestamp, &target, None, secret_key)?;

    let url = format!("{}{target}", api_base_url(config.is_production()));
    let response = client::get(&url)
        .header("Client-Id", client_id)
        .header("Request-Id", &request_id)
        .header("Request-Timestamp", &timestamp)
        .header("Signature", &signature)
        .await?;

    if response.client_error() || response.server_error() {
        let status = response.status();
        let text = response.text();
        return Err(laravel::Error::msg(format!(
            "DOKU status check error ({status}): {text}"
        )));
    }

    Ok(response.json::<DokuStatusResponse>()?)
}

pub fn map_status(transaction_status: &str) -> PaymentStatus {
    match transaction_status.to_ascii_uppercase().as_str() {
        "SUCCESS" | "SETTLEMENT" | "PAID" => PaymentStatus::Paid,
        "EXPIRED" | "EXPIRE" => PaymentStatus::Expired,
        "FAILED" | "CANCELLED" | "DENIED" => PaymentStatus::Failed,
        _ => PaymentStatus::Pending,
    }
}

pub fn next_expiry(current: Option<Timestamp>, active_days: u64) -> Option<Timestamp> {
    let now = Timestamp::now();
    let base = current.filter(|&exp| exp > now).unwrap_or(now);
    Timestamp::from_second(base.as_second() + (active_days as i64) * 86_400).ok()
}

/// Updates the payment status and unlocks the teacher account inside a transaction when paid.
pub async fn sync_payment_status(
    mut payment: Payment,
    transaction_status: &str,
    channel: Option<&str>,
    active_days: u64,
) -> laravel::Result<PaymentStatus> {
    let next_status = map_status(transaction_status);

    db::transaction(async |_| {
        let paid_at = if next_status == PaymentStatus::Paid && payment.paid_at.is_none() {
            Some(laravel::now().into())
        } else {
            payment.paid_at
        };

        let resolved_channel = channel.map(str::to_owned).or_else(|| payment.payment_type.clone());

        update!(payment {
            status: next_status,
            payment_type: resolved_channel,
            paid_at: paid_at,
        })
        .await?;

        if next_status == PaymentStatus::Paid
            && let Some(mut user) = User::find(payment.user_id).await?
            && !user.has_active_access()
        {
            let activated_at = user.activated_at.or_else(|| Some(Timestamp::now()));
            let expires_at = next_expiry(user.expires_at, active_days);

            update!(user {
                status: UserStatus::Approved,
                activated_at: activated_at,
                expires_at: expires_at,
            })
            .await?;
        }

        Ok(())
    })
    .await?;

    Ok(next_status)
}
