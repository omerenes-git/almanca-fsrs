'use strict';
// Almanca FSRS — "Berlin, gece" veri katmanı: Gaslicht pencereleri ve Linie metro şeması.
// Saf veri; DOM yok. calis.html'in FSRS, gunNo ve GUN tanımlarını çağrı anında kullanır.
globalThis.geceMotor = (() => {
  const gunMs = () => (typeof GUN === 'number' ? GUN : 864e5);
  const OLGUN_S = 21;                                   // kartDurumu: S >= 21 olgun

  function seviye(no) {
    if (!(no >= 1)) return 'Kişisel';
    return no <= 12 ? 'A1' : no <= 24 ? 'A2' : no <= 36 ? 'B1' : 'B2';
  }
  const KATMAN = { 'Kişisel': 0, A1: 0, A2: 1, B1: 1, B2: 2 };

  const durumAl = (durum, id) => (!durum ? undefined : typeof durum.get === 'function' ? durum.get(id) : durum[id]);
  const pasifKume = pasif => new Set(Array.from(pasif || []));

  function pencereDurumu(st, simdi, bugunBas) {
    if (!st || !Number.isFinite(st.son)) return 'karanlik';
    if (st.son >= bugunBas) return 'taze';
    if (st.vade <= simdi) return 'titrek';
    return { R: FSRS.R((simdi - st.son) / gunMs(), st.S) };
  }

  function say(pencereler) {
    const s = { isik: 0, titrek: 0, karanlik: 0, taze: 0 };
    for (const p of pencereler) {
      if (p === 'karanlik') s.karanlik++;
      else if (p === 'titrek') s.titrek++;
      else if (p === 'taze') { s.taze++; s.isik++; }   // taze kart yanık sayılır, ayrıca da sayılır
      else s.isik++;
    }
    return s;
  }

  function gaslichtVerisi({ uniteler, durum, pasif, simdi, bugunBas }) {
    const kapali = pasifKume(pasif);
    const toplam = { isik: 0, titrek: 0, karanlik: 0, taze: 0 };
    let b2Kart = 0, b2Yanik = 0;
    const binalar = (uniteler || []).map(u => {
      const sv = seviye(u.no);
      const pencereler = (u.kartlar || []).map(k => pencereDurumu(durumAl(durum, k.id), simdi, bugunBas));
      const s = say(pencereler);
      if (!kapali.has(u.id)) for (const a of Object.keys(toplam)) toplam[a] += s[a];
      if (sv === 'B2' && !kapali.has(u.id)) { b2Kart += pencereler.length; b2Yanik += pencereler.length - s.karanlik; }
      return { id: u.id, no: u.no, seviye: sv, katman: KATMAN[sv], pasif: kapali.has(u.id), pencereler, say: s };
    });
    return { binalar, toplam, b2Orani: b2Kart ? b2Yanik / b2Kart : 0 };
  }

  // Son 30 yerel gün; dizin 29 = bugün. Gün sınırı gunNo ile aynıdır (04:00'te döner).
  function lambalar(kayitlar, simdi) {
    const bugun = gunNo(simdi);
    const L = new Array(30).fill(false);
    for (const k of kayitlar || []) {
      const t = Date.parse(k.t);
      if (!Number.isFinite(t)) continue;
      const i = 29 - (bugun - gunNo(t));
      if (i >= 0 && i < 30) L[i] = true;
    }
    return L;
  }

  function linieVerisi({ uniteler, durum, pasif, simdi, siradakiNo }) {
    const kapali = pasifKume(pasif);
    const olcum = (uniteler || []).map(u => {
      const kartlar = u.kartlar || [];
      let olgun = 0, bekleyen = 0;
      for (const k of kartlar) {
        const st = durumAl(durum, k.id);
        if (!st) continue;
        if (st.S >= OLGUN_S) olgun++;
        if (st.vade <= simdi) bekleyen++;
      }
      return { u, n: kartlar.length, olgun, bekleyen };
    });
    const duraklar = olcum.map(({ u, n, olgun, bekleyen }) => ({
      id: u.id, no: u.no, ad: u.baslik || u.id, seviye: seviye(u.no),
      olgunOrani: n ? olgun / n : 0, bekleyen, pasif: kapali.has(u.id),
    }));
    // Geçerli tren numarası: hatta seviyeli (no >= 1) bir ünite olmalı. Bilinmeyen, NaN ya da hat dışı
    // bir numara (ör. silinmiş ünite) varsayılana düşer; tren asla hat dışına konmaz.
    const seviyeli = duraklar.filter(d => d.no >= 1);
    let trenNo = seviyeli.some(d => d.no === siradakiNo) ? siradakiNo : undefined;
    if (trenNo === undefined) {
      // İlk açık ünite: seviyeli, aktif, kartı olan ve tamamı olgun olmayan (siradakiUnite ile aynı ruh).
      const x = olcum.find(o => o.n && o.u.no >= 1 && !kapali.has(o.u.id) && o.olgun < o.n);
      const ilkAktif = seviyeli.find(d => !d.pasif) || seviyeli[0];
      trenNo = x ? x.u.no : ilkAktif ? ilkAktif.no : 0;
    }
    return { duraklar, trenNo };
  }

  // ------------------------------------------------------------------ Gaslicht sahnesi (Canvas 2D)
  const kac = typeof esc === 'function' ? esc : x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sayi = x => Math.max(0, Math.round(Number(x) || 0));
  const simdiMs = () => (globalThis.performance && globalThis.performance.now ? globalThis.performance.now() : Date.now());
  const RGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const kar = (a, b, t) => `rgb(${(a[0] + (b[0] - a[0]) * t) | 0},${(a[1] + (b[1] - a[1]) * t) | 0},${(a[2] + (b[2] - a[2]) * t) | 0})`;
  const GAZ = RGB('#f3e8ad'), TAZE = RGB('#dfe9ef'), SONUK = RGB('#a3844b');
  // Katman 0 en önde (A1 + Kişisel), 2 en arkada (B2). cephe: orta katman #193140.
  const KAT = [
    { gov: '#0f2430', kenar: '#1d3846', bos: RGB('#0a1a23'), alt: 15, ww: 4, wh: 4.6 },
    { gov: '#193140', kenar: '#25404f', bos: RGB('#112532'), alt: 6, ww: 3.2, wh: 3.8 },
    { gov: '#22394a', kenar: '#2e4a5b', bos: RGB('#1a3141'), alt: 6, ww: 2.7, wh: 3.3 },
  ];
  const EN_COK_TITREK = 400, KADEME = 24, TAM = 6.283;

  function mulberry32(a) {
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  function gaslichtHtml({ toplam } = {}) {
    const t = toplam || {};
    const isik = sayi(t.isik), titrek = sayi(t.titrek), karanlik = sayi(t.karanlik);
    const baslik = isik + titrek === 0 ? 'Henüz yanan pencere yok'
      : titrek === 0 ? 'Hiçbir pencerenin ışığı zayıflamadı' : `${titrek} pencerenin ışığı zayıfladı`;
    const etiket = `Gece Berlin silüeti: her ünite bir bina, her kart bir pencere. ${isik} pencere ışıkta, ${titrek} titriyor, ${karanlik} karanlık.`;
    return `<section class="gaslicht" aria-labelledby="gaslicht-baslik">
      <h2 id="gaslicht-baslik" class="gaslicht-baslik">${kac(baslik)}</h2>
      <div class="gaslicht-sar" id="gaslicht-sar"><div class="gaslicht-sahne" id="gaslicht-sahne"><canvas id="gaslicht-tuval" tabindex="0" role="application" aria-roledescription="gece silüeti" aria-label="${kac(etiket)}" aria-describedby="gaslicht-yardim"></canvas><div class="gaslicht-ipucu" id="gaslicht-ipucu" hidden></div></div></div>
      <p class="gizli" id="gaslicht-yardim">Ok tuşlarıyla binalar arasında gezin, Enter ile ayrıntı</p>
      <p class="gizli" id="gaslicht-secim" aria-live="polite"></p>
    </section>`;
  }

  // Saf yerleşim: tuval yok. Pencereler yalnız ön binaların örtmediği cephe kısmına konur.
  function gaslichtYerlesim(veri, W) {
    W = Math.max(900, Math.round(W) || 900);
    const s = Math.max(.9, Math.min(1.3, W / 1240));
    const m = 20 * s, gx = 2 * s, gy = 2.5 * s;
    const rnd = mulberry32(77);
    const prof = new Float32Array(Math.ceil(W) + 2);
    const binalar = [], pencereler = [];
    for (let ki = 0; ki < 3; ki++) {
      const kat = (veri.binalar || []).filter(b => b.katman === ki);
      if (!kat.length) continue;
      const K = KAT[ki], ww = K.ww * s, wh = K.wh * s, ara = (ki === 0 ? 5 : 3) * s;
      const ag = kat.map(() => .78 + rnd() * .5), top = ag.reduce((a, b) => a + b, 0);
      const kullan = W - 2 * m - ara * (kat.length - 1);
      let x = m + (ki === 1 ? -4 * s : ki === 2 ? 3 * s : 0);
      const bu = [];
      kat.forEach((v, i) => {
        const w = ag[i] / top * kullan, n = v.pencereler.length;
        const cols = Math.max(2, Math.floor((w - 7 * s + gx) / (ww + gx)));
        const rows = Math.max(1, Math.ceil(n / cols));
        const pencH = rows * (wh + gy) - gy;
        let ort = 0;
        for (let xx = Math.max(0, Math.floor(x)); xx <= Math.min(W, Math.ceil(x + w)); xx++) ort = Math.min(ort, prof[xx]);
        const ortulu = -ort, ek = ki === 0 ? 4 * s : (4 + rnd() * 24) * s;
        const tipler = ki === 0 ? ['egik', 'duz', 'mansard', 'egik', 'duz'] : ['duz', 'duz', 'kademe', 'anten', 'duz'];
        const b = { v, id: v.id, no: v.no, pasif: Boolean(v.pasif), x, w, h: ortulu + K.alt * s + pencH + ek, ki, cati: tipler[Math.floor(rnd() * tipler.length)], catiH: (ki === 0 ? 12 : 8) * s, baca: ki === 0 && rnd() > .45, pi: pencereler.length, pn: n };
        const gridW = cols * (ww + gx) - gx, x0 = x + (w - gridW) / 2;
        v.pencereler.forEach((d, j) => {
          pencereler.push({ x: x0 + (j % cols) * (ww + gx), dy: ortulu + K.alt * s + Math.floor(j / cols) * (wh + gy) + wh, w: ww, h: wh, d, b, ki, j, sp: 1.1 + rnd() * 1.7, ph: rnd() * TAM });
        });
        bu.push(b); binalar.push(b);
        x += w + ara;
      });
      for (const b of bu) for (let xx = Math.max(0, Math.floor(b.x)); xx <= Math.min(W, Math.ceil(b.x + b.w)); xx++) prof[xx] = Math.min(prof[xx], -(b.h + b.catiH * .6));
    }
    const enYuksek = binalar.reduce((a, b) => Math.max(a, b.h + b.catiH * 2.4), 0);
    const kule = { x: W * .66, kh: enYuksek + 44 * s, h: enYuksek + 150 * s };   // küre en yüksek binanın 44 px üstünde
    const sokak = 74 * s;
    const H = Math.ceil(kule.h + 30 * s + sokak);
    const lambalar = Array.from({ length: 30 }, (_, i) => ({ x: m + (i + .5) * (W - 2 * m) / 30, i }));
    return { W, H, s, yer: H - sokak, binalar, pencereler, kule, lambalar };
  }

  // Dokunma isabeti: x,y tuval (= CSS) pikselidir. Önce tam isabet (ön katman önce); yoksa binanın merkezine
  // en çok 22 px (en az 44 px'lik hedef) uzaklıktaki en yakın bina. Hiçbiri yoksa -1.
  const DOKUN_YARI = 22;
  function gaslichtBinaBul(Y, x, y) {
    const dikey = b => y >= Y.yer - b.h - b.catiH && y <= Y.yer;
    let en = -1;
    for (let ki = 0; ki <= 2 && en < 0; ki++) Y.binalar.forEach((b, i) => { if (en < 0 && b.ki === ki && x >= b.x && x <= b.x + b.w && dikey(b)) en = i; });
    if (en >= 0) return en;
    let uzak = Infinity;
    Y.binalar.forEach((b, i) => {
      const d = Math.abs(x - (b.x + b.w / 2));
      if (dikey(b) && d <= Math.max(DOKUN_YARI, b.w / 2) && d < uzak) { uzak = d; en = i; }
    });
    return en;
  }

  // Dar kapsayıcıda (< 900 px) boş gökyüzünü üstten kırp; küre tam görünür kalır, binalar küçülmez.
  function gaslichtKirp(Y, kapW) {
    if (!(kapW < 900)) return { ustKirp: 0, gorunurH: Y.H, scrollLeft: 0, dar: false };
    const gerek = Y.kule.kh + 12.5 * Y.s * 1.6 + 74 * Y.s + 8 * Y.s;   // zemin + küre + taç payı + sokak
    const gorunurH = Math.min(Y.H, Math.max(420, Math.ceil(gerek)));
    const sol = Math.max(0, Math.min(Y.W - kapW, Y.kule.x - kapW / 2));
    return { ustKirp: Y.H - gorunurH, gorunurH, scrollLeft: Math.round(sol), dar: true };
  }

  function gaslichtBagla(kapsayici, veri, secenek = {}) {
    const bos = { temizle() {} };
    const cv = kapsayici && kapsayici.querySelector && kapsayici.querySelector('#gaslicht-tuval');
    const g = cv && cv.getContext && cv.getContext('2d');
    if (!cv || !g || !veri) return bos;
    const sar = (cv.closest && cv.closest('.gaslicht-sar')) || cv.parentNode || cv;
    const sahne = cv.parentNode || cv;
    const ipucu = kapsayici.querySelector('#gaslicht-ipucu');
    const secimEl = kapsayici.querySelector('#gaslicht-secim');
    const onBina = typeof secenek.onBina === 'function' ? secenek.onBina : null;
    const lamba = Array.from(secenek.lambalar || []);
    const adlar = new Map((secenek.uniteler || []).map(u => [u.id, u.baslik]));
    const yap = () => (globalThis.document && globalThis.document.createElement ? globalThis.document.createElement('canvas') : null);
    const onbellek = yap();
    const ox = onbellek && onbellek.getContext && onbellek.getContext('2d');
    if (!ox) return bos;

    let Y = null, kirp = null, ilkKur = true, dpr = 1, titrekler = [], palet = [], cicek = [], secili = -1, sonT = 0, raf = 0, olu = false, gorunur = true, az = false;
    const cicekHedef = [];
    let io = null, ro = null, mq = null;

    const azMi = () => az;
    function paletKur() {
      palet = KAT.map(K => Array.from({ length: KADEME + 1 }, (_, i) => kar(K.bos, SONUK, i / KADEME)));
    }
    function kur() {
      const w = sar && sar.clientWidth ? sar.clientWidth : 900;
      Y = gaslichtYerlesim(veri, w);
      const d = Number(globalThis.devicePixelRatio) || 1;
      dpr = Math.min(1.5, d);
      for (const c of [cv, onbellek]) { c.width = Math.round(Y.W * dpr); c.height = Math.round(Y.H * dpr); }
      if (cv.style) { cv.style.width = Y.W + 'px'; cv.style.height = Y.H + 'px'; }
      kirp = gaslichtKirp(Y, w);
      if (sahne.style) {
        sahne.style.width = Y.W + 'px';
        sahne.style.height = kirp.dar ? kirp.gorunurH + 'px' : '';
        sahne.style.overflow = kirp.dar ? 'hidden' : '';
      }
      if (cv.style) cv.style.marginTop = kirp.dar ? -kirp.ustKirp + 'px' : '';
      if (sar.classList && sar.classList.toggle) sar.classList.toggle('kaydirilir', kirp.dar);
      if (kirp.dar && ilkKur) sar.scrollLeft = kirp.scrollLeft;
      ilkKur = false;
      // Titrek pencereler: en çok 400 tanesi canlı oynar, kalanı sabit sönük pirinç.
      const tum = Y.pencereler.filter(p => p.d === 'titrek' && !p.b.pasif);
      const adim = Math.max(1, tum.length / EN_COK_TITREK);
      titrekler = [];
      for (let i = 0; i < tum.length && titrekler.length < EN_COK_TITREK; i += adim) titrekler.push(tum[Math.floor(i)]);
      const canli = new Set(titrekler);
      statikCiz(canli);
    }

    function yildiz(c, r) {
      for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(236,240,220,${(.18 + r() * .55).toFixed(2)})`; const sz = (.5 + r() * .9) * Y.s; c.fillRect(r() * Y.W, r() * Y.yer * .5, sz, sz); }
    }
    function binaCiz(c, b) {
      const { s, yer } = Y, K = KAT[b.ki], y = yer - b.h;
      c.fillStyle = b.pasif ? '#2d3b44' : K.gov; c.beginPath();
      if (b.cati === 'egik') { c.moveTo(b.x - 2 * s, y); c.lineTo(b.x + b.w / 2, y - b.catiH); c.lineTo(b.x + b.w + 2 * s, y); }
      else if (b.cati === 'mansard') { c.moveTo(b.x - 1.5 * s, y); c.lineTo(b.x + b.w * .12, y - b.catiH); c.lineTo(b.x + b.w * .88, y - b.catiH); c.lineTo(b.x + b.w + 1.5 * s, y); }
      else if (b.cati === 'kademe') c.rect(b.x + b.w * .2, y - b.catiH, b.w * .6, b.catiH);
      else if (b.cati === 'anten') c.rect(b.x + b.w * .5 - .8 * s, y - b.catiH * 2.4, 1.6 * s, b.catiH * 2.4);
      else c.rect(b.x - 1.5 * s, y - 2.5 * s, b.w + 3 * s, 2.5 * s);
      c.fill();
      if (b.baca) c.fillRect(b.x + b.w * .72, y - b.catiH * 1.1, 4 * s, b.catiH * .9);
      c.fillRect(b.x, y, b.w, b.h);
      if (b.pasif) {   // panjurlu, soluk bina: yatay pervaz çizgileri, ışık yok
        c.fillStyle = 'rgba(8,18,25,.45)';
        for (let yy = y + 3 * s; yy < yer - 4 * s; yy += 4 * s) c.fillRect(b.x + 1.5 * s, yy, b.w - 3 * s, 1.4 * s);
      }
      c.fillStyle = b.pasif ? '#3a4a54' : K.kenar; c.fillRect(b.x, y, Math.max(1.5 * s, b.w * .035), b.h);
      c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(b.x + b.w - Math.max(1.5 * s, b.w * .05), y, Math.max(1.5 * s, b.w * .05), b.h);
      if (b.ki === 0) { c.fillStyle = '#071219'; c.fillRect(b.x + b.w * .44, yer - 10 * s, b.w * .12, 10 * s); }
    }
    function pencereRenk(p, canli) {
      const K = KAT[p.ki], d = p.d;
      if (p.b.pasif) return null;
      if (d === 'taze') return kar(K.bos, TAZE, .92);
      if (d === 'titrek') return canli.has(p) ? null : kar(K.bos, SONUK, .7);
      if (d && typeof d === 'object') return kar(K.bos, GAZ, .5 + .5 * Math.max(0, Math.min(1, d.R)));
      return null;
    }
    function statikCiz(canli) {
      const c = ox, { W, H, s, yer, kule: k } = Y;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const gr = c.createLinearGradient(0, 0, 0, yer); gr.addColorStop(0, '#0b1a24'); gr.addColorStop(1, '#27434f');
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      yildiz(c, mulberry32(5));
      const ax = W * .09, ay = 52 * s, ar = 14 * s;                       // ay
      const hale = c.createRadialGradient(ax, ay, ar, ax, ay, ar * 3); hale.addColorStop(0, 'rgba(233,236,213,.12)'); hale.addColorStop(1, 'rgba(233,236,213,0)');
      c.fillStyle = hale; c.beginPath(); c.arc(ax, ay, ar * 3, 0, TAM); c.fill();
      c.fillStyle = '#e9ecd5'; c.beginPath(); c.arc(ax, ay, ar, 0, TAM); c.fill();
      c.fillStyle = '#0e1e28'; c.beginPath(); c.arc(ax + ar * .45, ay - ar * .25, ar * .92, 0, TAM); c.fill();
      // Fernsehturm
      const kx = k.x, ky = yer - k.kh, ust = yer - k.h, kr = 12.5 * s, sapUst = ky - kr - 20 * s;
      c.fillStyle = '#2a4553';
      c.beginPath(); c.moveTo(kx - 5.5 * s, yer); c.lineTo(kx - 2.8 * s, ky); c.lineTo(kx + 2.8 * s, ky); c.lineTo(kx + 5.5 * s, yer); c.fill();
      c.fillRect(kx - 2 * s, sapUst, 4 * s, ky - sapUst);
      c.fillRect(kx - 3.6 * s, ky + kr + 5 * s, 7.2 * s, 3 * s);
      const anten = sapUst - ust;
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#c94a3a' : '#dfe3dc'; c.fillRect(kx - .9 * s, ust + i * anten / 8, 1.8 * s, anten / 8 + .5); }
      for (let ki = 2; ki >= 0; ki--) for (const b of Y.binalar) if (b.ki === ki) binaCiz(c, b);
      // pencereler
      for (const p of Y.pencereler) {
        if (p.b.pasif) continue;
        const renk = pencereRenk(p, canli) || kar(KAT[p.ki].bos, KAT[p.ki].bos, 0);
        c.fillStyle = renk; c.fillRect(p.x, yer - p.dy, p.w, p.h);
      }
      // sokak ve lambalar
      c.fillStyle = '#081219'; c.fillRect(0, yer, W, H - yer);
      c.fillStyle = '#182a34'; c.fillRect(0, yer, W, 2 * s);
      c.fillStyle = '#0d1b23'; c.fillRect(0, yer + 30 * s, W, 3 * s);
      for (const l of Y.lambalar) {
        const tx = l.x, ty = yer + 26 * s, ust2 = yer - 20 * s, cx = tx, cy = ust2 - 1 * s;
        c.fillStyle = '#05090c'; c.fillRect(tx - 1.2 * s, ust2, 2.4 * s, ty - ust2);
        c.fillRect(tx - 3 * s, ty - 4 * s, 6 * s, 4 * s);
        c.fillStyle = '#1e3440'; c.fillRect(tx - 1.2 * s, ust2, .8 * s, ty - ust2);
        c.fillStyle = '#05090c';
        c.beginPath(); c.moveTo(tx - 5.5 * s, ust2 - 1 * s); c.lineTo(tx, ust2 - 5.5 * s); c.lineTo(tx + 5.5 * s, ust2 - 1 * s); c.fill();
        const yanik = Boolean(lamba[l.i]);
        if (yanik) {
          const lg = c.createRadialGradient(cx, cy + 4 * s, 1, cx, cy + 4 * s, 30 * s); lg.addColorStop(0, 'rgba(243,232,173,.34)'); lg.addColorStop(1, 'rgba(243,232,173,0)');
          c.fillStyle = lg; c.beginPath(); c.arc(cx, cy + 4 * s, 30 * s, 0, TAM); c.fill();
          c.fillStyle = 'rgba(243,232,173,.10)'; c.beginPath(); c.ellipse(cx, yer + 26 * s, 20 * s, 4.5 * s, 0, 0, TAM); c.fill();
        }
        c.fillStyle = yanik ? '#f6eebf' : '#1a2a31';
        c.beginPath(); c.moveTo(cx - 4 * s, cy); c.lineTo(cx + 4 * s, cy); c.lineTo(cx + 2.8 * s, cy + 8 * s); c.lineTo(cx - 2.8 * s, cy + 8 * s); c.fill();
      }
      // kule küresi: B2 ilerledikçe aydınlanır
      const b2 = Math.max(0, Math.min(1, Number(veri.b2Orani) || 0));
      if (b2 > 0) {
        const kg = c.createRadialGradient(kx, ky, kr * .6, kx, ky, kr * 3.4); kg.addColorStop(0, `rgba(223,233,239,${(.32 * b2).toFixed(3)})`); kg.addColorStop(1, 'rgba(223,233,239,0)');
        c.fillStyle = kg; c.beginPath(); c.arc(kx, ky, kr * 3.4, 0, TAM); c.fill();
      }
      c.fillStyle = kar(RGB('#21394a'), TAZE, .12 + .78 * b2); c.beginPath(); c.arc(kx, ky, kr, 0, TAM); c.fill();
      c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(kx - kr * .35, ky - kr * .35, kr * .35, 0, TAM); c.fill();
    }

    function ciz(t) {
      if (!Y) return;
      const { W, H, s, yer, kule: k } = Y;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.drawImage(onbellek, 0, 0, W, H);
      for (const p of titrekler) {
        let f = azMi() ? .72 : .62 + .38 * (.5 + .5 * Math.sin(t / 1000 * p.sp + p.ph));
        if (!azMi() && Math.sin(t / 1000 * p.sp * .37 + p.ph * 2) > .965) f *= .4;
        g.fillStyle = palet[p.ki][Math.round(Math.max(0, Math.min(1, f)) * KADEME)];
        g.fillRect(p.x, yer - p.dy, p.w, p.h);
      }
      const yan = azMi() ? 1 : (Math.sin(t / 1000 * 2.1) > .55 ? 1 : .25);   // kule ışığı < 3 Hz
      g.fillStyle = `rgba(255,86,70,${yan})`; g.beginPath(); g.arc(k.x, yer - k.h - 1.5 * s, 2.2 * s, 0, TAM); g.fill();
      if (cicek.length) {
        cicek = cicek.filter(cc => t - cc.t0 < 900);
        for (const cc of cicek) {
          if (t < cc.t0) continue;
          const q = Math.max(0, (t - cc.t0) / 900), r = (4 + 16 * q) * s;
          const gr = g.createRadialGradient(cc.x, cc.y, 0, cc.x, cc.y, r); gr.addColorStop(0, `rgba(250,244,205,${(.75 * (1 - q)).toFixed(3)})`); gr.addColorStop(1, 'rgba(250,244,205,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(cc.x, cc.y, r, 0, TAM); g.fill();
        }
      }
      if (secili >= 0) {
        const b = Y.binalar[secili];
        g.strokeStyle = 'rgba(243,232,173,.85)'; g.lineWidth = 1.5; g.strokeRect(b.x - 2, yer - b.h - 2, b.w + 4, b.h + 2);
      }
    }

    const bagliMi = () => cv.isConnected !== false;
    const caliskan = () => !olu && gorunur && !azMi() && !(globalThis.document && globalThis.document.hidden);
    function dongu(t) {
      raf = 0;
      if (olu) return;
      if (!bagliMi()) { temizle(); return; }
      if (!sonT || t - sonT >= 33) { sonT = t; ciz(t); }   // titreme < 3 Hz; 30 kare/sn yeter
      if (caliskan()) raf = globalThis.requestAnimationFrame(dongu);
    }
    function tetik() {
      if (olu) return;
      if (!caliskan()) { ciz(simdiMs()); return; }
      if (!raf) { sonT = 0; raf = globalThis.requestAnimationFrame(dongu); }
    }
    function durdur() { if (raf) { if (globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(raf); raf = 0; } }

    // seçim ve ipucu
    const binaBul = (x, y) => gaslichtBinaBul(Y, x, y);
    function secimMetni(b) {
      const say = b.v.say, ad = adlar.get(b.id) || (b.no ? 'Ünite ' + b.no : 'Kişisel');
      return `${ad}. ${b.v.seviye}, ${b.pn} kart: ${say.isik} ışıkta, ${say.titrek} titriyor, ${say.karanlik} karanlık${b.v.pasif ? ' (çalışma dışı)' : ''}.`;
    }
    function ipucuGoster(i) {
      if (!ipucu) return;
      if (i < 0) { ipucu.hidden = true; return; }
      const b = Y.binalar[i], metin = secimMetni(b);
      ipucu.innerHTML = kac(metin);
      if (secimEl) secimEl.textContent = metin;
      ipucu.hidden = false;
      if (ipucu.style) {
        ipucu.style.left = Math.min(Y.W - 130, Math.max(130, b.x + b.w / 2)) + 'px';
        ipucu.style.top = Math.max(70, Y.yer - b.h - b.catiH - 8 - (kirp ? kirp.ustKirp : 0)) + 'px';
      }
    }
    function sec(i) { secili = i; ipucuGoster(i); tetik(); }
    const nokta = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * Y.W / (r.width || Y.W), (e.clientY - r.top) * Y.H / (r.height || Y.H)]; };
    const olaylar = [];
    const dinle = (hedef, ad, fn) => { hedef.addEventListener(ad, fn); olaylar.push([hedef, ad, fn]); };
    dinle(cv, 'pointermove', e => { if (e.pointerType !== 'mouse') return; const i = binaBul(...nokta(e)); if (i !== secili) sec(i); });
    dinle(cv, 'pointerdown', e => { if (e.pointerType === 'mouse') return; sec(binaBul(...nokta(e))); });
    dinle(cv, 'click', e => { const i = binaBul(...nokta(e)); if (i >= 0 && onBina) onBina(Y.binalar[i].id); });
    dinle(cv, 'pointerleave', () => sec(-1));
    const sirali = () => Y.binalar.map((b, i) => [b.no, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    dinle(cv, 'keydown', e => {
      if (e.key === 'Enter' && secili >= 0 && onBina) { e.preventDefault(); onBina(Y.binalar[secili].id); return; }
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Escape') return;
      e.preventDefault();
      if (e.key === 'Escape') { sec(-1); return; }
      const sr = sirali(); if (!sr.length) return;
      let n = sr.indexOf(secili);
      n = n < 0 ? 0 : (n + (e.key === 'ArrowRight' ? 1 : -1) + sr.length) % sr.length;
      sec(sr[n]);
      const b = Y.binalar[secili];
      if (sar.scrollTo) sar.scrollTo({ left: Math.max(0, b.x - (sar.clientWidth || 0) / 2), behavior: azMi() ? 'auto' : 'smooth' });
    });
    dinle(cv, 'blur', () => sec(-1));
    if (globalThis.document && globalThis.document.addEventListener) dinle(globalThis.document, 'visibilitychange', () => { if (globalThis.document.hidden) durdur(); else tetik(); });

    mq = globalThis.matchMedia ? globalThis.matchMedia('(prefers-reduced-motion: reduce)') : null;
    az = Boolean(mq && mq.matches);
    const azDegisti = () => { az = Boolean(mq && mq.matches); durdur(); tetik(); };
    if (mq && mq.addEventListener) mq.addEventListener('change', azDegisti);

    function temizle() {
      if (olu) return;
      olu = true; durdur();
      for (const [h, ad, fn] of olaylar) if (h.removeEventListener) h.removeEventListener(ad, fn);
      olaylar.length = 0;
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      if (mq && mq.removeEventListener) mq.removeEventListener('change', azDegisti);
      io = ro = mq = null;
    }

    paletKur();
    kur();
    // Oturumda cevaplanan kartların pencereleri bir kez çiçeklenir; küme sonra boşalır.
    const idler = secenek.cicekIdleri;
    if (idler && idler.size && !azMi()) {
      const yer = new Map();
      for (const u of secenek.uniteler || []) (u.kartlar || []).forEach((k, j) => { if (idler.has(k.id)) yer.set(u.id + '\u0000' + j, true); });
      const t0 = simdiMs();
      let n = 0;
      for (const p of Y.pencereler) {
        if (n >= 40) break;
        if (yer.has(p.b.id + '\u0000' + p.j)) { cicek.push({ x: p.x + p.w / 2, y: Y.yer - p.dy + p.h / 2, t0: t0 + 160 + (n++) * 60 }); cicekHedef.push({ bina: p.b.id, j: p.j }); }
      }
    }
    if (idler && idler.clear) idler.clear();
    if (typeof globalThis.IntersectionObserver === 'function') {
      gorunur = false;
      io = new globalThis.IntersectionObserver(es => {
        if (olu) return;
        gorunur = Boolean(es[es.length - 1] && es[es.length - 1].isIntersecting);
        if (gorunur) tetik(); else durdur();
      });
      io.observe(cv);
      gorunur = true;   // ilk kare hemen çizilsin; gözlemci dışarıdaysa durdurur
    }
    if (typeof globalThis.ResizeObserver === 'function') {
      ro = new globalThis.ResizeObserver(() => {
        if (olu) return;
        const w = Math.max(900, Math.round(sar.clientWidth || 0));
        if (Y && w !== Y.W) { kur(); tetik(); }
      });
      ro.observe(sar);
    }
    tetik();
    return { temizle, canliTitrek: titrekler.length, cicekHedef, kirp };
  }

  // ------------------------------------------------------------------ Linie (metro şeması)
  const LN_RENK = { 'Kişisel': 'kis', A1: 'a1', A2: 'a2', B1: 'b1', B2: 'b2' };
  const LN_C = 2 * Math.PI * 11;                                   // halka çevresi
  const lnOran = x => { const n = Number(x); return n > 0 ? Math.min(1, n) : 0; };
  const lnRenk = d => LN_RENK[d && d.seviye] || 'bos';             // hat/halka rengi (CSS: --ln-<anahtar>)
  const lnSayi = x => { const n = Number(x); return n > 0 ? Math.floor(n) : 0; };

  const linieYolcu = bekleyen => Math.min(9, Math.ceil(lnSayi(bekleyen) / 3));

  // Seviye grupları 12'şerli: Hatalarım + Ünite 1–12, 13–24, ... Ardışık aynı gruplar bir satırdır.
  const lnGrup = no => (no >= 1 ? Math.max(0, Math.ceil(no / 12) - 1) : 0);

  function linieYerlesim(duraklar, W) {
    W = Math.max(320, Math.round(Number(W)) || 320);
    const dar = W < 760;
    let satirlar = [];
    (duraklar || []).forEach((d, i) => {
      const g = lnGrup(d.no), son = satirlar[satirlar.length - 1];
      if (son && son.g === g) son.i.push(i); else satirlar.push({ g, i: [i] });
    });
    satirlar = satirlar.map(s => s.i);
    if (dar) satirlar = satirlar.flatMap(s => { const yari = Math.ceil(s.length / 2); return s.length > 1 ? [s.slice(0, yari), s.slice(yari)] : [s]; });
    const en = Math.max(2, ...satirlar.map(s => s.length));
    const mx = dar ? 30 : 64, dx = (W - 2 * mx) / (en - 1), dy = dar ? 100 : 112, my = 72;
    const konum = new Array((duraklar || []).length);
    let x = mx, yon = 1;
    satirlar.forEach((s, ri) => {
      s.forEach((i, j) => { if (j > 0) x += dx * yon; konum[i] = { x, y: my + ri * dy, ri }; });
      yon = -yon;
    });
    const H = my + Math.max(0, satirlar.length - 1) * dy + 56;
    return { W, H, dar, mx, dy, konum, satirlar };
  }

  // Klavye: ok tuşları ±1 (yılan hat sırası), Home/End uçlar, Enter/boşluk durağı açar.
  function linieTus(i, tus, son) {
    const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: son }[tus];
    if (j !== undefined) return { git: Math.max(0, Math.min(son, j)) };
    if (tus === 'Enter' || tus === ' ') return { ac: i };
    return null;
  }

  const lnKisaAd = d => {
    if (!(d.no >= 1)) return String(d.ad || '').replace(/\s*\(kişisel\)\s*$/i, '') || 'Hatalarım';
    const ad = String(d.ad || '').replace(/^Ünite\s+\d+\s*[—–-]\s*/i, '').replace(/\s*\((A1|A2|B1|B2)\)\s*$/, '');
    return ('Ü' + d.no + ' ' + (/^Ünite\s+\d+$/i.test(ad) ? '' : ad)).trim();
  };

  // Kalkış tablosu üç satırı: durak, pekişme, bekleyen.
  function liniePano(d, trenMi) {
    const yuzde = Math.round(lnOran(d.olgunOrani) * 100);
    const bek = lnSayi(d.bekleyen);
    const t1 = lnKisaAd(d);
    const t2 = `${d.seviye || ''} %${yuzde}`.trim();
    const t3 = d.pasif ? 'Çalışma dışı' : bek ? `${bek} kart${trenMi ? ', tren burada' : ''}` : trenMi ? 'Tren burada' : 'Yok';
    return { t1, t2, t3, oku: `${t1}. Pekişme ${t2}. Bekleyen: ${t3}.` };
  }

  function linieHtml() {
    const satir = (ad, n) => `<div class="linie-pano-satir" aria-hidden="true"><span>${ad}</span><div class="linie-flap" id="linie-p${n}"></div></div>`;
    return `<div class="linie-pano">${satir('Durak', 1)}${satir('Pekişme', 2)}${satir('Bekleyen', 3)}<p class="gizli" id="linie-oku" aria-live="polite"></p></div>
    <div class="linie-sar" id="linie-sar"><svg id="linie-svg" role="group" aria-label="Ünite hattı"></svg></div>`;
  }

  // Tren durağının dizini: geçerli trenNo, yoksa ilk aktif seviyeli durak, yoksa ilk seviyeli; hiçbiri yoksa -1.
  function linieTrenDizini(duraklar, trenNo) {
    let i = duraklar.findIndex(d => d.no >= 1 && d.no === trenNo);
    if (i < 0) i = duraklar.findIndex(d => d.no >= 1 && !d.pasif);
    if (i < 0) i = duraklar.findIndex(d => d.no >= 1);
    return i;
  }

  function linieSvg(duraklar, Y, secili, trenI) {
    let hat = '', durak = '', etiket = '', yolcu = '';
    const ilkSeviye = new Set();
    for (let i = 0; i < duraklar.length - 1; i++) {
      const a = Y.konum[i], b = Y.konum[i + 1];
      const kis = i === 0 && duraklar[0].seviye === 'Kişisel';
      let p;
      if (a.ri === b.ri) p = `M${a.x} ${a.y} L${b.x} ${b.y}`;
      else {
        const sag = b.x >= Y.W / 2, ry = (b.y - a.y) / 2, rx = Math.min(ry, Y.mx - 6);
        p = `M${a.x} ${a.y} A${rx} ${ry} 0 0 ${sag ? 1 : 0} ${b.x} ${b.y}`;
      }
      hat += `<path class="hat${kis ? ' k' : ''}" d="${p}" style="stroke:var(--ln-${kis ? 'kis' : lnRenk(duraklar[i + 1])})"/>`;
    }
    duraklar.forEach((d, i) => {
      const k = Y.konum[i], renk = d.pasif ? 'bos' : lnRenk(d), oran = d.pasif ? 0 : lnOran(d.olgunOrani);
      const dolu = oran >= 0.8, bek = d.pasif ? 0 : lnSayi(d.bekleyen), tren = i === trenI;
      const durum = d.pasif ? 'çalışma dışı' : `yüzde ${Math.round(oran * 100)} pekişmiş, ${bek} kart bekliyor`;
      const etiketMetin = `${d.ad || d.id}: ${durum}${tren ? ', tren burada' : ''}`;
      durak += `<g class="durak${i === secili ? ' secili' : ''}${d.pasif ? ' pasif' : ''}" data-i="${i}" data-id="${kac(d.id)}" tabindex="${i === secili ? 0 : -1}" role="button" aria-label="${kac(etiketMetin)}">
        <circle class="vurus" cx="${k.x}" cy="${k.y}" r="22"/>
        <circle class="pek" cx="${k.x}" cy="${k.y}" r="11" style="stroke:var(--ln-${renk});stroke-dasharray:${(LN_C * oran).toFixed(1)} ${LN_C.toFixed(1)}" transform="rotate(-90 ${k.x} ${k.y})"/>
        <circle class="dis${dolu ? ' dolu' : ''}" cx="${k.x}" cy="${k.y}" r="6.5" style="stroke:var(--ln-${renk});${dolu ? 'fill:var(--ln-' + renk + ')' : ''}"/>
        <circle class="odak" cx="${k.x}" cy="${k.y}" r="15"/>
        <text x="${k.x}" y="${k.y + 30}">${d.no >= 1 ? d.no : 'H'}</text></g>`;
      const sv = d.no >= 1 ? LN_RENK[d.seviye] && d.seviye : '';
      if (sv && !ilkSeviye.has(sv)) { ilkSeviye.add(sv); etiket += `<text class="seviye-et" x="${k.x}" y="${k.y - 44}" text-anchor="middle">${kac(sv)}</text>`; }
      if (!tren && !d.pasif) {
        const n = linieYolcu(bek);
        for (let j = 0; j < n; j++) yolcu += `<circle class="yolcu" cx="${(k.x - 5 + (j % 3) * 5).toFixed(1)}" cy="${(k.y - 19 - Math.floor(j / 3) * 5).toFixed(1)}" r="1.9"/>`;
      }
    });
    const t = trenI >= 0 ? Y.konum[trenI] : null;
    const trenSvg = t ? `<g class="tren" transform="translate(${t.x} ${t.y - 34})" aria-hidden="true"><rect class="g" x="-19" y="-8" width="38" height="16" rx="7"/><rect class="c" x="-13" y="-4" width="7" height="5" rx="1"/><rect class="c" x="-3.5" y="-4" width="7" height="5" rx="1"/><rect class="c" x="6" y="-4" width="7" height="5" rx="1"/><path d="M-4 9 L4 9 L0 15 Z"/></g>` : '';
    return `<g aria-hidden="true">${hat}</g><g aria-hidden="true">${etiket}</g><g aria-hidden="true">${yolcu}</g><g>${durak}</g>${trenSvg}`;
  }

  const LN_HARF = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZabcçdefgğhıijklmnoöprsştuüvyz0123456789';

  function linieBagla(kap, veri, secenek = {}) {
    const sor = s => (kap && typeof kap.querySelector === 'function' ? kap.querySelector(s) : null);
    const svg = sor('#linie-svg');
    const sar = sor('#linie-sar') || (svg && svg.parentNode) || null;
    const panolar = [sor('#linie-p1'), sor('#linie-p2'), sor('#linie-p3')];
    const oku = sor('#linie-oku');
    const onDurak = typeof secenek.onDurak === 'function' ? secenek.onDurak : null;
    if (!svg) return { temizle() {} };

    const duraklar = Array.from((veri && veri.duraklar) || []);
    const trenI = linieTrenDizini(duraklar, veri && veri.trenNo);
    let secili = trenI >= 0 ? trenI : 0;
    let Y = null, olu = false, rz = 0, sonW = -1;
    const zamanlayici = new Map();
    const olaylar = [];
    const dinle = (hedef, ad, fn) => { hedef.addEventListener(ad, fn); olaylar.push([hedef, ad, fn]); };
    const azMi = () => Boolean(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);

    // Bölmeli panel: harf harf dönen hücreler; azaltılmış harekette doğrudan yazılır.
    function flapYaz(el, metin) {
      if (!el) return;
      const px = (globalThis.getComputedStyle ? parseFloat(globalThis.getComputedStyle(el).fontSize) : 22) || 22;
      const N = Math.max(10, Math.min(28, Math.floor((el.clientWidth || 0) / (px * 0.86 + 2))));
      const hedef = (metin.length > N ? metin.slice(0, N - 1).trimEnd() + '…' : metin).padEnd(N);
      if (!el.children || el.children.length !== N) el.innerHTML = Array.from({ length: N }, () => '<span class="hucre"><b> </b></span>').join('');
      const hucreler = Array.from(el.children || []);
      clearInterval(zamanlayici.get(el));
      zamanlayici.delete(el);
      const yaz = (h, c) => { if (h.firstChild) h.firstChild.textContent = c; };
      if (azMi() || !hucreler.length) { hucreler.forEach((h, i) => yaz(h, hedef[i])); return; }
      const adim = hucreler.map((h, i) => (h.firstChild && h.firstChild.textContent === hedef[i] ? 0 : 2 + Math.floor(Math.random() * 4) + Math.floor(i / 3)));
      if (!adim.some(a => a > 0)) return;
      const zm = setInterval(() => {
        let kalan = false;
        hucreler.forEach((h, i) => {
          if (adim[i] <= 0) return;
          adim[i]--;
          yaz(h, adim[i] <= 0 ? hedef[i] : LN_HARF[Math.floor(Math.random() * LN_HARF.length)]);
          if (h.firstChild && typeof h.firstChild.animate === 'function') h.firstChild.animate([{ transform: 'rotateX(75deg)', opacity: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 60 });
          if (adim[i] > 0) kalan = true;
        });
        if (!kalan) { clearInterval(zm); zamanlayici.delete(el); }
      }, 62);
      zamanlayici.set(el, zm);
    }

    function pano() {
      const d = duraklar[secili];
      if (!d) return;
      const p = liniePano(d, secili === trenI);
      flapYaz(panolar[0], p.t1); flapYaz(panolar[1], p.t2); flapYaz(panolar[2], p.t3);
      if (oku) oku.textContent = p.oku;
    }

    function ciz() {
      const W = Math.max(320, Math.round((sar && sar.clientWidth) || 0) || 320);
      Y = linieYerlesim(duraklar, W);
      sonW = W;
      if (svg.setAttribute) { svg.setAttribute('viewBox', `0 0 ${Y.W} ${Y.H}`); svg.setAttribute('width', Y.W); svg.setAttribute('height', Y.H); }
      svg.innerHTML = linieSvg(duraklar, Y, secili, trenI);
    }

    function sec(i, odak) {
      secili = i;
      const gruplar = svg.querySelectorAll ? svg.querySelectorAll('.durak') : [];
      for (const g of gruplar) {
        const acik = Number(g.dataset.i) === i;
        g.classList.toggle('secili', acik);
        g.setAttribute('tabindex', acik ? '0' : '-1');
        if (acik && odak && g.focus) g.focus();
      }
      pano();
    }

    const durakDugumu = e => (e && e.target && typeof e.target.closest === 'function' ? e.target.closest('.durak') : null);
    const indeks = g => { const i = Number(g.dataset.i); return Number.isInteger(i) && i >= 0 && i < duraklar.length ? i : -1; };
    const ac = i => { if (onDurak && duraklar[i]) onDurak(duraklar[i].id); };
    dinle(svg, 'click', e => { const g = durakDugumu(e); if (!g) return; const i = indeks(g); if (i < 0) return; sec(i); ac(i); });
    dinle(svg, 'focusin', e => { const g = durakDugumu(e); const i = g ? indeks(g) : -1; if (i >= 0 && i !== secili) sec(i); });
    dinle(svg, 'pointerover', e => { if (e.pointerType !== 'mouse') return; const g = durakDugumu(e); const i = g ? indeks(g) : -1; if (i >= 0 && i !== secili) sec(i); });
    dinle(svg, 'keydown', e => {
      const g = durakDugumu(e); if (!g) return;
      const i = indeks(g); if (i < 0) return;
      const r = linieTus(i, e.key, duraklar.length - 1);
      if (!r) return;
      e.preventDefault();
      if (r.ac !== undefined) { sec(r.ac); ac(r.ac); } else sec(r.git, true);
    });

    let ro = null;
    ciz(); pano();
    if (typeof globalThis.ResizeObserver === 'function' && sar && typeof sar === 'object' && sar.nodeType) {
      ro = new globalThis.ResizeObserver(() => {
        if (olu) return;
        if (globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(rz);
        const is = () => {
          rz = 0;
          if (olu || Math.round(sar.clientWidth || 0) === sonW) return;
          const odakta = Boolean(svg.contains && globalThis.document && svg.contains(globalThis.document.activeElement));
          ciz(); sec(secili, odakta);
        };
        rz = globalThis.requestAnimationFrame ? globalThis.requestAnimationFrame(is) : (is(), 0);
      });
      ro.observe(sar);
    }

    function temizle() {
      if (olu) return;
      olu = true;
      for (const [h, ad, fn] of olaylar) if (h.removeEventListener) h.removeEventListener(ad, fn);
      olaylar.length = 0;
      for (const zm of zamanlayici.values()) clearInterval(zm);
      zamanlayici.clear();
      if (rz && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(rz);
      if (ro) ro.disconnect();
      ro = null;
    }
    return { temizle };
  }

  const sonOturumKartlari = new Set();

  return { pencereDurumu, gaslichtVerisi, lambalar, linieVerisi, seviye, gaslichtHtml, gaslichtBagla, gaslichtYerlesim, gaslichtKirp, gaslichtBinaBul, linieHtml, linieBagla, linieYerlesim, linieTus, liniePano, linieYolcu, sonOturumKartlari };
})();
