# DATAKARYA · Bukti pengujian rekonsiliasi

**100 baris rekaan, 40 referensi, 23 perlu diperiksa.** Kedua arsip uji menghasilkan kembali dataset dan keputusan yang sama. Versi 2.1 menemukan lima masalah tambahan, sekaligus menandai empat pesanan sah. Omzet kedua versi masih terlalu tinggi Rp255.000 sebelum koreksi manual.

> **Koreksi untuk esai 31 Desember 2026.** Di bawah Tabel 2, jumlah penjualan dan pembayaran tertukar. Kedua arsip berisi **50 penjualan, 45 pembayaran, 5 biaya**. Tabel hasil per referensi tetap sesuai. [Lihat bukti dan usulan redaksi](dokumen/temuan.md).

## Jalankan dengan satu perintah

Ekstrak ZIP, buka terminal di folder yang memuat README ini. Gunakan Python 3.12 dan Node.js 24 di PATH. Tidak perlu paket tambahan, akun Google, koneksi internet atau berkas konfigurasi pribadi untuk pengujian lokal.

```sh
python3 verifikasi.py
```

Di Windows gunakan `py -3.12 verifikasi.py`. Untuk menyimpan salinan keluaran baru, gunakan `python3 verifikasi.py --simpan` saat folder `hasil-lokal/` belum ada. Pilihan ini mencegah penimpaan hasil sebelumnya.

Program memeriksa sidik berkas, menjalankan skrip asli di direktori sementara yang belum berisi keluaran, lalu membandingkan **3 keluaran arsip awal dan 10 keluaran arsip rekonsiliasi** byte demi byte. Sesudah itu program membaca CSV asli, memeriksa 160 keputusan, menjalankan uji tambahan dan membandingkan hasilnya dengan [salinan hasil ulang](ulang/). Kode keluar 0 dan pesan **LULUS** menandakan kesesuaian dengan arsip. Peringatan tentang komposisi dalam esai memang diharapkan. Perbedaan data dengan arsip menyebabkan kode keluar selain 0.

## Baca bukti tanpa menjalankan program

| Yang dicari | Berkas | Status |
|---|---|---|
| Dataset utama | [transaksi100.csv](asli/rekonsiliasi/transaksi100.csv) | Asli |
| Kunci beserta prediksi | [hasil.csv](asli/rekonsiliasi/hasil.csv) | Asli |
| Kunci tanpa prediksi | [kunci_jawaban.csv](ekstrak/kunci_jawaban.csv) | Tiga kolom asli disalin ke berkas baru |
| Kode pembangkit dan pengujian | [uji.cjs](asli/rekonsiliasi/uji.cjs) · [alur.cjs](asli/rekonsiliasi/alur.cjs) · [menu.cjs](asli/rekonsiliasi/menu.cjs) | Asli |
| Aplikasi yang diuji | [v2](asli/rekonsiliasi/v2/) · [v21](asli/rekonsiliasi/v21/) | Versi 2 dan revisi lokal 2.1 |
| Log dan skenario menu | [hasil-uji.txt](asli/rekonsiliasi/hasil-uji.txt) · [ringkasan_menu.csv](asli/rekonsiliasi/ringkasan_menu.csv) | Asli |
| Audit hasil ulang | [Per berkas](ulang/perbandingan.csv) · [Per referensi](ulang/per_referensi.csv) · [Metrik](ulang/metrik.csv) | Dihitung ulang |
| Kasus contoh dan pencatatan izin | [Kode](rekonstruksi/tambahan.cjs) · [Keluaran](ulang/kasus_dan_izin.json) | Pemeriksaan baru, termasuk rekonstruksi |
| Sumber dan batas kesimpulan | [Asal berkas](dokumen/sumber.md) · [Catatan uji](dokumen/temuan.md) | Dokumentasi baru |

## Hasil per referensi

| Metode | Tepat ditandai | Luput | Salah ditandai | Tepat lolos |
|---|---:|---:|---:|---:|
| Templat dasar | 14 | 9 | 0 | 17 |
| DATAKARYA 2 | 14 | 9 | 0 | 17 |
| DATAKARYA 2.1 lokal | 19 | 4 | 4 | 13 |
| Templat tambahan | 19 | 4 | 4 | 13 |

Angka 1 pada kunci berarti perlu diperiksa. Peringatan meminta pemeriksaan nota. Pada uji menu seragam yang terpisah, memindahkan satu saja dari 60 penjualan sah ke kanal kedua memicu 60 peringatan palsu di versi 2.1 dan templat tambahan.

## Unggah ke GitHub

1. Buat repositori kosong atau gunakan cabang kosong. Ekstrak ZIP dan unggah **isi folder** agar README dan verifikasi.py berada di direktori utama repositori.
2. Sertakan berkas tersembunyi `.github/workflows/verifikasi.yml`, `.gitattributes` dan `.gitignore`. Gunakan Git bila pemilih berkas menyembunyikannya. Pastikan jalur workflow terlihat setelah commit.
3. Jika GitHub Actions diaktifkan, lihat **Actions → Verifikasi DATAKARYA → bukti**. Workflow juga dapat dijalankan manual. Tidak diperlukan secret buatan pengguna. Proses di GitHub memerlukan akses untuk mengambil runner, kode dan runtime.
4. Untuk rujukan lomba, catat identitas commit yang lulus. Simpan salinan asli apa adanya. Skrip lama menulis CSV ke foldernya sendiri, jadi gunakan verifikasi.py untuk pengulangan.

Pengujian dalam paket ini dilakukan secara lokal. Pengujian akun Google nyata, penggunaan oleh peserta dan eksekusi pada runner GitHub belum dibuktikan.
