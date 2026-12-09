# Changelog

Semua perubahan penting di proyek ini dicatat di file ini.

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
