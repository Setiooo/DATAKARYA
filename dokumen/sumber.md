# Asal dan integritas berkas

## Naskah acuan

DATAKARYA_Pratinjau_Esai_GenBI.pdf, revisi tersimpan 4, 31 Desember 2026 pukul 10.28 WIB, 22 halaman, 1.777.649 bita. Nomor revisi dokumen terpisah dari versi perangkat lunak. Naskah lengkap dikecualikan untuk menjaga privasi. Identitas isi dapat dibandingkan melalui SHA-256 di bawah.

| Lokasi pada naskah | Isi dan pemakaian |
|---|---|
| Halaman cetak 6–7, PDF 7–8 | Contoh nasi kotak, angka 40 referensi, uji terpisah 60 pesanan |
| Halaman cetak 11–13, PDF 12–14 | Batas pengujian, rencana uji keluar A/B dan asumsi manfaat |
| Lampiran 1, cetak 17, PDF 18 | Tabel 1 untuk empat kasus, Tabel 2 untuk matriks keputusan dan omzet |
| Lampiran 4, cetak 20, PDF 21 | Struktur CSV dan versi 2 pada tautan aplikasi |
| Lampiran 5, cetak 21, PDF 22 | Gambar 12 selisih K01, Gambar 13 formulir izin, Gambar 14 duplikasi K06 |

**Penomoran.** PDF ini memiliki Lampiran 1 sampai 5. Tidak ada Lampiran 12 atau 13. Gambar 12 dan 13 diperiksa sebagai rujukan terdekat. Halaman cetak 12–13 membahas rencana dan ambang keberhasilan. Paket tidak mengklaim memiliki lampiran lain atau hasil uji peserta.

## Sumber asli

| Sumber | Cara penggunaan |
|---|---|
| DATAKARYA_Bukti_Uji_100_Baris.zip · 31 Des 2026, 08.43 WIB | [asli/awal](../asli/awal/) berisi semua 12 berkas |
| DATAKARYA_Bukti_Uji_Rekonsiliasi.zip · 31 Des 2026, 10.10 WIB | [asli/rekonsiliasi](../asli/rekonsiliasi/) berisi semua 21 berkas. Acuan utama karena meliputi uji menu, contoh nasi kotak dan pemeriksaan audit |
| DATAKARYA_v2_Operasional_Source.zip · 30 Des 2026, 22.30 WIB | Ketiga berkas aplikasi di datakarya_v2 identik dengan v2 dalam dua arsip. Panduan operasional yang memuat alamat proyek dan deployment dikecualikan |

Waktu di atas mengikuti metadata perubahan berkas tersimpan, bukan jam pelaksanaan tes. Kedua arsip uji memuat **kedua versi aplikasi**. Seluruh isi berkas dipertahankan byte demi byte tanpa metadata pembungkus ZIP. Kedua arsip berbagi sembilan berkas identik termasuk transaksi100.csv, hasil.csv, uji.cjs dan enam berkas aplikasi. Perbedaan pada tiga nama yang sama ada di BACA.txt, hasil-uji.txt dan alur.cjs. Arsip kedua menambah pemeriksaan entri audit pembatalan T1 serta sembilan berkas baru. Program tidak merekonstruksi dataset dari angka esai.

### SHA-256 sumber sebelum ekstraksi

```text
0d2a36b7d2eb733d8367a9f91dd1c0708d1bf32b1f1751ccf1c3f3a2327e0ad9  DATAKARYA_Pratinjau_Esai_GenBI.pdf
26621fdd8693d082df2262ac365be6873978566fc36c1fa03be9279cf47f2898  DATAKARYA_Bukti_Uji_100_Baris.zip
0ccfd9019a785ab24acf49367f1a315977183a9a17bdea81e72d8ff134abf321  DATAKARYA_Bukti_Uji_Rekonsiliasi.zip
ad6379438e19f1ef692886bbe434883fecfa4b3baf4772ad16a9d63ec453aa69  DATAKARYA_v2_Operasional_Source.zip
```

[Manifest](asli.sha256) mencakup 33 berkas asli. Jalankan `sha256sum -c dokumen/asli.sha256` dari akar repositori atau gunakan verifikasi.py. Nilai ini dibuat saat pemulihan untuk mendeteksi perubahan selanjutnya. Tidak tersedia tanda tangan independen dari waktu pengujian awal.

## Berkas yang dibuat saat pemulihan

- [Kunci jawaban](../ekstrak/kunci_jawaban.csv) menyalin ref, kasus dan perlu_diperiksa dari hasil.csv. Tidak ditemukan berkas kunci terpisah dalam dua arsip. Label berasal dari rancangan kasus dalam uji.cjs dan diperiksa kembali untuk setiap referensi.
- [verifikasi.py](../verifikasi.py) menjalankan alat asli, membandingkan byte, menghitung dua aturan templat lagi dengan Python dan membaca CSV nasi kotak secara mandiri.
- [tambahan.cjs](../rekonstruksi/tambahan.cjs) memanggil fungsi asli terhadap CSV yang dipulihkan, merekonstruksi skenario yang dijelaskan di naskah dan menambah uji izin tiruan.
- [ulang](../ulang/) menyimpan hasil eksekusi baru, termasuk dua log gabungan yang identik dengan log arsip. Semua dokumentasi di luar asli, workflow dan konfigurasi Git dibuat untuk paket ini.

Data uji bersifat sintetis. Identitas di alur.cjs memakai domain cadangan example.invalid. Nama usaha tiruan dan label kanal tidak mengacu pada akun pelanggan. Kode asli memuat nama izin OAuth, URL font dan pola alamat Sheets dinamis. Tidak ada akun atau file Drive yang disertakan atau diperlukan untuk pengujian.
