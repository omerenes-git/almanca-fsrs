'use strict';

/* Çalışma yardımcıları (cihaz-yerel giriş modu):
   1. Kelime taşları (Word Bank) + akıllı dil bilgisi çeldiricileri + FSRS Akıllı Mezuniyet
   2. İsimlerde hızlı [der]/[die]/[das] tuşları ve artikel-özel hata tespiti
   3. Kademeli ipucu (1. harf/kelime → yarısı)
   4. Kelime kartlarında mevcut korpustan otomatik örnek cümle
   5. Tarayıcı Web Speech API ile mikrofon desteği kontrolü */
globalThis.calismaYardim = (() => {
  const GIRIS_MODU_ANAHTAR = 'almanca-giris-modu';
  const GECERLI_MODLAR = new Set(['klavye', 'kademeli', 'tas', 'mezuniyet']);

  const CELDIRICI_GRUPLAR = [
    ['der', 'die', 'das', 'den', 'dem', 'des'],
    ['ein', 'eine', 'einen', 'einem', 'einer', 'eines'],
    ['kein', 'keine', 'keinen', 'keinem', 'keiner'],
    ['mein', 'meine', 'meinen', 'meinem', 'meiner'],
    ['dein', 'deine', 'deinen', 'deinem', 'deiner'],
    ['sein', 'seine', 'seinen', 'seinem', 'seiner'],
    ['ihr', 'ihre', 'ihren', 'ihrem', 'ihrer'],
    ['bin', 'bist', 'ist', 'sind', 'seid', 'war', 'waren', 'wäre', 'wären', 'sei', 'seien'],
    ['habe', 'hast', 'hat', 'haben', 'habt', 'hatte', 'hatten', 'hätte', 'hätten'],
    ['werde', 'wirst', 'wird', 'werden', 'wurde', 'wurden', 'würde', 'würden', 'worden'],
    ['kann', 'kannst', 'können', 'konnte', 'könnte', 'muss', 'musst', 'müssen', 'musste', 'müsste', 'will', 'willst', 'wollen', 'wollte', 'soll', 'sollen', 'sollte', 'darf', 'dürfen', 'dürfte'],
    ['weil', 'denn', 'dass', 'ob', 'wenn', 'als', 'obwohl', 'trotzdem', 'deshalb', 'daher', 'damit', 'während', 'seitdem', 'sofern', 'falls', 'indem', 'sodass'],
    ['in', 'an', 'auf', 'mit', 'zu', 'von', 'für', 'bei', 'nach', 'aus', 'über', 'unter', 'vor', 'seit', 'durch', 'gegen', 'ohne', 'wegen', 'trotz', 'während'],
    ['mich', 'mir', 'dich', 'dir', 'ihn', 'ihm', 'ihr', 'uns', 'euch', 'ihnen', 'sich'],
    ['nicht', 'kein', 'keine', 'keinen', 'keinem'],
    ['aber', 'sondern', 'oder', 'und', 'jedoch', 'allerdings', 'dennoch'],
    ['viel', 'viele', 'sehr', 'mehr', 'wenig', 'wenige'],
    ['zum', 'zur', 'im', 'ins', 'am', 'ans', 'beim', 'vom', 'aufs', 'fürs'],
    ['dieser', 'diese', 'dieses', 'diesen', 'diesem'],
    ['welcher', 'welche', 'welches', 'welchen', 'welchem'],
    ['darauf', 'dafür', 'dagegen', 'damit', 'daran', 'darüber', 'davon', 'dazu', 'worauf', 'wofür', 'womit', 'wovon'],
  ];

  const CELDIRICI_HARITA = new Map();
  for (const grup of CELDIRICI_GRUPLAR) {
    for (const k of grup) {
      if (!CELDIRICI_HARITA.has(k)) CELDIRICI_HARITA.set(k, []);
      for (const diger of grup) {
        if (diger !== k && !CELDIRICI_HARITA.get(k).includes(diger)) {
          CELDIRICI_HARITA.get(k).push(diger);
        }
      }
    }
  }

  let ornekDizini = new Map(); // küçük-harf kelime → [{ cumle, anlam, uniteNo }]

  function fnvYerel(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function girisModuOku() {
    try {
      const d = globalThis.localStorage?.getItem(GIRIS_MODU_ANAHTAR);
      return GECERLI_MODLAR.has(d) ? d : 'tas';
    } catch {
      return 'tas';
    }
  }

  function girisModuYaz(deger) {
    const temiz = GECERLI_MODLAR.has(deger) ? deger : 'tas';
    try { globalThis.localStorage?.setItem(GIRIS_MODU_ANAHTAR, temiz); } catch {}
    return temiz;
  }

  function metinTemizle(ham) {
    let s = String(ham || '').trim();
    if (!s) return '';
    if (typeof globalThis.varyantlar === 'function' && (s.includes(' / ') || /\([^()]+\)/.test(s) || /…|\.\.\./.test(s))) {
      const liste = globalThis.varyantlar(s);
      const temiz = liste.find(x => !x.includes(' / ') && !/[()…]|\.\.\./.test(x) && x.trim());
      if (temiz) s = temiz;
    }
    return s
      .replace(/\s*(?:…|\.\.\.)\s*/g, ' ')
      .replace(/[()]/g, '')
      .replace(/([\p{L}'-]+)(?:\/[\p{L}'-]+)+/gu, '$1')
      .replace(/\s+\/\s+[^.!?]+([.!?])?$/u, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenlaraBol(metin) {
    return String(metin || '')
      .trim()
      .split(/\s+/)
      .map(t => t.replace(/^[.,!?;:„“”«»"()…[\]—–]+|[.,!?;:„“”«»"()…[\]—–]+$/g, '').replace(/^-+$/, ''))
      .filter(Boolean);
  }

  function kanonikCevap(oge) {
    if (!oge) return '';
    if (oge.tip === 'bosluk') return metinTemizle(oge.dolgular?.[0] || '');
    return metinTemizle(oge.cevaplar?.[0] || oge.cevap || '');
  }

  function tasUygunMu(kart, oge) {
    if (!kart || !oge) return false;
    if (kart.tur === 'tanima' || oge.tip === 'tanima') return false;
    return tokenlaraBol(kanonikCevap(oge)).length > 0;
  }

  function zorlukKademesi(kart, durumHaritasi) {
    const st = durumHaritasi?.get?.(kart?.id);
    const S = Number.isFinite(st?.S) ? st.S : 0;
    const tekrar = st?.tekrar || 0;
    if (!st || S < 7) {
      return { kademe: 'temel', S, tekrar, etiket: 'Temel · Taşlar', sonrakiGun: 7 };
    }
    if (S < 21) {
      return { kademe: 'orta', S, tekrar, etiket: `Gelişiyor (S: ${Math.round(S)}g) · Zorlu taşlar`, sonrakiGun: 21 };
    }
    return { kademe: 'olgun', S, tekrar, etiket: `Mezun (S: ${Math.round(S)}g) · Sıfırdan üretim`, sonrakiGun: null };
  }

  function karttaTasAcikMi(kart, oge, durumHaritasi) {
    if (!tasUygunMu(kart, oge)) return false;
    const mod = girisModuOku();
    if (mod === 'tas') return true;
    if (mod === 'mezuniyet') return zorlukKademesi(kart, durumHaritasi).kademe !== 'olgun';
    if (mod === 'kademeli') return (durumHaritasi?.get?.(kart.id)?.tekrar || 0) < 2;
    return false;
  }

  function yasakliKumeKur(oge, tokenlar) {
    const yasak = new Set(tokenlar.map(t => t.toLowerCase()));
    const ekle = metin => {
      for (const tok of tokenlaraBol(metinTemizle(metin))) yasak.add(tok.toLowerCase());
    };
    if (oge?.tip === 'bosluk') {
      for (const b of oge.bosluklar || []) for (const alt of b) ekle(alt);
      for (const d of oge.dolgular || []) ekle(d);
    } else {
      for (const c of oge?.cevaplar || []) ekle(c);
    }
    return yasak;
  }

  function basHarfUydur(kelime, ornek) {
    if (!kelime || !ornek) return kelime;
    const ilkBuyuk = /^[A-ZÄÖÜ]/.test(ornek);
    if (ilkBuyuk) return kelime[0].toUpperCase() + kelime.slice(1);
    return kelime;
  }

  const CIPLAK_ARTIKEL = new Set(['der', 'die', 'das', 'ein', 'eine']);
  const YEDEK_ISIMLER = ['Zeit', 'Haus', 'Tag', 'Weg', 'Hand', 'Ort', 'Jahr', 'Welt'];
  const YEDEK_KELIMELER = ['nicht', 'sehr', 'immer', 'heute', 'auch', 'noch', 'schon', 'doch'];

  function taslariUret(kart, oge, tohum = 0, secenek = {}) {
    const zor = Boolean(secenek?.zor);
    const hedef = kanonikCevap(oge);
    const tokenlar = tokenlaraBol(hedef);
    const mod = tokenlar.length === 1 ? 'tek' : 'cumle';
    const yasak = yasakliKumeKur(oge, tokenlar);
    const tabanCeldirici = mod === 'tek' ? 3 : Math.min(3, Math.max(2, Math.floor(tokenlar.length / 3) + 1));
    let hedefCeldirici = zor ? tabanCeldirici + 2 : tabanCeldirici;

    const celdiriciler = [];
    const eklenen = new Set();
    const dene = (aday, ornek, sinir = hedefCeldirici) => {
      if (celdiriciler.length >= sinir) return false;
      const temiz = tokenlaraBol(aday)[0];
      if (!temiz) return false;
      const kucuk = temiz.toLowerCase();
      if (yasak.has(kucuk) || eklenen.has(kucuk)) return false;
      eklenen.add(kucuk);
      celdiriciler.push(ornek ? basHarfUydur(temiz, ornek) : temiz);
      return true;
    };

    const isimArt = kart?.tur === 'kelime' ? isimArtikeli(oge) : null;
    const artikelliIsimMi = Boolean(
      isimArt && tokenlar.length === 2 && tokenlar[0].toLowerCase() === isimArt.artikel.toLowerCase()
    );

    if (artikelliIsimMi) {
      // 1. İsim kartlarında yalnızca diğer nominatif artikeller (der/die/das) + 3 (zor modda 4) ünite/yedek ismi
      const digerArtikeller = (zor ? ['der', 'die', 'das', 'den', 'dem'] : ['der', 'die', 'das'])
        .slice()
        .sort((a, b) => fnvYerel(`${tohum}:art:${a}`) - fnvYerel(`${tohum}:art:${b}`));
      for (const art of digerArtikeller) dene(art, tokenlar[0], zor ? 3 : 2);

      const isimHedef = celdiriciler.length + (zor ? 4 : 3);
      hedefCeldirici = isimHedef;
      const oncelikliIsimler = [];
      const buyukIsimTokenlar = [];
      for (const k of kart?.unite?.kartlar || []) {
        if (k === kart || k.tur !== 'kelime') continue;
        for (const x of k.ogeler || []) {
          const artX = isimArtikeli(x);
          if (artX?.isim) oncelikliIsimler.push(artX.isim);
          else {
            for (const w of tokenlaraBol(metinTemizle(x.cevaplar?.[0] || x.cevap || ''))) {
              if (/^[A-ZÄÖÜ]/.test(w)) buyukIsimTokenlar.push(w);
            }
          }
        }
      }
      const sirala = arr => arr.slice().sort((a, b) => fnvYerel(`${tohum}:isim:${a}`) - fnvYerel(`${tohum}:isim:${b}`));
      for (const w of sirala(oncelikliIsimler)) dene(w, tokenlar[1], isimHedef);
      for (const w of sirala(buyukIsimTokenlar)) dene(w, tokenlar[1], isimHedef);
      for (const w of sirala(YEDEK_ISIMLER)) dene(w, tokenlar[1], isimHedef);
    } else if (kart?.tur === 'kelime' && mod === 'tek') {
      // 2. Tek kelimelik kelime kartları: ünitedeki aynı harf durumlu tekil kelimeler → diğer kelime tokenları → grup → yedek
      const ilkBuyuk = /^[A-ZÄÖÜ]/.test(tokenlar[0] || '');
      const ayniDurumTekil = [];
      const digerKelimeToken = [];
      for (const k of kart?.unite?.kartlar || []) {
        if (k === kart || k.tur !== 'kelime') continue;
        for (const x of k.ogeler || []) {
          const toks = tokenlaraBol(metinTemizle(x.cevaplar?.[0] || x.cevap || ''));
          if (toks.length === 1 && !CIPLAK_ARTIKEL.has(toks[0].toLowerCase()) && /^[A-ZÄÖÜ]/.test(toks[0]) === ilkBuyuk) {
            ayniDurumTekil.push(toks[0]);
          } else {
            for (const w of toks) {
              if (!CIPLAK_ARTIKEL.has(w.toLowerCase())) digerKelimeToken.push(w);
            }
          }
        }
      }
      const sirala = arr => arr.slice().sort((a, b) => fnvYerel(`${tohum}:kel1:${a}`) - fnvYerel(`${tohum}:kel1:${b}`));
      for (const w of sirala(ayniDurumTekil)) dene(w, null);
      for (const w of sirala(digerKelimeToken)) dene(w, null);

      const grup = CELDIRICI_HARITA.get(tokenlar[0].toLowerCase());
      if (grup) {
        const sirali = grup.slice().sort((a, b) => fnvYerel(`${tohum}:g1:${a}`) - fnvYerel(`${tohum}:g1:${b}`));
        for (const aday of sirali) dene(aday, tokenlar[0]);
      }
      for (const w of YEDEK_KELIMELER) dene(w, null);
    } else if (kart?.tur === 'kelime') {
      // 3. Çok kelimelik artikelsiz kelime kartları: gruptan en fazla 1 (zor modda 2) çeldirici + ünite kelime/kalıp tokenları + yedek
      let grupSinir = celdiriciler.length + (zor ? 2 : 1);
      for (const tok of tokenlar) {
        if (celdiriciler.length >= grupSinir) break;
        const grup = CELDIRICI_HARITA.get(tok.toLowerCase());
        if (!grup) continue;
        const sirali = grup.slice().sort((a, b) => fnvYerel(`${tohum}:${tok}:${a}`) - fnvYerel(`${tohum}:${tok}:${b}`));
        for (const aday of sirali) {
          if (dene(aday, tok, Math.min(hedefCeldirici, grupSinir))) break;
        }
      }
      if (celdiriciler.length < hedefCeldirici) {
        const adaylar = [];
        for (const k of kart?.unite?.kartlar || []) {
          if (k === kart || (k.tur !== 'kelime' && k.tur !== 'kalip')) continue;
          for (const x of k.ogeler || []) {
            for (const w of tokenlaraBol(metinTemizle(x.cevaplar?.[0] || x.cevap || ''))) {
              if (!CIPLAK_ARTIKEL.has(w.toLowerCase())) adaylar.push(w);
            }
          }
        }
        adaylar.sort((a, b) => fnvYerel(`${tohum}:kc:${a}`) - fnvYerel(`${tohum}:kc:${b}`));
        for (const w of adaylar) dene(w, null);
      }
      for (const w of YEDEK_KELIMELER) dene(w, null);
    } else {
      // Kural, kalıp ve dikte: 1. dil bilgisi çeldirici grupları
      for (const tok of tokenlar) {
        const grup = CELDIRICI_HARITA.get(tok.toLowerCase());
        if (!grup) continue;
        const sirali = grup.slice().sort((a, b) =>
          fnvYerel(`${tohum}:${tok}:${a}`) - fnvYerel(`${tohum}:${tok}:${b}`)
        );
        for (const aday of sirali) dene(aday, tok);
      }

      // 2. Havuzdaki / ünitedeki diğer öğelerden gerçekçi çeldirici tamamla
      if (celdiriciler.length < hedefCeldirici) {
        const havuzOgeler = [];
        if (kart?.ogeler?.length > 1) {
          for (const x of kart.ogeler) if (x !== oge) havuzOgeler.push(x);
        } else if (kart?.unite?.kartlar) {
          for (const k of kart.unite.kartlar) {
            if (k !== kart && (k.tur === kart.tur || k.tur === 'kelime' || k.tur === 'kalip')) {
              for (const x of k.ogeler || []) havuzOgeler.push(x);
            }
          }
        }
        const adayKelimeler = [];
        for (const x of havuzOgeler.slice(0, 25)) {
          const met = x.tip === 'bosluk' ? (x.dolgular?.[0] || '') : (x.cevap || '');
          for (const w of tokenlaraBol(metinTemizle(met))) adayKelimeler.push(w);
        }
        adayKelimeler.sort((a, b) => fnvYerel(`${tohum}:h:${a}`) - fnvYerel(`${tohum}:h:${b}`));
        for (const w of adayKelimeler) dene(w, tokenlar[0]);
      }

      // 3. Yine eksikse genel Almanca işlev kelimelerinden tamamla
      if (celdiriciler.length < hedefCeldirici) {
        for (const w of YEDEK_KELIMELER) {
          dene(w, tokenlar[0]?.toLowerCase());
        }
      }
    }

    const tum = [
      ...tokenlar.map((metin, idx) => ({ id: `t${idx}`, metin, celdirici: false })),
      ...celdiriciler.map((metin, idx) => ({ id: `c${idx}`, metin, celdirici: true })),
    ];

    // Deterministik Fisher-Yates karıştırması
    let s = fnvYerel(`${kart?.id || ''}:${oge?.id || ''}:${tohum}:${tokenlar.join(' ')}`) || 1;
    for (let i = tum.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = s % (i + 1);
      [tum[i], tum[j]] = [tum[j], tum[i]];
    }
    return { mod, hedefSayisi: tokenlar.length, taslar: tum, zor };
  }

  function isimArtikeli(oge) {
    const liste = oge?.cevaplar || (oge?.cevap ? [oge.cevap] : []);
    for (const c of liste) {
      const m = String(c).trim().match(/^(der|die|das)\s+([A-ZÄÖÜ][\p{L}'-]*)(?:\s*\(.*\))?$/u);
      if (m) return { artikel: m[1], isim: m[2] };
    }
    return null;
  }

  function artikelEkleMetin(mevcut, artikel) {
    const s = String(mevcut || '').trimStart();
    if (!s) return `${artikel} `;
    if (/^(?:der|die|das)(?:\s+|$)/i.test(s)) {
      const kalan = s.replace(/^(?:der|die|das)\s*/i, '');
      return kalan ? `${artikel} ${kalan}` : `${artikel} `;
    }
    return `${artikel} ${s}`;
  }

  function artikelHatasiMi(girdi, hedef, karsilastirFn) {
    if (typeof karsilastirFn !== 'function') return null;
    const hm = String(hedef || '').trim().match(/^(der|die|das)\s+(.+)$/i);
    if (!hm) return null;
    const artH = hm[1].toLowerCase(), isimH = hm[2].trim();
    const gTrim = String(girdi || '').trim();
    if (!gTrim) return null;
    const gm = gTrim.match(/^(der|die|das)\s+(.+)$/i);
    const kabul = k => k === 'dogru' || k === 'harf' || k === 'umlaut' || k === 'yazim';
    if (gm) {
      const artG = gm[1].toLowerCase(), isimG = gm[2].trim();
      if (artG !== artH && kabul(karsilastirFn(isimG, isimH))) {
        return { tur: 'yanlis_artikel', beklenen: artH, yazilan: artG };
      }
      return null;
    }
    if (kabul(karsilastirFn(gTrim, isimH))) {
      return { tur: 'eksik_artikel', beklenen: artH, yazilan: '' };
    }
    return null;
  }

  function ipucuMetni(oge, seviye = 1) {
    const hedef = kanonikCevap(oge);
    if (!hedef) return '';
    const sev = seviye >= 2 ? 2 : 1;
    const art = hedef.match(/^(der|die|das)\s+([^\s]+)$/i);
    if (art) {
      const kelime = art[2];
      const adet = sev === 1 ? 1 : Math.max(2, Math.ceil(kelime.length / 2));
      return `${art[1]} ${kelime.slice(0, adet)}…`;
    }
    const kelimeler = hedef.split(/\s+/).filter(Boolean);
    if (kelimeler.length <= 1) {
      const w = kelimeler[0] || hedef;
      if (sev === 1) return w.slice(0, w.length <= 3 ? 1 : 2) + '…';
      return w.slice(0, Math.max(2, Math.ceil(w.length / 2))) + '…';
    }
    if (sev === 1) {
      const al = kelimeler.length >= 6 ? 2 : 1;
      return kelimeler.slice(0, al).join(' ') + ' …';
    }
    const al = Math.max(1, Math.min(kelimeler.length - 1, Math.ceil(kelimeler.length / 2)));
    return kelimeler.slice(0, al).join(' ') + ' …';
  }

  function ornekCumleIndeksiKur(uniteler) {
    const dizin = new Map();
    const gorulenCumle = new Set();
    for (const u of uniteler || []) {
      const uniteNo = u.no || 0;
      for (const k of u.kartlar || []) {
        if (k.tur !== 'kalip' && k.tur !== 'kural') continue;
        for (const oge of k.ogeler || []) {
          const ham = oge.cevaplar?.[0] || oge.cevap || '';
          if (!ham || ham.includes(' / ') || /…|\.\.\./.test(ham)) continue;
          const cumle = metinTemizle(ham);
          const tok = tokenlaraBol(cumle);
          if (tok.length < 3 || tok.length > 13) continue;
          const anahtarCumle = cumle.toLowerCase();
          if (gorulenCumle.has(anahtarCumle)) continue;
          gorulenCumle.add(anahtarCumle);
          const anlam = oge.tip === 'cift' && oge.soru ? oge.soru : '';
          const kayit = { cumle, anlam, uniteNo, uzunluk: tok.length };
          const eklenen = new Set();
          for (const w of tok) {
            const lw = w.toLowerCase();
            if (lw.length < 2 || eklenen.has(lw)) continue;
            eklenen.add(lw);
            if (!dizin.has(lw)) dizin.set(lw, []);
            dizin.get(lw).push(kayit);
          }
        }
      }
    }
    ornekDizini = dizin;
    return dizin;
  }

  function cekirdekKelimeCikar(oge) {
    const ham = oge?.cevaplar?.[0] || oge?.cevap || '';
    let s = metinTemizle(ham);
    s = s.replace(/^(?:der|die|das|ein|eine|sich)\s+/i, '');
    const parca = tokenlaraBol(s);
    if (!parca.length) return '';
    // Çok kelimeli kelime kartında ana isim/fiil yerine en belirgin uzun kelimeyi seç
    return parca.slice().sort((a, b) => b.length - a.length)[0];
  }

  function ornekCumleBul(kart, oge) {
    if (!kart || kart.tur !== 'kelime' || !oge || !ornekDizini.size) return null;
    const kelime = cekirdekKelimeCikar(oge);
    if (!kelime || kelime.length < 2) return null;
    const adaylar = ornekDizini.get(kelime.toLowerCase());
    if (!adaylar?.length) return null;
    const hedefTemiz = metinTemizle(oge.cevap).toLowerCase();
    const uNo = kart.unite?.no || 0;
    const suz = adaylar.filter(a => a.cumle.toLowerCase() !== hedefTemiz);
    if (!suz.length) return null;
    const skor = a => {
      let s = 0;
      if (uNo && a.uniteNo === uNo) s -= 100;
      else if (uNo && a.uniteNo > 0 && a.uniteNo < uNo) s -= 40;
      if (!a.anlam) s += 15;
      s += Math.abs(a.uzunluk - 6);
      return s;
    };
    const enIyi = suz.slice().sort((a, b) => skor(a) - skor(b))[0];
    return enIyi ? { cumle: enIyi.cumle, anlam: enIyi.anlam, kelime } : null;
  }

  function sesleYazmaDestegi() {
    return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  return {
    GIRIS_MODU_ANAHTAR,
    girisModuOku,
    girisModuYaz,
    zorlukKademesi,
    tasUygunMu,
    karttaTasAcikMi,
    taslariUret,
    isimArtikeli,
    artikelEkleMetin,
    artikelHatasiMi,
    ipucuMetni,
    ornekCumleIndeksiKur,
    ornekCumleBul,
    sesleYazmaDestegi,
  };
})();
