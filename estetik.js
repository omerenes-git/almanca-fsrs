'use strict';
// Almanca FSRS — Atmosfer temaları, çalışma kartı efektleri ve ses paleti.
globalThis.estetikMotor = (() => {
  const ATMOSFER_ANAHTAR = 'almanca-atmosfer';

  const ATMOSFERLER = [
    { kod: 'gece', ad: 'Gece Masası', alt: 'Kömür, gül ve sis mavisi', ornek: ['#211d23', '#f6a494', '#88abc5'] },
    { kod: 'berlin', ad: 'Berlin Atlası', alt: 'Fildişi, orman yeşili ve metro sarısı', ornek: ['#f7f4ec', '#234c3e', '#e4ad3f'] },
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

  /* ---------------- ses paleti: dört kısa geri bildirim sesi ---------------- */
  const SES_ANAHTAR = 'almanca-geri-ses';
  let sesBaglam = null;
  function sesAcikMi() {
    try { return globalThis.localStorage?.getItem(SES_ANAHTAR) !== '0'; } catch { return true; }
  }
  function sesAyarla(acik) {
    try { globalThis.localStorage?.setItem(SES_ANAHTAR, acik ? '1' : '0'); } catch {}
    return Boolean(acik);
  }
  function sesBaglamAl() {
    if (!sesBaglam) {
      const C = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!C) return null;
      sesBaglam = new C();
    }
    if (sesBaglam.state === 'suspended') { try { sesBaglam.resume()?.catch?.(() => {}); } catch {} }
    return sesBaglam;
  }
  function sesZil(a, f, t0, sure = 1.1, guc = 0.16) {
    const t = a.currentTime + t0, g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(guc, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    g.connect(a.destination);
    for (const [k, v] of [[1, 1], [2.76, 0.2], [5.4, 0.06]]) {
      const o = a.createOscillator(), og = a.createGain();
      og.gain.value = v; o.type = 'sine'; o.frequency.value = f * k;
      o.connect(og).connect(g); o.start(t); o.stop(t + sure + 0.05);
    }
  }
  function sesTik(a, f = 700, sure = 0.09, guc = 0.16, alt = 190) {
    const t = a.currentTime, n = Math.max(1, Math.floor(a.sampleRate * sure));
    const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const src = a.createBufferSource(); src.buffer = buf;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 3.5;
    const g = a.createGain(); g.gain.value = guc;
    src.connect(bp).connect(g).connect(a.destination); src.start(t);
    const o = a.createOscillator(), og = a.createGain();
    o.frequency.setValueAtTime(alt, t); o.frequency.exponentialRampToValueAtTime(alt * 0.5, t + 0.12);
    og.gain.setValueAtTime(0.16, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(og).connect(a.destination); o.start(t); o.stop(t + 0.16);
  }
  const SES_TURLERI = {
    dogru: a => { sesZil(a, 659.25, 0); sesZil(a, 830.61, 0.09); },
    yakin: a => sesZil(a, 587.33, 0, 0.7, 0.12),
    yanlis: a => sesTik(a, 700),
    bitti: a => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => sesZil(a, f, i * 0.11, 1.4, 0.12)),
  };
  function sesCal(tur) {
    const calici = SES_TURLERI[tur];
    if (!calici || !sesAcikMi()) return false;
    try {
      const a = sesBaglamAl();
      if (!a) return false;
      calici(a);
      return true;
    } catch { return false; }
  }
  const sesPaleti = { cal: sesCal, acikMi: sesAcikMi, ayarla: sesAyarla };

  return {
    ATMOSFERLER,
    atmosferOku,
    atmosferUygula,
    atmosferMenuHtml,
    atmosferBagla,
    artikelParlamaSinifi,
    heroHalkaHtml,
    madalyonHtml,
    madalyonBagla,
    sesPaleti,
  };
})();
