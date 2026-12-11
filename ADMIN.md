# Admin Resepedia — Panduan Aktivasi

Halaman admin ada di `/admin`, dengan login sendiri di `/admin/login`
(email + kata sandi, **tanpa Google**). Login pengunjung di situs utama
tetap memakai Google seperti sebelumnya.

> **Penting: jangan kirim kata sandi lewat chat.** Kata sandi admin dibuat
> langsung di Firebase Console oleh Master, dan hanya Master yang tahu.

## 1. Aktifkan provider Email/Password di Firebase Console

1. Buka [Firebase Console](https://console.firebase.google.com/) → proyek
   Resepedia (`resepedia-d0a52`).
2. Menu **Authentication** → tab **Sign-in method**.
3. Pada **Email/Password**, klik **Enable** lalu **Save**.
4. Biarkan **Google** tetap aktif — itu login pengunjung situs utama.

Tanpa langkah ini, login admin akan gagal dengan pesan
"Login email/kata sandi belum diaktifkan".

## 2. Buat user admin di Firebase Console

1. Masih di **Authentication** → tab **Users** → **Add user**.
2. Isi **email admin** dan **kata sandi yang kuat** (simpan di password
   manager Master, jangan dikirim lewat chat).
3. Klik **Add user**.
4. Ulangi bila ada lebih dari satu admin.

Catatan: akun ini adalah akun Firebase Auth biasa (provider
Email/Password). Akun Google yang sama emailnya adalah akun yang berbeda
bila belum ditautkan — login admin harus memakai email + kata sandi yang
dibuat di langkah ini.

## 3. Isi `ADMIN_EMAILS`

Kode admin **tidak meng-hardcode email siapapun**. Daftar email admin
dibaca dari environment variable server `ADMIN_EMAILS` (dipisah koma).

### Lokal (`.env.local`, jangan di-commit)

```bash
ADMIN_EMAILS=admin@contoh.id,owner@contoh.id
```

Ganti dengan email admin yang dibuat di langkah 2. File `.env.local`
sudah ada di `.gitignore` — jangan salin isinya ke chat atau ke repo.

### Produksi (Vercel)

1. Buka proyek Resepedia di Vercel → **Settings** → **Environment Variables**.
2. Tambah `ADMIN_EMAILS` dengan nilai yang sama seperti di atas.
3. Lingkup: **Production** (dan **Preview** bila admin perlu diuji di preview).
4. **Redeploy** agar env baru terbaca server.

## 4. Cara kerja keamanan (ringkas)

- `/admin/login`: form email + kata sandi → `signInWithEmailAndPassword`.
  Tidak ada tombol Google di halaman ini.
- Setelah login, client meminta ID token segar (`getIdToken`) dan
  memanggil `verifyAdminAction` di server.
- Server memverifikasi token lewat Firebase Admin Auth (`verifyIdToken`),
  lalu memeriksa email hasil verifikasi ada di `ADMIN_EMAILS`.
  Bukan admin → langsung `signOut` dan ditolak masuk.
- Semua Server Action admin (`src/actions/admin.actions.ts`) memanggil
  verifikasi yang sama sebelum membaca/menghapus data. Menyembunyikan
  menu saja tidak cukup — server yang menjadi penjaga.
- Admin bekerja via Admin SDK yang melewati Firestore Rules, jadi
  `firestore.rules` untuk pengguna biasa **tidak diubah**.
- Field `role` di `UserDocument` hanya pelengkap untuk masa depan;
  gate utama tetap `ADMIN_EMAILS` + `verifyIdToken`.

## 5. Yang ada di panel admin (v1)

| Halaman | Isi |
| --- | --- |
| `/admin` | Statistik: total resep, pengguna, komentar, rating rata-rata; resep & komentar terbaru |
| `/admin/resep` | Tabel resep (cari, lihat, edit, hapus — termasuk resep default; hapus resep ikut menghapus komentarnya) |
| `/admin/komentar` | Tabel komentar semua resep (hapus) |
| `/admin/pengguna` | Tabel pengguna (cari; **tanpa hapus user** di v1) |

## 6. Checklist sebelum dipakai

- [ ] Email/Password diaktifkan di Firebase Console
- [ ] User admin dibuat di Authentication → Users
- [ ] `ADMIN_EMAILS` diisi di `.env.local` (lokal) dan Vercel Env Vars (produksi)
- [ ] Deploy ulang setelah env Vercel diubah
- [ ] Login di `/admin/login` dengan email + kata sandi admin

Bila login gagal, periksa pesan di halaman login: bukan admin, email/
kata sandi salah, atau provider belum diaktifkan — ketiganya punya pesan
yang berbeda.
