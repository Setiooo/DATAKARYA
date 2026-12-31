# Catatan uji dan koreksi esai

**Tanggal pemeriksaan 31 Desember 2026** · Python 3.12.16 · Node.js 24.24.0 · Linux · tanpa pustaka tambahan.

## 1. Koreksi di bawah Tabel 2

| Jenis baris | Esai | Dua CSV asli dan hasil generator | Asal jumlah |
|---|---:|---:|---|
| SALE | 45 | 50 | 40 penjualan awal + 10 salinan penjualan |
| PAYMENT | 50 | 45 | 40 pembayaran awal + 5 salinan pembayaran |
| FEE | 5 | 5 | 5 potongan masing-masing Rp1.000 |
| Total | 100 | 100 | 40 referensi |

**Usulan kalimat pengganti**

> Berkas uji memuat 50 baris penjualan, 45 baris pembayaran, dan 5 baris biaya layanan. Seratus baris tersebut mewakili 40 referensi pesanan. Sebanyak 23 referensi memerlukan pemeriksaan.

Lihat [hitungan ulang](../ulang/komposisi_vs_esai.csv) dan [generator](../asli/rekonsiliasi/uji.cjs). Naskah dan data sumber tidak diubah.

## 2. Cara membaca data dan kunci

Setiap baris mencatat id, date, channel, type, reference, amount dan note. Nominal dalam rupiah bulat. Seluruh transaksi utama bertanggal 3 Desember 2026. Identitas impor menggabungkan kanal dan id. Beberapa baris dengan ID berbeda dapat merepresentasikan pesanan yang sama. Penilaian dilakukan **per reference**. Angka 1 berarti perlu ditinjau, 0 berarti sah menurut skenario.

| Referensi | Rancangan dalam uji.cjs | Kunci | Versi 2 | Versi 2.1 |
|---|---|---:|---|---|
| K01–K05 | Penjualan disalin ke kanal lain | 1 | 5 tepat | 5 tepat |
| K06–K10 | Penjualan dan pembayaran disalin | 1 | 5 luput | 5 tepat |
| K11–K15 | Pembayaran neto dan FEE terpisah | 1 | 5 tepat | 5 tepat |
| K16–K19 | Referensi pembayaran ditukar, nilai sama | 1 | 4 luput | 4 luput |
| K20–K23 | Referensi pembayaran ditukar, nilai berbeda | 1 | 4 tepat | 4 tepat |
| K24–K27 | Penjualan sah dengan tanggal dan harga sama lintas kanal | 0 | 4 tepat lolos | 4 alarm palsu |
| K28–K40 | Pesanan sah lain | 0 | 13 tepat lolos | 13 tepat lolos |

K16/K17 dan K18/K19 hanya dapat diketahui tertukar dari rancangan generator. Nominal seimbang tidak membuktikan pembayaran masuk ke pesanan yang benar. Kunci pada berkas ini berasal dari pembuat skenario. Kunci untuk rencana latihan pengguna A/B di halaman 12 tidak ditemukan dalam arsip uji.

Versi 2 membandingkan jumlah SALE dan PAYMENT per referensi. Versi 2.1 menambahkan tanda bila ada lebih dari satu SALE pada satu referensi, atau tanggal dan nilai SALE sama di kanal berbeda. Perubahan terdapat di Index.html, khususnya reviewCandidates, summary dan tampilan rekonsiliasi. Code.gs dan appsscript.json identik. FEE masuk biaya dan tidak menambah jumlah pembayaran. Templat dasar dan tambahan merupakan perhitungan JavaScript terpisah yang diperiksa lagi dengan Python. Tidak ada berkas lembar kerja asli dalam arsip.

## 3. Angka yang dapat diperiksa

- Versi 2 menangkap 14 dari 23 masalah (60,87%). Semua 14 peringatan tepat dalam skenario ini.
- Versi 2.1 menandai 23/40 referensi (57,5%). Presisi 19/23 peringatan dan sensitivitas 19/23 masalah sama-sama 82,61%. Tingkat alarm palsu 4/17 referensi sah atau 23,53%. Kedua angka 23 kebetulan sama tetapi anggotanya berbeda.
- TP berarti tepat ditandai, FN luput, FP alarm palsu dan TN tepat lolos. [Metrik](../ulang/metrik.csv) memakai urutan TP, FN, FP, TN seperti tabel esai. [Log sumber](../asli/rekonsiliasi/hasil-uji.txt) memakai TN, FP, FN, TP. Indeks 3, 4, 5, 6 berturut-turut merujuk templat dasar, v2, v21, templat tambahan.
- Omzet acuan Rp1.616.000 mengikuti satu penjualan yang dimaksud generator per referensi. Salinan K01–K10 senilai Rp255.000 membuat kedua versi mencatat Rp1.871.000. Total PAYMENT Rp1.751.000 dan FEE Rp5.000. Mengambil penjualan pertama hanya berlaku untuk data buatan ini. Peringatan tidak mengubah omzet.
- Pada K06, dua SALE Rp26.000 dan dua PAYMENT Rp26.000 menghasilkan Rp52.000 di kedua sisi. Selisih nol membuat versi 2 menerima pasangan tersebut. Versi 2.1 menandainya sesuai Gambar 14. [Lihat detail](../ulang/per_referensi.csv).

## 4. Empat contoh dan Gambar 12–13

K01 contoh nasi kotak adalah pesanan Rp100.000 dalam berkas terpisah. K01 set 100 baris memakai nilai dasar Rp21.000. Jangan menggabungkan keduanya.

| Kasus | Yang berhasil dipulihkan | Hasil pengujian lokal baru |
|---|---|---|
| 1. Pelunasan penuh | [CSV nasi kotak asli](../asli/rekonsiliasi/contoh_nasi_kotak.csv) | Penjualan dan pembayaran masing-masing Rp100.000. Harga pokok Rp60.000, laba Rp40.000. Python juga membaca ulang CSV ini. |
| 2. Pencairan neto, Gambar 12 | Angka di esai. CSV persis untuk kasus ini tidak ditemukan | Rekonstruksi mengubah PAYMENT ke Rp98.000. Selisih Rp2.000. Tanpa entri FEE, laba tetap Rp40.000. Menambah FEE Rp2.000 menghasilkan laba Rp38.000. |
| 3. Salinan lintas kanal | Kode dan log asli uji.cjs | Dua SALE Rp100.000 dan satu PAYMENT Rp100.000. Omzet menjadi Rp200.000. |
| 4. Kode dipakai bersama | Kode dan log asli uji.cjs | SALE Rp100.000 dan Rp50.000 pada POS, satu PAYMENT Rp150.000. Versi 2 menerima, versi 2.1 menandai. |

Kasus 2 menguji akibat memasukkan pencairan neto ke PAYMENT. Angka potongan bersifat ilustratif. Pada kasus 3 dan 4 skrip asli tidak menyertakan harga pokok. Angka laba pada keluaran teknis kedua kasus tidak mewakili margin usaha.

**Gambar 13** memperlihatkan formulir izin. Arsip tidak memuat log pengujian khusus formulir ini. Pada kedua versi, uji tambahan memanggil saveConsent dan revokeConsent dengan penyimpanan tiruan. Penerima kosong ditolak, catatan berubah dari ACTIVE ke REVOKED dan dua tindakan tercatat pada audit. Ini menguji fungsi pencatatan lokal saja. Tampilan browser, otorisasi pihak ketiga dan pencabutan akses atas salinan data yang sudah beredar tidak diuji. [Hasil tambahan](../ulang/kasus_dan_izin.json).

## 5. Uji batas dan pemulihan

[Uji menu](../asli/rekonsiliasi/menu.cjs) menggunakan tiga CSV terpisah, masing-masing 120 baris untuk 60 pesanan sah bernilai Rp26.000 pada tanggal sama. Semua pembayaran melalui QRIS. Banyaknya alarm palsu dihitung per referensi.

| Penjualan POS / Marketplace | Versi 2.1 | Templat tambahan |
|---|---:|---:|
| 60 / 0 | 0 | 0 |
| 59 / 1 | 60 | 60 |
| 30 / 30 | 60 | 60 |

[Alur asli](../asli/rekonsiliasi/alur.cjs) memakai dua identitas tiruan dan meniru penyimpanan di memori. Pada kedua versi, 100 baris ditambahkan, 100 baris identik dilewati dan konflik ID ditolak. T1 berstatus VOID, tetap ada pada akun pertama dan tercatat dalam audit. Sebanyak 99 baris aktif dimasukkan ke akun kedua. Impor CSV ulang melewati 99 baris. Struktur paspor dan ekspor ditiru di skrip. Uji ini tidak memulihkan seluruh riwayat akun.

## 6. Batas kesimpulan

Hasil mengukur aturan pada data yang sengaja disusun. Tidak ada pengukuran akurasi lapangan, waktu kerja, penghematan, kesiapan usaha, pembayaran aktual, atau hasil peserta. Versi 2 adalah kode acuan. Versi 2.1 merupakan revisi lokal. Status deployment saat ini tidak diverifikasi. Versi 3 masih rancangan. Belum ada uji isolasi dua akun Google nyata, penyimpanan Drive permanen, ketahanan audit terhadap penyuntingan langsung, atau uji keluar pengguna. Pengulangan lokal menguji fungsi aplikasi yang diambil dari sumber, tanpa menjalankan antarmuka lengkap.
