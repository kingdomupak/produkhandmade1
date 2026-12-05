'use strict';

const KATEGORI_AWAL = [
  { id: 1, nama: 'Tas & Aksesori' },
  { id: 2, nama: 'Keramik' },
  { id: 3, nama: 'Perhiasan' },
  { id: 4, nama: 'Peralatan Rumah' },
  { id: 5, nama: 'Tekstil' },
  { id: 6, nama: 'Dekorasi' }
];

const ARTISAN_AWAL = [
  { id: 1, nama: 'Rumah Sari', bio: 'Kami membuat barang-barang sederhana yang bisa menemani aktivitas sehari-hari. Setiap produk dikerjakan dalam jumlah terbatas.', keahlian: 'Kerajinan kain dan aksesori', kota: 'Yogyakarta', status: 'aktif' },
  { id: 2, nama: 'Ruang Tanah', bio: 'Studio kecil yang membuat keramik dengan bentuk sederhana dan warna alami.', keahlian: 'Keramik handmade', kota: 'Bandung', status: 'aktif' },
  { id: 3, nama: 'Bumi Anyam', bio: 'Mengolah bahan alam menjadi produk yang fungsional.', keahlian: 'Anyaman', kota: 'Lombok', status: 'aktif' },
  { id: 4, nama: 'Kayu Manis Studio', bio: 'Studio kecil yang mengolah kayu bekas menjadi barang dekorasi.', keahlian: 'Ukiran kayu', kota: 'Jepara', status: 'menunggu' }
];

const PRODUK_AWAL = [
  { id: 1, artisanId: 1, kategoriId: 1, nama: 'Tas Anyaman Rami', deskripsi: 'Tas anyaman rami untuk menemani kegiatan harian. Dibuat secara manual dengan detail yang sederhana.', bahan: 'Serat rami', ukuran: '30 × 25 cm', harga: 125000, stok: 12, terjual: 18, emoji: '👜', foto: '', fotos: [], status: 'disetujui', catatan: '' },
  { id: 2, artisanId: 2, kategoriId: 2, nama: 'Cangkir Keramik', deskripsi: 'Cangkir keramik buatan tangan dengan glasir warna natural. Setiap cangkir memiliki karakter yang sedikit berbeda.', bahan: 'Tanah liat dan glasir', ukuran: 'Tinggi 9 cm', harga: 85000, stok: 20, terjual: 25, emoji: '🏺', foto: '', fotos: [], status: 'disetujui', catatan: '' },
  { id: 3, artisanId: 1, kategoriId: 3, nama: 'Gelang Manik Bumi', deskripsi: 'Gelang manik dengan paduan warna hangat. Cocok dipakai sehari-hari atau dijadikan hadiah.', bahan: 'Manik kaca dan tali elastis', ukuran: 'Lingkar 17 cm', harga: 45000, stok: 30, terjual: 32, emoji: '📿', foto: '', fotos: [], status: 'disetujui', catatan: '' },
  { id: 4, artisanId: 2, kategoriId: 4, nama: 'Mangkuk Keramik Natural', deskripsi: 'Mangkuk serbaguna untuk sajian atau pajangan meja. Finishing dibuat satu per satu.', bahan: 'Keramik stoneware', ukuran: 'Diameter 14 cm', harga: 95000, stok: 15, terjual: 14, emoji: '🥣', foto: '', fotos: [], status: 'disetujui', catatan: '' },
  { id: 5, artisanId: 1, kategoriId: 5, nama: 'Pouch Kain Motif', deskripsi: 'Pouch kain untuk menyimpan perlengkapan kecil agar lebih rapi saat bepergian.', bahan: 'Kain katun', ukuran: '20 × 14 cm', harga: 55000, stok: 24, terjual: 11, emoji: '🧶', foto: '', fotos: [], status: 'disetujui', catatan: '' },
  { id: 6, artisanId: 3, kategoriId: 6, nama: 'Vas Anyaman Mini', deskripsi: 'Aksen dekorasi bernuansa alami untuk meja atau sudut ruangan.', bahan: 'Rotan', ukuran: 'Tinggi 18 cm', harga: 78000, stok: 9, terjual: 9, emoji: '🪵', foto: '', fotos: [], status: 'disetujui', catatan: '' },
  { id: 7, artisanId: 1, kategoriId: 1, nama: 'Tas Rajut Mini', deskripsi: 'Tas rajut kecil untuk dompet dan ponsel. Dirajut manual dengan benang katun.', bahan: 'Benang katun', ukuran: '18 × 15 cm', harga: 98000, stok: 10, terjual: 0, emoji: '👜', foto: '', fotos: [], status: 'menunggu', catatan: '' },
  { id: 8, artisanId: 1, kategoriId: 3, nama: 'Kalung Manik Kaca', deskripsi: 'Kalung manik kaca dengan warna lembut untuk pemakaian harian.', bahan: 'Manik kaca', ukuran: '', harga: 65000, stok: 14, terjual: 0, emoji: '📿', foto: '', fotos: [], status: 'revisi', catatan: 'Tambahkan foto yang lebih jelas dan cantumkan panjang kalung.' },
  { id: 9, artisanId: 2, kategoriId: 2, nama: 'Piring Keramik Glasir', deskripsi: 'Piring keramik buatan tangan dengan glasir hijau natural.', bahan: 'Keramik stoneware', ukuran: 'Diameter 22 cm', harga: 110000, stok: 8, terjual: 0, emoji: '🏺', foto: '', fotos: [], status: 'menunggu', catatan: '' }
];

/* ---------- Gambar produk otomatis ----------
   Gambar dibuat dari nama produk, jadi selalu sesuai judulnya.
   Jika produk punya URL foto sendiri (foto / fotos), foto itu yang dipakai. */
const JENIS_PRODUK = [
  ['tas-rajut', /\b(tas|tote|ransel)\b.*\brajut|\brajut\b.*\b(tas|tote|ransel)\b/],
  ['tas', /\b(tas|tote|ransel|slempang)\b/],
  ['cangkir', /\b(cangkir|gelas|mug|cawan)\b/],
  ['gelang', /\b(gelang|bracelet)\b/],
  ['kalung', /\b(kalung|liontin|necklace)\b/],
  ['mangkuk', /\b(mangkuk|mangkok|bowl)\b/],
  ['piring', /\b(piring|nampan|plate)\b/],
  ['pouch', /\b(pouch|dompet|kantong|pencil case)\b/],
  ['vas', /\b(vas|guci|vase|pot)\b/]
];
const JENIS_KATEGORI = { 1: 'tas', 2: 'cangkir', 3: 'gelang', 4: 'mangkuk', 5: 'pouch', 6: 'vas' };

function jenisProduk(nama, kategoriId) {
  const n = String(nama || '').toLowerCase();
  for (const [jenis, re] of JENIS_PRODUK) if (re.test(n)) return jenis;
  return JENIS_KATEGORI[kategoriId] || 'kotak';
}

function manik(cx, cy, r, warna) {
  return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${warna}"/><circle cx="${(cx - r * .3).toFixed(1)}" cy="${(cy - r * .3).toFixed(1)}" r="${(r * .28).toFixed(1)}" fill="#fff" opacity=".45"/>`;
}

const BENTUK = {
  'tas': { bg: '#f3e3cf', svg: () => `
    <defs><pattern id="w" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 10H20M10 0V20" stroke="#8a6a3b" stroke-width="3" opacity=".45"/></pattern></defs>
    <path d="M140 195C140 105 260 105 260 195" fill="none" stroke="#8a6a3b" stroke-width="14" stroke-linecap="round"/>
    <path d="M95 190H305L325 325Q326 336 314 336H86Q74 336 75 325Z" fill="#c9a36b"/>
    <path d="M95 190H305L325 325Q326 336 314 336H86Q74 336 75 325Z" fill="url(#w)"/>
    <rect x="86" y="190" width="228" height="22" rx="6" fill="#a8814a"/>` },
  'tas-rajut': { bg: '#d9e6ee', svg: () => `
    <defs><pattern id="k" width="16" height="18" patternUnits="userSpaceOnUse"><path d="M2 3L8 14L14 3" fill="none" stroke="#5f84a0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></pattern></defs>
    <path d="M130 205C108 85 292 85 270 205" fill="none" stroke="#6e7f8f" stroke-width="12" stroke-linecap="round"/>
    <path d="M100 195H300Q320 195 318 215L305 315Q303 332 285 332H115Q97 332 95 315L82 215Q80 195 100 195Z" fill="#8fb0c9"/>
    <path d="M100 195H300Q320 195 318 215L305 315Q303 332 285 332H115Q97 332 95 315L82 215Q80 195 100 195Z" fill="url(#k)"/>
    <circle cx="200" cy="222" r="10" fill="#f0e3c4"/>` },
  'cangkir': { bg: '#e3eadf', svg: () => `
    <path d="M282 196H302Q338 196 338 233Q338 272 296 272H268" fill="none" stroke="#e9e1cf" stroke-width="17" stroke-linecap="round"/>
    <path d="M120 170H280V250Q280 322 200 322Q120 322 120 250Z" fill="#efe7d6"/>
    <path d="M120 170H280V202Q252 228 226 202Q206 244 180 206Q150 232 120 202Z" fill="#7d9a78"/>
    <ellipse cx="200" cy="170" rx="80" ry="14" fill="#5f7c5b"/>
    <ellipse cx="200" cy="172" rx="70" ry="9" fill="#4a3426"/>` },
  'gelang': { bg: '#f3dcc8', svg: () => {
    const w = ['#c0623f', '#e0a458', '#8a9a5b', '#f0e0c0', '#7a4b3a']; let s = '<circle cx="200" cy="205" r="100" fill="none" stroke="#6b5a45" stroke-width="3"/>';
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; s += manik(200 + 100 * Math.cos(a), 205 + 100 * Math.sin(a), 19, w[i % 5]); }
    return s; } },
  'kalung': { bg: '#efe0e4', svg: () => {
    const w = ['#9b4f5f', '#e3b27a', '#6f8a7a', '#f2e6d0']; let s = '';
    for (let i = 0; i <= 16; i++) { const t = i / 16; s += manik(60 + 280 * t, 80 + 500 * t * (1 - t), 9 + 11 * Math.sin(Math.PI * t), w[i % 4]); }
    s += '<path d="M200 235L176 280Q200 318 224 280Z" fill="#9b4f5f"/><circle cx="200" cy="268" r="8" fill="#f2e6d0"/>'; return s; } },
  'mangkuk': { bg: '#e4eadd', svg: () => `
    <rect x="160" y="316" width="80" height="16" rx="5" fill="#bfb199"/>
    <path d="M80 190H320Q320 300 200 320Q80 300 80 190Z" fill="#d9cdb8"/>
    <path d="M92 232Q200 272 308 232" fill="none" stroke="#8a9a78" stroke-width="9"/>
    <ellipse cx="200" cy="190" rx="120" ry="22" fill="#b9a88c"/>
    <ellipse cx="200" cy="193" rx="108" ry="16" fill="#7d6a53"/>` },
  'piring': { bg: '#e6ede0', svg: () => `
    <ellipse cx="200" cy="246" rx="150" ry="48" fill="#b7ae98"/>
    <ellipse cx="200" cy="232" rx="150" ry="48" fill="#a6bb9a"/>
    <ellipse cx="200" cy="236" rx="104" ry="30" fill="#8fa884"/>
    <ellipse cx="200" cy="238" rx="94" ry="25" fill="#bccfb0" opacity=".75"/>` },
  'pouch': { bg: '#efdde8', svg: () => `
    <defs><pattern id="m" width="44" height="44" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="7" fill="#f8e3ee"/><circle cx="33" cy="33" r="7" fill="#f8e3ee"/><path d="M33 11l6 6-6 6-6-6z" fill="#c98aa9"/></pattern></defs>
    <rect x="70" y="150" width="260" height="172" rx="28" fill="#d9a7c0"/>
    <path d="M70 176H330V294Q330 322 302 322H98Q70 322 70 294Z" fill="url(#m)"/>
    <rect x="70" y="150" width="260" height="28" rx="14" fill="#b97a9c"/>
    <path d="M92 164H300" stroke="#f5e6ef" stroke-width="3" stroke-dasharray="6 5"/>
    <rect x="298" y="156" width="20" height="16" rx="4" fill="#f1d0e0"/>` },
  'vas': { bg: '#f3e8c4', svg: () => `
    <defs><pattern id="w" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 10H20M10 0V20" stroke="#8a6a3b" stroke-width="3" opacity=".45"/></pattern></defs>
    <path d="M200 124Q192 70 158 44M200 124Q206 62 244 40M200 124Q226 90 262 92" fill="none" stroke="#6f8a5b" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="158" cy="44" rx="9" ry="18" fill="#7d9a68" transform="rotate(-30 158 44)"/><ellipse cx="244" cy="40" rx="9" ry="18" fill="#7d9a68" transform="rotate(28 244 40)"/><ellipse cx="262" cy="92" rx="8" ry="16" fill="#7d9a68" transform="rotate(70 262 92)"/>
    <path d="M165 124H235Q240 154 232 178Q285 216 280 272Q276 328 200 331Q124 328 120 272Q115 216 168 178Q160 154 165 124Z" fill="#c9a36b"/>
    <path d="M165 124H235Q240 154 232 178Q285 216 280 272Q276 328 200 331Q124 328 120 272Q115 216 168 178Q160 154 165 124Z" fill="url(#w)"/>
    <ellipse cx="200" cy="124" rx="36" ry="8" fill="#a8814a"/><ellipse cx="200" cy="125" rx="29" ry="5" fill="#4a3a28"/>` },
  'kotak': { bg: '#efe6d6', svg: () => `
    <rect x="95" y="196" width="210" height="136" rx="10" fill="#d8b48a"/>
    <rect x="85" y="162" width="230" height="46" rx="10" fill="#c59a6a"/>
    <rect x="185" y="162" width="30" height="170" fill="#7d9a78"/>
    <ellipse cx="170" cy="146" rx="30" ry="18" fill="#7d9a78" transform="rotate(-20 170 146)"/><ellipse cx="230" cy="146" rx="30" ry="18" fill="#7d9a78" transform="rotate(20 230 146)"/><circle cx="200" cy="158" r="12" fill="#5f7c5b"/>` }
};

const _cacheIlustrasi = {};
function ilustrasi(jenis, varian = 0) {
  const k = jenis + varian; if (_cacheIlustrasi[k]) return _cacheIlustrasi[k];
  const b = BENTUK[jenis] || BENTUK.kotak;
  const tf = ['', 'translate(200 235) scale(1.55) translate(-200 -235)', 'translate(200 235) rotate(-7) scale(.92) translate(-200 -235)'][varian] || '';
  const lapis = varian === 1 ? '<rect width="400" height="400" fill="#000" opacity=".07"/>' : varian === 2 ? '<rect width="400" height="400" fill="url(#gl)"/>' : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="gl" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
    + `<rect width="400" height="400" fill="${b.bg}"/>${lapis}<rect y="338" width="400" height="62" fill="#000" opacity=".05"/>`
    + `<g${tf ? ` transform="${tf}"` : ''}><ellipse cx="200" cy="340" rx="130" ry="13" fill="#000" opacity=".13"/>${b.svg()}</g></svg>`;
  return (_cacheIlustrasi[k] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
}
