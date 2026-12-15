# Kiraan Jualan Gerai

Aplikasi web ringkas dan mesra telefon untuk membantu peniaga gerai mengira serta menutup jualan harian dengan cepat — tanpa perlu pening mengira secara manual.

## Pautan Aplikasi

Klik pautan di bawah untuk terus menggunakan aplikasi ini dari telefon atau komputer:

**[Buka Aplikasi Kiraan Jualan Gerai](https://ais-pre-2oldrfi5tzeghz2wr4liu6-409711950562.asia-southeast1.run.app)**

---

## Apa Yang Aplikasi Ini Boleh Buat?

- **Rekod Jualan QR & Tunai Fizikal**: Masukkan jumlah jualan DuitNow QR / e-Wallet serta jumlah wang tunai sebenar di dalam laci.
- **Tolak Modal Awal Automatik**: Sistem akan menolak *Modal Awal* daripada jumlah tunai fizikal supaya anda terus nampak jualan tunai bersih hari tersebut.
- **Kira Pecahan Wang (Kalkulator Duit)**: Boleh kira bilangan wang kertas (RM100 hingga RM1) dan syiling untuk dapatkan jumlah laci tunai dengan tepat.
- **Semakan Status Tunai**: Membandingkan tunai di tangan dengan jangkaan tunai (sistem/POS) dan terus beritahu sama ada laci **Seimbang**, **Short**, atau **Lebih**.
- **Sejarah Kiraan Tempatan**: Setiap kiraan yang disahkan disimpan terus di pelayar peranti anda supaya mudah dirujuk semula bila-bila masa tanpa memerlukan log masuk atau pangkalan data luar.
- **Tetapan Gerai**: Simpan nama gerai, jumlah modal awal lalai, dan syif lalai (*Pagi*, *Petang*, atau *Malam*).

---

## Cara Guna (3 Langkah Mudah)

1. **Langkah 1 — Rekod QR & Tunai**
   - Pilih syif (*Pagi*, *Petang*, atau *Malam*).
   - Masukkan jumlah **Jualan QR** dan **Tunai Fizikal** di dalam laci.
   - Tekan **Ubah** jika mahu tukar nilai *Modal Awal* atau *Jangkaan Tunai POS*.
   - Tekan **Teruskan ke Ringkasan**.

2. **Langkah 2 — Semak & Tutup Kiraan**
   - Semak pecahan **Jumlah QR**, **Jumlah Tunai Jualan**, dan **Jumlah Jualan** keseluruhan.
   - Lihat kotak status tunai untuk pastikan baki tepat atau semak jika ada perbezaan (*Short* / *Lebih*), dan tambah catatan jika perlu.
   - Tekan **Sahkan & Tutup Kiraan** untuk menyimpan rekod.

3. **Lihat Sejarah**
   - Di telefon, tekan ikon jam/sejarah di bahagian atas kiri untuk melihat semua kiraan yang telah ditutup. Di komputer, senarai sejarah dipaparkan terus di sebelah kanan.

---

## Cara Jalankan Secara Tempatan (Untuk Pembangun)

Jika anda memuat turun kod sumber repositori ini dan mahu menjalankannya di komputer sendiri:

```bash
# 1. Pasang pakej yang diperlukan
npm install

# 2. Jalankan pelayan pembangunan (port 3000)
npm run dev

# 3. Bina versi produksi
npm run build
```

> **Nota Simpanan Data**: Semua rekod kiraan dan tetapan gerai disimpan secara tempatan di pelayar (`localStorage`) tanpa sambungan ke pangkalan data luar.
