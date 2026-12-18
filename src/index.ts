import * as readline from "readline/promises";

// =====================================================
//  APLIKASI KASIR BRAVE COFFEE (dengan pajak 10% per item)
// =====================================================

// Tarif pajak yang dikenakan pada setiap item pesanan
const TARIF_PAJAK = 0.1; // 10%
const LEBAR_STRUK = 71;

// ===== Tipe data =====
interface Menu {
    idMenu: number;       // identitas produk
    kodeMenu: string;     // kode menu (D001, F001, ...)
    namaProduk: string;   // nama produk
    kategori: string;     // "Minuman" atau "Makanan"
    harga: number;        // harga produk
}

interface ItemPesanan {
    idMenu: number;
    namaProduk: string;
    harga: number;
    jumlah: number;       // jumlah pesanan
    subtotal: number;     // harga * jumlah (sebelum pajak)
    pajak: number;        // 10% dari subtotal
    total: number;        // subtotal + pajak
}

interface Transaksi {
    daftarPesanan: ItemPesanan[];
    totalSubtotal: number; // jumlah semua subtotal (sebelum pajak)
    totalPajak: number;    // jumlah semua pajak item
    totalHarga: number;    // yang harus dibayar (subtotal + pajak)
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
function tentukanKategori(idMenu: number): string {
    const menu = daftarMenu.find((m) => m.idMenu === idMenu);
    if (menu) {
        return menu.kategori;
    } else {
        return "Tidak diketahui";
    }
}

function menuPerKategori(kategori: string): Menu[] {
    return daftarMenu.filter((m) => m.kategori === kategori);
}

function pilihMenu(idMenu: number): Menu | undefined {
    const kategori = tentukanKategori(idMenu);

    switch (kategori) {
        case "Minuman":
            return menuPerKategori("Minuman").find((m) => m.idMenu === idMenu);
        case "Makanan":
            return menuPerKategori("Makanan").find((m) => m.idMenu === idMenu);
        default:
            return undefined;
    }
}

// =====================================================
//  PERHITUNGAN PAJAK
// =====================================================

// Pajak 10% dari subtotal, dibulatkan ke rupiah terdekat
function hitungPajak(subtotal: number): number {
    return Math.round(subtotal * TARIF_PAJAK);
}

// Hitung ulang subtotal, pajak, dan total sebuah item.
// Dipanggil setiap kali harga atau jumlah item berubah.
function hitungUlangItem(item: ItemPesanan): void {
    item.subtotal = item.harga * item.jumlah;
    item.pajak = hitungPajak(item.subtotal);
    item.total = item.subtotal + item.pajak;
}

function hitungTotalSubtotal(items: ItemPesanan[]): number {
    let total = 0;
    for (const p of items) total += p.subtotal;
    return total;
}

function hitungTotalPajak(items: ItemPesanan[]): number {
    let total = 0;
    for (const p of items) total += p.pajak;
    return total;
}

// Total akhir yang harus dibayar pelanggan (subtotal + pajak semua item)
function hitungTotalHarga(items: ItemPesanan[]): number {
    let total = 0;
    for (const p of items) total += p.total;
    return total;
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

// Satu baris ringkasan: label di kiri, nilai rata kanan
function barisRingkasan(label: string, nilai: number): string {
    return label.padEnd(LEBAR_STRUK - 14) + rupiah(nilai).padStart(14);
}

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

async function inputTeks(pesan: string): Promise<string> {
    while (true) {
        const teks = (await tanya(pesan)).trim();
        if (teks.length > 0) return teks;
        console.log("Input tidak boleh kosong.");
    }
}

async function tanyaYaTidak(pertanyaan: string): Promise<boolean> {
    console.log(pertanyaan);
    console.log("1. Ya");
    console.log("2. Tidak");
    const jawab = await inputAngka("Pilih (1/2): ", 1, 2);
    return jawab === 1;
}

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

// Membuat kode menu otomatis: D001, D002, ... / F001, F002, ...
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
    console.log(`(Harga belum termasuk pajak ${TARIF_PAJAK * 100}%)`);
}

function cariNamaAtauKode(kataKunci: string): Menu[] {
    const k = kataKunci.toLowerCase();
    return daftarMenu.filter(
        (m) => m.namaProduk.toLowerCase().includes(k) || m.kodeMenu.toLowerCase().includes(k)
    );
}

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

async function tambahMenu(): Promise<void> {
    console.log("\n--- TAMBAH MENU ---");
    const nama = await inputTeks("Nama produk: ");

    if (daftarMenu.some((m) => m.namaProduk.toLowerCase() === nama.toLowerCase())) {
        console.log("Menu dengan nama tersebut sudah ada.");
        return;
    }

    const kategori = await pilihKategori();
    const harga = await inputAngka("Harga (sebelum pajak): ", 1);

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

    // sinkronkan item pesanan yang memakai menu ini (pajak ikut dihitung ulang)
    for (const item of daftarPesanan) {
        if (item.idMenu === menu.idMenu) {
            item.namaProduk = menu.namaProduk;
            item.harga = menu.harga;
            hitungUlangItem(item);
        }
    }
    console.log("Menu berhasil diubah.");
}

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
        daftarPesanan = daftarPesanan.filter((p) => p.idMenu !== id);
        console.log("Menu berhasil dihapus.");
    } else {
        console.log("Penghapusan dibatalkan.");
    }
}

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

// Tabel item: dipakai untuk lihat pesanan, struk, dan riwayat
function cetakTabelPesanan(items: ItemPesanan[]): void {
    const pctPajak = `Pajak ${TARIF_PAJAK * 100}%`;
    console.log(
        `${"No".padEnd(4)}${"Item".padEnd(20)}${"Harga".padStart(10)}${"Qty".padStart(5)}` +
        `${"Subtotal".padStart(11)}${pctPajak.padStart(10)}${"Total".padStart(11)}`
    );
    console.log("-".repeat(LEBAR_STRUK));
    items.forEach((p, i) => {
        console.log(
            `${String(i + 1).padEnd(4)}${p.namaProduk.padEnd(20)}${rupiah(p.harga).padStart(10)}${String(p.jumlah).padStart(5)}` +
            `${rupiah(p.subtotal).padStart(11)}${rupiah(p.pajak).padStart(10)}${rupiah(p.total).padStart(11)}`
        );
    });
    console.log("-".repeat(LEBAR_STRUK));
}

// Ringkasan: subtotal, pajak, dan total yang harus dibayar
function cetakRingkasan(items: ItemPesanan[]): void {
    console.log(barisRingkasan("Subtotal (sebelum pajak)", hitungTotalSubtotal(items)));
    console.log(barisRingkasan(`Total Pajak ${TARIF_PAJAK * 100}%`, hitungTotalPajak(items)));
    console.log(barisRingkasan("Total Biaya", hitungTotalHarga(items)));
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

    const ada = daftarPesanan.find((p) => p.idMenu === idMenu);
    if (ada) {
        ada.jumlah += jumlah;
        hitungUlangItem(ada);
    } else {
        const itemBaru: ItemPesanan = {
            idMenu: menu.idMenu,
            namaProduk: menu.namaProduk,
            harga: menu.harga,
            jumlah,
            subtotal: 0,
            pajak: 0,
            total: 0,
        };
        hitungUlangItem(itemBaru);
        daftarPesanan.push(itemBaru);
    }

    const subtotal = menu.harga * jumlah;
    const pajak = hitungPajak(subtotal);
    console.log(
        `+ ${menu.namaProduk} [${tentukanKategori(idMenu)}] x ${jumlah} = ${rupiah(subtotal)} + pajak ${rupiah(pajak)} = ${rupiah(subtotal + pajak)}`
    );
}

async function pesanKategori(namaKategori: string, daftar: Menu[]): Promise<void> {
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
        if (pilihan === 0) return;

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
    cetakRingkasan(daftarPesanan);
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
    hitungUlangItem(item);
    console.log(
        `Jumlah diubah: ${item.namaProduk} x ${item.jumlah} = ${rupiah(item.subtotal)} + pajak ${rupiah(item.pajak)} = ${rupiah(item.total)}`
    );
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
    console.log("\n" + "=".repeat(24) + " BRAVE COFFEE " + "=".repeat(LEBAR_STRUK - 38));
    cetakTabelPesanan(t.daftarPesanan);
    console.log(barisRingkasan("Subtotal (sebelum pajak)", t.totalSubtotal));
    console.log(barisRingkasan(`Total Pajak ${TARIF_PAJAK * 100}%`, t.totalPajak));
    console.log(barisRingkasan("Total Biaya", t.totalHarga));
    console.log(barisRingkasan("Uang Bayar", t.uangBayar));
    console.log(barisRingkasan("Kembalian", t.kembalian));
    console.log("=".repeat(LEBAR_STRUK));
    console.log("                          Terima kasih");
}

async function bayar(): Promise<boolean> {
    if (daftarPesanan.length === 0) {
        console.log("Belum ada pesanan.");
        return false;
    }

    const totalSubtotal = hitungTotalSubtotal(daftarPesanan);
    const totalPajak = hitungTotalPajak(daftarPesanan);
    const totalHarga = hitungTotalHarga(daftarPesanan); // sudah termasuk pajak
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
        daftarPesanan: daftarPesanan.map((p) => ({ ...p })),
        totalSubtotal,
        totalPajak,
        totalHarga,
        uangBayar,
        kembalian,
    };
    riwayatTransaksi.push(transaksi);
    cetakStruk(transaksi);

    daftarPesanan = [];
    return true;
}

function tampilkanRiwayat(): void {
    console.log("\n=== RIWAYAT TRANSAKSI ===");
    if (riwayatTransaksi.length === 0) {
        console.log("(belum ada transaksi)");
        return;
    }

    let pendapatan = 0;
    let pajakTerkumpul = 0;
    for (let i = 0; i < riwayatTransaksi.length; i++) {
        const t = riwayatTransaksi[i];
        if (t === undefined) continue;
        console.log(`\nTransaksi No. ${i + 1}`);
        cetakTabelPesanan(t.daftarPesanan);
        console.log(
            `Subtotal ${rupiah(t.totalSubtotal)} | Pajak ${rupiah(t.totalPajak)} | Total ${rupiah(t.totalHarga)}`
        );
        console.log(`Bayar ${rupiah(t.uangBayar)} | Kembalian ${rupiah(t.kembalian)}`);
        pendapatan += t.totalHarga;
        pajakTerkumpul += t.totalPajak;
    }
    console.log(`\nJumlah transaksi       : ${riwayatTransaksi.length}`);
    console.log(`Total pajak terkumpul  : ${rupiah(pajakTerkumpul)}`);
    console.log(`Total pendapatan       : ${rupiah(pendapatan)} (termasuk pajak)`);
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
                if (await bayar()) kembali = true;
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