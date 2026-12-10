# Jejak Belajar

Sistem manajemen data siswa berbasis web untuk mencatat siswa, menyimpan foto, mengelola daftar pelajaran/kegiatan, dan menilai perkembangan siswa. Dirancang agar mudah dipakai oleh guru dan staf sekolah (usia 40-50 tahun) dan siap diintegrasikan dengan aplikasi mobile Flutter.

> Nama "Jejak Belajar" adalah nama kerja (working title) dan dapat diganti, misalnya SIMSIS, EduTrack, atau Kelasku.

---

## Fitur Utama

| Fitur | Deskripsi |
|---|---|
| **Data Siswa** | Input, ubah, hapus, dan cari nama siswa (dengan filter kelas) |
| **Galeri Foto** | Simpan dan kelola foto-foto siswa berdasarkan nama siswa yang diinput |
| **Pelajaran & Kegiatan** | Membuat dan mengelola daftar pelajaran/kegiatan siswa |
| **Penilaian** | Memberi nilai untuk pelajaran dan kegiatan siswa |

---

## Tech Stack

| Layer | Teknologi |
|---|---|
| Backend | **Laravel** (REST API) |
| Autentikasi | Laravel Sanctum (token, siap untuk mobile) |
| Database | MySQL |
| Penyimpanan Foto | Laravel Storage (lokal / S3) + Intervention Image untuk resize/kompres |
| Frontend Web | Blade / Inertia (opsional: React/Next.js terpisah) |
| Panel Admin | Filament (opsional, mempercepat CRUD) |
| Mobile (rencana) | Flutter |

### Alasan Memilih Laravel

- Data bersifat relasional (siswa, foto, kegiatan, nilai) dan cocok dengan Eloquent ORM serta migration.
- Upload dan pengelolaan file sudah tersedia lewat Laravel Storage.
- Satu API yang sama dapat dipakai oleh web dan Flutter.
- Validasi, auth, dan role (admin/guru) tersedia sehingga pengembangan lebih cepat.
- Rust tidak diperlukan pada tahap awal; dapat dipertimbangkan jika nanti ada pemrosesan berat (misalnya ribuan foto sekaligus).

### Arsitektur

```
Flutter (mobile) ──┐
                   ├──> Laravel REST API (Sanctum) ──> MySQL
Web (Blade/React) ─┘                    └──> Storage foto
```

---

## Panduan Desain (UI/UX)

Target pengguna usia 40-50 tahun, sehingga prinsip utamanya adalah **jelas, familiar, dan minim kesalahan**. Gaya yang dipakai: **clean, functional, high-contrast** (Material Design 3, gaya "soft corporate").

### Tipografi
- Teks isi 16-18px (minimal 14px), judul 24px ke atas.
- Font sans-serif yang mudah dibaca: Inter, Roboto, Open Sans, atau Nunito.
- Hindari font dekoratif, teks tipis, dan teks abu-abu muda.

### Warna dan Kontras
- Kontras teks terhadap latar minimal **4.5:1** (WCAG AA).
- Latar putih atau krem lembut dengan teks gelap.
- Satu warna utama (biru atau hijau tua) untuk tombol dan aksen.
- Jangan mengandalkan warna saja untuk makna; sertakan ikon dan teks pada status atau error.

### Layout dan Navigasi
- Sidebar atau menu atas dengan 4-5 menu utama: Siswa, Galeri Foto, Kegiatan, Penilaian, Pengaturan.
- Spasi lega antar elemen, satu halaman untuk satu tujuan utama.
- Pakai pola familiar (tabel, form, tombol "Tambah"); hindari menu tersembunyi di desktop.

### Tombol dan Form
- Tinggi tombol minimal 44-48px dengan label teks yang jelas (contoh: "Simpan Nilai").
- Ikon selalu disertai label.
- Form satu kolom, label di atas input, pesan error spesifik.
- Konfirmasi sebelum menghapus dan notifikasi sukses setelah menyimpan.

### Penyesuaian per Fitur
- **Data siswa**: form sederhana, pencarian, dan filter kelas.
- **Galeri foto**: grid dengan thumbnail besar; upload lewat drag and drop atau tombol "Pilih Foto".
- **Kegiatan**: tampilan daftar atau kalender sederhana.
- **Penilaian**: tabel dengan input angka besar, tombol simpan selalu terlihat, rata-rata/status dihitung otomatis.

### Hindari
- Animasi berlebihan dan elemen yang bergerak sendiri.
- Desain terlalu minimalis (teks kecil, ikon tanpa label, tombol samar).
- Dashboard yang penuh grafik; tampilkan hanya data yang dipakai.
