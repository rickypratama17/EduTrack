# Deploy EduTrack ke server Debian

Aplikasi berjalan sebagai container Docker dengan `network_mode: host`, jadi ia bisa
menghubungi MySQL yang sudah ada di `127.0.0.1:3306`. Port aplikasi `8001` dipilih supaya tidak
bertabrakan dengan `caridata_app` di `8000`. nginx meneruskan domain publik ke
`127.0.0.1:8001`.

```
internet -> nginx :443 -> EduTrack :8001 -> MySQL 127.0.0.1:3306 (container mysql_db)
```

## 1. Prasyarat

Di server Debian:

- Docker Engine dan plugin `docker compose`
- nginx (dan `certbot` bila memakai HTTPS)
- minimal 2 GB RAM untuk `cargo build --release` saat image dibangun

```bash
docker --version && docker compose version
```

## 2. Siapkan database MySQL

Database dan user baru, tanpa menyentuh data yang sudah ada:

```bash
docker exec -it mysql_db mysql -uroot -p
```

```sql
CREATE DATABASE edu_track CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'edutrack'@'%' IDENTIFIED BY 'ganti-dengan-password-kuat';
GRANT ALL PRIVILEGES ON edu_track.* TO 'edutrack'@'%';
FLUSH PRIVILEGES;
```

Pakai host `%` karena koneksi dari container aplikasi masuk lewat gateway Docker, bukan dari
`127.0.0.1`. MySQL tetap hanya mendengarkan di `127.0.0.1:3306`, jadi database tidak terbuka ke
internet.

## 3. Ambil kode dan buat `.env`

```bash
sudo mkdir -p /opt/edutrack && sudo chown "$USER" /opt/edutrack
git clone <url-repo> /opt/edutrack
cd /opt/edutrack
cp .env.example .env
```

Isi `.env` untuk produksi. Variabel yang wajib benar:

| Variabel | Nilai |
| --- | --- |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_URL` | `https://domain-anda.com` (harus sama persis dengan domain publik) |
| `APP_KEY` | hasil `openssl rand -base64 32`, tulis sebagai `base64:...` |
| `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` | dari langkah 2 |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | `https://domain-anda.com/auth/google/callback` |
| `DOKU_CLIENT_ID` / `DOKU_SECRET_KEY` / `DOKU_IS_PRODUCTION` | kredensial DOKU produksi |
| `R2_ENDPOINT` / `R2_BUCKET` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | kredensial Cloudflare R2 |
| `ADMIN_STORAGE_LIMIT_MB` / `ADMIN_STALE_PAYMENT_HOURS` | ambang peringatan di dasbor admin |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | akun admin pertama yang dibuat `db:seed` |

```bash
# APP_KEY
openssl rand -base64 32
# tulis hasilnya di .env sebagai: APP_KEY=base64:<hasil>
```

Kalau `R2_*` dibiarkan kosong, unggahan disimpan di `storage/app/r2` di dalam container. Untuk
produksi sebaiknya isi R2, karena volume container tidak disimpan di host (lihat bagian backup).

Dengan `APP_ENV=production`, aplikasi hanya menerima request untuk host di `APP_URL`. Pastikan
nginx mengirim header `Host` aslinya.

## 4. Build image

```bash
docker compose -f docker-compose.prod.yml build
```

Build pertama mengompilasi seluruh dependency Rust (10-20 menit). Build berikutnya hanya
mengulang lapisan yang berubah.

## 5. Migrasi dan admin pertama

Migrasi berjalan bertahap; tidak ada `migrate:fresh`, jadi data lama tetap aman:

```bash
docker compose -f docker-compose.prod.yml run --rm edutrack ./EduTrack migrate --force
```

Akun admin dibuat oleh seeder. Isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `.env`, lalu:

```bash
docker compose -f docker-compose.prod.yml run --rm edutrack ./EduTrack db:seed
```

Tanpa dua variabel itu seeder berhenti dengan pesan error, jadi server tidak pernah tanpa
sengaja membuat admin dengan password yang ada di repositori. Seeder memakai
`update_or_create`, jadi aman dijalankan ulang dan password admin ikut diperbarui.

## 6. Jalankan aplikasi

```bash
docker compose -f docker-compose.prod.yml up -d
docker logs -f edutrack_app
```

Uji dari server:

```bash
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8001/login   # 200
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8001/up      # 200 (health check)
```

Port aplikasi bisa diubah lewat `APP_PORT` di `.env` (dipakai `docker-compose.prod.yml`).

## 7. nginx dan HTTPS

`/etc/nginx/sites-available/edutrack`:

```nginx
server {
    listen 80;
    server_name domain-anda.com;

    client_max_body_size 20m;

    location / {
        proxy_pass http://127.0.0.1:8001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/edutrack /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d domain-anda.com
```

Aplikasi sudah mempercayai proxy loopback (`src/app.rs`), jadi skema `https` dan IP klien dari
nginx terbaca benar. `client_max_body_size 20m` perlu karena unggahan dibatasi 16 MB dan foto
dikompres sebelum disimpan.

## 8. Layanan eksternal

- **Google OAuth**: tambahkan `https://domain-anda.com/auth/google/callback` sebagai Authorized
  redirect URI, lalu samakan `GOOGLE_REDIRECT_URI` di `.env`.
- **DOKU**: set callback/notification URL ke `https://domain-anda.com/webhooks/doku` dan aktifkan
  mode produksi (`DOKU_IS_PRODUCTION=true`). Endpoint ini sudah dikecualikan dari CSRF dan
  memverifikasi signature `Client-Id`/`Secret-Key`.
- **Cloudflare R2**: bucket harus privat; aplikasi menyajikan file lewat route `/galeri/{photo}/file`.

## 9. Update aplikasi

```bash
cd /opt/edutrack
git pull
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml run --rm edutrack ./EduTrack migrate --force
docker compose -f docker-compose.prod.yml up -d
```

`up -d` membuat ulang container karena image berubah. Cache dasbor admin (2 menit) ikut kosong
saat container restart.

## 10. Backup

```bash
# Database
docker exec mysql_db sh -c 'exec mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" edu_track' > edutrack-$(date +%F).sql

# Kalau R2 tidak dipakai, unggahan ada di dalam container
docker cp edutrack_app:/app/storage/app/r2 ./r2-backup
```

Simpan `.env` di tempat aman: `APP_KEY` yang hilang membuat sesi dan data terenkripsi tidak bisa
dibaca lagi.

## 11. Alternatif tanpa Docker (systemd)

Kalau lebih suka binary langsung di host:

```bash
# di server, dengan Rust >= 1.99 dan Node >= 22
npm ci && npm run build
cargo build --release

sudo useradd --system --home /opt/edutrack edutrack
sudo mkdir -p /opt/edutrack && sudo cp -r target/release/EduTrack public resources database .env /opt/edutrack/
sudo chown -R edutrack:edutrack /opt/edutrack
sudo -u edutrack mkdir -p /opt/edutrack/storage/{app/r2,framework/{cache,sessions,views},logs}
```

`/etc/systemd/system/edutrack.service`:

```ini
[Unit]
Description=EduTrack
After=network-online.target

[Service]
User=edutrack
WorkingDirectory=/opt/edutrack
EnvironmentFile=/opt/edutrack/.env
Environment=SERVER_HOST=127.0.0.1
Environment=SERVER_PORT=8001
ExecStart=/opt/edutrack/EduTrack serve
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now edutrack
```

Dengan cara ini tidak perlu container aplikasi; MySQL tetap di container yang sudah ada.

## 12. Catatan operasional

- `QUEUE_CONNECTION=database` dan tabel `jobs` sudah ada, tetapi saat ini belum ada job yang
  di-queue. Kalau nanti ditambahkan, jalankan worker terpisah:
  `docker compose -f docker-compose.prod.yml run --rm --name edutrack_queue edutrack ./EduTrack queue:work`
  atau tambahkan service kedua dengan `command: ["./EduTrack", "queue:work"]`.
- Halaman admin: `/admin/dashboard` dan `/admin/pengguna`, hanya untuk `role = admin`.
- `SESSION_DRIVER=database` dan `CACHE_STORE=database`, jadi tidak perlu Redis.
- Log aplikasi keluar ke stderr (`LOG_CHANNEL=stderr`); lihat dengan `docker logs edutrack_app`.
