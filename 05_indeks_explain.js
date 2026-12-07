// 05_indeks_explain.js - Pembuatan Indeks & Evaluasi Kinerja explain("executionStats")
db = db.getSiblingDB("db_cafe");

// Hapus indeks non-_id terlebih dahulu agar pengujian "SEBELUM INDEKS" (COLLSCAN) selalu akurat
db.pelanggan.dropIndexes();
db.menu.dropIndexes();
db.karyawan.dropIndexes();
db.transaksi.dropIndexes();

// Fungsi bantu untuk membaca urutan tahap eksekusi (winningPlan)
function getPlanStages(stageObj) {
  if (!stageObj) return [];
  let stages = [stageObj.stage];
  if (stageObj.inputStage) {
    stages = stages.concat(getPlanStages(stageObj.inputStage));
  } else if (stageObj.inputStages) {
    stageObj.inputStages.forEach(s => {
      stages = stages.concat(getPlanStages(s));
    });
  }
  return stages;
}

// Fungsi bantu untuk menguji kueri 3 kali dan menghitung median waktu eksekusi
function benchmarkQuery(label, queryFn) {
  let times = [];
  let lastStats = null;
  let stages = "";

  for (let i = 0; i < 3; i++) {
    const exp = queryFn().explain("executionStats");
    lastStats = exp.executionStats;
    times.push(lastStats.executionTimeMillis);
    if (i === 0) {
      stages = getPlanStages(exp.queryPlanner.winningPlan).join(" -> ");
    }
  }

  times.sort((a, b) => a - b);
  const medianTime = times[1];

  print(`[${label}]`);
  print(`  Tahap Eksekusi    : ${stages}`);
  print(`  nReturned         : ${lastStats.nReturned}`);
  print(`  totalDocsExamined : ${lastStats.totalDocsExamined}`);
  print(`  totalKeysExamined : ${lastStats.totalKeysExamined}`);
  print(`  Waktu (3x uji)    : [${times.join(", ")}] ms -> Median: ${medianTime} ms\n`);
}

// ============================================================================
// TAHAP 1: PENGUJIAN SEBELUM PEMASANGAN INDEKS (COLLSCAN)
// ============================================================================
print("=================================================================");
print("1. HASIL EXPLAIN SEBELUM PEMASANGAN INDEKS (COLLSCAN)");
print("=================================================================\n");

benchmarkQuery("Query 1 - Riwayat Transaksi Pelanggan P01 (Sort Tanggal)", () =>
  db.transaksi.find({ idPelanggan: "P01" }).sort({ tglTransaksi: -1 })
);

benchmarkQuery("Query 2 - Pencarian Menu Berdasarkan Array Tag 'kopi'", () =>
  db.menu.find({ tag: "kopi" })
);

benchmarkQuery("Query 3 - Pencarian Kasir di Cabang Sanur (Nested Field)", () =>
  db.karyawan.find({ "cabang.namaCabang": "Cabang Sanur", jabatan: "Kasir" })
);

// ============================================================================
// TAHAP 2: PEMBUATAN INDEKS SESUAI RANCANGAN
// ============================================================================
print("=================================================================");
print("2. MEMASANG INDEKS (UNIQUE, ESR COMPOUND, MULTIKEY, NESTED & TEXT)");
print("=================================================================\n");

// Indeks 1: Unique Index pada kode bisnis utama
db.transaksi.createIndex({ noTransaksi: 1 }, { unique: true });
db.pelanggan.createIndex({ idPelanggan: 1 }, { unique: true });
db.menu.createIndex({ idMenu: 1 }, { unique: true });
db.karyawan.createIndex({ idKaryawan: 1 }, { unique: true });

// Indeks 2: Compound Index beraturan ESR (Equality: idPelanggan, Sort: tglTransaksi)
db.transaksi.createIndex({ idPelanggan: 1, tglTransaksi: -1 });

// Indeks 3: Multikey Index pada array tag di koleksi menu
db.menu.createIndex({ tag: 1 });

// Indeks 4: Nested Compound Index pada karyawan & Text Index pada namaMenu
db.karyawan.createIndex({ "cabang.namaCabang": 1, jabatan: 1 });
db.menu.createIndex({ namaMenu: "text" });

print("Daftar Indeks Aktif pada Koleksi transaksi:");
printjson(db.transaksi.getIndexes());

// ============================================================================
// TAHAP 3: PENGUJIAN SESUDAH PEMASANGAN INDEKS (IXSCAN)
// ============================================================================
print("\n=================================================================");
print("3. HASIL EXPLAIN SESUDAH PEMASANGAN INDEKS (IXSCAN)");
print("=================================================================\n");

benchmarkQuery("Query 1 - Riwayat Transaksi Pelanggan P01 (Sort Tanggal)", () =>
  db.transaksi.find({ idPelanggan: "P01" }).sort({ tglTransaksi: -1 })
);

benchmarkQuery("Query 2 - Pencarian Menu Berdasarkan Array Tag 'kopi'", () =>
  db.menu.find({ tag: "kopi" })
);

benchmarkQuery("Query 3 - Pencarian Kasir di Cabang Sanur (Nested Field)", () =>
  db.karyawan.find({ "cabang.namaCabang": "Cabang Sanur", jabatan: "Kasir" })
);

print("=== SELESAI EVALUASI INDEKS & EXPLAIN ===");