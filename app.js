'use strict';

const KEY = 'karyalokal_v4';
const SAH = ['dibayar', 'dikemas', 'dikirim', 'selesai'];           // status pesanan yang dihitung sebagai penjualan
const ONGKIR = { 'JNE Reguler': 15000, 'J&T Express': 12000, 'Pos Indonesia': 10000 };
const WARNA = ['#f3d9c4', '#d9e4d0', '#e9d4e4', '#d4e1ea', '#f1e3b8', '#e6d2c6'];
const EMOJI = ['👜', '🏺', '📿', '🥣', '🧶', '🕯️', '🎁', '🪵', '🌿', '🎨'];
const ARTISAN_LOGIN_ID = 1;                                          // artisan demo = "Rumah Sari"
const DEMO = {
  'pembeli@karyalokal.test': { password: 'pembeli123', role: 'user', nama: 'Pembeli Demo', tujuan: '#/' },
  'artisan@karyalokal.test': { password: 'artisan123', role: 'artisan', nama: 'Sari Pengrajin', tujuan: '#/artisan-panel' },
  'admin@karyalokal.test': { password: 'admin123', role: 'admin', nama: 'Administrator', tujuan: '#/admin' }
};
const BADGE = { disetujui: 'success', aktif: 'success', selesai: 'success', dibayar: 'success', sukses: 'success', dikemas: 'info', dikirim: 'info',
  menunggu: 'warning', menunggu_pembayaran: 'warning', pending: 'warning', revisi: 'warning', ditolak: 'danger', dibatalkan: 'danger', gagal: 'danger', nonaktif: 'secondary' };

/* ---------- Utilitas ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rp = n => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const hari = iso => new Date(iso).toLocaleDateString('sv-SE');       // yyyy-mm-dd (zona waktu lokal)
const tglIndo = iso => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const warnaKat = id => WARNA[(id - 1) % WARNA.length];
const badge = s => `<span class="badge rounded-pill text-bg-${BADGE[s] || 'secondary'}">${esc(String(s).replace(/_/g, ' '))}</span>`;
const nextId = arr => arr.reduce((m, x) => Math.max(m, x.id), 0) + 1;
const aid = () => (S.user && S.user.artisanId) || ARTISAN_LOGIN_ID;       // id artisan yang sedang login
async function sha(s) {                                                  // hash password akun yang didaftarkan
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 5381; for (const c of s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h; }
}

/* ---------- State ---------- */
function seedPesanan() {
  const t = d => new Date(Date.now() - d * 864e5).toISOString();
  const item = (id, qty) => { const p = PRODUK_AWAL.find(x => x.id === id); return { id, nama: p.nama, harga: p.harga, qty }; };
  const buat = (kode, d, items, status, metode) => {
    const sub = items.reduce((a, i) => a + i.harga * i.qty, 0);
    return { kode, tgl: t(d), pemilik: 'Pembeli Demo', nama: 'Pembeli Demo', telepon: '081234567890', alamat: 'Jl. Contoh No. 1, Surabaya',
             kurir: 'JNE Reguler', ongkir: 15000, total: sub + 15000, items, status, metode };
  };
  return [
    buat('KL0001A', 0, [item(1, 1), item(3, 2)], 'dibayar', 'QRIS'),
    buat('KL0002B', 3, [item(2, 1)], 'dikirim', 'Virtual Account'),
    buat('KL0003C', 8, [item(4, 3), item(6, 2)], 'selesai', 'E-Wallet'),
    buat('KL0004D', 1, [item(5, 1)], 'menunggu_pembayaran', null)
  ].map(o => { if (o.kode === 'KL0002B') o.kirim = { 2: { status: 'dikirim', resi: 'JNE0098765432' } }; return o; });
}
function seedUlasan() {
  const t = d => new Date(Date.now() - d * 864e5).toISOString();
  return [{ id: 1, produkId: 4, kode: 'KL0003C', pemilik: 'Pembeli Demo', nama: 'Pembeli Demo', bintang: 5, teks: 'Mangkuknya halus dan finishing-nya rapi. Cocok untuk sajian sehari-hari.', tgl: t(6), sembunyi: false, balasan: 'Terima kasih sudah memesan, semoga awet dipakai!' }];
}
function seedNotif() {
  const t = d => new Date(Date.now() - d * 36e5).toISOString();
  return [
    { id: 1, untuk: 'a:1', teks: 'Pesanan baru KL0001A siap dikemas.', href: '#/artisan-panel/pesanan', tgl: t(2), baca: false },
    { id: 2, untuk: 'admin', teks: 'Produk "Tas Rajut Mini" menunggu verifikasi.', href: '#/admin/verifikasi/menunggu', tgl: t(5), baca: false },
    { id: 3, untuk: 'admin', teks: 'Kayu Manis Studio mendaftar sebagai artisan.', href: '#/admin/artisan', tgl: t(8), baca: false },
    { id: 4, untuk: 'u:Pembeli Demo', teks: 'Pesanan KL0002B sudah dikirim (resi JNE0098765432). Konfirmasi jika sudah diterima.', href: '#/pesanan', tgl: t(10), baca: false }
  ];
}
function seed() {
  return { v: 1, user: null, wishlist: [], cart: [], kategori: clone(KATEGORI_AWAL), artisan: clone(ARTISAN_AWAL),
           produk: clone(PRODUK_AWAL), pesanan: seedPesanan(), akun: [], log: [], ulasan: seedUlasan(), notif: seedNotif() };
}
const KEY_USER = KEY + '_user';
const userSesi = () => { try { return JSON.parse(sessionStorage.getItem(KEY_USER)); } catch (e) { return null; } };
function load() {
  try { const r = JSON.parse(localStorage.getItem(KEY)); if (r && r.v === 1) { r.akun = r.akun || []; r.ulasan = r.ulasan || []; r.notif = r.notif || []; r.user = userSesi(); return r; } } catch (e) { /* abaikan */ }
  const n = seed(); n.user = userSesi(); return n;
}
let S = load();
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify({ ...S, user: null })); } catch (e) { /* penyimpanan penuh/diblokir */ }
  try { S.user ? sessionStorage.setItem(KEY_USER, JSON.stringify(S.user)) : sessionStorage.removeItem(KEY_USER); } catch (e) { /* abaikan */ }
};
function catat(aksi) { S.log.unshift({ aksi, tgl: new Date().toISOString(), oleh: S.user ? S.user.nama : 'sistem' }); S.log = S.log.slice(0, 30); }

/* ---------- Helper data ---------- */
const getProduk = id => S.produk.find(p => p.id === id);
const getArtisan = id => S.artisan.find(a => a.id === id);
const getKat = id => S.kategori.find(k => k.id === id);
const tampil = p => p.status === 'disetujui' && (getArtisan(p.artisanId) || {}).status === 'aktif';
const jmlCart = () => S.cart.reduce((a, c) => a + c.qty, 0);
function cartItems() {
  return S.cart.map(c => { const p = getProduk(c.id); return p && tampil(p) ? { ...p, qty: Math.min(c.qty, p.stok) } : null; })
               .filter(p => p && p.qty > 0);
}
function pesananSah(dari, sampai) {
  return S.pesanan.filter(o => SAH.includes(o.status) && (!dari || hari(o.tgl) >= dari) && (!sampai || hari(o.tgl) <= sampai));
}
/* ---------- Keterhubungan antar peran (pembeli - artisan - admin) ---------- */
const artOfItem = i => (getProduk(i.id) || {}).artisanId;
const artisanOrder = o => [...new Set(o.items.map(artOfItem).filter(Boolean))];
const kirimSt = (o, a) => (o.kirim && o.kirim[a]) || { status: ['dikemas', 'dikirim', 'selesai'].includes(o.status) ? o.status : 'dibayar', resi: '' };
function hitungStatus(o) {                                              // status pesanan = gabungan status kirim tiap artisan
  if (!['dibayar', 'dikemas', 'dikirim'].includes(o.status)) return;
  const st = artisanOrder(o).map(a => kirimSt(o, a).status);
  o.status = st.length && st.every(x => x === 'dikirim' || x === 'selesai') ? 'dikirim' : st.some(x => x !== 'dibayar') ? 'dikemas' : 'dibayar';
}
function infoKirim(o) {
  if (!SAH.includes(o.status)) return '';
  return artisanOrder(o).map(x => { const k = kirimSt(o, x), a = getArtisan(x); return `<div>${esc(a ? a.nama : '-')}: ${badge(k.status)}${k.resi ? ` <small class="text-secondary">resi ${esc(k.resi)}</small>` : ''}</div>`; }).join('');
}
function statArtisan(id) {
  let unit = 0, omzet = 0;
  pesananSah().forEach(o => o.items.forEach(i => { if (artOfItem(i) === id) { unit += i.qty; omzet += i.qty * i.harga; } }));
  return { unit, omzet };
}
const notif = (untuk, teks, href = '') => { S.notif.unshift({ id: nextId(S.notif), untuk, teks, href, tgl: new Date().toISOString(), baca: false }); S.notif = S.notif.slice(0, 120); };
const kunciSaya = () => !S.user ? '' : S.user.role === 'admin' ? 'admin' : S.user.role === 'artisan' ? 'a:' + aid() : 'u:' + S.user.nama;
const notifSaya = () => S.notif.filter(n => n.untuk === kunciSaya());
const jmlNotif = () => notifSaya().filter(n => !n.baca).length;
const ulasanProduk = id => S.ulasan.filter(u => u.produkId === id && !u.sembunyi);
const bintang = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const rata = l => l.length ? l.reduce((a, u) => a + u.bintang, 0) / l.length : 0;
const ratingMini = id => { const l = ulasanProduk(id); return l.length ? `<div class="small"><span class="bintang">★</span> ${rata(l).toFixed(1)} <span class="text-secondary">(${l.length})</span></div>` : ''; };
const ratingArtisan = id => { const l = S.ulasan.filter(u => !u.sembunyi && (getProduk(u.produkId) || {}).artisanId === id); return l.length ? ` · <span class="bintang">★</span> ${rata(l).toFixed(1)} (${l.length} ulasan)` : ''; };
function ulasanBlok(p) {
  const l = ulasanProduk(p.id).sort((a, b) => b.tgl.localeCompare(a.tgl));
  return `<section class="mt-4"><h2 class="h4">Ulasan pembeli ${l.length ? `<small class="text-secondary fs-6">· <span class="bintang">★</span> ${rata(l).toFixed(1)} dari ${l.length} ulasan</small>` : ''}</h2>
  ${l.length ? l.map(u => `<div class="card card-flat p-3 mb-2"><div class="d-flex justify-content-between"><b class="small">${esc(u.nama)}</b><small class="text-secondary">${tglIndo(u.tgl)}</small></div>
    <div class="bintang" aria-label="${u.bintang} dari 5">${bintang(u.bintang)}</div><p class="mb-1">${esc(u.teks)}</p>
    ${u.balasan ? `<div class="note-balas small"><b>Balasan artisan:</b> ${esc(u.balasan)}</div>` : ''}</div>`).join('')
    : '<div class="alert alert-light border">Belum ada ulasan. Pembeli bisa menulis ulasan setelah pesanan selesai.</div>'}</section>`;
}
const linkProduk = (p, teks) => p && tampil(p) ? `<a href="#/produk/${p.id}">${esc(teks ?? p.nama)}</a>` : esc(teks ?? (p ? p.nama : '-'));
const linkArtisan = a => a && a.status === 'aktif' ? `<a href="#/artisan/${a.id}">${esc(a.nama)}</a>` : esc(a ? a.nama : '-');
const linkKat = k => k ? `<a href="#/kategori/${k.id}">${esc(k.nama)}</a>` : '-';

/* ---------- Gambar produk ---------- */
// Foto buatan artisan dipakai bila ada; jika kosong gambar dibuat otomatis dari nama produk.
const fotoList = p => { const l = [p.foto, ...(p.fotos || [])].filter(Boolean); const j = jenisProduk(p.nama, p.kategoriId); return l.length ? l : [0, 1, 2].map(v => ilustrasi(j, v)); };
function fbImg(el) {                                                     // dipanggil bila URL foto gagal dimuat
  el.onerror = null; const p = getProduk(+el.dataset.pid);
  el.src = ilustrasi(p ? jenisProduk(p.nama, p.kategoriId) : 'kotak', 0);
}
const imgTag = (p, src, cls = '') => `<img class="${cls}" src="${esc(src)}" alt="${esc(p.nama)}" loading="lazy" data-pid="${p.id}" onerror="fbImg(this)">`;
const thumb = (p, rasio = 'ratio-4x3', extra = '') => `<div class="ratio ${rasio} thumb ${extra}">${imgTag(p, fotoList(p)[0])}</div>`;

function toast(msg) {
  $('#toastBody').textContent = msg;
  bootstrap.Toast.getOrCreateInstance($('#toast'), { delay: 2400 }).show();
}

/* ---------- Komponen UI ---------- */
const crumb = items => `<nav aria-label="breadcrumb"><ol class="breadcrumb small">${items.map(([l, h]) => h
  ? `<li class="breadcrumb-item"><a href="${h}">${esc(l)}</a></li>` : `<li class="breadcrumb-item active" aria-current="page">${esc(l)}</li>`).join('')}</ol></nav>`;
const kosong = (ikon, judul, teks, tombol = '') => `<div class="card card-flat text-center p-4 p-md-5"><i class="bi bi-${ikon} display-5 text-secondary"></i><h2 class="h4 mt-3">${esc(judul)}</h2><p class="text-secondary">${teks}</p><div class="d-flex gap-2 justify-content-center flex-wrap">${tombol}</div></div>`;
const stepper = n => `<ol class="stepper">${['Keranjang', 'Checkout', 'Pembayaran'].map((l, i) => {
  const isi = `<span class="no">${i + 1 < n ? '<i class="bi bi-check"></i>' : i + 1}</span>${l}`;
  const href = n === 2 && i === 0 ? '#/keranjang' : '';
  return `<li class="${i + 1 < n ? 'selesai' : i + 1 === n ? 'aktif' : ''}"${i + 1 === n ? ' aria-current="step"' : ''}>${href ? `<a href="${href}">${isi}</a>` : isi}</li>`; }).join('')}</ol>`;
const GRID = 'row row-cols-2 row-cols-md-3 row-cols-xl-4 g-3';
const isiGrid = (list, teks = 'Belum ada produk.') => list.length ? list.map(kartu).join('') : `<div class="col-12"><div class="alert alert-light border mb-0">${teks}</div></div>`;
const avatar = a => `<span class="avatar" style="background:${warnaKat(a.id)}" aria-hidden="true">${esc((a.nama || '?')[0].toUpperCase())}</span>`;

/* ---------- Navigasi ---------- */
const segmen = () => location.hash.replace(/^#\/?/, '').split('/')[0];
function renderNav() {
  const u = S.user, seg = segmen();
  const cur = href => seg === href.replace(/^#\/?/, '');
  const pill = n => n ? `<span class="badge rounded-pill text-bg-warning ms-1">${n}</span>` : '';
  const li = (href, label, extra = '') => `<li class="nav-item"><a class="nav-link${cur(href) ? ' active' : ''}" href="${href}"${cur(href) ? ' aria-current="page"' : ''}>${label}${extra}</a></li>`;
  let html = li('#/', 'Beranda') + li('#/kategori', 'Kategori') + li('#/artisan', 'Artisan')
    + li('#/wishlist', '<i class="bi bi-heart"></i> Wishlist', pill(S.wishlist.length)) + li('#/keranjang', '<i class="bi bi-bag"></i> Keranjang', pill(jmlCart()));
  if (u) {
    html += `<li class="nav-item dropdown ms-lg-2"><button type="button" class="nav-link dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false"><i class="bi bi-person-circle"></i> ${esc(u.nama.split(' ')[0])}</button>
      <ul class="dropdown-menu dropdown-menu-end">
        ${u.role === 'artisan' ? '<li><a class="dropdown-item" href="#/artisan-panel">Dashboard Artisan</a></li>' : ''}
        ${u.role === 'admin' ? '<li><a class="dropdown-item" href="#/admin">Admin Panel</a></li>' : ''}
        <li><a class="dropdown-item" href="#/pesanan">Pesanan saya</a></li>
        <li><hr class="dropdown-divider"></li>
        <li><button class="dropdown-item" data-act="logout">Keluar</button></li></ul></li>`;
  } else html += `<li class="nav-item ms-lg-2"><a class="btn btn-primary btn-sm" href="#/login">Masuk</a></li>`;
  $('#navList').innerHTML = html;
  const nb = $('#navBell'), n = u ? jmlNotif() : 0;
  if (nb) nb.innerHTML = u ? `<a class="btn btn-sm position-relative" href="#/notifikasi" aria-label="Notifikasi${n ? ', ' + n + ' belum dibaca' : ''}"><i class="bi bi-bell fs-5"></i>${n ? `<span class="badge rounded-pill text-bg-danger position-absolute top-0 start-100 translate-middle">${n}</span>` : ''}</a>` : '';
}
function renderBottomNav() {
  const u = S.user, seg = segmen();
  const akun = !u ? ['#/login', 'person', 'Masuk'] : u.role === 'admin' ? ['#/admin', 'person-gear', 'Admin'] : u.role === 'artisan' ? ['#/artisan-panel', 'shop', 'Toko'] : ['#/pesanan', 'receipt', 'Pesanan'];
  const items = [['#/', 'house', 'Beranda', 0], ['#/kategori', 'grid', 'Kategori', 0], ['#/wishlist', 'heart', 'Wishlist', S.wishlist.length], ['#/keranjang', 'bag', 'Keranjang', jmlCart()], [...akun, 0]];
  $('#bottomNav').innerHTML = items.map(([h, i, l, n]) => {
    const on = seg === h.replace(/^#\/?/, '');
    return `<a href="${h}" class="${on ? 'aktif' : ''}"${on ? ' aria-current="page"' : ''}><i class="bi bi-${i}${on ? '-fill' : ''}"></i>${l}${n ? `<span class="badge rounded-pill text-bg-warning">${n}</span>` : ''}</a>`;
  }).join('');
}
const renderBar = () => { renderNav(); renderBottomNav(); };
function renderFooter() {
  $('#footer').innerHTML = `<div class="container py-4"><div class="row g-4">
    <div class="col-md-5"><strong class="font-display fs-5">Karya Lokal</strong><p class="mt-1 mb-0">Tempat bertemunya karya tangan dan cerita para pembuatnya.</p></div>
    <div class="col-6 col-md-3"><h6>Jelajahi</h6><ul class="list-unstyled mb-0">
      ${S.kategori.slice(0, 6).map(k => `<li><a href="#/kategori/${k.id}">${esc(k.nama)}</a></li>`).join('')}<li><a href="#/artisan">Semua artisan</a></li></ul></div>
    <div class="col-6 col-md-4"><h6>Bantuan</h6><ul class="list-unstyled mb-0">
      <li><a href="#/bantuan">Bantuan &amp; FAQ</a></li><li><a href="#/pesanan">Pesanan saya</a></li><li><a href="#/daftar">Jadi artisan</a></li>
      <li class="mt-2">karyalokaljaya@gmail.com</li><li>Senin–Jumat, 09.00–17.00 WIB</li></ul></div></div></div>`;
}

/* ---------- Tampilan: Pembeli ---------- */
const F = { q: '', kat: 0, urut: 'terbaru' };      // filter beranda

function vBeranda() {
  const top = S.produk.filter(tampil).sort((a, b) => b.terjual - a.terjual).slice(0, 3);
  return `
  <section class="hero rounded-4 p-4 p-md-5 mb-4"><div class="row align-items-center g-4">
    <div class="col-lg-7">
      <h1 class="display-6 mb-2">Temukan karya yang punya cerita.</h1>
      <p class="text-secondary mb-4">Produk handmade dari artisan lokal.</p>
      <div class="row g-2">
        <div class="col-12 col-md-6"><input id="fq" type="search" class="form-control" placeholder="Cari produk..." value="${esc(F.q)}" aria-label="Cari produk"></div>
        <div class="col-7 col-md-3"><select id="fkat" class="form-select" aria-label="Kategori"><option value="0">Semua kategori</option>
          ${S.kategori.map(k => `<option value="${k.id}" ${F.kat === k.id ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></div>
        <div class="col-5 col-md-3"><select id="furut" class="form-select" aria-label="Urutkan">
          ${[['terbaru', 'Terbaru'], ['termurah', 'Termurah'], ['termahal', 'Termahal'], ['populer', 'Terlaris']].map(([v, l]) => `<option value="${v}" ${F.urut === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>
    </div>
    ${top.length === 3 ? `<div class="col-lg-5 d-none d-lg-block"><div class="hero-collage">${top.map(p => `<a href="#/produk/${p.id}" aria-label="${esc(p.nama)}">${imgTag(p, fotoList(p)[0])}</a>`).join('')}</div></div>` : ''}
  </div></section>
  <div class="chips mb-4" aria-label="Kategori">${S.kategori.map(k => `<a class="chip" href="#/kategori/${k.id}">${esc(k.nama)}</a>`).join('')}<a class="chip" href="#/artisan">Para artisan</a></div>
  <div class="d-flex justify-content-between align-items-baseline mb-2"><h2 class="h4 mb-0">Semua karya</h2><small id="hasil" class="text-secondary"></small></div>
  <div id="grid" class="${GRID}"></div>`;
}
function renderGrid() {
  const q = F.q.trim().toLowerCase();
  const list = S.produk.filter(tampil)
    .filter(p => !F.kat || p.kategoriId === F.kat)
    .filter(p => !q || [p.nama, p.deskripsi, p.bahan, (getKat(p.kategoriId) || {}).nama, (getArtisan(p.artisanId) || {}).nama].join(' ').toLowerCase().includes(q));
  const urut = { terbaru: (a, b) => b.id - a.id, termurah: (a, b) => a.harga - b.harga, termahal: (a, b) => b.harga - a.harga, populer: (a, b) => b.terjual - a.terjual };
  list.sort(urut[F.urut] || urut.terbaru);
  $('#grid').innerHTML = isiGrid(list, 'Belum ada produk yang cocok. Coba kata kunci lain atau <a href="#/kategori">lihat semua kategori</a>.');
  $('#hasil').textContent = list.length + ' produk';
}
function kartu(p) {
  const a = getArtisan(p.artisanId), k = getKat(p.kategoriId), fav = S.wishlist.includes(p.id);
  return `<div class="col"><article class="card produk h-100">
    <div class="position-relative"><a href="#/produk/${p.id}" aria-label="Lihat ${esc(p.nama)}">${thumb(p)}</a>
      <button class="btn btn-light btn-sm rounded-circle wish" data-act="wish" data-id="${p.id}" aria-label="${fav ? 'Hapus dari' : 'Tambah ke'} wishlist" aria-pressed="${fav}"><i class="bi bi-heart${fav ? '-fill' : ''}"></i></button>
      ${p.stok < 1 ? '<span class="badge text-bg-light habis">Stok habis</span>' : ''}</div>
    <div class="card-body d-flex flex-column p-3">
      <div class="small text-secondary">${linkKat(k)}</div>
      <h3 class="h6 my-1"><a href="#/produk/${p.id}">${esc(p.nama)}</a></h3>
      <div class="small">oleh ${linkArtisan(a)}</div>
      ${ratingMini(p.id)}
      <div class="harga mt-2">${rp(p.harga)}</div>
      <small class="text-secondary mb-2">${p.stok > 0 ? 'Sisa stok: ' + p.stok : 'Stok habis'}</small>
      <div class="d-flex gap-2 mt-auto">
        <button class="btn btn-primary btn-sm flex-fill" data-act="tambahCepat" data-id="${p.id}" ${p.stok < 1 ? 'disabled' : ''}><i class="bi bi-bag-plus"></i> Keranjang</button>
        <a class="btn btn-outline-primary btn-sm" href="#/produk/${p.id}">Detail</a>
      </div>
    </div></article></div>`;
}

function galeri(p) {
  const l = fotoList(p); if (l.length < 2) return '';
  return `<div class="galeri d-flex gap-2 mt-2 flex-wrap">${l.map((u, i) => `<button type="button" class="${i ? '' : 'aktif'}" data-act="foto" data-src="${esc(u)}" aria-label="Lihat foto ${i + 1}"><img src="${esc(u)}" alt="" loading="lazy" data-pid="${p.id}" onerror="fbImg(this)"></button>`).join('')}</div>`;
}

function vKategori(id) {
  if (!id) return `${crumb([['Beranda', '#/'], ['Kategori']])}<h2 class="mb-3">Kategori</h2>
    <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">${S.kategori.map(k => {
      const ps = S.produk.filter(p => p.kategoriId === k.id && tampil(p));
      return `<div class="col"><a class="card kat h-100 p-3 p-md-4" href="#/kategori/${k.id}" style="background:${warnaKat(k.id)}">
        <div class="d-flex justify-content-between align-items-center"><div><h3 class="h5 mb-1">${esc(k.nama)}</h3><small>${ps.length} produk</small></div>
        <div class="d-flex ps-3">${ps.slice(0, 3).map(p => imgTag(p, fotoList(p)[0], 'mini')).join('')}</div></div></a></div>`;
    }).join('')}</div>`;
  const k = getKat(+id);
  if (!k) return kosong('grid', 'Kategori tidak ditemukan', 'Kategori ini mungkin sudah dihapus.', '<a class="btn btn-primary" href="#/kategori">Semua kategori</a>');
  const list = S.produk.filter(p => p.kategoriId === k.id && tampil(p));
  return `${crumb([['Beranda', '#/'], ['Kategori', '#/kategori'], [k.nama]])}<h2 class="mb-3">${esc(k.nama)}</h2>
    <div class="chips mb-3">${S.kategori.map(x => `<a class="chip ${x.id === k.id ? 'aktif' : ''}" href="#/kategori/${x.id}">${esc(x.nama)}</a>`).join('')}</div>
    <div class="${GRID}">${isiGrid(list, 'Belum ada produk di kategori ini. <a href="#/">Lihat semua produk</a>.')}</div>`;
}

function vBantuan() {
  const q = [
    ['Bagaimana cara memesan?', 'Pilih produk, masukkan ke keranjang, isi alamat dan pilih kurir di halaman checkout, lalu lanjutkan ke pembayaran.'],
    ['Metode pembayaran apa yang tersedia?', 'Virtual Account, e-wallet, dan QRIS. Di versi demo ini pembayaran hanya simulasi dan tidak ada data kartu yang diminta.'],
    ['Berapa ongkos kirim?', 'Tergantung kurir yang dipilih saat checkout. Total biaya ditampilkan sebelum pesanan dibuat.'],
    ['Di mana saya melihat status pesanan?', 'Masuk ke akun, lalu buka menu Pesanan.'],
    ['Bagaimana menjadi artisan?', 'Buka halaman Daftar dan pilih peran Artisan. Admin akan mengaktifkan akun, setelah itu Anda dapat mengajukan produk untuk diverifikasi.'],
    ['Mengapa produk saya belum tampil?', 'Produk baru tampil setelah admin menyetujuinya. Jika diminta revisi, catatan admin muncul di dashboard artisan.']
  ];
  return `<div class="mx-auto" style="max-width:720px">${crumb([['Beranda', '#/'], ['Bantuan']])}<h2>Bantuan</h2>
    <div class="accordion mb-3" id="faq">${q.map(([x, y], i) => `<div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button ${i ? 'collapsed' : ''}" type="button" data-bs-toggle="collapse" data-bs-target="#f${i}" aria-expanded="${i ? 'false' : 'true'}">${esc(x)}</button></h3>
      <div id="f${i}" class="accordion-collapse collapse ${i ? '' : 'show'}" data-bs-parent="#faq"><div class="accordion-body text-secondary">${esc(y)}</div></div></div>`).join('')}</div>
    <p class="small text-secondary">Butuh bantuan lain? Hubungi karyalokaljaya@gmail.com, Senin–Jumat 09.00–17.00 WIB. Ingin berjualan? <a href="#/daftar">Daftar sebagai artisan</a>.</p></div>`;
}

function vDaftar() {
  return `<div class="mx-auto" style="max-width:560px"><h2>Daftar akun</h2>
    <form class="card card-flat p-4" data-form="daftar" novalidate><div id="rerr"></div>
      <div class="mb-3"><label class="form-label" for="rp">Daftar sebagai</label><select id="rp" name="peran" class="form-select"><option value="pembeli">Pembeli</option><option value="artisan">Artisan / pembuat</option></select></div>
      <div class="mb-3"><label class="form-label" for="rn">Nama lengkap</label><input id="rn" name="nama" class="form-control" required></div>
      <div class="mb-3"><label class="form-label" for="re">Email</label><input id="re" name="email" type="email" class="form-control" autocomplete="username" required></div>
      <div class="mb-3"><label class="form-label" for="rw">Password (minimal 6 karakter)</label><input id="rw" name="password" type="password" class="form-control" autocomplete="new-password" required></div>
      <div id="fartisan" hidden>
        <div class="mb-3"><label class="form-label" for="rt">Nama toko / usaha</label><input id="rt" name="toko" class="form-control"></div>
        <div class="row"><div class="col-sm-6 mb-3"><label class="form-label" for="rk">Keahlian</label><input id="rk" name="keahlian" class="form-control"></div>
          <div class="col-sm-6 mb-3"><label class="form-label" for="rc">Kota</label><input id="rc" name="kota" class="form-control"></div></div>
        <div class="mb-3"><label class="form-label" for="rb">Cerita pembuat</label><textarea id="rb" name="bio" rows="3" class="form-control"></textarea></div>
        <div class="alert alert-secondary small">Akun artisan diaktifkan admin lebih dulu sebelum dapat mengajukan produk.</div>
      </div>
      <button class="btn btn-primary w-100">Daftar</button>
      <p class="small text-secondary text-center mt-3 mb-0">Sudah punya akun? <a href="#/login">Masuk</a></p>
    </form></div>`;
}

function vProduk(id) {
  const p = getProduk(+id);
  if (!p || !tampil(p)) return kosong('search', 'Produk tidak ditemukan', 'Produk ini belum tampil atau sudah tidak tersedia.', '<a class="btn btn-primary" href="#/">Lihat semua produk</a>');
  const a = getArtisan(p.artisanId), k = getKat(p.kategoriId), fav = S.wishlist.includes(p.id);
  const lain = S.produk.filter(x => x.artisanId === p.artisanId && x.id !== p.id && tampil(x)).slice(0, 4);
  const sekat = S.produk.filter(x => x.kategoriId === p.kategoriId && x.id !== p.id && tampil(x) && !lain.includes(x)).slice(0, 4);
  return `${crumb([['Beranda', '#/'], ['Kategori', '#/kategori'], [k ? k.nama : 'Kategori', k ? '#/kategori/' + k.id : ''], [p.nama]])}
  <div class="row g-4">
    <div class="col-md-6"><div class="ratio ratio-1x1 thumb bulat" id="fotoUtama">${imgTag(p, fotoList(p)[0])}</div>${galeri(p)}</div>
    <div class="col-md-6">
      <div class="small mb-1">${linkKat(k)}</div>
      <h1 class="h2">${esc(p.nama)}</h1>
      <div class="harga fs-3">${rp(p.harga)}</div><div class="mb-2">${ratingMini(p.id)}</div>
      <p>${esc(p.deskripsi)}</p>
      <dl class="row small mb-3"><dt class="col-4">Bahan</dt><dd class="col-8">${esc(p.bahan || '-')}</dd><dt class="col-4">Ukuran</dt><dd class="col-8">${esc(p.ukuran || '-')}</dd>
        <dt class="col-4">Stok</dt><dd class="col-8">${p.stok > 0 ? p.stok + ' tersedia' : 'Habis'}</dd><dt class="col-4">Terjual</dt><dd class="col-8">${p.terjual}</dd>
        <dt class="col-4">Dibuat oleh</dt><dd class="col-8 mb-0">${linkArtisan(a)}</dd></dl>
      ${p.stok > 0 ? `<div class="row g-2 mb-2"><div class="col-4 col-sm-3"><input id="qty" type="number" class="form-control" min="1" max="${p.stok}" value="1" aria-label="Jumlah"></div>
        <div class="col"><button class="btn btn-primary w-100" data-act="tambah" data-id="${p.id}"><i class="bi bi-bag-plus"></i> Masukkan ke keranjang</button></div></div>
        <button class="btn btn-outline-primary w-100 mb-2" data-act="beliSekarang" data-id="${p.id}">Beli sekarang</button>` : '<div class="alert alert-warning">Stok habis. Simpan ke wishlist untuk dilihat lagi nanti.</div>'}
      <button class="btn btn-outline-secondary btn-sm" data-act="wish" data-id="${p.id}" aria-pressed="${fav}"><i class="bi bi-heart${fav ? '-fill' : ''}"></i> <span class="lbl">${fav ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}</span></button>
    </div>
  </div>
  <div class="card card-flat mt-4 p-3 p-md-4"><div class="d-flex gap-3 align-items-start">${avatar(a)}<div>
    <h2 class="h5 mb-1">Tentang artisan: <a href="#/artisan/${a.id}">${esc(a.nama)}</a></h2>
    <p class="mb-1">${esc(a.bio)}</p><small class="text-secondary">${esc(a.keahlian)} · ${esc(a.kota)}</small></div></div></div>
  ${ulasanBlok(p)}
  ${lain.length ? `<h2 class="h4 mt-4">Karya lain dari ${esc(a.nama)}</h2><div class="${GRID}">${lain.map(kartu).join('')}</div>` : ''}
  ${sekat.length ? `<h2 class="h4 mt-4">Lainnya di ${esc(k ? k.nama : 'kategori ini')}</h2><div class="${GRID}">${sekat.map(kartu).join('')}</div>` : ''}`;
}

function vArtisan(id) {
  if (!id) {
    const aktif = S.artisan.filter(a => a.status === 'aktif');
    return `${crumb([['Beranda', '#/'], ['Artisan']])}<h2 class="mb-1">Para artisan</h2><p class="text-secondary">Kenali pembuat di balik setiap karya.</p>
    <div class="row row-cols-1 row-cols-md-2 g-3">${aktif.map(a => {
      const ps = S.produk.filter(p => p.artisanId === a.id && tampil(p));
      return `<div class="col"><div class="card card-flat h-100 p-3"><div class="d-flex gap-3">${avatar(a)}<div class="flex-grow-1">
        <h3 class="h5 mb-0"><a class="text-reset text-decoration-none" href="#/artisan/${a.id}">${esc(a.nama)}</a></h3>
        <small class="text-secondary">${esc(a.keahlian)} · ${esc(a.kota)}</small><p class="small mt-2 mb-2">${esc(a.bio)}</p>
        <div class="d-flex align-items-center gap-2 flex-wrap">${ps.slice(0, 3).map(p => `<a href="#/produk/${p.id}" style="width:48px">${thumb(p, 'ratio-1x1', 'bulat')}</a>`).join('')}
        <a class="btn btn-outline-primary btn-sm ms-auto" href="#/artisan/${a.id}">Lihat ${ps.length} karya</a></div></div></div></div></div>`;
    }).join('') || '<div class="col"><div class="alert alert-light border">Belum ada artisan aktif.</div></div>'}</div>`;
  }
  const a = getArtisan(+id);
  if (!a || a.status !== 'aktif') return kosong('person', 'Artisan tidak ditemukan', 'Toko ini belum aktif atau tidak tersedia.', '<a class="btn btn-primary" href="#/artisan">Semua artisan</a>');
  const list = S.produk.filter(p => p.artisanId === a.id && tampil(p));
  const kats = [...new Set(list.map(p => p.kategoriId))].map(getKat).filter(Boolean);
  return `${crumb([['Beranda', '#/'], ['Artisan', '#/artisan'], [a.nama]])}
    <section class="hero rounded-4 p-4 p-md-5 mb-4"><div class="d-flex gap-3 align-items-start">${avatar(a)}<div>
      <h1 class="h2 mb-1">${esc(a.nama)}</h1><p class="mb-2">${esc(a.bio)}</p>
      <small class="text-secondary">${esc(a.keahlian)} · ${esc(a.kota)} · ${list.length} karya${ratingArtisan(a.id)}</small>
      ${kats.length ? `<div class="mt-2 d-flex gap-2 flex-wrap">${kats.map(k => `<a class="chip" href="#/kategori/${k.id}">${esc(k.nama)}</a>`).join('')}</div>` : ''}</div></div></section>
    <h2 class="h4">Daftar karya</h2><div class="${GRID}">${isiGrid(list, 'Belum ada karya yang tampil.')}</div>`;
}

function vWishlist() {
  const list = S.wishlist.map(getProduk).filter(p => p && tampil(p));
  return `${crumb([['Beranda', '#/'], ['Wishlist']])}<h2 class="mb-3">Wishlist saya</h2>` + (list.length ? `<div class="${GRID}">${list.map(kartu).join('')}</div>`
    : kosong('heart', 'Wishlist masih kosong', 'Tekan ikon hati pada produk untuk menyimpannya di sini.', '<a class="btn btn-primary" href="#/">Lihat produk</a><a class="btn btn-outline-primary" href="#/kategori">Jelajahi kategori</a>'));
}

function vKeranjang() {
  const items = cartItems(), sub = items.reduce((a, i) => a + i.harga * i.qty, 0);
  if (!items.length) return `${stepper(1)}<h2 class="mb-3">Keranjang</h2>` + kosong('bag', 'Keranjang masih kosong', 'Pilih produk yang kamu suka, lalu masukkan ke keranjang.',
    `<a class="btn btn-primary" href="#/">Lihat produk</a>${S.wishlist.length ? '<a class="btn btn-outline-primary" href="#/wishlist">Buka wishlist</a>' : ''}`);
  return `${stepper(1)}<h2 class="mb-3">Keranjang</h2>
  <div class="row g-4"><div class="col-lg-8">
    <div class="card card-flat"><ul class="list-group list-group-flush">
    ${items.map(i => `<li class="list-group-item bg-transparent p-3"><div class="d-flex gap-3">
      <a href="#/produk/${i.id}" class="flex-none" style="width:84px;flex:none" aria-label="${esc(i.nama)}">${thumb(i, 'ratio-1x1', 'bulat')}</a>
      <div class="flex-grow-1"><div class="d-flex justify-content-between gap-2"><div><a class="fw-semibold text-decoration-none" href="#/produk/${i.id}">${esc(i.nama)}</a>
        <div class="small text-secondary">${linkKat(getKat(i.kategoriId))} · ${esc((getArtisan(i.artisanId) || {}).nama || '')}</div><div class="small">${rp(i.harga)}</div></div>
        <div class="fw-semibold text-end">${rp(i.harga * i.qty)}</div></div>
        <div class="d-flex align-items-center gap-2 mt-2"><input type="number" class="form-control form-control-sm" style="width:84px" min="1" max="${i.stok}" value="${i.qty}" data-act="qty" data-id="${i.id}" aria-label="Jumlah ${esc(i.nama)}">
          <small class="text-secondary">maks. ${i.stok}</small><button class="btn btn-sm btn-outline-danger ms-auto" data-act="hapusCart" data-id="${i.id}"><i class="bi bi-trash"></i> Hapus</button></div></div></div></li>`).join('')}
    </ul></div><a class="d-inline-block mt-3" href="#/"><i class="bi bi-arrow-left"></i> Lanjut belanja</a></div>
  <div class="col-lg-4"><div class="card card-flat p-3 p-md-4 admin-wrap"><h3 class="h5">Ringkasan</h3>
    <div class="d-flex justify-content-between py-1"><span>Subtotal (${jmlCart()} barang)</span><b>${rp(sub)}</b></div>
    <p class="small text-secondary">Ongkos kirim dihitung di halaman checkout.</p>
    <a class="btn btn-primary w-100" href="#/checkout">Lanjut ke checkout</a></div></div></div>`;
}

let nextHash = '';                          // tujuan setelah login (misalnya checkout)
function vCheckout() {
  if (!S.user) { flashLogin = 'Masuk dulu untuk melanjutkan checkout.'; nextHash = '#/checkout'; return redirect('#/login'); }
  const items = cartItems(), sub = items.reduce((a, i) => a + i.harga * i.qty, 0);
  if (!items.length) return redirect('#/keranjang');
  const prev = [...S.pesanan].reverse().find(o => o.pemilik === S.user.nama) || {};
  return `${stepper(2)}<h2 class="mb-3">Checkout</h2>
  <div class="row g-4">
    <div class="col-lg-7"><form class="card card-flat p-3 p-md-4" data-form="checkout" novalidate>
      <div id="cerr"></div>
      <div class="mb-3"><label class="form-label" for="cn">Nama penerima</label><input id="cn" name="nama" class="form-control" value="${esc(prev.nama || S.user.nama)}" required></div>
      <div class="mb-3"><label class="form-label" for="ct">Telepon</label><input id="ct" name="telepon" class="form-control" inputmode="tel" value="${esc(prev.telepon || '')}" required></div>
      <div class="mb-3"><label class="form-label" for="ca">Alamat lengkap</label><textarea id="ca" name="alamat" rows="3" class="form-control" required>${esc(prev.alamat || '')}</textarea></div>
      <div class="mb-3"><label class="form-label" for="ck">Pengiriman</label><select id="ck" name="kurir" class="form-select">
        ${Object.entries(ONGKIR).map(([k, v]) => `<option value="${esc(k)}">${esc(k)} (${rp(v)})</option>`).join('')}</select></div>
      <button class="btn btn-primary w-100">Buat pesanan &amp; lanjut bayar</button>
    </form><a class="d-inline-block mt-3" href="#/keranjang"><i class="bi bi-arrow-left"></i> Kembali ke keranjang</a></div>
    <div class="col-lg-5"><div class="card card-flat p-3 p-md-4 admin-wrap"><h3 class="h5">Ringkasan</h3>
      ${items.map(i => `<div class="d-flex gap-2 align-items-center py-2 border-bottom"><a href="#/produk/${i.id}" style="width:48px;flex:none">${thumb(i, 'ratio-1x1', 'bulat')}</a>
        <div class="flex-grow-1 small"><a class="text-decoration-none" href="#/produk/${i.id}">${esc(i.nama)}</a><div class="text-secondary">× ${i.qty}</div></div><b class="small">${rp(i.harga * i.qty)}</b></div>`).join('')}
      <div class="d-flex justify-content-between pt-3"><span>Subtotal</span><span>${rp(sub)}</span></div>
      <div class="d-flex justify-content-between"><span>Ongkir</span><span id="rOngkir">-</span></div>
      <div class="d-flex justify-content-between fw-bold border-top mt-2 pt-2"><span>Total</span><span id="rTotal">-</span></div>
    </div></div>
  </div>`;
}
function afterCheckout() {
  const k = $('#ck'); if (!k) return;
  const sub = cartItems().reduce((a, i) => a + i.harga * i.qty, 0);
  const hit = () => { const o = ONGKIR[k.value]; $('#rOngkir').textContent = rp(o); $('#rTotal').textContent = rp(sub + o); };
  k.addEventListener('change', hit); hit();
}

function vBayar(kode) {
  const o = S.pesanan.find(x => x.kode === kode && S.user && x.pemilik === S.user.nama);
  if (!o) return kosong('receipt', 'Pesanan tidak ditemukan', 'Pastikan kamu masuk dengan akun yang membuat pesanan ini.', '<a class="btn btn-primary" href="#/pesanan">Pesanan saya</a>');
  return `<div class="mx-auto" style="max-width:520px">${stepper(3)}<h2>Pembayaran</h2><div class="card card-flat p-3 p-md-4">
    <p class="mb-1">Kode pesanan: <b>${esc(o.kode)}</b></p><p class="harga fs-3">${rp(o.total)}</p>
    <ul class="small text-secondary ps-3">${o.items.map(i => `<li>${linkProduk(getProduk(i.id), i.nama)} × ${i.qty}</li>`).join('')}</ul>
    ${o.status !== 'menunggu_pembayaran' ? `<p>Status: ${badge(o.status)}</p><a class="btn btn-primary" href="#/pesanan">Lihat pesanan</a>` : `
      <div class="alert alert-secondary small">Mode simulasi: tidak ada uang sungguhan dan tidak ada data kartu yang diminta.</div>
      <form data-form="bayar" data-kode="${esc(o.kode)}">
        ${['Virtual Account', 'E-Wallet', 'QRIS'].map((m, i) => `<div class="form-check mb-2"><input class="form-check-input" type="radio" name="metode" id="m${i}" value="${m}" ${i ? '' : 'checked'}><label class="form-check-label fw-normal" for="m${i}">${m}</label></div>`).join('')}
        <button class="btn btn-primary w-100 mt-2">Bayar sekarang</button></form>`}
  </div><a class="d-inline-block mt-3" href="#/pesanan">Lihat semua pesanan</a></div>`;
}

function formUlasan(o, i) {
  const idc = `ul-${o.kode}-${i.id}`;
  return `<div class="mt-1 ms-5 ps-2"><button class="btn btn-outline-secondary btn-sm" type="button" data-bs-toggle="collapse" data-bs-target="#${idc}">Beri ulasan</button>
    <form id="${idc}" class="collapse mt-2" data-form="ulasan" data-kode="${esc(o.kode)}" data-pid="${i.id}"><div class="row g-2">
      <div class="col-sm-3"><select name="bintang" class="form-select form-select-sm" aria-label="Bintang">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${'★'.repeat(n)} (${n})</option>`).join('')}</select></div>
      <div class="col-sm-7"><input name="teks" class="form-control form-control-sm" placeholder="Ceritakan pengalamanmu" aria-label="Ulasan" required></div>
      <div class="col-sm-2"><button class="btn btn-primary btn-sm w-100">Kirim</button></div></div></form></div>`;
}
function vPesanan() {
  if (!S.user) { flashLogin = 'Masuk untuk melihat pesanan kamu.'; nextHash = '#/pesanan'; return redirect('#/login'); }
  const list = S.pesanan.filter(o => o.pemilik === S.user.nama).sort((a, b) => b.tgl.localeCompare(a.tgl));
  return `${crumb([['Beranda', '#/'], ['Pesanan']])}<h2 class="mb-3">Pesanan saya</h2>` + (list.length ? list.map(o => `
    <div class="card card-flat p-3 mb-3">
      <div class="d-flex justify-content-between align-items-start gap-2"><div><b>${esc(o.kode)}</b><div class="small text-secondary">${tglIndo(o.tgl)}</div></div>${badge(o.status)}</div>
      <ul class="list-unstyled my-3">${o.items.map(i => { const p = getProduk(i.id), ul = S.ulasan.find(u => u.kode === o.kode && u.produkId === i.id); return `<li class="mb-3">
        <div class="d-flex gap-2 align-items-center">${p ? `<a href="${tampil(p) ? '#/produk/' + p.id : '#/'}" style="width:44px;flex:none">${thumb(p, 'ratio-1x1', 'bulat')}</a>` : ''}
        <div class="flex-grow-1 small">${linkProduk(p, i.nama)} <span class="text-secondary">× ${i.qty}</span></div><span class="small">${rp(i.harga * i.qty)}</span></div>
        ${o.status === 'selesai' ? (ul ? `<div class="small mt-1 ms-5 ps-2"><span class="bintang">${bintang(ul.bintang)}</span> ${esc(ul.teks)} ${ul.sembunyi ? '<span class="badge text-bg-secondary">disembunyikan admin</span>' : ''}${ul.balasan ? `<div class="note-balas mt-1"><b>Balasan artisan:</b> ${esc(ul.balasan)}</div>` : ''}</div>` : formUlasan(o, i)) : ''}</li>`; }).join('')}</ul>
      <div class="small">Ongkir (${esc(o.kurir)}): ${rp(o.ongkir)} · <b>Total: ${rp(o.total)}</b></div>
      <div class="small text-secondary">Pembayaran: ${esc(o.metode || '-')}</div>
      ${SAH.includes(o.status) ? `<div class="small mt-2"><b>Pengiriman</b>${infoKirim(o)}</div>` : ''}
      <div class="d-flex gap-2 flex-wrap mt-3">
        ${o.status === 'menunggu_pembayaran' ? `<a class="btn btn-primary btn-sm" href="#/bayar/${esc(o.kode)}">Bayar sekarang</a>` : ''}
        ${o.status === 'dikirim' ? `<button class="btn btn-primary btn-sm" data-act="terima" data-kode="${esc(o.kode)}"><i class="bi bi-box-seam"></i> Pesanan diterima</button>` : ''}
        <button class="btn btn-outline-primary btn-sm" data-act="beliLagi" data-kode="${esc(o.kode)}"><i class="bi bi-arrow-repeat"></i> Beli lagi</button></div>
    </div>`).join('') : kosong('receipt', 'Belum ada pesanan', 'Pesanan yang kamu buat akan muncul di sini.', '<a class="btn btn-primary" href="#/">Mulai belanja</a>'));
}
function vNotif() {
  if (!S.user) { flashLogin = 'Masuk untuk melihat notifikasi.'; nextHash = '#/notifikasi'; return redirect('#/login'); }
  const l = notifSaya();
  const html = `<div class="d-flex justify-content-between align-items-center mb-3"><h2 class="mb-0">Notifikasi</h2>${l.length ? '<button class="btn btn-outline-secondary btn-sm" data-act="notifHapus">Hapus semua</button>' : ''}</div>`
    + (l.length ? `<div class="list-group">${l.map(n => `<a class="list-group-item list-group-item-action d-flex gap-3 ${n.baca ? '' : 'bg-light fw-semibold'}" href="${esc(n.href || '#/notifikasi')}"><i class="bi bi-bell${n.baca ? '' : '-fill'} text-secondary"></i>
        <div class="flex-grow-1">${esc(n.teks)}<div class="small text-secondary fw-normal">${tglIndo(n.tgl)}</div></div></a>`).join('')}</div>`
      : kosong('bell', 'Belum ada notifikasi', 'Kabar tentang pesanan, produk, dan ulasan akan muncul di sini.'));
  l.forEach(n => { n.baca = true; }); save();
  return html;
}

let flashLogin = '';
function vLogin() {
  const msg = flashLogin; flashLogin = '';
  return `<section class="row g-4 g-lg-5 align-items-center mx-auto" style="max-width:960px">
    <div class="col-lg-6 order-2 order-lg-1"><span class="small fw-bold text-uppercase" style="color:var(--clay);letter-spacing:1.5px">Selamat datang kembali</span><h1 class="h1 my-2">Masuk ke Karya Lokal</h1>
      <p class="text-secondary">Gunakan akun demo di bawah untuk mencoba fitur pembeli, artisan, atau admin. Tekan salah satu untuk mengisi form otomatis.</p>
      <div class="d-grid gap-2 mt-3">
        ${[['Pembeli', 'pembeli@karyalokal.test'], ['Artisan', 'artisan@karyalokal.test'], ['Admin', 'admin@karyalokal.test']].map(([l, e]) => `<button type="button" class="demo-account" data-act="isiDemo" data-email="${e}"><b>${l}</b><br><span class="text-secondary">${e} · ${DEMO[e].password}</span></button>`).join('')}
      </div></div>
    <div class="col-lg-6 order-1 order-lg-2"><form class="card card-flat p-4" data-form="login" novalidate>
      <h2 class="h3">Login</h2><p class="text-secondary small">Masukkan email dan password akun demo.</p>
      ${msg ? `<div class="alert alert-danger py-2 small">${esc(msg)}</div>` : ''}
      <div class="mb-3"><label class="form-label" for="loginEmail">Email</label><input id="loginEmail" name="email" type="email" class="form-control" placeholder="nama@email.com" autocomplete="username" required></div>
      <div class="mb-3"><label class="form-label" for="loginPassword">Password</label><input id="loginPassword" name="password" type="password" class="form-control" placeholder="Masukkan password" autocomplete="current-password" required></div>
      <button class="btn btn-primary w-100" type="submit">Masuk</button>
      <p class="small text-secondary text-center mt-3 mb-1">Akun ini hanya untuk simulasi website, bukan akun sungguhan.</p>
      <p class="small text-center mb-0">Belum punya akun? <a href="#/daftar">Daftar di sini</a></p>
    </form></div></section>
  <p class="text-center mt-4"><button class="btn btn-outline-secondary btn-sm" data-act="reset">Reset data demo</button></p>`;
}

/* ---------- Tampilan: Artisan ---------- */
const tabel = (kepala, baris) => `<div class="table-responsive"><table class="table table-hover align-middle"><thead><tr>${kepala.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${baris}</tbody></table></div>`;

function vArtisanPanel(sub, id) {
  if (!S.user || S.user.role !== 'artisan') return denied();
  const a = getArtisan(aid());
  if (sub === 'profil') return vArtisanProfil(a);
  if (sub === 'form') return vProdukForm(a, +id);
  const tab = sub === 'pesanan' || sub === 'ulasan' ? sub : '';
  const proses = pesananSah().filter(o => o.status !== 'selesai' && artisanOrder(o).includes(a.id) && kirimSt(o, a.id).status === 'dibayar').length;
  const belumBalas = S.ulasan.filter(u => (getProduk(u.produkId) || {}).artisanId === a.id && !u.balasan).length;
  return `
  <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3"><h2 class="mb-0">${esc(a.nama)} ${badge(a.status)}</h2>
    <div class="d-flex gap-2 flex-wrap">${a.status === 'aktif' ? `<a class="btn btn-outline-secondary btn-sm" href="#/artisan/${a.id}">Lihat toko saya</a>` : ''}
    <a class="btn btn-outline-primary btn-sm" href="#/artisan-panel/profil">Edit profil</a>
    ${a.status === 'aktif' ? '<a class="btn btn-primary btn-sm" href="#/artisan-panel/form"><i class="bi bi-plus-lg"></i> Ajukan produk</a>' : ''}</div></div>
  ${a.status !== 'aktif' ? `<div class="alert alert-warning">Akun berstatus <b>${esc(a.status)}</b>. Produk baru dapat diajukan setelah admin mengaktifkan akun.</div>` : ''}
  <ul class="nav nav-pills mb-3 flex-nowrap overflow-auto">${[['', 'Ringkasan', 0], ['pesanan', 'Pesanan masuk', proses], ['ulasan', 'Ulasan', belumBalas]].map(([k, l, n]) =>
    `<li class="nav-item"><a class="nav-link text-nowrap py-1 ${k === tab ? 'active' : ''}" href="#/artisan-panel${k ? '/' + k : ''}">${l}${n ? ` <span class="badge text-bg-warning">${n}</span>` : ''}</a></li>`).join('')}</ul>
  ${tab === 'pesanan' ? apPesanan(a) : tab === 'ulasan' ? apUlasan(a) : apRingkasan(a)}`;
}
function apRingkasan(a) {
  const mine = S.produk.filter(p => p.artisanId === a.id), st = statArtisan(a.id);
  const ul = S.ulasan.filter(u => !u.sembunyi && (getProduk(u.produkId) || {}).artisanId === a.id);
  return `<div class="row row-cols-2 row-cols-lg-4 g-3 mb-4">
    <div class="col"><div class="card stat p-3"><small class="text-secondary">Produk</small><b>${mine.length}</b></div></div>
    <div class="col"><div class="card stat p-3"><small class="text-secondary">Unit terjual</small><b>${st.unit}</b></div></div>
    <div class="col"><div class="card stat p-3"><small class="text-secondary">Omzet</small><b>${rp(st.omzet)}</b></div></div>
    <div class="col"><a class="card stat p-3" href="#/artisan-panel/ulasan"><small class="text-secondary">Rating</small><b>${ul.length ? '<span class="bintang">★</span> ' + rata(ul).toFixed(1) : '-'}</b></a></div></div>
  ${tabel(['Produk', 'Harga', 'Stok', 'Verifikasi', ''], mine.map(p => `<tr><td><div class="d-flex gap-2 align-items-center"><div style="width:44px;flex:none">${thumb(p, 'ratio-1x1', 'bulat')}</div><div>${linkProduk(p)}${p.catatan ? `<br><small style="color:var(--bad)">Catatan admin: ${esc(p.catatan)}</small>` : ''}</div></div></td>
      <td>${rp(p.harga)}</td><td>${p.stok}</td><td>${badge(p.status)}</td>
      <td class="text-end"><a class="btn btn-outline-primary btn-sm" href="#/artisan-panel/form/${p.id}">Ubah</a></td></tr>`).join('') || '<tr><td colspan="5" class="text-secondary">Belum ada produk.</td></tr>')}`;
}
function apPesanan(a) {
  const list = pesananSah().filter(o => artisanOrder(o).includes(a.id)).sort((x, y) => y.tgl.localeCompare(x.tgl));
  if (!list.length) return kosong('inbox', 'Belum ada pesanan masuk', 'Pesanan yang sudah dibayar pembeli akan muncul di sini.');
  return list.map(o => {
    const k = kirimSt(o, a.id), mine = o.items.filter(i => artOfItem(i) === a.id), sub = mine.reduce((t, i) => t + i.harga * i.qty, 0), selesai = o.status === 'selesai';
    return `<div class="card card-flat p-3 mb-3"><div class="d-flex justify-content-between gap-2"><div><b>${esc(o.kode)}</b><div class="small text-secondary">${tglIndo(o.tgl)}</div></div>${badge(selesai ? 'selesai' : k.status)}</div>
      <div class="small mt-2"><b>Penerima:</b> ${esc(o.nama)} · ${esc(o.telepon)}<br>${esc(o.alamat)}<br>Kurir: ${esc(o.kurir)}</div>
      <ul class="list-unstyled my-2 small">${mine.map(i => `<li>${linkProduk(getProduk(i.id), i.nama)} × ${i.qty} — ${rp(i.harga * i.qty)}</li>`).join('')}</ul>
      <div class="small mb-2">Subtotal tokomu: <b>${rp(sub)}</b>${k.resi ? ` · Resi: ${esc(k.resi)}` : ''}</div>
      ${selesai ? '<div class="small text-secondary">Pesanan sudah diterima pembeli.</div>' : `<div class="row g-2">
        <div class="col-sm-4"><select id="ks-${esc(o.kode)}" class="form-select form-select-sm" aria-label="Status pengiriman">${['dikemas', 'dikirim'].map(x => `<option ${x === k.status ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <div class="col-sm-5"><input id="kr-${esc(o.kode)}" class="form-control form-control-sm" placeholder="Nomor resi" aria-label="Nomor resi" value="${esc(k.resi)}"></div>
        <div class="col-sm-3"><button class="btn btn-primary btn-sm w-100" data-act="kirim" data-kode="${esc(o.kode)}">Simpan</button></div></div>`}</div>`;
  }).join('');
}
function apUlasan(a) {
  const l = S.ulasan.filter(u => (getProduk(u.produkId) || {}).artisanId === a.id).sort((x, y) => y.tgl.localeCompare(x.tgl));
  if (!l.length) return kosong('chat-square-text', 'Belum ada ulasan', 'Ulasan pembeli untuk produkmu akan muncul di sini.');
  return l.map(u => `<div class="card card-flat p-3 mb-3"><div class="d-flex justify-content-between gap-2"><div>${linkProduk(getProduk(u.produkId))}<div class="small text-secondary">oleh ${esc(u.nama)} · ${tglIndo(u.tgl)}</div></div>
    <div class="text-end"><span class="bintang">${bintang(u.bintang)}</span>${u.sembunyi ? '<br><span class="badge text-bg-secondary">disembunyikan admin</span>' : ''}</div></div>
    <p class="my-2">${esc(u.teks)}</p>
    <form class="row g-2" data-form="balas" data-id="${u.id}"><div class="col-sm-9"><input name="balasan" class="form-control form-control-sm" placeholder="Tulis balasan untuk pembeli" aria-label="Balasan" value="${esc(u.balasan)}"></div>
      <div class="col-sm-3"><button class="btn btn-outline-primary btn-sm w-100">${u.balasan ? 'Ubah balasan' : 'Kirim balasan'}</button></div></form></div>`).join('');
}
function vArtisanProfil(a) {
  return `<div class="mx-auto" style="max-width:620px">${crumb([['Dashboard', '#/artisan-panel'], ['Profil']])}<h2>Profil pembuat</h2>
    <form class="card card-flat p-4" data-form="profil" novalidate><div id="perr"></div>
      <div class="mb-3"><label class="form-label" for="pn">Nama toko / usaha</label><input id="pn" name="nama" class="form-control" value="${esc(a.nama)}" required></div>
      <div class="mb-3"><label class="form-label" for="pb">Cerita pembuat</label><textarea id="pb" name="bio" rows="4" class="form-control">${esc(a.bio)}</textarea></div>
      <div class="row"><div class="col-sm-6 mb-3"><label class="form-label" for="pk">Keahlian</label><input id="pk" name="keahlian" class="form-control" value="${esc(a.keahlian)}"></div>
        <div class="col-sm-6 mb-3"><label class="form-label" for="pc">Kota</label><input id="pc" name="kota" class="form-control" value="${esc(a.kota)}"></div></div>
      <div class="d-flex gap-2"><button class="btn btn-primary">Simpan</button><a class="btn btn-outline-secondary" href="#/artisan-panel">Batal</a></div></form></div>`;
}
function vProdukForm(a, id) {
  if (a.status !== 'aktif') return redirect('#/artisan-panel');
  const p = id ? S.produk.find(x => x.id === id && x.artisanId === a.id) : { nama: '', kategoriId: S.kategori[0] ? S.kategori[0].id : 0, deskripsi: '', bahan: '', ukuran: '', harga: '', stok: '', emoji: EMOJI[0], foto: '', fotos: [] };
  if (!p) return kosong('box', 'Produk tidak ditemukan', 'Produk ini bukan milik tokomu.', '<a class="btn btn-primary" href="#/artisan-panel">Kembali ke dashboard</a>');
  const pratinjau = (p.foto || ilustrasi(jenisProduk(p.nama, p.kategoriId), 0));
  return `<div class="mx-auto" style="max-width:760px">${crumb([['Dashboard', '#/artisan-panel'], [id ? 'Ubah produk' : 'Ajukan produk']])}<h2>${id ? 'Ubah' : 'Ajukan'} produk</h2>
    <form class="card card-flat p-4" data-form="produk" data-id="${id || ''}" novalidate><div id="perr"></div>
      <div class="mb-3"><label class="form-label" for="fn">Nama produk</label><input id="fn" name="nama" class="form-control" value="${esc(p.nama)}" required></div>
      <div class="row"><div class="col-sm-8 mb-3"><label class="form-label" for="fk">Kategori</label><select id="fk" name="kategoriId" class="form-select">
        ${S.kategori.map(k => `<option value="${k.id}" ${k.id === p.kategoriId ? 'selected' : ''}>${esc(k.nama)}</option>`).join('')}</select></div>
        <div class="col-sm-4 mb-3"><label class="form-label" for="fe">Ikon produk</label><select id="fe" name="emoji" class="form-select">${EMOJI.map(e => `<option ${e === p.emoji ? 'selected' : ''}>${e}</option>`).join('')}</select></div></div>
      <div class="mb-3"><label class="form-label" for="fd">Deskripsi</label><textarea id="fd" name="deskripsi" rows="3" class="form-control">${esc(p.deskripsi)}</textarea></div>
      <div class="row g-3 mb-3"><div class="col-sm-4"><div class="ratio ratio-1x1 thumb bulat"><img id="prevFoto" src="${esc(pratinjau)}" alt="Pratinjau foto produk"></div></div>
        <div class="col-sm-8"><label class="form-label" for="ffoto">URL foto produk (opsional)</label><input id="ffoto" name="foto" type="url" class="form-control" value="${esc(p.foto || '')}" placeholder="https://...">
          <div class="form-text mb-2">Kosongkan agar gambar dibuat otomatis sesuai nama produk.</div>
          <label class="form-label" for="ffotos">Foto tambahan (satu URL per baris)</label><textarea id="ffotos" name="fotos" rows="2" class="form-control">${esc((p.fotos || []).join('\n'))}</textarea></div></div>
      <div class="row"><div class="col-sm-6 mb-3"><label class="form-label" for="fb">Bahan</label><input id="fb" name="bahan" class="form-control" value="${esc(p.bahan)}"></div>
        <div class="col-sm-6 mb-3"><label class="form-label" for="fu">Ukuran</label><input id="fu" name="ukuran" class="form-control" value="${esc(p.ukuran)}"></div></div>
      <div class="row"><div class="col-sm-6 mb-3"><label class="form-label" for="fh">Harga (Rp)</label><input id="fh" type="number" name="harga" min="1000" class="form-control" value="${esc(p.harga)}" required></div>
        <div class="col-sm-6 mb-3"><label class="form-label" for="fs">Stok</label><input id="fs" type="number" name="stok" min="0" class="form-control" value="${esc(p.stok)}" required></div></div>
      <div class="d-flex gap-2 flex-wrap"><button class="btn btn-primary">Simpan &amp; ajukan verifikasi</button><a class="btn btn-outline-secondary" href="#/artisan-panel">Batal</a></div></form></div>`;
}
function updatePratinjau() {
  const pv = $('#prevFoto'); if (!pv) return;
  const auto = () => ilustrasi(jenisProduk($('#fn').value, +$('#fk').value), 0), url = $('#ffoto').value.trim();
  pv.onerror = () => { pv.onerror = null; pv.src = auto(); };
  pv.src = url || auto();
}

/* ---------- Tampilan: Admin ---------- */
const TAB_ADMIN = [['dashboard', 'Dashboard', 'speedometer2'], ['artisan', 'Manajemen Artisan', 'people'], ['verifikasi', 'Verifikasi Produk', 'patch-check'], ['kategori', 'Kategori', 'tags'], ['pesanan', 'Pesanan & Pembayaran', 'receipt'], ['ulasan', 'Moderasi Ulasan', 'chat-square-text'], ['laporan', 'Laporan Penjualan', 'graph-up']];
const R = { dari: null, sampai: null };    // rentang laporan

function vAdmin(tab = 'dashboard', arg) {
  if (!S.user || S.user.role !== 'admin') return denied();
  const tabs = `<nav class="nav nav-pills admin-side flex-lg-column flex-nowrap overflow-auto pb-2 pb-lg-0 admin-wrap" aria-label="Menu admin">${TAB_ADMIN.map(([k, l, i]) =>
    `<a href="#/admin/${k}" class="nav-link text-nowrap ${k === tab ? 'active' : ''}"><i class="bi bi-${i} me-1"></i>${l}</a>`).join('')}</nav>`;
  const body = { dashboard: aDashboard, artisan: aArtisan, verifikasi: aVerifikasi, kategori: aKategori, pesanan: aPesanan, ulasan: aUlasan, laporan: aLaporan }[tab];
  const judul = (TAB_ADMIN.find(t => t[0] === tab) || [])[1] || 'Admin';
  return `<div class="row g-4"><div class="col-lg-3 col-xl-2">${tabs}</div><div class="col-lg-9 col-xl-10 min-w-0">
    <h2 class="h3 mb-3">${esc(judul)}</h2>${body ? body(arg) : '<div class="alert alert-light border">Halaman tidak ada.</div>'}</div></div>`;
}
function aDashboard() {
  const menunggu = S.produk.filter(p => p.status === 'menunggu').length;
  const aktif = S.artisan.filter(a => a.status === 'aktif').length;
  const baru = S.artisan.filter(a => a.status === 'menunggu').length;
  const today = hari(new Date().toISOString());
  const hariIni = S.pesanan.filter(o => hari(o.tgl) === today).length;
  const tinjau = S.produk.filter(p => ['menunggu', 'revisi'].includes(p.status)).slice(0, 5);
  const stat = (l, n, h) => `<div class="col"><a class="card stat p-3 h-100" href="${h}"><small class="text-secondary">${l}</small><b>${n}</b></a></div>`;
  return `<div class="row row-cols-2 row-cols-xl-4 g-3 mb-4">${stat('Menunggu verifikasi', menunggu, '#/admin/verifikasi/menunggu')}${stat('Artisan aktif', aktif, '#/admin/artisan')}
    ${stat('Artisan menunggu', baru, '#/admin/artisan')}${stat('Pesanan hari ini', hariIni, '#/admin/pesanan')}</div>
  <div class="row g-4"><div class="col-xl-6"><h3 class="h5">Produk perlu ditinjau</h3>
    ${tabel(['Produk', 'Status', 'Aksi'], tinjau.map(p => `<tr><td>${esc(p.nama)}</td><td>${badge(p.status)}</td><td><a class="btn btn-outline-primary btn-sm" href="#/admin/verifikasi/${p.status}">Tinjau</a></td></tr>`).join('') || '<tr><td colspan="3" class="text-secondary">Tidak ada.</td></tr>')}</div>
    <div class="col-xl-6"><h3 class="h5">Aktivitas terbaru</h3><div class="card card-flat p-3"><ul class="mb-0 ps-3 small">
    ${S.log.slice(0, 8).map(l => `<li class="mb-1">${esc(l.aksi)} <span class="text-secondary">· ${esc(l.oleh)} · ${tglIndo(l.tgl)}</span></li>`).join('') || '<li class="text-secondary">Belum ada aktivitas.</li>'}
    </ul></div></div></div>`;
}
function aArtisan() {
  return tabel(['Toko', 'Kota', 'Produk', 'Omzet', 'Status', 'Aksi'], S.artisan.map(a => `<tr><td>${linkArtisan(a)}<br><small class="text-secondary">${esc(a.keahlian)}</small></td><td>${esc(a.kota)}</td>
    <td>${S.produk.filter(p => p.artisanId === a.id).length}</td><td>${rp(statArtisan(a.id).omzet)}</td><td>${badge(a.status)}</td>
    <td><div class="d-flex gap-2 flex-wrap">${a.status !== 'aktif' ? `<button class="btn btn-primary btn-sm" data-act="artisanStatus" data-id="${a.id}" data-status="aktif">Aktifkan</button>` : ''}
    ${a.status !== 'nonaktif' ? `<button class="btn btn-outline-secondary btn-sm" data-act="artisanStatus" data-id="${a.id}" data-status="nonaktif">Nonaktifkan</button>` : ''}</div></td></tr>`).join(''));
}
function aVerifikasi(filter) {
  const st = ['menunggu', 'disetujui', 'revisi', 'ditolak'], f = st.includes(filter) ? filter : 'menunggu';
  const list = S.produk.filter(p => p.status === f);
  return `<ul class="nav nav-pills mb-3 flex-wrap">${st.map(s => `<li class="nav-item"><a href="#/admin/verifikasi/${s}" class="nav-link py-1 ${s === f ? 'active' : ''}">${s[0].toUpperCase() + s.slice(1)} <span class="badge text-bg-light">${S.produk.filter(p => p.status === s).length}</span></a></li>`).join('')}</ul>
  ${list.map(p => `<div class="card card-flat p-3 mb-3"><div class="row g-3 align-items-center">
    <div class="col-4 col-md-2">${thumb(p, 'ratio-1x1', 'bulat')}</div>
    <div class="col-8 col-md-5"><h3 class="h6">${linkProduk(p)} ${badge(p.status)}</h3><small class="text-secondary">${linkArtisan(getArtisan(p.artisanId))} · ${esc((getKat(p.kategoriId) || {}).nama)} · ${rp(p.harga)} · stok ${p.stok}</small><p class="small mb-0 mt-1">${esc(p.deskripsi)}</p></div>
    <div class="col-12 col-md-5"><textarea id="cat-${p.id}" rows="2" class="form-control form-control-sm" placeholder="Catatan (wajib untuk revisi/tolak)" aria-label="Catatan untuk ${esc(p.nama)}">${esc(p.catatan)}</textarea>
      <div class="d-flex gap-2 flex-wrap mt-2">
        <button class="btn btn-primary btn-sm" data-act="verif" data-id="${p.id}" data-status="disetujui">Setujui</button>
        <button class="btn btn-warning btn-sm" data-act="verif" data-id="${p.id}" data-status="revisi">Minta revisi</button>
        <button class="btn btn-danger btn-sm" data-act="verif" data-id="${p.id}" data-status="ditolak">Tolak</button></div></div></div></div>`).join('') || '<div class="alert alert-light border">Tidak ada produk pada status ini.</div>'}`;
}
function aKategori() {
  return `<form class="row g-2 mb-3" data-form="kategoriBaru"><div class="col-sm-8 col-md-6"><input name="nama" class="form-control" placeholder="Nama kategori baru" required aria-label="Nama kategori baru"></div><div class="col-auto"><button class="btn btn-primary">Tambah</button></div></form>
  ${tabel(['Nama', 'Produk', ''], S.kategori.map(k => `<tr><td style="min-width:180px"><input id="kn-${k.id}" class="form-control form-control-sm" value="${esc(k.nama)}" aria-label="Nama kategori"></td>
    <td><a href="#/kategori/${k.id}">${S.produk.filter(p => p.kategoriId === k.id).length}</a></td>
    <td><div class="d-flex gap-2"><button class="btn btn-outline-primary btn-sm" data-act="kategoriUbah" data-id="${k.id}">Simpan</button><button class="btn btn-danger btn-sm" data-act="kategoriHapus" data-id="${k.id}">Hapus</button></div></td></tr>`).join(''))}`;
}
function aPesanan() {
  const boleh = ['dikemas', 'dikirim', 'selesai', 'dibatalkan'];
  const list = [...S.pesanan].sort((a, b) => b.tgl.localeCompare(a.tgl));
  return tabel(['Kode', 'Pembeli', 'Barang', 'Pengiriman', 'Total', 'Pembayaran', 'Status', 'Ubah status'], list.map(o => `<tr><td>${esc(o.kode)}<br><small class="text-secondary">${tglIndo(o.tgl)}</small></td><td>${esc(o.nama)}</td>
    <td class="small">${o.items.map(i => `${linkProduk(getProduk(i.id), i.nama)} ×${i.qty}`).join('<br>')}</td><td class="small">${infoKirim(o) || '-'}</td><td>${rp(o.total)}</td><td>${esc(o.metode || '-')}</td><td>${badge(o.status)}</td>
    <td>${['dibayar', 'dikemas', 'dikirim'].includes(o.status) ? `<div class="d-flex gap-2"><select id="st-${esc(o.kode)}" class="form-select form-select-sm" style="min-width:120px" aria-label="Status ${esc(o.kode)}">${boleh.map(b => `<option>${b}</option>`).join('')}</select>
      <button class="btn btn-outline-primary btn-sm" data-act="pesananStatus" data-kode="${esc(o.kode)}">OK</button></div>` : ''}</td></tr>`).join(''));
}
function aUlasan() {
  const l = [...S.ulasan].sort((x, y) => y.tgl.localeCompare(x.tgl));
  return tabel(['Produk', 'Pembeli', 'Ulasan', 'Status', 'Aksi'], l.map(u => { const p = getProduk(u.produkId); return `<tr><td>${linkProduk(p)}<br><small class="text-secondary">${esc((getArtisan((p || {}).artisanId) || {}).nama || '')}</small></td>
    <td>${esc(u.nama)}<br><small class="text-secondary">${tglIndo(u.tgl)}</small></td>
    <td style="min-width:220px"><span class="bintang">${bintang(u.bintang)}</span><br>${esc(u.teks)}${u.balasan ? `<br><small class="text-secondary">Balasan artisan: ${esc(u.balasan)}</small>` : ''}</td>
    <td><span class="badge rounded-pill text-bg-${u.sembunyi ? 'secondary' : 'success'}">${u.sembunyi ? 'disembunyikan' : 'tampil'}</span></td>
    <td><button class="btn btn-outline-secondary btn-sm" data-act="ulasanToggle" data-id="${u.id}">${u.sembunyi ? 'Tampilkan' : 'Sembunyikan'}</button></td></tr>`; }).join('') || '<tr><td colspan="5" class="text-secondary">Belum ada ulasan.</td></tr>');
}
function aLaporan() {
  const now = new Date(), awal = hari(new Date(now.getTime() - 29 * 864e5).toISOString());
  const dari = R.dari || awal, sampai = R.sampai || hari(now.toISOString());
  const sah = pesananSah(dari, sampai);
  const omzet = sah.reduce((a, o) => a + o.total - o.ongkir, 0);
  const top = {};
  sah.forEach(o => o.items.forEach(i => { const t = top[i.id] || (top[i.id] = { id: i.id, nama: i.nama, unit: 0, omzet: 0 }); t.unit += i.qty; t.omzet += i.qty * i.harga; }));
  const topList = Object.values(top).sort((a, b) => b.unit - a.unit).slice(0, 5);
  const inRange = S.pesanan.filter(o => hari(o.tgl) >= dari && hari(o.tgl) <= sampai);
  const pay = { sukses: 0, pending: 0, gagal: 0 };
  inRange.forEach(o => { pay[o.status === 'menunggu_pembayaran' ? 'pending' : o.status === 'dibatalkan' ? 'gagal' : 'sukses']++; });
  const harian = {};
  sah.forEach(o => { const d = hari(o.tgl); const h = harian[d] || (harian[d] = { jml: 0, omzet: 0 }); h.jml++; h.omzet += o.total - o.ongkir; });
  return `<form class="row g-2 align-items-end mb-3" data-form="laporan">
    <div class="col-6 col-sm-auto"><label class="form-label" for="ld">Dari</label><input id="ld" type="date" name="dari" class="form-control" value="${dari}"></div>
    <div class="col-6 col-sm-auto"><label class="form-label" for="ls">Sampai</label><input id="ls" type="date" name="sampai" class="form-control" value="${sampai}"></div>
    <div class="col-12 col-sm-auto"><button class="btn btn-primary w-100">Tampilkan</button></div></form>
  <div class="row row-cols-1 row-cols-sm-2 g-3 mb-4"><div class="col"><div class="card stat p-3"><small class="text-secondary">Transaksi sah</small><b>${sah.length}</b></div></div><div class="col"><div class="card stat p-3"><small class="text-secondary">Omzet (tanpa ongkir)</small><b>${rp(omzet)}</b></div></div></div>
  <div class="row g-4"><div class="col-xl-7"><h3 class="h5">Produk terlaris</h3>${tabel(['Produk', 'Unit', 'Omzet'],
    topList.map(t => `<tr><td>${linkProduk(getProduk(t.id), t.nama)}</td><td>${t.unit}</td><td>${rp(t.omzet)}</td></tr>`).join('') || '<tr><td colspan="3" class="text-secondary">Belum ada data.</td></tr>')}</div>
    <div class="col-xl-5"><h3 class="h5">Status pembayaran</h3>${tabel(['Status', 'Jumlah'], Object.entries(pay).map(([s, n]) => `<tr><td>${badge(s)}</td><td>${n}</td></tr>`).join(''))}</div></div>
  <h3 class="h5 mt-4">Rekap harian</h3>${tabel(['Tanggal', 'Pesanan', 'Omzet'],
    Object.entries(harian).sort().map(([d, h]) => `<tr><td>${d}</td><td>${h.jml}</td><td>${rp(h.omzet)}</td></tr>`).join('') || '<tr><td colspan="3" class="text-secondary">Tidak ada transaksi pada periode ini.</td></tr>')}`;
}

/* ---------- Router ---------- */
const denied = () => kosong('lock', 'Akses ditolak', 'Halaman ini hanya untuk peran tertentu. Masuk dengan akun yang sesuai.', '<a class="btn btn-primary" href="#/login">Masuk</a><a class="btn btn-outline-primary" href="#/">Ke beranda</a>');
function redirect(h) { setTimeout(() => { location.hash = h; }, 0); return ''; }
const JUDUL = { '': 'Beranda', produk: 'Detail produk', artisan: 'Artisan', wishlist: 'Wishlist', kategori: 'Kategori', bantuan: 'Bantuan', daftar: 'Daftar', keranjang: 'Keranjang',
  checkout: 'Checkout', bayar: 'Pembayaran', pesanan: 'Pesanan', login: 'Masuk', notifikasi: 'Notifikasi', 'artisan-panel': 'Dashboard Artisan', admin: 'Admin Panel' };

function route() {
  const [name = '', a, b] = location.hash.replace(/^#\/?/, '').split('/');
  const app = $('#app');
  const views = {
    '': () => vBeranda(), produk: () => vProduk(a), artisan: () => vArtisan(a), wishlist: vWishlist, kategori: () => vKategori(a), bantuan: vBantuan, daftar: vDaftar, keranjang: vKeranjang,
    checkout: vCheckout, bayar: () => vBayar(a), pesanan: vPesanan, login: vLogin, notifikasi: vNotif,
    'artisan-panel': () => vArtisanPanel(a, b), admin: () => vAdmin(a, b)
  };
  app.innerHTML = (views[name] || (() => kosong('compass', 'Halaman tidak ditemukan', 'Alamat yang kamu buka tidak ada.', '<a class="btn btn-primary" href="#/">Ke beranda</a>')))();
  if (name === '') renderGrid();
  if (name === 'checkout') afterCheckout();
  const p = getProduk(+a);
  document.title = (name === 'produk' && p ? p.nama : JUDUL[name] || 'Halaman') + ' — Karya Lokal';
  renderBar(); renderFooter();
  const menu = $('#navMenu'); if (menu.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(menu).hide();
  if (location.hash !== route.terakhir) { window.scrollTo(0, 0); route.terakhir = location.hash; }   // aksi di halaman yang sama tidak melompat ke atas
}

/* ---------- Aksi (klik) ---------- */
function addCart(p, q = 1) {
  if (!p || p.stok < 1) { toast('Stok produk habis.'); return false; }
  const ada = S.cart.find(c => c.id === p.id);
  if (ada) ada.qty = Math.min(ada.qty + q, p.stok); else S.cart.push({ id: p.id, qty: Math.min(q, p.stok) });
  save(); renderBar(); return true;
}
const aksi = {
  wish(el) {
    const id = +el.dataset.id, i = S.wishlist.indexOf(id);
    if (i >= 0) { S.wishlist.splice(i, 1); toast('Dihapus dari wishlist.'); } else { S.wishlist.push(id); toast('Ditambahkan ke wishlist.'); }
    save(); renderBar();
    if (segmen() === 'wishlist') { route(); return; }
    const fav = S.wishlist.includes(id);
    $$(`[data-act="wish"][data-id="${id}"]`).forEach(b => {
      b.setAttribute('aria-pressed', fav); b.querySelector('i').className = 'bi bi-heart' + (fav ? '-fill' : '');
      const l = b.querySelector('.lbl'); if (l) l.textContent = fav ? 'Hapus dari wishlist' : 'Simpan ke wishlist';
    });
  },
  tambah(el) {
    const p = getProduk(+el.dataset.id), q = Math.max(1, parseInt($('#qty').value, 10) || 1);
    if (addCart(p, q)) toast('Produk dimasukkan ke keranjang.');
  },
  tambahCepat(el) { if (addCart(getProduk(+el.dataset.id), 1)) toast('Ditambahkan ke keranjang.'); },
  beliSekarang(el) {
    const p = getProduk(+el.dataset.id), q = Math.max(1, parseInt($('#qty').value, 10) || 1);
    if (addCart(p, q)) location.hash = '#/checkout';
  },
  beliLagi(el) {
    const o = S.pesanan.find(x => x.kode === el.dataset.kode); if (!o) return;
    const ok = o.items.filter(i => addCart(getProduk(i.id), i.qty)).length;
    toast(ok ? 'Barang dimasukkan ke keranjang.' : 'Barang pada pesanan ini sedang tidak tersedia.'); if (ok) location.hash = '#/keranjang';
  },
  foto(el) {
    const img = $('#fotoUtama img'); if (!img) return;
    img.src = el.dataset.src; el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('aktif', b === el));
  },
  isiDemo(el) { $('#loginEmail').value = el.dataset.email; $('#loginPassword').value = DEMO[el.dataset.email].password; $('#loginPassword').focus(); },
  hapusCart(el) { S.cart = S.cart.filter(c => c.id !== +el.dataset.id); save(); renderBar(); route(); },
  kirim(el) {
    const o = S.pesanan.find(x => x.kode === el.dataset.kode); if (!o || !S.user || S.user.role !== 'artisan' || o.status === 'selesai' || !artisanOrder(o).includes(aid())) return;
    const a = aid(), st = $('#ks-' + o.kode).value, resi = $('#kr-' + o.kode).value.trim();
    if (st === 'dikirim' && !resi) { toast('Isi nomor resi sebelum menandai dikirim.'); return; }
    o.kirim = o.kirim || {}; artisanOrder(o).forEach(x => { o.kirim[x] = kirimSt(o, x); });
    o.kirim[a] = { status: st, resi, tgl: new Date().toISOString() }; hitungStatus(o);
    const t = getArtisan(a).nama;
    notif('u:' + o.pemilik, st === 'dikirim' ? `${t} mengirim pesanan ${o.kode}${resi ? ' (resi ' + resi + ')' : ''}.` : `${t} sedang mengemas pesanan ${o.kode}.`, '#/pesanan');
    catat(`Pesanan ${o.kode}: ${t} -> ${st}`); save(); toast('Status pengiriman diperbarui.'); route();
  },
  terima(el) {
    const o = S.pesanan.find(x => x.kode === el.dataset.kode); if (!o || !S.user || o.pemilik !== S.user.nama || o.status !== 'dikirim') return;
    o.kirim = o.kirim || {}; artisanOrder(o).forEach(x => { o.kirim[x] = { ...kirimSt(o, x), status: 'selesai' }; }); o.status = 'selesai';
    artisanOrder(o).forEach(x => notif('a:' + x, `Pesanan ${o.kode} sudah diterima pembeli.`, '#/artisan-panel/pesanan'));
    notif('admin', `Pesanan ${o.kode} selesai (diterima pembeli).`, '#/admin/pesanan');
    catat('Pesanan diterima ' + o.kode); save(); toast('Terima kasih! Kamu sekarang bisa menulis ulasan.'); route();
  },
  notifHapus() { S.notif = S.notif.filter(n => n.untuk !== kunciSaya()); save(); route(); },
  ulasanToggle(el) {
    const u = S.ulasan.find(x => x.id === +el.dataset.id); if (!u) return;
    u.sembunyi = !u.sembunyi; catat(`Ulasan #${u.id} ${u.sembunyi ? 'disembunyikan' : 'ditampilkan'}`); save(); toast(u.sembunyi ? 'Ulasan disembunyikan.' : 'Ulasan ditampilkan.'); route();
  },
  logout() { catat('Logout'); S.user = null; save(); if (location.hash === '#/' || !location.hash) route(); else location.hash = '#/'; },
  reset() { if (confirm('Kembalikan semua data ke kondisi awal?')) { S = seed(); save(); toast('Data demo dikembalikan.'); if (location.hash === '#/') route(); else location.hash = '#/'; } },
  artisanStatus(el) {
    const a = getArtisan(+el.dataset.id); a.status = el.dataset.status;
    notif('a:' + a.id, a.status === 'aktif' ? 'Toko kamu sudah diaktifkan. Sekarang kamu bisa mengajukan produk.' : 'Toko kamu dinonaktifkan oleh admin.', '#/artisan-panel');
    catat(`Artisan "${a.nama}" -> ${a.status}`); save(); toast('Status artisan diperbarui.'); route();
  },
  verif(el) {
    const p = getProduk(+el.dataset.id), st = el.dataset.status, cat = ($('#cat-' + p.id).value || '').trim();
    if (st !== 'disetujui' && !cat) { toast('Isi catatan untuk revisi/penolakan.'); return; }
    p.status = st; p.catatan = st === 'disetujui' ? '' : cat;
    notif('a:' + p.artisanId, st === 'disetujui' ? `Produk "${p.nama}" disetujui dan sudah tampil di toko.` : `Produk "${p.nama}" ${st === 'revisi' ? 'perlu revisi' : 'ditolak'}: ${cat}`, '#/artisan-panel');
    catat(`Produk "${p.nama}" -> ${st}`); save(); toast('Status produk diperbarui.'); route();
  },
  kategoriUbah(el) {
    const k = getKat(+el.dataset.id), n = $('#kn-' + k.id).value.trim();
    if (!n) { toast('Nama kategori tidak boleh kosong.'); return; }
    k.nama = n; catat('Kategori diubah: ' + n); save(); toast('Kategori diperbarui.'); route();
  },
  kategoriHapus(el) {
    const k = getKat(+el.dataset.id);
    if (S.produk.some(p => p.kategoriId === k.id)) { toast('Kategori masih dipakai produk, tidak bisa dihapus.'); return; }
    if (!confirm(`Hapus kategori "${k.nama}"?`)) return;
    S.kategori = S.kategori.filter(x => x.id !== k.id); catat('Kategori dihapus: ' + k.nama); save(); route();
  },
  pesananStatus(el) {
    const o = S.pesanan.find(x => x.kode === el.dataset.kode), st = $('#st-' + o.kode).value;
    o.status = st; o.kirim = o.kirim || {};
    if (['dikemas', 'dikirim', 'selesai'].includes(st)) artisanOrder(o).forEach(x => { o.kirim[x] = { ...kirimSt(o, x), status: st }; });
    notif('u:' + o.pemilik, `Status pesanan ${o.kode} kini: ${st}.`, '#/pesanan');
    artisanOrder(o).forEach(x => notif('a:' + x, `Admin mengubah status pesanan ${o.kode} menjadi ${st}.`, '#/artisan-panel/pesanan'));
    catat(`Pesanan ${o.kode} -> ${st}`); save(); toast('Status pesanan diperbarui.'); route();
  }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && aksi[el.dataset.act]) aksi[el.dataset.act](el);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'peran') { const b = $('#fartisan'); if (b) b.hidden = t.value !== 'artisan'; }
  else if (t.id === 'fkat') { F.kat = +t.value; renderGrid(); }
  else if (t.id === 'furut') { F.urut = t.value; renderGrid(); }
  else if (t.id === 'fk') updatePratinjau();
  else if (t.dataset && t.dataset.act === 'qty') {
    const p = getProduk(+t.dataset.id), c = S.cart.find(x => x.id === p.id);
    c.qty = Math.max(1, Math.min(parseInt(t.value, 10) || 1, p.stok)); save(); renderBar(); route();
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'fq') { F.q = t.value; renderGrid(); }
  else if (t.id === 'fn' || t.id === 'ffoto') updatePratinjau();
});

/* ---------- Form ---------- */
const tampilErr = (id, errs) => { const box = $('#' + id); if (box) box.innerHTML = errs.map(m => `<div class="alert alert-danger py-2 small mb-2" role="alert">${esc(m)}</div>`).join(''); return errs.length > 0; };
const forms = {
  cari(f) {                                                              // pencarian di navbar -> filter beranda
    F.q = (new FormData(f).get('q') || '').trim(); F.kat = 0;
    if (location.hash === '#/' || !location.hash) route(); else location.hash = '#/';
    const fq = $('#fq'); if (fq) fq.value = F.q;
  },
  async login(f) {
    const d = Object.fromEntries(new FormData(f));
    const email = d.email.trim().toLowerCase();
    let akun = DEMO[email];
    if (akun && d.password !== akun.password) akun = null;
    if (!akun) { const r = S.akun.find(x => x.email === email); if (r && r.hash === await sha(d.password)) akun = { ...r, tujuan: r.role === 'artisan' ? '#/artisan-panel' : '#/' }; }
    if (!akun) { flashLogin = 'Email atau password belum sesuai. Coba gunakan akun demo atau daftar akun baru.'; route(); return; }
    S.user = { role: akun.role, nama: akun.nama, email, artisanId: akun.artisanId || (akun.role === 'artisan' ? ARTISAN_LOGIN_ID : undefined) };
    catat('Login sebagai ' + akun.role); save();
    const tujuan = akun.role === 'user' && nextHash ? nextHash : akun.tujuan; nextHash = '';
    location.hash = tujuan;
  },
  async daftar(f) {
    const d = Object.fromEntries(new FormData(f)), err = [];
    const email = (d.email || '').trim().toLowerCase(), nama = (d.nama || '').trim(), artisan = d.peran === 'artisan';
    if (!nama) err.push('Nama wajib diisi.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err.push('Format email tidak valid.');
    if (DEMO[email] || S.akun.some(x => x.email === email)) err.push('Email sudah terdaftar.');
    if ((d.password || '').length < 6) err.push('Password minimal 6 karakter.');
    if (artisan && !(d.toko || '').trim()) err.push('Nama toko wajib diisi untuk artisan.');
    if (tampilErr('rerr', err)) return;
    const akun = { email, nama, role: artisan ? 'artisan' : 'user', hash: await sha(d.password) };
    if (artisan) {
      const ar = { id: nextId(S.artisan), nama: d.toko.trim(), bio: (d.bio || '').trim(), keahlian: (d.keahlian || '').trim(), kota: (d.kota || '').trim(), status: 'menunggu' };
      S.artisan.push(ar); akun.artisanId = ar.id;
    }
    S.akun.push(akun);
    S.user = { role: akun.role, nama, email, artisanId: akun.artisanId };
    if (artisan) notif('admin', `${d.toko.trim()} mendaftar sebagai artisan.`, '#/admin/artisan');
    catat(artisan ? 'Pendaftaran artisan: ' + d.toko.trim() : 'Pendaftaran pembeli'); save();
    toast(artisan ? 'Pendaftaran terkirim. Menunggu aktivasi admin.' : 'Akun berhasil dibuat.');
    const tujuan = artisan ? '#/artisan-panel' : (nextHash || '#/'); nextHash = '';
    location.hash = tujuan;
  },
  checkout(f) {
    const d = Object.fromEntries(new FormData(f)), err = [];
    if (!d.nama.trim()) err.push('Nama penerima wajib diisi.');
    if (!/^[0-9+\- ]{8,20}$/.test(d.telepon.trim())) err.push('Nomor telepon tidak valid.');
    if (d.alamat.trim().length < 10) err.push('Alamat terlalu singkat.');
    if (!(d.kurir in ONGKIR)) err.push('Pilih kurir yang tersedia.');
    if (tampilErr('cerr', err)) return;
    const items = cartItems(), sub = items.reduce((a, i) => a + i.harga * i.qty, 0), ongkir = ONGKIR[d.kurir];
    const kode = 'KL' + hari(new Date().toISOString()).replace(/-/g, '').slice(2) + Math.random().toString(36).slice(2, 6).toUpperCase();
    S.pesanan.push({ kode, tgl: new Date().toISOString(), pemilik: S.user.nama, nama: d.nama.trim(), telepon: d.telepon.trim(), alamat: d.alamat.trim(),
      kurir: d.kurir, ongkir, total: sub + ongkir, items: items.map(i => ({ id: i.id, nama: i.nama, harga: i.harga, qty: i.qty })), status: 'menunggu_pembayaran', metode: null });
    S.cart = []; catat('Checkout ' + kode); save();
    location.hash = '#/bayar/' + kode;
  },
  bayar(f) {
    const o = S.pesanan.find(x => x.kode === f.dataset.kode); if (!o || o.status !== 'menunggu_pembayaran') return;
    const gagal = o.items.find(i => (getProduk(i.id) || { stok: 0 }).stok < i.qty);
    if (gagal) { o.status = 'dibatalkan'; notif('u:' + o.pemilik, `Pembayaran ${o.kode} gagal: stok ${gagal.nama} tidak mencukupi.`, '#/pesanan'); save(); toast('Pembayaran gagal: stok ' + gagal.nama + ' tidak mencukupi.'); route(); return; }
    o.items.forEach(i => { const p = getProduk(i.id); p.stok -= i.qty; p.terjual += i.qty; if (p.stok <= 3) notif('a:' + p.artisanId, `Stok "${p.nama}" tinggal ${p.stok}.`, '#/artisan-panel/form/' + p.id); });
    o.status = 'dibayar'; o.metode = new FormData(f).get('metode');
    artisanOrder(o).forEach(x => notif('a:' + x, `Pesanan baru ${o.kode} siap dikemas.`, '#/artisan-panel/pesanan'));
    notif('admin', `Pembayaran ${o.kode} berhasil: ${rp(o.total)}.`, '#/admin/pesanan');
    notif('u:' + o.pemilik, `Pembayaran ${o.kode} berhasil. Artisan akan segera mengemas pesananmu.`, '#/pesanan');
    catat('Pembayaran sukses ' + o.kode); save(); toast('Pembayaran berhasil (simulasi).');
    location.hash = '#/pesanan';
  },
  profil(f) {
    const d = Object.fromEntries(new FormData(f)); if (tampilErr('perr', d.nama.trim() ? [] : ['Nama toko wajib diisi.'])) return;
    Object.assign(getArtisan(aid()), { nama: d.nama.trim(), bio: d.bio.trim(), keahlian: d.keahlian.trim(), kota: d.kota.trim() });
    save(); toast('Profil diperbarui.'); location.hash = '#/artisan-panel';
  },
  produk(f) {
    const d = Object.fromEntries(new FormData(f)), err = [];
    d.harga = parseInt(d.harga, 10); d.stok = parseInt(d.stok, 10); d.kategoriId = parseInt(d.kategoriId, 10);
    if (!d.nama.trim()) err.push('Nama produk wajib diisi.');
    if (!getKat(d.kategoriId)) err.push('Pilih kategori.');
    if (!(d.harga >= 1000)) err.push('Harga minimal Rp 1.000.');
    if (!(d.stok >= 0)) err.push('Stok tidak valid.');
    if (tampilErr('perr', err)) return;
    const isi = { kategoriId: d.kategoriId, nama: d.nama.trim(), deskripsi: d.deskripsi.trim(), bahan: d.bahan.trim(), ukuran: d.ukuran.trim(), harga: d.harga, stok: d.stok, emoji: d.emoji, foto: d.foto.trim(), fotos: (d.fotos || '').split('\n').map(s => s.trim()).filter(Boolean), status: 'menunggu', catatan: '' };
    const id = parseInt(f.dataset.id, 10);
    if (id) Object.assign(S.produk.find(p => p.id === id && p.artisanId === aid()), isi);
    else S.produk.push({ id: nextId(S.produk), artisanId: aid(), terjual: 0, ...isi });
    notif('admin', `Produk "${isi.nama}" menunggu verifikasi.`, '#/admin/verifikasi/menunggu');
    catat(`Artisan ${id ? 'mengubah' : 'mengajukan'} produk: ${isi.nama}`); save();
    toast('Produk disimpan dan menunggu verifikasi admin.'); location.hash = '#/artisan-panel';
  },
  ulasan(f) {
    const d = Object.fromEntries(new FormData(f)), o = S.pesanan.find(x => x.kode === f.dataset.kode), pid = +f.dataset.pid, teks = (d.teks || '').trim();
    if (!S.user || !o || o.pemilik !== S.user.nama || o.status !== 'selesai' || !o.items.some(i => i.id === pid)) { toast('Ulasan hanya bisa ditulis untuk pesanan yang sudah selesai.'); return; }
    if (S.ulasan.some(u => u.kode === o.kode && u.produkId === pid)) { toast('Kamu sudah mengulas produk ini.'); return; }
    if (teks.length < 3) { toast('Tulis ulasan minimal 3 karakter.'); return; }
    const p = getProduk(pid), b = Math.min(5, Math.max(1, +d.bintang || 5));
    S.ulasan.push({ id: nextId(S.ulasan), produkId: pid, kode: o.kode, pemilik: S.user.nama, nama: S.user.nama, bintang: b, teks, tgl: new Date().toISOString(), sembunyi: false, balasan: '' });
    notif('a:' + p.artisanId, `Ulasan baru ${b}★ untuk "${p.nama}".`, '#/artisan-panel/ulasan');
    catat(`Ulasan untuk ${p.nama}`); save(); toast('Ulasan terkirim. Terima kasih!'); route();
  },
  balas(f) {
    const u = S.ulasan.find(x => x.id === +f.dataset.id), p = u && getProduk(u.produkId), teks = (new FormData(f).get('balasan') || '').trim();
    if (!u || !p || !S.user || p.artisanId !== aid()) return;
    if (!teks) { toast('Tulis balasan dulu.'); return; }
    u.balasan = teks; notif('u:' + u.pemilik, `${getArtisan(p.artisanId).nama} membalas ulasanmu untuk "${p.nama}".`, '#/produk/' + p.id);
    catat('Balasan ulasan: ' + p.nama); save(); toast('Balasan terkirim.'); route();
  },
  kategoriBaru(f) {
    const n = new FormData(f).get('nama').trim(); if (!n) return;
    S.kategori.push({ id: nextId(S.kategori), nama: n }); catat('Kategori ditambahkan: ' + n); save(); toast('Kategori ditambahkan.'); route();
  },
  laporan(f) {
    const d = Object.fromEntries(new FormData(f));
    if (d.dari && d.sampai && d.dari > d.sampai) { toast('Tanggal awal harus sebelum tanggal akhir.'); return; }
    R.dari = d.dari || null; R.sampai = d.sampai || null; route();
  }
};
document.addEventListener('submit', e => {
  const h = forms[e.target.dataset.form];
  if (h) { e.preventDefault(); h(e.target); }
});

/* ---------- Mulai ---------- */
window.addEventListener('hashchange', route);
window.addEventListener('storage', e => {                              // perubahan dari tab lain (misal artisan di tab lain) langsung terlihat
  if (e.key !== KEY) return;
  const lama = S.user ? jmlNotif() : 0; S = load(); renderBar();
  if (S.user && jmlNotif() > lama) toast('Ada notifikasi baru.');
  const aktif = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (!aktif && ['notifikasi', 'pesanan', 'artisan-panel', 'admin', 'produk'].includes(segmen())) route();
});
route();
