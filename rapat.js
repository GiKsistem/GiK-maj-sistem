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

// Suara: tiap karyawan membacakan laporannya bergantian
if ('speechSynthesis' in window) {
  const tombol = document.createElement('button');
  tombol.id = 'suara';
  tombol.style.cssText = 'background:#2fbf8f;color:#fff;border:0;border-radius:10px;padding:12px 24px;font-weight:700;cursor:pointer';
  $('mulai').after(tombol);
  let giliran = 0, bicara = false;
  // Panel presentasi: foto pembicara dan teks yang sedang diucapkan
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;left:50%;bottom:12px;transform:translateX(-50%);width:min(94vw,760px);display:none;gap:14px;align-items:center;padding:12px;background:#10161c;border:2px solid #2f8cff;border-radius:14px;z-index:10';
  const foto = document.createElement('img'), isi = document.createElement('div');
  const siapa = document.createElement('b'), teksnya = document.createElement('p');
  foto.style.cssText = 'width:84px;border-radius:10px';
  isi.append(siapa, teksnya); panel.append(foto, isi); document.body.append(panel);
  // Susunan kalimat presentasi tiap karyawan
  const naskah = (i, d) => {
    const akhir = TIM.length - 1;
    const isiLaporan = d ? d.kalimat.map((k, j) => ['', 'Selanjutnya, ', 'Kemudian, '][j % 3] + k) : ['Mohon maaf, data saya belum tersedia.'];
    if (d && TIM[i][0] === 'po' && d.tabel?.[0].rows.length) isiLaporan.push('Yang paling banyak perlu dipesan adalah ' + d.tabel[0].rows.slice(0, 3).map(r => r[0] + ', sebanyak ' + r[1].replace(/\./g, '')).join('. Lalu ') + '.');
    if (d && TIM[i][0] === 'monitor') (d.tabel?.[0].rows || []).forEach(r => isiLaporan.push(r[0] + ': QTY ' + r[1].replace(/\./g, '') + ', OA ' + r[2].replace(/\./g, '') + ', dan SKU ' + r[3].replace(/\./g, '') + '.'));
    return [
      (i ? 'Terima kasih. ' : 'Selamat pagi semuanya, mari kita mulai rapatnya. ') + 'Perkenalkan, saya ' + NAMA[i] + ' dari bagian ' + TIM[i][1] + '. Izinkan saya menyampaikan laporan.',
      ...isiLaporan,
      i < akhir ? 'Demikian laporan dari saya. Selanjutnya saya persilakan ' + NAMA[i + 1] + '.' : 'Demikian laporan dari saya. Rapat hari ini selesai, terima kasih dan selamat bekerja.'
    ];
  };
  const diam = () => {
    giliran++; bicara = false; speechSynthesis.cancel(); panel.style.display = 'none';
    tombol.textContent = '🔊 Dengarkan Laporan';
    if (!$('mulai').disabled) kotak.forEach(k => { if (k.classList.contains('kerja')) k.className = 'ruang beres'; });
  };
  const ucap = (teks, i, sesi) => new Promise(ok => {
    if (sesi !== giliran) return ok();
    siapa.textContent = NAMA[i] + ' (' + TIM[i][1] + ')'; teksnya.textContent = teks; foto.src = 'tim' + (i + 1) + '.jpg'; panel.style.display = 'flex';
    const u = new SpeechSynthesisUtterance(teks.replace(/Rp ([\d.]+)/g, (m, a) => a.replace(/\./g, '') + ' rupiah').replace(/Wil /g, 'Wilayah ').replace(/Div /g, 'Divisi '));
    u.lang = 'id-ID';
    const v = speechSynthesis.getVoices().find(v => /^id/i.test(v.lang));
    if (v) u.voice = v;
    u.rate = 0.95;
    u.pitch = i === 1 || i === 3 ? 1.3 : 0.8; // suara wanita lebih tinggi
    u.onend = u.onerror = () => ok();
    speechSynthesis.speak(u);
  });
  tombol.onclick = async () => {
    if (bicara) return diam();
    diam();
    if (!$('hasil').children.length) { tombol.textContent = 'Tekan Start Meeting dulu'; return; }
    const sesi = giliran; bicara = true; tombol.textContent = '⏹ Hentikan Suara';
    for (let i = 0; i < TIM.length && sesi === giliran; i++) {
      const d = baca(TIM[i][0]);
      kotak[i].className = 'ruang kerja'; kotak[i].play().catch(() => {});
      for (const k of naskah(i, d)) await ucap(k, i, sesi);
      if (sesi === giliran) kotak[i].className = 'ruang beres';
    }
    if (sesi === giliran) diam();
  };
  $('mulai').addEventListener('click', diam);
  addEventListener('pagehide', diam);
  diam();
}
