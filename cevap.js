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

  function hamSozcukler(metin) {
    return String(metin || '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  const buyukBaslarMi = w => /^\p{Lu}/u.test(String(w || ''));

  const VORFELD_ZARFLAR = new Set([
    'heute', 'gestern', 'morgen', 'vorgestern', 'übermorgen', 'jetzt', 'nun', 'hier', 'dort', 'da',
    'oft', 'immer', 'manchmal', 'meistens', 'selten', 'nie', 'leider', 'vielleicht', 'wahrscheinlich',
    'dann', 'danach', 'deshalb', 'deswegen', 'darum', 'trotzdem', 'außerdem', 'übrigens', 'sonst',
    'abends', 'morgens', 'mittags', 'nachts', 'montags', 'dienstags', 'mittwochs', 'donnerstags',
    'freitags', 'samstags', 'sonntags', 'bald', 'später', 'früher', 'glücklicherweise', 'hoffentlich',
  ]);
  const VORFELD_EDAT = new Set(['am', 'im', 'in', 'um', 'auf', 'an', 'bei', 'seit', 'vor', 'nach', 'während', 'trotz', 'wegen', 'für', 'aus', 'zu', 'zum', 'zur', 'ins', 'ans', 'mit']);
  const EDAT_TUMU = new Set([
    'am', 'im', 'in', 'um', 'auf', 'an', 'bei', 'seit', 'vor', 'nach', 'während', 'trotz', 'wegen',
    'für', 'aus', 'zu', 'zum', 'zur', 'ins', 'ans', 'mit', 'von', 'vom', 'über', 'unter', 'zwischen',
    'hinter', 'neben', 'ohne', 'gegen', 'durch', 'bis', 'ab', 'gegenüber',
  ]);
  const EDAT_ZAMIRLER = new Set(['mir', 'dir', 'ihm', 'uns', 'euch', 'ihnen', 'mich', 'dich', 'ihn', 'sich']);
  const DERECE_ON = new Set(['sehr', 'zu', 'ganz', 'fast', 'nicht', 'erst', 'schon', 'noch', 'so', 'wie', 'ziemlich', 'etwas', 'kaum', 'nur']);
  const GUN_BOLUMU = new Set(['morgen', 'vormittag', 'mittag', 'nachmittag', 'abend', 'nacht', 'früh', 'spät']);
  const GENITIV_DEVAM = new Set(['der', 'des', 'eines', 'einer', 'meines', 'meiner', 'seines', 'seiner', 'ihres', 'ihrer', 'unseres', 'unserer']);
  const BELIRTEC_ON = new Set([
    'der', 'die', 'das', 'den', 'dem', 'des',
    'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
    'kein', 'keine', 'keinen', 'keinem', 'keiner',
    'mein', 'meine', 'meinen', 'meinem', 'meiner',
    'dein', 'deine', 'deinen', 'deinem', 'deiner',
    'sein', 'seine', 'seinen', 'seinem', 'seiner',
    'ihr', 'ihre', 'ihren', 'ihrem', 'ihrer',
    'unser', 'unsere', 'unseren', 'unserem', 'unserer',
    'dieser', 'diese', 'dieses', 'diesen', 'diesem',
    'jeder', 'jede', 'jedes', 'jeden', 'jedem',
  ]);
  const OZNE_ZAMIRLER = new Set(['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'man']);
  const SORU_BASI = new Set(['wer', 'was', 'wo', 'wohin', 'woher', 'wann', 'wie', 'warum', 'wieso', 'weshalb', 'welche', 'welcher', 'welches', 'welchen', 'welchem']);

  // Yalnızca güvenli, tek cümlelik düz ana cümlelerde bütünlüğü doğrulanmış Vorfeld devrik V2 eşdeğerliğini kabul eder.
  function gecerliSiraEsdegeriMi(girdi, hedef) {
    const gHam = String(girdi || '').trim();
    const hHam = String(hedef || '').trim();
    if (!gHam || !hHam) return false;
    if (gHam.includes('?') || hHam.includes('?')) return false;
    if (gHam.includes(',') || hHam.includes(',')) return false;
    if (/[.!?;].+\S/.test(gHam) || /[.!?;].+\S/.test(hHam)) return false;

    const g = sozcukler(gHam);
    const h = sozcukler(hHam);
    const hOrig = hamSozcukler(hHam);
    if (hOrig.length !== h.length) return false;
    if (g.length < 4 || g.length !== h.length) return false;
    if (ayniDizi(g, h)) return false;
    if (!ayniDizi([...g].sort(), [...h].sort())) return false;
    if (SORU_BASI.has(g[0]) || SORU_BASI.has(h[0])) return false;
    // Yan cümle bağlaçları içeriyorsa devrik V2 eşdeğerliği deneme (yan cümle fiil sonu korunmalı).
    if (h.some(w => BAGLACLAR.has(w) && !['und', 'aber', 'oder', 'denn', 'sondern'].includes(w))) return false;
    if (g.some(w => BAGLACLAR.has(w) && !['und', 'aber', 'oder', 'denn', 'sondern'].includes(w))) return false;

    // Hedef S + V2 + ... düzeninde olmalı.
    const hOzne = h[0];
    const hFiil = h[1];
    if (!OZNE_ZAMIRLER.has(hOzne)) return false;

    // Girdi: [Vorfeld (1–3 sözcük)] + V2 + S + ...
    const vIdx = g.indexOf(hFiil);
    if (vIdx < 1 || vIdx > 3) return false;
    if (g[vIdx + 1] !== hOzne) return false;

    const vorfeld = g.slice(0, vIdx);
    const vorfeldTurOk = (vorfeld.length === 1 && VORFELD_ZARFLAR.has(vorfeld[0]))
      || (vorfeld.length >= 2 && VORFELD_EDAT.has(vorfeld[0]));
    if (!vorfeldTurOk) return false;

    // Satzklammer: hedefin sonunda Partizip II / mastar / fiil / kısa ayrılabilir önek varsa sonda aynı kalmalı.
    const sonH = h[h.length - 1];
    const sonAyrilabilir = /^(ab|an|auf|aus|bei|ein|fern|her|hin|los|mit|nach|vor|weg|zu|zurück)$/.test(sonH);
    const sonSabit = sonFiilMi(sonH) || sonAyrilabilir;
    if (sonSabit && g[g.length - 1] !== sonH) return false;

    // Vorfeld, hedefin orta alanında bölünmemiş bitişik bir öbek olarak yer almalı ve kalan orta alan aynı sırayı korumalı.
    const kalH = h.slice(2, sonSabit ? -1 : h.length);
    const kalHOrig = hOrig.slice(2, sonSabit ? -1 : h.length);
    const kalG = g.slice(vIdx + 2, sonSabit ? -1 : g.length);

    for (let start = 0; start <= kalH.length - vorfeld.length; start++) {
      const end = start + vorfeld.length;
      if (!ayniDizi(kalH.slice(start, end), vorfeld)) continue;
      if (!ayniDizi([...kalH.slice(0, start), ...kalH.slice(end)], kalG)) continue;

      if (vorfeld.length === 1) {
        if (start > 0 && (EDAT_TUMU.has(kalH[start - 1]) || DERECE_ON.has(kalH[start - 1]))) continue;
        if (end < kalH.length && (GUN_BOLUMU.has(kalH[end]) || buyukBaslarMi(kalHOrig[end]))) continue;
        return true;
      }

      if (start > 0 && (EDAT_TUMU.has(kalH[start - 1]) || BELIRTEC_ON.has(kalH[start - 1]))) continue;
      if (vorfeld.length === 2) {
        if (!buyukBaslarMi(kalHOrig[start + 1]) && !EDAT_ZAMIRLER.has(vorfeld[1])) continue;
      } else {
        if (EDAT_TUMU.has(vorfeld[1]) || BAGLACLAR.has(vorfeld[1]) || OZNE_ZAMIRLER.has(vorfeld[1]) || buyukBaslarMi(kalHOrig[start + 1])) continue;
        if (!buyukBaslarMi(kalHOrig[start + 2])) continue;
      }
      if (end < kalH.length && (buyukBaslarMi(kalHOrig[end]) || GENITIV_DEVAM.has(kalH[end]))) continue;
      return true;
    }
    return false;
  }

  return { siraNotu, sozcukler, esanlamBul, gecerliSiraEsdegeriMi };
})();
