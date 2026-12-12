<div align="center">
  <img src="assets/hadiria-mark.png" alt="Logo Hadiria" width="120" />
  <h1>Hadiria: Absensi QR dan Buku Tamu</h1>
  <p><b>Ubah acara apa pun jadi absensi QR dengan form yang kamu rancang, jumlah hadir langsung,<br/>
  dan export CSV yang rapi. Peserta tidak perlu akun.</b></p>

  <a href="https://github.com/nekonaru/hadiria/releases"><img src="https://img.shields.io/github/v/release/nekonaru/hadiria?style=flat-square&color=blue" alt="Release" /></a>
  <a href="https://github.com/nekonaru/hadiria/actions/workflows/ci.yml"><img src="https://github.com/nekonaru/hadiria/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Next.js_16-TypeScript-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js dan TypeScript" />
  <img src="https://img.shields.io/badge/Platform-Web-0F2A43?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="Lisensi" />
  <img src="https://img.shields.io/badge/Status-Active-brightgreen?style=flat-square" alt="Status" />
</div>

<br />

[English](README.md) | **Bahasa Indonesia**

> [!NOTE]
> Hadiria jalan lokal tanpa konfigurasi: tanpa layanan database dan tanpa akun. Saat variabel environment Supabase diisi, aplikasi otomatis pindah ke Supabase Postgres.

---

## Daftar Isi

- [Tentang](#tentang)
- [Fitur](#fitur)
- [Kebutuhan](#kebutuhan)
- [Instalasi](#instalasi)
- [Penggunaan](#penggunaan)
- [Konfigurasi](#konfigurasi)
- [Struktur Project](#struktur-project)
- [Development](#development)
- [Pengujian](#pengujian)
- [Keamanan](#keamanan)
- [Continuous Integration](#continuous-integration)
- [FAQ](#faq)
- [Author](#author)
- [Lisensi](#lisensi)

---

## Tentang

**Hadiria** menggantikan buku absen dan buku tamu kertas di acara kampus. Panitia membuat event, menyusun form (mulai dari template absensi atau buku tamu), lalu menampilkan QR di proyektor. Peserta scan dengan kamera HP, isi form sekali, selesai: tanpa akun dan tanpa install. Setiap data masuk ke database bersama waktunya, panitia melihat jumlah hadir langsung, memeriksa baris yang ditandai, dan mengekspor semuanya sebagai CSV.

> _"Satu QR, satu form singkat, dan buku kertas pun selesai."_

---

## Fitur

### Absensi

| Fitur | Keterangan |
|---------|-------------|
| **Absen QR** | Peserta scan dengan kamera HP lalu mengisi form yang ringan di mobile |
| **QR statis atau dinamis** | Statis memakai satu kode sepanjang acara; dinamis berganti tiap 30 detik sehingga foto yang dibagikan kedaluwarsa |
| **Cegah absen ganda** | Field identitas pilihan (NIM, email) hanya bisa absen sekali per event, dijaga indeks unik di database |
| **Jendela waktu** | Absen hanya bisa di antara jam buka dan tutup |
| **Absen manual** | Panitia menandai hadir secara manual, tercatat dengan nama panitia |
| **Sesi** | Bagi satu event menjadi sesi bernama (hari atau gelombang) dengan jendela, hitungan, dan kolom export sendiri |
| **Kapasitas dan daftar tunggu** | Batasi absen hadir per sesi atau event; kelebihan masuk daftar tunggu, bukan gagal |
| **Penanda terlambat** | Baris setelah jam tertentu berlabel terlambat di daftar dan export |
| **Co-organizer** | Undang panitia lain mengelola satu event bersama, bisa dilepas kapan saja |
| **Jejak audit** | Aksi buat, edit, hapus, pulihkan, dan tandai tercatat per baris |
| **Antrean offline** | Form yang diisi offline tersimpan di perangkat dan terkirim otomatis saat online, dilindungi kunci idempotensi |
| **Duplikat ramah** | Absen ulang mendarat di halaman "sudah tercatat" dengan bukti asli, bukan error buntu |

### Form dan buku tamu

| Fitur | Keterangan |
|---------|-------------|
| **Editor form** | Tambah, hapus, urutkan, duplikat dan wajibkan field: teks, teks panjang, angka, email, no HP, dropdown, pilihan ganda, kotak centang, tanggal, jam dan tautan URL |
| **Template** | Enam pilihan: absensi, buku tamu, seminar, rapat organisasi, kelas dan lomba |
| **Opsi dan bantuan** | Edit tiap opsi pilihan satu per satu dan tambah teks bantuan di bawah field mana pun |
| **Preview langsung** | Lihat form peserta persis seperti yang akan tampil sebelum event dibuka |
| **Identitas bisa diatur** | Pilih field yang harus unik, atau tidak sama sekali untuk buku tamu terbuka (hanya field bernilai tunggal). Keunikan bisa per event atau per sesi untuk acara multi-hari |
| **Field kondisional** | Tampilkan field hanya bila field lain bernilai tertentu; server memvalidasi aturan yang sama |
| **Isi otomatis** | Jawaban diingat di HP yang sama sampai absen berhasil (localStorage, bukan di server); perangkat kiosk tidak pernah mengisi otomatis |

### Dashboard panitia

| Fitur | Keterangan |
|---------|-------------|
| **Kartu event** | Status (draft, dibuka, ditutup), tanggal dan jumlah kehadiran per event |
| **QR layar penuh** | Tampilan siap proyektor dengan QR besar, nama event dan jumlah hadir langsung |
| **Pembaruan langsung** | Layar QR dan halaman event memperbarui diri tiap beberapa detik |
| **Daftar hadir** | Entri terbaru dengan waktu, nama, metode dan data yang dikirim |
| **Penanda perangkat** | Baris dari perangkat yang mengirim banyak identitas berbeda ditandai untuk diperiksa |
| **Pencarian dan filter** | Cari peserta berdasarkan nama atau NIM, filter metode, dan export mengikuti filter |
| **Koreksi baris** | Edit atau hapus satu baris kehadiran |
| **Edit event** | Ubah detail dan form setelah dibuat, atau duplikat event |
| **Filter dashboard** | Cari event berdasarkan nama atau lokasi dan filter status |
| **Manajemen pengguna** | Admin menambah, mengundang, mereset password, atau menghapus akun panitia; tiap orang bisa mengganti passwordnya |

### Data dan export

| Fitur | Keterangan |
|---------|-------------|
| **Export CSV** | UTF-8 dengan BOM (siap Excel) dan perlindungan formula injection |
| **Export Excel** | XLSX di samping CSV |
| **Poster QR** | Poster PDF A4 siap cetak untuk event dengan QR statis |
| **Bukti PDF** | Peserta mengunduh bukti kehadiran bertanda tangan, berlaku 24 jam |
| **Dua driver database** | SQLite bawaan untuk kerja lokal, Supabase Postgres di produksi |

### Akses dan keamanan

| Fitur | Keterangan |
|---------|-------------|
| **Login panitia** | Username dan password dengan cookie sesi httpOnly bertanda tangan |
| **Hash password** | scrypt dengan salt acak |
| **Pembatasan laju** | Di login dan di endpoint absen |
| **Aturan kepemilikan** | Panitia hanya melihat dan mengelola event miliknya; admin melihat semua |

### Aplikasi web

| Fitur | Keterangan |
|---------|-------------|
| **Bisa di-install (PWA)** | Tambah ke home screen, jendela standalone, ikon aplikasi dan manifest |
| **Halaman offline** | Halaman tersimpan yang menjelaskan absen butuh internet |
| **Terasa native** | Safe area, target sentuh 44 px, fokus terlihat, dukungan reduced motion, state loading dan error |
| **Mode gelap** | Mengikuti tema sistem, atau ganti manual dan pilihannya diingat |
| **Animasi halus** | Animasi halaman, baris, toast dan sukses yang menghormati reduced motion |
| **Tombol install** | Tombol install di halaman peserta saat browser mendukung |
| **Mode proyektor** | Layar QR menjaga layar tetap menyala dan bisa layar penuh |
| **Status koneksi** | Layar QR menampilkan saat menyambung ulang, halaman peserta memperingatkan saat offline |
| **Halaman privasi** | Apa yang disimpan, kenapa, dan cara meminta penghapusan |
| **Halaman aksesibel** | Main landmark, input berlabel, penghitung live dan pesan error yang jelas |

---

## Kebutuhan

| Dependency | Versi Minimum | Catatan |
|------------|-----------------|-------|
| **Node.js** | 24 | Dibutuhkan untuk menjalankan dari source. Development lokal memakai driver SQLite bawaan |
| **npm** | 11 | Ikut terpasang bersama Node.js |
| **Project Supabase** | - | Opsional, hanya untuk deploy produksi |
| **Browser modern** | - | Chrome, Edge, Firefox atau Safari. Peserta cukup butuh kamera HP dan browser |

> [!TIP]
> Kalau hanya ingin mencoba di komputermu sendiri, kamu tidak perlu Supabase atau layanan database apa pun. Aplikasi membuat file SQLite lokal saat pertama dijalankan.

### Belum pernah pakai terminal? Mulai di sini

<details>
<summary><b>Cara membuka terminal</b></summary>

**Windows**

1. Tekan tombol **Windows**, ketik `PowerShell`, lalu tekan **Enter**
2. Jendela biru terbuka. Di situlah kamu mengetik perintah

**macOS**

1. Tekan **Cmd + Space**, ketik `Terminal`, lalu tekan **Enter**

**Linux**

1. Buka menu aplikasi dan cari `Terminal`

Semua perintah `npm ...` atau `git ...` di panduan ini diketik di jendela itu, lalu tekan **Enter**.

</details>

---

## Instalasi

### Opsi A: Jalankan lokal (paling mudah)

1. Clone repository

```bash
git clone https://github.com/nekonaru/hadiria.git
cd hadiria
```

2. Install dependency

```bash
npm install
```

3. Buat akun panitia

```bash
npm run seed
```

4. Jalankan aplikasi

```bash
npm run dev
```

5. Buka http://localhost:3000 lalu masuk dengan `admin` / `admin12345`

> [!IMPORTANT]
> Seed membuat `admin` dengan password `admin12345`. Set `ADMIN_PASSWORD` sebelum seed untuk memilih password lain, dan ganti sebelum acara sungguhan.

### Opsi B: Build dan deploy (untuk produksi)

#### 1. Cek build produksi

```bash
npm run build
npm start
```

#### 2. Deploy ke Vercel

Import repository di [Vercel](https://vercel.com) lalu deploy. Isi variabel environment dari [Konfigurasi](#konfigurasi) di pengaturan project.

#### 3. Pakai Supabase sebagai database produksi

1. Buat project gratis di [Supabase](https://supabase.com)
2. Buka SQL editor dan jalankan semua file di `supabase/migrations` berurutan (`0001_init.sql`, `0002_input_by_set_null.sql`, `0003_wave2.sql`), atau jalankan `npm run db:migrate` dengan `DATABASE_URL` tersedia
3. Isi `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` di Vercel
4. Buat panitia pertama dengan `npm run seed` saat variabel itu sudah diisi

> [!IMPORTANT]
> `APP_SECRET` wajib di produksi. Aplikasi menolak menandatangani sesi tanpa itu. Buat dengan `openssl rand -hex 32` atau string acak panjang apa pun.

---

## Penggunaan

### Pertama kali

1. Masuk sebagai panitia
2. Tekan **Buat event**, pilih template (absensi atau buku tamu), sesuaikan field
3. Tekan **Buat event** lagi untuk menyimpan, lalu buka **Layar QR** di proyektor
4. Peserta scan QR dan mengisi form

> [!NOTE]
> Mode QR dinamis mengganti kode tiap 30 detik. Halaman hasil scan tetap bisa dipakai 30 menit selama peserta mengetik.

### Pemakaian sehari-hari

- Pantau jumlah di layar QR atau halaman event; keduanya memperbarui sendiri
- Pakai **Absen manual** saat HP peserta tidak bisa scan
- Periksa baris bertanda **Cek** (satu perangkat, banyak identitas)
- Tutup absen saat acara selesai, lalu tekan **Export CSV**
- Bukti PDF ditawarkan ke tiap peserta tepat setelah absen

---

## Konfigurasi

| Variabel | Wajib | Fungsi |
|----------|----------|---------|
| **APP_SECRET** | Produksi | Menandatangani cookie sesi, tiket QR dan tautan bukti. Pakai string acak panjang |
| **SUPABASE_URL** | Opsional | Memindahkan lapisan data ke Supabase Postgres |
| **SUPABASE_SERVICE_ROLE_KEY** | Opsional | Key Supabase khusus server. Jangan pernah diekspos ke browser |
| **DATABASE_FILE** | Opsional | Lokasi file SQLite, default `data/hadiria.db`. Jika diisi, SQLite dipakai walau Supabase dikonfigurasi |
| **NEXT_PUBLIC_APP_URL** | Opsional | URL dasar absolut di dalam QR. Fallback ke host request |
| **UPSTASH_REDIS_REST_URL** | Opsional | Penyimpan rate limit bersama untuk deployment multi-instance |
| **UPSTASH_REDIS_REST_TOKEN** | Opsional | Penyimpan rate limit bersama untuk deployment multi-instance |
| **ADMIN_USERNAME** | Opsional | Nilai seed untuk `npm run seed` |
| **ADMIN_PASSWORD** | Opsional | Nilai seed untuk `npm run seed` |
| **ADMIN_NAME** | Opsional | Nilai seed untuk `npm run seed` |

---

## Struktur Project

```
hadiria/
├── src/
│   ├── app/
│   │   ├── (panel)/                  # halaman panitia (setelah login)
│   │   │   ├── account/             # ganti password
│   │   │   ├── dashboard/
│   │   │   ├── events/[id]/          # detail, edit, form manual, export, poster
│   │   │   ├── events/new/           # event + editor form
│   │   │   ├── users/                # manajemen akun (admin)
│   │   │   └── layout.tsx
│   │   ├── a/[id]/                   # form peserta, halaman sukses, bukti PDF
│   │   ├── api/events/[id]/          # token QR, health
│   │   ├── events/[id]/screen/       # QR layar penuh untuk proyektor
│   │   ├── login/
│   │   ├── offline/                 # halaman offline PWA
│   │   ├── privasi/                 # halaman privasi dan data
│   │   ├── globals.css              # design system
│   │   ├── icon.svg
│   │   └── layout.tsx
│   ├── components/                  # komponen client bersama
│   ├── lib/
│   │   ├── actions/                 # server actions: auth, events, users, attend
│   │   ├── auth/                    # hash password, sesi, user aktif
│   │   ├── db/                      # tipe, error, driver SQLite, driver Supabase
│   │   ├── events/                  # skema form, template, filter
│   │   ├── proof/                   # token bukti bertanda tangan dan pembuat PDF
│   │   ├── qr/                      # token QR HMAC, tiket, render SVG
│   │   ├── shared/                  # CSV, format WIB, rate limit
│   │   └── env.ts                   # environment tervalidasi
│   └── proxy.ts                     # nonce CSP per request
├── assets/                          # logo untuk README ini
├── docs/                            # arsitektur, load test, spec fitur
├── e2e/                             # test end-to-end Playwright
├── public/                          # logo, ikon, service worker
├── scripts/                         # seed, migrate, load test, scan secret
├── supabase/migrations/             # skema Postgres untuk produksi
├── tests/                           # unit test dan contract test store
├── .github/workflows/               # ci.yml, uptime.yml
├── .env.example
├── AGENTS.md
├── CHANGELOG.md                     # changelog (English)
├── CHANGELOG.id.md                  # changelog (Bahasa Indonesia)
├── LICENSE
├── README.md                        # dokumentasi (English)
├── README.id.md                     # dokumentasi (Bahasa Indonesia)
├── next.config.ts
├── package.json
├── playwright.config.ts
└── vitest.config.mts
```

---

## Development

### Menambah tipe field form baru

1. Tambah tipe ke `FieldType` di `src/lib/db/types.ts`
2. Tambah ke `formFieldSchema` dan `validateAnswers` di `src/lib/events/schema.ts`
3. Render di `src/app/a/[id]/attend-form.tsx` dan `src/app/(panel)/events/[id]/manual-form.tsx`
4. Tambah test di `tests/validate.test.ts`

### Berpindah antara database lokal dan Supabase

- Tanpa `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`, aplikasi memakai `data/hadiria.db`
- Dengan kedua variabel itu, semua query masuk ke Supabase
- Kedua driver mengimplementasikan interface `Store` yang sama di `src/lib/db/types.ts`, jadi query baru ditambahkan di dua tempat: `sqlite.ts` dan `supabase.ts`

> [!WARNING]
> `data/hadiria.db` adalah data lokal dan tidak pernah di-commit. Jangan hapus saat acara sedang berjalan.

---

## Pengujian

Verifikasi sebelum setiap push, semuanya harus bersih:

```bash
npm run lint
npm run test
npm run test:coverage
npm run build
npm run e2e
npm run loadtest -- "http://localhost:3000/a/<event-id>" 300 50
```

| Check | Syarat |
|-------|-------------|
| `npm run lint` | Nol error, nol warning |
| `npm run test` | Seluruh suite lulus |
| `npm run test:coverage` | Ambang coverage terpenuhi: 85% baris, 85% statement, 80% fungsi, 75% cabang |
| `npm run build` | Build produksi berhasil |
| `npm run e2e` | Suite end-to-end Playwright lulus (butuh build dan database hasil seed) |
| `npm run loadtest -- <url>` | Menampilkan persentil latency untuk halaman peserta |

Contract suite Supabase juga ikut berjalan bila `SUPABASE_URL` dan service key diisi. Angka load test dari mesin ini tercatat di [`docs/load-test.md`](docs/load-test.md).

Lint dijalankan lewat `eslint.config.mjs` dengan aturan core web vitals dan TypeScript dari Next.js.

---

## Keamanan

Sesi berupa cookie httpOnly bertanda tangan, password di-hash dengan scrypt, semua input divalidasi di server, token QR ditandatangani HMAC per event dan berganti seiring waktu, tautan bukti bertanda tangan dan kedaluwarsa, serta dependency diaudit di CI.

> [!NOTE]
> Menemukan kerentanan? Laporkan secara privat lewat [SECURITY.md](SECURITY.md), bukan di issue publik.

---

## Continuous Integration

| Workflow | Fungsi |
|----------|---------|
| `ci.yml` | Lint, scan secret, audit dependency, test dengan coverage, build produksi, dan test end-to-end Playwright di setiap push dan pull request |
| `uptime.yml` | Memeriksa endpoint health produksi tiap 15 menit |

---

## FAQ

<details>
<summary><b>Apakah peserta perlu akun atau aplikasi?</b></summary>

Tidak. Peserta scan QR dengan kamera HP lalu mengisi form di browser. Tidak ada yang perlu di-install.

</details>

<details>
<summary><b>Apa yang mencegah foto QR dikirim ke teman?</b></summary>

Di mode dinamis QR berganti tiap 30 detik dan token lama ditolak setelah satu slot. Halaman form lalu memberi tiket berumur pendek, jadi yang lambat mengetik tidak dihukum, sedangkan foto basi iya. Satu perangkat yang mengirim banyak identitas juga ditandai untuk panitia.

</details>

<details>
<summary><b>Bisa dipakai tanpa Supabase?</b></summary>

Ya, secara lokal. Untuk produksi kamu butuh database yang persisten, dan Supabase adalah opsi gratis yang didukung. Filesystem Vercel bersifat sementara, jadi file SQLite lokal akan kehilangan data di sana.

</details>

<details>
<summary><b>Di mana data peserta disimpan?</b></summary>

Hanya di database milikmu (SQLite atau project Supabase kamu). Tidak ada analitik atau pelacakan pihak ketiga di aplikasi ini.

</details>

<details>
<summary><b>Bagaimana cara mengganti password panitia?</b></summary>

Halaman akun tersedia untuk profil dan ganti password, plus "keluar dari semua perangkat" untuk mencabut semua sesi. Set `ADMIN_PASSWORD` sebelum menjalankan `npm run seed` di database baru.

</details>

<details>
<summary><b>Bisakah satu event punya beberapa sesi atau hari?</b></summary>

Bisa. Satu event dapat dibagi menjadi sesi bernama (misalnya per hari atau per gelombang), masing-masing dengan jendela buka dan tutup sendiri. Sesi aktif dipilih dari jam, kehadiran mencatat sesinya, dan export menyertakan kolom sesi. Tanpa sesi, absen mengikuti jendela event.

</details>

---

## Author

<div align="center">

| [![Nicolas Dwi Dharma](https://github.com/nekonaru.png?size=100)](https://github.com/nekonaru) |
|:---:|
| **Nicolas Dwi Dharma** |
| [github.com/nekonaru](https://github.com/nekonaru) |

</div>

---

## Lisensi

Didistribusikan di bawah **MIT License**. Lihat [`LICENSE`](LICENSE) untuk keterangan lebih lanjut.
