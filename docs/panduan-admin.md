# Panduan admin

Untuk pengelola akun dan database Hadiria.

## Akun

- Halaman **Pengguna** (hanya admin) menampilkan semua akun.
- **Tambah panitia:** isi nama dan username. Password boleh dikosongkan, lalu password sementara dibuat otomatis dan ditampilkan sekali.
- **Undang panitia:** buat tautan undangan sekali pakai (7 hari). Kirim tautannya, dan calon panitia membuat akunnya sendiri dengan password pilihannya.
- **Peran:** ubah dropdown menjadi Admin lalu tekan Simpan. Admin melihat semua event, panitia hanya event miliknya atau yang dibagikan.
- **Hapus:** menghapus akun sekaligus event miliknya. Akun terakhir yang admin tidak bisa dihapus.
- **Reset password:** buka menu Password di baris akun untuk membuat password sementara. Password ditampilkan sekali dan semua sesi akun itu dikeluarkan.
- Password sendiri diganti di menu **Akun**. Profil (nama dan username) juga diubah di sana. Ganti password mengeluarkan sesi di perangkat lain, dan **Keluar dari semua perangkat** mencabut semuanya.

## Database (Supabase)

- Skema ada di `supabase/migrations/` dan dijalankan berurutan: `0001_init.sql`, `0002_input_by_set_null.sql`, `0003_wave2.sql`, `0004_identity_scope.sql`. Pakai `npm run db:migrate` (butuh `DATABASE_URL`) atau SQL editor. Migrasi `0003` wajib untuk sesi, anggota event, template, undangan, daftar tunggu, audit, dan kunci idempotensi absen offline; `0004` menambah opsi cek unik identitas per sesi.
- Aplikasi memakai service role key dari server. RLS aktif tanpa policy, jadi anon key tidak bisa membaca apa pun.
- Backup otomatis Supabase: aktifkan di dashboard project, dan unduh backup sebelum acara besar.
- Rotasi kunci: Settings, API keys. Setelah diganti, perbarui `SUPABASE_SERVICE_ROLE_KEY` di Vercel lalu redeploy.

## Environment variable

| Nama | Wajib | Fungsi |
| --- | --- | --- |
| `APP_SECRET` | Produksi | Menandatangani sesi, tiket QR dan tautan bukti |
| `SUPABASE_URL` | Produksi | URL project |
| `SUPABASE_SERVICE_ROLE_KEY` | Produksi | Kunci server (bisa juga `SUPABASE_SECRET_KEY`) |
| `NEXT_PUBLIC_APP_URL` | Disarankan | URL publik untuk QR |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Opsional | Rate limit bersama antar instance |
| `DATABASE_FILE` | Opsional | Jika diisi, memaksa SQLite lokal |

## Deploy

1. Vercel project tersambung ke repo `nekonaru/hadiria`.
2. Isi environment variable di atas untuk Production.
3. Deploy dari branch `main`.

## Pemeliharaan

- Cek `https://hadiria-lake.vercel.app/api/health`: respons harus `{"ok":true,"database":"supabase"}` di produksi.
- Workflow `uptime.yml` memeriksa kesehatan tiap 15 menit.
- Jalankan `npm run verify` dan `npm run e2e` sebelum perubahan besar.
