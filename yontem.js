'use strict';

/* Öğrenme yöntemleri motoru (Bugün planı için FSRS dışı ek adımlar + FSRS kişisel ağırlıkları).
   Saf işlevlerdir: DOM'a dokunmaz, D'yi değiştirmez. Planlayıcı (planlayici.js) adımları buradan alır,
   calis.html bunları gösterir.

   Adım türleri:
     ayirt       — Ayırt etme: karıştırılan iki kuralın soruları iç içe, kural adı gizli.
     baglam      — Bağlamda kelime: olgun kelime, örnek cümlede doğru çekimiyle yazılır.
     hiz         — Hızlı tur: iyi bilinen temel kartlar, hedef süreyle (otomatikleşme).
     ontahmin    — Ön tahmin: yeni kural tanıtılmadan önce bir soru tahmin edilir.
     dinle_anla  — Dinleyip anlama: Almanca cümle dinlenir, dört Türkçe anlamdan doğrusu seçilir.
     durum       — Durum görevi: ünitenin kalıplarıyla 2–4 cümlelik kısa üretim (isteğe bağlı YZ geri bildirimi). */
globalThis.yontemMotoru = (() => {
  const ORTAK = globalThis.ortak || (typeof require === 'function' ? require('./ortak.js') : null);
  const GUN_MS = 86400000;

  // Türk öğrencilerin en sık karıştırdığı kural çiftleri (kural başlıklarına göre).
  const AYIRT_CIFTLERI = [
    { a: /^haben mı sein mı/, b: /^Perfekt — Karışık/, etiket: 'Yardımcı fiil haben mi, sein mi?' },
    { a: /^Wo\? ya da Wohin/, b: /^zu \/ nach \/ in — Doğru edatı/, etiket: 'Konum (Dativ) mu, yön (Akkusativ) mü?' },
    { a: /^Uygun Dativ zamirini/, b: /^Akkusativ şahıs zamiri/, etiket: 'mir/dir (Dativ) mı, mich/dich (Akkusativ) mı?' },
    { a: /^Cümleyi Perfekt’e çevir$/, b: /^Cümleyi Präteritum’a çevir/, etiket: 'Perfekt mi, Präteritum mu?' },
    { a: /^Wechselpräposition \+ Akk veya Dat/, b: /^Dativ edatları/, etiket: 'Hâl yer/yöne göre mi değişir, hep Dativ mi?' },
    { a: /^Akkusativ edatları/, b: /^Dativ edatları/, etiket: 'Edat Akkusativ mi ister, Dativ mi?' },
    { a: /^Akkusativ — “Ich nehme/, b: /^Dativ — “mit \/ bei/, etiket: 'ein- + sıfat: Akkusativ mi, Dativ mi?' },
    { a: /^Doğru ekle tamamla \(-e veya -en\)/, b: /^Doğru ekle tamamla — ein/, etiket: 'Belirli artikelden sonra mı, ein-’den sonra mı?' },
    { a: /^Artikelsiz sıfat/, b: /^Doğru ekle tamamla — ein/, etiket: 'Artikelsiz mi, ein- ile mi?' },
    { a: /^Refleksif zamir yerleştir/, b: /^Dativ şahıs zamiri/, etiket: 'sich mi, ihm/ihr mi?' },
    { a: /^denn \/ deshalb \/ trotzdem/, b: /^weil yan cümlesi/, etiket: 'Fiil ikinci sırada mı, sonda mı?' },
    { a: /^obwohl veya trotzdem/, b: /^falls — olası koşul/, etiket: 'Karşıtlık mı, koşul mu?' },
    { a: /^um … zu \+ Inf/, b: /^damit cümlesi/, etiket: 'Özne aynı mı (um … zu), farklı mı (damit)?' },
    { a: /^ohne zu \/ ohne dass/, b: /^statt zu/, etiket: 'Yapmadan mı, yapmak yerine mi?' },
    { a: /^Nominatif relatif/, b: /^Akkusativ relatif/, etiket: 'Relatif zamir özne mi, nesne mi?' },
    { a: /^Dativ relatif/, b: /^Genitiv relatif/, etiket: 'dem/denen mi, dessen/deren mi?' },
    { a: /^Aktif → Passiv \(Präsens\)/, b: /^Zustandspassiv/, etiket: 'İşlem mi (werden), sonuç durumu mu (sein)?' },
    { a: /^Plusquamperfekt formu/, b: /^Konjunktiv II Vergangenheit/, etiket: 'Gerçekten oldu mu (hatte), olmadı mı (hätte)?' },
    { a: /^İrreal şart cümlesi/, b: /^Konjunktiv II Vergangenheit/, etiket: 'Şimdiki gerçek dışı mı, geçmişteki mi?' },
    { a: /^von \+ Dat veya durch/, b: /^Genitiv-edatı kullan/, etiket: 'von/durch mu, wegen/trotz mu?' },
    { a: /^Partizip I üret/, b: /^Partizip II \+ sıfat/, etiket: 'Süren iş (-end) mi, bitmiş iş (Partizip II) mi?' },
    { a: /^nicht … sondern — düzelt/, b: /^zwar … aber/, etiket: 'Düzeltme mi (sondern), karşı çıkma mı (aber)?' },
    { a: /^Direkte → Indirekte/, b: /^Çoğul → Konjunktiv II yedek/, etiket: 'Konjunktiv I mi, Konjunktiv II yedeği mi?' },
    { a: /^İşlem mi durum mu/, b: /^Edilgen alternatif/, etiket: 'werden/sein mi, sich lassen / sein zu mu?' },
    { a: /^Modal fiille tahmin — şimdiki/, b: /^Modal fiille tahmin — geçmiş/, etiket: 'Şimdiye mi, geçmişe mi dair tahmin?' },
    { a: /^nicht mi, kein mi\?/, b: /^Çoğul üret/, etiket: 'İsim mi (kein), fiil/sıfat/belirli artikel mi (nicht)?' },
    { a: /^wissen mi, kennen mi\?/, b: /^Dativ şahıs zamiri/, etiket: 'Bilgi/olgu mu (wissen), kişi/yer tanımak mı (kennen)?' },
    { a: /^als mı, wenn mi, wann mı\?/, b: /^Dolaylı W-sorusu/, etiket: 'Geçmiş tek sefer (als), koşul/tekrar (wenn) mı, soru (wann) mı?' },
    { a: /^liegen\/legen ve stehen\/stellen/, b: /^Cümleyi tamamla — “Wo\?” veya “Wohin\?”/, etiket: 'Duruş mu (liegen/stehen + Dat), koyuş mu (legen/stellen + Akk)?' },
    { a: /^obwohl veya trotzdem/, b: /^trotzdem ile karşıt cümle kur/, etiket: 'obwohl (fiil sonda) mı, trotzdem (fiil 2. sırada) mı?' },
    { a: /^Wechselpräposition \+ Akk veya Dat/, b: /^stellen \/ legen \/ hängen \/ setzen/, etiket: 'Alan içi hareket (Wo? Dat) mi, hedefe geçiş (Wohin? Akk) mi?' },
  ];
  const KARMA_BASLIK = /Karma|Sentez|Bütünle|Hata Filtresi|Hata Düzeltme|Final|Tuzak|sık hata|Sık Tuzak|hatası/i;

  // ---------------------------------------------------------------- yardımcılar
  function durumAl(D, id) {
    const d = D?.durum;
    if (!d || !id) return null;
    return typeof d.get === 'function' ? (d.get(id) || null) : (d[id] || null);
  }

  function pasifMi(D, kart) {
    return (D?.ayar?.pasif || []).includes(kart?.unite?.id);
  }

  // Gün içinde sabit, günden güne değişen sözde rastgele sayı (testlerde tekrarlanabilir).
  function tohumluRastgele(tohum) {
    let s = (Number(tohum) >>> 0) || 1;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return (s >>> 0) / 4294967296;
    };
  }

  const karistir = (dizi, rnd) => ORTAK.karistir(dizi, rnd);
  const isaretsiz = ORTAK.isaretsiz;
  const sozcukler = s => isaretsiz(s).replace(/[^\p{L}\s'-]/gu, ' ').split(/\s+/).filter(Boolean);
  const temizMetin = s => String(s || '').replace(/\([^()]*\)/g, ' ').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

  function ogeSonGorulme(st, ogeId) {
    const t = st?.ogeSon?.[ogeId];
    return Number.isFinite(Number(t)) ? Number(t) : (typeof t === 'string' ? Date.parse(t) || 0 : 0);
  }

  // ---------------------------------------------------------------- Ek pratik dinlenmesi
  // Ek pratik cevapları FSRS'e yazılmaz; hangi sorunun ne zaman bilindiği D.ekPratikSon'da tutulur:
  // "kartId#ogeId" → { t: ms, n: üst üste doğru, g: dinlenme günü }. Doğru bilinen soru giderek uzayan
  // sürelerle dinlenir; yanlış bilinen dinlenmez.
  const EK_DINLENME_GUN = [3, 7, 14, 30];
  function ekPratikKaydi(onceki, sonuc, simdi = Date.now()) {
    const n = Number(onceki?.n) || 0;
    if (sonuc === 'biliyorum') return { t: simdi, n: EK_DINLENME_GUN.length, g: 30 };
    if (sonuc === 'dogru') return { t: simdi, n: n + 1, g: EK_DINLENME_GUN[Math.min(n, EK_DINLENME_GUN.length - 1)] };
    if (sonuc === 'yardimli') return { t: simdi, n, g: 1 };
    return { t: simdi, n: 0, g: 0 };
  }
  // azamiGun(kartId) verilirse o kartın dinlenmesi bu süreyi aşmaz.
  function ekDinlenenler(D, simdi = Date.now(), azamiGun = null) {
    const kume = new Set();
    for (const [anahtar, v] of Object.entries(D?.ekPratikSon || {})) {
      const gun = Math.min(Number(v?.g) || 0, azamiGun ? azamiGun(anahtar.slice(0, anahtar.lastIndexOf('#'))) : Infinity);
      // Yarım gün pay: akşam çalışılan soru, süresi dolduğu gün sabah da gelebilsin.
      if (gun > 0 && simdi - Number(v.t) < (gun - 0.5) * GUN_MS) kume.add(anahtar);
    }
    return kume;
  }

  // ---------------------------------------------------------------- 1) Ayırt etme
  function kuralKartlari(D) {
    return (D?.sira || []).filter(k => k?.tur === 'kural' && (k.ogeler || []).length >= 2 && !pasifMi(D, k));
  }

  function ayirtCiftleriBul(D) {
    const kurallar = kuralKartlari(D).filter(k => durumAl(D, k.id));
    const ciftler = [];
    const gorulen = new Set();
    for (const tanim of AYIRT_CIFTLERI) {
      const a = kurallar.find(k => tanim.a.test(k.baslik || ''));
      const b = kurallar.find(k => tanim.b.test(k.baslik || ''));
      if (!a || !b || a.id === b.id) continue;
      const anahtar = [a.id, b.id].sort().join('|');
      if (gorulen.has(anahtar)) continue;
      gorulen.add(anahtar);
      ciftler.push({ a, b, etiket: tanim.etiket, kaynak: 'liste' });
    }
    // Yedek: aynı ünitede çalışılmış iki ayrı (karma olmayan) kural.
    const uniteGrup = new Map();
    for (const k of kurallar) {
      if (KARMA_BASLIK.test(k.baslik || '')) continue;
      const u = k.unite?.id;
      if (!uniteGrup.has(u)) uniteGrup.set(u, []);
      uniteGrup.get(u).push(k);
    }
    for (const grup of uniteGrup.values()) {
      for (let i = 0; i + 1 < grup.length; i++) {
        const a = grup[i], b = grup[i + 1];
        const anahtar = [a.id, b.id].sort().join('|');
        if (gorulen.has(anahtar)) continue;
        gorulen.add(anahtar);
        ciftler.push({ a, b, etiket: 'Hangi kural gerekiyor?', kaynak: 'unite' });
      }
    }
    return ciftler;
  }

  function enEskiOgeler(D, kart, adet, dinlenen = null) {
    const st = durumAl(D, kart.id);
    if (st?.kapali) return [];
    const bilinen = D?.ogeBilinen?.get?.(kart.id);
    return (kart.ogeler || [])
      .filter(o => !bilinen?.has?.(o.id) && !dinlenen?.has?.(`${kart.id}#${o.id}`))
      .map((o, i) => ({ o, t: ogeSonGorulme(st, o.id), i }))
      .sort((x, y) => (x.t - y.t) || (x.i - y.i))
      .slice(0, adet)
      .map(x => x.o);
  }

  function ayirtAdimlariSec({ D, adet = 4, gun = 0, haricKartIds = null, simdi = Date.now() } = {}) {
    const dinlenen = ekDinlenenler(D, simdi);
    const ciftler = ayirtCiftleriBul(D)
      .filter(c => !haricKartIds?.has?.(c.a.id) && !haricKartIds?.has?.(c.b.id))
      .filter(c => enEskiOgeler(D, c.a, 1, dinlenen).length && enEskiOgeler(D, c.b, 1, dinlenen).length);
    if (!ciftler.length) return [];
    // Listedeki öncelikli çiftler önce; içlerinde en uzun süredir birlikte görülmeyen.
    const sonGorulme = c => Math.max(Number(durumAl(D, c.a.id)?.son) || 0, Number(durumAl(D, c.b.id)?.son) || 0);
    const sirali = [...ciftler].sort((x, y) => {
      if (x.kaynak !== y.kaynak) return x.kaynak === 'liste' ? -1 : 1;
      return sonGorulme(x) - sonGorulme(y);
    });
    // Aynı çift her gün gelmesin: öncelikli ilk üç çift arasında gün sırasıyla dön.
    const havuz = sirali.slice(0, Math.min(3, sirali.length));
    const cift = havuz[Math.abs(Number(gun) || 0) % havuz.length];
    const yari = Math.max(1, Math.floor(adet / 2));
    const aOgeler = enEskiOgeler(D, cift.a, yari, dinlenen);
    const bOgeler = enEskiOgeler(D, cift.b, adet - yari, dinlenen);
    if (!aOgeler.length || !bOgeler.length) return [];
    const rnd = tohumluRastgele((Number(gun) || 1) * 7919 + aOgeler.length);
    const karisik = karistir([
      ...aOgeler.map(oge => ({ kart: cift.a, oge })),
      ...bOgeler.map(oge => ({ kart: cift.b, oge })),
    ], rnd);
    return karisik.map(({ kart, oge }) => ({
      id: `ayirt:${kart.id}#${oge.id}`,
      kart,
      oge,
      ogeId: oge.id,
      adimTuru: 'ayirt',
      ekPratik: true,
      fsrsKayit: false,
      kuralGizle: true,
      etiket: 'Ayırt etme',
      talimat: `${cift.etiket} Kuralın adı gizli: hangisinin gerektiğine sen karar ver.`,
      ciftEtiket: cift.etiket,
    }));
  }

  // ---------------------------------------------------------------- 2) Bağlamda kelime
  // Çekim eki alabilen gövde. İsimde yalnız çoğul/hâl ekleri sayılır: Arbeit → Arbeiten evet, arbeiten hayır.
  const ISIM_EKI = /^(?:e|en|n|er|ern|s|es|nen)$/;
  const FIIL_SIFAT_EKI = /^(?:e|n|en|er|es|em|st|t|est|et|te|ten|test|tet|ete|eten|etest|etet)$/;
  function kelimeGovdesi(kelime) {
    const isim = /^\p{Lu}/u.test(kelime);
    const lw = kelime.toLowerCase();
    const govde = isim ? lw : lw.replace(/(?:en|(?<=[lr])n)$/, '');
    return govde.length >= 3 ? { govde, ek: isim ? ISIM_EKI : FIIL_SIFAT_EKI, isim } : null;
  }

  // Cümlede kelimenin (çekimli) biçimini bulur: { bas, son, bicim }.
  function cumledeBicimBul(cumle, kelime) {
    const metin = String(cumle || '');
    const lw = String(kelime || '').toLowerCase();
    if (!metin || lw.length < 2) return null;
    const g = kelimeGovdesi(String(kelime));
    const re = /[\p{L}]+(?:-[\p{L}]+)*/gu;
    let m;
    let aday = null;
    while ((m = re.exec(metin))) {
      const p = m[0].toLowerCase();
      const tam = p === lw;
      const buyuk = /^\p{Lu}/u.test(m[0]);
      // İsim her yerde büyük yazılır; küçük harfli kelime yalnız cümle başında büyük olabilir.
      if (g && (g.isim ? !buyuk : buyuk && !/(?:^|[.!?:–—„“"]\s*)$/.test(metin.slice(0, m.index)))) continue;
      const kok = g && p.startsWith(g.govde) && g.ek.test(p.slice(g.govde.length));
      if (tam || kok) {
        aday = { bas: m.index, son: m.index + m[0].length, bicim: m[0] };
        if (tam) break;
      }
    }
    return aday;
  }

  function baglamOgesiYap({ kart, oge, ornek, kelime, ayristir }) {
    if (!kart || !oge || !ornek?.cumle || typeof ayristir !== 'function') return null;
    const cumle = String(ornek.cumle).replace(/[{}]/g, '').trim();
    const yer = cumledeBicimBul(cumle, kelime);
    if (!yer) return null;
    const lemma = String(kelime || '').trim();
    const anlamTr = temizMetin(oge.soru).replace(/[()]/g, '');
    // Biçim lemmadan farklıysa ipucu lemma (çekimi sınar); aynıysa ipucu Türkçe anlam (kelimeyi sınar).
    const ipucu = (yer.bicim.toLowerCase() !== lemma.toLowerCase() ? lemma : anlamTr).replace(/[()]/g, '').trim();
    if (!ipucu) return null;
    const govde = `${cumle.slice(0, yer.bas)}{${yer.bicim}}${cumle.slice(yer.son)} (${ipucu})`;
    let b;
    try { b = ayristir(govde); } catch { return null; }
    if (!b?.tamlar?.length) return null;
    return {
      ...b,
      id: `baglam:${oge.id}`,
      tip: 'bosluk',
      cevap: b.tamlar[0],
      cevaplar: b.tamlar,
      not: oge.not || '',
      anlam: String(ornek.anlam || '').trim(),
      hedefBicim: yer.bicim,
      lemma,
    };
  }

  function baglamAdimlariSec({ D, adet = 3, ornekBul, ayristir, simdi = Date.now(), haricKartIds = null } = {}) {
    if (typeof ornekBul !== 'function' || typeof ayristir !== 'function') return [];
    const dinlenen = ekDinlenenler(D, simdi);
    const adaylar = [];
    for (const k of D?.sira || []) {
      if (k?.tur !== 'kelime' || pasifMi(D, k) || haricKartIds?.has?.(k.id)) continue;
      const st = durumAl(D, k.id);
      if (!st || st.kapali || !(Number(st.S) >= 7) || dinlenen.has(`${k.id}#${k.ogeler?.[0]?.id}`)) continue;
      adaylar.push({ k, st });
    }
    // En uzun süredir görülmeyen olgun kelimeler önce (bağlam tekrarı unutulmaya yakın olana).
    adaylar.sort((x, y) => (Number(x.st.son) || 0) - (Number(y.st.son) || 0));
    const sonuc = [];
    for (const { k } of adaylar) {
      if (sonuc.length >= adet) break;
      const oge = k.ogeler?.[0];
      if (!oge) continue;
      let ornek = null;
      try { ornek = ornekBul(k, oge); } catch { ornek = null; }
      if (!ornek?.cumle) continue;
      const sanal = baglamOgesiYap({ kart: k, oge, ornek, kelime: ornek.kelime || '', ayristir });
      if (!sanal) continue;
      sonuc.push({
        id: `baglam:${k.id}`,
        kart: k,
        oge: sanal,
        ogeId: sanal.id,
        sanalOge: sanal,
        adimTuru: 'baglam',
        ekPratik: true,
        fsrsKayit: false,
        etiket: 'Bağlamda kelime',
        talimat: `Boşluğa kelimenin bu cümleye uyan biçimini yaz.${sanal.anlam ? ` Anlamı: ${sanal.anlam}` : ''}`,
      });
    }
    return sonuc;
  }

  // ---------------------------------------------------------------- 3) Hız / akıcılık
  function hizHedefMs(cevap) {
    const n = [...String(cevap || '')].length;
    return Math.round(2500 + 300 * Math.min(60, n));
  }

  // Doğru ve yardımsız cevapta süreye göre puan önerisi.
  function hizPuanOnerisi({ kod, ms, cevap, yardimsiz = true, mevcutOneri = 3 } = {}) {
    const hedefMs = hizHedefMs(cevap);
    const sure = Number(ms);
    if (kod !== 'dogru' || !yardimsiz || !Number.isFinite(sure) || sure <= 0) {
      return { oneri: mevcutOneri, durum: null, hedefMs };
    }
    if (sure <= hedefMs * 0.6) return { oneri: 4, durum: 'hizli', hedefMs };
    if (sure > hedefMs * 1.6) return { oneri: Math.min(3, mevcutOneri), durum: 'yavas', hedefMs };
    return { oneri: mevcutOneri, durum: 'normal', hedefMs };
  }

  function hizAdimlariSec({ D, adet = 5, gun = 0, haricKartIds = null, simdi = Date.now() } = {}) {
    const dinlenen = ekDinlenenler(D, simdi);
    const adaylar = [];
    for (const k of D?.sira || []) {
      if (!k || !['kelime', 'kalip'].includes(k.tur) || pasifMi(D, k) || haricKartIds?.has?.(k.id)) continue;
      if (!Number.isInteger(k.unite?.no)) continue;
      const st = durumAl(D, k.id);
      if (!st || st.kapali || !(Number(st.S) >= 14) || (Number(st.tekrar) || 0) < 2 || Number(st.sonPuan) === 1) continue;
      const oge = k.ogeler?.[0];
      if (!oge?.cevap || oge.tip === 'tanima' || dinlenen.has(`${k.id}#${oge.id}`)) continue;
      adaylar.push({ k, oge, no: k.unite.no, uzunluk: [...String(oge.cevap)].length });
    }
    // Temel üniteler (sıklık vekili) ve kısa cevaplar önce; aynı güne aynı set gelmesin diye döndürülür.
    adaylar.sort((x, y) => (x.no - y.no) || (x.uzunluk - y.uzunluk));
    const havuz = adaylar.slice(0, Math.max(adet * 6, 30));
    const rnd = tohumluRastgele((Number(gun) || 1) * 104729 + havuz.length);
    return karistir(havuz, rnd).slice(0, adet).map(({ k, oge }) => ({
      id: `hiz:${k.id}`,
      kart: k,
      oge,
      ogeId: oge.id,
      adimTuru: 'hiz',
      ekPratik: true,
      fsrsKayit: false,
      hedefMs: hizHedefMs(oge.cevap),
      etiket: 'Hızlı tur',
      talimat: `İyi bildiğin bir kart: düşünmeden, hızlıca yaz (hedef ~${Math.round(hizHedefMs(oge.cevap) / 1000)} sn).`,
    }));
  }

  // ---------------------------------------------------------------- 4) Ön tahmin (pretest)
  function onTahminOgesiSec(kart, haricOgeId = null) {
    const ogeler = (kart?.ogeler || []).filter(o => o && String(o.id) !== String(haricOgeId));
    if (ogeler.length < 2) return null;
    // Tanıtım örnekleri baştan alındığı için sondaki öğe seçilir.
    return ogeler[ogeler.length - 1];
  }

  function onTahminAdimi(kart, yeniOge) {
    if (kart?.tur !== 'kural') return null;
    const oge = onTahminOgesiSec(kart, yeniOge?.id);
    if (!oge) return null;
    return {
      id: `ontahmin:${kart.id}#${oge.id}`,
      kart,
      oge,
      ogeId: oge.id,
      adimTuru: 'ontahmin',
      ekPratik: true,
      fsrsKayit: false,
      etiket: 'Ön tahmin',
      talimat: 'Bu kuralı henüz öğrenmedin: bir tahmin yap. Yanlış olması sorun değil; birazdan kural anlatılacak ve tahmin etmek öğrendiğini daha kalıcı yapar.',
    };
  }

  // ---------------------------------------------------------------- 5) Dinleyip anlama
  // Dinleme kaynakları: kalıp kartlarının tamamı ve kural havuzlarındaki Türkçe → Almanca tam cümleler.
  // Söz dizimi anlamı değiştirmez: „Ich fahre morgen nach Berlin" = „Morgen fahre ich nach Berlin".
  const cumleAnahtari = s => sozcukler(temizMetin(s)).sort().join(' ');

  const dinlemeOnbellek = new WeakMap();
  function dinlemeKaynagiBul(kart, oge) {
    if (!dinlemeOnbellek.has(oge)) dinlemeOnbellek.set(oge, dinlemeKaynagiYap(kart, oge));
    return dinlemeOnbellek.get(oge);
  }

  function dinlemeKaynagiYap(kart, oge) {
    const kural = kart?.tur === 'kural';
    let soru = String(oge?.soru || '');
    if (kural) {
      if (oge?.tip !== 'cift' || globalThis.calismaYardim?.kuralOgeTuru?.(oge, kart) !== 'cevir') return null;
      soru = soru.replace(/^Türkçedeki cümleyi[^:]*:\s*/, '');
    }
    // Birden çok kabul edilen cevap varsa ilki dinletilir; hepsi çeldirici elemede kullanılır.
    const kabul = oge?.cevaplar?.length ? oge.cevaplar : [oge?.cevap];
    const de = temizMetin(kabul[0]);
    const tr = temizMetin(soru).replace(/\s+([.,!?])/g, '$1');
    if (!de || !/\p{L}{2}/u.test(tr) || /\.\.\.|…/.test(de + tr)) return null;
    // Diyalog parçaları ve „… yazıyla yaz" gibi yönergeler anlam sorusu olamaz; tek sözcük de cümle değildir.
    if (kural && (/^[—–-]|___|=>|\byaz(?:ınız|ın)?[.:]?$/i.test(tr) || de.split(/\s+/).length < 3 || !/[.!?]$/.test(de))) return null;
    return { kart, oge, de, tr, anahtarlar: new Set(kabul.map(cumleAnahtari)) };
  }

  function dinleAnlaSorusuYap(kaynak, havuz, rnd) {
    if (!kaynak) return null;
    const { de, tr: dogru, anahtarlar } = kaynak;
    const uzunluk = dogru.length;
    const celdiriciler = [];
    const gorulen = new Set([isaretsiz(dogru)]);
    const adaylar = (havuz || [])
      .filter(x => x !== kaynak && ![...x.anahtarlar].some(a => anahtarlar.has(a)))
      .map(x => ({ tr: x.tr, ayniUnite: x.kart.unite?.id === kaynak.kart.unite?.id }))
      .sort((x, y) => (Number(y.ayniUnite) - Number(x.ayniUnite)) || (Math.abs(x.tr.length - uzunluk) - Math.abs(y.tr.length - uzunluk)));
    for (const x of adaylar.slice(0, 12)) {
      const n = isaretsiz(x.tr);
      if (gorulen.has(n)) continue;
      gorulen.add(n);
      celdiriciler.push(x.tr);
    }
    const secilen = karistir(celdiriciler.slice(0, 8), rnd).slice(0, 3);
    if (secilen.length < 3) return null;
    const secenekler = karistir([dogru, ...secilen], rnd);
    return { de, dogru, secenekler, dogruIndeks: secenekler.indexOf(dogru) };
  }

  function dinleAnlaAdimlariSec({ D, adet = 3, gun = 0, haricKartIds = null, simdi = Date.now() } = {}) {
    const dinlenen = ekDinlenenler(D, simdi);
    const calisilan = (D?.sira || []).filter(k => (k?.tur === 'kalip' || k?.tur === 'kural') && !pasifMi(D, k));
    const havuz = [];
    const adaylar = { kalip: [], kural: [] };
    for (const k of calisilan) {
      const kaynaklar = (k.tur === 'kalip' ? (k.ogeler || []).slice(0, 1) : (k.ogeler || [])).map(o => dinlemeKaynagiBul(k, o)).filter(Boolean);
      havuz.push(...kaynaklar);
      if (!durumAl(D, k.id) || haricKartIds?.has?.(k.id)) continue;
      const uygun = new Set(enEskiOgeler(D, k, Infinity, dinlenen));
      adaylar[k.tur].push(...kaynaklar.filter(x => uygun.has(x.oge)));
    }
    const toplam = adaylar.kalip.length + adaylar.kural.length;
    if (!toplam) return [];
    const rnd = tohumluRastgele((Number(gun) || 1) * 15485863 + toplam);
    // Hatırlama olasılığı orta düzeydeki (ne çok yeni ne çok olgun) kartlar önce.
    const uzaklik = x => Math.abs(Math.log((Number(durumAl(D, x.kart.id)?.S) || 0) + 1) - Math.log(15));
    const hazirla = liste => {
      const sirali = karistir(liste, rnd).sort((a, b) => uzaklik(a) - uzaklik(b));
      return karistir(sirali.slice(0, adet * 8), rnd);
    };
    const listeler = [hazirla(adaylar.kalip), hazirla(adaylar.kural)];
    const sonuc = [];
    const uniteler = new Set();
    // Kalıp ve kural cümleleri dönüşümlü gelir; henüz sorulmamış ünite öne alınır.
    for (let sira = 0; sonuc.length < adet && listeler.some(l => l.length); sira++) {
      const liste = listeler[sira % 2];
      if (!liste.length) continue;
      const yeni = liste.findIndex(x => !uniteler.has(x.kart.unite?.id));
      const [kaynak] = liste.splice(Math.max(0, yeni), 1);
      const soru = dinleAnlaSorusuYap(kaynak, havuz, rnd);
      if (!soru) continue;
      const { kart, oge } = kaynak;
      uniteler.add(kart.unite?.id);
      sonuc.push({
        id: kart.tur === 'kural' ? `dinle_anla:${kart.id}#${oge.id}` : `dinle_anla:${kart.id}`,
        kart,
        oge,
        ogeId: oge.id,
        adimTuru: 'dinle_anla',
        ekPratik: true,
        fsrsKayit: false,
        dinleme: true,
        etiket: 'Dinleyip anlama',
        yontemVeri: soru,
      });
    }
    return sonuc;
  }

  // ---------------------------------------------------------------- 6) Durum görevi (rol yapma)
  function durumGoreviHazirla({ D, gun = 0 } = {}) {
    // En son çalışılan ünitenin (en çok çalışılmış kalıbı olan) kalıplarından görev kurulur.
    const uniteSkor = new Map();
    for (const k of D?.sira || []) {
      if (k?.tur !== 'kalip' || pasifMi(D, k) || !Number.isInteger(k.unite?.no)) continue;
      const st = durumAl(D, k.id);
      if (!st) continue;
      const u = k.unite;
      const kayit = uniteSkor.get(u.id) || { u, kaliplar: [], son: 0 };
      kayit.kaliplar.push(k);
      kayit.son = Math.max(kayit.son, Number(st.son) || 0);
      uniteSkor.set(u.id, kayit);
    }
    const uygun = [...uniteSkor.values()].filter(x => x.kaliplar.length >= 3).sort((a, b) => b.son - a.son);
    if (!uygun.length) return null;
    const secim = uygun[Math.abs(Number(gun) || 0) % Math.min(2, uygun.length)];
    const rnd = tohumluRastgele((Number(gun) || 1) * 2654435761 + secim.kaliplar.length);
    const hedefler = karistir(secim.kaliplar, rnd).slice(0, 3).map(k => ({
      kartId: k.id,
      tr: temizMetin(k.ogeler?.[0]?.soru),
      de: temizMetin(k.ogeler?.[0]?.cevap),
    })).filter(h => h.tr && h.de);
    if (hedefler.length < 2) return null;
    const baslik = String(secim.u.baslik || '').replace(/^Ünite\s+\d+\s+—\s+/, '').replace(/\s*\((A1|A2|B1|B2)\)\s*$/, '').trim();
    const seviye = (String(secim.u.baslik || '').match(/\((A1|A2|B1|B2)\)\s*$/) || [])[1]
      || (secim.u.no <= 12 ? 'A1' : secim.u.no <= 24 ? 'A2' : secim.u.no <= 36 ? 'B1' : 'B2');
    return {
      uniteId: secim.u.id,
      baslik,
      seviye,
      senaryo: `Durum: „${baslik}“. Karşındaki kişiyle konuşuyorsun. Aşağıdakileri Almanca söyle ya da yaz (2–4 cümle); kalıpları kendi cümlene uyarlayabilirsin.`,
      hedefler,
      ilkAdim: secim.u.ilkAdim ? { soru: secim.u.ilkAdim.soru, yanit: secim.u.ilkAdim.yanit } : null,
    };
  }

  function durumAdimiSec({ D, gun = 0 } = {}) {
    const gorev = durumGoreviHazirla({ D, gun });
    if (!gorev) return null;
    return {
      id: `durum:${gorev.uniteId}`,
      kart: null,
      oge: null,
      ogeId: null,
      adimTuru: 'durum',
      ekPratik: true,
      fsrsKayit: false,
      uretim: true,
      etiket: 'Durum görevi',
      baslik: `Durum görevi: ${gorev.baslik}`,
      yontemVeri: gorev,
    };
  }

  // Yerel değerlendirme: her hedef kalıbın içerik sözcüklerinin ne kadarı metinde geçiyor.
  const DURAK = new Set(['ich', 'du', 'er', 'sie', 'es', 'wir', 'ihr', 'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'und', 'ist', 'bin', 'sind', 'mit', 'für', 'auf', 'von', 'zum', 'zur', 'nicht', 'mir', 'mich', 'dir', 'dich', 'bitte']);
  function durumMetniDegerlendir(metin, hedefler) {
    const girdiSoz = sozcukler(metin);
    const kume = new Set(girdiSoz);
    const kokler = new Set(girdiSoz.map(w => w.slice(0, 4)));
    const sonuc = (hedefler || []).map(h => {
      const icerik = sozcukler(h.de).filter(w => w.length >= 3 && !DURAK.has(w));
      if (!icerik.length) return { ...h, oran: 0, kullanildi: false };
      const tutan = icerik.filter(w => kume.has(w) || (w.length >= 5 && kokler.has(w.slice(0, 4)))).length;
      const oran = tutan / icerik.length;
      return { ...h, oran, kullanildi: oran >= 0.5 };
    });
    const cumleSayisi = String(metin || '').split(/[.!?]+/).map(s => s.trim()).filter(s => s.split(/\s+/).length >= 2).length;
    return {
      hedefler: sonuc,
      kullanilan: sonuc.filter(x => x.kullanildi).length,
      cumleSayisi,
      sozcukSayisi: girdiSoz.length,
    };
  }

  // ---------------------------------------------------------------- 7) FSRS-6 kişisel ağırlıklar
  const SINIRLAR = [
    [0.001, 100], [0.001, 100], [0.001, 100], [0.001, 100],
    [1, 10], [0.001, 4], [0.001, 4], [0.001, 0.75], [0, 4.5], [0, 0.8], [0.001, 3.5],
    [0.001, 5], [0.001, 0.25], [0.001, 0.9], [0, 4], [0, 1], [1, 6], [0, 2], [0, 2], [0, 0.8], [0.1, 0.8],
  ];
  const AYARLANAN = [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16];

  function agirlikGecerliMi(w) {
    return Array.isArray(w) && w.length === 21 && w.every((x, i) => typeof x === 'number' && Number.isFinite(x) && x >= SINIRLAR[i][0] && x <= SINIRLAR[i][1]);
  }

  // calis.html'deki FSRS-6 ile aynı formüller, ortak.js üzerinden ağırlık parametreli.
  function fsrsYap(w) {
    const f = ORTAK.fsrsFormul(w);
    return { adim: f.adim, R: f.R };
  }

  // Kayıtları kart başına { g, gecen } dizilerine çevirir (uygulamanın kayitUygula sırasıyla aynı).
  function tekrarDizileri(kayitlar, gunNoFn, kartVarMi = null) {
    const sirali = (kayitlar || [])
      .filter(l => l && l.r >= 1 && l.r <= 4 && l.ok !== 'oge_biliyorum' && Number.isFinite(Date.parse(l.t)) && (!kartVarMi || kartVarMi(l.c)))
      .slice()
      .sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
    const diziler = new Map();
    const kesik = new Set();
    for (const l of sirali) {
      if (kesik.has(l.c)) continue;
      // "Zaten biliyorum" durumu elle 365 güne çeker; sonrası FSRS'in kendi seyri değildir.
      if (l.ok === 'biliyorum') { kesik.add(l.c); continue; }
      const gun = gunNoFn(Date.parse(l.t));
      if (!diziler.has(l.c)) diziler.set(l.c, { kartId: l.c, olaylar: [], sonGun: gun });
      const d = diziler.get(l.c);
      d.olaylar.push({ g: l.r, gecen: d.olaylar.length ? Math.max(0, gun - d.sonGun) : 0 });
      d.sonGun = gun;
    }
    return [...diziler.values()].filter(d => d.olaylar.length >= 2);
  }

  function kayipHesapla(w, diziler) {
    const f = fsrsYap(w);
    let ll = 0, n = 0;
    for (const d of diziler) {
      let st = null;
      for (const o of d.olaylar) {
        if (st && o.gecen >= 1) {
          const r = Math.min(0.9999, Math.max(0.0001, f.R(o.gecen, st.S)));
          const y = o.g > 1 ? 1 : 0;
          ll += -(y * Math.log(r) + (1 - y) * Math.log(1 - r));
          n++;
        }
        st = f.adim(st, o.g, st ? o.gecen : 0);
      }
    }
    return { kayip: n ? ll / n : null, n };
  }

  // Dizileri hızlı kayıp hesabı için düz dizilere çevirir (optimizasyonda yüzlerce kez okunur).
  function paketle(diziler) {
    let m = 0;
    for (const d of diziler) m += d.olaylar.length;
    const g = new Uint8Array(m), gecen = new Float64Array(m), ilk = new Uint8Array(m);
    let i = 0;
    for (const d of diziler) {
      d.olaylar.forEach((o, j) => { g[i] = o.g; gecen[i] = o.gecen; ilk[i] = j === 0 ? 1 : 0; i++; });
    }
    return { g, gecen, ilk, m };
  }

  // kayipHesapla ile aynı sonucu verir (aynı formüller, aynı işlem sırası); sabitler bir kez hesaplanır.
  function hizliKayip(w, p) {
    const DECAY = -w[20], FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
    const hamD = [0, 1, 2, 3, 4].map(g => w[4] - Math.exp(w[5] * (g - 1)) + 1);
    const ilkD = hamD.map(x => Math.min(10, Math.max(1, x)));
    const kisaCarpan = [0, 1, 2, 3, 4].map(g => Math.exp(w[17] * (g - 3 + w[18])));
    const e8 = Math.exp(w[8]), unutBolen = Math.exp(w[17] * w[18]), d4 = hamD[4];
    const { g: G, gecen: T, ilk: ILK, m } = p;
    let ll = 0, n = 0, S = 0, D = 0;
    for (let i = 0; i < m; i++) {
      const g = G[i];
      if (ILK[i]) { S = Math.max(w[g - 1], 0.001); D = ilkD[g]; continue; }
      const t = T[i];
      if (t < 1) {
        let inc = kisaCarpan[g] * Math.pow(S, -w[19]);
        if (g >= 2) inc = Math.max(inc, 1);
        S = Math.max(S * inc, 0.001);
      } else {
        const rHam = Math.pow(1 + FACTOR * t / S, DECAY);
        const r = Math.min(0.9999, Math.max(0.0001, rHam));
        ll += g > 1 ? -Math.log(r) : -Math.log(1 - r);
        n++;
        if (g === 1) {
          S = Math.max(Math.min(w[11] * Math.pow(D, -w[12]) * (Math.pow(S + 1, w[13]) - 1) * Math.exp((1 - rHam) * w[14]), S / unutBolen), 0.001);
        } else {
          S = S * (1 + e8 * (11 - D) * Math.pow(S, -w[9]) * (Math.exp((1 - rHam) * w[10]) - 1) * (g === 2 ? w[15] : 1) * (g === 4 ? w[16] : 1));
        }
      }
      const d2 = D + (-w[6] * (g - 3)) * (10 - D) / 9;
      D = Math.min(10, Math.max(1, w[7] * d4 + (1 - w[7]) * d2));
    }
    return { kayip: n ? ll / n : null, n };
  }

  // Kartlar kimliğin FNV özetine göre katlara ayrılır; aynı kartın tüm tekrarları aynı kattadır.
  function katNo(kartId, katSayisi) {
    let h = 2166136261;
    for (const ch of String(kartId)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return h % katSayisi;
  }

  // Koordinat inişi: her ağırlığı sırayla çarpanlarla dener, eğitim kaybını düşüreni tutar.
  function agirlikUydur(w, paket, turSayisi) {
    let enIyi = [...w];
    let enIyiKayip = hizliKayip(enIyi, paket).kayip;
    if (enIyiKayip === null) return enIyi;
    let carpanlar = [0.6, 0.8, 1.25, 1.6];
    for (let tur = 0; tur < turSayisi; tur++) {
      for (const i of AYARLANAN) {
        for (const c of carpanlar) {
          const aday = [...enIyi];
          const [alt, ust] = SINIRLAR[i];
          aday[i] = Math.min(ust, Math.max(alt, (aday[i] === 0 ? 0.05 : aday[i]) * c));
          if (aday[i] === enIyi[i]) continue;
          if (!(aday[0] <= aday[1] && aday[1] <= aday[2] && aday[2] <= aday[3])) continue;
          const k = hizliKayip(aday, paket).kayip;
          if (k !== null && k < enIyiKayip - 1e-6) { enIyi = aday; enIyiKayip = k; }
        }
      }
      carpanlar = carpanlar.map(c => 1 + (c - 1) / 2);
    }
    return enIyi.map(x => Math.round(x * 10000) / 10000);
  }

  // FSRS ağırlıklarını kişisel kayıtlara uydurur.
  // Karar k katlı çapraz doğrulamayla verilir: her kat, kendisi hariç kartlarla uydurulan ağırlıklarla
  // tahmin edilir; böylece her gözlem bir kez "görülmemiş veri" olur ve karar tek bir %20'lik bölümün
  // şansına kalmaz. Önerilen ağırlıklar ise tüm kayıtlarla uydurulur.
  // Üreteç: her ağırlık uydurmasından önce { adim, toplam } verir; böylece arayüz hesap sürerken
  // donmadan ilerleme gösterebilir (fsrsOptimizeEtAsenkron). Dönüş değeri sonuç nesnesidir.
  function* fsrsOptimizeSureci({ kayitlar, w, gunNoFn, kartVarMi = null, enAzGozlem = 1000, turSayisi = 4, katSayisi = 5 } = {}) {
    if (!agirlikGecerliMi(w)) return { ok: false, neden: 'Başlangıç ağırlıkları geçersiz.' };
    const diziler = tekrarDizileri(kayitlar, gunNoFn, kartVarMi);
    const tum = paketle(diziler);
    const tumOnce = hizliKayip(w, tum);
    if (tumOnce.n < enAzGozlem) {
      return { ok: false, gozlem: tumOnce.n, enAzGozlem, neden: `Kişisel ayar için en az ${enAzGozlem} çok günlü tekrar gerekir (şu an ${tumOnce.n}).` };
    }
    const katlar = Array.from({ length: katSayisi }, () => ({ egitim: [], test: [] }));
    for (const d of diziler) {
      const k = katNo(d.kartId, katSayisi);
      katlar.forEach((kat, j) => (j === k ? kat.test : kat.egitim).push(d));
    }
    let llOnce = 0, llSonra = 0, testGozlem = 0;
    for (const kat of katlar) {
      if (!kat.test.length || !kat.egitim.length) continue;
      const pTest = paketle(kat.test);
      const once = hizliKayip(w, pTest);
      if (!once.n) continue;
      yield { adim: katlar.indexOf(kat) + 1, toplam: katSayisi + 1 };
      const wKat = agirlikUydur(w, paketle(kat.egitim), turSayisi);
      llOnce += once.kayip * once.n;
      llSonra += hizliKayip(wKat, pTest).kayip * once.n;
      testGozlem += once.n;
    }
    yield { adim: katSayisi + 1, toplam: katSayisi + 1 };
    const enIyi = agirlikUydur(w, tum, turSayisi);
    const testOnce = testGozlem ? llOnce / testGozlem : null;
    const testSonra = testGozlem ? llSonra / testGozlem : null;
    const iyilesti = testOnce !== null && testSonra < testOnce - 0.001 && agirlikGecerliMi(enIyi);
    return {
      ok: true,
      w: enIyi,
      gozlem: tumOnce.n,
      testGozlem,
      egitimOnce: tumOnce.kayip,
      egitimSonra: hizliKayip(enIyi, tum).kayip,
      testOnce, testSonra,
      iyilesti,
      neden: iyilesti
        ? 'Kişisel ağırlıklar görülmemiş kayıtlarda (çapraz doğrulama) tahmini iyileştirdi.'
        : 'Kişisel ağırlıklar görülmemiş kayıtlarda (çapraz doğrulama) belirgin iyileşme sağlamadı; varsayılan ağırlıklar kalmalı.',
    };
  }

  function fsrsOptimizeEt(secenek = {}) {
    const surec = fsrsOptimizeSureci(secenek);
    for (;;) { const a = surec.next(); if (a.done) return a.value; }
  }

  // Her uydurma adımı arasında olay döngüsüne döner; ilerleme({ adim, toplam }) isteğe bağlıdır.
  async function fsrsOptimizeEtAsenkron(secenek = {}, ilerleme = null) {
    const surec = fsrsOptimizeSureci(secenek);
    for (;;) {
      const a = surec.next();
      if (a.done) return a.value;
      if (typeof ilerleme === 'function') ilerleme(a.value);
      await new Promise(coz => setTimeout(coz, 0));
    }
  }

  // ---------------------------------------------------------------- 7) Zor kelimelerim
  // Sık unutulan (2+ unutma ya da 3+ "Tekrar") kelime/kalıplar ve kullanıcının "Zor listeme ekle"
  // ile işaretlediği her kart (kelime, kalıp, tanıma, kural, dikte).
  // Yıldızsız bir kelime son 3 FSRS tekrarında "İyi" ya da "Kolay" alınca listeden çıkar (mezun).
  // Sıralama: yıldızlılar önce; her grupta en uzun süredir zor-listede çalışılmayan önce (dönüşüm).
  const ZOR_TURLER = new Set(['kelime', 'kalip']);
  const YILDIZ_TURLER = new Set(['kelime', 'kalip', 'tanima', 'kural', 'dikte']);
  function zorKelimeleriBul({ D, yildizli = [], sonPratik = null } = {}) {
    const yildiz = new Set(Array.isArray(yildizli) ? yildizli : []);
    const puanlar = new Map();
    const bilinenT = new Map(); // kartId → son "Zaten biliyorum" zamanı
    for (const l of D?.kayitlar || []) {
      const r = Number(l?.r);
      if (l?.c && l.ok === 'biliyorum' && String(l.t || '') > (bilinenT.get(l.c) || '')) bilinenT.set(l.c, String(l.t));
      if (!l?.c || !Number.isFinite(r) || l.ok === 'biliyorum' || l.ok === 'oge_biliyorum') continue;
      if (!puanlar.has(l.c)) puanlar.set(l.c, []);
      puanlar.get(l.c).push({ t: String(l.t || ''), r });
    }
    const sonuc = [];
    for (const k of D?.sira || []) {
      const yildizliMi = Boolean(k?.id && yildiz.has(k.id));
      if (!(ZOR_TURLER.has(k?.tur) || (yildizliMi && YILDIZ_TURLER.has(k?.tur))) || pasifMi(D, k)) continue;
      const st = durumAl(D, k.id);
      if (!st || st.biliyorum) continue;
      const sirali = (puanlar.get(k.id) || []).sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : 0));
      const dizi = sirali.map(x => x.r);
      const unutma = Number(st.unutma) || 0;
      const birSayisi = dizi.filter(r => r === 1).length;
      if (!yildizliMi && unutma < 2 && birSayisi < 3) continue;
      const son3 = dizi.slice(-3);
      // "Zaten biliyorum" son sözse yıldızsız kelime listeden çıkar; sonra "Tekrar" alırsa geri döner.
      if (!yildizliMi && bilinenT.has(k.id) && !sirali.some(x => x.r === 1 && x.t > bilinenT.get(k.id))) continue;
      const sonUcIyi = son3.length === 3 && son3.every(r => r >= 3);
      if (!yildizliMi && sonUcIyi) continue;
      sonuc.push({ kart: k, st, yildizli: yildizliMi, sonUcIyi, unutma, birSayisi, puan: (yildizliMi ? 100 : 0) + unutma + birSayisi });
    }
    // Yıldızlılar önce; sonra en uzun süredir zor-listede çalışılmayan (hiç çalışılmayan en başta);
    // sonra en çok unutulan; eşitlikte FSRS'te en uzun süredir görülmeyen.
    const sp = id => Number(sonPratik?.[id]) || 0;
    sonuc.sort((a, b) => (Number(b.yildizli) - Number(a.yildizli))
      || (sp(a.kart.id) - sp(b.kart.id))
      || (b.puan - a.puan)
      || ((Number(a.st.son) || 0) - (Number(b.st.son) || 0)));
    return sonuc;
  }

  // Çok öğeli kartlarda (ör. kural havuzu) hangi egzersizin çalışılacağı:
  // 1) kullanıcının yıldızladığı öğe, 2) en son Tekrar/Zor aldığı öğe, 3) günden güne dönen öğe.
  function zorOgeSec({ D, kart, gun = 0, yildizOge = null, dinlenen = null } = {}) {
    // "Bu soruyu biliyorum" ile havuzdan çıkarılan egzersizler hiç seçilmez.
    const bilinen = D?.ogeBilinen?.get?.(kart?.id);
    const ogeler = (Array.isArray(kart?.ogeler) ? kart.ogeler : [])
      .filter(o => !(bilinen?.has?.(o.id) || bilinen?.has?.(String(o.id))) && !dinlenen?.has?.(`${kart.id}#${o.id}`));
    if (!ogeler.length) return null;
    if (ogeler.length === 1) return ogeler[0];
    const bul = id => (id == null ? null : ogeler.find(o => String(o.id) === String(id)) || null);
    const yildizli = bul(yildizOge?.[kart.id]);
    if (yildizli) return yildizli;
    const kayitlar = D?.kayitlar || [];
    for (let i = kayitlar.length - 1; i >= 0; i--) {
      const l = kayitlar[i];
      if (l?.c !== kart.id || l.ok === 'biliyorum' || l.ok === 'oge_biliyorum') continue;
      if (Number(l.r) <= 2) {
        const o = bul(l.i);
        if (o) return o;
      }
    }
    const n = Math.abs(Math.trunc(Number(gun) || 0));
    return ogeler[n % ogeler.length];
  }

  const zorAraGun = S => (S < 7 ? 1 : S < 21 ? 3 : 7);
  // Alıştırılacaklar: "biliyorum" denenler ve öğrenilmiş yıldızlılar (S ≥ 21, son 3 tekrarı iyi) yer tutmaz.
  // Sıra: sıradaki çalışma zamanı önce gelen önce; oturmamış kelime daha sık döner.
  function zorCalisilacaklar({ D, yildizli = null, sonPratik = null } = {}) {
    const sp = sonPratik ?? D?.zorSonPratik ?? null;
    const sira = z => { const t = Number(sp?.[z.kart.id]) || 0; return t && t + zorAraGun(Number(z.st.S) || 0) * GUN_MS; };
    return zorKelimeleriBul({ D, yildizli: yildizli ?? D?.ayar?.yildizKelime ?? [], sonPratik: sp })
      .filter(z => !z.st.kapali && !(z.sonUcIyi && Number(z.st.S) >= 21))
      .sort((a, b) => (Number(b.yildizli) - Number(a.yildizli)) || (sira(a) - sira(b)));
  }
  // Liste uzadıkça günlük pay en çok iki katına çıkar; her kelimeye birkaç günde bir sıra gelir.
  const zorAdimSayisi = (pay, listeBoyu) => Math.min(pay * 2, Math.max(pay, Math.ceil(listeBoyu / 4)));

  function zorKelimeAdimlariSec({ D, adet = 3, ornekBul = null, ayristir = null, gun = 0, haricKartIds = null, yildizli = null, sonPratik = null, yildizOge = null, sessiz = false, simdi = Date.now() } = {}) {
    // Oturmamış kelime (S < 7) doğru bilinse de ertesi gün yeniden sorulabilir.
    const dinlenen = ekDinlenenler(D, simdi, id => ((Number(durumAl(D, id)?.S) || 0) < 7 ? 1 : Infinity));
    const liste = zorCalisilacaklar({ D, yildizli, sonPratik });
    const sonuc = [];
    for (const [sira, z] of liste.entries()) {
      if (sonuc.length >= adet) break;
      const k = z.kart;
      if (haricKartIds?.has?.(k.id)) continue;
      // Planlayıcıyla aynı kural: sessiz modda ya da dikte kapalıyken dikte kartı (ses gerektirir) seçilmez.
      if (k.tur === 'dikte' && (sessiz || D?.ayar?.dikte !== true)) continue;
      const oge = zorOgeSec({ D, kart: k, gun: Number(gun) + sira, yildizOge: yildizOge ?? D?.yildizOge ?? null, dinlenen });
      if (!oge) continue;
      // Alıştırma türü günden güne döner: bir gün cümlede boşluk, ertesi gün yazarak üretim.
      let sanal = null;
      if ((Number(gun) + sira) % 2 === 0 && k.tur === 'kelime' && typeof ornekBul === 'function' && typeof ayristir === 'function') {
        let ornek = null;
        try { ornek = ornekBul(k, oge); } catch { ornek = null; }
        if (ornek?.cumle) sanal = baglamOgesiYap({ kart: k, oge, ornek, kelime: ornek.kelime || '', ayristir });
      }
      const kelimeMi = ZOR_TURLER.has(k.tur);
      const etiket = `${kelimeMi ? 'Zor kelime' : 'Zor listem'}${z.yildizli ? ' ★' : ''}`;
      const neden = z.yildizli ? `Zor listene eklediğin ${kelimeMi ? 'kelime' : 'soru'}.` : `Bu kelimeyi ${z.unutma || z.birSayisi} kez unuttun.`;
      sonuc.push({
        id: `zor_kelime:${k.id}`,
        kart: k,
        oge: sanal || oge,
        ogeId: (sanal || oge).id,
        ...(sanal ? { sanalOge: sanal } : {}),
        adimTuru: 'zor_kelime',
        ekPratik: true,
        fsrsKayit: false,
        uretim: k.tur !== 'tanima',
        etiket,
        talimat: sanal
          ? `${neden} Boşluğa kelimenin bu cümleye uyan biçimini yaz.${sanal.anlam ? ` Anlamı: ${sanal.anlam}` : ''}`
          : k.tur === 'tanima' ? `${neden} Acele etme: önce anlamını ve bir cümlede kullanımını hatırla, sonra göster.`
          : `${neden} Acele etme: önce sesini ve bir cümlede kullanımını hatırla, sonra Almancasını yaz.`,
      });
    }
    return sonuc;
  }

  // ---------------------------------------------------------------- 8) Yeni kelime paketi
  // Yeni kelimeler 3–6'lık paketlere ayrılır; paket tanıtıldıktan sonra eşleştirme ısınması yapılır
  // (önce okuyarak, ses varsa sonra dinleyerek), puanlı sorular eşleştirmeden sonra gelir.
  const PAKET_EN_AZ = 3;
  const PAKET_EN_COK = 6;
  const PAKET_CIFT_MS = 5000;
  const eslesmeMetni = s => String(s || '').replace(/\([^()]*\)/g, ' ').replace(/\s+/g, ' ').trim();

  function kelimePaketleriKur(adimlar, { sesli = true } = {}) {
    const uyeler = [];
    (adimlar || []).forEach((a, i) => {
      if (a?.adimTuru === 'yeni' && ZOR_TURLER.has(a.kart?.tur) && a.oge) uyeler.push({ a, i });
    });
    if (uyeler.length < PAKET_EN_AZ) return [];
    const paketSayisi = Math.ceil(uyeler.length / PAKET_EN_COK);
    const paketler = [];
    let bas = 0;
    for (let p = 0; p < paketSayisi; p++) {
      const boy = Math.floor(uyeler.length / paketSayisi) + (p < uyeler.length % paketSayisi ? 1 : 0);
      const parca = uyeler.slice(bas, bas + boy);
      bas += boy;
      if (parca.length < PAKET_EN_AZ) continue;
      const ciftler = parca.map(({ a }) => ({
        kartId: a.kart.id,
        de: eslesmeMetni(a.oge.cevaplar?.[0] || a.oge.cevap),
        tr: eslesmeMetni(a.oge.soru),
      })).filter(c => c.de && c.tr);
      if (ciftler.length < PAKET_EN_AZ) continue;
      paketler.push({
        sonIndeks: parca[parca.length - 1].i,
        adim: {
          id: `eslestir:${ciftler[0].kartId}`,
          kart: null,
          oge: null,
          ogeId: null,
          adimTuru: 'eslestir',
          ekPratik: true,
          fsrsKayit: false,
          etiket: 'Kelime paketi · eşleştirme',
          baslik: `${ciftler.length} kelimelik paket`,
          tahminiMs: ciftler.length * PAKET_CIFT_MS * (sesli ? 2 : 1),
          yontemVeri: { ciftler, sesli: Boolean(sesli) },
        },
      });
    }
    return paketler;
  }

  function kelimePaketleriUygula(adimlar, secenek = {}) {
    const sonuc = [...(adimlar || [])];
    const paketler = kelimePaketleriKur(sonuc, secenek);
    for (const p of [...paketler].reverse()) sonuc.splice(p.sonIndeks + 1, 0, p.adim);
    return sonuc;
  }

  // ---------------------------------------------------------------- planlayıcı için toplu seçim
  // Bütçeye göre hangi yöntemlerin ve kaç adımın ekleneceği.
  function yontemPayi(sureDk) {
    const dk = Number(sureDk) || 10;
    if (dk >= 60) return { ayirt: 6, baglam: 4, dinle: 5, hiz: 8, durum: 1, ontahmin: 2, zor: 6 };
    if (dk >= 30) return { ayirt: 4, baglam: 3, dinle: 4, hiz: 5, durum: 1, ontahmin: 2, zor: 4 };
    if (dk >= 20) return { ayirt: 4, baglam: 2, dinle: 3, hiz: 4, durum: 1, ontahmin: 1, zor: 3 };
    return { ayirt: 2, baglam: 2, dinle: 2, hiz: 0, durum: 0, ontahmin: 1, zor: 2 };
  }

  return {
    AYIRT_CIFTLERI,
    zorKelimeleriBul,
    zorCalisilacaklar,
    zorAdimSayisi,
    zorKelimeAdimlariSec,
    zorOgeSec,
    kelimePaketleriKur,
    kelimePaketleriUygula,
    tohumluRastgele,
    ekPratikKaydi,
    ekDinlenenler,
    ayirtCiftleriBul,
    ayirtAdimlariSec,
    cumledeBicimBul,
    baglamOgesiYap,
    baglamAdimlariSec,
    hizHedefMs,
    hizPuanOnerisi,
    hizAdimlariSec,
    onTahminAdimi,
    dinleAnlaSorusuYap,
    dinleAnlaAdimlariSec,
    durumGoreviHazirla,
    durumAdimiSec,
    durumMetniDegerlendir,
    agirlikGecerliMi,
    fsrsYap,
    tekrarDizileri,
    kayipHesapla,
    paketle,
    hizliKayip,
    fsrsOptimizeEt,
    fsrsOptimizeEtAsenkron,
    yontemPayi,
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.yontemMotoru;
