# The Engagement of Aninnda Yunishinta & Yusuf Wijaya

Undangan digital mobile-first untuk acara **Engagement Ninda & Yusuf** pada **Minggu, 31 Januari 2027 pukul 11.00 AM (WIB)** di **Hall Arunaya Resto, Arunaya Resto & Cafe, Jl. Bengawan No. 57, Surabaya**.

## 1. Publish Gratis via GitHub Pages

1. Push/sinkronkan semua perubahan proyek ini ke **GitHub** (pastikan repositori berstatus **Public**).
2. Buka repositori Anda di **github.com** → **Settings → Pages**.
3. Pada **Build and deployment**:
   - **Source**: `Deploy from a branch`
   - **Branch**: `main` — Folder: `/(root)`
4. Klik **Save**. Tautan aktif di `https://<username>.github.io/<nama-repo>/`.
5. Tambahkan `/?to=Nama+Tamu` di akhir tautan untuk menampilkan nama tamu di halaman pembuka.

## 2. Hubungkan RSVP & Doa/Ucapan ke Google Spreadsheet

1. Buka [sheets.google.com](https://sheets.google.com) dan buat **Spreadsheet baru**.
2. Klik menu **Extensions → Apps Script**.
3. Hapus kode lama, salin & tempel seluruh isi file **`google-apps-script/Code.gs`**, lalu klik **Save**.
4. Klik **Deploy → New deployment**:
   - Pilih ikon gear → **Web app**
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
5. Klik **Deploy**, izinkan akses, lalu salin **Web app URL** yang muncul (berakhiran `/exec`).
6. Buka file **`public/app.js`**, cari baris:
   ```js
   const GOOGLE_SHEET_URL = '';
   ```
   Lalu tempel URL tersebut di antara tanda kutip, simpan, dan sinkronkan kembali ke **GitHub**.

Setelah terhubung:
- Setiap pengisian RSVP (termasuk pengisian berulang melalui tombol **Isi RSVP / Ucapan Lain**) otomatis tercatat sebagai baris baru di tab `RSVP` Spreadsheet.
- Semua **Doa & Ucapan** yang masuk otomatis tersimpan dan tampil untuk seluruh tamu yang membuka undangan.

## Menjalankan di Lokal (Opsional)

```bash
npm install
npm start
```

Buka `http://localhost:3000`.