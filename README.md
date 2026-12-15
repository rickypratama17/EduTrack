<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

## About Laravel

Laravel for Rust is a full-stack web framework built for ambitious applications. We believe building software should be a productive, rewarding experience from day one. Laravel gives you everything you need out of the box by handling the foundational pieces of modern web development, such as:

- [Simple, fast routing engine](https://laravel.com/rust/docs/routing).
- Modern frontends in React or Vue with [Inertia](https://laravel.com/rust/docs/inertia).
- Expressive [request validation](https://laravel.com/rust/docs/validation).
- Multiple back-ends for [session](https://laravel.com/rust/docs/session) and [cache](https://laravel.com/rust/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/rust/docs/models).
- Database agnostic [schema migrations](https://laravel.com/rust/docs/migrations).
- [Robust background job processing](https://laravel.com/rust/docs/queues).
- [Concurrent task management](https://laravel.com/rust/docs/tasks).
- [Durable, fault-tolerant workflows](https://laravel.com/rust/docs/workflows).
- [Real-time event broadcasting](https://laravel.com/rust/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel for Rust has extensive and thorough [documentation](https://laravel.com/rust/docs), making it a breeze to get started with the framework. If you're new to Laravel for Rust, start with the [installation guide](https://laravel.com/rust/docs/installation).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

Please review [our security policy](https://github.com/laravel/rust/security/policy) on how to report security vulnerabilities.

## License

Laravel for Rust is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).

# Git Commit Convention

Panduan menggunakan **Conventional Commits** agar riwayat perubahan
proyek lebih konsisten, mudah dibaca, dan mudah ditelusuri.

## 1. Format Commit

``` text
<type>(<scope>): <description>
```

  Bagian          Fungsi                          Contoh
  --------------- ------------------------------- ---------------------
  `type`          Jenis perubahan                 `feat`, `fix`
  `scope`         Bagian yang diubah (opsional)   `auth`, `dashboard`
  `description`   Ringkasan perubahan             `add login page`

**Panduan penulisan:** - Gunakan huruf kecil. - Tulis deskripsi singkat
dan jelas. - Gunakan kalimat perintah, misalnya `add`, `fix`, atau
`update`. - Hindari titik di akhir deskripsi. - Gunakan satu tujuan
utama untuk setiap commit. - Bahasa Inggris disarankan agar konsisten,
terutama untuk proyek tim.

## 2. Jenis Commit

  -----------------------------------------------------------------------------------------------
  Type                    Kegunaan                Contoh
  ----------------------- ----------------------- -----------------------------------------------
  `feat`                  Menambahkan fitur baru  `feat(activity): add activity creation form`

  `fix`                   Memperbaiki bug         `fix(auth): resolve login validation error`

  `refactor`              Merapikan struktur kode `refactor(auth): simplify login controller`
                          tanpa mengubah perilaku 
                          aplikasi                

  `style`                 Perubahan tampilan atau `style(dashboard): improve sidebar spacing`
                          format kode tanpa       
                          mengubah logika         

  `docs`                  Menambah atau           `docs(readme): add Docker setup instructions`
                          memperbarui dokumentasi 

  `test`                  Menambah atau           `test(auth): add login feature tests`
                          memperbaiki pengujian   

  `chore`                 Pemeliharaan proyek,    `chore(deps): update Laravel dependencies`
                          dependency, atau tugas  
                          rutin                   

  `perf`                  Mengoptimalkan performa `perf(dashboard): optimize activity query`

  `build`                 Perubahan sistem build  `build(docker): add MySQL and phpMyAdmin`
                          atau konfigurasi build  

  `ci`                    Perubahan konfigurasi   `ci(actions): add test workflow`
                          CI/CD                   

  `revert`                Membatalkan commit      `revert: revert add login page`
                          sebelumnya              
  -----------------------------------------------------------------------------------------------

## 3. Contoh untuk Aplikasi Pencatatan Aktivitas

``` bash
git commit -m "feat(activity): add activity creation form"
git commit -m "feat(activity): add image evidence upload"
git commit -m "feat(activity): add activity category filter"
git commit -m "fix(activity): resolve duration calculation error"
git commit -m "fix(auth): prevent unauthorized dashboard access"
git commit -m "style(dashboard): improve sidebar layout"
git commit -m "refactor(activity): extract validation logic"
git commit -m "docs(readme): update installation guide"
```

## 4. Commit dengan Deskripsi Tambahan

Untuk perubahan yang cukup besar atau membutuhkan penjelasan, gunakan
body setelah baris ringkasan.

``` text
feat(activity): add activity tracking

- Add activity category selection
- Add duration input
- Support optional image evidence upload
- Add activity validation
```

Baris pertama merupakan ringkasan perubahan. Bagian body menjelaskan
detail yang relevan.

## 5. Jika Satu Perubahan Mencakup Beberapa Jenis

Usahakan satu commit memiliki satu tujuan utama. Jika fitur upload
gambar juga membutuhkan validasi, perubahan yang saling terkait dapat
berada dalam satu commit:

``` text
feat(activity): add image evidence upload
```

Jika perbaikan validasi merupakan bug terpisah, pisahkan menjadi commit
lain:

``` text
fix(activity): validate image file size
```

## 6. Contoh Scope

Scope menunjukkan bagian proyek yang terdampak. Scope bersifat opsional.

``` text
feat(auth): add login page
feat(activity): add activity category
fix(dashboard): resolve sidebar overflow
docs(readme): update installation steps
```

Gunakan scope yang konsisten di seluruh proyek, misalnya `auth`,
`activity`, `dashboard`, `profile`, atau `api`.

## 7. Hal yang Sebaiknya Dihindari

Hindari pesan yang terlalu umum karena tidak menjelaskan perubahan:

``` text
update
fix bug
final
perbaikan
update terbaru
```

Lebih baik tulis pesan yang spesifik:

``` text
fix(activity): correct duration calculation
```

## 8. Ringkasan

Untuk memulai, gunakan jenis commit yang paling sering dibutuhkan:

-   `feat` --- fitur baru
-   `fix` --- perbaikan bug
-   `style` --- perubahan tampilan atau format
-   `refactor` --- perapian struktur kode
-   `docs` --- dokumentasi
-   `test` --- pengujian
-   `chore` --- pemeliharaan proyek