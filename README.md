# Projek NoSQL Sistem Kafe (MongoDB)

Final Project Basis Data Lanjut, Kelompok 5
Program Studi Informatika, Fakultas Matematika dan Ilmu Pengetahuan Alam, Universitas Udayana

## 1. Deskripsi Proyek

Repositori ini memuat implementasi basis data NoSQL berbasis **MongoDB** untuk studi kasus sistem kafe dengan nama basis data `db_cafe`. Proyek ini merupakan migrasi rancangan basis data relasional (SQL) ke model dokumen, yang mencakup pembuatan koleksi dengan validasi skema, pengisian data, operasi CRUD, aggregation pipeline, pengindeksan beserta evaluasi `explain()`, dan pengujian otomatis.

## 2. Anggota Kelompok

| Nama Anggota | NIM | Tugas / Peran Utama | File / Bagian Dikerjakan |
|---|---|---|---|
| I Wayan Karuna Putra | 2408561091 | Ketua dan Koordinator | `README.md`, laporan gabungan, Bab I, Bab V, dan Bab VI |
| Satrio Palupi | 2408561138 | Perancang Data | Bab II, `01_schema.js` |
| I Komang Vayu Ramiswara | 2408561022 | Pengembang Data dan Query | `02_seed.js`, `03_crud.js`, `04_aggregation.js`, Bab III |
| Joyrich Immanuel Lantang | 2408561046 | Penguji dan Evaluator | `05_indeks_explain.js`, `06_pengujian.js`, Bab IV, folder `dump/` |

## 3. Struktur Repositori

```
projek-nosql-cafe/
├── README.md               Dokumentasi proyek
├── .gitignore
├── 01_schema.js            Pembuatan koleksi, validator $jsonSchema, dan uji penolakan data
├── 02_seed.js              Pengisian data awal (data asli SQL dan data sintetis)
├── 03_crud.js              Operasi CRUD (Create, Read, Update, Delete)
├── 04_aggregation.js       Enam aggregation pipeline analitik bisnis
├── 05_indeks_explain.js    Pembuatan indeks dan evaluasi kinerja explain("executionStats")
├── 06_pengujian.js         Lima belas skenario kasus uji otomatis
├── dump/
│   └── db_cafe/            Hasil mongodump (.bson dan .metadata.json)
└── laporan/                Laporan gabungan beserta gambar pendukung
```

## 4. Rancangan Koleksi

Basis data `db_cafe` terdiri atas empat koleksi.

| Koleksi | Keterangan | Pemodelan |
|---|---|---|
| `pelanggan` | Data pelanggan dan poin loyalitas | Dokumen datar |
| `menu` | Katalog menu (kategori Makanan atau Minuman), harga, stok, dan tag | Memuat array `tag` |
| `karyawan` | Data karyawan (jabatan Kasir atau Barista) | Objek cabang disematkan (*embedded*) |
| `transaksi` | Nota penjualan | Array `items` disematkan beserta harga saat transaksi (*snapshot*) |

Validasi skema memakai `$jsonSchema` dengan `validationLevel: "strict"` dan `validationAction: "error"`.

## 5. Prasyarat

- MongoDB Server (dump dibuat dengan versi 8.0.x)
- MongoDB Shell (`mongosh`)
- MongoDB Database Tools (`mongodump` dan `mongorestore`), apabila ingin memakai dump

## 6. Cara Menjalankan

Terdapat dua cara untuk menyiapkan basis data.

### Cara A: Menjalankan skrip secara berurutan

Jalankan seluruh skrip dari direktori utama repositori sesuai urutan nomor.

```bash
mongosh --file 01_schema.js
mongosh --file 02_seed.js
mongosh --file 03_crud.js
mongosh --file 04_aggregation.js
mongosh --file 05_indeks_explain.js
mongosh --file 06_pengujian.js
```

Catatan:
- `01_schema.js` dan `02_seed.js` wajib dijalankan terlebih dahulu karena skrip lain bergantung pada koleksi dan data yang dibuat keduanya.
- `02_seed.js` memakai generator acak berbenih tetap (*fixed seed*) sehingga data sintetis selalu sama pada setiap eksekusi.
- `03_crud.js` dirancang agar aman dijalankan berulang kali.

### Cara B: Memulihkan dari dump

```bash
mongorestore --db db_cafe dump/db_cafe
```

## 7. Ringkasan Isi Skrip

| Skrip | Isi Utama |
|---|---|
| `01_schema.js` | Pembuatan empat koleksi, validator `$jsonSchema`, serta empat percobaan input tidak valid yang harus ditolak |
| `02_seed.js` | Data asli dari SQL ditambah data sintetis (50 pelanggan, 35 menu, dan 5.000 transaksi) |
| `03_crud.js` | 15 operasi CRUD (3 Create, 6 Read, 4 Update, 2 Delete) |
| `04_aggregation.js` | Enam pipeline: pendapatan per cabang, lima menu terlaris, sepuluh pelanggan dengan belanja tertinggi, performa kategori dan tag, produktivitas karyawan, serta tren pendapatan bulanan |
| `05_indeks_explain.js` | Perbandingan `COLLSCAN` sebelum indeks dan `IXSCAN` sesudah indeks pada tiga query, dengan median tiga kali uji |
| `06_pengujian.js` | 15 kasus uji (4 negatif dan 11 positif) beserta rekap lulus dan gagal |

## 8. Pembagian Kontribusi

Rincian kontribusi setiap anggota dicatat pada Tabel L.1 (Log Kontribusi Anggota Kelompok 5) di dalam laporan dan dapat diverifikasi melalui riwayat commit repositori ini.
