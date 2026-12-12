# Changelog

Semua perubahan penting di proyek ini dicatat di file ini.

## v2.5.2

Field kondisional kini berperilaku sama di semua form.

### Perbaikan bug

- **Absen manual dan edit baris** juga menyembunyikan field kondisional dan menonaktifkan inputnya. Sebelumnya field wajib tersembunyi bisa memblokir validasi native padahal server akan mengabaikannya.

## v2.5.1

Posisi antrean untuk peserta daftar tunggu.

### Peningkatan

- **Posisi antrean.** Saat absen masuk daftar tunggu, halaman sukses dan layar kiosk menampilkan posisi antrean saat ini, dihitung dalam event atau sesi. Tanpa perubahan skema.

## v2.5.0

Reset password oleh admin.

### Fitur baru

- **Reset password panitia.** Dari halaman pengguna, admin membuat password sementara untuk akun lain. Password ditampilkan sekali, dan semua sesi akun itu dikeluarkan.

### Peningkatan

- **Dokumentasi.** Panduan admin dan baris manajemen pengguna di README menjelaskan alur reset.

## v2.4.1

Cakupan aksesibilitas untuk halaman 404 panel.

### Peningkatan

- **Test axe untuk halaman 404.** Setelah perbaikan main bersarang, suite aksesibilitas kini membuka URL event yang tidak ada dan memastikan tidak ada pelanggaran, baik di mode terang maupun gelap.

## v2.4.0

Identitas per sesi untuk acara multi-hari.

### Fitur baru

- **Opsi cakupan identitas.** Event bisa mengecek field identitas unik sekali per event (default) atau sekali per sesi, jadi peserta yang sama bisa absen lagi di hari kedua, bukan ditolak sebagai duplikat.
- **Dijaga database.** Tiap kehadiran menyimpan `identity_key` (`nilai` atau `nilai::sesi`), dan unique index menjaganya, jadi jaminannya tetap berlaku saat submit bersamaan.
- **Halaman duplikat sadar sesi.** Absen ulang menampilkan bukti untuk sesi itu, bukan sesi pertama.

### Peningkatan

- **Kompatibel mundur.** Baris lama mengisi `identity_key` dari `identity_value`, dan driver Supabase memakai bentuk legacy sampai migrasi `0004_identity_scope.sql` dijalankan.
- **Test.** Unit test untuk helper kunci, dan contract store kini membuktikan identitas yang sama boleh di sesi berbeda tapi ditolak dua kali di satu sesi.

### Database

- Deployment Supabase sebaiknya menjalankan `supabase/migrations/0004_identity_scope.sql` sekali. Sebelum itu event tetap memakai keunikan per event.

## v2.3.2

Hitungan kehadiran terlambat dan koreksi konsistensi kecil.

### Peningkatan

- **Kartu terlambat.** Bila jam terlambat diatur, ringkasan event menampilkan berapa peserta datang setelahnya, dihitung untuk seluruh event lewat method store baru yang teruji contract.
- **Layar terima kasih kiosk** memakai animasi centang yang sama dengan halaman sukses peserta.
- **Halaman verifikasi** memformat tanggal event seperti bagian lain aplikasi.
- **Suite end-to-end stabil.** Timeout ekspektasi Playwright 15 detik, jadi mesin yang sibuk tidak lagi mengubah halaman lambat menjadi flake.

## v2.3.1

Cakupan aksesibilitas untuk mode gelap.

### Peningkatan

- **Test axe mode gelap.** Suite aksesibilitas end-to-end kini beralih ke tema gelap dan menjalankan axe di dashboard juga, jadi kedua tema tetap terverifikasi.

## v2.3.0

Field kondisional di form builder.

### Fitur baru

- **Field kondisional.** Field apa pun bisa ditampilkan hanya bila field lain bernilai tertentu ("Tampil jika"). Aturan disimpan di skema JSON form yang sudah ada, jadi tidak perlu migrasi.
- **Ditegakkan di dua sisi.** Form peserta dan preview editor menyembunyikan serta menonaktifkan field secara langsung, sementara server melewati field tersembunyi sepenuhnya, termasuk cek wajibnya.
- **Pengeditan aman.** Menghapus field pemicu membersihkan aturan dari field yang bergantung padanya, dan editor menolak aturan yang menggantung.

### Peningkatan

- **Cakupan unit dan end-to-end** untuk aturan visibilitas: field wajib yang tersembunyi dilewati, yang tampil ditegakkan, dan test browser mengalihkan field kondisional dengan mengetik di pemicunya.

## v2.2.5

Cakupan sesi dan angka performa yang diperbarui.

### Peningkatan

- **Test end-to-end sesi.** Membuat sesi dari tab pengaturan, melihatnya di halaman peserta, dan absen lewat sesi itu kini tercakup Playwright.
- **Load test ulang.** `docs/load-test.md` mencatat 300 request, 50 konkuren pada mesin sibuk (nol error, p95 sekitar 1,0 detik) di samping angka mesin sepi.

## v2.2.4

Polish terakhir: bukti lebih jelas, test end-to-end kiosk dan koreksi UI kecil.

### Peningkatan

- **Nama file bukti berbeda.** File bukti per baris kini memuat nama peserta, jadi unduhan tidak saling menimpa.
- **Tidak ada bukti untuk baris daftar tunggu.** Route bukti tunggal menolak entri daftar tunggu, sama seperti tautannya yang disembunyikan.
- **Test end-to-end kiosk.** Alur absen kiosk tercakup dan memastikan form peserta berikutnya kosong.
- **Pilihan massal dibersihkan saat filter berubah**, jadi hitungannya tidak menunjuk baris tersembunyi.
- **Formatter PDF bukti** dibuat sekali per proses, bukan per bukti.
- **Kartu unduhan** hanya menampilkan bagian bukti bila ada kehadiran untuk diunduh.
- **Teks lebih jelas:** caption tabel hadir mencakup baris daftar tunggu, konfirmasi hapus massal terbaca wajar, dan README menjelaskan isi otomatis berlaku sampai absen berhasil.
- **Polling QR mundur** saat koneksi gagal, mencoba ulang maksimal tiap 30 detik.
- **Scope dan id manifest**, bagian Upstash di `.env.example`, dan tautan privasi login memakai navigasi klien.
- **Kapasitas tampil di tempat penting:** layar QR proyektor menampilkan "dari N kursi", ringkasan event menampilkan pemakaian kursi dan kartu daftar tunggu, dan banner kiosk mencantumkan kapasitas.
- **Tipe field baru:** jam (divalidasi HH:MM) dan URL (hanya http atau https) di editor form.

## v2.2.3

Penyempurnaan: fitur kecil dituntaskan, dokumentasi diselaraskan dan coverage diperkuat.

### Fitur baru

- **Bukti PDF per baris.** Unduh bukti satu peserta dari menu baris, bahkan bila tautan aslinya hilang.
- **Unduhan bukti bernomor.** Tab pengaturan menautkan setiap bagian 500 bukti langsung.

### Peningkatan

- **Kegagalan undo jelas.** Memulihkan baris yang bertabrakan dengan baris lain menjelaskan alasannya, tidak disembunyikan.
- **Reload mempertahankan token QR** di halaman peserta yang terblokir.
- **Tombol coba lagi** di banner offline.
- **Helper status murni** (`effectiveEventStatus`, `isPastClose`, `pickActiveSession`) dipindah ke modul sendiri, dengan test.
- **Test tambahan** untuk helper akses, filter, kolom sesi/status/terlambat di export, tampilan multi pilihan dan panjang checkbox.
- **Dokumentasi.** Jawaban README dan langkah migrasi, panduan panitia dan admin, serta catatan arsitektur kini menjelaskan sesi, kapasitas, daftar tunggu, co-organizer, absen offline, undangan, dan pencabutan sesi.

## v2.2.2

Putaran audit 4: perbaikan dari review gelombang 2, plus regresi tiket QR yang tertangkap saat self review.

### Perbaikan bug

- **Tiket QR dinamis.** Token QR yang tidak valid atau kedaluwarsa tidak lagi tetap mendapat tiket absen baru.
- **Promosi daftar tunggu.** Baris daftar tunggu punya aksi "Jadikan hadir" yang menghormati kapasitas, dan filter status untuk menemukannya.
- **Ganti password tetap membuatmu masuk.** Sesi saat ini diterbitkan ulang dengan hash dan versi sesi baru; perangkat lain dikeluarkan.
- **Sesi harus aktif.** Bila event punya sesi dan tidak ada yang dibuka, halaman peserta, kiosk, dan server action menolak absen, bukan mencatat tanpa sesi.
- **Keamanan kiosk offline.** Perangkat kiosk tidak pernah mengirim otomatis antrean peserta sebelumnya, dan submit offline di kiosk tidak diantrekan.
- **Tautan undangan sekali pakai** bahkan saat submit bersamaan.
- **Sesi lama menghormati cabut semua.** Cookie tanpa versi sesi dihitung versi 0.
- **Pengguna terhapus tidak meninggalkan data yatim di SQLite** (anggota, template, undangan dibersihkan seperti cascade Supabase).
- **Jawaban "Lainnya"** dipulihkan dan diingat dengan benar.
- **Kapasitas tidak tetap melebihi batas.** Hitung ulang setelah insert memindahkan kelebihan ke daftar tunggu atau menolaknya.
- **Absen manual menghormati jendela sesi.**
- **"Tutup semua event"** mencakup event yang kamu kelola bersama.

### Peningkatan

- **Halaman event lebih ringan.** Panel tab dipasang saat pertama dibuka, editor baris dirender hanya saat dibuka, dan riwayat audit dibatasi 5 entri terbaru.
- **Satu query audit per halaman event.**
- **Nilai multi pilihan tampil wajar** (tanpa escape) di tabel dan export.
- **Catatan export.** Ringkasan Excel menyebut bila mengikuti filter, dan PDF rekap menyebut bila terpotong.
- **Bagian bukti bernomor** punya nama file berbeda.
- **Manajemen template.** Template tersimpan bisa dihapus dari editor.
- **Tautan undangan berupa URL absolut.**
- **Test aksesibilitas stabil.** Playwright berjalan dengan reduced motion agar snapshot axe tidak diambil di tengah animasi.

## v2.2.1

Audit mendalam fitur gelombang 2: perbaikan ditemukan di jalur kode baru.

### Perbaikan bug

- **Refresh tiket berulang.** Tiket peserta kini diperbarui tiap 25 menit, bukan hanya sekali.
- **Lookup duplikat aman.** Pencarian idempotensi dan bukti duplikat tidak lagi crash di database sebelum migrasi 0003.
- **Jawaban teks bebas pulih dengan benar** untuk field select dan radio dengan opsi "Lainnya".
- **Baris optimistic manual** membawa sesinya, jadi label sesi langsung tampil.
- **Total kehadiran** menghitung baris daftar tunggu yang terlihat dengan benar, bukan menampilkan lebih sedikit dari total.
- **Pengaturan sesi dan jam terlambat** memvalidasi tanggal kalender nyata sebelum disimpan.

### Peningkatan

- **Satu query audit per halaman event**, bukan satu per baris.
- **Nama sesi aktif** di layar QR proyektor.
- **Perubahan peran optimistic** di halaman pengguna.
- **Fallback database lama** di driver Supabase menjaga check-in, hitungan, dan daftar tetap jalan sebelum migrasi 0003 diterapkan.

## v2.2.0

Memperdalam fitur yang sudah ada: sesi, kapasitas, co-organizer, absen offline, dan kontrol akun.

### Fitur baru

- **Sesi event.** Bagi event menjadi sesi bernama dengan jendela dan hitungan sendiri. Sesi aktif dipilih otomatis dari jam di halaman peserta dan kiosk.
- **Kapasitas dan daftar tunggu.** Batasi absen hadir per sesi atau event. Kelebihan masuk daftar tunggu dengan halaman sukses sendiri, bukan error.
- **Penanda terlambat.** Kehadiran setelah jam tertentu berlabel di daftar dan tertandai di export.
- **Co-organizer.** Pemilik dan admin bisa mengundang panitia lain mengelola event, dan melepasnya lagi.
- **Jejak audit.** Buat, edit, hapus, pulihkan, dan perubahan flag per baris tercatat dan tampil di editor baris.
- **Pustaka template.** Simpan tata letak form sendiri dan pakai lagi di event berikutnya.
- **Antrean absen offline.** Form yang diisi offline tersimpan di perangkat dan terkirim otomatis saat koneksi kembali, dilindungi kunci idempotensi agar retry tidak menduplikat baris.
- **Alur duplikat ramah.** Absen dua kali mendarat di halaman "sudah tercatat" dengan bukti asli.
- **Alat review baris ditandai.** Filter baris ditandai, tandai aman satu per satu atau massal, dan hapus massal baris terpilih.
- **Tautan undangan.** Admin bisa membuat tautan undangan sekali pakai berusia 7 hari, bukan mengetik password untuk panitia baru.
- **Keluar dari semua perangkat** mencabut semua sesi akun.

### Peningkatan

- **Status efektif.** Event yang lewat jam tutup tampil "Lewat waktu" di dashboard dan halaman event.
- **Export mempertahankan jawaban lama.** Field yang diganti nama atau dihapus tetap muncul sebagai kolom tambahan, plus kolom sesi, status, dan terlambat. Export Excel mendapat sheet ringkasan.
- **PDF bukti massal** dibuat dalam batch paralel dengan bagian bernomor per 500.
- **PDF rekap** hanya menghitung baris hadir, mencatat daftar tunggu, dan mencetak kode verifikasi.
- **Shortcut keyboard.** `/` fokus ke pencarian, `g` lalu `d` atau `g` lalu `n` untuk navigasi.
- **Pin optimistic** di dashboard, dan tema tersimpan kini juga berlaku di halaman login dan peserta.

### Database

- Deployment Supabase wajib menjalankan `supabase/migrations/0003_wave2.sql` sekali (`npm run db:migrate` atau SQL editor). Sebelum itu aplikasi tetap jalan dengan tulis dan baca bentuk lama, tetapi sesi, anggota, template, dan undangan kosong.

## v2.1.3

Perbaikan kritis CSP: build produksi memblokir scriptnya sendiri. Plus putaran audit kedua.

### Perbaikan bug

- **Content Security Policy.** Kebijakan sebelumnya memakai nonce dengan strict-dynamic, tetapi framework tidak pernah menempelkan nonce, jadi browser modern memblokir semua script dan aplikasi berjalan tanpa JavaScript. Kebijakan kini sesuai dengan yang dikeluarkan framework, diverifikasi test end-to-end baru yang gagal bila ada pelanggaran CSP.
- **Paging Supabase.** Daftar kini paging melewati batas 1000 baris PostgREST, jadi export, rekap, dan pencarian mencakup event besar di produksi juga.
- **Jawaban radio** disimpan dan dipulihkan dari opsi yang dipilih, bukan opsi pertama, termasuk baris optimistic manual.
- **Opsi checkbox berisi koma** tersimpan aman melalui penyimpanan, validasi, dan form edit.
- **Refresh tiket kiosk.** Form kiosk yang diam memuat ulang sendiri sebelum tiket kedaluwarsa.
- **Kegagalan undo terlihat.** Memulihkan baris kini melaporkan error, bukan membuang bar urungkan diam-diam.
- **Landmark 404 panel.** Halaman not-found panel tidak lagi menanam elemen main kedua.
- **Hapus pengguna meminta konfirmasi** seperti hapus event.
- **Header truncation export** kini mencerminkan baris yang cocok, bukan total mentah event.
- **Pilihan kolom export bertahan** saat memfilter di tab daftar hadir.
- **PDF bukti massal** dibuat dalam batch paralel dengan anggaran 60 detik.

### Peningkatan

- **Hitungan dashboard** di Supabase memakai exact head count, bukan memindahkan semua id baris.
- **Sidik jari sesi.** Mengganti password mengeluarkan sesi lain.
- **Timing login** melakukan pekerjaan password yang sama untuk username yang tidak dikenal.
- **Polish aksesibilitas.** Satu live region toast, status tekan pada mode layar QR, tombol Home dan End pada tab event.
- **Petunjuk install Android Chrome** bila prompt native tidak tersedia.
- **Jawaban tersimpan dibersihkan** setelah absen berhasil di perangkat yang sama.
- **Route API stats yang tidak terpakai dihapus** dan catatan health-check lama di panduan admin diperbarui.

## v2.1.2

Hasil perburuan bug: 30 temuan diperbaiki di privasi, PDF, pencarian, dan navigasi.

### Perbaikan bug

- **Privasi kiosk.** Perangkat kiosk bersama tidak lagi mengisi otomatis jawaban peserta sebelumnya.
- **Flag kiosk.** Absen kiosk tidak mencatat id perangkat, jadi hitungan mencurigakan tidak lagi penuh alarm palsu.
- **Keamanan teks PDF.** Nama dengan emoji, CJK, atau karakter non-WinAnsi lain tidak lagi menggagalkan PDF bukti, poster, dan rekap.
- **Kepemilikan baris hadir.** Menghapus atau mengedit baris kini memastikan baris itu milik event yang dikelola.
- **Hapus pengguna di Supabase.** Baris manual yang diinput pengguna terhapus tetap ada dengan referensi dikosongkan (migrasi 0002, dijalankan dengan `npm run db:migrate`).
- **Identitas duplikat saat edit** kini menampilkan alasan sebenarnya, bukan kegagalan umum.
- **Paritas pencarian.** SQLite dan Supabase berperilaku identik, termasuk nilai jawaban, kunci JSON, dan nama non-ASCII.
- **Hitungan dashboard** dimuat dalam satu query tergrup per store, bukan satu query per event.
- **Tombol Duplikat mati** dihapus dari pengaturan event.
- **Tiket absen lebih lama** (30 menit) untuk form panjang.
- **Batas rate limit** kini per perangkat dengan plafon IP yang longgar, jadi jaringan kampus yang ramai tidak terblokir.
- **PDF bukti massal** mencakup sampai 500 bukti dan menuliskan totalnya bila terpotong.
- **Statistik ditandai** menghitung seluruh event, bukan hanya 1.000 baris terbaru.
- **Peringatan perubahan belum disimpan** kini juga mencakup navigasi dalam aplikasi, dan draf tersimpan dibersihkan dengan andal saat submit.
- **Validasi restore.** Baris yang dipulihkan mempertahankan status flagged dan menolak timestamp tidak valid.
- **Validasi kalender nyata** untuk tanggal event dan jam buka/tutup.
- **Tanpa kedip tema** saat reload untuk preferensi gelap atau terang yang tersimpan.
- **Id form edit unik** per baris hadir, jadi label memfokuskan input yang benar.

### Peningkatan

- **Pilihan kolom tepat.** Mematikan semua kolom export kini mengekspor tanpa kolom form.
- **Batas editor** sama dengan server: 12 field dan 20 opsi per field pilihan.
- **Hitung mundur QR** mengikuti tenggat berjangkar server, bukan timer bebas.
- **Sentuhan privasi.** Halaman verifikasi dan sukses noindex, dan endpoint health hanya melaporkan status dan tipe database.

## v2.1.1

Perbaikan audit mendalam: pencarian konsisten di semua tempat dan perilaku refresh yang lebih sigap.

### Perbaikan bug

- **Paritas pencarian.** Mencari peserta berdasarkan jawaban apa pun (misalnya NIM atau prodi) sekarang mengembalikan baris yang sama di SQLite dan Supabase. Pencarian memperlakukan `%` dan `_` sebagai teks literal.
- **Grafik akurat.** Statistik event selalu memakai 1.000 absen terbaru, diambil paralel bersama daftar, dan menuliskannya bila event punya lebih banyak baris.

### Peningkatan

- **Bagikan tautan peserta** dari ringkasan event lewat share sheet native atau clipboard.
- **Layar QR lebih mulus.** Suara chime terbuka pada sentuhan atau klik pertama dan memakai satu konteks audio.
- **Refresh instan saat kembali.** Auto-refresh juga berjalan saat tab kembali terlihat.
- **Ikon lebih segar.** Service worker memvalidasi ulang ikon dan logo di latar belakang (cache v2).
- **Haptic sukses** dan prompt install di halaman sukses absen.

## v2.1.0

Panel yang lebih tenang dan cepat: tab halaman event, umpan balik instan, dan lebih sedikit jalan buntu.

### Fitur baru

- **Tab event.** Ringkasan, daftar hadir, dan pengaturan dalam satu halaman, dengan dukungan keyboard.
- **Sortir dan pin dashboard.** Urutkan berdasarkan terbaru, tanggal terdekat, atau nama, dan sematkan event penting.
- **Bukti bisa dibagikan.** Bagikan atau salin tautan bukti dari halaman sukses.
- **Draf form.** Editor event memperingatkan perubahan yang belum disimpan dan memulihkan draf dari browser ini.
- **Absen manual optimistic.** Baris manual langsung muncul, lalu tersinkron dengan server.
- **Toast global.** Umpan balik sukses dan urungkan dalam satu tumpukan toast yang aksesibel.
- **Ingat username terakhir** di form login.

### Peningkatan

- **Streaming halaman event.** Header langsung tampil sementara statistik dan daftar dimuat di balik skeleton.
- **Empty state bergambar** dan skeleton loading di dashboard dan form.
- **Spinner tombol seragam** dan fokus berpindah ke hasil setelah submit.
- **Petunjuk install iOS** dengan langkah Safari yang jelas.
- **Caption tabel** dan scope kolom pada tabel kehadiran dan pengguna.
- **Landmark kiosk diperbaiki.** Halaman kiosk tidak lagi menanam elemen main kedua.

## v2.0.0

Update besar: form lebih dalam, operasional lebih kaya, bukti yang bisa diverifikasi dan aplikasi yang lebih native.

### Fitur baru

- **Form builder lebih dalam.** Judul bagian, panjang maksimum per field, regex validasi yang bisa diedit, jawaban "Lainnya", urutan drag and drop, import dan export JSON, serta preview interaktif.
- **Peralatan event.** Duplikat event dengan bagian yang bisa dipilih, tampilan arsip, serta tutup atau hapus massal.
- **Peralatan kehadiran.** Batalkan baris yang terhapus dan pilih kolom yang di-export.
- **Mode layar QR.** Ringkas, poster dan daftar hadir, plus suara singkat opsional saat ada absen baru.
- **Mode kiosk.** Form untuk perangkat bersama di pintu masuk.
- **Bukti bisa diverifikasi.** Halaman verifikasi publik yang ditautkan dari QR di tiap bukti, dan PDF semua bukti sekaligus.
- **Rekap panitia.** Laporan kehadiran PDF siap tanda tangan.
- **Peralatan akun.** Edit profil, promosi peran, dan undangan dengan password yang dibuat otomatis.
- **Statistik.** Rata-rata jam kedatangan dan jam tersibuk.

### Peningkatan

- **Structured logging** untuk event keamanan tanpa data pribadi.
- **Cache per request** untuk pembacaan event yang berulang.
- **Shortcut manifest** dan polish PWA.
- **Cakupan E2E** untuk edit event, plus pemeriksaan axe.
- **Panduan.** Buku panduan panitia dan admin di `docs/`.

### Penggunaan

Sama seperti sebelumnya: `npm install`, `npm run seed`, `npm run dev`.

## v1.5.0

Pembaruan desain: design token, mode gelap, animasi dan alur peserta yang lebih mulus.

### Fitur baru

- **Mode gelap otomatis.** Mengikuti tema sistem, dengan toggle manual yang diingat.
- **Sistem animasi.** Transisi halaman dan baris, centang sukses beranimasi, angka hadir berjalan, progress ring untuk QR berputar, animasi toast dan skeleton, semuanya menghormati reduced motion.
- **Polish mode proyektor.** Layar QR menampilkan peserta terakhir dan ring hitung mundur.
- **Aksi sticky.** Tombol kirim peserta tetap terjangkau di mobile.
- **State blocked lebih jelas.** Halaman peserta menjelaskan masalahnya dan menyediakan tombol muat ulang.

### Peningkatan

- **Design token.** Spasi, radius, elevasi dan warna status terpusat.
- **Tipografi fluid.** Judul menyesuaikan ukuran layar.
- **Kontras aksesibel.** Warna status mode gelap dirombak; Lighthouse aksesibilitas 1.0 di login dan dashboard pada kedua tema.
- **Chip filter.** Filter status dashboard cukup satu ketukan.
- **Form manual bisa dilipat.** Halaman event lebih pendek.
- **Navigasi aktif.** Halaman yang sedang dibuka ditandai.
- **File robots.** Rute privat dikecualikan dari indeks.
- **Axe di E2E.** Pelanggaran aksesibilitas sekarang menggagalkan test.

### Penggunaan

Sama seperti sebelumnya: `npm install`, `npm run seed`, `npm run dev`.

## v1.4.0

Integrasi lebih dalam, terasa lebih native, dan perbaikan dari audit.

### Fitur baru

- **Filter dashboard.** Cari event berdasarkan nama atau lokasi dan filter status.
- **Muat lebih banyak.** Daftar hadir bisa tumbuh sampai 500 baris tanpa kehilangan filter.
- **Mode proyektor.** Layar QR menjaga layar tetap menyala (Wake Lock) dan punya tombol layar penuh.
- **Status koneksi.** Layar QR menampilkan saat menyambung ulang, dan halaman peserta memperingatkan saat HP offline.
- **Lihat password.** Tampilkan atau sembunyikan password di form login.
- **Isi lebih cepat.** Field pertama form peserta otomatis fokus.

### Peningkatan

- **Builder export bersama.** CSV dan XLSX dibuat dari satu fungsi yang diuji.
- **Hitung penanda akurat.** Penghitung kini mencakup semua baris yang dimuat, bukan hanya halaman pertama.
- **Batas cache.** Service worker menyimpan maksimal 80 entri statis.
- **Form manual lebih bersih.** Field direset setelah absen manual berhasil.

### Perbaikan bug

- **Nama panitia di export.** Kolom "Diinput oleh" menampilkan user id, bukan nama panitia.

### Penggunaan

Sama seperti sebelumnya: `npm install`, `npm run seed`, `npm run dev`.

## v1.3.0

Peralatan panitia, hardening dan pengalaman peserta yang lebih kaya.

### Fitur baru

- **Manajemen pengguna.** Halaman admin untuk menambah dan menghapus akun panitia, dan tiap panitia bisa mengganti passwordnya.
- **Edit event.** Ubah nama, waktu, lokasi dan form setelah dibuat, atau duplikat event.
- **Filter daftar hadir.** Cari berdasarkan nama atau NIM, filter metode, dan export mengikuti filter.
- **Koreksi baris.** Edit atau hapus satu baris kehadiran dari halaman event.
- **Poster QR.** Poster PDF A4 siap cetak untuk event dengan QR statis.
- **Export Excel.** XLSX di samping CSV.
- **Halaman privasi.** Apa yang disimpan, kenapa, dan cara meminta penghapusan.
- **Bisa di-install di HP.** Tombol install muncul saat browser mendukung.

### Peningkatan

- **Penyimpan rate limit bisa diatur.** Upstash Redis jika dikonfigurasi, in-memory jika tidak.
- **CSP dengan nonce.** Nonce script per request lewat `proxy.ts`.
- **Cookie sesi diperkuat.** Prefix `__Host-` di produksi.
- **Aksesibilitas.** Urutan heading diperbaiki dan kontras teks dinaikkan; Lighthouse aksesibilitas 1.0 di halaman dashboard dan peserta.
- **Test end-to-end.** Playwright menjalankan alur nyata di CI.
- **Load test.** Script yang bisa diulang beserta hasilnya.
- **Cek uptime.** Pemeriksaan health produksi terjadwal.
- **Statistik harian dan per jam.** Rincian kehadiran di halaman event.

### Penggunaan

Sama seperti sebelumnya: `npm install`, `npm run seed`, `npm run dev`.

## v1.2.0

PWA yang bisa di-install, arsitektur lebih rapi dan render QR yang di-cache.

### Fitur baru

- **Aplikasi bisa di-install.** Manifest, ikon dan service worker dengan halaman offline.
- **UI terasa native.** Safe area, target sentuh, fokus terlihat, reduced motion, state loading, error dan not-found, serta toast untuk absen manual.
- **Aksesibilitas.** Main landmark di setiap halaman dan petunjuk input yang lebih baik.

### Peningkatan

- **Environment tervalidasi.** Satu modul untuk semua variabel environment dengan pesan gagal yang jelas.
- **Kontrak driver bersama.** Satu suite test dijalankan ke SQLite dan Supabase, jadi kedua driver tidak bisa menyimpang.
- **Pagination cursor.** Daftar hadir dibagi per waktu, bukan memuat semuanya.
- **Cache render QR.** Render QR berulang untuk slot yang sama memakai SVG yang sudah dibuat.
- **Dokumentasi arsitektur.** `docs/architecture.md` menjelaskan lapisannya.

### Penggunaan

Sama seperti sebelumnya: `npm install`, `npm run seed`, `npm run dev`.

## v1.1.0

Form yang lebih kaya: lebih banyak tipe field, enam template dan editor yang lebih nyaman.

### Fitur baru

- **Lebih banyak tipe field.** Teks panjang, pilihan ganda, kotak centang dan tanggal, di samping teks, angka, email, no HP dan dropdown.
- **Enam template.** Absensi, buku tamu, seminar, rapat organisasi, kelas dan lomba.
- **Editor opsi.** Edit tiap opsi pilihan di input sendiri, tambah atau hapus opsi.
- **Duplikat field.** Kloning field dengan key baru dalam satu klik.
- **Teks bantuan.** Tambah petunjuk singkat di bawah field mana pun, tampil ke peserta.
- **Preview langsung.** Lihat form peserta seperti yang akan tampil sebelum event dibuka.
- **Validasi editor.** Tombol simpan tetap nonaktif selama label atau opsi belum valid.

### Peningkatan

- **Renderer field bersama.** Form peserta dan form absen manual sekarang memakai komponen yang sama.

### Penggunaan

Sama seperti sebelumnya: `npm install`, `npm run seed`, `npm run dev`.

## v1.0.0

Hadiria v1.0.0 membawa absensi QR dan buku tamu yang bisa diatur untuk kegiatan kampus.

### Fitur baru

- **Dashboard event.** Buat event dengan nama, tanggal, lokasi, serta jam buka dan tutup absen.
- **Form yang bisa diatur.** Mulai dari template absensi atau buku tamu, lalu tambah, urutkan, wajibkan atau hapus field.
- **QR statis atau dinamis.** Mode dinamis mengganti QR tiap 30 detik dan menolak foto QR lama.
- **Halaman peserta.** Scan, isi, kirim tanpa akun dan tanpa install, dan isian diingat pada kunjungan berikutnya.
- **Pencegahan ganda.** Satu NIM atau email hanya bisa absen sekali per event, dijaga indeks unik di database.
- **Absen manual.** Tandai hadir secara manual saat HP peserta bermasalah, tercatat dengan nama panitia.
- **Bukti kehadiran.** Setelah absen, peserta bisa mengunduh bukti kehadiran PDF bertanda tangan, berlaku 24 jam.
- **Jumlah hadir langsung.** Layar proyektor dan halaman event memperbarui kehadiran sendiri.
- **Export CSV.** Satu klik, siap dibuka di Excel, dengan perlindungan formula injection.
- **Penanda perangkat.** Baris dari satu perangkat yang mengirim banyak identitas ditandai untuk diperiksa.

### Peningkatan

- **UI bahasa Indonesia.** Halaman mobile-first dengan bahasa sehari-hari dan pesan error yang jelas.
- **Development tanpa setup.** Aplikasi jalan di driver SQLite bawaan Node.js, dan otomatis pindah ke Supabase saat variabel environment-nya diisi.

### Penggunaan

Jalankan `npm install`, `npm run seed` dan `npm run dev`, lalu buka http://localhost:3000 dan masuk dengan akun panitia hasil seed.
