# Panduan panitia

Panduan singkat memakai Hadiria dari membuat event sampai rekap.

## 1. Masuk

1. Buka aplikasinya, misalnya `https://hadiria-lake.vercel.app`.
2. Masuk dengan username dan password yang diberikan admin.
3. Pertama kali masuk, ganti password di menu **Akun**.

## 2. Membuat event

1. Tekan **Buat event**.
2. Isi nama, tanggal, lokasi, jam buka dan tutup absen.
3. Pilih **Mode QR**:
   - **Dinamis** untuk acara dengan sertifikat atau poin. QR berganti tiap 30 detik.
   - **Statis** untuk acara santai. Satu QR sepanjang acara, bisa dicetak lewat **Poster QR**.
4. Susun form:
   - Pilih template (absensi, buku tamu, seminar, rapat, kelas, lomba).
   - Tambah, urutkan (geser ikon), duplikat atau hapus field.
   - Untuk pilihan, isi opsinya satu per satu. Bisa juga mengizinkan jawaban "Lainnya".
   - Pilih **field identitas** yang dicek unik (misalnya NIM) supaya tidak ada absen ganda.
5. Cek lewat **Lihat preview form**, lalu simpan.

## 3. Saat acara

1. Buka event, tekan **Layar QR**, lalu tampilkan di proyektor.
2. Tekan **Layar penuh** supaya tampil bersih. Layar tetap menyala selama dibuka.
3. Peserta scan QR, isi form, dan selesai. Jumlah hadir bertambah sendiri.
4. Kalau ada peserta yang tidak bisa scan, buka **Absen manual** di halaman event.
5. Kalau HP peserta bermasalah dan tidak ada yang scan, siapkan satu perangkat untuk **Kiosk**: form absen bergantian di satu HP atau tablet.
6. Peserta yang sedang offline tetap bisa mengisi form di HP-nya sendiri: jawaban disimpan dan dikirim otomatis saat internet kembali. Di kiosk jangan andalkan ini, minta peserta menunggu koneksi.

## 4. Sesi, kapasitas dan panitia lain

Buka tab **Pengaturan** di halaman event.

1. **Sesi:** tambahkan sesi bernama (misalnya "Hari 1 pagi") dengan jam buka dan tutup. Selama ada sesi, peserta hanya bisa absen pada sesi yang sedang aktif, dan hitungan per sesi tampil di ringkasan.
2. **Kapasitas:** isi batas hadir per sesi atau event. Bila penuh dan daftar tunggu diizinkan, peserta masuk daftar tunggu, bukan gagal. Pindahkan mereka lewat **Jadikan hadir** di baris daftar tunggu setelah ada kursi kosong.
3. **Terlambat setelah:** isi jam. Peserta setelah jam itu berlabel **Terlambat** di daftar dan export.
4. **Panitia event:** undang panitia lain dengan username untuk ikut mengelola event ini, dan lepas aksesnya kapan saja.
5. **Cek unik identitas:** pilih sekali per event atau sekali per sesi. Pilih per sesi untuk acara multi-hari supaya peserta yang sama bisa absen lagi di hari berikutnya.

## 5. Menutup dan merekap

1. Tekan **Tutup absen** setelah acara selesai.
2. Periksa daftar hadir: cari nama atau NIM, dan periksa baris bertanda **Cek** (satu perangkat, banyak identitas).
3. Koreksi bila perlu lewat **Kelola** di tiap baris (edit atau hapus, bisa dibatalkan).
4. Unduh hasilnya:
   - **Export CSV** atau **Excel** untuk diolah.
   - **Bukti semua** untuk semua bukti kehadiran dalam satu PDF. Bila lebih dari 500, unduh per bagian dari tab Pengaturan.
   - **Rekap PDF** untuk laporan siap tanda tangan.
   - **Unduh bukti PDF** per baris lewat menu Kelola bila peserta kehilangan tautannya.
5. Arsipkan dengan menutup event. Data bisa dihapus kapan saja lewat tombol **Hapus event**.

## 6. Tips

- Uji scan dari dua HP berbeda sebelum acara.
- Pastikan sinyal internet di lokasi aman. Kalau tidak, siapkan daftar hadir kertas dan input manual sesudahnya.
- Peserta tidak perlu install apa pun. Kalau mau memasang Hadiria di HP, tombol **Install aplikasi** muncul saat browser mendukung.
- Bukti kehadiran peserta bisa diverifikasi dengan memindai QR di PDF-nya.
