// 01_schema.js - Pembuatan Koleksi, Validator $jsonSchema, dan Uji Penolakan Data
db = db.getSiblingDB("db_cafe");

// Bersihkan koleksi lama jika sudah pernah ada agar skrip bisa dijalankan dari nol
db.pelanggan.drop();
db.menu.drop();
db.karyawan.drop();
db.transaksi.drop();

// 1. Buat koleksi pelanggan
db.createCollection("pelanggan");

// 2. Buat koleksi menu dengan validator $jsonSchema (strict & error)
db.createCollection("menu", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["idMenu", "namaMenu", "namaKategori", "harga", "stok", "tag"],
      properties: {
        idMenu: { bsonType: "string" },
        namaMenu: { bsonType: "string" },
        namaKategori: { enum: ["Makanan", "Minuman"] },
        harga: { bsonType: "int", minimum: 1000 },
        stok: { bsonType: "int", minimum: 0 },
        tag: {
          bsonType: "array",
          items: { bsonType: "string" }
        }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
});

// 3. Buat koleksi karyawan dengan validator $jsonSchema (termasuk objek embedded cabang)
db.createCollection("karyawan", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["idKaryawan", "namaKaryawan", "jabatan", "cabang"],
      properties: {
        idKaryawan: { bsonType: "string" },
        namaKaryawan: { bsonType: "string" },
        jabatan: { enum: ["Kasir", "Barista"] },
        cabang: {
          bsonType: "object",
          required: ["idCabang", "namaCabang", "alamatCabang"],
          properties: {
            idCabang: { bsonType: "string" },
            namaCabang: { bsonType: "string" },
            alamatCabang: { bsonType: "string" }
          }
        }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
});

// 4. Buat koleksi transaksi dengan validator $jsonSchema (termasuk array embedded items)
db.createCollection("transaksi", {
  validator: {
    $jsonSchema: {
      bsonType: "object",
      required: ["noTransaksi", "tglTransaksi", "idPelanggan", "idKaryawan", "items"],
      properties: {
        noTransaksi: { bsonType: "string" },
        tglTransaksi: { bsonType: "date" },
        idPelanggan: { bsonType: "string" },
        idKaryawan: { bsonType: "string" },
        items: {
          bsonType: "array",
          minItems: 1,
          items: {
            bsonType: "object",
            required: ["idMenu", "namaMenu", "hargaSaatTransaksi", "jumlah"],
            properties: {
              idMenu: { bsonType: "string" },
              namaMenu: { bsonType: "string" },
              hargaSaatTransaksi: { bsonType: "int", minimum: 1000 },
              jumlah: { bsonType: "int", minimum: 1 }
            }
          }
        }
      }
    }
  },
  validationLevel: "strict",
  validationAction: "error"
});

print("=== VALIDATOR $jsonSchema BERHASIL DIPASANG PADA 3 KOLEKSI ===");

// =========================================================================
// BUKTI 4 PERCOBAAN INPUT DATA TIDAK VALID (HARUS DITOLAK / ERROR)
// =========================================================================

// Percobaan 1: Harga menu bernilai negatif (-5000)
try {
  db.menu.insertOne({
    idMenu: "ERR01",
    namaMenu: "Kopi Error",
    namaKategori: "Minuman",
    harga: NumberInt(-5000),
    stok: NumberInt(10),
    tag: ["kopi"]
  });
} catch (e) {
  print("[Uji 1 Berhasil Ditolak - Harga Negatif]: " + e.message);
}

// Percobaan 2: Kategori menu di luar enum ("Merchandise")
try {
  db.menu.insertOne({
    idMenu: "ERR02",
    namaMenu: "Tumbler Kafe",
    namaKategori: "Merchandise",
    harga: NumberInt(50000),
    stok: NumberInt(5),
    tag: ["souvenir"]
  });
} catch (e) {
  print("[Uji 2 Berhasil Ditolak - Kategori Salah]: " + e.message);
}

// Percobaan 3: Jabatan karyawan tidak sesuai enum ("Satpam")
try {
  db.karyawan.insertOne({
    idKaryawan: "ERR03",
    namaKaryawan: "Budi Error",
    jabatan: "Satpam",
    cabang: { idCabang: "C01", namaCabang: "Cabang Sanur", alamatCabang: "Jl. Danau Tamblingan" }
  });
} catch (e) {
  print("[Uji 3 Berhasil Ditolak - Jabatan Salah]: " + e.message);
}

// Percobaan 4: Transaksi dengan array items kosong ([])
try {
  db.transaksi.insertOne({
    noTransaksi: "ERR04",
    tglTransaksi: new Date("2026-09-01"),
    idPelanggan: "P01",
    idKaryawan: "K01",
    items: []
  });
} catch (e) {
  print("[Uji 4 Berhasil Ditolak - Items Kosong]: " + e.message);
}