# The Engagement of Aninnda Yunishinta & Yusuf Wijaya

Undangan digital mobile-first untuk acara **Engagement Ninda & Yusuf** pada **Minggu, 31 Januari 2027 pukul 11.00 AM (WIB)** di **Hall Arunaya Resto, Arunaya Resto & Cafe, Jl. Bengawan No. 57, Surabaya**.

## Menjalankan di Lokal

```bash
npm install
npm start
```

Buka `http://localhost:3000` (tambahkan `?to=Nama+Tamu` untuk menampilkan nama tamu di halaman pembuka).

## Deploy Gratis via GitHub + Render Web Service

1. Push/sinkronkan repositori ini ke **GitHub**.
2. Buka [Render Dashboard](https://dashboard.render.com) dan login menggunakan akun **GitHub**.
3. Pilih **New → Web Service** (atau **Blueprint** karena file `render.yaml` sudah tersedia).
4. Pilih repositori GitHub ini, lalu gunakan pengaturan:
   - **Runtime**: `Node`
   - **Plan**: `Free`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Klik **Create Web Service** dan tunggu proses deploy selesai. Anda akan mendapatkan URL gratis seperti `https://engagement-ninda-yusuf.onrender.com` yang bisa langsung dibagikan dan dibuka dari HP.

### Catatan
- Fitur kode QR undangan (`/api/qr`) berjalan otomatis dari server Node.js (`server.js`).
- Anda bisa mengirim tautan personal ke tamu dengan format: `https://<url-anda>.onrender.com/?to=Nama+Tamu`.
- Di paket Free Render, jika situs tidak diakses beberapa menit, kunjungan pertama mungkin butuh beberapa detik untuk bangun kembali.