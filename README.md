# Papan Muatan

Aplikasi pencatat pengiriman barang. Setiap pengiriman jadi satu catatan seperti sticky note di papan: judul, hari/tanggal, jenis dan jumlah barang, harga, sopir, dan pemilik. Centang **Terkirim** saat barang sampai (isinya dicoret). Setiap uang yang masuk dicatat sebagai pembayaran; begitu jumlahnya mencapai total, muncul stempel LUNAS.

Setiap akun hanya melihat catatannya sendiri, jadi aplikasi ini bisa dipakai lebih dari satu orang.

## Fitur

- **Cicilan dan DP.** Satu catatan bisa dibayar beberapa kali. Sisa tagihan dihitung dari semua pembayaran, tidak disimpan.
- **Jatuh tempo.** Catatan yang lewat jatuh tempo dan belum lunas ditandai merah, punya saringan sendiri, dan muncul di Rekap.
- **Pesan WhatsApp.** Tiga template bawaan (pengingat biasa, lewat jatuh tempo, terima kasih) ditambah satu pesan buatan sendiri di Pengaturan. Pesan selalu bisa diubah sebelum dikirim, dan dikirim lewat WhatsApp di HP sendiri (`wa.me`).
- **Dokumen PDF.** Nota tagihan, kwitansi (lengkap dengan terbilang), dan surat jalan. Surat jalan sengaja tanpa harga, karena dipegang sopir dan penerima. Di HP, dokumen langsung bisa dibagikan ke WhatsApp; di laptop, diunduh.
- **Rekap piutang** per pemilik dan per bulan, bisa diunduh sebagai Excel.
- **Pengaturan:** profil usaha (tampil di kepala dokumen), pesan pengingat, ganti sandi, dan unduh semua data (Excel atau JSON).
- **Tampilan:** ukuran huruf (Kecil, Sedang, Besar, Super besar) dan tema (Otomatis, Terang, Gelap), disimpan di cookie perangkat.

## Teknologi dan alasannya

| Bagian | Pilihan | Kenapa |
|---|---|---|
| Framework | Next.js 16 (App Router) | Server Component untuk membaca data, Route Handler untuk API, satu proyek |
| Bahasa | TypeScript | Salah ketik nama kolom ketahuan sebelum program dijalankan |
| Database | PostgreSQL | Transaksi, index, dan aturan tipe data yang dipaksakan |
| ORM | Prisma 7 | Migrasi yang terlacak dan tipe otomatis dari skema. Sengaja dikunci di versi 7 (Prisma 8 sudah rilis, tapi caranya berubah lagi) |
| Validasi | Zod | Satu tempat untuk semua aturan data, dijalankan di server |
| Login | bcryptjs + sesi di database | Ditulis sendiri, tanpa library auth, supaya cara kerjanya terlihat |
| Tampilan | Tailwind CSS 4 | Utilitas untuk tata letak, CSS biasa untuk sticky note dan stempel |
| Dokumen | pdf-lib | Membuat PDF di server tanpa browser atau layanan luar |
| Excel | ExcelJS | Menulis file .xlsx dengan format rupiah dan tanggal yang benar |
| Tes | Vitest | Menguji aturan validasi, hitungan tagihan, terbilang, dan dokumen tanpa database |
| CI | GitHub Actions | Lint, cek tipe, tes, dan build di setiap push dan pull request |

## Menjalankan di Ubuntu (WSL)

Semua perintah di bawah diketik di terminal Linux (prompt `farabi@Aliza:~$`), bukan PowerShell.

### 1. Node.js lewat nvm

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/master/install.sh | bash
source ~/.bashrc
nvm install        # membaca versi dari file .nvmrc (Node 24)
node -v
```

Kalau Node 22 atau lebih baru sudah terpasang, langkah ini boleh dilewati.

### 2. PostgreSQL

```bash
sudo apt update
sudo apt install -y postgresql
sudo service postgresql start
```

Buat user dan database khusus aplikasi ini. Ganti `ganti_password_ini` dengan password Anda sendiri:

```bash
sudo -u postgres psql -c "CREATE USER muatan WITH PASSWORD 'ganti_password_ini' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE web_data_muatan OWNER muatan;"
```

`CREATEDB` dibutuhkan karena `prisma migrate dev` membuat database bayangan sementara untuk memeriksa migrasi.

### 3. Pasang dan siapkan proyek

```bash
cd ~/projects/web_data_muatan
cp .env.example .env
nano .env                 # samakan password dengan langkah 2
npm install               # sekaligus menjalankan prisma generate
npx prisma migrate dev --name init
```

Perintah terakhir membuat folder `prisma/migrations/`. Buka file `migration.sql` di dalamnya dan baca: itulah SQL asli yang membuat tabel `User`, `Session`, dan `Shipment`. Folder ini **masuk Git**.

Opsional, isi data contoh:

```bash
npm run db:seed           # akun demo@papanmuatan.test / demo12345
```

### 4. Jalankan

```bash
npm run dev
```

Buka `http://localhost:3000` dari browser Windows. Karena WSL memakai mirrored mode, `localhost` di Windows dan Linux menunjuk ke tempat yang sama.

## Perintah yang tersedia

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan dengan hot reload |
| `npm run build` lalu `npm start` | Versi produksi |
| `npm run lint` | Periksa gaya dan kesalahan umum kode |
| `npm run typecheck` | Periksa tipe TypeScript |
| `npm test` | Jalankan tes unit |
| `npm run db:migrate` | Buat dan terapkan migrasi baru setelah mengubah `schema.prisma` |
| `npm run db:deploy` | Terapkan migrasi yang sudah ada (dipakai di server produksi) |
| `npm run db:seed` | Isi data contoh |
| `npm run db:studio` | Buka Prisma Studio untuk melihat isi tabel |

## Peta folder

```
prisma/
  schema.prisma          bentuk data (resep tabel)
  seed.ts                data contoh
prisma.config.ts         alamat database untuk Prisma CLI
src/
  app/
    page.tsx             papan utama (Server Component, membaca dari database)
    masuk/  daftar/      halaman login dan pendaftaran
    api/
      auth/              POST register, login, logout
      shipments/         GET daftar, POST buat baru
      shipments/[id]/    PATCH ubah atau tandai terkirim, DELETE hapus
      .../payments     POST catat pembayaran, DELETE batalkan satu pembayaran
      .../documents    GET nota, kwitansi, surat-jalan (PDF)
      export/          GET rekap Excel atau cadangan JSON
      account/         PATCH profil usaha dan pesan pengingat
    rekap/  pengaturan/  privasi/   halaman baru
  components/            komponen yang berjalan di browser ("use client")
  lib/
    auth.ts              hash sandi, sesi, getCurrentUser
    validation.ts        aturan Zod untuk semua input
    http.ts              baca JSON + validasi di Route Handler
    api-client.ts        fetch dari browser + penanganan error
    format.ts            format rupiah dan tanggal
    shipments.ts         bentuk data yang dikirim ke browser
    prisma.ts            koneksi database (satu instance)
  generated/prisma/      hasil prisma generate, tidak masuk Git
```

## Cara satu pembayaran dicatat

1. Browser mengirim `POST /api/shipments/<id>/payments` dengan body `{"amount": "1000000", "paidOn": "2026-12-30"}` dan cookie `sid`.
2. `getCurrentUser()` meng-hash isi cookie, mencarinya di tabel `Session`, dan menemukan user.
3. `parseJson()` menolak body yang bukan JSON (415) atau tidak lolos aturan Zod (400).
4. `findFirst({ where: { id, userId } })` hanya menemukan catatan milik user itu. Catatan orang lain dianggap tidak ada (404).
5. Server menghitung sisa tagihan dari pembayaran yang sudah ada. Kalau jumlah baru melebihi sisa, ditolak (400).
6. Satu baris baru masuk ke tabel `Payment`, lalu server mengembalikan catatan lengkap dengan semua pembayarannya.
7. `Board` mengganti satu catatan itu di state-nya. Sisa tagihan, stempel LUNAS, ringkasan, dan filter ikut berubah, karena semuanya diturunkan dari array yang sama.

Buka DevTools, tab Network, lalu klik tombolnya. Semua langkah di atas terlihat sebagai satu request.

## Catatan keamanan

- Password disimpan sebagai hash bcrypt, tidak pernah apa adanya.
- Database hanya menyimpan hash dari token sesi. Kalau isi tabel `Session` bocor, isinya tidak bisa dipakai untuk masuk.
- Cookie `httpOnly` (tidak bisa dibaca JavaScript), `SameSite=Lax`, dan `Secure` saat produksi.
- API hanya menerima `application/json`, lapisan tambahan terhadap CSRF.
- `userId` selalu diambil dari sesi, tidak pernah dari body request.
- Login yang salah memberi pesan dan waktu respons yang sama untuk email salah maupun sandi salah.

## Migrasi yang memindahkan data

Folder `prisma/migrations/20261229170000_pembayaran_dan_jatuh_tempo/` berisi migrasi yang **ditulis tangan**. Dulu status lunas disimpan di kolom `paidAt`. Sekarang lunas dihitung dari tabel `Payment`. Kalau kolom itu langsung dihapus, informasi catatan mana yang sudah lunas ikut hilang. Jadi migrasinya:

1. membuat tabel `Payment` dan kolom baru,
2. menyalin setiap catatan yang lunas menjadi satu pembayaran penuh,
3. baru menghapus kolom `paidAt`.

Buka file `migration.sql`-nya dan baca. Inilah jenis migrasi yang paling sering membuat data produksi rusak kalau dikerjakan terburu-buru.

## Deploy gratis: Vercel + Neon

Vercel menjalankan aplikasinya, Neon menyimpan database PostgreSQL-nya. Keduanya punya paket gratis.

Catatan penting: paket gratis Vercel (Hobby) hanya untuk pemakaian pribadi atau non-komersial. Untuk mencoba dan dipakai keluarga sendiri, mulai di sini. Begitu aplikasinya dijual, pindah ke paket berbayar atau server sendiri.

### 1. Database di Neon

1. Daftar di neon.com, buat project baru, pilih region **Singapore** (paling dekat dengan Indonesia).
2. Di halaman project, klik **Connect**. Salin dua alamat:
   - versi **pooled** (nama host mengandung `-pooler`) untuk `DATABASE_URL`
   - versi **direct** (tanpa `-pooler`) untuk `DIRECT_URL`

### 2. Buat tabel di database produksi

Dari laptop, jalankan migrasi yang sudah ada ke Neon. Awali perintah dengan **spasi** supaya password tidak tersimpan di riwayat terminal:

```bash
 DIRECT_URL='alamat-direct-dari-neon' npm run db:deploy
```

`migrate deploy` hanya menjalankan migrasi yang sudah ada di folder `prisma/migrations`. Ia tidak pernah membuat migrasi baru, jadi aman untuk produksi.

### 3. Aplikasi di Vercel

1. Daftar di vercel.com dengan akun GitHub.
2. **Add New → Project**, pilih repository ini.
3. Di **Environment Variables**, tambahkan `DATABASE_URL` berisi alamat pooled dari Neon.
4. Klik **Deploy**.

Setiap `git push` ke `main` akan men-deploy ulang otomatis. Setiap pull request mendapat alamat pratinjau sendiri.

### Kalau skema database berubah

Urutannya selalu: buat migrasi di laptop (`npm run db:migrate`), commit, terapkan ke Neon (`db:deploy` seperti langkah 2), baru push. Kalau kode baru sampai di Vercel sebelum tabelnya diperbarui, aplikasi akan error karena mencari kolom yang belum ada.

## Cadangan data

Dua lapis, dan keduanya perlu:

1. **Dari aplikasi:** Pengaturan, lalu Unduh cadangan lengkap (JSON). Isinya semua catatan dan pembayaran akun itu. Simpan rutin, misalnya tiap akhir bulan.
2. **Seluruh database:** dari laptop, dengan `pg_dump`:

   ```bash
    pg_dump 'alamat-direct-dari-neon' --no-owner -Fc -f cadangan-$(date +%F).dump
   ```

   (diawali spasi supaya alamat berisi password tidak tersimpan di riwayat). Mengembalikannya ke database kosong: `pg_restore --no-owner -d 'alamat-database' cadangan-....dump`.

Cadangan yang belum pernah dicoba dikembalikan belum bisa dihitung sebagai cadangan. Coba restore sekali ke database lokal untuk memastikan.

Sebelum aplikasi dipakai orang lain, isi `CONTACT_EMAIL` di `src/app/privasi/page.tsx`.

## Kalau ada masalah

| Gejala | Penyebab dan solusi |
|---|---|
| `P1001: Can't reach database server` | Postgres belum menyala: `sudo service postgresql start` |
| `P1000: Authentication failed` | Password di `.env` tidak sama dengan langkah 2 |
| `npm install` melaporkan 4 high severity vulnerabilities | Ada di Prisma CLI (alat pengembangan, bukan kode yang berjalan di aplikasi). Jangan jalankan `npm audit fix --force`, karena itu menaikkan Prisma ke versi 8 yang mengubah konfigurasi |
| Port 3000 sudah dipakai | Dengan mirrored mode, Linux dan Windows berbagi port. Matikan server lain, atau `npm run dev -- -p 3001` |

## Rencana berikutnya

- Batasi percobaan login (rate limiting)
- Pindah ke server sendiri saat aplikasi mulai dijual (Fase 1 roadmap: Docker, nginx, HTTPS)
- Template catatan yang bisa dirancang sendiri oleh pengguna lain. Ditunda dengan sengaja sampai versi tetap ini dipakai sungguhan dan keluhannya jelas.
