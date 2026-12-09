# TIKTOK ANALYZER By Gavinka²²

Aplikasi web responsif bertema hitam + neon turquoise, siap dipublikasikan melalui GitHub dan Cloudflare Pages.

## Fitur
- Analisis metadata video TikTok publik melalui endpoint TikTok oEmbed.
- Menampilkan judul, nama kreator, profil kreator, dan thumbnail bila tersedia.
- Riwayat analisis tersimpan lokal di browser/perangkat (maks. 30 entri).
- Tombol buka video asli di TikTok.
- Tampilan mobile dengan navigasi bawah.

## Batasan penting API gratis
Versi ini memakai TikTok oEmbed tanpa API key. oEmbed **tidak** menyediakan jumlah views, likes, comments, shares, saves, file video, atau file audio. Karena itu metrik ditandai `—` dan tombol media mengarahkan ke video asli, bukan berpura-pura mengunduh file. Beberapa video privat, dihapus, dibatasi umur/wilayah, atau URL yang tidak didukung mungkin gagal dianalisis.

Jangan memasukkan API key rahasia ke file frontend. Jika kelak memakai provider API lain, simpan key sebagai Cloudflare Pages Secret/Environment Variable.

## Deploy ke GitHub + Cloudflare Pages
1. Ekstrak ZIP ini.
2. Buat repository baru di GitHub, misalnya `tiktok-analyzer-gavinka`.
3. Upload seluruh isi folder project ke root repository (pastikan `index.html`, `app.js`, `style.css`, `functions/`, dan `_headers` berada di root).
4. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git.
5. Pilih repository tersebut.
6. Framework preset: **None**. Build command: kosongkan. Build output directory: `.` (root project). Tidak perlu `npm install`.
7. Klik Save and Deploy. Setelah terhubung, push commit baru ke branch produksi akan memicu deployment otomatis.

## Tes lokal
Karena endpoint berada di Cloudflare Pages Functions, untuk tes lengkap gunakan Wrangler:
- `npm install -D wrangler`
- `npx wrangler pages dev .`
Lalu buka URL lokal yang ditampilkan Wrangler.

## Struktur
- `index.html` — antarmuka.
- `style.css` — tema dan responsif.
- `app.js` — interaksi dan riwayat lokal.
- `functions/api/analyze.js` — proxy server-side ke TikTok oEmbed.
- `_headers` — header keamanan dasar.
