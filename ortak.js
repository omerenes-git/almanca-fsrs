'use strict';
// Ortak saf yardımcı işlevler — birden çok modülün paylaştığı kararlar burada tutulur.
globalThis.ortak = (() => {
  const BASARILI_KODLAR = new Set(['dogru', 'harf', 'biliyorum', 'oge_biliyorum']);

  function basariliMi(kayit) {
    if (!kayit || typeof kayit !== 'object') return false;
    const ok = kayit.ok;
    if (BASARILI_KODLAR.has(ok)) return true;
    if (ok === 'bos') return false;
    const r = Number(kayit.r);
    if (ok === 'yanlis' || ok === 'umlautEksik') return r >= 3;
    return r >= 2;
  }

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function karistir(dizi, rnd = Math.random) {
    const k = Array.isArray(dizi) ? dizi.slice() : [...(dizi || [])];
    const r = typeof rnd === 'function' ? rnd : Math.random;
    for (let i = k.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [k[i], k[j]] = [k[j], k[i]];
    }
    return k;
  }

  const isaretsiz = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');

  // "Türkçedeki cümleyi Almancaya çevir:" gibi yönerge önekini yalnız görüntüde atar; kart kimliği ham soruyla kalır.
  const CEVIR_ONEK_RX = /^Türkçedeki\s+(?:"[^"]+"\s+)?(?:cümleyi|cümlesini)\s+(?:hatasız\s+)?Almancaya\s+çevir:\s*/i;
  const soruMetniTemizle = metin => String(metin ?? '').replace(CEVIR_ONEK_RX, '').trim();

  function yukCarpani(vadeSayisi, dunIlkDogruOrani = null) {
    let carpan = vadeSayisi > 200 ? 0 : vadeSayisi > 120 ? 0.5 : 1;
    if (typeof dunIlkDogruOrani === 'number' && Number.isFinite(dunIlkDogruOrani) && dunIlkDogruOrani < 0.6) {
      carpan *= 0.5;
    }
    return carpan;
  }

  function ilkDogruOrani(kayitlar, gun, gunNo) {
    const gunAl = typeof gunNo === 'function' ? (l => l._gun ?? gunNo(Date.parse(l.t || 0))) : (l => l?._gun);
    const secilen = (Array.isArray(kayitlar) ? kayitlar : [])
      .filter(l => l && l.ok !== 'oge_biliyorum' && gunAl(l) === gun)
      .sort((a, b) => Date.parse(a.t || 0) - Date.parse(b.t || 0));
    const ilk = new Map();
    for (const l of secilen) {
      if (l.c && !ilk.has(l.c)) ilk.set(l.c, l);
    }
    const puanli = [...ilk.values()].filter(l => l.ok);
    if (!puanli.length) return null;
    const dogru = puanli.filter(l => basariliMi(l)).length;
    return dogru / puanli.length;
  }

  // FSRS-6 kararlılık, zorluk, aralık ve hatırlanma formülleri (w[20] DECAY sabit kalır, w[0..19] canlı okunur).
  function fsrsFormul(w) {
    const DECAY = -w[20], FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
    const R = (t, S) => Math.pow(1 + FACTOR * t / S, DECAY);
    const aralik = (S, hedef) => S / FACTOR * (Math.pow(hedef, 1 / DECAY) - 1);
    const ilkS = g => Math.max(w[g - 1], 0.001);
    const hamD = g => w[4] - Math.exp(w[5] * (g - 1)) + 1;
    const ilkD = g => clamp(hamD(g), 1, 10);
    const sonrakiD = (D, g) => { const d2 = D + (-w[6] * (g - 3)) * (10 - D) / 9; return clamp(w[7] * hamD(4) + (1 - w[7]) * d2, 1, 10); };
    const kisaS = (S, g) => { let inc = Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(S, -w[19]); if (g >= 2) inc = Math.max(inc, 1); return Math.max(S * inc, 0.001); };
    const hatirlaS = (D, S, r, g) => S * (1 + Math.exp(w[8]) * (11 - D) * Math.pow(S, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) * (g === 2 ? w[15] : 1) * (g === 4 ? w[16] : 1));
    const unutS = (D, S, r) => Math.max(Math.min(w[11] * Math.pow(D, -w[12]) * (Math.pow(S + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]), S / Math.exp(w[17] * w[18])), 0.001);
    function adim(st, g, gecen) {
      if (!st) return { S: ilkS(g), D: ilkD(g) };
      let S;
      if (gecen < 1) S = kisaS(st.S, g);
      else { const r = R(gecen, st.S); S = g === 1 ? unutS(st.D, st.S, r) : hatirlaS(st.D, st.S, r, g); }
      return { S, D: sonrakiD(st.D, g) };
    }
    return { adim, aralik, R };
  }

  return {
    basariliMi,
    esc,
    clamp,
    karistir,
    isaretsiz,
    soruMetniTemizle,
    yukCarpani,
    ilkDogruOrani,
    fsrsFormul,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.ortak;
