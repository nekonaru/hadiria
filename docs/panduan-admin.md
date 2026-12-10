# Panduan admin

Untuk pengelola akun dan database Hadiria.

## Akun

- Halaman **Pengguna** (hanya admin) menampilkan semua akun.
- **Tambah panitia:** isi nama dan username. Password boleh dikosongkan, lalu password sementara dibuat otomatis dan ditampilkan sekali.
- **Peran:** ubah dropdown menjadi Admin lalu tekan Simpan. Admin melihat semua event, panitia hanya event miliknya.
- **Hapus:** menghapus akun sekaligus event miliknya. Akun terakhir yang admin tidak bisa dihapus.
- Password sendiri diganti di menu **Akun**. Profil (nama dan username) juga diubah di sana.

## Database (Supabase)

- Skema ada di `supabase/migrations/0001_init.sql`.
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

- Cek `https://hadiria-lake.vercel.app/api/health`: `database` harus `supabase` dan `appSecret` harus `true` di produksi.
- Workflow `uptime.yml` memeriksa kesehatan tiap 15 menit.
- Jalankan `npm run verify` dan `npm run e2e` sebelum perubahan besar.
