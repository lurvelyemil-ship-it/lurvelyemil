# Kiraan Jualan Gerai

Aplikasi web ringkas dan mesra telefon untuk membantu peniaga gerai mengira, menyemak, dan menutup jualan harian akhir syif dengan cepat serta tepat.

---

## Pautan URL Aplikasi (Link URL)

Buka terus aplikasi ini dari telefon atau komputer melalui pautan di bawah:

- **Pautan Utama (Shared App URL)**: [https://ais-pre-j4byhnpenbfpfodqtijv7u-999448768937.asia-northeast1.run.app](https://ais-pre-j4byhnpenbfpfodqtijv7u-999448768937.asia-northeast1.run.app)
- **Pautan Pembangunan (Dev URL)**: [https://ais-dev-j4byhnpenbfpfodqtijv7u-999448768937.asia-northeast1.run.app](https://ais-dev-j4byhnpenbfpfodqtijv7u-999448768937.asia-northeast1.run.app)

---

## Tujuan Aplikasi (Purpose)

Menutup kiraan jualan gerai setiap malam atau setiap syif sering memakan masa dan mudah berlaku kesilapan kiraan apabila mencampurkan jualan **DuitNow QR / e-Wallet**, **tunai fizikal di dalam laci**, dan **modal awal**.

Aplikasi **Kiraan Jualan Gerai** dibina untuk:
- **Mempercepatkan kiraan akhir syif**: Peniaga hanya perlu masukkan jumlah QR dan tunai laci tanpa mengira secara manual di atas kertas.
- **Mengasingkan modal awal secara automatik**: Menolak *Modal Awal* daripada jumlah tunai fizikal untuk mendapatkan jualan tunai bersih sebenar.
- **Mengesan perbezaan tunai lebih awal**: Membandingkan tunai bersih dengan jangkaan POS dan terus memaparkan status sama ada laci **Seimbang**, **Short**, atau **Lebih**.
- **Menyimpan sejarah kiraan dengan selamat**: Rekod boleh disimpan terus di peranti (*localStorage*) atau disegerakkan ke awan menggunakan **Google Sign-In & Firebase Firestore** supaya boleh diakses merentas peranti.

---

## Cara Guna (How to Use)

1. **Langkah 1 — Rekod QR & Tunai**
   - Pilih syif yang berkenaan (**Pagi**, **Petang**, atau **Malam**).
   - Masukkan jumlah **Jualan QR** berdasarkan jumlah masuk pada aplikasi DuitNow QR / e-Wallet anda.
   - Masukkan jumlah **Tunai Fizikal** yang dikira di dalam laci tunai.
   - *(Pilihan)* Tekan **Kira Pecahan Wang** untuk mengira bilangan wang kertas (RM100 hingga RM1) dan syiling secara automatik, kemudian tekan **Guna Jumlah Ini**.
   - *(Pilihan)* Tekan **Ubah** di bahagian *Modal Awal* sekiranya anda ingin menukar nilai *Modal Awal* atau *Jangkaan Tunai POS*.
   - Tekan **Teruskan ke Ringkasan**.

2. **Langkah 2 — Semak & Tutup Kiraan**
   - Semak pecahan **Jumlah QR**, **Jumlah Tunai Jualan** (selepas ditolak modal awal), dan **Jumlah Jualan** keseluruhan.
   - Perhatikan kotak **Status Tunai** untuk memastikan baki tepat (**Tepat & Seimbang**) atau semak jumlah perbezaan (*Short* / *Lebih*).
   - Masukkan **Catatan Syif** jika ada (contoh: duit kecil digunakan untuk beli ais).
   - Tekan **Sahkan & Tutup Kiraan** untuk menyimpan rekod tersebut.

3. **Sejarah Kiraan & Segerak Awan (Cloud Sync)**
   - Di telefon, tekan ikon jam/sejarah di bahagian atas kiri untuk melihat semua kiraan yang telah ditutup. Di komputer, panel sejarah dipaparkan terus di sebelah kanan.
   - Tekan **Log Masuk Google (Segerak Awan)** untuk menyambungkan akaun Google anda supaya rekod jualan dan tetapan gerai disimpan di Firebase Firestore.
   - Jika anda sudah ada rekod tempatan sebelum log masuk, tekan **Muat Naik** pada kad sejarah untuk memindahkan rekod tersebut ke akaun awan anda.

4. **Tetapan Gerai**
   - Tekan **Tetapan** (atau **Tetapan Gerai**) untuk menetapkan **Nama Gerai**, **Modal Awal Lalai (RM)**, dan **Syif Lalai**.

---

## Cara Jalankan Secara Tempatan (Untuk Pembangun)

```bash
# 1. Pasang pakej yang diperlukan
npm install

# 2. Jalankan pelayan pembangunan (port 3000)
npm run dev

# 3. Bina versi produksi
npm run build
```

> **Nota Simpanan Data**: Tanpa log masuk, semua rekod dan tetapan disimpan secara tempatan di pelayar (`localStorage`). Apabila log masuk menggunakan Google, rekod dan tetapan disegerakkan secara automatik ke Cloud Firestore.
