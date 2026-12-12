'use strict';
// Almanca FSRS — Kırmızı kalem: girdi ile hedef arasındaki harf düzeyinde fark.
globalThis.kalemMotor = (() => {
  const NOKTALAMA = new Set('.,!?;:()…¿¡[]„“”«»"');
  const ARTIKEL = /^(der|die|das|den|dem|des)(?=\s)/i;
  const UML = { a: 'ä', o: 'ö', u: 'ü', A: 'Ä', O: 'Ö', U: 'Ü' };
  const KIRP = s => String(s ?? '').trim().replace(/\s+/g, ' ');

  // a: girdi parçası (ofset kadar kaydırılır), b: hedef parçası. Noktalama iki tarafta da yok sayılır.
  function hizala(a, ofset, b) {
    const ai = [];
    const A = [];
    for (let k = 0; k < a.length; k++) if (!NOKTALAMA.has(a[k])) { ai.push(k); A.push(a[k]); }
    const B = [...b].filter(c => !NOKTALAMA.has(c));
    const n = A.length, m = B.length;
    const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 0; i <= n; i++) d[i][0] = i;
    for (let j = 0; j <= m; j++) d[0][j] = j;
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
      }
    }
    // Geri iz: eş > silme > ekleme > değiştirme.
    const ops = [];
    let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && A[i - 1] === B[j - 1] && d[i][j] === d[i - 1][j - 1]) { i--; j--; continue; }
      if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.push({ t: 'del', i: i - 1 }); i--; continue; }
      if (j > 0 && d[i][j] === d[i][j - 1] + 1) { ops.push({ t: 'ins', i, ec: B[j - 1] }); j--; continue; }
      ops.push({ t: 'sub', i: i - 1, uc: A[i - 1], ec: B[j - 1] }); i--; j--;
    }
    ops.reverse();
    const yer = k => (k < n ? ofset + ai[k] : ofset + a.length);
    const sonuc = [];
    for (let k = 0; k < ops.length; k++) {
      const o = ops[k], s = ops[k + 1];
      const sz = (x, y) => x && y && x.t === 'sub' && x.uc === 's' && x.ec === 'ß' && y.t === 'del' && A[y.i] === 's' && Math.abs(x.i - y.i) === 1;
      if (sz(o, s) || sz(s, o)) {
        sonuc.push({ tur: 'sz', ui: yer(Math.min(o.i, s.i)), uj: yer(Math.max(o.i, s.i)), uc: 's', ec: 'ß' });
        k++; continue;
      }
      if (o.t === 'del') sonuc.push({ tur: 'del', ui: yer(o.i) });
      else if (o.t === 'ins') sonuc.push({ tur: 'ins', ui: yer(o.i), ec: o.ec });
      else if (UML[o.uc] === o.ec) sonuc.push({ tur: 'uml', ui: yer(o.i), uc: o.uc, ec: o.ec });
      else if (o.uc.toLowerCase() === o.ec.toLowerCase()) sonuc.push({ tur: 'case', ui: yer(o.i), uc: o.uc, ec: o.ec });
      else sonuc.push({ tur: 'sub', ui: yer(o.i), uc: o.uc, ec: o.ec });
    }
    // Ardışık eksik harfler (aynı ui) tek işarette birleşir; ec soldan sağa okunan eksik metindir.
    const birlesik = [];
    for (const m of sonuc) {
      const son = birlesik[birlesik.length - 1];
      if (m.tur === 'ins' && son && son.tur === 'ins' && son.ui === m.ui) son.ec += m.ec;
      else birlesik.push(m);
    }
    return birlesik;
  }

  function kalemFarki(girdi, hedef) {
    const metin = KIRP(girdi);
    const beklenen = KIRP(hedef);
    const ga = metin.match(ARTIKEL);
    const ha = beklenen.match(ARTIKEL);
    let isaretler = [];
    let gBas = 0, hBas = 0;
    if (ga) gBas = ga[0].length + 1;
    if (ha) hBas = ha[0].length + 1;
    if (ga && ha) {
      if (ga[0] === ha[0]) { /* aynı artikel: işaret yok */ }
      else if (ga[0].toLowerCase() === ha[0].toLowerCase()) isaretler = isaretler.concat(hizala(ga[0], 0, ha[0]));
      else isaretler.push({ tur: 'art', ui: 0, uj: ga[0].length - 1, ec: ha[0] });
    } else if (ha) isaretler.push({ tur: 'artins', ui: 0, ec: ha[0] });
    else if (ga) isaretler.push({ tur: 'artdel', ui: 0, uj: ga[0].length - 1 });
    const kalan = ga ? metin.slice(gBas) : metin;
    isaretler = isaretler.concat(hizala(kalan, gBas, ha ? beklenen.slice(hBas) : beklenen));
    isaretler.sort((x, y) => x.ui - y.ui);
    // Birleşik eksik harf işareti, harf sayısı kadar düzenleme sayılır (eski anlam korunur).
    return { metin, isaretler, duzenleme: isaretler.reduce((n, m) => n + (m.tur === 'ins' ? m.ec.length : 1), 0) };
  }

  function kalemUygunMu(girdi, hedef) {
    const r = kalemFarki(girdi, hedef);
    if (!r.metin || /^(der|die|das|den|dem|des)$/i.test(r.metin)) return false;
    return r.metin.length <= 40 && r.duzenleme <= 6 && r.isaretler.length > 0;
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Ekran okuyucu için Türkçe hata adı.
  function hataAdi(m, metin) {
    const uc = m.uc ?? (m.uj != null ? metin.slice(m.ui, m.uj + 1) : metin[m.ui]);
    switch (m.tur) {
      case 'uml': return `umlaut eksik (${uc} → ${m.ec})`;
      case 'sub': return `yanlış harf (${uc} → ${m.ec})`;
      case 'case': return `büyük/küçük harf (${uc} → ${m.ec})`;
      case 'del': return `fazla harf (${uc})`;
      case 'ins': return m.ec.length > 1 ? `eksik harfler (${m.ec})` : `eksik harf (${m.ec})`;
      case 'sz': return 'ss yerine ß';
      case 'art': return `artikel (${uc} → ${m.ec})`;
      case 'artins': return `artikel eksik (${m.ec})`;
      case 'artdel': return `fazla artikel (${uc})`;
      default: return '';
    }
  }

  function kalemHtml(fark) {
    const harfler = fark.metin.split('').map((c, i) => `<span data-i="${i}">${esc(c)}</span>`).join('');
    const adlar = Array.from(fark.isaretler).map(m => hataAdi(m, fark.metin)).filter(Boolean);
    return `<span class="kalem-satir" lang="de" data-kalem>${harfler}<span class="kalem-katman" aria-hidden="true"></span></span>` +
      `<span class="gizli">${esc(adlar.join(', '))}</span>`;
  }

  function mulberry32(a) {
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function elYolu(cx, cy, rx, ry, tohum) {
    const r = mulberry32(tohum); const N = 26, bas = -2.4 + r() * .3, tur = Math.PI * 2 * 1.08;
    let d = '';
    for (let i = 0; i <= N; i++) {
      const t = bas + tur * i / N, k = 1 + .045 * Math.sin(3 * t + r() * .4) + (i / N) * .05;
      d += (i ? ' L' : 'M') + (cx + Math.cos(t) * rx * k).toFixed(1) + ' ' + (cy + Math.sin(t) * ry * k).toFixed(1);
    }
    return d;
  }

  const SURE_TOPLAM = 2000, ADIM_EN_FAZLA = 330, BASLANGIC = 300, SON_PAYI = 480;

  // kapsayici: [data-kalem] öğesini içeren (ya da kendisi olan) öğe. Yalnız transform/opacity/stroke-dashoffset canlandırılır.
  function kalemCiz(kapsayici, fark, { animasyon = true } = {}) {
    const satir = kapsayici?.matches?.('[data-kalem]') ? kapsayici : kapsayici?.querySelector?.('[data-kalem]');
    const katman = satir?.querySelector('.kalem-katman');
    if (!satir || !katman) return { bitir() {} };
    let bitti = !animasyon;
    let genislik = 0, iptal = false, cizildi = false;
    const olculer = new Map();
    function olcu(fs, aile) {
      const k = `${Math.round(fs * 4)}|${aile}`;
      if (olculer.has(k)) return olculer.get(k);
      const c = document.createElement('canvas').getContext('2d');
      c.font = `${fs}px ${aile}`;
      const m = c.measureText('Hxgü');
      const r = {
        asc: m.fontBoundingBoxAscent || fs * .92, desc: m.fontBoundingBoxDescent || fs * .28,
        xh: c.measureText('x').actualBoundingBoxAscent || fs * .46, cap: c.measureText('H').actualBoundingBoxAscent || fs * .66,
      };
      olculer.set(k, r); return r;
    }
    function ciz(anim) {
      const sp = Array.from(satir.querySelectorAll('[data-i]'));
      if (!sp.length) return;
      satir.classList.toggle('statik', !anim);
      const kb = satir.getBoundingClientRect();
      const cs = getComputedStyle(satir);
      const fs = parseFloat(cs.fontSize);
      const M = olcu(fs, cs.fontFamily);
      const R = i => { const r = sp[Math.max(0, Math.min(sp.length - 1, i))].getBoundingClientRect(); return { x0: r.left - kb.left, x1: r.right - kb.left, y0: r.top - kb.top, y1: r.bottom - kb.top, h: r.height }; };
      const taban = r => r.y0 + M.asc * (r.h / (M.asc + M.desc));
      const isaretler = Array.from(fark.isaretler);
      const adim = Math.min(ADIM_EN_FAZLA, Math.floor((SURE_TOPLAM - BASLANGIC - SON_PAYI) / Math.max(1, isaretler.length - 1)));
      let svg = '', html = '', d = anim ? BASLANGIC : 0;
      const yol = p => { svg += `<path class="iz" d="${p}" style="--d:${d}ms"/>`; };
      const harf = (x, y, t) => { html += `<span class="el" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--d:${d + 160}ms">${esc(t)}</span>`; };
      const ustY = r => r.y0 - fs * .5;
      for (const m of isaretler) {
        if (m.tur === 'uml') {
          const r = R(m.ui), kes = (m.uc === m.uc.toUpperCase() ? (M.asc - M.cap - fs * .04) : (M.asc - M.xh - fs * .05)) / (M.asc + M.desc) * 100;
          html += `<span class="nokta" style="left:${r.x0.toFixed(1)}px;top:${r.y0.toFixed(1)}px;height:${r.h.toFixed(1)}px;line-height:${r.h.toFixed(1)}px;font-size:${fs}px;background-image:linear-gradient(to bottom,var(--rot) 0 ${kes.toFixed(1)}%,transparent ${kes.toFixed(1)}%);--d:${d}ms">${esc(m.ec)}</span>`;
        } else if (m.tur === 'sub' || m.tur === 'case') {
          const r = R(m.ui), cx = (r.x0 + r.x1) / 2, cy = taban(r) - (m.ec === m.ec.toUpperCase() ? M.cap : M.xh) / 2;
          yol(elYolu(cx, cy, (r.x1 - r.x0) / 2 + fs * .13, fs * .36, m.ui + 3));
          harf(cx, ustY(r), m.ec);
        } else if (m.tur === 'del') {
          const r = R(m.ui), b = taban(r);
          yol(`M${(r.x0 + fs * .02).toFixed(1)} ${(b + fs * .06).toFixed(1)} Q${((r.x0 + r.x1) / 2).toFixed(1)} ${(b - fs * .2).toFixed(1)} ${(r.x1 + fs * .05).toFixed(1)} ${(b - fs * .62).toFixed(1)}`);
        } else if (m.tur === 'ins') {
          const r = m.ui < sp.length ? R(m.ui) : R(sp.length - 1), x = m.ui < sp.length ? r.x0 - fs * .015 : r.x1 + fs * .03, b = taban(r);
          yol(`M${(x - fs * .15).toFixed(1)} ${(b + fs * .24).toFixed(1)} L${x.toFixed(1)} ${(b + fs * .02).toFixed(1)} L${(x + fs * .15).toFixed(1)} ${(b + fs * .24).toFixed(1)}`);
          harf(x, ustY(r), m.ec);
        } else if (m.tur === 'sz') {
          const a = R(m.ui), z = R(m.uj), b = taban(a);
          yol(`M${(a.x0 + fs * .04).toFixed(1)} ${(b + fs * .1).toFixed(1)} Q${((a.x0 + z.x1) / 2).toFixed(1)} ${(b + fs * .36).toFixed(1)} ${(z.x1 - fs * .04).toFixed(1)} ${(b + fs * .1).toFixed(1)}`);
          harf((a.x0 + z.x1) / 2, ustY(a), 'ß');
        } else if (m.tur === 'art' || m.tur === 'artdel') {
          const a = R(m.ui), z = R(m.uj), y = taban(a) - M.xh * .5;
          yol(`M${(a.x0 - fs * .06).toFixed(1)} ${(y + fs * .03).toFixed(1)} Q${((a.x0 + z.x1) / 2).toFixed(1)} ${(y - fs * .07).toFixed(1)} ${(z.x1 + fs * .08).toFixed(1)} ${(y - fs * .02).toFixed(1)}`);
          if (m.tur === 'art') harf((a.x0 + z.x1) / 2, ustY(a), m.ec);
        } else if (m.tur === 'artins') {
          const r = R(0), b = taban(r), x = r.x0 - fs * .03;
          yol(`M${(x - fs * .15).toFixed(1)} ${(b + fs * .24).toFixed(1)} L${x.toFixed(1)} ${(b + fs * .02).toFixed(1)} L${(x + fs * .15).toFixed(1)} ${(b + fs * .24).toFixed(1)}`);
          harf(x + fs * .6, ustY(r), m.ec);
        }
        d += adim;
      }
      const W = Math.ceil(kb.width), H = Math.ceil(kb.height);
      katman.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${svg}</svg>${html}`;
      for (const p of katman.querySelectorAll('path')) p.style.setProperty('--l', (Math.ceil(p.getTotalLength()) + 2) + 'px');
    }
    function baslat() { if (!iptal) { genislik = Math.round(satir.getBoundingClientRect().width); cizildi = true; ciz(!bitti); } }
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(baslat, baslat); else baslat();
    if (typeof ResizeObserver === 'function') {
      let kare = 0;
      const ro = new ResizeObserver(() => {
        if (!satir.isConnected) { ro.disconnect(); iptal = true; return; }
        if (!cizildi) return;   // ilk çizimden önceki (yazı tipi yüklenirken) ölçüm animasyonu iptal etmesin
        const w = Math.round(satir.getBoundingClientRect().width);
        if (w === genislik) return;
        genislik = w; bitti = true;
        cancelAnimationFrame(kare); kare = requestAnimationFrame(() => { if (!iptal) ciz(false); });
      });
      ro.observe(satir);
    }
    return { bitir() { bitti = true; satir.classList.add('statik'); } };
  }

  // ------------------------------------------------------------ kelime anatomisi
  const ISIM = /^(der|die|das) ([A-ZÄÖÜ]\S+)$/;
  const BAGLAR = ['s', 'n', 'es', 'en'];
  const BUYUT = t => t.charAt(0).toUpperCase() + t.slice(1);

  // Artikelli kelime kartlarından küçük harfli isim → { artikel, anlam, isim } dizini.
  function isimDizini(kartlar) {
    const dizin = new Map();
    for (const k of kartlar || []) {
      if (!k || k.tur !== 'kelime') continue;
      const o = k.ogeler && k.ogeler[0];
      const m = o && ISIM.exec(KIRP(o.cevap));
      if (!m) continue;
      const anahtar = m[2].toLowerCase();
      if (!dizin.has(anahtar)) dizin.set(anahtar, { artikel: m[1], anlam: KIRP(o.soru), isim: m[2] });
    }
    return dizin;
  }

  function parcaOlustur(t, dizin) {
    const e = dizin.get(t.toLowerCase());
    return e ? { t, artikel: e.artikel, anlam: e.anlam } : { t };
  }

  // Sözcüğü en uzun sondan başlayarak böler: son parça dizinde olmalı, ön parça ≥ 3 harf.
  function bol(w, dizin, ic) {
    for (let i = 3; i <= w.length - 3; i++) {
      const son = w.slice(i);
      if (!dizin.has(son.toLowerCase())) continue;
      const on = onuCoz(w.slice(0, i), dizin);
      if (!on) continue;
      // Özyinelemeli bölmede dizinde olmayan 4 harften kısa sahte parça (Mit|tag) kabul edilmez.
      if (ic && !dizin.has(on[0].t.toLowerCase()) && on[0].t.length < 4) continue;
      return [...on, parcaOlustur(son, dizin)];
    }
    return null;
  }

  // Ön parçayı çözer (kendisi bileşik olabilir); bağ sesi yalnız gerekirse ayrılır.
  function onuCoz(on, dizin) {
    if (on.length < 3) return null;
    const bilinen = s => s.length >= 3 && (dizin.has(s.toLowerCase()) || bol(s, dizin, true) !== null);
    const parca = s => bol(s, dizin, true) || [parcaOlustur(s, dizin)];
    if (bilinen(on)) return parca(on);
    const k = on.toLowerCase();
    for (const b of BAGLAR) {
      if (k.endsWith(b) && bilinen(on.slice(0, -b.length))) return [...parca(on.slice(0, -b.length)), { t: on.slice(-b.length), bag: true }];
    }
    if (k.endsWith('s') && on.length >= 5) return [parcaOlustur(on.slice(0, -1), dizin), { t: on.slice(-1), bag: true }];
    return parca(on);
  }

  function bilesikBol(isim, dizin) {
    const w = KIRP(isim);
    if (!dizin || w.length < 6 || /\s/.test(w)) return null;
    const p = bol(w, dizin);
    return p ? { parcalar: p } : null;
  }

  const GENUS = new Set(['der', 'die', 'das']);
  function anatomiHtml(sonuc, artikel) {
    const p = Array.from(sonuc.parcalar);
    const art = GENUS.has(artikel) ? artikel : '';
    const govde = p.filter(x => !x.bag);
    const kelime = p.map(x => x.t).join('');
    const bag = [...new Set(p.filter(x => x.bag).map(x => x.t))];
    const taban = x => x.artikel ? `${x.artikel} ${BUYUT(x.t)}` : '';
    const adim1 = 'Parçalar: ' + govde.map(x => taban(x) || x.t).join(' + ') + '.' + (bag.length ? ` Aradaki ${bag.join(', ')} yalnızca bağ sesi.` : '');
    const son = govde[govde.length - 1];
    const adim2 = `Son parça belirler: ${taban(son) || son.t}${art ? `, yani ${art} ${kelime}` : ''}.`;
    const html = p.map((x, i) => {
      const renk = x.bag ? 'transparent' : (GENUS.has(x.artikel) ? `var(--${x.artikel})` : 'var(--muted)');
      const alt = !x.bag && x.anlam ? `<small><i>${esc(x.anlam)}</i>${esc(taban(x))}</small>` : '<small></small>';
      return `<span class="parca${x.bag ? ' fg' : ''}" data-k="${i}" style="--c:${renk}"><b>${esc(x.t)}</b>${alt}</span>`;
    }).join('');
    return `<div class="anat-sar" data-adim1="${esc(adim1)}" data-adim2="${esc(adim2)}">` +
      `<button type="button" class="anat-btn" aria-pressed="false" aria-label="${esc(kelime)}: parçalarına ayırmak için dokun">` +
      `<span class="anat" lang="de" data-art="${art}">${art ? `<span class="art art-${art}">${art}</span>` : ''}<span class="anat-kelime">${html}</span></span></button>` +
      `<p class="anat-not" aria-live="polite">Kelimeye dokun: parçalarına ayrılır.</p></div>`;
  }

  // Düğmeyi canlandırır: FLIP ile ayrılma, 1100 ms sonra son parçanın rengi yayılır.
  function anatomiBagla(kok) {
    const sar = kok && kok.querySelector && kok.querySelector('.anat-sar');
    if (!sar) return null;
    const btn = sar.querySelector('.anat-btn'), anat = sar.querySelector('.anat'), kap = sar.querySelector('.anat-kelime'), not = sar.querySelector('.anat-not');
    const ilk = not.textContent;
    const az = () => Boolean(globalThis.matchMedia && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let acik = false, zaman = 0;
    const flip = degis => {
      const once = Array.from(kap.children).map(e => e.getBoundingClientRect());
      degis();
      if (az()) return;
      Array.from(kap.children).forEach((e, i) => {
        const dx = once[i].left - e.getBoundingClientRect().left, dy = once[i].top - e.getBoundingClientRect().top;
        if (Math.abs(dx) + Math.abs(dy) > .5) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.77,0,.175,1)' });
      });
    };
    const yay = () => {
      anat.classList.add('faz2');
      const parca = Array.from(kap.children);
      parca.forEach((e, i) => { e.style.setProperty('--gec', az() ? '0ms' : `${(parca.length - 1 - i) * 110}ms`); });
      not.textContent = sar.dataset.adim2;
    };
    btn.addEventListener('click', () => {
      clearTimeout(zaman);
      acik = !acik;
      btn.setAttribute('aria-pressed', String(acik));
      if (acik) {
        flip(() => anat.classList.add('acik'));
        not.textContent = sar.dataset.adim1;
        if (az()) yay(); else zaman = setTimeout(yay, 1100);
      } else {
        flip(() => anat.classList.remove('acik', 'faz2'));
        not.textContent = ilk;
      }
    });
    return { sar };
  }

  // ---- Cümle koreografisi ----
  const KENAR = /^[.,!?;:()…„“”«»"]+|[.,!?;:()…„“”«»"]+$/g;
  const anahtar = t => t.replace(KENAR, '').toLocaleLowerCase('de');
  const belirtec = m => (String(m ?? '').match(/\S+/g) || []);

  // Her soru kelimesi cevaptaki son kullanılmamış aynı kelimeye eşlenir.
  function ortakKelimeler(soru, cevap) {
    const s = belirtec(soru).map(anahtar), c = belirtec(cevap).map(anahtar);
    const kullanildi = new Set(), esles = [];
    s.forEach((k, i) => {
      if (!k) return;
      for (let j = c.length - 1; j >= 0; j--) {
        if (c[j] === k && !kullanildi.has(j)) { kullanildi.add(j); esles.push([i, j]); break; }
      }
    });
    return { esles, oran: c.length ? esles.length / c.length : 0 };
  }

  // Düğümlerdeki metni tek dizgede birleştirip kelime başına [düğüm, başlangıç, bitiş] parçaları verir.
  function kelimeParcalari(kok) {
    const dugumler = [];
    const yurut = kok.ownerDocument.createTreeWalker(kok, 4 /* SHOW_TEXT */);
    let metin = '';
    for (let n = yurut.nextNode(); n; n = yurut.nextNode()) { dugumler.push({ n, bas: metin.length }); metin += n.nodeValue; }
    const kelimeler = [];
    for (const m of metin.matchAll(/\S+/g)) {
      const bas = m.index, son = bas + m[0].length, parcalar = [];
      for (const d of dugumler) {
        const b = Math.max(bas, d.bas), e = Math.min(son, d.bas + d.n.nodeValue.length);
        if (b < e) parcalar.push({ n: d.n, b: b - d.bas, e: e - d.bas });
      }
      kelimeler.push(parcalar);
    }
    return kelimeler;
  }

  // Cevap kelimelerini span'lere böler (metin aynı kalır); eşleşenleri sorudaki yerinden kaydırır.
  // Dönüş: { bitir() } — animasyonları anında bitirir.
  function koreografi(soruEl, cevapEl, esles) {
    const animler = [];
    const bitir = () => { while (animler.length) { try { animler.pop().finish(); } catch { /* iptal edilmiş */ } } };
    if (!soruEl || !cevapEl || !cevapEl.animate) return { bitir };
    const doc = cevapEl.ownerDocument;
    const soruParca = kelimeParcalari(soruEl);
    const soruKonum = soruParca.map(p => {
      if (!p.length) return null;
      const r = doc.createRange(); r.setStart(p[0].n, p[0].b); r.setEnd(p[0].n, p[0].e);
      const k = r.getClientRects()[0] || r.getBoundingClientRect();
      return k && (k.width || k.height) ? { x: k.left, y: k.top } : null;
    });
    const cevapParca = kelimeParcalari(cevapEl);
    const eslesMap = new Map(esles.map(([si, ci]) => [ci, si]));
    const spanlar = [];
    // Sondan başa böl: erken bölme sonraki düğüm ofsetlerini bozmaz.
    cevapParca.forEach((parcalar, ci) => {
      parcalar.slice().reverse().forEach(({ n, b, e }) => {
        const sonra = n.splitText(e), ic = n.splitText(b);
        void sonra;
        const sp = doc.createElement('span');
        sp.className = 'koreo-k';
        sp.dataset.ci = String(ci);
        ic.parentNode.replaceChild(sp, ic);
        sp.appendChild(ic);
        spanlar.push(sp);
      });
    });
    const olc = spanlar.map(sp => sp.getBoundingClientRect());
    spanlar.forEach((sp, i) => {
      const ci = +sp.dataset.ci, si = eslesMap.get(ci), once = si != null ? soruKonum[si] : null;
      if (once) {
        const dx = once.x - olc[i].left, dy = once.y - olc[i].top;
        animler.push(sp.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.77,0,.175,1)' }));
      } else {
        animler.push(sp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: 280, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' }));
      }
    });
    return { bitir };
  }

  return { kalemFarki, kalemUygunMu, kalemHtml, kalemCiz, isimDizini, bilesikBol, anatomiHtml, anatomiBagla, ortakKelimeler, koreografi };
})();
