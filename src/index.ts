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