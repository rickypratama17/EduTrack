# syntax=docker/dockerfile:1

# Build the frontend assets (Vite manifest and hashed bundles under public/build).
FROM node:22-slim AS frontend
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY resources ./resources
COPY public ./public
COPY vite.config.ts tsconfig.json ./
RUN npm run build

# Build the Rust server, which embeds the migrations and reads resources/views at runtime.
FROM rust:1-bookworm AS backend
WORKDIR /app

COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY database ./database
COPY --from=frontend /app/public ./public
RUN cargo build --release

FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates libssl3 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=backend /app/target/release/EduTrack ./EduTrack
COPY --from=frontend /app/public ./public
COPY resources/views ./resources/views

# The server writes sessions, cache entries, logs, and CSV exports below storage/, so the
# runtime user must own those directories.
RUN useradd --system --uid 10001 --home-dir /app app \
    && mkdir -p storage/app/public storage/app/r2 storage/framework/cache storage/framework/sessions \
        storage/framework/views storage/logs bootstrap/cache \
    && chown -R app:app /app \
    && chmod -R u+rwX,go+rX /app/public /app/resources

USER app

ENV SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8001 \
    APP_ENV=production \
    APP_DEBUG=false

EXPOSE 8001

CMD ["./EduTrack", "serve"]
