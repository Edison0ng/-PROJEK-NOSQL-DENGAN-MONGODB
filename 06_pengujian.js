// 06_pengujian.js - 15 Skenario Kasus Uji Otomatis (4 Negatif & 11 Positif)
db = db.getSiblingDB("db_cafe");

let totalLulus = 0;
let totalGagal = 0;

function catatHasil(kode, nama, kondisiLulus, detail) {
  if (kondisiLulus) {
    totalLulus++;
    print(`[LULUS] ${kode} - ${nama}`);
    if (detail) print(`        Keterangan: ${detail}`);
  } else {
    totalGagal++;
    print(`[GAGAL] ${kode} - ${nama}`);
    if (detail) print(`        Alasan    : ${detail}`);
  }
}

print("=================================================================");
print("PENGUJIAN SISTEM BASIS DATA MONGODB (db_cafe) - 15 TEST CASES");
print("=================================================================\n");

// ============================================================================
// BAGIAN A: 4 PENGUJIAN NEGATIF (Sistem Wajib Menolak Operasi Tidak Valid)
// ============================================================================

// TC-01 (Negatif - Validator Harga Menu negatif)
let tc01Ditolak = false;
try {
  db.menu.insertOne({
    idMenu: "TEST_ERR1",
    namaMenu: "Menu Harga Minus",
    namaKategori: "Minuman",
    harga: NumberInt(-10000),
    stok: NumberInt(5),
    tag: ["uji"]
  });
} catch (e) {
  tc01Ditolak = true;
}
catatHasil("TC-01", "Negatif - Validator Harga Menu (-10000)", tc01Ditolak, "Insert ditolak oleh $jsonSchema");

// TC-02 (Negatif - Validator Kategori Menu di luar enum)
let tc02Ditolak = false;
try {
  db.menu.insertOne({
    idMenu: "TEST_ERR2",
    namaMenu: "Gantungan Kunci Kafe",
    namaKategori: "Merchandise",
    harga: NumberInt(25000),
    stok: NumberInt(5),
    tag: ["uji"]
  });
} catch (e) {
  tc02Ditolak = true;
}
catatHasil("TC-02", "Negatif - Validator Kategori Menu ('Merchandise')", tc02Ditolak, "Insert ditolak karena di luar enum Makanan/Minuman");

// TC-03 (Negatif - Validator Transaksi tanpa item / array items kosong)
let tc03Ditolak = false;
try {
  db.transaksi.insertOne({
    noTransaksi: "TR_ERR3",
    tglTransaksi: new Date("2026-09-15T00:00:00Z"),
    idPelanggan: "P01",
    idKaryawan: "K01",
    items: []
  });
} catch (e) {
  tc03Ditolak = true;
}
catatHasil("TC-03", "Negatif - Validator Transaksi Array items Kosong", tc03Ditolak, "Insert ditolak karena minItems: 1");

// TC-04 (Negatif - Pelanggaran Unique Index pada noTransaksi)
let tc04Ditolak = false;
try {
  db.transaksi.insertOne({
    noTransaksi: "TR001",
    tglTransaksi: new Date("2026-09-15T00:00:00Z"),
    idPelanggan: "P01",
    idKaryawan: "K01",
    items: [
      { idMenu: "M01", namaMenu: "Americano", hargaSaatTransaksi: NumberInt(25000), jumlah: NumberInt(1) }
    ]
  });
} catch (e) {
  tc04Ditolak = true;
}
catatHasil("TC-04", "Negatif - Pelanggaran Unique Index (noTransaksi 'TR001')", tc04Ditolak, "Insert ditolak karena duplicate key error");

// ============================================================================
// BAGIAN B: 11 PENGUJIAN POSITIF (Keutuhan Data, CRUD, Indeks & Agregasi)
// ============================================================================

// TC-05 (Positif - Kuota Dokumen Seed terpenuhi)
const cPelanggan = db.pelanggan.countDocuments();
const cMenu = db.menu.countDocuments();
const cKaryawan = db.karyawan.countDocuments();
const cTransaksi = db.transaksi.countDocuments();
const tc05Lulus = cPelanggan >= 30 && cMenu >= 30 && cKaryawan >= 30 && cTransaksi >= 1000;
catatHasil(
  "TC-05",
  "Positif - Kuota Minimal Dokumen Terpenuhi",
  tc05Lulus,
  `pelanggan=${cPelanggan}, menu=${cMenu}, karyawan=${cKaryawan}, transaksi=${cTransaksi}`
);

// TC-06 (Positif - Keutuhan Data Transaksi Asli TR001 memuat 3 item)
const tr001 = db.transaksi.findOne({ noTransaksi: "TR001" });
const kodeItemsTr001 = tr001 ? tr001.items.map(i => i.idMenu).join(",") : "";
catatHasil(
  "TC-06",
  "Positif - Keutuhan Array items pada Data Asli TR001",
  tr001 !== null && tr001.items.length === 3 && kodeItemsTr001 === "M01,M02,M03",
  `Jumlah item=${tr001 ? tr001.items.length : 0} (${kodeItemsTr001})`
);

// TC-07 (Positif - Konsistensi Harga Historis Snapshot pada TR001 saat M03 naik jadi 29000)
const menuM03 = db.menu.findOne({ idMenu: "M03" });
const itemM03DiTr001 = tr001 ? tr001.items.find(i => i.idMenu === "M03") : null;
catatHasil(
  "TC-07",
  "Positif - Konsistensi Snapshot Harga Historis M03",
  menuM03 && menuM03.harga === 29000 && itemM03DiTr001 && itemM03DiTr001.hargaSaatTransaksi === 28000,
  `Harga master M03=${menuM03 ? menuM03.harga : "-"}, hargaSaatTransaksi di TR001=${itemM03DiTr001 ? itemM03DiTr001.hargaSaatTransaksi : "-"}`
);

// TC-08 (Positif - Akurasi Operator $inc pada stok M01)
const m01Awal = db.menu.findOne({ idMenu: "M01" }).stok;
db.menu.updateOne({ idMenu: "M01" }, { $inc: { stok: NumberInt(-3) } });
const m01SetelahKurang = db.menu.findOne({ idMenu: "M01" }).stok;
// Kembalikan stok ke nilai semula agar data tetap bersih
db.menu.updateOne({ idMenu: "M01" }, { $inc: { stok: NumberInt(3) } });
catatHasil(
  "TC-08",
  "Positif - Akurasi Pengurangan Stok Atomik ($inc)",
  m01SetelahKurang === m01Awal - 3,
  `Stok awal=${m01Awal}, setelah $inc(-3)=${m01SetelahKurang}`
);

// TC-09 (Positif - Pencegahan Duplikasi Array dengan $addToSet)
const panjangTagAwal = db.menu.findOne({ idMenu: "M01" }).tag.length;
db.menu.updateOne({ idMenu: "M01" }, { $addToSet: { tag: "kopi" } }); // tag 'kopi' sudah ada
const panjangTagAkhir = db.menu.findOne({ idMenu: "M01" }).tag.length;
catatHasil(
  "TC-09",
  "Positif - Pencegahan Duplikasi Elemen Array ($addToSet)",
  panjangTagAwal === panjangTagAkhir,
  `Panjang array tag tetap=${panjangTagAkhir}`
);

// TC-10 (Positif - Pembentukan Dokumen Baru melalui upsert: true)
db.menu.deleteOne({ idMenu: "M99_UJI" });
const resUpsert = db.menu.updateOne(
  { idMenu: "M99_UJI" },
  {
    $set: {
      namaMenu: "Menu Uji Upsert",
      namaKategori: "Minuman",
      harga: NumberInt(20000),
      stok: NumberInt(10),
      tag: ["uji"]
    }
  },
  { upsert: true }
);
db.menu.deleteOne({ idMenu: "M99_UJI" }); // Bersihkan dokumen uji
catatHasil(
  "TC-10",
  "Positif - Pembentukan Dokumen Baru via Upsert",
  resUpsert.upsertedCount === 1,
  `upsertedCount=${resUpsert.upsertedCount}`
);

// TC-11 (Positif - Penghapusan Menu Tanpa Transaksi M09 dengan deleteOne)
if (!db.menu.findOne({ idMenu: "M09" })) {
  db.menu.insertOne({
    idMenu: "M09",
    namaMenu: "Teh Tarik",
    namaKategori: "Minuman",
    harga: NumberInt(18000),
    stok: NumberInt(20),
    tag: ["teh", "susu"]
  });
}
const resDelM09 = db.menu.deleteOne({ idMenu: "M09" });
const cekM09SetelahHapus = db.menu.findOne({ idMenu: "M09" });
catatHasil(
  "TC-11",
  "Positif - Penghapusan Menu Pasif M09 (deleteOne)",
  resDelM09.deletedCount === 1 && cekM09SetelahHapus === null,
  `deletedCount=${resDelM09.deletedCount}, hasil findOne=${cekM09SetelahHapus}`
);

// TC-12 (Positif - Identifikasi Pelanggan Pasif P07 dan P08 via $lookup)
const hasilPasif = db.pelanggan.aggregate([
  { $match: { idPelanggan: { $in: ["P07", "P08"] } } },
  {
    $lookup: {
      from: "transaksi",
      localField: "idPelanggan",
      foreignField: "idPelanggan",
      as: "riwayat"
    }
  }
]).toArray();
const tc12Lulus = hasilPasif.length === 2 && hasilPasif.every(p => p.riwayat.length === 0);
catatHasil(
  "TC-12",
  "Positif - Identifikasi Pelanggan Pasif (P07 & P08)",
  tc12Lulus,
  `Jumlah pelanggan pasif terverifikasi=${hasilPasif.length} (riwayat transaksi=0)`
);

// TC-13 (Positif - Kebenaran Hasil Aggregation Pendapatan per Cabang)
const omzetCabang = db.transaksi.aggregate([
  { $unwind: "$items" },
  {
    $lookup: {
      from: "karyawan",
      localField: "idKaryawan",
      foreignField: "idKaryawan",
      as: "kry"
    }
  },
  { $unwind: "$kry" },
  {
    $group: {
      _id: "$kry.cabang.namaCabang",
      totalPendapatan: { $sum: { $multiply: ["$items.hargaSaatTransaksi", "$items.jumlah"] } }
    }
  }
]).toArray();
const tc13Lulus = omzetCabang.length === 5 && omzetCabang.every(c => c.totalPendapatan > 0);
catatHasil(
  "TC-13",
  "Positif - Kebenaran Output Aggregation Pendapatan 5 Cabang",
  tc13Lulus,
  `Total cabang=${omzetCabang.length}, semua omzet > 0`
);

// TC-14 (Positif - Pembuktian Penggunaan Indeks IXSCAN pada Query idPelanggan)
const expP01 = db.transaksi.find({ idPelanggan: "P01" }).explain("executionStats");
const planStr = JSON.stringify(expP01.queryPlanner.winningPlan);
catatHasil(
  "TC-14",
  "Positif - Pembuktian Tahap Eksekusi IXSCAN",
  planStr.includes("IXSCAN"),
  `Menggunakan Index Scan (IXSCAN) pada query idPelanggan: 'P01'`
);

// TC-15 (Positif - Ketahanan Validator $jsonSchema setelah perintah deleteMany)
db.menu.deleteMany({ idMenu: "KODE_TIDAK_ADA" });
const infoMenu = db.getCollectionInfos({ name: "menu" })[0];
const validatorTetapAda = infoMenu && infoMenu.options && infoMenu.options.validator && infoMenu.options.validator.$jsonSchema !== undefined;
catatHasil(
  "TC-15",
  "Positif - Ketahanan Validator $jsonSchema Pasca deleteMany",
  validatorTetapAda,
  "Aturan $jsonSchema pada koleksi menu tetap aktif"
);

print("\n=================================================================");
print(`RINGKASAN HASIL PENGUJIAN: ${totalLulus} LULUS | ${totalGagal} GAGAL (TOTAL 15 TC)`);
print("=================================================================");