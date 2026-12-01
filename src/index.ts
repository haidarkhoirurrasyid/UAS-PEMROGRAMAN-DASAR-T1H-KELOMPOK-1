import * as readline from "readline/promises";

// =====================================================
//  APLIKASI KASIR BRAVE COFFEE
// =====================================================

// ===== Tipe data =====
interface Menu {
    idMenu: number;       // identitas produk
    kodeMenu: string;     // kode menu (M001, F001, ...)
    namaProduk: string;   // nama produk
    kategori: string;     // "Minuman" atau "Makanan"
    harga: number;        // harga produk
}

interface ItemPesanan {
    idMenu: number;
    namaProduk: string;
    harga: number;
    jumlah: number;       // jumlah pesanan
    subtotal: number;     // harga * jumlah
}

interface Transaksi {
    daftarPesanan: ItemPesanan[];
    totalHarga: number;
    uangBayar: number;
    kembalian: number;
}

// ===== Array penyimpanan data =====
const daftarMenu: Menu[] = [
    { idMenu: 1, kodeMenu: "D001", namaProduk: "Kopi Susu Gula Aren", kategori: "Minuman", harga: 18000 },
    { idMenu: 2, kodeMenu: "D002", namaProduk: "Americano", kategori: "Minuman", harga: 15000 },
    { idMenu: 3, kodeMenu: "D003", namaProduk: "Matcha Latte", kategori: "Minuman", harga: 20000 },
    { idMenu: 4, kodeMenu: "F001", namaProduk: "Croissant", kategori: "Makanan", harga: 15000 },
    { idMenu: 5, kodeMenu: "F002", namaProduk: "Brownies", kategori: "Makanan", harga: 12000 },
    { idMenu: 6, kodeMenu: "F003", namaProduk: "French Fries", kategori: "Makanan", harga: 15000 },
];

let daftarPesanan: ItemPesanan[] = [];
const riwayatTransaksi: Transaksi[] = [];
let idBerikutnya = 7; // id untuk menu baru

const KATEGORI: string[] = ["Minuman", "Makanan"];

// ===== Logika pemilihan & pemisahan menu berdasarkan kategori =====
// Kategori dibaca dari data menu (bukan rentang id) supaya menu baru hasil CRUD tetap terkelompok
function tentukanKategori(idMenu: number): string {
    const menu = daftarMenu.find((m) => m.idMenu === idMenu);
    if (menu) {
        return menu.kategori;
    } else {
        return "Tidak diketahui";
    }
}

// Mengambil menu per kategori (selalu terbaru setelah tambah / ubah / hapus)
function menuPerKategori(kategori: string): Menu[] {
    return daftarMenu.filter((m) => m.kategori === kategori);
}

// Memilih menu dari daftar yang tersedia sesuai kategorinya
function pilihMenu(idMenu: number): Menu | undefined {
    const kategori = tentukanKategori(idMenu);

    switch (kategori) {
        case "Minuman":
            return menuPerKategori("Minuman").find((m) => m.idMenu === idMenu);
        case "Makanan":
            return menuPerKategori("Makanan").find((m) => m.idMenu === idMenu);
        default:
            return undefined; // id tidak ada di daftar menu
    }
}

// =====================================================
//  FUNGSI BANTU: format & input
// =====================================================
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const tanya = (pertanyaan: string): Promise<string> => rl.question(pertanyaan);

// Format angka -> "Rp18.000"
function rupiah(n: number): string {
    return "Rp" + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Meminta bilangan bulat dalam rentang [min, max] sampai valid
async function inputAngka(pesan: string, min: number, max: number = Number.MAX_SAFE_INTEGER): Promise<number> {
    while (true) {
        const teks = (await tanya(pesan)).trim();
        const n = Number(teks);
        if (teks !== "" && Number.isInteger(n) && n >= min && n <= max) {
            return n;
        }
        console.log(max === Number.MAX_SAFE_INTEGER
            ? `Masukkan bilangan bulat minimal ${min}.`
            : `Masukkan bilangan bulat antara ${min} dan ${max}.`);
    }
}

// Meminta teks yang tidak boleh kosong
async function inputTeks(pesan: string): Promise<string> {
    while (true) {
        const teks = (await tanya(pesan)).trim();
        if (teks.length > 0) return teks;
        console.log("Input tidak boleh kosong.");
    }
}

// Pertanyaan 1. Ya / 2. Tidak
async function tanyaYaTidak(pertanyaan: string): Promise<boolean> {
    console.log(pertanyaan);
    console.log("1. Ya");
    console.log("2. Tidak");
    const jawab = await inputAngka("Pilih (1/2): ", 1, 2);
    return jawab === 1;
}

// Memilih kategori memakai switch
async function pilihKategori(): Promise<string> {
    console.log("1. Minuman");
    console.log("2. Makanan");
    const pilihan = await inputAngka("Pilih kategori (1/2): ", 1, 2);
    switch (pilihan) {
        case 1:
            return "Minuman";
        case 2:
        default:
            return "Makanan";
    }
}

// Membuat kode menu otomatis: M001, M002, ... / F001, F002, ...
function buatKode(kategori: string): string {
    const awalan = kategori === "Minuman" ? "D" : "F";
    let terbesar = 0;
    for (const m of daftarMenu) {
        if (m.kodeMenu.startsWith(awalan)) {
            const n = Number(m.kodeMenu.slice(1));
            if (n > terbesar) terbesar = n;
        }
    }
    return awalan + String(terbesar + 1).padStart(3, "0");
}

// =====================================================
//  MENU: READ & SEARCH
// =====================================================

// READ - tampilkan menu dikelompokkan per kategori (nested loop)
function tampilkanMenu(daftar: Menu[], judul: string): void {
    console.log(`\n=== ${judul} ===`);
    if (daftar.length === 0) {
        console.log("(tidak ada data)");
        return;
    }
    for (const kategori of KATEGORI) {
        const isi = daftar.filter((m) => m.kategori === kategori);
        if (isi.length > 0) {
            console.log(`-- ${kategori.toUpperCase()} --`);
            for (const m of isi) {
                console.log(
                    `${String(m.idMenu).padEnd(4)}${m.kodeMenu.padEnd(7)}${m.namaProduk.padEnd(24)}${rupiah(m.harga).padStart(10)}`
                );
            }
        }
    }
}

// SEARCH - cari berdasarkan nama/kode (tidak peka huruf besar-kecil)
function cariNamaAtauKode(kataKunci: string): Menu[] {
    const k = kataKunci.toLowerCase();
    return daftarMenu.filter(
        (m) => m.namaProduk.toLowerCase().includes(k) || m.kodeMenu.toLowerCase().includes(k)
    );
}

// SEARCH - submenu pencarian (switch)
async function menuCari(): Promise<void> {
    console.log("\n--- CARI MENU ---");
    console.log("1. Berdasarkan nama / kode");
    console.log("2. Berdasarkan kategori");
    console.log("3. Berdasarkan rentang harga");
    console.log("0. Batal");
    const pilihan = await inputAngka("Pilih: ", 0, 3);

    switch (pilihan) {
        case 1: {
            const kata = await inputTeks("Kata kunci: ");
            tampilkanMenu(cariNamaAtauKode(kata), `HASIL PENCARIAN "${kata}"`);
            break;
        }
        case 2: {
            const kategori = await pilihKategori();
            tampilkanMenu(daftarMenu.filter((m) => m.kategori === kategori), `MENU ${kategori.toUpperCase()}`);
            break;
        }
        case 3: {
            const hargaMin = await inputAngka("Harga minimum: ", 0);
            const hargaMax = await inputAngka("Harga maksimum: ", hargaMin);
            const hasil = daftarMenu.filter((m) => m.harga >= hargaMin && m.harga <= hargaMax);
            tampilkanMenu(hasil, `MENU ${rupiah(hargaMin)} - ${rupiah(hargaMax)}`);
            break;
        }
        default:
            console.log("Pencarian dibatalkan.");
    }
}

// =====================================================
//  MENU: CREATE, UPDATE, DELETE
// =====================================================

// CREATE
async function tambahMenu(): Promise<void> {
    console.log("\n--- TAMBAH MENU ---");
    const nama = await inputTeks("Nama produk: ");

    // validasi: nama tidak boleh kembar
    if (daftarMenu.some((m) => m.namaProduk.toLowerCase() === nama.toLowerCase())) {
        console.log("Menu dengan nama tersebut sudah ada.");
        return;
    }

    const kategori = await pilihKategori();
    const harga = await inputAngka("Harga: ", 1);

    const menuBaru: Menu = {
        idMenu: idBerikutnya++,
        kodeMenu: buatKode(kategori),
        namaProduk: nama,
        kategori,
        harga,
    };
    daftarMenu.push(menuBaru);
    console.log(`Menu ditambahkan: ${menuBaru.kodeMenu} - ${menuBaru.namaProduk} (${rupiah(menuBaru.harga)})`);
}

// UPDATE
async function ubahMenu(): Promise<void> {
    tampilkanMenu(daftarMenu, "UBAH MENU");
    const id = await inputAngka("Masukkan id menu yang diubah (0 = batal): ", 0);
    if (id === 0) return;

    const menu = daftarMenu.find((m) => m.idMenu === id);
    if (!menu) {
        console.log("Menu tidak ditemukan.");
        return;
    }

    console.log(`\nMengubah: ${menu.namaProduk}`);
    console.log("1. Nama produk");
    console.log("2. Kategori");
    console.log("3. Harga");
    const bagian = await inputAngka("Pilih bagian yang diubah (1-3): ", 1, 3);

    switch (bagian) {
        case 1:
            menu.namaProduk = await inputTeks("Nama baru: ");
            break;
        case 2: {
            const kategoriBaru = await pilihKategori();
            if (kategoriBaru !== menu.kategori) {
                menu.kategori = kategoriBaru;
                menu.kodeMenu = buatKode(kategoriBaru);
            }
            break;
        }
        case 3:
            menu.harga = await inputAngka("Harga baru: ", 1);
            break;
    }

    // sinkronkan item pesanan yang memakai menu ini
    for (const item of daftarPesanan) {
        if (item.idMenu === menu.idMenu) {
            item.namaProduk = menu.namaProduk;
            item.harga = menu.harga;
            item.subtotal = item.harga * item.jumlah;
        }
    }
    console.log("Menu berhasil diubah.");
}

// DELETE
async function hapusMenu(): Promise<void> {
    tampilkanMenu(daftarMenu, "HAPUS MENU");
    const id = await inputAngka("Masukkan id menu yang dihapus (0 = batal): ", 0);
    if (id === 0) return;

    const indeks = daftarMenu.findIndex((m) => m.idMenu === id);
    if (indeks === -1) {
        console.log("Menu tidak ditemukan.");
        return;
    }

    const menu = daftarMenu[indeks];
    if (menu === undefined) {
        console.log("Menu tidak ditemukan.");
        return;
    }
    if (await tanyaYaTidak(`Yakin hapus "${menu.namaProduk}"?`)) {
        daftarMenu.splice(indeks, 1);
        // hapus juga dari pesanan yang sedang berjalan
        daftarPesanan = daftarPesanan.filter((p) => p.idMenu !== id);
        console.log("Menu berhasil dihapus.");
    } else {
        console.log("Penghapusan dibatalkan.");
    }
}

// Submenu kelola menu (switch di dalam loop)
async function menuKelolaMenu(): Promise<void> {
    let kembali = false;
    while (!kembali) {
        console.log("\n===== KELOLA MENU =====");
        console.log("1. Lihat semua menu   (Read)");
        console.log("2. Tambah menu        (Create)");
        console.log("3. Ubah menu          (Update)");
        console.log("4. Hapus menu         (Delete)");
        console.log("5. Cari menu          (Search)");
        console.log("0. Kembali");
        const pilihan = await inputAngka("Pilih: ", 0, 5);

        switch (pilihan) {
            case 1: tampilkanMenu(daftarMenu, "DAFTAR MENU"); break;
            case 2: await tambahMenu(); break;
            case 3: await ubahMenu(); break;
            case 4: await hapusMenu(); break;
            case 5: await menuCari(); break;
            case 0: kembali = true; break;
        }
    }
}

// =====================================================
//  PESANAN: CREATE, READ, UPDATE, DELETE
// =====================================================

function hitungTotalHarga(items: ItemPesanan[]): number {
    let total = 0;
    for (const p of items) {
        total += p.subtotal;
    }
    return total;
}

// Tabel item: dipakai untuk lihat pesanan, struk, dan riwayat
function cetakTabelPesanan(items: ItemPesanan[]): void {
    console.log(
        `${"No".padEnd(4)}${"Item".padEnd(24)}${"Harga".padStart(10)}${"Qty".padStart(5)}${"Subtotal".padStart(12)}`
    );
    console.log("-".repeat(55));
    items.forEach((p, i) => {
        console.log(
            `${String(i + 1).padEnd(4)}${p.namaProduk.padEnd(24)}${rupiah(p.harga).padStart(10)}${String(p.jumlah).padStart(5)}${rupiah(p.subtotal).padStart(12)}`
        );
    });
    console.log("-".repeat(55));
}

// CREATE - tambah ke pesanan (jika sudah ada, jumlahnya ditambah)
function tambahPesanan(idMenu: number, jumlah: number): void {
    const menu = pilihMenu(idMenu);
    if (!menu) {
        console.log(`Menu dengan id ${idMenu} tidak tersedia.`);
        return;
    }
    if (jumlah <= 0) {
        console.log("Jumlah pesanan harus lebih dari 0.");
        return;
    }

    // Jika produk sudah ada di pesanan, tambahkan jumlahnya
    const ada = daftarPesanan.find((p) => p.idMenu === idMenu);
    if (ada) {
        ada.jumlah += jumlah;
        ada.subtotal = ada.harga * ada.jumlah;
    } else {
        daftarPesanan.push({
            idMenu: menu.idMenu,
            namaProduk: menu.namaProduk,
            harga: menu.harga,
            jumlah,
            subtotal: menu.harga * jumlah,
        });
    }
    console.log(`+ ${menu.namaProduk} [${tentukanKategori(idMenu)}] x ${jumlah} = ${rupiah(menu.harga * jumlah)}`);
}

// Alur pemesanan untuk satu kategori (minuman atau makanan)
async function pesanKategori(namaKategori: string, daftar: Menu[]): Promise<void> {
    // Opsi TIDAK untuk kategori ini
    if (!(await tanyaYaTidak(`\nMau pesan ${namaKategori}?`))) {
        console.log(`Tidak memesan ${namaKategori}.`);
        return;
    }

    if (daftar.length === 0) {
        console.log(`Belum ada menu ${namaKategori}.`);
        return;
    }

    while (true) {
        console.log(`\n-- Pilihan ${namaKategori} --`);
        for (const m of daftar) {
            console.log(`${m.idMenu}. ${m.namaProduk} - ${rupiah(m.harga)}`);
        }
        console.log("0. Selesai / tidak pesan lagi");

        const pilihan = await inputAngka("Pilih nomor menu: ", 0);
        if (pilihan === 0) return; // keluar dari kategori ini

        // Validasi: id harus termasuk dalam kategori yang sedang dipilih
        if (!daftar.some((m) => m.idMenu === pilihan)) {
            console.log(`Pilihan tidak valid. Pilih salah satu menu ${namaKategori}.`);
            continue;
        }

        const jumlah = await inputAngka("Jumlah: ", 1);
        tambahPesanan(pilihan, jumlah);
    }
}

// READ
function lihatPesanan(): void {
    console.log("\n=== PESANAN SAAT INI ===");
    if (daftarPesanan.length === 0) {
        console.log("(belum ada pesanan)");
        return;
    }
    cetakTabelPesanan(daftarPesanan);
    console.log(`${"Total Biaya".padEnd(43)}${rupiah(hitungTotalHarga(daftarPesanan)).padStart(12)}`);
}

// UPDATE - ubah jumlah item
async function ubahPesanan(): Promise<void> {
    lihatPesanan();
    if (daftarPesanan.length === 0) return;

    const no = await inputAngka("Nomor item yang diubah (0 = batal): ", 0, daftarPesanan.length);
    if (no === 0) return;

    const item = daftarPesanan[no - 1];
    if (item === undefined) return;
    item.jumlah = await inputAngka(`Jumlah baru ${item.namaProduk} (sekarang ${item.jumlah}): `, 1);
    item.subtotal = item.harga * item.jumlah;
    console.log(`Jumlah diubah: ${item.namaProduk} x ${item.jumlah} = ${rupiah(item.subtotal)}`);
}

// DELETE - hapus satu item
async function hapusPesanan(): Promise<void> {
    lihatPesanan();
    if (daftarPesanan.length === 0) return;

    const no = await inputAngka("Nomor item yang dihapus (0 = batal): ", 0, daftarPesanan.length);
    if (no === 0) return;

    const item = daftarPesanan[no - 1];
    if (item === undefined) return;
    if (await tanyaYaTidak(`Hapus "${item.namaProduk}" dari pesanan?`)) {
        daftarPesanan.splice(no - 1, 1);
        console.log("Item dihapus dari pesanan.");
    } else {
        console.log("Penghapusan dibatalkan.");
    }
}

// =====================================================
//  PEMBAYARAN, STRUK, RIWAYAT
// =====================================================

function cetakStruk(t: Transaksi): void {
    console.log("\n==================== BRAVE COFFEE =====================");
    cetakTabelPesanan(t.daftarPesanan);
    console.log(`${"Total Biaya".padEnd(43)}${rupiah(t.totalHarga).padStart(12)}`);
    console.log(`${"Uang Bayar".padEnd(43)}${rupiah(t.uangBayar).padStart(12)}`);
    console.log(`${"Kembalian".padEnd(43)}${rupiah(t.kembalian).padStart(12)}`);
    console.log("=======================================================");
    console.log("            Terima kasih");
}

// Mengembalikan true bila pembayaran berhasil
async function bayar(): Promise<boolean> {
    if (daftarPesanan.length === 0) {
        console.log("Belum ada pesanan.");
        return false;
    }

    const totalHarga = hitungTotalHarga(daftarPesanan);
    lihatPesanan();

    let uangBayar = 0;
    while (true) {
        uangBayar = await inputAngka("Uang bayar (0 = batal): ", 0);
        if (uangBayar === 0) {
            console.log("Pembayaran dibatalkan.");
            return false;
        }
        if (uangBayar >= totalHarga) break;
        console.log(`Uang kurang ${rupiah(totalHarga - uangBayar)}. Coba lagi.`);
    }

    const kembalian = uangBayar - totalHarga;
    const transaksi: Transaksi = {
        daftarPesanan: daftarPesanan.map((p) => ({ ...p })), // salinan item
        totalHarga,
        uangBayar,
        kembalian,
    };
    riwayatTransaksi.push(transaksi);
    cetakStruk(transaksi);

    daftarPesanan = []; // kosongkan untuk pelanggan berikutnya
    return true;
}

function tampilkanRiwayat(): void {
    console.log("\n=== RIWAYAT TRANSAKSI ===");
    if (riwayatTransaksi.length === 0) {
        console.log("(belum ada transaksi)");
        return;
    }

    let pendapatan = 0;
    for (let i = 0; i < riwayatTransaksi.length; i++) {   // nested loop: transaksi -> item
        const t = riwayatTransaksi[i];
        if (t === undefined) continue;
        console.log(`\nTransaksi No. ${i + 1}`);
        cetakTabelPesanan(t.daftarPesanan);
        console.log(`Total ${rupiah(t.totalHarga)} | Bayar ${rupiah(t.uangBayar)} | Kembalian ${rupiah(t.kembalian)}`);
        pendapatan += t.totalHarga;
    }
    console.log(`\nJumlah transaksi : ${riwayatTransaksi.length}`);
    console.log(`Total pendapatan : ${rupiah(pendapatan)}`);
}

// =====================================================
//  MENU PESANAN & MENU UTAMA
// =====================================================

async function menuPesanan(): Promise<void> {
    let kembali = false;
    while (!kembali) {
        console.log("\n===== PESANAN PELANGGAN =====");
        console.log("1. Tambah pesanan        (Create)");
        console.log("2. Lihat pesanan         (Read)");
        console.log("3. Ubah jumlah pesanan   (Update)");
        console.log("4. Hapus item pesanan    (Delete)");
        console.log("5. Cari menu             (Search)");
        console.log("6. Bayar");
        console.log("0. Kembali");
        const pilihan = await inputAngka("Pilih: ", 0, 6);

        switch (pilihan) {
            case 1:
                tampilkanMenu(daftarMenu, "DAFTAR MENU");
                await pesanKategori("Minuman", menuPerKategori("Minuman"));
                await pesanKategori("Makanan", menuPerKategori("Makanan"));
                lihatPesanan();
                break;
            case 2: lihatPesanan(); break;
            case 3: await ubahPesanan(); break;
            case 4: await hapusPesanan(); break;
            case 5: await menuCari(); break;
            case 6:
                if (await bayar()) kembali = true; // selesai bayar -> kembali ke menu utama
                break;
            case 0: kembali = true; break;
        }
    }
}

async function main(): Promise<void> {
    console.log("=== SELAMAT DATANG DI BRAVE COFFEE ===");

    let jalan = true;
    while (jalan) {
        console.log("\n========== MENU UTAMA ==========");
        console.log("1. Pesanan pelanggan");
        console.log("2. Kelola menu");
        console.log("3. Riwayat transaksi");
        console.log("0. Keluar");
        const pilihan = await inputAngka("Pilih: ", 0, 3);

        switch (pilihan) {
            case 1: await menuPesanan(); break;
            case 2: await menuKelolaMenu(); break;
            case 3: tampilkanRiwayat(); break;
            case 0:
                // nested if: cegah keluar bila masih ada pesanan belum dibayar
                if (daftarPesanan.length > 0) {
                    if (!(await tanyaYaTidak("Masih ada pesanan yang belum dibayar. Tetap keluar?"))) {
                        break;
                    }
                }
                jalan = false;
                break;
        }
    }

    console.log("Program selesai.");
    rl.close();
}

main();