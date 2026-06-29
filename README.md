# SAP S/4HANA Cloud - Mock ERP (Serverless Ready)

Aplikasi mockup ERP berbasis web dengan arsitektur **SAP S/4HANA** menggunakan tampilan **Fiori Horizon Theme**. Sistem ini menggunakan database **SQLite** yang siap dideploy ke **Vercel** secara serverless.

## 🌟 Fitur Utama & Modul
1. **Fiori Horizon Launchpad**: Dashboard interaktif dengan grafik SVG finansial real-time, ringkasan KPI, dan riwayat jurnal akuntansi terbaru.
2. **Materials Management (MM)**:
   - **Material Master (MM01)**: Manajemen data material dan stok gudang.
   - **Procurement (ME21N / MIGO)**: Pembuatan Purchase Order, posting Goods Receipt, dan pembayaran supplier.
   - **Supplier/Vendor Directory**: Register data vendor/supplier.
3. **Sales & Distribution (SD)**:
   - **Sales Order (VA01)**: Pembuatan Sales Order, pengecekan stok otomatis, pencatatan piutang, dan pelunasan pembayaran pelanggan.
   - **Customer Directory**: Register data pelanggan.
4. **Financial Accounting (FI)**:
   - **Double-Entry Ledger**: Jurnal pencatatan akuntansi otomatis untuk setiap transaksi MM & SD.
   - **Manual Journal Voucher (JV)**: Posting transaksi jurnal manual.
   - **Financial Reports**: Laporan Keuangan Neraca (Balance Sheet) & Laba Rugi (Profit & Loss) real-time.
   - **Chart of Accounts**: Daftar akun buku besar beserta saldo debit/kredit berjalan.

## 💵 Format Mata Uang
- Default mata uang menggunakan **Indonesian Rupiah (Rp)**.
- Format angka otomatis menggunakan pemisah ribuan titik sesuai standar bahasa Indonesia (contoh: `Rp 150.000`).

---

## 🚀 Panduan Deployment Lengkap (dari Awal)

### Bagian 1: Persiapan Repository GitHub

Ikuti langkah-langkah berikut untuk mengunggah kode ke GitHub menggunakan terminal/command prompt:

1. **Buka Terminal** dan arahkan ke direktori proyek `s4hana`:
   ```bash
   cd /Applications/XAMPP/xamppfiles/htdocs/s4hana
   ```

2. **Inisialisasi Git**:
   ```bash
   git init
   ```

3. **Tambahkan file ke Staging**:
   ```bash
   git add .
   ```

4. **Lakukan Commit Pertama**:
   ```bash
   git commit -m "initial commit: SAP S/4HANA Mock ERP ready for Vercel"
   ```

5. **Buat Repository Baru di GitHub**:
   - Buka [GitHub](https://github.com) dan buat repository baru (misal diberi nama `s4hana-erp`).
   - Jangan centang pilihan *"Add a README"*, *"Add .gitignore"*, atau *"Choose a license"* karena kita sudah menyediakannya di lokal.

6. **Hubungkan Lokal Repository ke GitHub**:
   Salin dan jalankan perintah dari GitHub (sesuaikan dengan username dan nama repository Anda):
   ```bash
   git branch -M main
   git remote add origin https://github.com/USERNAME/REPO_NAME.git
   git push -u origin main
   ```

---

### Bagian 2: Deployment ke Vercel

Proyek ini telah dikonfigurasi menggunakan file `vercel.json` agar dapat menjalankan file PHP secara serverless di platform Vercel menggunakan runtime `vercel-php`.

Langkah-langkah deploy ke Vercel:

1. **Masuk ke Vercel**:
   Buka [Vercel Dashboard](https://vercel.com) dan masuk dengan akun GitHub Anda.

2. **Impor Proyek**:
   - Klik tombol **"Add New"** lalu pilih **"Project"**.
   - Pilih repository `s4hana-erp` yang telah Anda push ke GitHub tadi, lalu klik **"Import"**.

3. **Konfigurasi Project**:
   - **Framework Preset**: Biarkan **"Other"**.
   - **Root Directory**: Biarkan root `/` (default).
   - **Environment Variables**: Tidak memerlukan variabel lingkungan apa pun karena database SQLite akan melakukan bootstrap otomatis secara instan.

4. **Deploy**:
   - Klik tombol **"Deploy"**.
   - Proses instalasi runtime PHP dan penyalinan file statis akan berjalan otomatis.
   - Setelah selesai, Anda akan mendapatkan URL web publik (misalnya `https://s4hana-erp.vercel.app`).

---

## 🛠️ Detail Teknis & Arsitektur Serverless

### 🗄️ Database SQLite di Vercel
Vercel adalah platform *read-only serverless*. File yang ada di server tidak dapat diubah secara permanen setelah dideploy. Untuk mengatasi pembatasan ini:
- Aplikasi ini mendeteksi lingkungan Vercel secara otomatis melalui `getenv('VERCEL')`.
- Jika berada di Vercel, file database SQLite akan dibuat di folder `/tmp/s4hana.db` (direktori yang dapat ditulis).
- Sistem akan menjalankan migrasi schema dan seeding data awal secara otomatis (`seed_database`) pada request pertama.
- *Catatan*: folder `/tmp` bersifat ephemeral (sementara). Data transaksi baru akan terhapus jika runtime Vercel mengalami *cold start* atau idle. Untuk deployment produksi jangka panjang, Anda disarankan menghubungkan backend ke database cloud eksternal seperti PostgreSQL (misal Neon atau Vercel Postgres) atau MySQL.

### ⚙️ Konfigurasi Vercel (`vercel.json`)
```json
{
  "functions": {
    "api/*.php": {
      "runtime": "vercel-php@0.9.0"
    }
  },
  "rewrites": [
    {
      "source": "/api.php",
      "destination": "/api/api.php"
    },
    {
      "source": "/",
      "destination": "/api/index.php"
    },
    {
      "source": "/index.php",
      "destination": "/api/index.php"
    }
  ]
}
```
Fungsi rewrites memastikan request ke root `/` diarahkan ke controller utama, dan request AJAX ke `api.php` diarahkan ke gateway API tanpa merusak struktur folder lokal saat dijalankan di XAMPP.
