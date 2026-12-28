// Nama karyawan, urut dari ruangan pertama sampai kelima. Ganti di sini.
const NAMA = ['Ming Ming', 'Tian Tian', 'Hao Hao', 'Mei Mei', 'Jun Jun'];
const TIM = [
  ['konversi','Konversi Sales Counter',false],
  ['omset','Pencapaian Omset',true],
  ['rute','Rute Kunjungan Salesman',true],
  ['po','Tracking PO Barang',true],
  ['monitor','Monitor Penjualan Toko & SKU',false]
];
const $ = id => document.getElementById(id);
function el(tag, isi, induk) { const e = document.createElement(tag); e.textContent = isi; induk.appendChild(e); return e; }
const baca = id => { if (window.SIMULASI) return window.SIMULASI[id]; try { return JSON.parse(localStorage.getItem('maj-lapor2-' + id)); } catch (e) { return null; } };
const kotak = [...document.querySelectorAll('.kantor video.ruang')];
const tunggu = ms => new Promise(ok => setTimeout(ok, ms));
async function kerjakan(id, otomatis, i) {
  if (window.SIMULASI || !otomatis) { await tunggu(1500 + i * 600); return false; }
  const awal = Date.now(), f = document.createElement('iframe');
  f.src = id + '.html'; document.body.appendChild(f);
  let d;
  do { await tunggu(500); d = baca(id); } while (Date.now() - awal < 20000 && !(d && d.t >= awal && Date.now() - awal > 5000));
  f.remove(); return !!d && d.t >= awal;
}
function tampil(i, baru) {
  const [id, nama, otomatis] = TIM[i], d = baca(id);
  const s = el('section', '', $('hasil')), img = el('img', '', s);
  img.src = 'tim' + (i + 1) + '.jpg'; img.alt = nama;
  const b = el('div', '', s);
  el('h2', NAMA[i] + ' (' + nama + ')', b);
  if (!d) { el('p', 'Belum ada data. ', b); el('a', 'Buka ruangan dan upload file', b).href = id + '.html'; return; }
  if (!baru && !window.SIMULASI) el('p', (otomatis ? '⚠️ Gagal menghitung ulang. ' : '') + 'Data terakhir: ' + new Date(d.t).toLocaleString('id-ID'), b).style.opacity = .7;
  d.kalimat.forEach(k => el('p', k, b));
  const max = Math.max(1, ...(d.grafik || []).map(g => g[1]));
  (d.grafik || []).forEach(([l, v]) => { el('p', l + ': ' + v.toLocaleString('id-ID') + (d.satuan || ''), b); const x = el('div', '', b); x.className = 'bar'; x.style.width = Math.max(0, v) / max * 100 + '%'; });
  (d.tabel || []).forEach(t => {
    el('p', t.judul, b).style.fontWeight = 700;
    const w = el('div', '', b); w.className = 'gulir';
    const tb = el('table', '', w);
    [t.head, ...t.rows].forEach((r, j) => { const tr = el('tr', '', tb); r.forEach(c => el(j ? 'td' : 'th', c, tr)); });
  });
}
$('mulai').onclick = async () => {
  $('mulai').disabled = true; $('mulai').textContent = 'Sedang bekerja...'; $('hasil').textContent = '';
  kotak.forEach(k => k.className = 'ruang kerja');
  const baru = await Promise.all(TIM.map(async (t, i) => { const r = await kerjakan(t[0], t[2], i); kotak[i].className = 'ruang beres'; kotak[i].play().catch(() => {}); return r; }));
  baru.forEach((r, i) => tampil(i, r));
  $('mulai').disabled = false; $('mulai').textContent = 'Start Meeting';
  const p = document.createElement('p');
  p.textContent = 'Hasil meeting ' + new Date().toLocaleString('id-ID');
  $('hasil').prepend(p);
  try { sessionStorage.setItem('maj-hasil', $('hasil').innerHTML); } catch (e) {}
  $('hasil').scrollIntoView({ behavior: 'smooth' });
};
// Tampilkan lagi hasil meeting terakhir setelah kembali dari ruangan lain
try {
  const lama = sessionStorage.getItem('maj-hasil');
  if (lama) { $('hasil').innerHTML = lama; kotak.forEach(k => k.className = 'ruang beres'); }
} catch (e) {}
