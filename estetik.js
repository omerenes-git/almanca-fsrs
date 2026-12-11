'use strict';
// Almanca FSRS — Atmosfer temaları, çalışma kartı efektleri ve 3B Berlin maketi.
globalThis.estetikMotor = (() => {
  const ATMOSFER_ANAHTAR = 'almanca-atmosfer';

  const ATMOSFERLER = [
    { kod: 'gece', ad: 'Gece Masası', alt: 'Kömür, gül ve sis mavisi', ornek: ['#211d23', '#f6a494', '#88abc5'] },
    { kod: 'berlin', ad: 'Berlin Kütüphanesi', alt: 'Kâğıt, tuğla ve koyu yeşil', ornek: ['#f6f1e8', '#a43832', '#265754'] },
    { kod: 'alpler', ad: 'Alpler Sabahı', alt: 'Ferah buzul & zümrüt', ornek: ['#eef5f7', '#0e6b74', '#10b981'] },
    { kod: 'varsayilan', ad: 'Klasik', alt: 'Temiz açık & koyu', ornek: ['#f5f6f8', '#1b4fd8', '#ffffff'] },
  ];
  const GECERLI_ATMOSFER = new Set(ATMOSFERLER.map(a => a.kod));
  const VARSAYILAN_ATMOSFER = 'berlin';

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

  // Sellüloz maket yüzeyleri. Pozitif z kameradan uzaklaşır.
  const DURAK_Y = -0.53;
  const HAT_SEVIYELERI = ['A1', 'A2', 'B1', 'B2', 'kisisel'];
  const SEVIYE_PALET = {
    A1: { ana: '#b8493c', parlak: '#f1b096', koyu: '#73302c' },
    A2: { ana: '#357a72', parlak: '#a9d9c8', koyu: '#215651' },
    B1: { ana: '#bb7a2d', parlak: '#f2cb7b', koyu: '#7b491d' },
    B2: { ana: '#4d69a0', parlak: '#b7c8ed', koyu: '#344773' },
    kisisel: { ana: '#875878', parlak: '#e2b9d5', koyu: '#653953' },
  };
  const VITRIN_YAW = 0.56;
  const VITRIN_PITCH = -0.49;
  const HARITA_YAW = 0.22;
  const HARITA_PITCH = -0.77;

  function uniteSeviyesiBul(u) {
    if (!u?.no) return 'kisisel';
    if (u.no <= 12) return 'A1';
    if (u.no <= 24) return 'A2';
    if (u.no <= 36) return 'B1';
    return 'B2';
  }

  function haritaVerisiHazirla(uniteler, durumMap, pasifList = [], simdi = Date.now(), filtreSeviye = 'tumu') {
    const pasifSet = new Set(Array.isArray(pasifList) ? pasifList : []);
    const gruplar = HAT_SEVIYELERI.map(seviye => ({
      seviye,
      uniteler: (uniteler || []).filter(u => uniteSeviyesiBul(u) === seviye && (filtreSeviye === 'tumu' || filtreSeviye === seviye)),
    })).filter(g => g.uniteler.length);
    const hatlar = gruplar.flatMap(g => {
      const satirlar = [];
      for (let i = 0; i < g.uniteler.length; i += 12) satirlar.push(g.uniteler.slice(i, i + 12));
      return satirlar;
    });
    const hatKonumlari = new Map();
    hatlar.forEach((hat, satir) => {
      const z = hatlar.length > 1 ? 0.99 - 1.98 * satir / (hatlar.length - 1) : 0;
      hat.forEach((u, i) => {
        const x = hat.length > 1 ? -1.44 + 2.88 * i / (hat.length - 1) : 0;
        hatKonumlari.set(u.id, { x: satir % 2 ? -x : x, y: DURAK_Y, z });
      });
    });

    const dugumler = gruplar.flatMap(({ seviye, uniteler: grup }, grupNo) => {
      const palet = SEVIYE_PALET[seviye];
      const tek = gruplar.length === 1;
      const katSayisi = Math.ceil(grup.length / 6);
      const x0 = tek || seviye === 'kisisel' ? 0 : (grupNo % 2 ? 0.81 : -0.81);
      const z0 = tek ? 0 : seviye === 'kisisel' ? -1.02 : (grupNo < 2 ? 0.61 : -0.5);
      const yuzey = DURAK_Y + 0.04 + 0.036 * (grupNo % 4);
      return grup.map((u, i) => {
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
        const satir = Math.floor(i / 6);
        const kolonSayisi = Math.min(6, grup.length - satir * 6);
        const kolon = satir % 2 ? kolonSayisi - 1 - i % 6 : i % 6;
        return {
          id: u.id,
          no: u.no || 0,
          baslik: u.baslik || u.id,
          kisaAd: u.no ? `Ü${u.no}` : 'Özel',
          seviye,
          toplam,
          gorulen,
          olgun,
          vade,
          oran: toplam ? olgun / toplam : 0,
          gorulmeOran: toplam ? gorulen / toplam : 0,
          durum: toplam && olgun >= Math.max(1, Math.round(toplam * 0.65)) ? 'olgun' : gorulen ? 'devam' : 'yeni',
          pasif: pasifSet.has(u.id),
          palet,
          kure: {
            x: x0 + (kolon - (kolonSayisi - 1) / 2) * (tek ? 0.5 : 0.224),
            y: yuzey + 0.028,
            z: z0 + (satir - (katSayisi - 1) / 2) * (tek ? 0.31 : 0.23),
          },
          yol: hatKonumlari.get(u.id),
        };
      });
    });
    const dugumMap = new Map(dugumler.map(d => [d.id, d]));
    return (uniteler || []).map(u => dugumMap.get(u.id)).filter(Boolean);
  }

  function sahneKamerasi(w, h, yaw, pitch, zoom, mod) {
    const vitrin = mod === 'vitrin';
    const kadraj = vitrin ? VITRIN_KADRAJ : null;
    const tabanOdak = kadraj
      ? Math.min(w * 0.9 / kadraj.en, h * 0.87 / kadraj.boy)
      : Math.min(w / 4.45, h / 3.02);
    return {
      cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch),
      mesafe: 7,
      odak: tabanOdak * zoom,
      cx: w / 2 - (kadraj?.x || 0) * tabanOdak,
      cyEkr: h / 2 - (kadraj?.y ?? 0.43) * tabanOdak,
    };
  }

  function nokta3dCevir(p, { cy, sy, cp, sp, mesafe, odak, cx, cyEkr }) {
    const x1 = p.x * cy - p.z * sy;
    const z1 = p.x * sy + p.z * cy;
    const y2 = p.y * cp - z1 * sp;
    const z2 = p.y * sp + z1 * cp;
    const olcek = mesafe / Math.max(0.55, mesafe + z2);
    return { sx: cx + x1 * odak * olcek, sy: cyEkr - y2 * odak * olcek, z2, olcek };
  }

  function haritaProjeksiyon(noktalar, kamera = {}) {
    const { yaw = 0, pitch = 0, zoom = 1, genislik = 720, yukseklik = 400, mod = 'kure', dugumOlcek = 1 } = kamera;
    const cam = sahneKamerasi(genislik, yukseklik, yaw, pitch, zoom, mod);
    const taban = (mod === 'vitrin' ? 8 : Math.max(3.2, Math.min(5.2, cam.odak * 0.045))) * dugumOlcek;
    return (noktalar || []).map(d => {
      const pr = nokta3dCevir(d[mod] || d.kure, cam);
      return { ...d, ...pr, yaricap: taban * pr.olcek };
    }).sort((a, b) => b.z2 - a.z2);
  }

  function haritaDugumBul(projeksiyonlar, x, y) {
    let enYakin = null;
    let mesafe = Infinity;
    for (let i = (projeksiyonlar?.length || 0) - 1; i >= 0; i--) {
      const p = projeksiyonlar[i];
      const d = Math.hypot(p.sx - x, p.sy - y);
      if (d < mesafe && d <= Math.max(12, p.yaricap + 6)) {
        enYakin = p;
        mesafe = d;
      }
    }
    return enYakin;
  }

  const nokta = (x, y, z) => ({ x, y, z });

  function yuzEkle(model, kose, renk, isik = 1) {
    // Sabit, yukarıdan sola vuran ışık maket döndüğünde malzemeye bağlı kalır.
    const ton = renk.match(/\w\w/g).map(c => Math.round(parseInt(c, 16) * isik));
    model.push({ kose, renk: `rgb(${ton.join(',')})` });
  }

  // x/z düzleminde saat yönünde dolaşan bir çevreyi katı hacme dönüştür.
  function prizmaEkle(model, cevre, alt, ust, renk) {
    const taban = cevre.map(([x, z]) => nokta(x, alt, z));
    const tavan = cevre.map(([x, z]) => nokta(x, ust, z));
    yuzEkle(model, taban, renk, 0.69);
    yuzEkle(model, [...tavan].reverse(), renk);
    for (let i = 0; i < cevre.length; i++) {
      const j = (i + 1) % cevre.length;
      const dx = taban[j].x - taban[i].x;
      const dz = taban[j].z - taban[i].z;
      const isik = 0.78 + 0.17 * Math.max(0, (dx * 0.8 - dz * 0.62) / Math.hypot(dx, dz));
      yuzEkle(model, [taban[i], tavan[i], tavan[j], taban[j]], renk, isik);
    }
  }

  function kutuEkle(model, x, z, en, derinlik, alt, ust, renk, kirp = 0) {
    const a = x - en / 2, b = x + en / 2, c = z - derinlik / 2, d = z + derinlik / 2;
    const cevre = kirp
      ? [[a + kirp, c], [b - kirp, c], [b, c + kirp], [b, d - kirp], [b - kirp, d], [a + kirp, d], [a, d - kirp], [a, c + kirp]]
      : [[a, c], [b, c], [b, d], [a, d]];
    prizmaEkle(model, cevre, alt, ust, renk);
  }

  function halkaNoktalari(x, z, yaricap, y) {
    return Array.from({ length: 10 }, (_, i) => {
      const aci = i * Math.PI / 5;
      return nokta(x + Math.cos(aci) * yaricap, y, z + Math.sin(aci) * yaricap);
    });
  }

  function donelHacimEkle(model, x, z, kesitler, renk) {
    const halkalar = kesitler.map(([y, r]) => halkaNoktalari(x, z, r, y));
    for (let k = 0; k < halkalar.length - 1; k++) {
      const alt = halkalar[k];
      const ust = halkalar[k + 1];
      for (let i = 0; i < alt.length; i++) {
        const j = (i + 1) % alt.length;
        const aci = (i + 0.5) * Math.PI / 5;
        const isik = 0.75 + 0.24 * (1 - Math.cos(aci - 0.7)) / 2;
        yuzEkle(model, [alt[i], ust[i], ust[j], alt[j]], renk, isik);
      }
    }
    yuzEkle(model, [...halkalar.at(-1)].reverse(), renk);
  }

  function catiEkle(model, x, z, en, derinlik, alt, ust, renk) {
    const a = x - en / 2, b = x + en / 2, c = z - derinlik / 2, d = z + derinlik / 2;
    const kose = [nokta(a, alt, c), nokta(b, alt, c), nokta(x, ust, c),
      nokta(a, alt, d), nokta(b, alt, d), nokta(x, ust, d)];
    for (const [id, isik] of [[[0, 2, 1], 0.85], [[3, 4, 5], 0.75], [[0, 3, 5, 2], 1], [[2, 5, 4, 1], 0.88]]) {
      yuzEkle(model, id.map(i => kose[i]), renk, isik);
    }
  }

  function onYuzEkle(model, x, z, en, alt, ust, renk) {
    yuzEkle(model, [nokta(x - en / 2, alt, z), nokta(x - en / 2, ust, z), nokta(x + en / 2, ust, z), nokta(x + en / 2, alt, z)], renk);
  }

  function kaideModeli() {
    const model = [];
    kutuEkle(model, 0, 0, 3.37, 2.41, -0.84, -0.75, '#88746a', 0.13);
    kutuEkle(model, 0, 0, 3.45, 2.47, -0.76, -0.65, '#b59a86', 0.135);
    kutuEkle(model, 0, 0, 3.48, 2.5, -0.66, -0.58, '#efd7b9', 0.14);
    return model;
  }

  function vitrinModeli() {
    const model = [];

    // TV kulesi: ince beton gövde, metal seyir kabini, kırmızı-beyaz anten.
    const kuleX = -1.02, kuleZ = 0.56;
    kutuEkle(model, kuleX, kuleZ, 0.43, 0.39, -0.582, -0.5, '#ae9180', 0.07);
    donelHacimEkle(model, kuleX, kuleZ, [[-0.5, 0.12], [-0.39, 0.1], [0.64, 0.045]], '#ded0bd');
    donelHacimEkle(model, kuleX, kuleZ, [[0.51, 0.05], [0.56, 0.125], [0.63, 0.158], [0.7, 0.156], [0.77, 0.108], [0.8, 0.048]], '#b4bcb8');
    donelHacimEkle(model, kuleX, kuleZ, [[0.626, 0.161], [0.66, 0.164]], '#435a60');
    donelHacimEkle(model, kuleX, kuleZ, [[0.79, 0.029], [0.91, 0.016]], '#bc4d3e');
    donelHacimEkle(model, kuleX, kuleZ, [[0.91, 0.016], [1.02, 0.011]], '#f2e1cb');
    donelHacimEkle(model, kuleX, kuleZ, [[1.02, 0.011], [1.15, 0.008]], '#c95342');

    // Brandenburg Kapısı: Dor sütunları, kornişler ve çatı üzerindeki quadriga.
    const kapiX = -0.13, kapiZ = 0.06;
    kutuEkle(model, kapiX, kapiZ, 1.33, 0.54, -0.58, -0.535, '#a98d79', 0.025);
    kutuEkle(model, kapiX, kapiZ, 1.29, 0.49, -0.535, -0.49, '#ccb298', 0.02);
    for (const z of [kapiZ - 0.135, kapiZ + 0.135]) {
      for (let i = 0; i < 6; i++) {
        const x = kapiX + (i - 2.5) * 0.215;
        kutuEkle(model, x, z, 0.133, 0.135, -0.496, -0.458, '#cfb090', 0.012);
        donelHacimEkle(model, x, z, [[-0.46, 0.056], [-0.09, 0.045]], '#f0d2ab');
        kutuEkle(model, x, z, 0.132, 0.138, -0.1, -0.054, '#e2bd95', 0.01);
      }
    }
    kutuEkle(model, kapiX, kapiZ, 1.3, 0.45, -0.06, 0.002, '#d6ae85', 0.02);
    kutuEkle(model, kapiX, kapiZ, 1.27, 0.42, 0, 0.104, '#e2bc95', 0.02);
    kutuEkle(model, kapiX, kapiZ, 1.38, 0.47, 0.104, 0.152, '#efd1a8', 0.025);
    kutuEkle(model, kapiX, kapiZ, 0.65, 0.411, 0.152, 0.22, '#d2a783', 0.024);
    kutuEkle(model, kapiX, kapiZ, 0.33, 0.23, 0.218, 0.251, '#aa856d', 0.019);
    for (let i = 0; i < 4; i++) {
      const x = kapiX + (i - 1.5) * 0.065;
      kutuEkle(model, x, kapiZ - 0.018, 0.044, 0.11, 0.25, 0.295, '#427165', 0.009);
      kutuEkle(model, x, kapiZ - 0.064, 0.037, 0.048, 0.275, 0.333, '#4e7e6e', 0.009);
    }
    kutuEkle(model, kapiX, kapiZ + 0.05, 0.057, 0.057, 0.256, 0.365, '#4b776c', 0.009);

    // Tuğla istasyon binası ve derin çatı pencereleri.
    const binaX = 0.96, binaZ = 0.51;
    kutuEkle(model, binaX, binaZ, 0.66, 0.57, -0.58, -0.49, '#ae8873', 0.035);
    kutuEkle(model, binaX, binaZ, 0.61, 0.49, -0.49, 0.39, '#ba6858');
    for (const y of [-0.39, -0.08, 0.21]) {
      for (const x of [binaX - 0.18, binaX, binaX + 0.18]) {
        onYuzEkle(model, x, binaZ - 0.247, 0.114, y - 0.013, y + 0.139, '#d99778');
        onYuzEkle(model, x, binaZ - 0.249, 0.074, y + 0.006, y + 0.121, '#45565c');
        onYuzEkle(model, x, binaZ - 0.25, 0.009, y + 0.006, y + 0.121, '#c0b29a');
      }
    }
    catiEkle(model, binaX, binaZ, 0.71, 0.59, 0.389, 0.647, '#654e50');
    kutuEkle(model, binaX + 0.15, binaZ + 0.13, 0.103, 0.113, 0.49, 0.712, '#945548');

    // Rayın döküm traversleri ve sarı U-Bahn vagonu.
    const rayZ = -0.63;
    kutuEkle(model, 0.08, rayZ, 2.87, 0.44, -0.581, -0.548, '#a38b77', 0.04);
    for (let i = 0; i < 14; i++) {
      kutuEkle(model, i * 0.192 - 1.19, rayZ, 0.048, 0.373, -0.55, -0.528, '#795c52');
    }
    for (const z of [rayZ - 0.126, rayZ + 0.126]) {
      kutuEkle(model, 0.08, z, 2.84, 0.025, -0.534, -0.506, '#6a6f6b');
    }
    const trenX = 0.42;
    kutuEkle(model, trenX, rayZ, 1.26, 0.297, -0.507, -0.405, '#52483f', 0.038);
    const govdeBas = model.length;
    kutuEkle(model, trenX, rayZ, 1.39, 0.343, -0.436, -0.115, '#e9b74d', 0.054);
    const onDuvar = model[govdeBas + 2];
    const arkaDuvar = model[govdeBas + 6];
    kutuEkle(model, trenX, rayZ, 1.29, 0.335, -0.117, -0.062, '#ebcb87', 0.052);
    for (const arka of [false, true]) {
      const z = rayZ + (arka ? 0.172 : -0.172);
      const paneller = [];
      const duvar = arka ? arkaDuvar : onDuvar;
      duvar.ekler = paneller;
      const pencere = (x, w, y0, y1, renk) => {
        if (!arka) onYuzEkle(paneller, x, z, w, y0, y1, renk);
        else yuzEkle(paneller, [
          nokta(x + w / 2, y0, z), nokta(x + w / 2, y1, z),
          nokta(x - w / 2, y1, z), nokta(x - w / 2, y0, z),
        ], renk);
      };
      pencere(trenX, 1.24, -0.375, -0.356, '#be8540');
      for (let i = 0; i < 5; i++) {
        const x = trenX + (i - 2) * 0.213;
        pencere(x, i === 2 ? 0.112 : 0.163, -0.297, -0.158, '#3b535a');
        pencere(x, i === 2 ? 0.084 : 0.134, -0.2, -0.171, '#668187');
      }
      pencere(trenX - 0.075, 0.009, -0.433, -0.123, '#ac7535');
      pencere(trenX + 0.075, 0.009, -0.433, -0.123, '#ac7535');
    }
    const burun = trenX + 0.697;
    yuzEkle(model, [nokta(burun, -0.312, rayZ + 0.103), nokta(burun, -0.312, rayZ - 0.103),
      nokta(burun, -0.161, rayZ - 0.103), nokta(burun, -0.161, rayZ + 0.103)], '#3e6067');
    for (const z of [rayZ + 0.092, rayZ - 0.092]) {
      kutuEkle(model, burun, z, 0.025, 0.036, -0.394, -0.358, '#fff0ab');
    }

    // Meydanın küçük ağaçları, binaların ölçeğini verir.
    for (const [x, z, ust, renk] of [
      [-1.4, 0.01, -0.17, '#798b64'],
      [-0.67, 0.87, -0.12, '#597f6b'],
      [0.36, 0.78, -0.19, '#798b64'],
      [1.39, 0.02, -0.16, '#597f6b'],
    ]) {
      donelHacimEkle(model, x, z, [[-0.578, 0.028], [ust - 0.14, 0.017]], '#98735a');
      donelHacimEkle(model, x, z, [[ust - 0.22, 0.038], [ust - 0.16, 0.103], [ust - 0.08, 0.098], [ust, 0.029]], renk);
    }

    // Lacivert U tabelası ve durak platformu.
    kutuEkle(model, -1.03, -0.41, 0.37, 0.42, -0.58, -0.544, '#c7ad95', 0.035);
    kutuEkle(model, -1.03, -0.41, 0.027, 0.027, -0.544, 0.096, '#536775');
    kutuEkle(model, -1.03, -0.41, 0.265, 0.064, 0.071, 0.316, '#345a88', 0.015);
    return model;
  }

  const VITRIN_MODEL = vitrinModeli();
  const HARITA_KAIDE = kaideModeli();
  const VITRIN_KADRAJ = (() => {
    const cam = {
      cy: Math.cos(VITRIN_YAW), sy: Math.sin(VITRIN_YAW),
      cp: Math.cos(VITRIN_PITCH), sp: Math.sin(VITRIN_PITCH),
      mesafe: 7, odak: 1, cx: 0, cyEkr: 0,
    };
    const noktalar = [...HARITA_KAIDE, ...VITRIN_MODEL].flatMap(yuz => yuz.kose.map(p => nokta3dCevir(p, cam)));
    const x = noktalar.map(p => p.sx), y = noktalar.map(p => p.sy);
    const sol = Math.min(...x), sag = Math.max(...x);
    const ust = Math.min(...y), alt = Math.max(...y);
    return { en: sag - sol, boy: alt - ust, x: (sol + sag) / 2, y: (ust + alt) / 2 };
  })();

  function yolCiz(ctx, noktalar, kapali = false) {
    ctx.beginPath();
    ctx.moveTo(noktalar[0].sx, noktalar[0].sy);
    for (let i = 1; i < noktalar.length; i++) ctx.lineTo(noktalar[i].sx, noktalar[i].sy);
    if (kapali) ctx.closePath();
  }

  function maketCiz(ctx, model, cam) {
    const yuzler = [];
    for (const yuz of model) {
      const kose = yuz.kose.map(p => nokta3dCevir(p, cam));
      let alan = 0, z2 = 0;
      for (let i = 0; i < kose.length; i++) {
        const a = kose[i], b = kose[(i + 1) % kose.length];
        alan += a.sx * b.sy - a.sy * b.sx;
        z2 += a.z2;
      }
      if (alan > 0.05) yuzler.push({ kose, renk: yuz.renk, ekler: yuz.ekler, z2: z2 / kose.length });
    }
    yuzler.sort((a, b) => b.z2 - a.z2);
    ctx.lineWidth = 0.6;
    ctx.lineJoin = 'round';
    for (const yuz of yuzler) {
      yolCiz(ctx, yuz.kose, true);
      ctx.fillStyle = yuz.renk;
      ctx.strokeStyle = yuz.renk;
      ctx.fill();
      ctx.stroke();
      for (const ek of yuz.ekler || []) {
        yolCiz(ctx, ek.kose.map(p => nokta3dCevir(p, cam)), true);
        ctx.fillStyle = ek.renk;
        ctx.fill();
      }
    }
  }

  function vitrinTabelaCiz(ctx, cam) {
    const sol = nokta3dCevir(nokta(-1.141, 0.294, -0.443), cam);
    const sag = nokta3dCevir(nokta(-0.919, 0.294, -0.443), cam);
    const alt = nokta3dCevir(nokta(-1.141, 0.089, -0.443), cam);
    if ((sag.sx - sol.sx) * (alt.sy - sol.sy) - (sag.sy - sol.sy) * (alt.sx - sol.sx) < 0) return;
    ctx.save();
    ctx.transform((sag.sx - sol.sx) / 24, (sag.sy - sol.sy) / 24, (alt.sx - sol.sx) / 24, (alt.sy - sol.sy) / 24, sol.sx, sol.sy);
    ctx.fillStyle = '#fff4da';
    ctx.textAlign = 'center';
    ctx.font = '800 23px sans-serif';
    ctx.fillText('U', 12, 20);
    ctx.restore();
  }

  function semtModeli(veriler) {
    const model = [];
    for (const seviye of HAT_SEVIYELERI) {
      const grup = veriler.filter(v => v.seviye === seviye);
      if (!grup.length) continue;
      const min = Math.min(...grup.map(v => v.kure.x));
      const max = Math.max(...grup.map(v => v.kure.x));
      const enZ = Math.min(...grup.map(v => v.kure.z));
      const boyZ = Math.max(...grup.map(v => v.kure.z));
      const ust = grup[0].kure.y - 0.022;
      kutuEkle(model, (min + max) / 2, (enZ + boyZ) / 2,
        max - min + 0.27, boyZ - enZ + 0.285, -0.581, ust, grup[0].palet.parlak, 0.058);
    }
    return model;
  }

  function kagitZeminCiz(ctx, w, h, cam) {
    const kok = globalThis.document?.documentElement;
    const stil = kok && globalThis.getComputedStyle?.(kok);
    const tema = kok?.getAttribute?.('data-theme');
    const koyu = tema === 'dark' || (!tema && (
      kok?.getAttribute?.('data-atmosfer') === 'gece' || globalThis.matchMedia?.('(prefers-color-scheme: dark)')?.matches
    ));
    const renk = (ad, acik, gece) => stil?.getPropertyValue(ad)?.trim() || (koyu ? gece : acik);
    const arka = ctx.createRadialGradient(w * 0.45, h * 0.34, 0, w * 0.53, h * 0.5, Math.max(w, h) * 0.72);
    arka.addColorStop(0, renk('--scene-halo', '#f9efdd', '#4b3e42'));
    arka.addColorStop(1, renk('--scene-paper', '#e8d9c4', '#28232b'));
    ctx.fillStyle = arka;
    ctx.fillRect(0, 0, w, h);

    // Zemin kâğıdının baskı noktaları sahnenin dışında da ölçeği okunur kılar.
    ctx.fillStyle = renk('--scene-grid', 'rgba(93,64,49,.17)', 'rgba(240,222,199,.17)');
    for (let y = 11; y < h; y += 13) {
      for (let x = 11; x < w; x += 13) ctx.fillRect(x, y, 1, 1);
    }
    const merkez = nokta3dCevir(nokta(0.2, -0.84, -0.15), cam);
    ctx.save();
    ctx.translate(merkez.sx, merkez.sy);
    ctx.scale(1, 0.45);
    const r = cam.odak * 2.42;
    const golge = ctx.createRadialGradient(0, 0, r * 0.14, 0, 0, r);
    golge.addColorStop(0, renk('--scene-shadow', 'rgba(78,50,41,.58)', 'rgba(14,11,14,.83)'));
    golge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = golge;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
  }

  function durakCiz(ctx, p, secili, hover, vitrin) {
    const { sx, sy, yaricap: r, palet } = p;
    const vurgu = secili || hover;
    ctx.save();
    ctx.globalAlpha = p.pasif ? 0.43 : 1;
    const halka = (x, y, yaricap, renk) => {
      ctx.fillStyle = renk;
      ctx.beginPath();
      ctx.arc(x, y, yaricap, 0, Math.PI * 2);
      ctx.fill();
    };
    if (vitrin || vurgu || p.vade) halka(sx, sy, r + (vurgu ? 4 : 2.6), p.vade ? '#f4c472' : '#fff1d9');
    halka(sx, sy + 1.35, r + 0.45, palet.koyu);
    halka(sx, sy - 0.2, r, palet.ana);
    if (p.durum === 'olgun') {
      ctx.strokeStyle = '#fff4dd';
      ctx.lineWidth = 1.4;
      yolCiz(ctx, [{ sx: sx - r * 0.46, sy }, { sx: sx - r * 0.12, sy: sy + r * 0.33 }, { sx: sx + r * 0.48, sy: sy - r * 0.37 }]);
      ctx.stroke();
    } else {
      halka(sx, sy - 0.25, r * (p.durum === 'devam' ? 0.35 : 0.19), '#fff4dd');
    }
    ctx.restore();
  }

  function durakEtiketCiz(ctx, p, yazi) {
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const w = ctx.measureText(yazi).width + 12;
    const y = p.sy - p.yaricap - 14;
    ctx.fillStyle = '#fff4e2';
    ctx.beginPath();
    ctx.roundRect(p.sx - w / 2, y - 8, w, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#452e2d';
    ctx.fillText(yazi, p.sx, y);
  }

  function sahne3dCiz(ctx, { w, h, veriler, model, yaw, pitch, zoom, mod, seciliId, hoverId }) {
    const vitrin = mod === 'vitrin';
    const cam = sahneKamerasi(w, h, yaw, pitch, zoom, mod);
    kagitZeminCiz(ctx, w, h, cam);
    // Kamera kaidenin üstünde kalır. Maket parçalarını kaidenin üzerine çiz.
    maketCiz(ctx, HARITA_KAIDE, cam);
    if (model) maketCiz(ctx, model, cam);
    if (vitrin) vitrinTabelaCiz(ctx, cam);

    const projeksiyon = haritaProjeksiyon(veriler, { yaw, pitch, zoom, genislik: w, yukseklik: h, mod });
    const sira = new Map(projeksiyon.map(p => [p.id, p]));
    ctx.lineCap = 'round';
    for (let i = 1; i < veriler.length; i++) {
      const a = sira.get(veriler[i - 1].id), b = sira.get(veriler[i].id);
      if (mod === 'kure' && a.seviye !== b.seviye) continue;
      const ayniHat = a.seviye === b.seviye;
      yolCiz(ctx, [a, b]);
      ctx.strokeStyle = '#fff0d5';
      ctx.lineWidth = ayniHat ? 6 : 4;
      ctx.stroke();
      ctx.strokeStyle = ayniHat || vitrin ? a.palet.ana : '#9a7566';
      ctx.lineWidth = ayniHat || vitrin ? 3.3 : 1.7;
      ctx.stroke();
    }

    for (const p of projeksiyon) durakCiz(ctx, p, p.id === seciliId, p.id === hoverId, vitrin);
    const etiketler = new Set();
    if (vitrin) {
      for (const p of projeksiyon) durakEtiketCiz(ctx, p, p.seviye);
    } else {
      const etiketYerleri = [];
      const etiketle = (p, yazi) => {
        if (!p || etiketler.has(p.id) || etiketYerleri.some(x => Math.hypot(x.sx - p.sx, x.sy - p.sy) < 27)) return;
        durakEtiketCiz(ctx, p, yazi);
        etiketler.add(p.id);
        etiketYerleri.push(p);
      };
      const secili = sira.get(hoverId || seciliId);
      if (secili) etiketle(secili, secili.kisaAd);
      for (const seviye of HAT_SEVIYELERI) {
        const bas = veriler.find(v => v.seviye === seviye);
        if (bas) etiketle(sira.get(bas.id), bas.seviye === 'kisisel' ? 'Kişisel' : bas.seviye);
      }
    }
    return projeksiyon;
  }

  function hero3dHtml({ olgun = 0, gorulen = 0, toplam = 0 } = {}) {
    return `<div class="hero-3d-kart" id="hero-3d-kart">
      <div class="hero-3d-ust">
        <h2 class="sahne-baslik">Berlin maketi</h2>
      </div>
      <div class="hero-3d-sahne">
        <canvas class="hero-3d-tuval" id="hero-3d-tuval" aria-label="Brandenburg Kapısı, TV kulesi ve metro vagonu ile Berlin maketi"></canvas>
        <div class="harita-etiket" id="hero-3d-etiket" hidden></div>
        <span class="harita-ipucu">Döndürmek için sürükle</span>
      </div>
      <div class="hero-3d-alt">
        <span class="small muted">${gorulen}/${toplam} ünite · ${olgun} olgun</span>
        <button type="button" class="btn small primary-soft" id="hero-3d-ac">Haritayı aç</button>
      </div>
    </div>`;
  }

  function gorunumIzle(tuval, ciz) {
    const boyut = globalThis.ResizeObserver ? new ResizeObserver(ciz) : null;
    const tema = globalThis.MutationObserver ? new MutationObserver(ciz) : null;
    boyut?.observe(tuval);
    tema?.observe(document.documentElement, { attributeFilter: ['data-atmosfer', 'data-theme'] });
    const tercih = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
    tercih?.addEventListener?.('change', ciz);
    return () => {
      boyut?.disconnect();
      tema?.disconnect();
      tercih?.removeEventListener?.('change', ciz);
    };
  }

  function tuvalOlculeri(tuval, yedekEn, yedekBoy) {
    const rect = tuval.getBoundingClientRect?.();
    const w = Math.max(1, Math.round(rect?.width || yedekEn));
    const h = Math.max(1, Math.round(rect?.height || yedekBoy));
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const px = Math.round(w * dpr), py = Math.round(h * dpr);
    if (tuval.width !== px || tuval.height !== py) {
      tuval.width = px;
      tuval.height = py;
    }
    return { w, h, dpr };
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

    const unitelerVerisi = haritaVerisiHazirla(uniteler, secenek.durumMap, secenek.pasifList, secenek.simdi || Date.now(), 'tumu');
    const veriler = HAT_SEVIYELERI.slice(0, 4).flatMap((seviye, i) => {
      const bas = unitelerVerisi.find(d => d.seviye === seviye);
      return bas ? [{ ...bas, vitrin: nokta((i - 1.5) * 0.62, DURAK_Y, -1.03) }] : [];
    });
    let yaw = VITRIN_YAW;
    let pitch = VITRIN_PITCH;
    let aktifPointer = null;
    let suruklemeMesafe = 0;
    let sonX = 0, sonY = 0;
    let hoverId = null;
    let sonProjeksiyon = [];
    const etiketEl = kapsayici.querySelector?.('#hero-3d-etiket');

    const ciz = () => {
      const ctx = tuval.getContext?.('2d');
      if (!ctx) return;
      const { w, h, dpr } = tuvalOlculeri(tuval, 360, 250);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      sonProjeksiyon = sahne3dCiz(ctx, {
        w, h, veriler, model: VITRIN_MODEL, yaw, pitch, zoom: 1, mod: 'vitrin', hoverId,
      });
      ctx.restore();
    };

    const noktaAl = (e) => {
      const r = tuval.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e) => {
      if (aktifPointer !== null || e.button !== 0) return;
      aktifPointer = e.pointerId;
      suruklemeMesafe = 0;
      sonX = e.clientX;
      sonY = e.clientY;
      tuval.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      if (aktifPointer !== null) {
        if (aktifPointer !== e.pointerId) return;
        const dx = e.clientX - sonX;
        const dy = e.clientY - sonY;
        suruklemeMesafe += Math.hypot(dx, dy);
        sonX = e.clientX;
        sonY = e.clientY;
        yaw += dx * 0.009;
        pitch = Math.max(-1.15, Math.min(-0.22, pitch + dy * 0.009));
        if (etiketEl) etiketEl.hidden = true;
        ciz();
        return;
      }
      const { x, y } = noktaAl(e);
      const hit = haritaDugumBul(sonProjeksiyon, x, y);
      const onceki = hoverId;
      hoverId = hit?.id || null;
      if (onceki !== hoverId) ciz();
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
      if (aktifPointer !== e.pointerId) return;
      aktifPointer = null;
      if (e.type === 'pointerup' && suruklemeMesafe < 7) {
        const { x, y } = noktaAl(e);
        const hit = haritaDugumBul(sonProjeksiyon, x, y);
        if (hit) secenek.onHaritaAc?.(hit.id);
      }
    };

    const onLeave = () => {
      if (etiketEl) etiketEl.hidden = true;
      if (hoverId) {
        hoverId = null;
        ciz();
      }
    };
    tuval.addEventListener?.('pointerleave', onLeave);
    tuval.addEventListener?.('pointerdown', onDown);
    tuval.addEventListener?.('pointermove', onMove);
    tuval.addEventListener?.('pointerup', onUp);
    tuval.addEventListener?.('pointercancel', onUp);

    const acBtn = kapsayici.querySelector?.('#hero-3d-ac');
    const onAc = () => secenek.onHaritaAc?.(null);
    acBtn?.addEventListener?.('click', onAc);

    ciz();
    const izlemeBitir = gorunumIzle(tuval, ciz);

    const temizle = () => {
      izlemeBitir();
      tuval.removeEventListener?.('pointerleave', onLeave);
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
          <button type="button" class="on" data-harita-mod="yol" role="tab" aria-selected="true">Hatlar</button>
          <button type="button" data-harita-mod="kure" role="tab" aria-selected="false">Semtler</button>
        </div>
        <span class="small muted">${esc(etiket)}</span>
        <div class="row" style="gap:6px">
          <button type="button" class="btn small" id="harita-oto" aria-pressed="false">Dönüş: Kapalı</button>
          <button type="button" class="btn small" id="harita-yakin" title="Yakınlaştır" aria-label="Yakınlaştır">+</button>
          <button type="button" class="btn small" id="harita-uzak" title="Uzaklaştır" aria-label="Uzaklaştır">−</button>
          <button type="button" class="btn small" id="harita-sifirla" title="Kamerayı sıfırla">Sıfırla</button>
        </div>
      </div>
      <div class="harita-tuval-sar">
        <canvas class="harita-tuval" id="harita-tuval" tabindex="0" aria-label="Almanca ünite durakları" aria-describedby="harita-kullanim"></canvas>
        <div class="harita-etiket" id="harita-etiket" hidden></div>
        <span class="harita-ipucu" id="harita-kullanim">Döndürmek için sürükle. Ünite seçmek için dokun veya ok tuşlarını kullan.</span>
      </div>
      <div class="harita-lejant">
        ${HAT_SEVIYELERI.map(seviye => `<span><i class="dot" style="background:${SEVIYE_PALET[seviye].ana}"></i>${seviye === 'kisisel' ? 'Kişisel' : seviye}</span>`).join('')}
        <span><i class="dot" style="background:#e3a34a"></i>Tekrar zamanı</span>
      </div>
      <div class="harita-detay" id="harita-detay" aria-live="polite" hidden></div>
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
    ).sort((a, b) => HAT_SEVIYELERI.indexOf(a.seviye) - HAT_SEVIYELERI.indexOf(b.seviye) || a.no - b.no);
    const semtler = semtModeli(veriler);
    let mod = 'yol';
    let yaw = HARITA_YAW;
    let pitch = HARITA_PITCH;
    let zoom = 1;
    let otoDonus = false;
    let aktifPointer = null;
    let suruklemeMesafe = 0;
    let sonX = 0, sonY = 0;
    let seciliId = veriler.find(v => v.id === secenek.seciliId)?.id || veriler[0]?.id || null;
    let hoverId = null;
    let sonProjeksiyon = [];
    let rafId = 0;

    const etiketEl = kapsayici.querySelector?.('#harita-etiket');
    const detayEl = kapsayici.querySelector?.('#harita-detay');
    const otoBtn = kapsayici.querySelector?.('#harita-oto');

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

    const ciz = () => {
      const ctx = tuval.getContext?.('2d');
      if (!ctx) return;
      const { w, h, dpr } = tuvalOlculeri(tuval, 680, 420);
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);
      sonProjeksiyon = sahne3dCiz(ctx, { w, h, veriler, model: mod === 'kure' ? semtler : null, yaw, pitch, zoom, mod, seciliId, hoverId });
      ctx.restore();
    };

    const dinleyici = globalThis.AbortController ? new AbortController() : null;
    const dinle = (el, olay, fn, secenekler = {}) => {
      el?.addEventListener?.(olay, fn, { signal: dinleyici?.signal, ...secenekler });
    };
    const dugumSec = (dugum) => {
      seciliId = dugum.id;
      detayCiz(dugum);
      ciz();
    };

    let oncekiKare = 0;
    const dongu = (zaman) => {
      if (!otoDonus) return;
      if (aktifPointer === null && !hoverId && !globalThis.document?.hidden && oncekiKare) {
        yaw += Math.min(50, zaman - oncekiKare) * 0.00018;
        ciz();
      }
      oncekiKare = zaman;
      rafId = globalThis.requestAnimationFrame?.(dongu) || 0;
    };

    const noktaAl = (e) => {
      const r = tuval.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const etiketKapat = () => {
      if (etiketEl) etiketEl.hidden = true;
      if (hoverId !== null) {
        hoverId = null;
        ciz();
      }
    };
    dinle(tuval, 'pointerdown', e => {
      if (aktifPointer !== null || e.button !== 0) return;
      aktifPointer = e.pointerId;
      suruklemeMesafe = 0;
      sonX = e.clientX;
      sonY = e.clientY;
      tuval.setPointerCapture?.(e.pointerId);
    });
    dinle(tuval, 'pointermove', e => {
      if (aktifPointer !== null) {
        if (aktifPointer !== e.pointerId) return;
        const dx = e.clientX - sonX;
        const dy = e.clientY - sonY;
        suruklemeMesafe += Math.hypot(dx, dy);
        sonX = e.clientX;
        sonY = e.clientY;
        yaw += dx * 0.0075;
        pitch = Math.max(-1.23, Math.min(-0.31, pitch + dy * 0.0075));
        if (etiketEl) etiketEl.hidden = true;
        hoverId = null;
        ciz();
        return;
      }
      const { x, y } = noktaAl(e);
      const hit = haritaDugumBul(sonProjeksiyon, x, y);
      const onceki = hoverId;
      hoverId = hit?.id || null;
      if (onceki !== hoverId) ciz();
      tuval.style.cursor = hit ? 'pointer' : 'grab';
      if (etiketEl) {
        if (hit) {
          etiketEl.hidden = false;
          etiketEl.innerHTML = `<b>${esc(hit.baslik)}</b><span>${hit.gorulen}/${hit.toplam} görüldü · ${hit.olgun} olgun${hit.vade ? ` · vade ${hit.vade}` : ''}</span>`;
          etiketEl.style.left = `${Math.max(12, Math.min(tuval.clientWidth - etiketEl.offsetWidth - 8, x + 12))}px`;
          etiketEl.style.top = `${Math.max(12, y - etiketEl.offsetHeight - 8)}px`;
        } else etiketEl.hidden = true;
      }
    });
    const onUp = (e) => {
      if (aktifPointer !== e.pointerId) return;
      aktifPointer = null;
      if (e.type === 'pointerup' && suruklemeMesafe < 7) {
        const { x, y } = noktaAl(e);
        const hit = haritaDugumBul(sonProjeksiyon, x, y);
        if (hit) dugumSec(hit);
      }
    };
    dinle(tuval, 'pointerup', onUp);
    dinle(tuval, 'pointercancel', onUp);
    dinle(tuval, 'pointerleave', etiketKapat);

    const zoomla = (miktar) => {
      zoom = Math.max(0.72, Math.min(1.68, zoom + miktar));
      ciz();
    };
    dinle(tuval, 'wheel', e => {
      if (globalThis.document?.activeElement !== tuval || e.ctrlKey) return;
      e.preventDefault();
      zoomla(e.deltaY < 0 ? 0.1 : -0.1);
    }, { passive: false });
    dinle(tuval, 'keydown', e => {
      const tus = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, Home: 0, End: veriler.length - 1 };
      if (!veriler.length || !Object.hasOwn(tus, e.key)) return;
      e.preventDefault();
      const i = veriler.findIndex(d => d.id === seciliId);
      const hedef = e.key === 'Home' || e.key === 'End' ? tus[e.key] : i + tus[e.key];
      etiketKapat();
      dugumSec(veriler[Math.max(0, Math.min(veriler.length - 1, hedef))]);
    });

    const modlar = kutu.querySelectorAll?.('[data-harita-mod]') || [];
    for (const btn of modlar) {
      dinle(btn, 'click', () => {
        mod = btn.dataset.haritaMod;
        for (const b of modlar) {
          const on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-selected', String(on));
        }
        etiketKapat();
        ciz();
      });
    }

    dinle(otoBtn, 'click', () => {
      otoDonus = !otoDonus;
      otoBtn.textContent = otoDonus ? 'Dönüş: Açık' : 'Dönüş: Kapalı';
      otoBtn.setAttribute('aria-pressed', String(otoDonus));
      oncekiKare = 0;
      if (otoDonus) rafId = globalThis.requestAnimationFrame?.(dongu) || 0;
      else if (rafId) globalThis.cancelAnimationFrame?.(rafId);
    });
    dinle(kutu.querySelector?.('#harita-yakin'), 'click', () => zoomla(0.18));
    dinle(kutu.querySelector?.('#harita-uzak'), 'click', () => zoomla(-0.18));
    dinle(kutu.querySelector?.('#harita-sifirla'), 'click', () => {
      yaw = HARITA_YAW;
      pitch = HARITA_PITCH;
      zoom = 1;
      ciz();
    });

    dinle(detayEl, 'click', e => {
      const btn = e.target?.closest?.('button');
      if (!btn) return;
      if (btn.dataset.hCalis) secenek.onCalis?.(btn.dataset.hCalis);
      else if (btn.dataset.hKonu) secenek.onKonu?.(btn.dataset.hKonu);
      else if (btn.dataset.hKelimeler) secenek.onKelimeler?.(btn.dataset.hKelimeler);
      else if (btn.dataset.hEle) secenek.onEle?.(btn.dataset.hEle);
    });

    detayCiz(veriler.find(x => x.id === seciliId));
    ciz();
    const izlemeBitir = gorunumIzle(tuval, ciz);

    const temizle = () => {
      otoDonus = false;
      if (rafId) globalThis.cancelAnimationFrame?.(rafId);
      dinleyici?.abort();
      izlemeBitir();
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
