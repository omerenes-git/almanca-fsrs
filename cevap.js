'use strict';
// Cevap analizi yardımcıları: sözcük sırası / fiil yeri notu (puanı değiştirmez) ve eş anlamlı kontrolü.
globalThis.cevapYardim = (() => {
  const ZAMIRLER = new Set(['ich', 'du', 'er', 'es', 'wir', 'ihr', 'sie', 'man']);
  const BAGLACLAR = new Set(['und', 'aber', 'oder', 'denn', 'sondern', 'dass', 'weil', 'wenn', 'als', 'ob', 'obwohl', 'damit', 'bevor', 'nachdem', 'falls', 'bis', 'während', 'da', 'seitdem', 'sobald', 'solange', 'sodass', 'indem']);
  const fiilMi = w => Boolean(globalThis.calismaYardim?.fiilMi?.(w));
  // Cümle sonunda duran fiil: Partizip II, mastar ya da yan cümlenin çekimli fiili.
  const sonFiilMi = w => fiilMi(w) || /^(?:\p{L}{2,4})?ge\p{L}+(?:t|en)$/u.test(w) || /iert$/.test(w);

  function sozcukler(metin) {
    // Almanca I→i dönüşümü için toLowerCase() (tr-TR I→ı yapmamalı).
    return String(metin || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function ayniDizi(a, b) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // Öznenin hemen ardındaki çekimli fiil, cümle başında olmayan zamirler için: „Gestern ich habe" → 'ich habe'.
  function ortadaZamirFiil(dizi) {
    const kume = new Set();
    for (let i = 1; i + 1 < dizi.length; i++) {
      if (ZAMIRLER.has(dizi[i]) && !BAGLACLAR.has(dizi[i - 1]) && fiilMi(dizi[i + 1])) kume.add(`${dizi[i]} ${dizi[i + 1]}`);
    }
    return kume;
  }

  // null: sıra farkı yok ya da sözcükler farklı; 'fiil': fiilin yeri yanlış görünüyor; 'sira': başka bir sıra farkı.
  function siraNotu(girdi, hedefler) {
    const g = sozcukler(girdi);
    if (g.length < 3) return null;
    const gSirali = [...g].sort();
    const hedefList = Array.isArray(hedefler) ? hedefler : [hedefler];
    const anagramlar = [];

    for (const hMetin of hedefList) {
      const h = sozcukler(hMetin);
      if (ayniDizi(g, h)) return null;
      if (g.length === h.length && ayniDizi(gSirali, [...h].sort())) {
        anagramlar.push(h);
      }
    }
    if (!anagramlar.length) return null;

    const gCift = ortadaZamirFiil(g);
    const fiilFarkli = h => {
      const son = h[h.length - 1];
      if (sonFiilMi(son) && g[g.length - 1] !== son) return true;
      const hCift = ortadaZamirFiil(h);
      return [...gCift].some(c => !hCift.has(c));
    };
    return anagramlar.every(fiilFarkli) ? 'fiil' : 'sira';
  }

  function anlamParcalari(metin) {
    return String(metin || '')
      .replace(/\([^()]*\)/g, '')
      .split(/\s+\/\s+/)
      .map(p => p.trim().toLocaleLowerCase('tr-TR').replace(/[.!?]+$/g, '').trim())
      .filter(Boolean);
  }

  function esanlamBul(girdi, kart, kartlar, karsilastir) {
    if (!girdi || !kart || kart.tur !== 'kelime' || typeof karsilastir !== 'function') return null;
    const oge = kart.ogeler?.[0];
    if (!oge || String(oge.soru || '').includes('(')) return null;
    const hedefParcalar = new Set(anlamParcalari(oge.soru));
    if (!hedefParcalar.size) return null;
    for (const diger of kartlar || []) {
      if (!diger || diger === kart || diger.id === kart.id || diger.tur !== 'kelime') continue;
      const dOge = diger.ogeler?.[0];
      if (!dOge) continue;
      const ortak = anlamParcalari(dOge.soru).find(p => hedefParcalar.has(p));
      if (!ortak) continue;
      const cevaplar = dOge.cevaplar || [dOge.cevap];
      for (const c of cevaplar) {
        if (karsilastir(girdi, c) === 'dogru') return { cevap: c, anlam: ortak };
      }
    }
    return null;
  }

  return { siraNotu, sozcukler, esanlamBul };
})();
