# SLA Nusra Hub — Prototipe Website Sekolah & PPDB Online

Prototipe **SLA Nusra Hub** untuk tugas akhir mata kuliah **Teknologi Baru dan Inovasi** (Kelompok 4 — FTI Universitas Advent Indonesia).

Aplikasi ini merancang ulang portal informasi **SLA Nusra (SMP, SMA, SMK Advent Nusra, Noelbaki, Kupang, NTT)** sebagai pelengkap *Smart School* UIKB dengan fokus pada:
1. **Layar 1 — Beranda (`/`)**: Sorotan berita & prestasi, tombol **Daftar Sekarang**, galeri kegiatan asrama, tombol bantuan **WhatsApp (F5)**, dan tombol **Mode Hemat Data (F6)**.
2. **Layar 2 — Halaman Jenjang (`/jenjang/smp`, `/jenjang/sma`, `/jenjang/smk`)**: Profil jenjang, program keahlian SMK (TKJ & Asisten Keperawatan), ekstrakurikuler, dan prestasi (mendukung skenario uji **T1**).
3. **Layar 3 — Formulir Pendaftaran 3 Langkah (`/daftar`)**: Tanpa login, simpan otomatis jika koneksi terputus, kompresi gambar otomatis di browser, dan langsung menerbitkan nomor pendaftaran (mendukung **T2**).
4. **Layar 4 — Cek Status Pendaftaran (`/cek-status`)**: Aman privasi (hanya menampilkan status & catatan TU tanpa membocorkan data pribadi), dilengkapi unggah ulang berkas jika status *Perlu Perbaikan* (mendukung **T3**).
5. **Layar 5 — Dashboard Admin Berbasis Peran (`/admin`)**: Dipisah antara **Staf TU** (verifikasi pendaftar + export CSV) dan **Tim Publikasi** (tulis berita & unggah foto terkompresi) (mendukung **T4**).

---

## Cara Membuka & Menjalankan di VS Code

1. Buka aplikasi **Visual Studio Code (VS Code)**.
2. Klik menu **File → Open Folder...** lalu pilih folder `sla-nusra-hub`.
3. Buka terminal di VS Code: tekan `` Ctrl + ` `` (atau menu **Terminal → New Terminal**).
4. Jalankan perintah berikut satu per satu:
   ```bash
   npm install
   npm run dev
   ```
5. Buka alamat yang muncul di terminal, biasanya: **http://localhost:5173**

---

## Akun Demo (Mode Lokal — Langsung Jalan Tanpa Setup Database)

Jika file `.env` belum diisi kunci Supabase, aplikasi otomatis berjalan dalam **Mode Demo Lokal** (`localStorage`) dengan 3 pendaftar contoh (`SLAN-2026-0001`, `SLAN-2026-0002`, `SLAN-2026-0003`):

* **Staf Tata Usaha (TU):** `tu@slanusra.sch.id` / `slanusra2026`
* **Tim Publikasi:** `publikasi@slanusra.sch.id` / `slanusra2026`

---

## Mengaktifkan Database Online Supabase (Gratis, untuk Uji Pengguna Jarak Jauh Bab 6)

1. Buat proyek gratis di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu salin dan jalankan seluruh isi file [`supabase_schema.sql`](./supabase_schema.sql).
3. Buat 2 user di **Authentication → Users** (satu untuk TU, satu untuk Publikasi), lalu daftarkan `id` dan `role` (`'tu'` atau `'publikasi'`) mereka di tabel `public.profiles`.
4. Salin file `.env.example` menjadi `.env`, lalu isi `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, dan `VITE_SCHOOL_WHATSAPP`.
5. Jalankan ulang `npm run dev` (atau deploy gratis ke **Vercel** / **Netlify** dengan memasukkan variabel `.env` tersebut di *Environment Variables*).
