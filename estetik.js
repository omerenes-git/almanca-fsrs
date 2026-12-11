'use strict';
// Almanca FSRS — Gerçek 3D Işıklandırmalı Sahne, 3D Karteikarte, Atmosfer Temaları ve 3D Yolculuk Haritası (0 KB dış bağımlılık)
globalThis.estetikMotor = (() => {
  const ATMOSFER_ANAHTAR = 'almanca-atmosfer';

  const ATMOSFERLER = [
    { kod: 'gece', ad: 'Gece Masası', alt: 'Derin lacivert cam & aurora', ornek: ['#080d18', '#68a4ff', '#38d399'] },
    { kod: 'berlin', ad: 'Berlin Kütüphanesi', alt: 'Sıcak arşiv kâğıdı & pirinç', ornek: ['#f6f2e9', '#1c4f45', '#b47c2b'] },
    { kod: 'alpler', ad: 'Alpler Sabahı', alt: 'Ferah buzul & zümrüt', ornek: ['#eef5f7', '#0e6b74', '#10b981'] },
    { kod: 'varsayilan', ad: 'Klasik', alt: 'Temiz açık & koyu', ornek: ['#f5f6f8', '#1b4fd8', '#ffffff'] },
  ];
  const GECERLI_ATMOSFER = new Set(ATMOSFERLER.map(a => a.kod));
  const VARSAYILAN_ATMOSFER = 'gece';

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function azaltilmisHareket() {
    try { return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches); } catch { return false; }
  }

  // ------------------------------------------------------------ 1. Atmosfer temaları
  function atmosferOku() {
    try {
      const k = globalThis.localStorage?.getItem(ATMOSFER_ANAHTAR);
      return GECERLI_ATMOSFER.has(k) ? k : VARSAYILAN_ATMOSFER;
    } catch { return VARSAYILAN_ATMOSFER; }
  }

  function atmosferUygula(kod, secenek = {}) {
    const gecerli = GECERLI_ATMOSFER.has(kod) ? kod : VARSAYILAN_ATMOSFER;
    if (secenek.kaydet !== false) {
      try { globalThis.localStorage?.setItem(ATMOSFER_ANAHTAR, gecerli); } catch {}
    }
    const kok = globalThis.document?.documentElement;
    if (kok?.setAttribute) {
      if (gecerli === 'varsayilan') kok.removeAttribute?.('data-atmosfer');
      else kok.setAttribute('data-atmosfer', gecerli);
    }
    const menu = globalThis.document?.getElementById?.('atmosfer-menu');
    if (menu) {
      menu.querySelectorAll?.('[data-atm]')?.forEach?.(b => {
        const secili = b.dataset.atm === gecerli;
        b.classList?.toggle?.('on', secili);
        b.setAttribute?.('aria-checked', secili ? 'true' : 'false');
      });
    }
    const sel = globalThis.document?.getElementById?.('atm');
    if (sel && sel.value !== gecerli) sel.value = gecerli;
    return gecerli;
  }

  function atmosferMenuHtml(aktif = atmosferOku()) {
    return ATMOSFERLER.map(a => {
      const on = a.kod === aktif;
      return `<button type="button" class="atmosfer-oge${on ? ' on' : ''}" data-atm="${esc(a.kod)}" role="menuitemradio" aria-checked="${on ? 'true' : 'false'}">
        <span class="atm-ornek" aria-hidden="true">${a.ornek.map(r => `<i style="background:${r}"></i>`).join('')}</span>
        <span class="atm-metin"><b>${esc(a.ad)}</b><span>${esc(a.alt)}</span></span>
        <span class="atm-tik" aria-hidden="true">${on ? '✓' : ''}</span>
      </button>`;
    }).join('');
  }

  function atmosferBagla(btn, menu) {
    if (!btn || !menu) return;
    const kapat = () => {
      menu.hidden = true;
      btn.setAttribute?.('aria-expanded', 'false');
    };
    const ac = () => {
      menu.innerHTML = atmosferMenuHtml();
      menu.hidden = false;
      btn.setAttribute?.('aria-expanded', 'true');
    };
    btn.addEventListener?.('click', (e) => {
      e.stopPropagation?.();
      if (menu.hidden) ac();
      else kapat();
    });
    menu.addEventListener?.('click', (e) => {
      const oge = e.target?.closest?.('[data-atm]');
      if (!oge) return;
      atmosferUygula(oge.dataset.atm);
      ac();
      setTimeout(kapat, 90);
    });
    globalThis.document?.addEventListener?.('click', (e) => {
      if (menu.hidden) return;
      if (!btn.contains?.(e.target) && !menu.contains?.(e.target)) kapat();
    });
    globalThis.document?.addEventListener?.('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) kapat();
    });
  }

  // ------------------------------------------------------------ 2. 3D Fiziksel Karteikarte Tilt
  function kartTiltBagla(kartEl) {
    if (!kartEl || azaltilmisHareket()) return;
    let inceFare = false;
    try { inceFare = Boolean(globalThis.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches); } catch {}
    if (!inceFare) return;

    const sifirla = () => {
      kartEl.style?.setProperty?.('--tilt-x', '0deg');
      kartEl.style?.setProperty?.('--tilt-y', '0deg');
      kartEl.style?.setProperty?.('--parla-x', '50%');
      kartEl.style?.setProperty?.('--parla-y', '50%');
      kartEl.classList?.remove?.('kart-egimli');
    };
    kartEl.addEventListener?.('pointermove', (e) => {
      const aktif = globalThis.document?.activeElement;
      if (aktif?.matches?.('input, textarea')) { sifirla(); return; }
      const r = kartEl.getBoundingClientRect?.();
      if (!r || !r.width || !r.height) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      kartEl.style?.setProperty?.('--tilt-x', `${(-ny * 3.8).toFixed(2)}deg`);
      kartEl.style?.setProperty?.('--tilt-y', `${(nx * 4.6).toFixed(2)}deg`);
      kartEl.style?.setProperty?.('--parla-x', `${((nx + 1) * 50).toFixed(1)}%`);
      kartEl.style?.setProperty?.('--parla-y', `${((ny + 1) * 50).toFixed(1)}%`);
      kartEl.classList?.add?.('kart-egimli');
    });
    kartEl.addEventListener?.('pointerleave', sifirla);
  }

  // ------------------------------------------------------------ 3. Artikel Ortam Işığı
  function artikelParlamaSinifi(kart, oge, sonuc) {
    const kod = sonuc?.kod;
    if (kod !== 'dogru' && kod !== 'harf' && kod !== 'umlaut') return null;
    const metin = String(sonuc?.tam || sonuc?.hedef || oge?.cevap || '').trim().toLowerCase();
    const m = metin.match(/^(der|die|das)\s+\S/);
    if (!m) return null;
    return `art-parla-${m[1]}`;
  }

  // ------------------------------------------------------------ 4. Canlı Bugün Hero Halkası
  function heroHalkaHtml(oran, yuzde) {
    const sinirli = Math.max(0, Math.min(1, Number(oran) || 0));
    const r = 35;
    const cevre = 2 * Math.PI * r;
    const bosluk = cevre * (1 - sinirli);
    const aci = -90 + sinirli * 360;
    const rad = (aci * Math.PI) / 180;
    const ucX = 44 + r * Math.cos(rad);
    const ucY = 44 + r * Math.sin(rad);
    return `<div class="halka halka-3d" style="--p:${sinirli.toFixed(3)}" role="img" aria-label="Bugünkü hedefin yüzde ${yuzde} kadarı tamam">
      <svg class="halka-svg" viewBox="0 0 88 88" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="halkaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="var(--ok)" />
            <stop offset="100%" stop-color="var(--acc)" />
          </linearGradient>
        </defs>
        <circle class="halka-iz" cx="44" cy="44" r="${r}" />
        <circle class="halka-dolgu" cx="44" cy="44" r="${r}" stroke="url(#halkaGrad)" stroke-dasharray="${cevre.toFixed(2)}" stroke-dashoffset="${bosluk.toFixed(2)}" />
        ${sinirli > 0.02 ? `<circle class="halka-uc" cx="${ucX.toFixed(2)}" cy="${ucY.toFixed(2)}" r="3.6" />` : ''}
      </svg>
      <span>%${yuzde}</span>
    </div>`;
  }

  // ------------------------------------------------------------ 5. 3D Çevrilebilir Oturum Madalyonu + Parçacık
  function madalyonHtml({ yuzde = null, yapilan = 0, dk = 1, seri = 0, baslik = 'Oturum tamamlandı' } = {}) {
    const anaSayi = yuzde !== null && yuzde !== undefined ? `%${yuzde}` : `${yapilan}`;
    const anaEtiket = yuzde !== null && yuzde !== undefined ? 'ilk cevapta doğru' : 'kart çalışıldı';
    const ovgu = yuzde === null || yuzde === undefined
      ? 'Gut gemacht!'
      : yuzde >= 90 ? 'Hervorragend!' : yuzde >= 75 ? 'Stark gemacht!' : 'Weiter so!';
    return `<div class="madalyon-sahne">
      <canvas class="madalyon-parcacik" width="320" height="220" aria-hidden="true"></canvas>
      <button type="button" class="madalyon-3d" id="madalyon-3d" aria-pressed="false" title="${esc(baslik)} — Çevirmek için dokun">
        <span class="madalyon-yuz on">
          <svg class="madalyon-defne" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 46c-7-5-11-14-9-25 4 2 7 5 9 9-2-6-2-12 0-17 4 3 6 7 7 12"/>
            <path d="M46 46c7-5 11-14 9-25-4 2-7 5-9 9 2-6 2-12 0-17-4 3-6 7-7 12"/>
            <circle cx="32" cy="18" r="3.2"/>
            <path d="M23 51h18" stroke-width="2.2"/>
          </svg>
          <strong class="madalyon-deger">${esc(anaSayi)}</strong>
          <span class="madalyon-alt">${esc(anaEtiket)}</span>
          <span class="madalyon-ipucu">Çevir ↻</span>
        </span>
        <span class="madalyon-yuz arka">
          <strong class="madalyon-ovgu" lang="de">${esc(ovgu)}</strong>
          <span class="madalyon-alt">${yapilan} cevap · ${dk} dk</span>
          <span class="madalyon-seri">${seri ? `${seri} günlük seri` : 'Düzenli FSRS ritmi'}</span>
        </span>
      </button>
    </div>`;
  }

  function madalyonBagla(kapsayici) {
    const btn = kapsayici?.querySelector?.('#madalyon-3d');
    if (!btn) return;
    btn.addEventListener?.('click', () => {
      const acik = btn.classList?.toggle?.('cevrildi');
      btn.setAttribute?.('aria-pressed', acik ? 'true' : 'false');
    });

    const tuval = kapsayici?.querySelector?.('.madalyon-parcacik');
    if (!tuval || azaltilmisHareket() || typeof tuval.getContext !== 'function') return;
    const ctx = tuval.getContext('2d');
    if (!ctx) return;

    const renkler = ['#1b4fd8', '#0f764a', '#d97706', '#7eaaff', '#5ee0a4'];
    const parcaciklar = Array.from({ length: 24 }, (_, i) => {
      const aci = (i / 24) * Math.PI * 2 + (i % 3) * 0.14;
      const hiz = 1.4 + (i % 5) * 0.55;
      return {
        x: 160,
        y: 110,
        vx: Math.cos(aci) * hiz,
        vy: Math.sin(aci) * hiz - 0.6,
        boyut: 2.2 + (i % 3) * 1.1,
        renk: renkler[i % renkler.length],
      };
    });

    const basla = globalThis.performance?.now?.() || Date.now();
    const sure = 920;
    const ciz = (simdi) => {
      const t = Math.min(1, ((simdi || Date.now()) - basla) / sure);
      ctx.clearRect(0, 0, tuval.width, tuval.height);
      const alfa = 1 - t * t;
      for (const p of parcaciklar) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.035;
        ctx.globalAlpha = Math.max(0, alfa);
        ctx.fillStyle = p.renk;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.boyut * (1 - t * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (t < 1 && globalThis.requestAnimationFrame) globalThis.requestAnimationFrame(ciz);
      else ctx.clearRect(0, 0, tuval.width, tuval.height);
    };
    if (globalThis.requestAnimationFrame) globalThis.requestAnimationFrame(ciz);
  }

  // ------------------------------------------------------------ 6. Gerçek 3D Işıklandırmalı Sahne & Bilgi Küresi / Yolculuk Yolu
  const SEVIYE_PALET = {
    A1: { ana: '#10b981', parlak: '#a7f3d0', koyu: '#064e3b' },
    A2: { ana: '#3b82f6', parlak: '#bfdbfe', koyu: '#1e3a8a' },
    B1: { ana: '#f59e0b', parlak: '#fde68a', koyu: '#78350f' },
    B2: { ana: '#6366f1', parlak: '#c7d2fe', koyu: '#312e81' },
    kisisel: { ana: '#06b6d4', parlak: '#a5f3fc', koyu: '#164e63' },
  };

  // Sabit tohumlu 36 adet 3D yıldız/toz parçacığı
  const PARALAKS_TOZ = Array.from({ length: 36 }, (_, i) => {
    const phi = i * 2.3999632;
    const y = 1 - ((i + 0.5) / 36) * 2;
    const r0 = Math.sqrt(Math.max(0.05, 1 - y * y));
    const mesafe = 1.28 + (i % 5) * 0.16;
    return {
      x: Math.cos(phi) * r0 * mesafe,
      y: y * mesafe,
      z: Math.sin(phi) * r0 * mesafe,
      boyut: 0.9 + (i % 3) * 0.55,
      alfa: 0.22 + (i % 4) * 0.12,
    };
  });

  function uniteSeviyesiBul(u) {
    if (!u?.no) return 'kisisel';
    if (u.no <= 12) return 'A1';
    if (u.no <= 24) return 'A2';
    if (u.no <= 36) return 'B1';
    return 'B2';
  }

  function haritaVerisiHazirla(uniteler, durumMap, pasifList = [], simdi = Date.now(), filtreSeviye = 'tumu') {
    const pasifSet = new Set(Array.isArray(pasifList) ? pasifList : []);
    const suzulen = (uniteler || []).filter(u => {
      if (filtreSeviye === 'tumu') return true;
      return uniteSeviyesiBul(u) === filtreSeviye;
    });
    const n = suzulen.length;
    const altinAci = Math.PI * (3 - Math.sqrt(5));

    return suzulen.map((u, i) => {
      const kartlar = u.kartlar || [];
      const toplam = kartlar.length;
      let gorulen = 0, olgun = 0, vade = 0;
      for (const k of kartlar) {
        const st = durumMap?.get?.(k.id);
        if (!st) continue;
        gorulen++;
        if (st.sonPuan !== 1 && st.S >= 21) olgun++;
        if (st.vade <= simdi) vade++;
      }
      const seviye = uniteSeviyesiBul(u);
      const oran = toplam ? olgun / toplam : 0;
      const gorulmeOran = toplam ? gorulen / toplam : 0;
      const durum = toplam > 0 && olgun >= Math.max(1, Math.round(toplam * 0.65))
        ? 'olgun'
        : gorulen > 0 ? 'devam' : 'yeni';
      const palet = SEVIYE_PALET[seviye] || SEVIYE_PALET.A2;

      const t = n > 1 ? i / (n - 1) : 0.5;
      const ky = 0.86 - t * 1.72;
      const kr = Math.sqrt(Math.max(0.02, 1 - ky * ky));
      const kPhi = i * altinAci;
      const kure = { x: Math.cos(kPhi) * kr, y: ky, z: Math.sin(kPhi) * kr };

      const yy = -0.88 + t * 1.76;
      const yAci = t * Math.PI * 6.5;
      const yR = 0.84 - t * 0.16;
      const yol = { x: Math.cos(yAci) * yR, y: yy, z: Math.sin(yAci) * yR };

      return {
        indeks: i,
        id: u.id,
        no: u.no || 0,
        baslik: u.baslik || u.id,
        kisaAd: u.no ? `Ü${u.no}` : 'Özel',
        seviye,
        toplam,
        gorulen,
        olgun,
        vade,
        oran,
        gorulmeOran,
        durum,
        pasif: pasifSet.has(u.id),
        renk: palet.ana,
        palet,
        kure,
        yol,
      };
    });
  }

  function nokta3dCevir(p, cy, sy, cp, sp, mesafe, odak, cx, cyEkr) {
    const x1 = p.x * cy - p.z * sy;
    const z1 = p.x * sy + p.z * cy;
    const y2 = p.y * cp - z1 * sp;
    const z2 = p.y * sp + z1 * cp;
    const olcek = mesafe / Math.max(0.55, mesafe + z2);
    return {
      sx: cx + x1 * odak * olcek,
      sy: cyEkr - y2 * odak * olcek,
      z2,
      olcek,
    };
  }

  function haritaProjeksiyon(noktalar, kamera = {}) {
    const yaw = kamera.yaw || 0;
    const pitch = kamera.pitch || 0;
    const zoom = kamera.zoom || 1;
    const genislik = kamera.genislik || 720;
    const yukseklik = kamera.yukseklik || 400;
    const mod = kamera.mod === 'yol' ? 'yol' : 'kure';
    const tabanBoyut = kamera.dugumOlcek || 1;

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const mesafe = 3.15;
    const odak = Math.min(genislik, yukseklik) * 0.37 * zoom;
    const cx = genislik * 0.5;
    const cyEkr = yukseklik * 0.5;

    const sonuc = (noktalar || []).map(d => {
      const p = d[mod] || d.kure || { x: 0, y: 0, z: 0 };
      const pr = nokta3dCevir(p, cy, sy, cp, sp, mesafe, odak, cx, cyEkr);
      const tabanR = (d.durum === 'olgun' ? 8.8 : d.vade > 0 ? 8.4 : 7.0) * tabanBoyut;
      const yaricap = tabanR * pr.olcek * Math.sqrt(Math.max(0.65, zoom));
      return {
        ...d,
        sx: pr.sx,
        sy: pr.sy,
        z2: pr.z2,
        olcek: pr.olcek,
        yaricap,
      };
    });

    sonuc.sort((a, b) => b.z2 - a.z2);
    return sonuc;
  }

  function haritaDugumBul(projeksiyonlar, x, y) {
    if (!Array.isArray(projeksiyonlar) || !projeksiyonlar.length) return null;
    for (let i = projeksiyonlar.length - 1; i >= 0; i--) {
      const p = projeksiyonlar[i];
      const esik = Math.max(16, (p.yaricap || 8) + 8);
      if (Math.hypot(p.sx - x, p.sy - y) <= esik) return p;
    }
    return null;
  }

  function egri3dCiz(ctx, noktalar, kameraArgs) {
    const [cy, sy, cp, sp, mesafe, odak, cx, cyEkr] = kameraArgs;
    for (let i = 0; i < noktalar.length - 1; i++) {
      const a = nokta3dCevir(noktalar[i], cy, sy, cp, sp, mesafe, odak, cx, cyEkr);
      const b = nokta3dCevir(noktalar[i + 1], cy, sy, cp, sp, mesafe, odak, cx, cyEkr);
      const onMu = (a.z2 + b.z2) * 0.5 < 0;
      ctx.globalAlpha = onMu ? 0.34 : 0.09;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
  }

  function sahne3dCiz(ctx, { w, h, veriler, yaw, pitch, zoom, mod, zaman, seciliId, hoverId, kompakt = false }) {
    const stil = globalThis.getComputedStyle?.(globalThis.document?.documentElement);
    const ink = stil?.getPropertyValue('--ink')?.trim() || '#edf4ff';
    const muted = stil?.getPropertyValue('--muted')?.trim() || '#97accb';
    const acc = stil?.getPropertyValue('--acc')?.trim() || '#6fa8ff';
    const line = stil?.getPropertyValue('--line')?.trim() || 'rgba(126,170,255,.22)';

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const mesafe = 3.15;
    const odak = Math.min(w, h) * 0.37 * zoom;
    const cx = w * 0.5;
    const cyEkr = h * 0.5;
    const camArgs = [cy, sy, cp, sp, mesafe, odak, cx, cyEkr];

    // 1. Arka atmosfer derinlik halesi
    const kureR = odak * (mesafe / mesafe);
    const arkaGlow = ctx.createRadialGradient(cx, cyEkr, kureR * 0.1, cx, cyEkr, kureR * 1.45);
    arkaGlow.addColorStop(0, 'rgba(111, 168, 255, 0.22)');
    arkaGlow.addColorStop(0.55, 'rgba(56, 189, 248, 0.08)');
    arkaGlow.addColorStop(1, 'rgba(111, 168, 255, 0)');
    ctx.fillStyle = arkaGlow;
    ctx.fillRect(0, 0, w, h);

    // 2. 3D Paralaks yıldız/toz parçacıkları
    for (const yld of PARALAKS_TOZ) {
      const pr = nokta3dCevir(yld, cy, sy, cp, sp, mesafe, odak, cx, cyEkr);
      if (pr.sx < -10 || pr.sx > w + 10 || pr.sy < -10 || pr.sy > h + 10) continue;
      ctx.globalAlpha = yld.alfa * Math.max(0.25, Math.min(1, pr.olcek - 0.35));
      ctx.fillStyle = acc;
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, yld.boyut * pr.olcek, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Mod özel 3D mimari (Küre kafesi + cam gövde + yörünge veya Yol zemin ızgarası)
    if (mod === 'kure') {
      // Yarı saydam 3D cam küre gövdesi (off-center 3D küre ışıklandırması)
      const gR = kureR * 0.96;
      const camGrad = ctx.createRadialGradient(cx - gR * 0.34, cyEkr - gR * 0.34, gR * 0.06, cx, cyEkr, gR);
      camGrad.addColorStop(0, 'rgba(191, 219, 254, 0.20)');
      camGrad.addColorStop(0.55, 'rgba(59, 130, 246, 0.08)');
      camGrad.addColorStop(0.88, 'rgba(15, 23, 42, 0.18)');
      camGrad.addColorStop(1, 'rgba(111, 168, 255, 0.26)');
      ctx.fillStyle = camGrad;
      ctx.beginPath();
      ctx.arc(cx, cyEkr, gR, 0, Math.PI * 2);
      ctx.fill();

      // Fresnel kenar halkası
      ctx.strokeStyle = acc;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cyEkr, gR, 0, Math.PI * 2);
      ctx.stroke();

      // 3D enlem ve meridyen kafes yayları
      ctx.strokeStyle = acc;
      ctx.lineWidth = 0.85;
      for (const lat of [-0.65, -0.32, 0, 0.32, 0.65]) {
        const rr = Math.sqrt(Math.max(0.05, 1 - lat * lat)) * 0.96;
        const pts = [];
        for (let k = 0; k <= 36; k++) {
          const a = (k / 36) * Math.PI * 2;
          pts.push({ x: Math.cos(a) * rr, y: lat * 0.96, z: Math.sin(a) * rr });
        }
        egri3dCiz(ctx, pts, camArgs);
      }
      for (let m = 0; m < 6; m++) {
        const lon = (m / 6) * Math.PI;
        const cl = Math.cos(lon), sl = Math.sin(lon);
        const pts = [];
        for (let k = 0; k <= 32; k++) {
          const a = (k / 32) * Math.PI * 2;
          const ca = Math.cos(a), sa = Math.sin(a);
          pts.push({ x: ca * cl * 0.96, y: sa * 0.96, z: ca * sl * 0.96 });
        }
        egri3dCiz(ctx, pts, camArgs);
      }

      // 2 adet eğik 3D jiroskopik yörünge halkası
      const yorungeHalkalari = [
        { egimX: 0.42, egimZ: -0.28, yaricap: 1.18, hiz: 0.0012 },
        { egimX: -0.52, egimZ: 0.35, yaricap: 1.24, hiz: -0.0009 },
      ];
      for (const yh of yorungeHalkalari) {
        const pts = [];
        const cxr = Math.cos(yh.egimX), sxr = Math.sin(yh.egimX);
        const czr = Math.cos(yh.egimZ), szr = Math.sin(yh.egimZ);
        for (let k = 0; k <= 44; k++) {
          const a = (k / 44) * Math.PI * 2;
          const x0 = Math.cos(a) * yh.yaricap;
          const z0 = Math.sin(a) * yh.yaricap;
          const y1 = -z0 * sxr;
          const z1 = z0 * cxr;
          pts.push({ x: x0 * czr - y1 * szr, y: x0 * szr + y1 * czr, z: z1 });
        }
        ctx.strokeStyle = acc;
        ctx.lineWidth = 1.05;
        egri3dCiz(ctx, pts, camArgs);

        // Yörünge üzerinde gezen küçük parlak uydu noktası
        const uyduIdx = Math.floor((((zaman || 0) * yh.hiz) % 1 + 1) % 1 * (pts.length - 1));
        const uydu = nokta3dCevir(pts[uyduIdx], ...camArgs);
        ctx.globalAlpha = uydu.z2 < 0 ? 0.85 : 0.35;
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(uydu.sx, uydu.sy, 2.3 * uydu.olcek, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      // Yolculuk Yolu: 3D perspektif zemin ızgarası (y = -1.04)
      ctx.strokeStyle = acc;
      ctx.lineWidth = 0.85;
      for (let g = -4; g <= 4; g++) {
        const v = g * 0.28;
        const p1 = nokta3dCevir({ x: v, y: -1.04, z: -1.12 }, ...camArgs);
        const p2 = nokta3dCevir({ x: v, y: -1.04, z: 1.12 }, ...camArgs);
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();

        const p3 = nokta3dCevir({ x: -1.12, y: -1.04, z: v }, ...camArgs);
        const p4 = nokta3dCevir({ x: 1.12, y: -1.04, z: v }, ...camArgs);
        ctx.beginPath();
        ctx.moveTo(p3.sx, p3.sy);
        ctx.lineTo(p4.sx, p4.sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    const projeksiyon = haritaProjeksiyon(veriler, {
      yaw, pitch, zoom, genislik: w, yukseklik: h, mod,
      dugumOlcek: kompakt ? 0.78 : 1,
    });
    const siraHarita = new Map(projeksiyon.map(p => [p.id, p]));

    // 4. Ardışık ünite bağlantıları (Yol modunda belirgin ışıklı sarmal şerit + zemin sütunları)
    if (veriler.length > 1) {
      if (mod === 'yol') {
        for (const v of veriler) {
          if (v.no === 1 || v.no === 13 || v.no === 25 || v.no === 37 || v.id === seciliId) {
            const tepe = siraHarita.get(v.id);
            const taban = nokta3dCevir({ x: v.yol.x, y: -1.04, z: v.yol.z }, ...camArgs);
            if (tepe) {
              ctx.strokeStyle = v.palet.ana;
              ctx.globalAlpha = v.id === seciliId ? 0.55 : 0.22;
              ctx.lineWidth = v.id === seciliId ? 1.8 : 1;
              ctx.beginPath();
              ctx.moveTo(taban.sx, taban.sy);
              ctx.lineTo(tepe.sx, tepe.sy);
              ctx.stroke();
            }
          }
        }
      }

      ctx.lineWidth = mod === 'yol' ? 2.1 : 1.05;
      for (let i = 0; i < veriler.length - 1; i++) {
        const a = siraHarita.get(veriler[i].id);
        const b = siraHarita.get(veriler[i + 1].id);
        if (!a || !b) continue;
        const alfa = Math.max(0.08, Math.min(mod === 'yol' ? 0.65 : 0.36, ((a.olcek + b.olcek) * 0.5 - 0.55) * 0.85));
        ctx.strokeStyle = mod === 'yol' ? a.palet.ana : line;
        ctx.globalAlpha = alfa;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 5. Gerçek 3D ışıklandırmalı cam/kristal düğümler
    const nabiz = 0.5 + 0.5 * Math.sin((zaman || 0) * 0.004);
    for (const p of projeksiyon) {
      const secili = p.id === seciliId;
      const hover = p.id === hoverId;
      const derinlikAlfa = Math.max(0.28, Math.min(1, (p.olcek - 0.5) * 1.45));
      const palet = p.durum === 'olgun'
        ? { ana: '#10b981', parlak: '#d1fae5', koyu: '#064e3b' }
        : (p.palet || SEVIYE_PALET.A2);

      ctx.globalAlpha = p.pasif ? derinlikAlfa * 0.42 : derinlikAlfa;

      // Vadesi gelen ünitelerde canlı çift nabız halesi
      if (p.vade > 0 && !p.pasif) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = kompakt ? 1.2 : 1.6;
        ctx.globalAlpha = derinlikAlfa * (0.32 + nabiz * 0.48);
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.yaricap + 3.2 + nabiz * 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = p.pasif ? derinlikAlfa * 0.42 : derinlikAlfa;
      }

      if (secili || hover) {
        ctx.strokeStyle = secili ? '#facc15' : ink;
        ctx.lineWidth = secili ? 2.4 : 1.5;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.yaricap + 4.2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Hacimsel dış ışık halesi (ön plandaki veya aktif düğümlerde)
      if (p.olcek > 0.9 || secili || hover) {
        const hale = ctx.createRadialGradient(p.sx, p.sy, p.yaricap * 0.3, p.sx, p.sy, p.yaricap * 2.2);
        hale.addColorStop(0, palet.ana);
        hale.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.save();
        ctx.globalAlpha *= (secili ? 0.48 : 0.22);
        ctx.fillStyle = hale;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.yaricap * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3D off-center küre gradyanı (sol-üst ışık, sağ-alt gölge)
      const g = ctx.createRadialGradient(
        p.sx - p.yaricap * 0.34,
        p.sy - p.yaricap * 0.34,
        p.yaricap * 0.1,
        p.sx + p.yaricap * 0.12,
        p.sy + p.yaricap * 0.15,
        p.yaricap * 1.12,
      );
      g.addColorStop(0, palet.parlak);
      g.addColorStop(0.42, palet.ana);
      g.addColorStop(1, palet.koyu);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, p.yaricap, 0, Math.PI * 2);
      ctx.fill();

      // Keskin specular cam noktası
      ctx.fillStyle = 'rgba(255,255,255,0.68)';
      ctx.beginPath();
      ctx.arc(p.sx - p.yaricap * 0.3, p.sy - p.yaricap * 0.3, p.yaricap * 0.24, 0, Math.PI * 2);
      ctx.fill();

      // Olgun veya seçili düğümde 4 köşeli kristal elmas parıltısı
      if (!kompakt && (p.durum === 'olgun' || secili)) {
        const d = p.yaricap * 0.65;
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy - d * 1.3);
        ctx.lineTo(p.sx, p.sy - d * 0.55);
        ctx.moveTo(p.sx - d * 0.45, p.sy - d * 0.92);
        ctx.lineTo(p.sx + d * 0.45, p.sy - d * 0.92);
        ctx.stroke();
        ctx.restore();
      }

      // Etiket yalnız seçili, hover ya da en öndeki düğümlerde
      if (!kompakt && (secili || hover || p.olcek > 1.11 || veriler.length <= 16)) {
        ctx.fillStyle = secili ? ink : muted;
        ctx.font = `${secili || hover ? '700' : '600'} ${Math.round(10.5 * Math.max(0.86, p.olcek))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(p.kisaAd, p.sx, p.sy - p.yaricap - 5.5);
      } else if (kompakt && (hover || p.olcek > 1.18)) {
        ctx.fillStyle = ink;
        ctx.font = '700 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.kisaAd, p.sx, p.sy - p.yaricap - 4);
      }
    }
    ctx.globalAlpha = 1;
    return projeksiyon;
  }

  // ------------------------------------------------------------ Ana Ekran Canlı 3D Hero Küresi
  function hero3dHtml({ olgun = 0, gorulen = 0, toplam = 0, vade = 0 } = {}) {
    return `<div class="hero-3d-kart" id="hero-3d-kart">
      <div class="hero-3d-ust">
        <span class="chip">A1 → B2 · 3D Bilgi Küresi</span>
        ${vade ? `<span class="vade-rozet">${vade} vade</span>` : ''}
      </div>
      <div class="hero-3d-sahne">
        <canvas class="hero-3d-tuval" id="hero-3d-tuval" aria-label="Dönen 3D Almanca ilerleme küresi"></canvas>
        <div class="harita-etiket" id="hero-3d-etiket" hidden></div>
      </div>
      <div class="hero-3d-alt">
        <span class="small muted">${gorulen}/${toplam} ünite · ${olgun} olgun</span>
        <button type="button" class="btn small primary-soft" id="hero-3d-ac">Tam 3D Harita ↗</button>
      </div>
    </div>`;
  }

  let aktifHeroTemizle = null;
  function hero3dTemizle() {
    if (typeof aktifHeroTemizle === 'function') {
      try { aktifHeroTemizle(); } catch {}
      aktifHeroTemizle = null;
    }
  }

  function hero3dBagla(kapsayici, uniteler, secenek = {}) {
    hero3dTemizle();
    const tuval = kapsayici?.querySelector?.('#hero-3d-tuval');
    if (!tuval) return null;

    const veriler = haritaVerisiHazirla(uniteler, secenek.durumMap, secenek.pasifList, secenek.simdi || Date.now(), 'tumu');
    const azalt = azaltilmisHareket();
    let yaw = 0.45;
    let pitch = 0.24;
    let velYaw = 0;
    let velPitch = 0;
    let surukleniyor = false;
    let suruklemeMesafe = 0;
    let sonX = 0, sonY = 0;
    let hoverId = null;
    let sonProjeksiyon = [];
    let rafId = 0;
    let yokEdildi = false;
    const etiketEl = kapsayici.querySelector?.('#hero-3d-etiket');

    const boyutlandir = () => {
      const rect = tuval.getBoundingClientRect?.();
      const w = Math.max(220, Math.round(rect?.width || 320));
      const h = Math.max(170, Math.round(rect?.height || 220));
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      if (tuval.width !== Math.round(w * dpr) || tuval.height !== Math.round(h * dpr)) {
        tuval.width = Math.round(w * dpr);
        tuval.height = Math.round(h * dpr);
      }
      return { w, h, dpr };
    };

    const ciz = (zaman = 0) => {
      if (yokEdildi) return;
      const ctx = tuval.getContext?.('2d');
      if (!ctx) return;
      const { w, h, dpr } = boyutlandir();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      sonProjeksiyon = sahne3dCiz(ctx, {
        w, h, veriler, yaw, pitch, zoom: 1.06, mod: 'kure', zaman, seciliId: null, hoverId, kompakt: true,
      });
      ctx.restore();
    };

    const dongu = (zaman) => {
      if (yokEdildi) return;
      if (globalThis.document?.hidden) {
        rafId = globalThis.requestAnimationFrame?.(dongu) || 0;
        return;
      }
      if (!surukleniyor) {
        if (!azalt) yaw += 0.0042;
        yaw += velYaw;
        pitch = Math.max(-0.95, Math.min(0.95, pitch + velPitch));
        velYaw *= 0.92;
        velPitch *= 0.92;
      }
      ciz(zaman);
      if (globalThis.requestAnimationFrame) rafId = globalThis.requestAnimationFrame(dongu);
    };

    const noktaAl = (e) => {
      const r = tuval.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e) => {
      surukleniyor = true;
      suruklemeMesafe = 0;
      sonX = e.clientX;
      sonY = e.clientY;
      tuval.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      if (surukleniyor) {
        const dx = e.clientX - sonX;
        const dy = e.clientY - sonY;
        suruklemeMesafe += Math.hypot(dx, dy);
        sonX = e.clientX;
        sonY = e.clientY;
        yaw += dx * 0.009;
        pitch = Math.max(-0.95, Math.min(0.95, pitch + dy * 0.009));
        velYaw = dx * 0.003;
        velPitch = dy * 0.003;
        if (etiketEl) etiketEl.hidden = true;
        ciz(globalThis.performance?.now?.() || 0);
        return;
      }
      const { x, y } = noktaAl(e);
      const hit = haritaDugumBul(sonProjeksiyon, x, y);
      hoverId = hit?.id || null;
      tuval.style.cursor = hit ? 'pointer' : 'grab';
      if (etiketEl) {
        if (hit) {
          etiketEl.hidden = false;
          etiketEl.innerHTML = `<b>${esc(hit.baslik)}</b><span>${hit.gorulen}/${hit.toplam} · ${hit.olgun} olgun</span>`;
          etiketEl.style.left = `${Math.max(8, Math.min((tuval.clientWidth || 260) - 165, x + 10))}px`;
          etiketEl.style.top = `${Math.max(8, y - 38)}px`;
        } else etiketEl.hidden = true;
      }
    };
    const onUp = (e) => {
      if (!surukleniyor) return;
      surukleniyor = false;
      if (suruklemeMesafe < 7) {
        const { x, y } = noktaAl(e);
        const hit = haritaDugumBul(sonProjeksiyon, x, y);
        if (hit) secenek.onHaritaAc?.(hit.id);
      }
    };

    tuval.addEventListener?.('pointerdown', onDown);
    tuval.addEventListener?.('pointermove', onMove);
    tuval.addEventListener?.('pointerup', onUp);
    tuval.addEventListener?.('pointercancel', onUp);

    const acBtn = kapsayici.querySelector?.('#hero-3d-ac');
    const onAc = () => secenek.onHaritaAc?.(null);
    acBtn?.addEventListener?.('click', onAc);

    ciz(0);
    if (globalThis.requestAnimationFrame) rafId = globalThis.requestAnimationFrame(dongu);

    const temizle = () => {
      yokEdildi = true;
      if (rafId && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(rafId);
      rafId = 0;
      tuval.removeEventListener?.('pointerdown', onDown);
      tuval.removeEventListener?.('pointermove', onMove);
      tuval.removeEventListener?.('pointerup', onUp);
      tuval.removeEventListener?.('pointercancel', onUp);
      acBtn?.removeEventListener?.('click', onAc);
    };
    aktifHeroTemizle = temizle;
    return { temizle };
  }

  // ------------------------------------------------------------ Tam 3D Harita Sayfası
  function harita3dHtml(seciliSeviye = 'tumu') {
    const etiket = seciliSeviye === 'tumu' ? 'A1 → B2 · Tüm üniteler' : `${seciliSeviye === 'kisisel' ? 'Kişisel' : seciliSeviye} üniteleri`;
    return `<div class="harita-kutu" id="harita-3d-kutu">
      <div class="harita-ust">
        <div class="gorunum-secici" role="tablist" aria-label="3D harita düzeni">
          <button type="button" class="on" data-harita-mod="kure" role="tab" aria-selected="true">Bilgi Küresi</button>
          <button type="button" class="on-yok" data-harita-mod="yol" role="tab" aria-selected="false">Yolculuk Yolu</button>
        </div>
        <span class="small muted">${esc(etiket)}</span>
        <div class="row" style="gap:6px">
          <button type="button" class="btn small" id="harita-oto" aria-pressed="true" title="Otomatik dönüş">Dönüş: Açık</button>
          <button type="button" class="btn small" id="harita-yakin" title="Yakınlaştır" aria-label="Yakınlaştır">+</button>
          <button type="button" class="btn small" id="harita-uzak" title="Uzaklaştır" aria-label="Uzaklaştır">−</button>
          <button type="button" class="btn small" id="harita-sifirla" title="Kamerayı sıfırla">Sıfırla</button>
        </div>
      </div>
      <div class="harita-tuval-sar">
        <canvas class="harita-tuval" id="harita-tuval" aria-label="Etkileşimli 3D Almanca ünite haritası"></canvas>
        <div class="harita-etiket" id="harita-etiket" hidden></div>
        <span class="harita-ipucu">Sürükle · Döndür · Yakınlaştır · Üniteye dokun</span>
      </div>
      <div class="harita-lejant">
        <span><i class="dot" style="background:#10b981"></i>A1</span>
        <span><i class="dot" style="background:#3b82f6"></i>A2</span>
        <span><i class="dot" style="background:#f59e0b"></i>B1</span>
        <span><i class="dot" style="background:#6366f1"></i>B2</span>
        <span><i class="dot" style="background:#eab308"></i>Olgun / Vade ışığı</span>
      </div>
      <div class="harita-detay" id="harita-detay" hidden></div>
    </div>`;
  }

  let aktifHaritaTemizle = null;
  function harita3dTemizle() {
    if (typeof aktifHaritaTemizle === 'function') {
      try { aktifHaritaTemizle(); } catch {}
      aktifHaritaTemizle = null;
    }
  }

  function harita3dBagla(kapsayici, uniteler, secenek = {}) {
    harita3dTemizle();
    const kutu = kapsayici?.querySelector?.('#harita-3d-kutu');
    const tuval = kapsayici?.querySelector?.('#harita-tuval');
    if (!kutu || !tuval) return null;

    const veriler = haritaVerisiHazirla(
      uniteler,
      secenek.durumMap,
      secenek.pasifList,
      secenek.simdi || Date.now(),
      secenek.filtreSeviye || 'tumu',
    );

    const azalt = azaltilmisHareket();
    let mod = 'kure';
    let yaw = 0.35;
    let pitch = 0.22;
    let zoom = 1;
    let velYaw = 0;
    let velPitch = 0;
    let hedefYaw = null;
    let hedefPitch = null;
    let otoDonus = !azalt;
    let surukleniyor = false;
    let suruklemeMesafe = 0;
    let sonX = 0, sonY = 0;
    let seciliId = (secenek.seciliId && veriler.some(v => v.id === secenek.seciliId))
      ? secenek.seciliId
      : (veriler[0]?.id || null);
    let hoverId = null;
    let sonProjeksiyon = [];
    let rafId = 0;
    let yokEdildi = false;

    const etiketEl = kapsayici.querySelector?.('#harita-etiket');
    const detayEl = kapsayici.querySelector?.('#harita-detay');
    const otoBtn = kapsayici.querySelector?.('#harita-oto');
    if (otoBtn) {
      otoBtn.textContent = otoDonus ? 'Dönüş: Açık' : 'Dönüş: Kapalı';
      otoBtn.setAttribute?.('aria-pressed', otoDonus ? 'true' : 'false');
    }

    const detayCiz = (dugum) => {
      if (!detayEl) return;
      if (!dugum) { detayEl.hidden = true; return; }
      const u = (uniteler || []).find(x => x.id === dugum.id);
      if (!u) { detayEl.hidden = true; return; }
      const yuzde = Math.round(dugum.gorulmeOran * 100);
      const olgunYuzde = Math.round(dugum.oran * 100);
      const elenecek = (u.kartlar || []).filter(k => k.tur === 'kelime' && !secenek.durumMap?.has?.(k.id)).length;
      const kelimeSay = (u.kartlar || []).filter(k => k.tur === 'kelime' || k.tur === 'tanima').length;
      detayEl.hidden = false;
      detayEl.innerHTML = `<div class="harita-detay-ust">
          <div>
            <div class="unite-baslik-satir">
              <span class="sev-rozet sev-${esc(dugum.seviye)}">${esc(dugum.seviye === 'kisisel' ? 'Kişisel' : dugum.seviye)}</span>
              <b>${esc(u.baslik)}</b>
              ${dugum.vade ? `<span class="vade-rozet">vade ${dugum.vade}</span>` : ''}
              ${dugum.pasif ? '<span class="chip">Kapalı</span>' : ''}
            </div>
            <div class="small muted">${dugum.gorulen}/${dugum.toplam} görüldü (%${yuzde}) · ${dugum.olgun} olgun (%${olgunYuzde})</div>
          </div>
          <div class="row" style="gap:6px">
            <button type="button" class="btn small primary" data-h-calis="${esc(u.id)}">Bu üniteden çalış</button>
            <button type="button" class="btn small" data-h-konu="${esc(u.id)}">Konu</button>
            ${kelimeSay ? `<button type="button" class="btn small" data-h-kelimeler="${esc(u.id)}">Kelimeler (${kelimeSay})</button>` : ''}
            ${elenecek ? `<button type="button" class="btn small" data-h-ele="${esc(u.id)}">Ele (${elenecek})</button>` : ''}
          </div>
        </div>`;
    };

    const kamerayiOdakla = (dugum) => {
      if (!dugum) return;
      const p = dugum[mod];
      if (!p) return;
      hedefYaw = Math.atan2(-p.x, p.z);
      hedefPitch = Math.max(-0.85, Math.min(0.85, Math.asin(Math.max(-0.9, Math.min(0.9, p.y))) * 0.72));
    };

    const boyutlandir = () => {
      const rect = tuval.getBoundingClientRect?.();
      const w = Math.max(280, Math.round(rect?.width || 680));
      const h = Math.max(240, Math.round(rect?.height || 400));
      const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
      if (tuval.width !== Math.round(w * dpr) || tuval.height !== Math.round(h * dpr)) {
        tuval.width = Math.round(w * dpr);
        tuval.height = Math.round(h * dpr);
      }
      return { w, h, dpr };
    };

    const ciz = (zaman = 0) => {
      if (yokEdildi) return;
      const ctx = tuval.getContext?.('2d');
      if (!ctx) return;
      const { w, h, dpr } = boyutlandir();
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      sonProjeksiyon = sahne3dCiz(ctx, { w, h, veriler, yaw, pitch, zoom, mod, zaman, seciliId, hoverId, kompakt: false });
      ctx.restore();
    };

    const dongu = (zaman) => {
      if (yokEdildi) return;
      if (globalThis.document?.hidden) {
        rafId = globalThis.requestAnimationFrame?.(dongu) || 0;
        return;
      }
      if (!surukleniyor) {
        if (hedefYaw !== null && hedefPitch !== null) {
          const dy = Math.atan2(Math.sin(hedefYaw - yaw), Math.cos(hedefYaw - yaw));
          const dp = hedefPitch - pitch;
          yaw += dy * 0.14;
          pitch += dp * 0.14;
          if (Math.abs(dy) < 0.005 && Math.abs(dp) < 0.005) {
            hedefYaw = null;
            hedefPitch = null;
          }
        } else {
          if (otoDonus) yaw += 0.0032;
          yaw += velYaw;
          pitch = Math.max(-1.1, Math.min(1.1, pitch + velPitch));
          velYaw *= 0.92;
          velPitch *= 0.92;
        }
      }
      ciz(zaman);
      if (globalThis.requestAnimationFrame) rafId = globalThis.requestAnimationFrame(dongu);
    };

    const noktaAl = (e) => {
      const r = tuval.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onDown = (e) => {
      surukleniyor = true;
      suruklemeMesafe = 0;
      hedefYaw = null;
      hedefPitch = null;
      sonX = e.clientX;
      sonY = e.clientY;
      tuval.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      if (surukleniyor) {
        const dx = e.clientX - sonX;
        const dy = e.clientY - sonY;
        suruklemeMesafe += Math.hypot(dx, dy);
        sonX = e.clientX;
        sonY = e.clientY;
        yaw += dx * 0.0075;
        pitch = Math.max(-1.1, Math.min(1.1, pitch + dy * 0.0075));
        velYaw = dx * 0.0028;
        velPitch = dy * 0.0028;
        if (etiketEl) etiketEl.hidden = true;
        ciz(globalThis.performance?.now?.() || 0);
        return;
      }
      const { x, y } = noktaAl(e);
      const hit = haritaDugumBul(sonProjeksiyon, x, y);
      hoverId = hit?.id || null;
      tuval.style.cursor = hit ? 'pointer' : 'grab';
      if (etiketEl) {
        if (hit) {
          etiketEl.hidden = false;
          etiketEl.innerHTML = `<b>${esc(hit.baslik)}</b><span>${hit.gorulen}/${hit.toplam} görüldü · ${hit.olgun} olgun${hit.vade ? ` · vade ${hit.vade}` : ''}</span>`;
          etiketEl.style.left = `${Math.max(12, Math.min(tuval.clientWidth - 180, x + 12))}px`;
          etiketEl.style.top = `${Math.max(12, y - 42)}px`;
        } else etiketEl.hidden = true;
      }
    };
    const onUp = (e) => {
      if (!surukleniyor) return;
      surukleniyor = false;
      if (suruklemeMesafe < 7) {
        const { x, y } = noktaAl(e);
        const hit = haritaDugumBul(sonProjeksiyon, x, y);
        if (hit) {
          seciliId = hit.id;
          kamerayiOdakla(hit);
          detayCiz(hit);
          ciz(globalThis.performance?.now?.() || 0);
        }
      }
    };
    const onWheel = (e) => {
      e.preventDefault();
      zoom = Math.max(0.72, Math.min(1.85, zoom + (e.deltaY < 0 ? 0.1 : -0.1)));
      ciz(globalThis.performance?.now?.() || 0);
    };

    tuval.addEventListener?.('pointerdown', onDown);
    tuval.addEventListener?.('pointermove', onMove);
    tuval.addEventListener?.('pointerup', onUp);
    tuval.addEventListener?.('pointercancel', onUp);
    tuval.addEventListener?.('wheel', onWheel, { passive: false });

    kutu.querySelectorAll?.('[data-harita-mod]')?.forEach?.(b => {
      b.addEventListener('click', () => {
        mod = b.dataset.haritaMod;
        kutu.querySelectorAll('[data-harita-mod]').forEach(x => {
          const on = x.dataset.haritaMod === mod;
          x.classList.toggle('on', on);
          x.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        ciz(globalThis.performance?.now?.() || 0);
      });
    });

    if (otoBtn) {
      otoBtn.addEventListener('click', () => {
        otoDonus = !otoDonus;
        otoBtn.textContent = otoDonus ? 'Dönüş: Açık' : 'Dönüş: Kapalı';
        otoBtn.setAttribute('aria-pressed', otoDonus ? 'true' : 'false');
      });
    }
    kutu.querySelector?.('#harita-yakin')?.addEventListener?.('click', () => {
      zoom = Math.min(1.85, +(zoom + 0.18).toFixed(2));
      ciz(globalThis.performance?.now?.() || 0);
    });
    kutu.querySelector?.('#harita-uzak')?.addEventListener?.('click', () => {
      zoom = Math.max(0.72, +(zoom - 0.18).toFixed(2));
      ciz(globalThis.performance?.now?.() || 0);
    });
    kutu.querySelector?.('#harita-sifirla')?.addEventListener?.('click', () => {
      yaw = 0.35; pitch = 0.22; zoom = 1; velYaw = 0; velPitch = 0; hedefYaw = null; hedefPitch = null;
      ciz(globalThis.performance?.now?.() || 0);
    });

    detayEl?.addEventListener?.('click', (e) => {
      const btn = e.target?.closest?.('button');
      if (!btn) return;
      if (btn.dataset.hCalis) secenek.onCalis?.(btn.dataset.hCalis);
      else if (btn.dataset.hKonu) secenek.onKonu?.(btn.dataset.hKonu);
      else if (btn.dataset.hKelimeler) secenek.onKelimeler?.(btn.dataset.hKelimeler);
      else if (btn.dataset.hEle) secenek.onEle?.(btn.dataset.hEle);
    });

    const secili = veriler.find(x => x.id === seciliId);
    if (secili) {
      detayCiz(secili);
      if (secenek.seciliId) kamerayiOdakla(secili);
    }
    ciz(0);
    if (globalThis.requestAnimationFrame) rafId = globalThis.requestAnimationFrame(dongu);

    const temizle = () => {
      yokEdildi = true;
      if (rafId && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(rafId);
      rafId = 0;
      tuval.removeEventListener?.('pointerdown', onDown);
      tuval.removeEventListener?.('pointermove', onMove);
      tuval.removeEventListener?.('pointerup', onUp);
      tuval.removeEventListener?.('pointercancel', onUp);
      tuval.removeEventListener?.('wheel', onWheel);
    };
    aktifHaritaTemizle = temizle;
    return { temizle };
  }

  return {
    ATMOSFERLER,
    atmosferOku,
    atmosferUygula,
    atmosferMenuHtml,
    atmosferBagla,
    kartTiltBagla,
    artikelParlamaSinifi,
    heroHalkaHtml,
    hero3dHtml,
    hero3dBagla,
    hero3dTemizle,
    madalyonHtml,
    madalyonBagla,
    haritaVerisiHazirla,
    haritaProjeksiyon,
    haritaDugumBul,
    harita3dHtml,
    harita3dBagla,
    harita3dTemizle,
  };
})();
