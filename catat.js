// Menyusun laporan tiap ruangan untuk halaman Meeting
(function () {
  const page = location.pathname.split('/').pop().replace('.html', '');
  const n = v => Math.round(v || 0).toLocaleString('id-ID');
  const rp = v => 'Rp ' + n(v);
  const tabel = (judul, head, rows) => ({ judul: judul + (rows.length > 300 ? ' (300 dari ' + rows.length + ')' : ''), head, rows: rows.slice(0, 300) });

  const susun = {
    konversi() {
      const a = [...document.querySelectorAll('#summaryGrid .n')].map(e => +e.textContent || 0);
      if (!a.length) return null;
      const ganti = a[0] + a[1] + a[2], sisa = a[4];
      return {
        kalimat: [sisa ? n(ganti) + ' baris sudah diganti ke salesman, ' + n(sisa) + ' baris masih counter karena belum jelas.' : 'Semua sales counter sudah diganti ke salesman (' + n(ganti) + ' baris).', 'Baris KRY yang tetap counter: ' + n(a[3])],
        grafik: [['Wil I', a[0]], ['Wil II', a[1]], ['Wil III', a[2]]]
      };
    },
    omset() {
      const bulan = Object.keys(state.actuals).sort().pop();
      if (!bulan) return null;
      const list = [];
      [1, 2, 3].forEach(w => Object.keys(state.targets[bulan]?.[w] || {}).forEach(d => {
        const r = computeDivisiBlock(bulan, w, d, PRODUCT_CODES).rows;
        let t = 0, a = 0;
        PRODUCT_CODES.forEach(c => { t += r.targetTotal[c] || 0; a += r.actualTotal[c] || 0; });
        const nama = state.salesNames[bulan]?.[w]?.[d] || 'Divisi ' + d;
        if (t || a) list.push({ nama: nama + ' (Wil ' + w + ', Div ' + d + ')', t, a, p: t ? a / t * 100 : null });
      }));
      if (!list.length) return null;
      const urut = list.filter(x => x.p !== null).sort((x, y) => y.p - x.p);
      const kal = ['Periode ' + bulan + '. Total penjualan: ' + rp(list.reduce((s, x) => s + x.a, 0))];
      if (urut.length) kal.push('Persentase tertinggi: ' + urut[0].nama + ', ' + urut[0].p.toFixed(1) + '%', 'Persentase terendah: ' + urut[urut.length - 1].nama + ', ' + urut[urut.length - 1].p.toFixed(1) + '%');
      return { kalimat: kal, satuan: '%', grafik: urut.map(x => [x.nama, Math.round(x.p * 10) / 10]), tabel: [tabel('Rincian salesman', ['Salesman', 'Target', 'Pencapaian', 'Persentase'], [...list].sort((x, y) => (y.p ?? -1) - (x.p ?? -1)).concat({ nama: 'TOTAL', t: list.reduce((s, x) => s + x.t, 0), a: list.reduce((s, x) => s + x.a, 0) }).map(x => [x.nama, rp(x.t), rp(x.a), x.t ? (x.a / x.t * 100).toFixed(1) + '%' : '-']))] };
    },
    rute() {
      if (!DB.tagihan?.length && !DB.tagihanLuar?.length) return null;
      const hariIni = new Date().setHours(0, 0, 0, 0);
      const rows = computeTotalTagihanSemua().map(r => ({ ...r, hari: Math.round((hariIni - new Date(r.nearest).setHours(0, 0, 0, 0)) / 86400000) })).filter(r => r.hari >= 0);
      const kalimat = [], tbl = [];
      [['Dalam kota', true], ['Luar kota', false]].forEach(([nama, dalam]) => {
        const g = rows.filter(r => /^(PDG|KRY)/i.test(r.kode) === dalam).sort((a, b) => a.hari - b.hari);
        const jumlah = l => rp(l.reduce((s, r) => s + r.total, 0));
        kalimat.push(nama + ': jatuh tempo hari ini ' + jumlah(g.filter(r => !r.hari)) + ', sudah lewat ' + jumlah(g.filter(r => r.hari)) + ', total ' + jumlah(g));
        if (g.length) tbl.push(tabel(nama, ['Toko', 'Tagihan', 'Keterlambatan'], g.map(r => [r.kode + ' ' + r.nama, rp(r.total), r.hari ? 'Lewat ' + r.hari + ' hari' : 'Hari ini'])));
      });
      return { kalimat, tabel: tbl };
    },
    po() {
      if (!resultRows.length) return null;
      const g = resultRows.filter(r => r.status === 'kurang').map(r => [r.sku, Math.ceil(-r.selisih)]).sort((a, b) => b[1] - a[1]);
      return { kalimat: ['SKU yang harus dipesan: ' + n(g.length), 'Total QTY yang harus dipesan: ' + n(g.reduce((s, r) => s + r[1], 0))], tabel: [tabel('Daftar pesanan', ['SKU', 'QTY'], g.map(r => [r[0], n(r[1])]))] };
    },
    monitor() {
      const m = window.majMonitor;
      if (!m || !m.records.length) return null;
      let toko = {};
      try { toko = JSON.parse(localStorage.getItem('pencapaian_toko-master')) || {}; } catch (e) {}
      const periode = m.records.map(r => r.periodKey).sort().pop(), g = {};
      m.records.filter(r => r.periodKey === periode).forEach(r => {
        const t = toko[r.idPelanggan] || toko[r.idPelanggan.toUpperCase()];
        const w = t && t.wilayah ? 'Wilayah ' + t.wilayah : 'Belum terpetakan';
        const x = g[w] || (g[w] = { qty: 0, oa: new Set(), sku: new Set() });
        x.qty += r.qty;
        if (r.qty > 0) { x.oa.add(r.idPelanggan); x.sku.add(r.idProduk); }
      });
      const k = Object.keys(g).sort();
      return { kalimat: ['Periode flat file: ' + periode], grafik: k.map(w => [w + ' (QTY)', Math.round(g[w].qty)]), tabel: [tabel('Per wilayah', ['Wilayah', 'QTY', 'OA', 'SKU'], k.map(w => [w, n(g[w].qty), n(g[w].oa.size), n(g[w].sku.size)]))] };
    }
  };

  let timer;
  function simpan() {
    try {
      const d = susun[page] && susun[page]();
      if (d) localStorage.setItem('maj-lapor2-' + page, JSON.stringify({ t: Date.now(), ...d }));
    } catch (e) { console.warn('Laporan meeting gagal disusun', e); }
  }
  new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(simpan, 700); })
    .observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  setTimeout(simpan, 1500);
})();
