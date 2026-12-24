'use strict';

/* Almanca FSRS — Antrenman Stüdyosu ve Kişisel Koçluk Motoru
   1. Aktif Konuşma & Gölgeleme (Shadowing) Antrenörü (5 dk)
   2. Otomatik Hata DNA'sı & 5 Dakikalık Sniper Drill
   3. Ünite Sonu Mikro-Okuma & Mikro-Dinleme (Goethe A1 → B2 Köprüsü)
   4. 3 Dakika Refleks Hız Turu (Olgun kart refleksi + Skor Tablosu)
   5. Goethe B2 Yazma Stüdyosu (yazma.js ile entegre)
   6. Kişisel Koçluk & FSRS-6 Parametre Kalibrasyonu */
globalThis.studyoMotor = (() => {
  const ORTAK = globalThis.ortak || (typeof require === 'function' ? require('./ortak.js') : null);
  const SPRINT_SKOR_ANAHTAR = 'almanca-sprint-skorlar';
  const FSRS_KAL_ANAHTAR = 'almanca-fsrs-kalibrasyon';
  const GUN_MS = 86400000;

  const DNA_KATEGORILER = [
    { id: 'artikel', ad: 'Artikel Hatası (der / die / das)', kisa: 'Artikel', aciklama: 'İsim doğru ama artikeli yanlış ya da eksik.' },
    { id: 'hal', ad: 'Akkusativ / Dativ / Hâl Sapması', kisa: 'Akk / Dat', aciklama: 'Edat, zamir veya artikel hâl çekiminde sapma.' },
    { id: 'fiil_konum', ad: 'Fiil Konumu & Söz Dizimi', kisa: 'Fiil Konumu', aciklama: 'V2 fiil sırası, yan cümle sonunda fiil veya kelime dizilimi.' },
    { id: 'partizip', ad: 'Partizip II & Fiil Çekimi', kisa: 'Partizip / Çekim', aciklama: 'haben/sein yardımcısı, ge- öneki veya fiil çekimi hatası.' },
    { id: 'umlaut', ad: 'Umlaut & ß Hassasiyeti', kisa: 'Umlaut / ß', aciklama: 'ä / ö / ü / ß karakter eksikliği veya karışması.' },
    { id: 'kelime_diger', ad: 'Kelime & Kalıp Hatırlama', kisa: 'Kelime / Boş', aciklama: 'Sözcük hatırlama, boş bırakma veya kalıp karışıklığı.' },
  ];

  const HAL_EDAT_ZAMIR = new Set([
    'den', 'dem', 'des', 'einen', 'einem', 'einer', 'eines',
    'keinen', 'keinem', 'keiner', 'meinen', 'meinem', 'meiner',
    'deinen', 'deinem', 'deiner', 'seinen', 'seinem', 'seiner',
    'ihren', 'ihrem', 'ihrer',
    'mich', 'mir', 'dich', 'dir', 'ihn', 'ihm', 'ihnen',
    'im', 'ins', 'am', 'ans', 'zum', 'zur', 'beim', 'vom',
    'in', 'an', 'auf', 'mit', 'zu', 'von', 'für', 'bei', 'nach', 'aus', 'über', 'unter', 'vor', 'hinter', 'neben', 'zwischen',
  ]);
  const HAL_NOM_ART = new Set(['der', 'die', 'das', 'ein', 'eine', 'kein', 'keine', 'mein', 'meine', 'dein', 'deine', 'sein', 'seine', 'ihr', 'ihre']);
  const HAL_KELIMELERI = new Set([...HAL_EDAT_ZAMIR, ...HAL_NOM_ART]);
  const OLUMSUZ_CIFT = new Set(['ein|kein', 'kein|ein', 'eine|keine', 'keine|eine']);

  const YARDIMCI_FIIL = new Set(['bin', 'bist', 'ist', 'sind', 'seid', 'war', 'waren', 'habe', 'hast', 'hat', 'haben', 'habt', 'hatte', 'hatten', 'werde', 'wirst', 'wird', 'werden', 'wurde', 'wurden', 'worden']);
  const PARTIZIP_DEGIL = new Set(['gegen', 'gestern', 'gerne', 'gern', 'genug', 'genau', 'gesamt', 'gesund', 'gelb', 'geheim', 'gemeinsam', 'gewiss', 'geburtstag', 'geschwister', 'gemüse', 'geschäft', 'gespräch', 'gesetz', 'gesicht', 'gewicht', 'gewitter', 'getränk', 'gepäck', 'gebäude', 'gegend', 'gedanke', 'geduld', 'gefahr', 'gefühl', 'gehalt', 'gelegenheit', 'gemeinschaft', 'gesellschaft', 'gesundheit', 'gewohnheit']);

  function partizipBenzeriMi(kelime, orijinalMetin) {
    if (!kelime || PARTIZIP_DEGIL.has(kelime)) return false;
    if (!/^ge[\p{L}]{2,}(?:t|en)$/u.test(kelime)) return false;
    // Almanca isimler (büyük harfli) Partizip II değildir (cümle başı hariç)
    const buyukIsim = new RegExp(`(?<!^)\\b${kelime[0].toUpperCase()}${kelime.slice(1)}\\b`, 'u');
    if (orijinalMetin && buyukIsim.test(orijinalMetin)) return false;
    return true;
  }

  function temizKelimeler(metin) {
    return String(metin || '')
      .normalize('NFC')
      .toLowerCase()
      .replace(/[„“”«»"'.,!?;:()…[\]—–]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean);
  }

  function hedefMetniBul(kart, ogeId, girdi = '') {
    if (!kart) return '';
    const oge = (kart.ogeler || []).find(o => o.id === ogeId) || kart.ogeler?.[0];
    if (!oge) return '';
    const tam = oge.cevaplar?.[0] || oge.cevap || '';
    if (oge.tip === 'bosluk' && oge.dolgular?.[0]) {
      const dolgu = oge.dolgular[0];
      const gTok = temizKelimeler(girdi);
      const dTok = temizKelimeler(dolgu);
      const tTok = temizKelimeler(tam);
      if (gTok.length > 0 && gTok.length <= dTok.length + 2 && tTok.length > dTok.length + 2) {
        return dolgu;
      }
    }
    return tam;
  }

  // Tek bir hata kaydını 6 Almanca Hata DNA'sı sınıfından birine ayırır (g tamamen veri olarak işlenir).
  function hataSiniflandir(kayit, kart) {
    const ok = kayit?.ok || '';
    const g = String(kayit?.g || '').trim();
    const hedef = hedefMetniBul(kart, kayit?.i, g);
    const baslik = `${kart?.baslik || ''} ${kart?.unite?.baslik || ''}`.toLowerCase();

    if (ok === 'umlautEksik' || ok === 'umlaut') return 'umlaut';
    if (!g || ok === 'bos') {
      if (kart?.tur === 'kural') {
        if (/akkusativ|dativ|wechselpräposition|edat|präposition|relatif|genitiv/i.test(baslik)) return 'hal';
        if (/perfekt|partizip|präteritum|konjunktiv|passiv|çekim|fiil/i.test(baslik)) return 'partizip';
        if (/cümle|sıra|konum|nebensatz|bağlaç|weil|obwohl|trotzdem|wortstellung/i.test(baslik)) return 'fiil_konum';
      }
      return 'kelime_diger';
    }

    // 1. Artikel hatası (isim doğru ya da çok yakın ama artikeli yanlış/eksik)
    if (hedef) {
      const artHata = globalThis.calismaYardim?.artikelHatasiMi?.(g, hedef, globalThis.karsilastir);
      if (artHata) return 'artikel';
      const hm = hedef.trim().match(/^(der|die|das)\s+([A-ZÄÖÜ][\p{L}'-]+)$/u);
      const gm = g.match(/^(der|die|das)\s+([\p{L}'-]+)$/u);
      if (hm && gm && hm[1].toLowerCase() !== gm[1].toLowerCase()) {
        const a = gm[2].toLowerCase(), b = hm[2].toLowerCase();
        const yakin = a === b || (typeof globalThis.lev === 'function' && globalThis.lev(a, b) <= 2 && Math.min(a.length, b.length) >= 4);
        if (yakin) return 'artikel';
      }
    }

    const ga = temizKelimeler(g);
    const ha = temizKelimeler(hedef);

    // 2. Fiil konumu / söz dizimi: ortak kelimeler farklı sırada. Yalnız eksik ya da fazla kelime sıra hatası sayılmaz.
    const kalanH = new Map();
    for (const w of ha) kalanH.set(w, (kalanH.get(w) || 0) + 1);
    const ortakG = ga.filter(w => {
      const n = kalanH.get(w) || 0;
      if (n) kalanH.set(w, n - 1);
      return n > 0;
    });
    const kalanG = new Map();
    for (const w of ga) kalanG.set(w, (kalanG.get(w) || 0) + 1);
    const ortakH = ha.filter(w => {
      const n = kalanG.get(w) || 0;
      if (n) kalanG.set(w, n - 1);
      return n > 0;
    });
    if (ga.length >= 3 && ha.length >= 3 && ortakG.length >= Math.min(ga.length, ha.length) - 1 && ortakG.join(' ') !== ortakH.join(' ')) return 'fiil_konum';

    // 3. Partizip II / haben-sein / fiil çekimi (isim veya "gegen" gibi ge- kelimeleri hariç)
    const farkG = ga.filter(w => !ha.includes(w));
    const farkH = ha.filter(w => !ga.includes(w));
    if (kart?.tur !== 'kelime' && (farkG.some(w => partizipBenzeriMi(w, g)) || farkH.some(w => partizipBenzeriMi(w, hedef)))) return 'partizip';
    if (farkG.some(w => YARDIMCI_FIIL.has(w)) && farkH.some(w => YARDIMCI_FIIL.has(w))) return 'partizip';

    // 4. Akkusativ / Dativ / edat / hâl sapması (yalın isim kelime kartları ve salt ein↔kein olumsuzluğu hariç)
    const halG = farkG.filter(w => HAL_KELIMELERI.has(w));
    const halH = farkH.filter(w => HAL_KELIMELERI.has(w));
    const saltOlumsuz = halG.length === 1 && halH.length === 1 && OLUMSUZ_CIFT.has(`${halG[0]}|${halH[0]}`);
    const halFarkiVar = halG.length > 0 && halH.length > 0 && !saltOlumsuz && (
      halG.some(w => HAL_EDAT_ZAMIR.has(w)) || halH.some(w => HAL_EDAT_ZAMIR.has(w))
    );
    if (kart?.tur !== 'kelime' && halFarkiVar) return 'hal';
    if (kart?.tur === 'kural') {
      if (/akkusativ|dativ|wechselpräposition|edat|präposition|relatif|genitiv/i.test(baslik)) return 'hal';
      if (/perfekt|partizip|präteritum|konjunktiv|passiv|modal|imperativ|çekim/i.test(baslik)) return 'partizip';
      if (/cümle|sıra|konum|nebensatz|bağlaç|konnektor|wortstellung|zwar|obwohl|weil|damit/i.test(baslik)) return 'fiil_konum';
    }

    return 'kelime_diger';
  }

  function hataDnaAnaliz(kayitlar, kartHarita, simdi = Date.now(), gun = 30) {
    const sinir = simdi - gun * GUN_MS;
    const harita = new Map(DNA_KATEGORILER.map(k => [k.id, { ...k, adet: 0, oran: 0, ornekler: [], kartIdSet: new Set() }]));
    let toplamHata = 0;

    for (const l of kayitlar || []) {
      if (!l || ['dogru', 'harf', 'oz', 'biliyorum', 'oge_biliyorum'].includes(l.ok)) continue;
      if (!l.ok && l.r >= 3) continue;
      const t = Date.parse(l.t);
      if (!(t >= sinir)) continue;
      const kart = kartHarita?.get?.(l.c) || null;
      const katId = hataSiniflandir(l, kart);
      const kova = harita.get(katId);
      if (!kova) continue;
      kova.adet++;
      toplamHata++;
      if (l.c) kova.kartIdSet.add(l.c);
      if (kova.ornekler.length < 3 && l.g && kart) {
        const beklenen = hedefMetniBul(kart, l.i, l.g);
        if (beklenen && !kova.ornekler.some(x => x.girdi === l.g && x.beklenen === beklenen)) {
          kova.ornekler.push({ girdi: l.g, beklenen, kartId: l.c });
        }
      }
    }

    const kategoriler = [...harita.values()]
      .map(k => ({
        id: k.id,
        ad: k.ad,
        kisa: k.kisa,
        aciklama: k.aciklama,
        adet: k.adet,
        oran: toplamHata ? k.adet / toplamHata : 0,
        ornekler: k.ornekler,
        kartIdler: [...k.kartIdSet],
      }))
      .filter(k => k.adet > 0)
      .sort((a, b) => b.adet - a.adet);

    const ozgunKacak = kategoriler.find(k => k.id !== 'kelime_diger' && k.adet >= 3) || kategoriler.find(k => k.id !== 'kelime_diger');
    return {
      gun,
      toplamHata,
      kategoriler,
      enBuyukKacak: ozgunKacak || kategoriler[0] || null,
    };
  }

  function sniperDrillSorulari(katId, dna, aktifKartlar, adet = 12) {
    const secilen = [];
    const gorulen = new Set();
    const ekle = (kart, oge) => {
      if (!kart || !oge || secilen.length >= adet) return;
      const anahtar = `${kart.id}|${oge.id}`;
      if (gorulen.has(anahtar)) return;
      gorulen.add(anahtar);
      secilen.push({ kart, oge });
    };

    const kat = dna?.kategoriler?.find(k => k.id === katId);
    const aktifHarita = new Map((aktifKartlar || []).map(k => [k.id, k]));

    // 1. Önce kullanıcının bu DNA kategorisinde bizzat hata yaptığı kartlar
    for (const cid of kat?.kartIdler || []) {
      const k = aktifHarita.get(cid);
      if (!k || k.tur === 'tanima') continue;
      for (const oge of k.ogeler || []) {
        ekle(k, oge);
        if (secilen.length >= Math.ceil(adet * 0.6)) break;
      }
    }

    // 2. Kalan slotları aynı DNA zayıflığını hedefleyen aktif kartlarla doldur
    const desenMap = {
      artikel: null,
      hal: /akkusativ|dativ|wechselpräposition|edat|präposition|relatif|genitiv/i,
      fiil_konum: /cümle|sıra|konum|nebensatz|bağlaç|konnektor|wortstellung|weil|obwohl|trotzdem|zwar|damit|um\s*…?\s*zu/i,
      partizip: /perfekt|partizip|präteritum|konjunktiv|passiv|modal|imperativ|çekim/i,
      umlaut: null,
      kelime_diger: null,
    };
    const rx = desenMap[katId];
    const havuz = [];
    for (const k of aktifKartlar || []) {
      if (k.tur === 'tanima' || k.tur === 'dikte') continue;
      if (katId === 'artikel') {
        if (k.tur === 'kelime' && globalThis.calismaYardim?.isimArtikeli?.(k.ogeler[0])) {
          havuz.push({ kart: k, oge: k.ogeler[0] });
        }
      } else if (katId === 'umlaut') {
        for (const oge of k.ogeler || []) {
          if (/[äöüßÄÖÜ]/.test(oge.cevap || '')) havuz.push({ kart: k, oge });
        }
      } else if (rx) {
        const b = `${k.baslik || ''} ${k.unite?.baslik || ''}`;
        if (k.tur === 'kural' && rx.test(b)) {
          for (const oge of k.ogeler || []) havuz.push({ kart: k, oge });
        }
      } else {
        for (const oge of k.ogeler || []) havuz.push({ kart: k, oge });
      }
    }
    for (let i = havuz.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [havuz[i], havuz[j]] = [havuz[j], havuz[i]];
    }
    for (const s of havuz) ekle(s.kart, s.oge);
    return secilen;
  }

  // Kelime bazlı konuşma karşılaştırması (LCS hizalaması — Shadowing & Konuşarak Kur).
  function konusmaKarsilastirTek(soylenen, hedef) {
    const a = temizKelimeler(soylenen);
    const b = temizKelimeler(hedef);
    if (!b.length) return { yuzde: 0, tamEslesme: false, parcalar: [], hedef: String(hedef || '') };
    if (!a.length) {
      return {
        yuzde: 0,
        tamEslesme: false,
        parcalar: b.map(metin => ({ metin, durum: 'eksik' })),
        hedef: String(hedef || ''),
      };
    }

    const n = a.length, m = b.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }

    const parcalar = [];
    let i = 0, j = 0, eslesen = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        parcalar.push({ metin: b[j], durum: 'es' });
        eslesen++; i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        parcalar.push({ metin: a[i], durum: 'fazla' });
        i++;
      } else {
        parcalar.push({ metin: b[j], durum: 'eksik' });
        j++;
      }
    }
    while (i < n) parcalar.push({ metin: a[i++], durum: 'fazla' });
    while (j < m) parcalar.push({ metin: b[j++], durum: 'eksik' });

    const fazlaSayi = parcalar.filter(p => p.durum === 'fazla').length;
    const payda = Math.max(m, eslesen + fazlaSayi);
    const yuzde = Math.round(100 * eslesen / payda);
    return { yuzde, tamEslesme: eslesen === m && fazlaSayi === 0, parcalar, hedef: String(hedef || '') };
  }

  function konusmaKarsilastir(soylenen, hedef) {
    const adaylar = (Array.isArray(hedef) ? hedef : String(hedef || '').split('|'))
      .map(s => String(s || '').trim())
      .filter(Boolean);
    if (!adaylar.length) return { yuzde: 0, tamEslesme: false, parcalar: [] };
    let enIyi = null;
    for (const aday of adaylar) {
      const sonuc = konusmaKarsilastirTek(soylenen, aday);
      if (!enIyi || sonuc.yuzde > enIyi.yuzde || (sonuc.tamEslesme && !enIyi.tamEslesme)) enIyi = sonuc;
    }
    return enIyi;
  }

  function konusmaHavuzuSec(aktifKartlar, durumHaritasi, adet = 12, mod = 'golgeleme') {
    const havuz = [];
    const turkceCeviriKurali = kart => kart?.tur === 'kural' && /türkçeden\s+almancaya/i.test(`${kart.baslik || ''} ${kart.talimat || ''}`);
    const turkceSoruMu = (kart, oge) => {
      if (!oge || oge.tip !== 'cift' || !oge.soru || /[{}→]/.test(oge.soru)) return false;
      return kart.tur === 'kalip' || turkceCeviriKurali(kart);
    };
    for (const kart of aktifKartlar || []) {
      if (kart.tur !== 'kalip' && kart.tur !== 'kural') continue;
      if (mod === 'kur' && kart.tur !== 'kalip' && !turkceCeviriKurali(kart)) continue;
      const goruldu = durumHaritasi?.has?.(kart.id) ? 1 : 0;
      for (const oge of kart.ogeler || []) {
        const de = String(oge.cevaplar?.[0] || oge.cevap || '').replace(/\s*\([^()]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
        if (!de || de.includes(' / ') || /…|\.\.\./.test(de)) continue;
        const kelimeler = temizKelimeler(de);
        if (kelimeler.length < 3 || kelimeler.length > 14) continue;
        const tr = turkceSoruMu(kart, oge) ? oge.soru : '';
        if (mod === 'kur' && !tr) continue;
        havuz.push({ kart, oge, de, tr, goruldu, uniteNo: kart.unite?.no || 0 });
      }
    }
    // Görülmüş kartlara öncelik ver, kendi içinde karıştır
    for (let i = havuz.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [havuz[i], havuz[j]] = [havuz[j], havuz[i]];
    }
    havuz.sort((a, b) => b.goruldu - a.goruldu || (b.tr ? 1 : 0) - (a.tr ? 1 : 0));
    const benzersiz = [];
    const seen = new Set();
    for (const h of havuz) {
      const k = h.de.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      benzersiz.push(h);
      if (benzersiz.length >= adet) break;
    }
    return benzersiz;
  }

  // 3 Dakika Refleks Hız Turu havuzu: önce olgun (S >= 21), sonra genç (S >= 7), yoksa görülen/aktif kartlar.
  function sprintHavuzuSec(aktifKartlar, durumHaritasi, adet = 30) {
    const olgun = [], genc = [], diger = [];
    const elenenHarita = globalThis.D?.ogeBilinen;
    for (const kart of aktifKartlar || []) {
      if (kart.tur === 'tanima' || kart.tur === 'dikte') continue;
      const st = durumHaritasi?.get?.(kart.id);
      const S = st?.S || 0;
      const elenen = elenenHarita?.get?.(kart.id);
      const adaylar = elenen?.size ? (kart.ogeler || []).filter(o => !elenen.has(o.id)) : (kart.ogeler || []);
      const liste = adaylar.length ? adaylar : (kart.ogeler || []);
      if (!liste.length) continue;
      const oge = liste[Math.floor(Math.random() * liste.length)];
      const paket = { kart, oge, S };
      if (S >= 21) olgun.push(paket);
      else if (S >= 7) genc.push(paket);
      else diger.push(paket);
    }
    const karistir = arr => ORTAK.karistir(arr);
    const kaynak = olgun.length >= 6 ? 'olgun' : (olgun.length + genc.length) >= 6 ? 'olgun+genc' : 'karma';
    const birlesik = [...karistir(olgun), ...karistir(genc), ...karistir(diger)].slice(0, adet);
    return { kaynak, sorular: birlesik, olgunSayisi: olgun.length };
  }

  function sprintSkorlariOku() {
    try {
      const ham = globalThis.localStorage?.getItem(SPRINT_SKOR_ANAHTAR);
      const arr = ham ? JSON.parse(ham) : [];
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function sprintSkorKaydet(kayit) {
    const liste = [...sprintSkorlariOku(), {
      tarih: new Date().toISOString(),
      puan: kayit.puan || 0,
      dogru: kayit.dogru || 0,
      toplam: kayit.toplam || 0,
      refleks: kayit.refleks || 0,
      enIyiKombo: kayit.enIyiKombo || 0,
      ortMs: kayit.ortMs || 0,
    }]
      .sort((a, b) => b.puan - a.puan || b.refleks - a.refleks)
      .slice(0, 10);
    try { globalThis.localStorage?.setItem(SPRINT_SKOR_ANAHTAR, JSON.stringify(liste)); } catch {}
    return liste;
  }

  // Kişisel koçluk analizi: mevcut kayıt ve ayarlara göre somut aksiyon önerileri üretir.
  function koclukAnalizi(kayitlar, ayar, durumHaritasi, simdi = Date.now()) {
    const sinir30 = simdi - 30 * GUN_MS;
    let toplamGercek = 0, son30Yanit = 0, son30Dogru = 0, son30Bos = 0;
    for (const l of kayitlar || []) {
      if (!l || l.ok === 'oge_biliyorum') continue;
      if (l.ok !== 'biliyorum') toplamGercek++;
      const t = Date.parse(l.t);
      if (!(t >= sinir30) || l.ok === 'biliyorum') continue;
      son30Yanit++;
      if (globalThis.ortak.basariliMi(l)) son30Dogru++;
      if (l.ok === 'bos') son30Bos++;
    }

    let olgunSayi = 0;
    for (const st of durumHaritasi?.values?.() || []) {
      if ((st?.S || 0) >= 21) olgunSayi++;
    }

    const son30Oran = son30Yanit ? son30Dogru / son30Yanit : null;
    const bosOrani = son30Yanit ? son30Bos / son30Yanit : 0;
    const girisModu = globalThis.calismaYardim?.girisModuOku?.() || 'tas';
    const sessiz = Boolean(globalThis.sessizModMu?.());
    const oneriler = [];

    if (son30Oran !== null && son30Oran < 0.80 && (ayar?.yeniLimit || 0) > 25) {
      oneriler.push({
        id: 'limit-dusur',
        oncelik: 'yuksek',
        baslik: `Günlük yeni kartı 20–25 bandına çek (şu an ${ayar.yeniLimit})`,
        aciklama: `Son 30 günde doğru oranın %${Math.round(son30Oran * 100)}. %80'in altındayken günde 20 yeni kartla çalışmak birikmeyi önler ve hatırlamayı hızla toparlar.`,
        buton: 'Günlük limiti 20 yap',
        aksiyon: { yeniLimit: 20 },
      });
    }
    if (!sessiz && ayar?.sesOto === false) {
      oneriler.push({
        id: 'ses-ac',
        oncelik: 'orta',
        baslik: 'Otomatik Almanca seslendirmeyi aç',
        aciklama: 'Her doğru cevabı duyarak tekrar etmek dinleme refleksini ve telaffuz hafızasını pasif olarak güçlendirir.',
        buton: 'Otomatik sesi aç',
        aksiyon: { sesOto: true },
      });
    }
    if (!sessiz && ayar?.dikte === false) {
      oneriler.push({
        id: 'dikte-ac',
        oncelik: 'orta',
        baslik: 'Dikte kartlarını (Hören pratiği) aç',
        aciklama: 'Kalıp cümlelerini dinleyip yazmak Goethe B2 Hören bölümü ve imla doğruluğu için en yüksek verimli egzersizdir.',
        buton: 'Dikteyi aç',
        aksiyon: { dikte: true, yenile: true },
      });
    }
    if (olgunSayi >= 5 && girisModu !== 'mezuniyet') {
      oneriler.push({
        id: 'mezuniyet-ac',
        oncelik: 'normal',
        baslik: 'Akıllı Mezuniyet modunu dene',
        aciklama: `${olgunSayi} olgun kartın var. Akıllı Mezuniyet, S < 7g kartları taşlarla, 7–21g kartları zorlu taşlarla, ≥ 21g kartları sıfırdan klavye/mikrofonla çalıştırır.`,
        buton: 'Akıllı Mezuniyeti aç',
        aksiyon: { girisModu: 'mezuniyet' },
      });
    }
    if (son30Yanit >= 15 && bosOrani > 0.25) {
      oneriler.push({
        id: 'bos-azalt',
        oncelik: 'bilgi',
        baslik: `Boş bırakma oranı yüksek (%${Math.round(bosOrani * 100)})`,
        aciklama: 'Hiç yazmadan geçmek yerine İpucu (Alt+I) ya da Kelime Taşları ile geri çağırmayı zorlamak hafıza izini iki kat güçlendirir.',
        buton: null,
        aksiyon: null,
      });
    }

    return {
      toplamGercek,
      son30Yanit,
      son30Oran,
      bosOrani,
      olgunSayi,
      fsrsIlerleme: {
        mevcut: toplamGercek,
        hedef: 1000,
        yuzde: Math.min(100, Math.round(100 * toplamGercek / 1000)),
        hazir: toplamGercek >= 1000,
      },
      oneriler,
    };
  }

  // FSRS-6 Kalibrasyon Analizi: tahmin edilen R(t, S) ile gerçek hatırlama oranını kovalar halinde kıyaslar.
  function fsrsKalibrasyonAnalizi(kayitlar, fsrs, gunNoFn) {
    const sirali = (kayitlar || [])
      .filter(l => l && l.ok !== 'oge_biliyorum' && l.ok !== 'biliyorum' && l.r >= 1 && l.r <= 4 && Number.isFinite(Date.parse(l.t)))
      .slice()
      .sort((a, b) => Date.parse(a.t) - Date.parse(b.t));

    const durum = new Map();
    const gozlemler = [];
    const kovalar = [
      { ad: '1–3 gün', min: 0, max: 3, adet: 0, tahminSum: 0, gercekSum: 0 },
      { ad: '4–10 gün', min: 3, max: 10, adet: 0, tahminSum: 0, gercekSum: 0 },
      { ad: '11–30 gün', min: 10, max: 30, adet: 0, tahminSum: 0, gercekSum: 0 },
      { ad: '30+ gün', min: 30, max: Infinity, adet: 0, tahminSum: 0, gercekSum: 0 },
    ];

    for (const l of sirali) {
      const t = Date.parse(l.t);
      const st = durum.get(l.c);
      if (!st) {
        durum.set(l.c, { ...fsrs.adim(null, l.r, 0), son: t });
      } else {
        const gecen = gunNoFn(t) - gunNoFn(st.son);
        if (gecen >= 1) {
          const rTahmin = Math.min(0.999, Math.max(0.001, fsrs.R(gecen, st.S)));
          const y = l.r === 1 ? 0 : 1;
          gozlemler.push({ rTahmin, y, S: st.S, gecen });
          const kova = kovalar.find(k => st.S >= k.min && st.S < k.max) || kovalar[kovalar.length - 1];
          kova.adet++;
          kova.tahminSum += rTahmin;
          kova.gercekSum += y;
        }
        const yeni = fsrs.adim(st, l.r, Math.max(0, gecen));
        durum.set(l.c, { ...yeni, son: t });
      }
    }

    const n = gozlemler.length;
    let logLoss = null, brier = null, ortTahmin = null, ortGercek = null;
    if (n > 0) {
      let ll = 0, br = 0, ts = 0, ys = 0;
      for (const o of gozlemler) {
        ll += -(o.y * Math.log(o.rTahmin) + (1 - o.y) * Math.log(1 - o.rTahmin));
        br += (o.rTahmin - o.y) ** 2;
        ts += o.rTahmin;
        ys += o.y;
      }
      logLoss = Math.round((ll / n) * 1000) / 1000;
      brier = Math.round((br / n) * 1000) / 1000;
      ortTahmin = ts / n;
      ortGercek = ys / n;
    }

    const toplamTekrar = sirali.length;
    const sapma = (ortGercek !== null && ortTahmin !== null) ? ortGercek - ortTahmin : null;
    let yorum = 'Henüz çok günlü FSRS kalibrasyonu için yeterli tekrar yok.';
    if (n >= 10 && sapma !== null) {
      if (sapma < -0.07) yorum = `Gerçek hatırlama (%${Math.round(ortGercek * 100)}), model tahmininin (%${Math.round(ortTahmin * 100)}) altında. Hedef hatırlamayı %92 tutmak ya da yeni kart temposunu azaltmak önerilir.`;
      else if (sapma > 0.07) yorum = `Gerçek hatırlama (%${Math.round(ortGercek * 100)}), model tahmininin (%${Math.round(ortTahmin * 100)}) üstünde. Hafızan çok sağlam; hedefi %88–%90 bandında tutabilirsin.`;
      else yorum = `FSRS-6 tahminleri (%${Math.round(ortTahmin * 100)}) ile gerçek hatırlama oranın (%${Math.round(ortGercek * 100)}) yüksek uyum içinde.`;
    }

    return {
      toplamTekrar,
      gozlemSayisi: n,
      hazir: toplamTekrar >= 1000,
      kalanTekrar: Math.max(0, 1000 - toplamTekrar),
      logLoss,
      brier,
      ortTahmin,
      ortGercek,
      sapma,
      yorum,
      kovalar: kovalar.filter(k => k.adet > 0).map(k => ({
        ad: k.ad,
        adet: k.adet,
        tahmin: k.tahminSum / k.adet,
        gercek: k.gercekSum / k.adet,
      })),
    };
  }

  // Kişisel kalibrasyon, Ayarlar'daki düğmeyle aynı motoru (yontem.js, çapraz doğrulamalı) kullanır;
  // burada yalnız sonuç gösterilir, ağırlıklar Ayarlar → Kişisel FSRS ağırlıkları bölümünden uygulanır.
  function fsrsOptimizeEt(kayitlar, gunNoFn) {
    const YMf = globalThis.yontemMotoru;
    if (!YMf?.fsrsOptimizeEtAsenkron || typeof VARSAYILAN_W === 'undefined') {
      return Promise.resolve({ ok: false, neden: 'FSRS ayar motoru yüklenemedi.' });
    }
    return YMf.fsrsOptimizeEtAsenkron({ kayitlar, w: VARSAYILAN_W, gunNoFn, kartVarMi: id => D.kartlar.has(id) });
  }

  function kalibrasyonMetni(r) {
    if (!r?.ok || r.testOnce == null) return '';
    const tarih = r.tarih ? ` (${String(r.tarih).slice(0, 10)})` : '';
    const kayip = `görülmemiş kayıtlarda kayıp ${r.testOnce.toFixed(3)} → ${r.testSonra.toFixed(3)}, ${r.gozlem} gözlem`;
    return r.iyilesti
      ? `Son kalibrasyon${tarih}: kişisel ağırlıklar tahmini iyileştiriyor (${kayip}). Uygulamak için Ayarlar → Kişisel FSRS ağırlıkları → Kayıtlarıma göre hesapla.`
      : `Son kalibrasyon${tarih}: varsayılan FSRS-6 ağırlıkları sana uygun (${kayip}).`;
  }

  // ------------------------------------------------------------ Stüdyo Arayüzü
  let aktifSekme = 'konusma';
  let aktifZamanlayici = null;
  let sesDurdurucu = null;

  function temizle() {
    if (aktifZamanlayici) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; }
    if (sesDurdurucu) { sesDurdurucu(); sesDurdurucu = null; }
    globalThis.yazmaEkran?.sayacDurdur?.();
    globalThis.b2Sinav?.temizle?.();
    try { globalThis.sesMotoru?.durdur?.(); } catch {}
    try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch {}
  }

  function sureFmt(sn) {
    const s = Math.max(0, Math.round(sn));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function studyoEkran(secilenSekme = null, secenek = {}) {
    temizle();
    if (secilenSekme) aktifSekme = secilenSekme;
    const sekmeler = [
      ['konusma', 'Konuşma & Gölgeleme'],
      ['okuma', 'Okuma & Dinleme'],
      ['sprint', '3 dk Refleks'],
      ['yazma', 'B2 Yazma'],
      ['b2sinav', 'B2 Sınavı'],
      ['dna', 'Hatalarım ve öneriler'],
    ];

    const planDonusHtml = (typeof D !== 'undefined' && D?.planStudyoDonus)
      ? `<div class="sniper-serit donus-serit" id="studyo-plan-serit" role="region" aria-label="Günlük program dönüşü" style="margin-bottom:12px">
          <div class="sniper-serit-metin">
            <b>Günlük programdan gelen Stüdyo görevi</b>
            <span class="small muted">FSRS kartlarına etki etmez; tamamladığında programa kaldığın yerden dönebilirsin.</span>
          </div>
          <div class="sniper-serit-islem">
            <button type="button" class="btn primary small" id="studyo-plana-don">Tamamlandı · Programa dön</button>
            <button type="button" class="btn small" id="studyo-plana-bekle">Geri dön</button>
          </div>
        </div>`
      : '';

    $('#app').innerHTML = `
      <div class="studyo-kabuk">
        ${planDonusHtml}
        <div class="studyo-ust">
          <div>
            <h1 class="ekran-baslik">Antrenman Stüdyosu</h1>
            <p class="small muted" style="margin:4px 0 0">Goethe B2 üretim, konuşma, okuma/dinleme, hız refleksi ve hata analizi modülleri.</p>
          </div>
          <div class="studyo-sekmeler" role="tablist" aria-label="Stüdyo modülleri">
            ${sekmeler.map(([id, ad]) => `<button type="button" role="tab" aria-selected="${aktifSekme === id}" class="studyo-tab${aktifSekme === id ? ' on' : ''}" data-st-tab="${id}">${ad}</button>`).join('')}
          </div>
        </div>
        <div id="studyo-icerik"></div>
      </div>`;

    $('#studyo-plana-don')?.addEventListener('click', () => globalThis.planStudyoDonusIsle?.({ tamamlandi: true }));
    $('#studyo-plana-bekle')?.addEventListener('click', () => globalThis.planStudyoDonusIsle?.({ tamamlandi: false }));

    document.querySelectorAll('[data-st-tab]').forEach(btn => {
      btn.onclick = () => {
        aktifSekme = btn.dataset.stTab;
        studyoEkran(aktifSekme);
      };
    });
    try { document.querySelector('.studyo-tab.on')?.scrollIntoView?.({ inline: 'center', block: 'nearest' }); } catch {}

    const kutu = $('#studyo-icerik');
    if (aktifSekme === 'konusma') konusmaModuluCiz(kutu);
    else if (aktifSekme === 'okuma') okumaModuluCiz(kutu, secenek?.parcaId || null);
    else if (aktifSekme === 'sprint') sprintModuluCiz(kutu);
    else if (aktifSekme === 'yazma') {
      if (typeof globalThis.yazmaEkran === 'function') globalThis.yazmaEkran(kutu);
      else kutu.innerHTML = '<div class="panel"><p class="muted">Yazma modülü yüklenemedi.</p></div>';
    }
    else if (aktifSekme === 'b2sinav') {
      if (globalThis.b2Sinav?.ciz) globalThis.b2Sinav.ciz(kutu, secenek);
      else kutu.innerHTML = '<div class="panel"><p class="muted">B2 Sınav Merkezi yüklenemedi.</p></div>';
    }
    else dnaKocModuluCiz(kutu);
  }

  const AKICILIK_SURELER = {
    kolay: { ad: 'Başlangıç · Çok Kolay (45→35→25 sn)', turlar: [45, 35, 25] },
    standart: { ad: 'Standart 4/3/2 (90→60→45 sn)', turlar: [90, 60, 45] },
  };

  const AKICILIK_KONULARI = [
    {
      id: 'a1-kendini-tanit',
      seviye: 'A1',
      baslik: 'Kendini tanıt',
      soruTr: 'Adını, nereli olduğunu, nerede yaşadığını, mesleğini ve bir hobini kısaca anlat.',
      plan: [
        'Adını ve yaşını / şehrini söyle',
        'Ne iş yaptığını veya ne okuduğunu ekle',
        'Hangi dilleri konuştuğunu belirt',
        'Boş zamanında ne sevdiğini söyle',
      ],
      baslaticilar: [
        { de: 'Hallo, ich heiße … und komme aus …', tr: 'Merhaba, adım … ve …lıyım' },
        { de: 'Ich wohne jetzt in …', tr: 'Şu an …da yaşıyorum' },
        { de: 'Ich arbeite als … / Ich studiere …', tr: '… olarak çalışıyorum / … okuyorum' },
        { de: 'In meiner Freizeit … ich gern.', tr: 'Boş zamanımda … yapmayı severim' },
      ],
      kelimeler: [
        { de: 'wohnen', tr: 'yaşamak' },
        { de: 'arbeiten', tr: 'çalışmak' },
        { de: 'lernen', tr: 'öğrenmek' },
        { de: 'sprechen', tr: 'konuşmak' },
        { de: 'die Freizeit', tr: 'boş zaman' },
        { de: 'gern', tr: 'severek' },
        { de: 'seit einem Jahr', tr: 'bir yıldır' },
      ],
      ornek: {
        de: 'Hallo, ich heiße Deniz und komme aus Ankara. Ich wohne jetzt in Berlin und arbeite als Ingenieur. Ich spreche Türkisch, Englisch und lerne Deutsch. In meiner Freizeit koche ich gern und spiele Fußball.',
        tr: 'Merhaba, adım Deniz ve Ankaralıyım. Şu an Berlin’de yaşıyorum ve mühendis olarak çalışıyorum. Türkçe, İngilizce konuşuyorum ve Almanca öğreniyorum. Boş zamanımda yemek yapmayı severim ve futbol oynarım.',
      },
    },
    {
      id: 'a1-sabah-rutini',
      seviye: 'A1',
      baslik: 'Sabah rutinin',
      soruTr: 'Sabah saat kaçta kalktığını, kahvaltıda ne yediğini ve işe/okula nasıl gittiğini anlat.',
      plan: [
        'Saat kaçta uyandığını söyle',
        'Kahvaltıda ne yiyip içtiğini ekle',
        'Evden ne zaman çıktığını ve nasıl gittiğini anlat',
      ],
      baslaticilar: [
        { de: 'Ich stehe meistens um … Uhr auf.', tr: 'Çoğunlukla saat …da kalkarım' },
        { de: 'Zuerst … ich und dann frühstücke ich.', tr: 'Önce … yaparım, sonra kahvaltı ederim' },
        { de: 'Zum Frühstück esse ich … und trinke …', tr: 'Kahvaltıda … yerim ve … içerim' },
        { de: 'Danach fahre ich mit … zur Arbeit.', tr: 'Ardından … ile işe giderim' },
      ],
      kelimeler: [
        { de: 'aufstehen', tr: 'kalkmak' },
        { de: 'duschen', tr: 'duş almak' },
        { de: 'frühstücken', tr: 'kahvaltı yapmak' },
        { de: 'der Kaffee', tr: 'kahve' },
        { de: 'das Brot', tr: 'ekmek' },
        { de: 'die U-Bahn', tr: 'metro' },
        { de: 'pünktlich', tr: 'dakik' },
      ],
      ornek: {
        de: 'Von Montag bis Freitag stehe ich um sieben Uhr auf. Zuerst dusche ich kurz und trinke eine Tasse Kaffee. Zum Frühstück esse ich oft Brot mit Käse. Um acht Uhr fahre ich mit der U-Bahn ins Büro.',
        tr: 'Pazartesiden cumaya saat yedide kalkarım. Önce kısa bir duş alır ve bir fincan kahve içerim. Kahvaltıda sıkça peynirli ekmek yerim. Saat sekizde metroyla ofise giderim.',
      },
    },
    {
      id: 'a1-aile-ev',
      seviye: 'A1',
      baslik: 'Ailen ve evin',
      soruTr: 'Ailenden birkaç kişiyi ve yaşadığın evi/daireyi kısaca tarif et.',
      plan: [
        'Ailenin kaç kişilik olduğunu veya kardeşlerini söyle',
        'Dairenin büyüklüğünü ve odalarını anlat',
        'Evde en sevdiğin yeri söyle',
      ],
      baslaticilar: [
        { de: 'Meine Familie ist groß / klein.', tr: 'Ailem kalabalık / küçük' },
        { de: 'Ich habe … Geschwister.', tr: '… kardeşim var' },
        { de: 'Unsere Wohnung hat … Zimmer und …', tr: 'Dairemizin … odası ve … var' },
        { de: 'Am liebsten bin ich im …', tr: 'En çok …da olmayı severim' },
      ],
      kelimeler: [
        { de: 'die Eltern', tr: 'anne baba' },
        { de: 'der Bruder', tr: 'erkek kardeş' },
        { de: 'die Schwester', tr: 'kız kardeş' },
        { de: 'die Wohnung', tr: 'daire' },
        { de: 'das Wohnzimmer', tr: 'oturma odası' },
        { de: 'hell', tr: 'aydınlık' },
        { de: 'der Balkon', tr: 'balkon' },
      ],
      ornek: {
        de: 'Ich habe eine kleine Familie und eine Schwester. Meine Eltern wohnen noch in Izmir. Ich wohne jetzt in einer hellen Wohnung mit zwei Zimmern. Sie hat auch einen kleinen Balkon. Am liebsten sitze ich abends im Wohnzimmer.',
        tr: 'Küçük bir ailem ve bir kız kardeşim var. Annem ve babam hâlâ İzmir’de yaşıyor. Ben şimdi iki odalı aydınlık bir dairede oturuyorum. Küçük bir balkonu da var. Akşamları en çok oturma odasında oturmayı severim.',
      },
    },
    {
      id: 'a1-yiyecek-icecek',
      seviye: 'A1',
      baslik: 'En sevdiğin yiyecek ve içecek',
      soruTr: 'Neleri severek yiyip içtiğini, evde mi dışarıda mı yemek yediğini anlat.',
      plan: [
        'En sevdiğin yemeği ve içeceği söyle',
        'Neleri hiç sevmediğini ekle',
        'Hafta sonu nerede yemek yediğini anlat',
      ],
      baslaticilar: [
        { de: 'Mein Lieblingsessen ist …', tr: 'En sevdiğim yemek …' },
        { de: 'Ich trinke sehr gern …', tr: '… içmeyi çok severim' },
        { de: 'Ich mag … nicht so gern.', tr: '… pek sevmem' },
        { de: 'Am Wochenende koche ich … / gehe ich …', tr: 'Hafta sonu … pişiririm / … giderim' },
      ],
      kelimeler: [
        { de: 'schmecken', tr: 'lezzetli gelmek' },
        { de: 'kochen', tr: 'yemek pişirmek' },
        { de: 'das Gemüse', tr: 'sebze' },
        { de: 'das Wasser', tr: 'su' },
        { de: 'lecker', tr: 'lezzetli' },
        { de: 'das Restaurant', tr: 'restoran' },
        { de: 'frisch', tr: 'taze' },
      ],
      ornek: {
        de: 'Mein Lieblingsessen ist frischer Fisch mit Salat. Dazu trinke ich meistens Wasser oder Tee. Süße Kuchen mag ich nicht so gern. Unter der Woche koche ich abends zu Hause, aber am Sonntag gehe ich gern ins Restaurant.',
        tr: 'En sevdiğim yemek salatalı taze balık. Yanında çoğunlukla su veya çay içerim. Tatlı pastaları pek sevmem. Hafta içi akşamları evde yemek pişiririm ama pazar günü restorana gitmeyi severim.',
      },
    },
    {
      id: 'a2-dun-ne-yaptin',
      seviye: 'A2',
      baslik: 'Dün ne yaptın?',
      soruTr: 'Dün günün nasıl geçtiğini Perfekt zamanla (haben/sein) sırasıyla anlat.',
      plan: [
        'Dün sabah ne yaptığını söyle',
        'Öğlen veya öğleden sonra nereye gittiğini ekle',
        'Akşam gününü nasıl bitirdiğini anlat',
      ],
      baslaticilar: [
        { de: 'Gestern bin ich um … Uhr aufgestanden.', tr: 'Dün saat …da kalktım' },
        { de: 'Am Vormittag habe ich … gemacht.', tr: 'Öğleden önce … yaptım' },
        { de: 'Danach bin ich zu … gegangen / gefahren.', tr: 'Ardından …a gittim' },
        { de: 'Am Abend habe ich noch …', tr: 'Akşam biraz daha … yaptım' },
      ],
      kelimeler: [
        { de: 'aufgestanden', tr: 'kalktı' },
        { de: 'gearbeitet', tr: 'çalıştı' },
        { de: 'eingekauft', tr: 'alışveriş yaptı' },
        { de: 'getroffen', tr: 'buluştu' },
        { de: 'gegessen', tr: 'yedi' },
        { de: 'müde', tr: 'yorgun' },
        { de: 'spät', tr: 'geç' },
      ],
      ornek: {
        de: 'Gestern bin ich früh aufgestanden und habe bis Mittag zu Hause gearbeitet. Nach dem Essen bin ich in die Stadt gefahren und habe einen Freund getroffen. Wir haben zusammen Kaffee getrunken. Am Abend habe ich noch ein Buch gelesen und bin früh schlafen gegangen.',
        tr: 'Dün erken kalktım ve öğlene kadar evde çalıştım. Yemekten sonra şehir merkezine gittim ve bir arkadaşımla buluştum. Birlikte kahve içtik. Akşam biraz kitap okudum ve erken yattım.',
      },
    },
    {
      id: 'a2-hafta-sonu-plani',
      seviye: 'A2',
      baslik: 'Hafta sonu planın',
      soruTr: 'Bu hafta sonu hava durumuna göre neler yapmak istediğini anlat.',
      plan: [
        'Cumartesi günü için planını söyle',
        'Hava güzel olursa / yağmur yağarsa alternatifini ekle',
        'Pazar gününü nasıl geçireceğini anlat',
      ],
      baslaticilar: [
        { de: 'Am Wochenende möchte ich …', tr: 'Hafta sonu … istiyorum' },
        { de: 'Wenn das Wetter schön ist, … ich …', tr: 'Hava güzel olursa … yaparım' },
        { de: 'Sonst bleibe ich zu Hause und …', tr: 'Yoksa evde kalır ve … yaparım' },
        { de: 'Am Sonntag will ich mich ausruhen.', tr: 'Pazar günü dinlenmek istiyorum' },
      ],
      kelimeler: [
        { de: 'ausruhen', tr: 'dinlenmek' },
        { de: 'spazieren gehen', tr: 'yürüyüşe çıkmak' },
        { de: 'besuchen', tr: 'ziyaret etmek' },
        { de: 'das Wetter', tr: 'hava durumu' },
        { de: 'vielleicht', tr: 'belki' },
        { de: 'planen', tr: 'planlamak' },
        { de: 'genießen', tr: 'tadını çıkarmak' },
      ],
      ornek: {
        de: 'Dieses Wochenende möchte ich endlich einmal länger schlafen. Wenn das Wetter schön ist, gehe ich am Samstag im Park spazieren und besuche meine Tante. Falls es regnet, bleibe ich zu Hause und sehe einen guten Film. Am Sonntag bereite ich alles für die neue Woche vor.',
        tr: 'Bu hafta sonu nihayet biraz daha uzun uyumak istiyorum. Hava güzel olursa cumartesi parkta yürüyüşe çıkıp teyzemi ziyaret edeceğim. Yağmur yağarsa evde kalıp güzel bir film izlerim. Pazar günü ise yeni hafta için her şeyi hazırlarım.',
      },
    },
    {
      id: 'a2-sehirde-ulasim',
      seviye: 'A2',
      baslik: 'Şehrinde ulaşım',
      soruTr: 'Yaşadığın şehirde toplu taşımayı, bisikleti veya arabayı nasıl kullandığını ve nedenini anlat.',
      plan: [
        'Genellikle hangi aracı kullandığını söyle',
        'Neden o aracı tercih ettiğini açıkla (weil / deshalb)',
        'Trafikle ilgili küçük bir sorun veya öneri ekle',
      ],
      baslaticilar: [
        { de: 'In meiner Stadt fahre ich meistens mit …', tr: 'Şehrimde çoğunlukla … ile giderim' },
        { de: 'Ich nehme die Bahn, weil …', tr: 'Treni tercih ederim çünkü …' },
        { de: 'Deshalb brauche ich fast nie …', tr: 'Bu yüzden neredeyse hiç … gerekmez' },
        { de: 'Nur am Morgen ist es manchmal …', tr: 'Sadece sabahları bazen … olur' },
      ],
      kelimeler: [
        { de: 'die Straßenbahn', tr: 'tramvay' },
        { de: 'das Fahrrad', tr: 'bisiklet' },
        { de: 'umsteigen', tr: 'aktarma yapmak' },
        { de: 'der Stau', tr: 'trafik sıkışıklığı' },
        { de: 'günstig', tr: 'uygun fiyatlı' },
        { de: 'bequem', tr: 'rahat' },
        { de: 'umweltfreundlich', tr: 'çevre dostu' },
      ],
      ornek: {
        de: 'In meiner Stadt fahre ich fast immer mit der U-Bahn oder dem Fahrrad. Das ist viel schneller als das Auto, weil es morgens oft Stau gibt. Außerdem ist die Monatskarte ziemlich günstig. Nur wenn es stark regnet, nehme ich lieber den Bus.',
        tr: 'Şehrimde neredeyse her zaman metroyla veya bisikletle giderim. Bu arabadan çok daha hızlıdır çünkü sabahları sık sık trafik olur. Ayrıca aylık bilet oldukça uygundur. Sadece şiddetli yağmur yağdığında otobüse binmeyi tercih ederim.',
      },
    },
    {
      id: 'b1-is-egitim',
      seviye: 'B1',
      baslik: 'İş veya eğitim hayatın',
      soruTr: 'Günlük iş/okul sorumluluklarını, seni en çok neyin motive ettiğini ve gelecek hedefini anlat.',
      plan: [
        'Şu anki işini veya eğitim alanını tanıt',
        'Seni en çok memnun eden ve zorlayan bir yönü söyle',
        'Önümüzdeki yıl için bir hedefini paylaş',
      ],
      baslaticilar: [
        { de: 'Beruflich beschäftige ich mich vor allem mit …', tr: 'Mesleki olarak özellikle … ile ilgileniyorum' },
        { de: 'Besonders interessant finde ich, dass …', tr: 'Özellikle … olmasını ilginç buluyorum' },
        { de: 'Manchmal ist es zwar stressig, aber …', tr: 'Bazen stresli olsa da …' },
        { de: 'In Zukunft möchte ich … verbessern.', tr: 'Gelecekte … geliştirmek istiyorum' },
      ],
      kelimeler: [
        { de: 'die Aufgabe', tr: 'görev' },
        { de: 'die Erfahrung', tr: 'deneyim' },
        { de: 'zusammenarbeiten', tr: 'birlikte çalışmak' },
        { de: 'verantwortlich', tr: 'sorumlu' },
        { de: 'sich weiterbilden', tr: 'kendini geliştirmek' },
        { de: 'das Ziel', tr: 'hedef' },
        { de: 'erreichen', tr: 'ulaşmak' },
      ],
      ornek: {
        de: 'Beruflich arbeite ich in einem Projektteam und bin für die Organisation von Terminen verantwortlich. Besonders schätze ich die Zusammenarbeit mit meinen Kollegen. Manchmal gibt es zwar viel Druck vor Abgabeterminen, aber genau dadurch lerne ich schnell dazu. Mein Ziel für dieses Jahr ist es, das B2-Zertifikat zu bestehen.',
        tr: 'Mesleki olarak bir proje ekibinde çalışıyorum ve randevuların organizasyonundan sorumluyum. Özellikle meslektaşlarımla iş birliğine değer veriyorum. Bazen teslim tarihleri öncesi baskı olsa da tam da bu sayede hızlıca yeni şeyler öğreniyorum. Bu yılki hedefim B2 sertifikasını geçmek.',
      },
    },
    {
      id: 'b1-saglikli-yasam',
      seviye: 'B1',
      baslik: 'Sağlıklı yaşam ve spor',
      soruTr: 'Sağlıklı kalmak için neler yaptığını ve iyi bir denge kurmanın neden zor ya da kolay olduğunu anlat.',
      plan: [
        'Haftada ne kadar hareket ettiğini söyle',
        'Beslenme ve uyku alışkanlıklarından bahset',
        'İş ile dinlenme arasında nasıl denge kurduğunu ekle',
      ],
      baslaticilar: [
        { de: 'Um gesund zu bleiben, versuche ich …', tr: 'Sağlıklı kalmak için … çalışıyorum' },
        { de: 'Es ist mir wichtig, regelmäßig …', tr: 'Düzenli olarak … benim için önemli' },
        { de: 'Obwohl ich wenig Zeit habe, …', tr: 'Az vaktim olmasına rağmen …' },
        { de: 'Meiner Meinung nach gehört auch … dazu.', tr: 'Bence buna … da dâhildir' },
      ],
      kelimeler: [
        { de: 'die Gesundheit', tr: 'sağlık' },
        { de: 'sich bewegen', tr: 'hareket etmek' },
        { de: 'die Ernährung', tr: 'beslenme' },
        { de: 'ausreichend', tr: 'yeterli' },
        { de: 'der Stress', tr: 'stres' },
        { de: 'achten auf', tr: 'dikkat etmek' },
        { de: 'entspannen', tr: 'rahatlamak' },
      ],
      ornek: {
        de: 'Um gesund zu bleiben, achte ich auf ausreichenden Schlaf und gehe zweimal pro Woche laufen. Obwohl der Alltag manchmal hektisch ist, versuche ich, jeden Tag wenigstens zwanzig Minuten zu Fuß zu gehen. Außerdem koche ich öfter frisch, statt Fertiggerichte zu kaufen. So fühle ich mich deutlich fitter.',
        tr: 'Sağlıklı kalmak için yeterli uykuya dikkat ediyorum ve haftada iki kez koşuya çıkıyorum. Günlük hayat bazen yoğun olsa da her gün en az yirmi dakika yürümeye çalışıyorum. Ayrıca hazır yemek almak yerine daha sık taze yemek pişiriyorum. Böylece kendimi belirgin şekilde daha zinde hissediyorum.',
      },
    },
    {
      id: 'b1-tatil-anisi',
      seviye: 'B1',
      baslik: 'Güzel bir tatil anın',
      soruTr: 'Unutamadığın bir geziyi veya tatili (nerede, kimle, ne oldu) hikâye gibi anlat.',
      plan: [
        'Nereye ve ne zaman gittiğini söyle',
        'Orada neler gördüğünü veya yaptığını anlat',
        'Neden bu tatili unutamadığını açıkla',
      ],
      baslaticilar: [
        { de: 'Vor … Jahren habe ich eine Reise nach … gemacht.', tr: '… yıl önce …a bir seyahat yaptım' },
        { de: 'Besonders beeindruckt hat mich …', tr: 'Beni özellikle … etkiledi' },
        { de: 'Jeden Tag haben wir … entdeckt.', tr: 'Her gün … keşfettik' },
        { de: 'Diese Reise werde ich nie vergessen, weil …', tr: 'Bu seyahati asla unutmayacağım çünkü …' },
      ],
      kelimeler: [
        { de: 'die Reise', tr: 'seyahat' },
        { de: 'entdecken', tr: 'keşfetmek' },
        { de: 'beeindruckend', tr: 'etkileyici' },
        { de: 'die Landschaft', tr: 'manzara, doğa' },
        { de: 'erleben', tr: 'deneyimlemek' },
        { de: 'gemütlich', tr: 'samimi, rahat' },
        { de: 'unvergesslich', tr: 'unutulmaz' },
      ],
      ornek: {
        de: 'Vor zwei Jahren bin ich mit Freunden nach München und in die Alpen gefahren. Am ersten Tag haben wir die Altstadt besichtigt und abends im Biergarten gegessen. Besonders beeindruckt haben mich die klaren Seen in den Bergen. Es war ein ruhiger, aber unvergesslicher Urlaub.',
        tr: 'İki yıl önce arkadaşlarla Münih’e ve Alplere gittim. İlk gün eski şehri gezdik ve akşam açık hava restoranında yemek yedik. Beni özellikle dağlardaki berrak göller çok etkiledi. Sakin ama unutulmaz bir tatildi.',
      },
    },
    {
      id: 'b2-homeoffice',
      seviye: 'B2',
      baslik: 'Evden çalışma: artılar ve eksiler',
      soruTr: 'Homeoffice modelinin avantajlarını, risklerini ve kişisel görüşünü dengeli şekilde sun.',
      plan: [
        'Temel avantajı belirt (yol süresi, esneklik)',
        'Önemli bir dezavantajı vurgula (izolasyon, sınır)',
        'Kendi dengeli sonucunu söyle (hibrit model)',
      ],
      baslaticilar: [
        { de: 'Das Thema Homeoffice wird heute intensiv diskutiert.', tr: 'Evden çalışma konusu bugün yoğun şekilde tartışılıyor' },
        { de: 'Einerseits spart man viel Zeit, andererseits …', tr: 'Bir yandan çok zaman kazanılırken öte yandan …' },
        { de: 'Ein Nachteil besteht darin, dass …', tr: 'Bir dezavantajı şudur ki …' },
        { de: 'Meiner Ansicht nach wäre ein Hybridmodell ideal.', tr: 'Benim görüşüme göre hibrit bir model ideal olurdu' },
      ],
      kelimeler: [
        { de: 'der Vorteil', tr: 'avantaj' },
        { de: 'der Nachteil', tr: 'dezavantaj' },
        { de: 'die Flexibilität', tr: 'esneklik' },
        { de: 'der Austausch', tr: 'fikir alışverişi' },
        { de: 'trennen', tr: 'ayırmak' },
        { de: 'ausgewogen', tr: 'dengeli' },
        { de: 'das Arbeitsmodell', tr: 'çalışma modeli' },
      ],
      ornek: {
        de: 'Das Arbeiten im Homeoffice bietet ohne Zweifel große Flexibilität, da der tägliche Arbeitsweg entfällt. Einerseits lässt sich so Beruf und Familie besser vereinbaren. Andererseits fehlt oft der direkte Austausch mit Kolleginnen und Kollegen, und Arbeit und Freizeit verschwimmen leicht. Deshalb halte ich eine Kombination aus Büro und Homeoffice für die beste Lösung.',
        tr: 'Evden çalışma şüphesiz büyük esneklik sunar, çünkü günlük işe gidiş geliş ortadan kalkar. Bir yandan iş ve aile daha iyi birleştirilebilir. Öte yandan meslektaşlarla doğrudan iletişim eksik kalır ve iş ile boş zaman kolayca birbirine karışır. Bu nedenle ofis ve evden çalışmanın birleşimini en iyi çözüm olarak görüyorum.',
      },
    },
    {
      id: 'b2-buyuk-kucuk-sehir',
      seviye: 'B2',
      baslik: 'Büyük şehir mi küçük şehir mi?',
      soruTr: 'Büyük şehirde ve küçük şehirde yaşamanın farklarını karşılaştırıp kendi tercihini gerekçelendir.',
      plan: [
        'Büyük şehrin sunduğu imkânları söyle',
        'Küçük şehrin veya kasabanın güçlü yönlerini karşılaştır',
        'Şu anki yaşam dönemin için hangisini seçtiğini açıkla',
      ],
      baslaticilar: [
        { de: 'Im Vergleich zu einer Kleinstadt bietet die Großstadt …', tr: 'Küçük bir şehirle kıyaslandığında büyük şehir … sunar' },
        { de: 'Dafür punktet das Leben auf dem Land mit …', tr: 'Buna karşılık kırsal/küçük şehir yaşamı … ile öne çıkar' },
        { de: 'Für mich persönlich spielt … eine größere Rolle.', tr: 'Benim için kişisel olarak … daha büyük rol oynar' },
        { de: 'Zusammenfassend lässt sich sagen, dass …', tr: 'Özetle denebilir ki …' },
      ],
      kelimeler: [
        { de: 'die Infrastruktur', tr: 'altyapı' },
        { de: 'die Miete', tr: 'kira' },
        { de: 'das Angebot', tr: 'imkân, seçenek' },
        { de: 'die Ruhe', tr: 'sakinlik' },
        { de: 'im Vergleich zu', tr: 'ile kıyaslandığında' },
        { de: 'entscheidend', tr: 'belirleyici' },
        { de: 'die Lebensqualität', tr: 'yaşam kalitesi' },
      ],
      ornek: {
        de: 'Eine Großstadt überzeugt vor allem durch ihre vielfältigen Berufschancen, kulturellen Angebote und eine gute Infrastruktur. Allerdings sind die Mieten dort sehr hoch und der Alltag ist oft laut. Eine kleinere Stadt bietet dagegen mehr Ruhe, niedrigere Kosten und kürzere Wege. Für mich hängt die Entscheidung stark von der Lebensphase ab.',
        tr: 'Büyük şehir özellikle çeşitli iş fırsatları, kültürel imkânları ve iyi altyapısıyla ikna eder. Ancak orada kiralar çok yüksektir ve günlük hayat çoğu zaman gürültülüdür. Küçük bir şehir ise buna karşılık daha fazla sakinlik, daha düşük maliyetler ve kısa mesafeler sunar. Bence karar büyük ölçüde yaşam dönemine bağlıdır.',
      },
    },
  ];

  function akicilikYardimSeviyesi(turNo, manuelTam = false) {
    const n = Number(turNo) || 0;
    const etiket = n === 0 ? 'Hazırlık · Tam Destek'
      : manuelTam ? `${n}. Tur · Tam Yardım Açık`
      : n === 1 ? '1. Tur · Tam Yardım'
      : n === 2 ? '2. Tur · Orta Yardım'
      : '3. Tur · Serbest Akıcılık';
    return {
      plan: true,
      kelimeler: Boolean(manuelTam || n <= 2),
      baslaticilar: Boolean(manuelTam || n <= 1),
      ornek: Boolean(manuelTam || n === 0),
      etiket,
    };
  }

  function akicilikHizHesapla(metin, gecenSn) {
    const kelimeSayisi = String(metin || '').trim().split(/\s+/).filter(Boolean).length;
    const sn = Number(gecenSn) > 0 ? Number(gecenSn) : 0;
    const kelimeDk = sn > 0 ? Math.round((kelimeSayisi * 60) / sn) : 0;
    return { kelimeSayisi, kelimeDk };
  }

  function sesKayitDestegi(ortam = globalThis) {
    return Boolean(ortam?.navigator?.mediaDevices?.getUserMedia && typeof ortam?.MediaRecorder === 'function');
  }

  function sesKayitYoneticiOlustur({ ortam = globalThis, onDurum = null, onDegisti = null } = {}) {
    let recorder = null;
    let stream = null;
    let parcalar = [];
    let kayitUrl = '';
    let oynatici = null;
    let kaydediyor = false;
    let sira = 0;

    const bildir = msg => { try { onDurum?.(msg || ''); } catch {} };
    const degisti = () => { try { onDegisti?.({ kaydediyor, kayitli: Boolean(kayitUrl) }); } catch {} };

    const akisDurdur = () => {
      if (stream) {
        try { stream.getTracks?.().forEach(t => { try { t.stop?.(); } catch {} }); } catch {}
        stream = null;
      }
    };

    const oynatmaDurdur = () => {
      if (oynatici) {
        try { oynatici.onended = null; oynatici.onerror = null; oynatici.pause?.(); } catch {}
        oynatici = null;
      }
    };

    const urlIptal = () => {
      if (kayitUrl) {
        try { ortam?.URL?.revokeObjectURL?.(kayitUrl); } catch {}
        kayitUrl = '';
      }
    };

    const hataMesaji = e => {
      const ad = e?.name || '';
      if (ad === 'NotAllowedError' || ad === 'PermissionDeniedError') {
        return 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verip tekrar deneyebilirsin.';
      }
      if (ad === 'NotFoundError' || ad === 'DevicesNotFoundError') {
        return 'Bağlı bir mikrofon bulunamadı.';
      }
      return 'Ses kaydı başlatılamadı.';
    };

    const baslat = async () => {
      if (!sesKayitDestegi(ortam)) {
        bildir('Bu tarayıcı ses kaydını (MediaRecorder) desteklemiyor.');
        return false;
      }
      const aktifSira = ++sira;
      oynatmaDurdur();
      if (recorder && kaydediyor) {
        try { recorder.stop?.(); } catch {}
      }
      akisDurdur();
      urlIptal();
      parcalar = [];
      let yeniAkis = null;
      try {
        yeniAkis = await ortam.navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        if (aktifSira !== sira) return false;
        kaydediyor = false;
        bildir(hataMesaji(e));
        degisti();
        return false;
      }
      if (aktifSira !== sira) {
        try { yeniAkis?.getTracks?.().forEach(t => { try { t.stop?.(); } catch {} }); } catch {}
        return false;
      }
      try {
        const mime = typeof ortam.MediaRecorder?.isTypeSupported === 'function'
          ? (['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(m => ortam.MediaRecorder.isTypeSupported(m)) || '')
          : '';
        const rec = mime ? new ortam.MediaRecorder(yeniAkis, { mimeType: mime }) : new ortam.MediaRecorder(yeniAkis);
        stream = yeniAkis;
        recorder = rec;
        kaydediyor = true;
        rec.ondataavailable = ev => {
          if (aktifSira !== sira) return;
          if (ev?.data && (ev.data.size === undefined || ev.data.size > 0)) parcalar.push(ev.data);
        };
        rec.onstop = () => {
          const kapatan = recorder === rec;
          if (kapatan) recorder = null;
          akisDurdur();
          if (aktifSira !== sira) return;
          kaydediyor = false;
          if (parcalar.length && typeof ortam.Blob === 'function' && typeof ortam.URL?.createObjectURL === 'function') {
            const blob = new ortam.Blob(parcalar, { type: rec.mimeType || mime || 'audio/webm' });
            urlIptal();
            kayitUrl = ortam.URL.createObjectURL(blob);
            bildir('Ses kaydın hazır (yalnız bu cihazda bellekte tutulur).');
          } else {
            bildir('Kayıt alınamadı; biraz daha uzun konuşup tekrar dene.');
          }
          degisti();
        };
        rec.onerror = () => {
          if (aktifSira !== sira) return;
          recorder = null;
          kaydediyor = false;
          akisDurdur();
          bildir('Ses kaydı sırasında bir hata oluştu.');
          degisti();
        };
        rec.start();
        bildir('Kayıt sürüyor… Bitirmek için Kaydı Durdur düğmesine bas.');
        degisti();
        return true;
      } catch (e) {
        try { yeniAkis?.getTracks?.().forEach(t => { try { t.stop?.(); } catch {} }); } catch {}
        recorder = null;
        stream = null;
        kaydediyor = false;
        bildir(hataMesaji(e));
        degisti();
        return false;
      }
    };

    const durdur = () => {
      if (!recorder || !kaydediyor) return false;
      const rec = recorder;
      try {
        rec.stop();
        return true;
      } catch {
        recorder = null;
        kaydediyor = false;
        akisDurdur();
        degisti();
        return false;
      }
    };

    const kendiCal = () => {
      if (!kayitUrl || typeof ortam.Audio !== 'function') return false;
      oynatmaDurdur();
      const a = new ortam.Audio(kayitUrl);
      oynatici = a;
      bildir('Kendi kaydın oynatılıyor…');
      a.onended = () => {
        if (oynatici !== a) return;
        oynatici = null;
        bildir('Kendi kaydın bitti.');
      };
      a.onerror = () => {
        if (oynatici !== a) return;
        oynatici = null;
        bildir('Kayıt oynatılamadı.');
      };
      try {
        const p = a.play();
        if (p && typeof p.catch === 'function') p.catch(() => {
          if (oynatici === a) { oynatici = null; bildir('Kayıt oynatılamadı.'); }
        });
        return true;
      } catch {
        oynatici = null;
        bildir('Kayıt oynatılamadı.');
        return false;
      }
    };

    const yanYanaCal = modelOynatFn => {
      if (!kayitUrl || typeof modelOynatFn !== 'function') return false;
      oynatmaDurdur();
      const aktifSira = ++sira;
      bildir('Önce model ses çalıyor…');
      try {
        modelOynatFn(() => {
          if (aktifSira !== sira || !kayitUrl) return;
          bildir('Şimdi kendi kaydın çalıyor…');
          kendiCal();
        });
        return true;
      } catch {
        bildir('Model ses oynatılamadı.');
        return false;
      }
    };

    const sil = () => {
      sira++;
      oynatmaDurdur();
      if (recorder) {
        const rec = recorder;
        recorder = null;
        try { rec.ondataavailable = null; rec.onstop = null; rec.onerror = null; rec.stop?.(); } catch {}
      }
      akisDurdur();
      parcalar = [];
      kaydediyor = false;
      urlIptal();
      bildir('Kayıt silindi.');
      degisti();
    };

    const temizle = () => {
      sira++;
      oynatmaDurdur();
      if (recorder) {
        const rec = recorder;
        recorder = null;
        try { rec.ondataavailable = null; rec.onstop = null; rec.onerror = null; rec.stop?.(); } catch {}
      }
      akisDurdur();
      parcalar = [];
      kaydediyor = false;
      urlIptal();
    };

    return {
      baslat,
      durdur,
      kendiCal,
      yanYanaCal,
      sil,
      temizle,
      kaydediyorMu: () => kaydediyor,
      kayitliMi: () => Boolean(kayitUrl),
      url: () => kayitUrl,
    };
  }

  function konusmaModuluCiz(kutu) {
    const aktifKartlar = D.sira.filter(k => !pasifMi(k));
    const mikVar = Boolean(globalThis.calismaYardim?.sesleYazmaDestegi?.());
    const kayitDestek = sesKayitDestegi();
    let mod = 'golgeleme';
    let havuz = konusmaHavuzuSec(aktifKartlar, D.durum, 12, mod);
    let sira = 0, hiz = 1.0, metinGizli = false, kalanSn = 300, sayacAcik = false;
    let skorlar = [];
    let aktifRec = null;
    let kayitDurumMetni = '';
    const kayitDurumGuncelle = () => {
      const btn = $('#kon-kayit', kutu);
      const dinleBtn = $('#kon-kayit-dinle', kutu);
      const yanBtn = $('#kon-yan-yana', kutu);
      const silBtn = $('#kon-kayit-sil', kutu);
      const durumEl = $('#kon-kayit-durum', kutu);
      const kay = kayitYon.kaydediyorMu();
      const varMi = kayitYon.kayitliMi();
      if (btn) {
        btn.setAttribute('aria-pressed', kay ? 'true' : 'false');
        btn.textContent = kay ? 'Kaydı Durdur' : 'Sesini Kaydet';
      }
      if (dinleBtn) dinleBtn.disabled = !varMi || kay;
      if (yanBtn) yanBtn.disabled = !varMi || kay;
      if (silBtn) silBtn.disabled = !varMi || kay;
      if (durumEl) durumEl.textContent = kayitDurumMetni;
    };
    const kayitYon = sesKayitYoneticiOlustur({
      onDurum: msg => { kayitDurumMetni = msg; kayitDurumGuncelle(); },
      onDegisti: () => kayitDurumGuncelle(),
    });

    const bitirRec = () => {
      if (aktifRec) {
        const rec = aktifRec;
        aktifRec = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try { if (typeof rec.abort === 'function') rec.abort(); else rec.stop(); } catch {}
      }
    };
    const kayitTemizle = () => {
      kayitYon.temizle();
      kayitDurumMetni = '';
      try { globalThis.sesMotoru?.durdur?.(); } catch {}
    };
    sesDurdurucu = () => { bitirRec(); kayitTemizle(); };

    const turOzetiCiz = (sebep = 'Tamamlandı') => {
      bitirRec();
      kayitTemizle();
      if (aktifZamanlayici) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; }
      const calisilan = Math.max(skorlar.filter(x => typeof x === 'number').length, Math.min(sira, havuz.length));
      const gecerli = skorlar.filter(x => typeof x === 'number');
      const ort = gecerli.length ? Math.round(gecerli.reduce((a, b) => a + b, 0) / gecerli.length) : 0;
      kutu.innerHTML = `<div class="panel bitti">
        <h2>Konuşma &amp; Gölgeleme Turu ${esc(sebep)}</h2>
        <div class="bitti-ozet">
          <div><b>${calisilan}</b><span>cümle çalışıldı</span></div>
          <div><b>%${ort}</b><span>ortalama eşleşme</span></div>
        </div>
        <div class="row" style="justify-content:center">
          <button class="btn primary" type="button" id="kon-yeniden">Yeni 5 dk Tur Başlat</button>
          <button class="btn" type="button" id="kon-b2-defter">B2 Sprechen Defterine Kaydet</button>
        </div>
      </div>`;
      $('#kon-yeniden', kutu).onclick = () => konusmaModuluCiz(kutu);
      $('#kon-b2-defter', kutu)?.addEventListener('click', () => ekranGoster('ilerleme', { b2Modul: 'sprechen' }));
    };

    const modaDon = (yeniMod) => {
      bitirRec();
      kayitTemizle();
      if (aktifZamanlayici) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; sayacAcik = false; }
      mod = yeniMod;
      if (mod === 'diyalog') return diyalogModuluCiz(kutu, modaDon);
      if (mod === 'telaffuz') return telaffuzModuluCiz(kutu, modaDon);
      if (mod === 'akicilik') return akicilikModuluCiz(kutu, modaDon);
      sesDurdurucu = () => { bitirRec(); kayitTemizle(); };
      havuz = konusmaHavuzuSec(aktifKartlar, D.durum, 12, mod);
      sira = 0;
      kalanSn = 300;
      sayacAcik = false;
      skorlar = [];
      ciz();
    };

    const ciz = () => {
      bitirRec();
      if (!havuz.length) {
        kutu.innerHTML = `<div class="panel studyo-kart">
          <div class="row spread" style="margin-bottom:12px">
            <div class="row" style="flex-wrap:wrap;gap:6px">
              <button type="button" class="btn small${mod === 'golgeleme' ? ' primary' : ''}" data-kon-mod="golgeleme">Gölgeleme (Dinle &amp; Tekrar Et)</button>
              <button type="button" class="btn small${mod === 'kur' ? ' primary' : ''}" data-kon-mod="kur">Konuşarak Kur (TR → DE)</button>
              <button type="button" class="btn small${mod === 'akicilik' ? ' primary' : ''}" data-kon-mod="akicilik">Akıcılık 4/3/2 (Kolay)</button>
              <button type="button" class="btn small${mod === 'diyalog' ? ' primary' : ''}" data-kon-mod="diyalog">Rol Yapma (10)</button>
              <button type="button" class="btn small${mod === 'telaffuz' ? ' primary' : ''}" data-kon-mod="telaffuz">Telaffuz (8 Çift)</button>
            </div>
          </div>
          <p class="muted">Aktif ünitelerde bu konuşma modu için uygun cümle bulunamadı; dilersen <b>Akıcılık 4/3/2</b>, <b>Rol Yapma (10)</b> veya <b>Telaffuz (8 Çift)</b> ile hemen çalışabilirsin.</p>
        </div>`;
        kutu.querySelectorAll('[data-kon-mod]').forEach(b => {
          b.onclick = () => {
            if (mod === b.dataset.konMod) return;
            modaDon(b.dataset.konMod);
          };
        });
        return;
      }
      if (sira >= havuz.length) {
        turOzetiCiz('Tamamlandı');
        return;
      }

      const oge = havuz[sira];
      const sessizBilgi = globalThis.sessizModMu?.()
        ? `<div class="sessiz-serit" style="margin-bottom:12px" role="status"><span class="small">Sessiz mod açık. Gölgeleme ses ve mikrofon gerektirir; sessiz çalışmak için Okuma, Refleks Hız Turu veya B2 Yazma sekmesini kullanabilir ya da Sesli moda geçebilirsin.</span><button type="button" class="btn small primary-soft" id="kon-sesli-ac">Sesli moda geç</button></div>`
        : '';
      kutu.innerHTML = `<div class="panel studyo-kart">
        ${sessizBilgi}
        <div class="row spread" style="margin-bottom:12px;flex-wrap:wrap;gap:6px">
          <div class="row" style="flex-wrap:wrap;gap:6px">
            <button type="button" class="btn small${mod === 'golgeleme' ? ' primary' : ''}" data-kon-mod="golgeleme">Gölgeleme (Dinle &amp; Tekrar Et)</button>
            <button type="button" class="btn small${mod === 'kur' ? ' primary' : ''}" data-kon-mod="kur">Konuşarak Kur (TR → DE)</button>
            <button type="button" class="btn small${mod === 'akicilik' ? ' primary' : ''}" data-kon-mod="akicilik">Akıcılık 4/3/2 (Kolay)</button>
            <button type="button" class="btn small${mod === 'diyalog' ? ' primary' : ''}" data-kon-mod="diyalog">Rol Yapma (10)</button>
            <button type="button" class="btn small${mod === 'telaffuz' ? ' primary' : ''}" data-kon-mod="telaffuz">Telaffuz (8 Çift)</button>
          </div>
          <span class="chip" id="kon-sure" aria-live="off">${sureFmt(kalanSn)} · ${sira + 1}/${havuz.length}</span>
        </div>

        <div class="kon-sahne">
          <div class="row spread" style="margin-bottom:8px">
            <span class="chip">${esc(uniteEtiketi(oge.kart.unite))}</span>
            <div class="row">
              <button type="button" class="btn small${hiz === 0.85 ? ' primary-soft' : ''}" data-kon-hiz="0.85">0.85x</button>
              <button type="button" class="btn small${hiz === 1.0 ? ' primary-soft' : ''}" data-kon-hiz="1.0">1.0x</button>
              ${mod === 'golgeleme' ? `<button type="button" class="btn small" id="kon-gizle">${metinGizli ? 'Metni Göster' : 'Kör Dinleme'}</button>` : ''}
            </div>
          </div>
          ${mod === 'golgeleme'
            ? `<div class="soru kon-cumle${metinGizli ? ' gizli' : ''}" lang="de">${esc(oge.de)}</div>
               ${oge.tr ? `<p class="small muted" style="margin:0 0 12px">${esc(oge.tr)}</p>` : ''}`
            : `<div class="soru kon-cumle">${esc(oge.tr)}</div>
               <p class="small muted" id="kon-hedef-gizli" style="margin:0 0 12px" hidden lang="de">Hedef: <b>${esc(oge.de)}</b></p>`}
          <div class="row" style="margin-top:10px">
            <button type="button" class="btn primary-soft" id="kon-dinle">${SES_SVG} ${mod === 'golgeleme' ? 'Dinle (Model Ses)' : 'Modeli Dinle'}</button>
            ${mikVar ? '<button type="button" class="btn primary mik-btn" id="kon-mik">Mikrofonla Konuş</button>' : ''}
          </div>
          <div class="kon-kayit-satir" aria-label="Kendi ses kaydı karşılaştırması">
            <button type="button" class="btn small" id="kon-kayit" aria-pressed="false"${kayitDestek ? '' : ' disabled'}>Sesini Kaydet</button>
            <button type="button" class="btn small" id="kon-kayit-dinle" disabled>Kendi Kaydını Dinle</button>
            <button type="button" class="btn small" id="kon-yan-yana" disabled>Model → Kendi Kaydım</button>
            <button type="button" class="btn small" id="kon-kayit-sil" disabled>Kaydı Sil</button>
          </div>
          <p class="small muted" id="kon-kayit-durum" role="status" style="margin:6px 0 0">${kayitDestek ? '' : 'Bu tarayıcı ses kaydını (MediaRecorder) desteklemiyor.'}</p>
          ${!mikVar ? '<p class="small muted" style="margin:10px 0 0">Bu tarayıcıda Web Speech mikrofonu bulunmuyor; cümleyi yüksek sesle söyleyip aşağıya yazarak ya da dinleyerek kontrol edebilirsin.</p>' : ''}
          <div class="row" style="margin-top:12px">
            <input class="giris" id="kon-girdi" style="font-size:16px;padding:10px 12px;flex:1" lang="de" autocomplete="off" spellcheck="false" placeholder="${mikVar ? 'Mikrofondan gelen metin burada görünür (istersen elle de yazabilirsin)…' : 'Yüksek sesle söyleyip buraya yazabilirsin…'}">
            <button type="button" class="btn" id="kon-karsilastir">Karşılaştır</button>
          </div>
          <div id="kon-sonuc" style="margin-top:12px" aria-live="polite"></div>
        </div>

        <div class="row spread" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
          <button type="button" class="btn small" id="kon-onceki"${sira === 0 ? ' disabled' : ''}>Önceki</button>
          <button type="button" class="btn primary" id="kon-sonraki">${sira + 1 === havuz.length ? 'Turu Bitir' : 'Sonraki Cümle'}</button>
        </div>
      </div>`;

      if (!sayacAcik) {
        sayacAcik = true;
        aktifZamanlayici = setInterval(() => {
          const el = $('#kon-sure', kutu);
          if (!el?.isConnected) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; return; }
          kalanSn = Math.max(0, kalanSn - 1);
          el.textContent = `${sureFmt(kalanSn)} · ${sira + 1}/${havuz.length}`;
          if (kalanSn === 0) {
            toast('5 dakikalık konuşma turu süresi doldu!');
            turOzetiCiz('Süresi Doldu');
          }
        }, 1000);
      }

      kutu.querySelectorAll('[data-kon-mod]').forEach(b => {
        b.onclick = () => {
          if (mod === b.dataset.konMod) return;
          modaDon(b.dataset.konMod);
        };
      });
      kutu.querySelectorAll('[data-kon-hiz]').forEach(b => {
        b.onclick = () => { hiz = parseFloat(b.dataset.konHiz); ciz(); };
      });
      $('#kon-sesli-ac', kutu)?.addEventListener('click', () => globalThis.sessizModAyarla?.(false));
      $('#kon-gizle', kutu)?.addEventListener('click', () => { metinGizli = !metinGizli; ciz(); });
      $('#kon-dinle', kutu).onclick = () => seslendir(oge.de, hiz);
      $('#kon-kayit', kutu)?.addEventListener('click', () => {
        if (kayitYon.kaydediyorMu()) kayitYon.durdur();
        else void kayitYon.baslat();
      });
      $('#kon-kayit-dinle', kutu)?.addEventListener('click', () => kayitYon.kendiCal());
      $('#kon-yan-yana', kutu)?.addEventListener('click', () => {
        kayitYon.yanYanaCal(bittiCb => seslendir(oge.de, hiz, { onBitti: bittiCb }));
      });
      $('#kon-kayit-sil', kutu)?.addEventListener('click', () => kayitYon.sil());
      kayitDurumGuncelle();

      const sonucCiz = metin => {
        const res = konusmaKarsilastir(metin, oge.oge?.cevaplar?.length ? oge.oge.cevaplar : oge.de);
        skorlar[sira] = res.yuzde;
        globalThis.beceriMotoru?.beceriOlayiKaydet?.({
          beceri: 'konusma',
          dogru: res.yuzde >= 70,
          yardimsiz: !metinGizli,
          uniteId: oge.kart?.unite?.id || null,
        });
        const sinif = res.yuzde >= 85 ? 'ok' : res.yuzde >= 55 ? 'mid' : 'bad';
        const gizliEl = $('#kon-hedef-gizli', kutu);
        if (gizliEl) gizliEl.hidden = false;
        $('#kon-sonuc', kutu).innerHTML = `<div class="sonuc ${sinif}">
          <div class="row spread"><div class="baslik">Konuşma Eşleşmesi: %${res.yuzde}</div><span class="small muted">${res.tamEslesme ? 'Mükemmel akıcılık!' : 'Yeşil: doğru · Kırmızı: eksik · Çizili: fazla'}</span></div>
          <div class="kon-diff" lang="de">${res.parcalar.map(p => `<span class="kon-parca kon-${p.durum}">${esc(p.metin)}</span>`).join(' ')}</div>
          <div class="small muted" style="margin-top:6px" lang="de">Hedef: <b>${esc(res.hedef || oge.de)}</b></div>
        </div>`;
      };

      $('#kon-karsilastir', kutu).onclick = () => {
        const val = $('#kon-girdi', kutu).value.trim();
        if (!val) return toast('Önce konuş ya da metin gir.');
        sonucCiz(val);
      };
      $('#kon-girdi', kutu).addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.repeat) {
          e.preventDefault();
          const val = e.target.value.trim();
          if (val) sonucCiz(val);
        }
      });

      const mikBtn = $('#kon-mik', kutu);
      if (mikBtn) {
        mikBtn.onclick = () => {
          if (aktifRec) { bitirRec(); mikBtn.classList.remove('dinliyor'); mikBtn.textContent = 'Mikrofonla Konuş'; return; }
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) return;
          const rec = new SR();
          aktifRec = rec;
          rec.lang = 'de-DE';
          rec.interimResults = false;
          rec.maxAlternatives = 1;
          mikBtn.classList.add('dinliyor');
          mikBtn.textContent = 'Dinleniyor… (Durdur)';
          const bitir = () => {
            if (aktifRec !== rec) return;
            aktifRec = null;
            mikBtn.classList.remove('dinliyor');
            mikBtn.textContent = 'Mikrofonla Konuş';
          };
          rec.onresult = ev => {
            if (aktifRec !== rec) return;
            const yazi = ev?.results?.[0]?.[0]?.transcript || '';
            if (yazi) {
              const gEl = $('#kon-girdi', kutu);
              if (gEl) gEl.value = yazi;
              sonucCiz(yazi);
            }
          };
          rec.onerror = ev => {
            if (aktifRec !== rec) return;
            bitir();
            if (ev?.error && ev.error !== 'aborted') toast('Mikrofon hatası: ' + ev.error);
          };
          rec.onend = bitir;
          try { rec.start(); } catch { bitir(); toast('Mikrofon başlatılamadı.'); }
        };
      }

      $('#kon-onceki', kutu).onclick = () => { if (sira > 0) { kayitTemizle(); sira--; ciz(); } };
      $('#kon-sonraki', kutu).onclick = () => { kayitTemizle(); sira++; ciz(); };
    };

    ciz();
  }

  const MINIMAL_CIFTLER = [
    {
      id: 'ich-ach',
      baslik: 'ich-Laut /ç/ ↔ ach-Laut /x/',
      ipucu: 'e, i, ä, ö, ü sonrası yumuşak ıslık (/ç/: ich); a, o, u, au sonrası gırtlaktan hırıltı (/x/: ach).',
      ciftler: [
        { a: 'ich', b: 'ach', trA: 'ben', trB: 'ah / ey' },
        { a: 'Bücher', b: 'Buch', trA: 'kitaplar', trB: 'kitap' },
        { a: 'Töchter', b: 'Tochter', trA: 'kız evlatlar', trB: 'kız evlat' },
      ],
    },
    {
      id: 'ue-u',
      baslik: 'ü (yuvarlak ön) ↔ u (arka)',
      ipucu: 'Almanca uzun ü Türkçedeki gibi ama dudaklar daha önde ve gergin; müssen (kısa) ↔ Muse (uzun) farkını dinle.',
      ciftler: [
        { a: 'müssen', b: 'Mus', trA: 'zorunda olmak', trB: 'püre' },
        { a: 'Tür', b: 'Tour', trA: 'kapı', trB: 'tur' },
        { a: 'kühl', b: 'Kugel', trA: 'serin', trB: 'küre / top' },
      ],
    },
    {
      id: 'oe-o',
      baslik: 'ö (yuvarlak ön) ↔ o (arka)',
      ipucu: 'Hören ile horchen arasındaki dudak açıklığını ve ünlü uzunluğunu ayırt et.',
      ciftler: [
        { a: 'schön', b: 'schon', trA: 'güzel', trB: 'zaten / çoktan' },
        { a: 'hören', b: 'Horn', trA: 'duymak', trB: 'korna / boynuz' },
        { a: 'Bögen', b: 'Bogen', trA: 'yaylar', trB: 'yay / kemer' },
      ],
    },
    {
      id: 'ie-ei',
      baslik: 'ie /iː/ ↔ ei /aɪ/',
      ipucu: 'ie uzun "i:" okunur (wie = vi:); ei "ay" okunur (wein = vayn). İkinci harf okunuşu ele verir.',
      ciftler: [
        { a: 'wieder', b: 'weiter', trA: 'tekrar', trB: 'daha ileri' },
        { a: 'sieben', b: 'Seide', trA: 'yedi', trB: 'ipek' },
        { a: 'Liebe', b: 'Leib', trA: 'sevgi', trB: 'beden' },
      ],
    },
    {
      id: 'sp-st',
      baslik: 'Başlangıç sp /ʃp/ & st /ʃt/',
      ipucu: 'Kelime veya kök başında sp/st "şp / şt" okunur; Türkçe gibi başına "i" ekleme!',
      ciftler: [
        { a: 'spielen', b: 'spät', trA: 'oynamak', trB: 'geç' },
        { a: 'stehen', b: 'Straße', trA: 'ayakta durmak', trB: 'cadde' },
        { a: 'Stadt', b: 'Staat', trA: 'şehir', trB: 'devlet' },
      ],
    },
    {
      id: 'auslaut',
      baslik: 'Auslautverhärtung (b/d/g → p/t/k)',
      ipucu: 'Hece sonunda b, d, g sertleşir (p, t, k): Rad = Rat okunur; çoğulda yumuşama geri gelir (Räder).',
      ciftler: [
        { a: 'Rad', b: 'Rat', trA: 'tekerlek / bisiklet', trB: 'tavsiye', esSesli: true },
        { a: 'Bund', b: 'bunt', trA: 'birlik / kemer', trB: 'renkli', esSesli: true },
        { a: 'Tag', b: 'Tage', trA: 'gün (sonu -k)', trB: 'günler (yumuşak -g)' },
        { a: 'Kind', b: 'Kinder', trA: 'çocuk (sonu -t)', trB: 'çocuklar (yumuşak -d)' },
      ],
    },
    {
      id: 'r-vok',
      baslik: 'r (gırtlak /ʁ/) ↔ -er (sesli /ɐ/)',
      ipucu: 'Hece başında r hafif küçük dil sesi; hece sonunda (-er) kısa "a" benzeri /ɐ/ olarak söylenip düşer.',
      ciftler: [
        { a: 'Bruder', b: 'rot', trA: 'erkek kardeş (-ɐ)', trB: 'kırmızı (başta /ʁ/)' },
        { a: 'lernen', b: 'Lehrer', trA: 'öğrenmek', trB: 'öğretmen' },
        { a: 'Wasser', b: 'Reise', trA: 'su', trB: 'seyahat' },
      ],
    },
    {
      id: 'vurgu-fiil',
      baslik: 'Ayrılabilir ↔ Ayrılamaz Vurgu',
      ipucu: 'Vurgu önekteyse fiil ayrılır (UMfahren = çarpıp devirmek); kökteyse ayrılmaz (umFAHREN = etrafından dolaşmak).',
      ciftler: [
        { a: 'UMfahren', b: 'umFAHREN', trA: 'çarpıp devirmek (ayrılır)', trB: 'etrafından dolaşmak (ayrılmaz)', esYazimli: true },
        { a: 'ÜBERsetzen', b: 'überSETZEN', trA: 'karşıya geçirmek (ayrılır)', trB: 'tercüme etmek (ayrılmaz)', esYazimli: true },
        { a: 'WIEDERholen', b: 'wiederHOLEN', trA: 'gidip geri getirmek (ayrılır)', trB: 'tekrar etmek (ayrılmaz)', esYazimli: true },
      ],
    },
  ];

  function minimalCiftTestUygunMu(cift) {
    return Boolean(cift && !cift.esSesli && !cift.esYazimli);
  }

  let diyalogKatalog = null;
  let diyalogPromise = null;

  function diyalogVeriYukle(json) {
    const liste = Array.isArray(json?.senaryolar) ? json.senaryolar : [];
    diyalogKatalog = liste;
    return liste.length;
  }

  async function diyalogHazirla() {
    if (diyalogKatalog) return diyalogKatalog;
    if (diyalogPromise) return diyalogPromise;
    if (typeof fetch !== 'function') return [];
    diyalogPromise = (async () => {
      try {
        const r = await fetch('./diyaloglar.json', { cache: 'no-store' });
        if (!r?.ok) return [];
        const j = await r.json();
        diyalogVeriYukle(j);
        return diyalogKatalog || [];
      } catch {
        return [];
      } finally {
        diyalogPromise = null;
      }
    })();
    return diyalogPromise;
  }

  function konusmaUstBarHtml(aktifMod, sarmal = false) {
    return `<div class="row" style="flex-wrap:wrap;gap:6px${sarmal ? '' : ';margin-bottom:12px'}">
      <button type="button" class="btn small${aktifMod === 'golgeleme' ? ' primary' : ''}" data-kon-ust="golgeleme">Gölgeleme (Dinle &amp; Tekrar Et)</button>
      <button type="button" class="btn small${aktifMod === 'kur' ? ' primary' : ''}" data-kon-ust="kur">Konuşarak Kur (TR → DE)</button>
      <button type="button" class="btn small${aktifMod === 'akicilik' ? ' primary' : ''}" data-kon-ust="akicilik">Akıcılık 4/3/2 (Kolay)</button>
      <button type="button" class="btn small${aktifMod === 'diyalog' ? ' primary' : ''}" data-kon-ust="diyalog">Rol Yapma (10)</button>
      <button type="button" class="btn small${aktifMod === 'telaffuz' ? ' primary' : ''}" data-kon-ust="telaffuz">Telaffuz (8 Çift)</button>
    </div>`;
  }

  function diyalogModuluCiz(kutu, modaDonFn) {
    const mikVar = Boolean(globalThis.calismaYardim?.sesleYazmaDestegi?.());
    const kayitDestek = sesKayitDestegi();
    let senaryoIdx = 0;
    let turIdx = 0;
    let metinGizli = false;
    let sonSonuc = null;
    let girdiTaslak = '';
    let aktifRec = null;
    let kayitDurumMetni = '';
    const kayitYon = sesKayitYoneticiOlustur({
      onDurum: msg => { kayitDurumMetni = msg; guncelleKayit(); },
      onDegisti: () => guncelleKayit(),
    });
    const guncelleKayit = () => {
      const btn = $('#diy-kayit', kutu);
      const dBtn = $('#diy-kayit-dinle', kutu);
      const sBtn = $('#diy-kayit-sil', kutu);
      const dEl = $('#diy-kayit-durum', kutu);
      const kay = kayitYon.kaydediyorMu();
      const varMi = kayitYon.kayitliMi();
      if (btn) { btn.setAttribute('aria-pressed', kay ? 'true' : 'false'); btn.textContent = kay ? 'Kaydı Durdur' : 'Sesini Kaydet'; }
      if (dBtn) dBtn.disabled = !varMi || kay;
      if (sBtn) sBtn.disabled = !varMi || kay;
      if (dEl) dEl.textContent = kayitDurumMetni;
    };
    const bitirRec = () => {
      if (!aktifRec) return;
      const r = aktifRec; aktifRec = null;
      r.onresult = null; r.onerror = null; r.onend = null;
      try { if (typeof r.abort === 'function') r.abort(); else r.stop(); } catch {}
    };
    sesDurdurucu = () => { bitirRec(); kayitYon.temizle(); };

    const baslat = (liste) => {
      if (!liste?.length) {
        kutu.innerHTML = `<div class="panel studyo-kart">${konusmaUstBarHtml('diyalog')}<p class="muted">Diyalog senaryoları yüklenemedi.</p></div>`;
        kutu.querySelectorAll('[data-kon-ust]').forEach(b => { b.onclick = () => { if (b.dataset.konUst !== 'diyalog') modaDonFn(b.dataset.konUst); }; });
        return;
      }
      const ciz = () => {
        bitirRec();
        const senaryo = liste[senaryoIdx] || liste[0];
        const turlar = senaryo.turlar || [];
        const bitti = turIdx >= turlar.length;
        const tur = turlar[turIdx] || turlar[0];
        kutu.innerHTML = `<div class="panel studyo-kart">
          ${konusmaUstBarHtml('diyalog')}
          <div class="row spread" style="gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <label class="small" style="flex:1;min-width:220px">Senaryo
              <select id="diy-secim" style="width:100%;margin-top:4px">${liste.map((s, i) => `<option value="${i}"${i === senaryoIdx ? ' selected' : ''}>[${esc(s.seviye)}] ${esc(s.baslik)}</option>`).join('')}</select>
            </label>
            <button type="button" class="btn small" id="diy-gizle">${metinGizli ? 'Partner Metnini Göster' : 'Metni Gizle (Dinleyerek Yanıtla)'}</button>
          </div>
          <p class="small muted" style="margin:0 0 10px">${esc(senaryo.durum || '')}</p>
          ${bitti ? `<div class="bitti" style="padding:14px">
            <h3>Senaryo tamamlandı!</h3>
            <p class="small muted">${esc(senaryo.baslik)} (${turlar.length} tur) bitti.</p>
            <div class="row" style="justify-content:center">
              <button type="button" class="btn" id="diy-tekrar">Yeniden Oyna</button>
              <button type="button" class="btn primary" id="diy-sonraki-sen">Sonraki Senaryo</button>
            </div>
          </div>` : `<div class="diy-kart">
            <div class="row spread" style="margin-bottom:6px">
              <span class="chip">${esc(senaryo.seviye)} · Tur ${turIdx + 1}/${turlar.length} · ${esc(tur.rol)}</span>
              <button type="button" class="btn small primary-soft" id="diy-dinle">${SES_SVG} Partneri Dinle</button>
            </div>
            <p class="diy-metin${metinGizli ? ' gizli' : ''}" lang="de">${esc(tur.metin)}</p>
            ${metinGizli ? '' : `<p class="small muted" style="margin:4px 0 0">${esc(tur.tr || '')}</p>`}
            ${(tur.kaliplar || []).length ? `<details class="diy-kaliplar"><summary class="small">İşine yarayacak kalıplar</summary><ul class="small">${tur.kaliplar.map(k => `<li lang="de">${esc(k)}</li>`).join('')}</ul></details>` : ''}
            <textarea id="diy-girdi" class="giris" rows="3" lang="de" spellcheck="false" placeholder="Almanca yanıtını yaz ya da mikrofonla söyle…">${esc(girdiTaslak)}</textarea>
            <div class="umlaut" id="diy-umlaut">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(c => `<button tabindex="-1" type="button" data-c="${c}">${c}</button>`).join('')}</div>
            <div class="row" style="flex-wrap:wrap;gap:6px">
              <button type="button" class="btn primary" id="diy-kontrol">Yanıtı Kontrol Et</button>
              ${mikVar ? '<button type="button" class="btn mik-btn" id="diy-mik">Mikrofon</button>' : ''}
              <button type="button" class="btn small" id="diy-kayit" aria-pressed="false"${kayitDestek ? '' : ' disabled'}>Sesini Kaydet</button>
              <button type="button" class="btn small" id="diy-kayit-dinle" disabled>Kaydı Dinle</button>
              <button type="button" class="btn small" id="diy-kayit-sil" disabled>Sil</button>
              ${globalThis.kocMotoru ? '<button type="button" class="btn small" id="diy-koc">Koça sor</button>' : ''}
            </div>
            <p class="small muted" id="diy-kayit-durum" role="status" style="margin:6px 0 0">${kayitDestek ? '' : 'Bu tarayıcı ses kaydını (MediaRecorder) desteklemiyor.'}</p>
            ${sonSonuc ? `<div class="diy-sonuc ${sonSonuc.ok ? 'ok' : 'mid'}" role="status">
              <p class="small" style="margin:0 0 4px"><b>${sonSonuc.ok ? 'Harika, hedef yapıları kullandın!' : 'İyi deneme — anahtar ifadeleri güçlendirebilirsin.'}</b> (${sonSonuc.eslesen}/${sonSonuc.toplam} kalıp)</p>
              <p class="small" style="margin:0" lang="de">Örnek yanıt: <b>${esc(tur.ornek || '')}</b></p>
              <div class="row" style="margin-top:8px">
                <button type="button" class="btn small" id="diy-ornek-dinle">${SES_SVG} Örneği Dinle</button>
                <button type="button" class="btn small primary" id="diy-ileri">${turIdx + 1 === turlar.length ? 'Senaryoyu Bitir' : 'Sonraki Tur'}</button>
              </div>
            </div>` : ''}
          </div>`}
        </div>`;

        kutu.querySelectorAll('[data-kon-ust]').forEach(b => {
          b.onclick = () => {
            if (b.dataset.konUst === 'diyalog') return;
            bitirRec(); kayitYon.temizle();
            modaDonFn(b.dataset.konUst);
          };
        });
        $('#diy-secim', kutu).onchange = e => {
          kayitYon.temizle(); senaryoIdx = Number(e.target.value) || 0; turIdx = 0; sonSonuc = null; girdiTaslak = ''; ciz();
        };
        $('#diy-gizle', kutu).onclick = () => { metinGizli = !metinGizli; ciz(); };
        $('#diy-dinle', kutu)?.addEventListener('click', () => seslendir(tur.metin, 0.95));
        $('#diy-ornek-dinle', kutu)?.addEventListener('click', () => seslendir(tur.ornek || '', 0.95));
        $('#diy-koc', kutu)?.addEventListener('click', () => globalThis.kocMotoru?.ac?.());
        $('#diy-tekrar', kutu)?.addEventListener('click', () => { turIdx = 0; sonSonuc = null; girdiTaslak = ''; ciz(); });
        $('#diy-sonraki-sen', kutu)?.addEventListener('click', () => { senaryoIdx = (senaryoIdx + 1) % liste.length; turIdx = 0; sonSonuc = null; girdiTaslak = ''; ciz(); });
        const alan = $('#diy-girdi', kutu);
        if (alan) alan.oninput = () => { girdiTaslak = alan.value; };
        kutu.querySelectorAll('#diy-umlaut button').forEach(b => {
          b.addEventListener('mousedown', e => e.preventDefault());
          b.onclick = () => {
            if (!alan) return;
            const s = alan.selectionStart ?? alan.value.length, e = alan.selectionEnd ?? s;
            alan.value = alan.value.slice(0, s) + b.dataset.c + alan.value.slice(e);
            girdiTaslak = alan.value;
            alan.setSelectionRange?.(s + 1, s + 1); alan.focus();
          };
        });
        $('#diy-kayit', kutu)?.addEventListener('click', () => { if (kayitYon.kaydediyorMu()) kayitYon.durdur(); else void kayitYon.baslat(); });
        $('#diy-kayit-dinle', kutu)?.addEventListener('click', () => kayitYon.kendiCal());
        $('#diy-kayit-sil', kutu)?.addEventListener('click', () => kayitYon.sil());
        guncelleKayit();

        const mikBtn = $('#diy-mik', kutu);
        if (mikBtn && mikVar) {
          mikBtn.onclick = () => {
            if (aktifRec) { bitirRec(); mikBtn.textContent = 'Mikrofon'; mikBtn.classList.remove('dinliyor'); return; }
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) return;
            const rec = new SR(); aktifRec = rec; rec.lang = 'de-DE'; rec.interimResults = false;
            mikBtn.textContent = 'Dinleniyor…'; mikBtn.classList.add('dinliyor');
            const kapat = () => { if (aktifRec !== rec) return; aktifRec = null; mikBtn.textContent = 'Mikrofon'; mikBtn.classList.remove('dinliyor'); };
            rec.onresult = ev => {
              const yazi = ev?.results?.[0]?.[0]?.transcript || '';
              if (yazi && alan) { alan.value = (alan.value ? alan.value + ' ' : '') + yazi; girdiTaslak = alan.value; }
            };
            rec.onerror = kapat; rec.onend = kapat;
            try { rec.start(); } catch { kapat(); }
          };
        }

        $('#diy-kontrol', kutu)?.addEventListener('click', () => {
          const metin = (alan?.value || '').trim();
          if (!metin) return toast('Önce Almanca yanıtını yaz ya da söyle.');
          girdiTaslak = metin;
          const desenler = Array.isArray(tur.anahtar) ? tur.anahtar : [];
          let eslesen = 0;
          for (const d of desenler) {
            try { if (new RegExp(d, 'i').test(metin)) eslesen++; } catch {}
          }
          const ok = desenler.length ? eslesen >= Math.max(1, Math.ceil(desenler.length * 0.5)) : metin.length >= 6;
          sonSonuc = { ok, eslesen, toplam: desenler.length || 1 };
          globalThis.beceriMotoru?.beceriOlayiKaydet?.({ beceri: 'konusma', dogru: ok, yardimsiz: metinGizli, uniteId: null });
          ciz();
        });
        $('#diy-ileri', kutu)?.addEventListener('click', () => {
          kayitYon.temizle(); turIdx++; sonSonuc = null; girdiTaslak = ''; ciz();
        });
      };
      ciz();
    };

    if (diyalogKatalog?.length) { baslat(diyalogKatalog); return; }
    kutu.innerHTML = `<div class="panel studyo-kart">${konusmaUstBarHtml('diyalog')}<p class="muted">Diyalog senaryoları yükleniyor…</p></div>`;
    diyalogHazirla().then(liste => { if (kutu.isConnected) baslat(liste); });
  }

  function telaffuzModuluCiz(kutu, modaDonFn) {
    const kayitDestek = sesKayitDestegi();
    let grupIdx = 0;
    let ciftIdx = 0;
    let testHedef = null; // 'a' | 'b' | null
    let testSonuc = '';
    let kayitDurumMetni = '';
    const kayitYon = sesKayitYoneticiOlustur({
      onDurum: msg => { kayitDurumMetni = msg; guncelleKayit(); },
      onDegisti: () => guncelleKayit(),
    });
    const guncelleKayit = () => {
      const btn = $('#mp-kayit', kutu);
      const yanBtn = $('#mp-yan-yana', kutu);
      const dEl = $('#mp-kayit-durum', kutu);
      const kay = kayitYon.kaydediyorMu();
      const varMi = kayitYon.kayitliMi();
      if (btn) { btn.setAttribute('aria-pressed', kay ? 'true' : 'false'); btn.textContent = kay ? 'Kaydı Durdur' : 'Sesini Kaydet'; }
      if (yanBtn) yanBtn.disabled = !varMi || kay;
      if (dEl) dEl.textContent = kayitDurumMetni;
    };
    sesDurdurucu = () => kayitYon.temizle();

    const ciz = () => {
      const grup = MINIMAL_CIFTLER[grupIdx] || MINIMAL_CIFTLER[0];
      const cift = grup.ciftler[ciftIdx] || grup.ciftler[0];
      const testUygun = minimalCiftTestUygunMu(cift);
      const uygunIdx = grup.ciftler.findIndex(minimalCiftTestUygunMu);
      if (!testUygun && testHedef) testHedef = null;
      kutu.innerHTML = `<div class="panel studyo-kart">
        ${konusmaUstBarHtml('telaffuz')}
        <h2 style="margin:0 0 4px">Telaffuz Atölyesi — Türk Öğrenciler İçin 8 Minimal Çift</h2>
        <p class="small muted" style="margin:0 0 10px">Sesleri ayırt et, kör dinleme A/B testini çöz ve kendi sesini modelle karşılaştır.</p>
        <div class="mp-secici">
          ${MINIMAL_CIFTLER.map((g, i) => `<button type="button" class="btn small${i === grupIdx ? ' primary' : ''}" data-mp-grup="${i}">${esc(g.baslik)}</button>`).join('')}
        </div>
        <div class="mp-kart">
          <p class="small muted" style="margin:0 0 10px">${esc(grup.ipucu)}</p>
          <div class="mp-cift-izgara">
            <div class="mp-kelime">
              <b lang="de">${esc(cift.a)}</b>
              <span class="small muted">${esc(cift.trA)}</span>
              <div class="row" style="margin-top:6px">
                <button type="button" class="btn small primary-soft" data-mp-ses="${esc(cift.a)}" data-mp-hiz="0.95">${SES_SVG} Dinle</button>
                <button type="button" class="btn small" data-mp-ses="${esc(cift.a)}" data-mp-hiz="0.65">Yavaş</button>
              </div>
            </div>
            <div class="mp-kelime">
              <b lang="de">${esc(cift.b)}</b>
              <span class="small muted">${esc(cift.trB)}</span>
              <div class="row" style="margin-top:6px">
                <button type="button" class="btn small primary-soft" data-mp-ses="${esc(cift.b)}" data-mp-hiz="0.95">${SES_SVG} Dinle</button>
                <button type="button" class="btn small" data-mp-ses="${esc(cift.b)}" data-mp-hiz="0.65">Yavaş</button>
              </div>
            </div>
          </div>
          <div class="mp-test" style="margin-top:12px">
            ${testUygun ? `<div class="row" style="flex-wrap:wrap;gap:6px">
              <button type="button" class="btn small primary" id="mp-test-cal">Kör Dinleme Testi Başlat</button>
              ${testHedef ? `<button type="button" class="btn small" data-mp-tahmin="a" lang="de">Duyduğum: ${esc(cift.a)}</button><button type="button" class="btn small" data-mp-tahmin="b" lang="de">Duyduğum: ${esc(cift.b)}</button>` : ''}
            </div>
            ${testSonuc ? `<p class="small" role="status" style="margin:6px 0 0">${esc(testSonuc)}</p>` : ''}` : `<p class="small muted" role="status" style="margin:0 0 6px">${esc(cift.esSesli
              ? `Bu çift standart Almancada eş seslidir (${cift.a} = ${cift.b}); bu yüzden tek kelimelik kör dinleme testi uygulanmaz. İki kelimeyi yan yana dinleyip Auslautverhärtung kuralını gözlemle.`
              : 'Bu çift aynı yazılışlı fiil vurgusudur; tek kelimelik tarayıcı seslendirmesi vurguyu her zaman ayıramadığı için kör dinleme testi kapalıdır. Kendi sesini kaydedip vurguyu çalış.')}</p>
            ${uygunIdx >= 0 ? '<button type="button" class="btn small" id="mp-uygun-cift">Ayırt Edilebilir Çifte Geç</button>' : ''}`}
          </div>
          <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:6px">
            <button type="button" class="btn small" id="mp-kayit" aria-pressed="false"${kayitDestek ? '' : ' disabled'}>Sesini Kaydet</button>
            <button type="button" class="btn small" id="mp-yan-yana" disabled>Model → Kendi Kaydım</button>
            <button type="button" class="btn small" id="mp-sonraki-cift">Başka Çift (${ciftIdx + 1}/${grup.ciftler.length})</button>
          </div>
          <p class="small muted" id="mp-kayit-durum" role="status" style="margin:6px 0 0"></p>
        </div>
      </div>`;

      kutu.querySelectorAll('[data-kon-ust]').forEach(b => {
        b.onclick = () => { if (b.dataset.konUst !== 'telaffuz') { kayitYon.temizle(); modaDonFn(b.dataset.konUst); } };
      });
      kutu.querySelectorAll('[data-mp-grup]').forEach(b => {
        b.onclick = () => { grupIdx = Number(b.dataset.mpGrup) || 0; ciftIdx = 0; testHedef = null; testSonuc = ''; ciz(); };
      });
      kutu.querySelectorAll('[data-mp-ses]').forEach(b => {
        b.onclick = () => seslendir(b.dataset.mpSes, Number(b.dataset.mpHiz) || 0.95);
      });
      $('#mp-uygun-cift', kutu)?.addEventListener('click', () => {
        if (uygunIdx < 0) return;
        ciftIdx = uygunIdx; testHedef = null; testSonuc = ''; ciz();
      });
      $('#mp-test-cal', kutu)?.addEventListener('click', () => {
        if (!minimalCiftTestUygunMu(cift)) return;
        if (globalThis.sessizModMu?.()) {
          toast('Sessiz mod açık — kör dinleme için üstteki hoparlör simgesine tıkla.', 2800);
          return;
        }
        testHedef = Math.random() < 0.5 ? 'a' : 'b';
        testSonuc = 'Dinledin — hangisiydi?';
        seslendir(testHedef === 'a' ? cift.a : cift.b, 0.95);
        ciz();
      });
      kutu.querySelectorAll('[data-mp-tahmin]').forEach(b => {
        b.onclick = () => {
          if (!testHedef || !minimalCiftTestUygunMu(cift)) return;
          const dogru = b.dataset.mpTahmin === testHedef;
          const hedefKelime = testHedef === 'a' ? cift.a : cift.b;
          testSonuc = dogru ? `Doğru! "${hedefKelime}" idi.` : `Bu kez "${hedefKelime}" idi — yavaş tekrar dinle.`;
          globalThis.beceriMotoru?.beceriOlayiKaydet?.({ beceri: 'dinleme', dogru, yardimsiz: true, uniteId: null });
          testHedef = null;
          ciz();
        };
      });
      $('#mp-sonraki-cift', kutu)?.addEventListener('click', () => {
        ciftIdx = (ciftIdx + 1) % grup.ciftler.length; testHedef = null; testSonuc = ''; ciz();
      });
      $('#mp-kayit', kutu)?.addEventListener('click', () => { if (kayitYon.kaydediyorMu()) kayitYon.durdur(); else void kayitYon.baslat(); });
      $('#mp-yan-yana', kutu)?.addEventListener('click', () => {
        kayitYon.yanYanaCal(cb => seslendir(`${cift.a}, ${cift.b}`, 0.9, { onBitti: cb }));
      });
      guncelleKayit();
    };
    ciz();
  }

  // -------------------- 2. Mikro-Okuma & Mikro-Dinleme (Goethe B2 Köprüsü)
  function okumaModuluCiz(kutu, baslangicParcaId = null) {
    const lib = globalThis.okumaKutuphanesi;
    if (!lib) { kutu.innerHTML = '<div class="panel"><p class="muted">Okuma kütüphanesi yüklenemedi.</p></div>'; return; }
    const liste = lib.parcalar();
    const varsayilanSev = globalThis.ilerlemeEkran?.yardimci?.siradakiUnite?.()?.sv || 'A1';
    let secili = baslangicParcaId
      ? (liste.find(p => p.id === baslangicParcaId) || liste[0])
      : (liste.find(p => p.seviye === varsayilanSev) || liste[0]);
    let sevFiltre = baslangicParcaId ? (secili?.seviye || 'tumu') : varsayilanSev;
    let hiz = 1.0, metinGizli = false, oynuyor = false, oynatmaJetonu = 0;
    let beklemeTimer = null, bekciTimer = null;
    let cevaplar = {}, kontrolEdildi = false;

    const zamanTemizle = () => {
      if (beklemeTimer) { clearTimeout(beklemeTimer); beklemeTimer = null; }
      if (bekciTimer) { clearTimeout(bekciTimer); bekciTimer = null; }
    };

    const durdur = () => {
      oynatmaJetonu++;
      oynuyor = false;
      zamanTemizle();
      try { globalThis.sesMotoru?.durdur?.(); } catch {}
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch {}
      kutu.querySelectorAll('.ok-cumle.aktif').forEach(el => el.classList.remove('aktif'));
      const btn = $('#ok-oynat', kutu);
      if (btn) btn.innerHTML = `${SES_SVG} Sesli Dinle`;
    };
    sesDurdurucu = durdur;

    const cumleCal = (idx, jeton) => {
      zamanTemizle();
      if (jeton !== oynatmaJetonu || idx >= secili.cumleler.length) {
        if (jeton === oynatmaJetonu) durdur();
        return;
      }
      kutu.querySelectorAll('.ok-cumle').forEach((el, i) => el.classList.toggle('aktif', i === idx));
      const metin = secili.cumleler[idx];
      if (idx + 1 < secili.cumleler.length) {
        try { globalThis.sesMotoru?.onbellekle?.(secili.cumleler[idx + 1], hiz); } catch {}
      }
      let ilerledi = false;
      const sonrakiyeGec = (durum) => {
        if (ilerledi || jeton !== oynatmaJetonu) return;
        ilerledi = true;
        zamanTemizle();
        if (durum && durum.ok === false && durum.kaynak === 'yok') {
          durdur();
          return;
        }
        beklemeTimer = setTimeout(() => {
          beklemeTimer = null;
          cumleCal(idx + 1, jeton);
        }, 320);
      };
      // Emniyet bekçisi: tarayıcı TTS hiç onend/onerror üretmezse uzun cümlelerde takılı kalmasın
      const kelimeSayisi = metin.split(/\s+/).length;
      const emniyetMs = Math.max(9000, Math.round((kelimeSayisi * 950) / hiz) + 5000);
      bekciTimer = setTimeout(() => {
        bekciTimer = null;
        sonrakiyeGec({ ok: true, kaynak: 'zaman' });
      }, emniyetMs);
      try {
        seslendir(metin, hiz, { onBitti: sonrakiyeGec });
      } catch {
        sonrakiyeGec({ ok: false, kaynak: 'hata' });
      }
    };

    const kelimeAraBul = (ham) => {
      const k = String(ham || '').toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
      if (!k) return null;
      for (const item of secili.kelimeler || []) {
        const deTemiz = String(item.de || '').toLowerCase().replace(/^(?:der|die|das)\s+/i, '');
        if (deTemiz === k || String(item.de || '').toLowerCase() === k || deTemiz.startsWith(k)) {
          return { de: item.de, tr: item.tr };
        }
      }
      if (typeof D !== 'undefined' && Array.isArray(D?.sira)) {
        for (const kart of D.sira) {
          if (kart.tur !== 'kelime' && kart.tur !== 'tanima') continue;
          const o = kart.ogeler?.[0];
          if (!o) continue;
          const de = String(kart.tur === 'tanima' ? o.soru : o.cevap).trim();
          const tr = String(kart.tur === 'tanima' ? o.cevap : o.soru).trim();
          const kok = de.toLowerCase().replace(/^(?:der|die|das)\s+/i, '').split(/[|,]/)[0].trim();
          if (kok === k || de.toLowerCase() === k) return { de, tr };
        }
      }
      return null;
    };

    const ciz = () => {
      durdur();
      const skorlar = lib.skorlariOku();
      const gorunenListe = sevFiltre === 'tumu' ? liste : liste.filter(p => p.seviye === sevFiltre);
      const toplamKelime = secili.cumleler.join(' ').split(/\s+/).length;
      kutu.innerHTML = `<div class="ok-duzen">
        <aside class="panel ok-liste-panel" aria-label="Okuma parçaları">
          <h2 style="margin-bottom:8px">Metinler (${gorunenListe.length})</h2>
          <div class="unite-sekmeler" style="margin-bottom:10px">
            ${[['tumu', 'Tümü'], ['A1', 'A1'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2']].map(([k, ad]) => `<button type="button" data-ok-sev="${k}" class="${sevFiltre === k ? 'on' : ''}">${ad}</button>`).join('')}
          </div>
          <div class="ok-parca-liste">
            ${gorunenListe.map(p => {
              const sk = skorlar[p.id];
              return `<button type="button" class="ok-parca-btn${p.id === secili.id ? ' on' : ''}" data-ok-id="${esc(p.id)}">
                <span class="row spread" style="width:100%"><span class="sev-rozet sev-${esc(p.seviye)}">${esc(p.seviye)} · Ü${p.uniteAralik[0]}–${p.uniteAralik[1]}</span>${sk ? `<span class="small" style="color:var(--ok);font-weight:600">${sk.enIyi}/${sk.toplam} ✓</span>` : ''}</span>
                <span class="ok-parca-ad">${esc(p.baslik)}</span>
                <span class="small muted">${esc(p.altBaslik)}</span>
              </button>`;
            }).join('')}
          </div>
        </aside>
        <section class="panel ok-okuyucu">
          <div class="row spread" style="margin-bottom:8px">
            <div class="row">
              <span class="sev-rozet sev-${esc(secili.seviye)}">${esc(secili.seviye)}</span>
              <span class="chip">${esc(secili.tur)}</span>
              <span class="chip">${toplamKelime} kelime</span>
            </div>
            <div class="row">
              <button type="button" class="btn small${hiz === 0.85 ? ' primary-soft' : ''}" data-ok-hiz="0.85">0.85x</button>
              <button type="button" class="btn small${hiz === 1.0 ? ' primary-soft' : ''}" data-ok-hiz="1.0">1.0x</button>
              <button type="button" class="btn small${hiz === 1.15 ? ' primary-soft' : ''}" data-ok-hiz="1.15">1.15x</button>
            </div>
          </div>
          <h2 class="ok-baslik" lang="de">${esc(secili.baslik)}</h2>
          <div class="row" style="margin-bottom:14px">
            <button type="button" class="btn primary" id="ok-oynat">${SES_SVG} Sesli Dinle</button>
            <button type="button" class="btn" id="ok-gizle">${metinGizli ? 'Metni Göster (Lesen)' : 'Metni Gizle (Hören Modu)'}</button>
          </div>
          <div class="ok-metin${metinGizli ? ' gizli' : ''}" lang="de">
            ${secili.cumleler.map((c, i) => `<span class="ok-cumle" data-c-idx="${i}">${esc(c)}</span> `).join('')}
          </div>
          <div id="ok-kelime-bilgi" class="ipucu-kutu" role="status" aria-live="polite" hidden style="margin-top:8px"></div>
          ${secili.kelimeler?.length ? `<div class="ok-kelimeler">
            <span class="small muted" style="font-weight:600">Anahtar Kelimeler (dinle / bak):</span>
            ${secili.kelimeler.map((k, ki) => `<button type="button" class="ok-kel-hap" data-ok-kel="${ki}"><b lang="de">${esc(k.de)}</b> <span class="muted">— ${esc(k.tr)}</span></button>`).join('')}
          </div>` : ''}
          <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
          <h3>Anlama soruları</h3>
          <div class="ok-sorular">
            ${secili.sorular.map((s, qi) => {
              const secim = cevaplar[qi];
              return `<div class="ok-soru-kart">
                <div class="row spread" style="margin-bottom:6px"><span class="chip">${esc(s.etiket)}</span><span class="small muted">Soru ${qi + 1}/3</span></div>
                <p class="ok-soru-metin" lang="de"><b>${esc(s.soru)}</b></p>
                <div class="ok-secenekler">
                  ${s.secenekler.map((opt, oi) => {
                    let cls = 'ok-sec-btn';
                    if (secim === oi) cls += ' secili';
                    if (kontrolEdildi) {
                      if (oi === s.dogru) cls += ' dogru';
                      else if (secim === oi && oi !== s.dogru) cls += ' yanlis';
                    }
                    return `<button type="button" class="${cls}" data-q="${qi}" data-o="${oi}"${kontrolEdildi ? ' disabled' : ''} lang="de">${esc(opt)}</button>`;
                  }).join('')}
                </div>
                ${kontrolEdildi ? `<p class="small" style="margin:8px 0 0;color:${secim === s.dogru ? 'var(--ok)' : 'var(--bad)'}"><b>${secim === s.dogru ? 'Doğru!' : 'Yanlış.'}</b> ${esc(s.aciklama)}</p>` : ''}
              </div>`;
            }).join('')}
          </div>
          <div class="row spread" style="margin-top:14px">
            <div class="row">
              <button type="button" class="btn primary" id="ok-kontrol"${kontrolEdildi ? ' hidden' : ''}>Cevapları Kontrol Et</button>
              ${kontrolEdildi ? '<button type="button" class="btn" id="ok-sifirla">Tekrar Çöz</button>' : ''}
              ${kontrolEdildi ? '<button type="button" class="btn" id="ok-b2-defter">B2 Defterine Aktar</button>' : ''}
            </div>
            <span class="small muted" id="ok-sonuc-ozet" aria-live="polite"></span>
          </div>
        </section>
      </div>`;

      kutu.querySelectorAll('[data-ok-sev]').forEach(btn => {
        btn.onclick = () => {
          sevFiltre = btn.dataset.okSev;
          const ilk = sevFiltre === 'tumu' ? liste[0] : liste.find(p => p.seviye === sevFiltre);
          if (ilk && (sevFiltre !== 'tumu' && secili.seviye !== sevFiltre)) {
            secili = ilk; cevaplar = {}; kontrolEdildi = false;
          }
          ciz();
        };
      });
      kutu.querySelectorAll('[data-ok-id]').forEach(btn => {
        btn.onclick = () => {
          secili = liste.find(p => p.id === btn.dataset.okId) || liste[0];
          cevaplar = {}; kontrolEdildi = false;
          ciz();
        };
      });
      kutu.querySelectorAll('[data-ok-hiz]').forEach(btn => {
        btn.onclick = () => { hiz = parseFloat(btn.dataset.okHiz); ciz(); };
      });
      const kelBilgiEl = $('#ok-kelime-bilgi', kutu);
      kutu.querySelectorAll('[data-ok-kel]').forEach(btn => {
        btn.onclick = () => {
          const item = secili.kelimeler?.[Number(btn.dataset.okKel)];
          if (!item) return;
          if (kelBilgiEl) {
            kelBilgiEl.innerHTML = `<span class="ipucu-kutu-metin"><b lang="de">${esc(item.de)}</b> <span class="muted">→ ${esc(item.tr)}</span></span>`;
            kelBilgiEl.hidden = false;
          }
          seslendir(item.de, hiz);
        };
      });
      $('#ok-gizle', kutu).onclick = () => { metinGizli = !metinGizli; ciz(); };
      $('#ok-oynat', kutu).onclick = () => {
        if (oynuyor) { durdur(); return; }
        oynuyor = true;
        const jeton = ++oynatmaJetonu;
        $('#ok-oynat', kutu).textContent = 'Durdur';
        cumleCal(0, jeton);
      };
      kutu.querySelectorAll('.ok-cumle').forEach(el => {
        el.onclick = () => {
          const secimKel = String(globalThis.getSelection?.()?.toString?.() || '').trim();
          if (secimKel && secimKel.split(/\s+/).length === 1 && kelBilgiEl) {
            const bulunan = kelimeAraBul(secimKel);
            if (bulunan) {
              kelBilgiEl.innerHTML = `<span class="ipucu-kutu-metin"><b lang="de">${esc(bulunan.de)}</b> <span class="muted">→ ${esc(bulunan.tr)}</span></span>`;
              kelBilgiEl.hidden = false;
            }
          }
          durdur();
          const i = Number(el.dataset.cIdx);
          const jeton = ++oynatmaJetonu;
          el.classList.add('aktif');
          seslendir(secili.cumleler[i], hiz, {
            onBitti: () => { if (jeton === oynatmaJetonu) el.classList.remove('aktif'); },
          });
        };
      });
      kutu.querySelectorAll('[data-q]').forEach(btn => {
        btn.onclick = () => {
          if (kontrolEdildi) return;
          cevaplar[Number(btn.dataset.q)] = Number(btn.dataset.o);
          kutu.querySelectorAll(`[data-q="${btn.dataset.q}"]`).forEach(b => b.classList.toggle('secili', b === btn));
        };
      });
      $('#ok-kontrol', kutu)?.addEventListener('click', () => {
        if (Object.keys(cevaplar).length < secili.sorular.length) {
          return toast('Lütfen 3 sorunun tamamını işaretle.');
        }
        kontrolEdildi = true;
        const dogru = secili.sorular.filter((s, qi) => cevaplar[qi] === s.dogru).length;
        const skorMod = metinGizli ? 'horen' : 'lesen';
        lib.skorKaydet(secili.id, dogru, secili.sorular.length, skorMod);
        globalThis.beceriMotoru?.beceriOlayiKaydet?.({
          beceri: skorMod === 'horen' ? 'dinleme' : 'tanima',
          dogru: dogru * 100 >= 60 * secili.sorular.length,
          yardimsiz: true,
          uniteId: secili.uniteAralik?.[0] ? `unite-${String(secili.uniteAralik[0]).padStart(2, '0')}` : null,
        });
        ciz();
        const oz = $('#ok-sonuc-ozet', kutu);
        if (oz) oz.textContent = `Sonuç (${skorMod === 'horen' ? 'Hören' : 'Lesen'}): ${dogru} / ${secili.sorular.length} doğru!`;
      });
      $('#ok-sifirla', kutu)?.addEventListener('click', () => {
        cevaplar = {}; kontrolEdildi = false; ciz();
      });
      $('#ok-b2-defter', kutu)?.addEventListener('click', () => {
        const akt = globalThis.b2Performans?.okumaSkorlariniAktar?.({ okumaKutuphanesi: lib });
        if (akt?.eklenen) toast(`${akt.eklenen} sonuç B2 defterine aktarıldı`);
        ekranGoster('ilerleme', { b2Modul: metinGizli ? 'horen' : 'lesen' });
      });
    };

    ciz();
  }

  function akicilikModuluCiz(kutu, modaDonFn) {
    const mikVar = Boolean(globalThis.calismaYardim?.sesleYazmaDestegi?.());
    const kayitDestek = sesKayitDestegi();
    let seviye = 'A1';
    let sureMod = 'kolay';
    let konuIdx = 0;
    let asama = 'hazirlik'; // 'hazirlik' | 'tur' | 'ara' | 'ozet'
    let turNo = 1; // 1..3
    let manuelTam = false;
    let ornekAcik = false;
    let kalanSn = AKICILIK_SURELER[sureMod].turlar[0];
    let baslangicSn = kalanSn;
    let turMetin = '';
    let sonuclar = []; // [{ turNo, sureSn, gecenSn, metin, kelimeSayisi, kelimeDk, his }]
    let aktifRec = null;
    let kayitDurumMetni = '';

    const guncelleKayit = () => {
      const btn = $('#aki-kayit', kutu);
      const dBtn = $('#aki-kayit-dinle', kutu);
      const sBtn = $('#aki-kayit-sil', kutu);
      const dEl = $('#aki-kayit-durum', kutu);
      const kay = kayitYon.kaydediyorMu();
      const varMi = kayitYon.kayitliMi();
      if (btn) {
        btn.setAttribute('aria-pressed', kay ? 'true' : 'false');
        btn.textContent = kay ? 'Kaydı Durdur' : 'Sesini Kaydet';
      }
      if (dBtn) dBtn.disabled = !varMi || kay;
      if (sBtn) sBtn.disabled = !varMi || kay;
      if (dEl) dEl.textContent = kayitDurumMetni;
    };
    const kayitYon = sesKayitYoneticiOlustur({
      onDurum: msg => { kayitDurumMetni = msg; guncelleKayit(); },
      onDegisti: () => guncelleKayit(),
    });

    const bitirRec = () => {
      if (aktifRec) {
        const rec = aktifRec;
        aktifRec = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        try { if (typeof rec.abort === 'function') rec.abort(); else rec.stop(); } catch {}
      }
    };
    const sayacDurdur = () => {
      if (aktifZamanlayici) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; }
    };
    sesDurdurucu = () => { bitirRec(); kayitYon.temizle(); };

    const filtreliKonular = () => seviye === 'tumu'
      ? AKICILIK_KONULARI
      : AKICILIK_KONULARI.filter(k => k.seviye === seviye);

    const aktifKonu = () => {
      const liste = filtreliKonular();
      if (!liste.length) return AKICILIK_KONULARI[0];
      if (konuIdx >= liste.length) konuIdx = 0;
      return liste[konuIdx];
    };

    const ustBarHtml = () => `<div class="row spread" style="flex-wrap:wrap;gap:6px;margin-bottom:12px;align-items:flex-start">
      ${konusmaUstBarHtml('akicilik', true)}
      <span class="chip">${AKICILIK_SURELER[sureMod].turlar.join(' → ')} sn</span>
    </div>`;

    const yardimBlokHtml = (konu, yardim) => {
      const bloklar = [];
      if (yardim.plan) {
        bloklar.push(`<div class="aki-kutu">
          <div class="aki-kutu-baslik">1. Ne söyleyeceksin? (Mini Plan)</div>
          <ol class="aki-plan">${konu.plan.map(p => `<li>${esc(p)}</li>`).join('')}</ol>
        </div>`);
      }
      if (yardim.baslaticilar) {
        bloklar.push(`<div class="aki-kutu">
          <div class="aki-kutu-baslik">2. Hazır Cümle Başlatıcıları <span class="small muted">(dinlemek için dokun)</span></div>
          <div class="aki-baslaticilar">${konu.baslaticilar.map(b => `<button type="button" class="aki-kalip-btn" data-aki-ses="${esc(b.de.replace(/…/g, ''))}"><b lang="de">${esc(b.de)}</b><span class="small muted">${esc(b.tr)}</span></button>`).join('')}</div>
        </div>`);
      }
      if (yardim.kelimeler) {
        bloklar.push(`<div class="aki-kutu">
          <div class="aki-kutu-baslik">3. İşine Yarayacak Kelimeler <span class="small muted">(dinlemek için dokun)</span></div>
          <div class="aki-kelimeler">${konu.kelimeler.map(w => `<button type="button" class="aki-kel-btn" data-aki-ses="${esc(w.de)}"><b lang="de">${esc(w.de)}</b> <span>${esc(w.tr)}</span></button>`).join('')}</div>
        </div>`);
      }
      if (yardim.ornek && (asama !== 'hazirlik' || ornekAcik)) {
        bloklar.push(`<div class="aki-kutu aki-ornek">
          <div class="row spread"><span class="aki-kutu-baslik" style="margin:0">Örnek Kısa Konuşma</span><button type="button" class="btn small" id="aki-ornek-dinle">${SES_SVG} Örneği Dinle</button></div>
          <p lang="de" style="margin:8px 0 4px;line-height:1.55">${esc(konu.ornek.de)}</p>
          <p class="small muted" style="margin:0">${esc(konu.ornek.tr)}</p>
        </div>`);
      }
      return `<div class="aki-yardim-izgara">${bloklar.join('')}</div>`;
    };

    const ortakBagla = (konu) => {
      kutu.querySelectorAll('[data-kon-ust]').forEach(b => {
        b.onclick = () => {
          const m = b.dataset.konUst;
          if (m === 'akicilik') return;
          bitirRec();
          kayitYon.temizle();
          sayacDurdur();
          modaDonFn(m);
        };
      });
      kutu.querySelectorAll('[data-aki-ses]').forEach(b => {
        b.onclick = () => seslendir(b.dataset.akiSes);
      });
      $('#aki-ornek-dinle', kutu)?.addEventListener('click', () => seslendir(konu.ornek.de, 0.92));
    };

    const turuBitirVeAra = () => {
      bitirRec();
      if (kayitYon.kaydediyorMu()) kayitYon.durdur();
      sayacDurdur();
      const inputEl = $('#aki-girdi', kutu);
      if (inputEl) turMetin = inputEl.value.trim();
      const gecenSn = Math.max(1, baslangicSn - kalanSn);
      const { kelimeSayisi, kelimeDk } = akicilikHizHesapla(turMetin, gecenSn);
      sonuclar[turNo - 1] = { turNo, sureSn: baslangicSn, gecenSn, metin: turMetin, kelimeSayisi, kelimeDk, his: '' };
      asama = 'ara';
      ciz();
    };

    const ciz = () => {
      bitirRec();
      sayacDurdur();
      const konular = filtreliKonular();
      const konu = aktifKonu();
      const turlar = AKICILIK_SURELER[sureMod].turlar;

      if (asama === 'hazirlik') {
        const yardim = akicilikYardimSeviyesi(0, true);
        kutu.innerHTML = `<div class="panel studyo-kart">
          ${ustBarHtml()}
          <div class="aki-filtre-satir">
            <div class="row">
              ${['A1', 'A2', 'B1', 'B2', 'tumu'].map(s => `<button type="button" class="btn small${seviye === s ? ' primary-soft' : ''}" data-aki-sev="${s}">${s === 'tumu' ? 'Tümü' : (s === 'A1' ? 'A1 (Çok Kolay)' : s)}</button>`).join('')}
            </div>
            <div class="row">
              <select id="aki-sure-sec" aria-label="Süre temposu">
                ${Object.entries(AKICILIK_SURELER).map(([k, v]) => `<option value="${k}"${sureMod === k ? ' selected' : ''}>${esc(v.ad)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="aki-konu-secici">
            ${konular.map((k, i) => `<button type="button" class="aki-konu-hap${i === konuIdx ? ' on' : ''}" data-aki-konu="${i}"><span class="chip">${esc(k.seviye)}</span> <b>${esc(k.baslik)}</b></button>`).join('')}
          </div>

          <div class="kon-sahne" style="margin-top:12px">
            <div class="row spread" style="margin-bottom:6px">
              <span class="chip kademe-temel">${esc(konu.seviye)} · ${esc(yardim.etiket)}</span>
              <div class="row">
                <button type="button" class="btn small" id="aki-model-dinle">${SES_SVG} Modeli Dinle</button>
                <button type="button" class="btn small" id="aki-ornek-ac">${ornekAcik ? 'Örnek Metni Gizle' : 'Örnek Metni Göster'}</button>
              </div>
            </div>
            <h2 style="margin:6px 0 4px">${esc(konu.baslik)}</h2>
            <p class="small muted" style="margin:0 0 12px">${esc(konu.soruTr)}</p>
            ${yardimBlokHtml(konu, yardim)}
          </div>

          <div class="row spread" style="margin-top:14px">
            <span class="small muted">Aynı konuyu 3 kısa turda söyleyeceksin: yardım azalır, akıcılık hızlanır.</span>
            <button type="button" class="btn primary" id="aki-basla">1. Tura Başla (${turlar[0]} sn · Tam Yardım)</button>
          </div>
        </div>`;

        ortakBagla(konu);
        kutu.querySelectorAll('[data-aki-sev]').forEach(b => {
          b.onclick = () => { seviye = b.dataset.akiSev; konuIdx = 0; ciz(); };
        });
        kutu.querySelectorAll('[data-aki-konu]').forEach(b => {
          b.onclick = () => { konuIdx = Number(b.dataset.akiKonu) || 0; ciz(); };
        });
        $('#aki-sure-sec', kutu).onchange = e => { sureMod = e.target.value; ciz(); };
        $('#aki-model-dinle', kutu).onclick = () => seslendir(konu.ornek.de, 0.92);
        $('#aki-ornek-ac', kutu).onclick = () => { ornekAcik = !ornekAcik; ciz(); };
        $('#aki-basla', kutu).onclick = () => {
          turNo = 1;
          manuelTam = false;
          sonuclar = [];
          baslangicSn = turlar[0];
          kalanSn = baslangicSn;
          turMetin = '';
          asama = 'tur';
          ciz();
        };
        return;
      }

      if (asama === 'tur') {
        const yardim = akicilikYardimSeviyesi(turNo, manuelTam);
        const oran = Math.max(0, Math.min(100, (kalanSn / baslangicSn) * 100));
        kutu.innerHTML = `<div class="panel studyo-kart">
          ${ustBarHtml()}
          <div class="row spread" style="margin-bottom:8px">
            <span class="chip kademe-${turNo === 1 ? 'temel' : turNo === 2 ? 'orta' : 'olgun'}">${esc(yardim.etiket)} · Tur ${turNo}/3</span>
            <div class="row">
              <button type="button" class="btn small" id="aki-yardim-degis">${manuelTam ? 'Yardımı Azalt' : 'Yardımı Göster'}</button>
              <span class="aki-sure-rozet" id="aki-sayac">${sureFmt(kalanSn)}</span>
            </div>
          </div>
          <div class="prog" style="margin-bottom:12px"><i id="aki-prog-ic" style="width:${oran}%;background:var(--acc)"></i></div>
          <div class="kon-sahne">
            <h2 style="margin:0 0 4px">${esc(konu.baslik)}</h2>
            <p class="small muted" style="margin:0 0 10px">${esc(konu.soruTr)}</p>
            ${yardimBlokHtml(konu, yardim)}
            <div class="row" style="margin-top:12px;flex-wrap:wrap;gap:6px">
              ${mikVar ? '<button type="button" class="btn primary mik-btn" id="aki-mik">Mikrofonla Konuş (Canlı)</button>' : ''}
              ${kayitDestek ? `<button type="button" class="btn small" id="aki-kayit" aria-pressed="false">Sesini Kaydet</button><button type="button" class="btn small" id="aki-kayit-dinle" disabled>Kaydımı Dinle</button><button type="button" class="btn small" id="aki-kayit-sil" disabled>Sil</button>` : ''}
              <button type="button" class="btn primary-soft" id="aki-tur-bitir">${turNo < 3 ? 'Bu Turu Bitir' : '3. Turu Bitir'}</button>
            </div>
            ${kayitDestek ? '<p class="small muted" id="aki-kayit-durum" role="status" style="margin:6px 0 0"></p>' : ''}
            <textarea class="giris" id="aki-girdi" rows="2" style="margin-top:10px;font-size:15px" lang="de" placeholder="${mikVar ? 'Mikrofon açıkken söylediklerin buraya yazılır (istersen mikrofonsuz yüksek sesle konuşup direkt Turu Bitir diyebilirsin)…' : 'Yüksek sesle Almanca anlat — istersen aklında kalanları buraya da not alabilirsin…'}">${esc(turMetin)}</textarea>
          </div>
          <div class="row spread" style="margin-top:12px">
            <button type="button" class="btn small" id="aki-hazirlik-don">Konuya Dön</button>
            <span class="small muted">Duraksarsan Türkçe kelime karıştırma — basit tut, akmaya devam et.</span>
          </div>
        </div>`;

        ortakBagla(konu);
        aktifZamanlayici = setInterval(() => {
          const sEl = $('#aki-sayac', kutu);
          if (!sEl?.isConnected) { sayacDurdur(); return; }
          kalanSn = Math.max(0, kalanSn - 1);
          sEl.textContent = sureFmt(kalanSn);
          const pEl = $('#aki-prog-ic', kutu);
          if (pEl) pEl.style.width = `${Math.max(0, Math.min(100, (kalanSn / baslangicSn) * 100))}%`;
          if (kalanSn === 0) {
            toast(`${turNo}. tur süresi doldu!`);
            turuBitirVeAra();
          }
        }, 1000);

        $('#aki-yardim-degis', kutu).onclick = () => {
          turMetin = $('#aki-girdi', kutu)?.value || '';
          manuelTam = !manuelTam;
          ciz();
        };
        $('#aki-kayit', kutu)?.addEventListener('click', () => {
          if (kayitYon.kaydediyorMu()) kayitYon.durdur();
          else void kayitYon.baslat();
        });
        $('#aki-kayit-dinle', kutu)?.addEventListener('click', () => kayitYon.kendiCal());
        $('#aki-kayit-sil', kutu)?.addEventListener('click', () => kayitYon.sil());
        guncelleKayit();
        $('#aki-tur-bitir', kutu).onclick = turuBitirVeAra;
        $('#aki-hazirlik-don', kutu).onclick = () => { kayitYon.temizle(); asama = 'hazirlik'; ciz(); };

        const mikBtn = $('#aki-mik', kutu);
        if (mikBtn) {
          let kesinMetin = turMetin ? turMetin + ' ' : '';
          mikBtn.onclick = () => {
            if (aktifRec) { bitirRec(); mikBtn.classList.remove('dinliyor'); mikBtn.textContent = 'Mikrofonla Konuş (Canlı)'; return; }
            const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) return;
            const rec = new SR();
            aktifRec = rec;
            rec.lang = 'de-DE';
            rec.continuous = true;
            rec.interimResults = true;
            mikBtn.classList.add('dinliyor');
            mikBtn.textContent = 'Dinleniyor… (Durdur)';
            const bitir = () => {
              if (aktifRec !== rec) return;
              aktifRec = null;
              mikBtn.classList.remove('dinliyor');
              mikBtn.textContent = 'Mikrofonla Konuş (Canlı)';
            };
            rec.onresult = ev => {
              if (aktifRec !== rec) return;
              let ara = '';
              for (let i = ev.resultIndex; i < ev.results.length; i++) {
                const parca = ev.results[i][0]?.transcript || '';
                if (ev.results[i].isFinal) kesinMetin += parca + ' ';
                else ara += parca;
              }
              const birlesik = (kesinMetin + ara).trim();
              turMetin = birlesik;
              const gEl = $('#aki-girdi', kutu);
              if (gEl) gEl.value = birlesik;
            };
            rec.onerror = ev => {
              if (aktifRec !== rec) return;
              bitir();
              if (ev?.error && ev.error !== 'aborted') toast('Mikrofon hatası: ' + ev.error);
            };
            rec.onend = bitir;
            try { rec.start(); } catch { bitir(); toast('Mikrofon başlatılamadı.'); }
          };
        }
        return;
      }

      if (asama === 'ara') {
        const son = sonuclar[turNo - 1] || { gecenSn: baslangicSn, kelimeSayisi: 0, kelimeDk: 0, metin: '' };
        const sonrakiSn = turlar[turNo] || null;
        kutu.innerHTML = `<div class="panel studyo-kart">
          ${ustBarHtml()}
          <h2 style="margin:0 0 6px">${turNo}. Tur Tamamlandı!</h2>
          <p class="small muted" style="margin:0 0 12px">Süre: <b>${son.gecenSn} sn</b>${son.kelimeSayisi ? ` · <b>${son.kelimeSayisi} kelime</b> (~<b>${son.kelimeDk}</b> kelime/dk)` : ''}</p>
          ${son.metin ? `<p class="small" lang="de" style="background:var(--panel-2);padding:10px 12px;border-radius:var(--radius-sm);border:1px solid var(--line)">${esc(son.metin)}</p>` : ''}
          ${kayitDestek && kayitYon.kayitliMi() ? `<div class="row" style="margin:8px 0;gap:6px"><button type="button" class="btn small" id="aki-kayit-dinle">Kaydımı Dinle</button><button type="button" class="btn small" id="aki-kayit-sil">Sil</button><span class="small muted" id="aki-kayit-durum" role="status"></span></div>` : ''}
          <p class="small" style="margin:12px 0 8px"><b>Bu tur kendini nasıl hissettin?</b></p>
          <div class="row" style="margin-bottom:14px">
            ${[['tikandim', 'Tıkandım'], ['orta', 'Biraz duraksadım'], ['akici', 'Akıcıydı']].map(([kod, ad]) => `<button type="button" class="btn small${son.his === ad ? ' primary-soft' : ''}" data-aki-his="${esc(ad)}">${ad}</button>`).join('')}
          </div>
          <div class="row spread">
            <button type="button" class="btn small" id="aki-model-ara">${SES_SVG} Modeli Tekrar Dinle</button>
            ${turNo < 3
              ? `<button type="button" class="btn primary" id="aki-sonraki-tur">${turNo + 1}. Tura Geç (${sonrakiSn} sn — biraz daha hızlı)</button>`
              : `<button type="button" class="btn primary" id="aki-ozet-gor">3 Turun Özetini Gör</button>`}
          </div>
        </div>`;

        ortakBagla(konu);
        $('#aki-model-ara', kutu).onclick = () => seslendir(konu.ornek.de, 0.92);
        $('#aki-kayit-dinle', kutu)?.addEventListener('click', () => kayitYon.kendiCal());
        $('#aki-kayit-sil', kutu)?.addEventListener('click', () => { kayitYon.sil(); ciz(); });
        guncelleKayit();
        kutu.querySelectorAll('[data-aki-his]').forEach(b => {
          b.onclick = () => { son.his = b.dataset.akiHis; ciz(); };
        });
        $('#aki-sonraki-tur', kutu)?.addEventListener('click', () => {
          kayitYon.temizle();
          turNo++;
          manuelTam = false;
          baslangicSn = turlar[turNo - 1];
          kalanSn = baslangicSn;
          turMetin = '';
          asama = 'tur';
          ciz();
        });
        $('#aki-ozet-gor', kutu)?.addEventListener('click', () => {
          kayitYon.temizle();
          globalThis.beceriMotoru?.beceriOlayiKaydet?.({
            beceri: 'konusma',
            dogru: true,
            yardimsiz: true,
            uniteId: null,
          });
          asama = 'ozet';
          ciz();
        });
        return;
      }

      // asama === 'ozet'
      const birlesikMetin = sonuclar.map(r => r?.metin).filter(Boolean).join('\n\n');
      kutu.innerHTML = `<div class="panel bitti">
        ${ustBarHtml()}
        <h2>4/3/2 Akıcılık Özeti · ${esc(konu.baslik)}</h2>
        <div class="sp-tablo-kapsam" style="margin:12px 0">
          <table class="sp-tablo">
            <thead><tr><th>Tur</th><th>Hedef / Geçen</th><th>Kelime</th><th>Hız</th><th>His</th></tr></thead>
            <tbody>${sonuclar.map(r => `<tr>
              <td><b>${r.turNo}. Tur</b></td>
              <td>${r.sureSn} sn / ${r.gecenSn} sn</td>
              <td>${r.kelimeSayisi || '—'}</td>
              <td>${r.kelimeDk ? r.kelimeDk + ' kel/dk' : '—'}</td>
              <td>${esc(r.his || '—')}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="row" style="justify-content:center;margin-top:12px">
          ${birlesikMetin ? '<button type="button" class="btn" id="aki-kopyala">Transkripti Kopyala</button>' : ''}
          <button type="button" class="btn" id="aki-b2-defter">B2 Sprechen Defterine Kaydet</button>
          <button type="button" class="btn" id="aki-tekrar">Aynı Konuyu Tekrarla</button>
          <button type="button" class="btn primary" id="aki-sonraki-konu">Sonraki Konu</button>
        </div>
      </div>`;

      ortakBagla(konu);
      $('#aki-b2-defter', kutu)?.addEventListener('click', () => ekranGoster('ilerleme', { b2Modul: 'sprechen' }));
      $('#aki-kopyala', kutu)?.addEventListener('click', async () => {
        try {
          await navigator.clipboard?.writeText?.(birlesikMetin);
          toast('Konuşma transkripti panoya kopyalandı');
        } catch { toast('Panoya kopyalanamadı'); }
      });
      $('#aki-tekrar', kutu).onclick = () => { kayitYon.temizle(); asama = 'hazirlik'; ciz(); };
      $('#aki-sonraki-konu', kutu).onclick = () => { kayitYon.temizle(); konuIdx = (konuIdx + 1) % konular.length; asama = 'hazirlik'; ciz(); };
    };

    ciz();
  }

  // -------------------- 3. 3 Dakika Refleks Hız Sprinti
  function sprintModuluCiz(kutu) {
    const sessiz = globalThis.sessizModMu?.();
    const aktifKartlar = D.sira.filter(k => !pasifMi(k) && (!sessiz || k.tur !== 'dikte'));
    const paket = sprintHavuzuSec(aktifKartlar, D.durum, 35);
    const skorlar = sprintSkorlariOku();

    const girisCiz = () => {
      const kaynakAd = paket.kaynak === 'olgun' ? `${paket.olgunSayisi} olgun karttan`
        : paket.kaynak === 'olgun+genc' ? 'olgun ve genç kartlardan'
        : 'aktif ünite kartlarından';
      kutu.innerHTML = `<div class="panel">
        <div class="row spread" style="margin-bottom:8px">
          <div>
            <h2 style="margin:0 0 4px">3 Dakika Refleks Hız Turu</h2>
            <p class="small muted" style="margin:0">Hedef: <b>3 saniyenin altında</b> otomatik üretim refleksi. Hızlı doğru cevaplar kombo puanı kazandırır. FSRS takvimini değiştirmez.</p>
          </div>
          <span class="chip">${esc(kaynakAd)}</span>
        </div>
        <div class="row" style="margin:14px 0">
          <button type="button" class="btn primary big" id="sp-basla" style="max-width:340px">3 Dakika Sprint Başlat</button>
        </div>
        ${skorlar.length ? `<h3 class="small" style="margin:18px 0 8px">Kişisel Skor Tablosu (En İyi 10)</h3>
          <div class="sp-tablo-kapsam"><table class="sp-tablo"><thead><tr><th>#</th><th>Tarih</th><th>Puan</th><th>Doğru</th><th>&lt;3sn Refleks</th><th>Kombo</th></tr></thead><tbody>
          ${skorlar.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(String(s.tarih || '').slice(0, 10))}</td><td><b>${s.puan}</b></td><td>${s.dogru}/${s.toplam}</td><td>${s.refleks}</td><td>x${s.enIyiKombo}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="small muted">Henüz tamamlanmış sprint skorun yok. İlk rekorunu şimdi kır!</p>'}
      </div>`;
      $('#sp-basla', kutu).onclick = () => {
        if (!paket.sorular.length) return toast('Aktif ünitelerde sprint sorusu bulunamadı.');
        oyunBaslat();
      };
    };

    const oyunBaslat = () => {
      let kalanSn = 180, sira = 0, puan = 0, dogru = 0, toplam = 0, refleks = 0, kombo = 0, enIyiKombo = 0, toplamMs = 0;
      let kartBasla = Date.now(), sonMesaj = '';

      const bitir = () => {
        if (aktifZamanlayici) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; }
        const ortMs = toplam ? Math.round(toplamMs / toplam) : 0;
        const guncel = sprintSkorKaydet({ puan, dogru, toplam, refleks, enIyiKombo, ortMs });
        kutu.innerHTML = `<div class="panel bitti">
          <h2>Sprint Tamamlandı!</h2>
          <div class="bitti-ozet">
            <div><b>${puan}</b><span>toplam puan</span></div>
            <div><b>${dogru} / ${toplam}</b><span>doğru</span></div>
            <div><b>${refleks}</b><span>&lt;3sn refleks</span></div>
            <div><b>${ortMs ? (ortMs / 1000).toFixed(1) + ' sn' : '—'}</b><span>ort. hız</span></div>
          </div>
          <p class="small muted">En yüksek kombo: <b>x${enIyiKombo}</b> · Skor tablosunda ${guncel.length} kayıt</p>
          <div class="row" style="justify-content:center">
            <button type="button" class="btn primary" id="sp-tekrar">Yeni Sprint</button>
            <button type="button" class="btn" id="sp-tablo-don">Skor Tablosu</button>
          </div>
        </div>`;
        $('#sp-tekrar', kutu).onclick = () => sprintModuluCiz(kutu);
        $('#sp-tablo-don', kutu).onclick = () => sprintModuluCiz(kutu);
      };

      const soruCiz = () => {
        if (kalanSn <= 0 || sira >= paket.sorular.length) return bitir();
        const { kart, oge } = paket.sorular[sira];
        kartBasla = Date.now();
        const kuralBaslik = kart.tur === 'kural' && kart.baslik ? ` · ${kart.baslik}` : '';
        const talimat = kart.talimat || (oge.tip === 'bosluk' ? 'Boşluğa gelen kelimeyi yaz.' : '');
        kutu.innerHTML = `<div class="panel kart sp-kart">
          <div class="row spread" style="margin-bottom:10px">
            <div class="row">
              <span class="chip sp-sure" id="sp-sure">${sureFmt(kalanSn)}</span>
              <span class="chip">Puan: <b id="sp-puan">${puan}</b></span>
              ${kombo >= 2 ? `<span class="chip new">Kombo x${kombo}</span>` : ''}
            </div>
            <button type="button" class="btn small" id="sp-bitir">Bitir</button>
          </div>
          <div class="prog" style="margin-bottom:12px"><i id="sp-refleks-bar" style="width:100%;background:var(--ok);transition:width 3s linear"></i></div>
          <div class="small muted">${esc(uniteEtiketi(kart.unite))} · ${TUR_AD[kart.tur]}${esc(kuralBaslik)}</div>
          ${talimat ? `<p class="talimat" style="margin:4px 0 6px">${esc(talimat)}</p>` : ''}
          <div class="soru"${oge.tip === 'bosluk' ? ' lang="de"' : ''}>${soruHtml(oge)}</div>
          ${sonMesaj ? `<div class="small" style="margin:-8px 0 10px">${sonMesaj}</div>` : ''}
          <input class="giris" id="sp-giris" lang="de" autocomplete="off" spellcheck="false" placeholder="Hızlıca Almancasını yaz ve Enter…">
          <div class="umlaut" id="sp-umlaut">${['ä', 'ö', 'ü', 'ß'].map(c => `<button tabindex="-1" type="button" data-c="${c}">${c}</button>`).join('')}</div>
          <div class="row spread">
            <button type="button" class="btn small" id="sp-pas">Geç</button>
            <button type="button" class="btn primary" id="sp-kontrol">Gönder <kbd>Enter</kbd></button>
          </div>
        </div>`;

        const bar = $('#sp-refleks-bar', kutu);
        if (bar) {
          void bar.offsetWidth;
          requestAnimationFrame(() => { bar.style.width = '0%'; });
        }

        const giris = $('#sp-giris', kutu);
        giris.focus({ preventScroll: true });
        kutu.querySelectorAll('#sp-umlaut button').forEach(b => {
          b.addEventListener('mousedown', e => e.preventDefault());
          b.onclick = () => {
            const s = giris.selectionStart ?? giris.value.length, e = giris.selectionEnd ?? s;
            giris.value = giris.value.slice(0, s) + b.dataset.c + giris.value.slice(e);
            giris.setSelectionRange(s + 1, s + 1); giris.focus();
          };
        });

        const gonder = val => {
          const ms = Date.now() - kartBasla;
          toplam++; toplamMs += ms;
          const res = denetle(oge, val);
          const gecti = res.kod === 'dogru' || res.kod === 'harf';
          if (gecti) {
            dogru++; kombo++;
            if (kombo > enIyiKombo) enIyiKombo = kombo;
            const hizli = ms <= 3000;
            if (hizli) refleks++;
            const kazanc = (hizli ? 15 : 10) + Math.min(20, kombo * 2);
            puan += kazanc;
            sonMesaj = `<span style="color:var(--ok);font-weight:600">✓ +${kazanc} puan${hizli ? ' · ⚡ <3sn Refleks!' : ''}</span>`;
          } else {
            kombo = 0;
            sonMesaj = `<span style="color:var(--bad)">✗ Doğrusu: <b lang="de">${esc(res.tam || oge.cevap)}</b></span>`;
          }
          sira++;
          soruCiz();
        };

        $('#sp-kontrol', kutu).onclick = () => gonder(giris.value);
        $('#sp-pas', kutu).onclick = () => gonder('');
        $('#sp-bitir', kutu).onclick = bitir;
        giris.addEventListener('keydown', e => {
          if (e.key === 'Enter' && !e.repeat && !e.isComposing) { e.preventDefault(); gonder(giris.value); }
        });
      };

      aktifZamanlayici = setInterval(() => {
        kalanSn = Math.max(0, kalanSn - 1);
        const el = $('#sp-sure', kutu);
        if (!el?.isConnected) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; return; }
        el.textContent = sureFmt(kalanSn);
        if (kalanSn <= 0) bitir();
      }, 1000);

      soruCiz();
    };

    girisCiz();
  }

  // -------------------- 4. Hata DNA'sı + Kişisel Koç & FSRS-6 Kalibrasyonu
  function dnaKocModuluCiz(kutu) {
    const dna = hataDnaAnaliz(D.kayitlar, D.kartlar);
    const koc = koclukAnalizi(D.kayitlar, D.ayar, D.durum);
    const kal = fsrsKalibrasyonAnalizi(D.kayitlar, FSRS, gunNo);
    const oncelikliId = dna.enBuyukKacak?.id || null;
    const siraliDna = dna.kategoriler.slice().sort((a, b) =>
      (b.id === oncelikliId ? 1 : 0) - (a.id === oncelikliId ? 1 : 0) || b.adet - a.adet
    );
    let kayitliKal = null;
    try { kayitliKal = JSON.parse(localStorage.getItem(FSRS_KAL_ANAHTAR) || 'null'); } catch {}
    const kayitliKalMetin = kalibrasyonMetni(kayitliKal);

    kutu.innerHTML = `
      <section class="panel">
        <div class="row spread" style="margin-bottom:8px">
          <div>
            <h2 style="margin:0 0 4px">Son 30 günün hataları</h2>
            <p class="small muted" style="margin:0">Yanlış cevapların tarayıcıda Almanca dil bilgisi kalıplarına ayrılır. En sık hata yaptığın alana tek tıkla 5 dakikalık hata çalışması başlat.</p>
          </div>
          ${dna.toplamHata ? `<span class="chip">${dna.toplamHata} hata analiz edildi</span>` : ''}
        </div>
        ${siraliDna.length ? `<div class="dna-liste">
          ${siraliDna.map(k => {
            const birincil = k.id === oncelikliId;
            return `<div class="dna-satir${birincil ? ' en-buyuk' : ''}">
            <div class="dna-bilgi">
              <div class="row spread">
                <b>${birincil ? 'En sık hata · ' : ''}${esc(k.ad)}</b>
                <span class="small"><b>${k.adet}</b> <span class="muted">(%${Math.round(k.oran * 100)})</span></span>
              </div>
              <div class="prog" style="margin:6px 0"><i style="width:${Math.max(4, Math.round(k.oran * 100))}%;background:${birincil ? 'var(--bad)' : 'var(--warn)'}"></i></div>
              <p class="small muted" style="margin:0">${esc(k.aciklama)}</p>
              ${k.ornekler.length ? `<div class="dna-ornekler">${k.ornekler.map(o => `<span class="dna-ornek-hap"><del lang="de">${esc(o.girdi)}</del> → <b lang="de">${esc(o.beklenen)}</b></span>`).join('')}</div>` : ''}
            </div>
            <button type="button" class="btn ${birincil ? 'primary' : 'small'}" data-sniper="${esc(k.id)}">5 dk hata çalışması</button>
          </div>`;
          }).join('')}
        </div>` : '<p class="small muted">Son 30 günde analiz edilecek hata kaydı yok. Çalıştıkça hata özetin otomatik oluşur.</p>'}
      </section>

      <section class="panel">
        <div class="row spread" style="margin-bottom:8px">
          <h2 style="margin:0">Kişisel Koçluk Önerileri</h2>
          <span class="chip">${koc.son30Oran === null ? 'Veri birikiyor' : `30 gün doğruluk: %${Math.round(koc.son30Oran * 100)}`}</span>
        </div>
        ${koc.oneriler.length ? `<div class="koc-liste">
          ${koc.oneriler.map((o, i) => `<div class="koc-kart koc-${esc(o.oncelik)}">
            <div>
              <b>${esc(o.baslik)}</b>
              <p class="small muted" style="margin:4px 0 0">${esc(o.aciklama)}</p>
            </div>
            ${o.buton ? `<button type="button" class="btn primary-soft small" data-koc-idx="${i}">${esc(o.buton)}</button>` : ''}
          </div>`).join('')}
        </div>` : '<p class="small" style="color:var(--ok)"><b>Harika!</b> Mevcut çalışma ayarların ve tempon verilerinle tam uyumlu.</p>'}
      </section>

      <section class="panel">
        <div class="row spread" style="margin-bottom:8px">
          <div>
            <h2 style="margin:0 0 4px">FSRS-6 Parametre Kalibrasyonu</h2>
            <p class="small muted" style="margin:0">Kişisel FSRS-6 optimizasyonu için hedef eşik 1.000 gerçek tekrardır.</p>
          </div>
          <span class="chip${koc.fsrsIlerleme.hazir ? ' new' : ''}">${koc.fsrsIlerleme.mevcut} / 1.000 tekrar</span>
        </div>
        <div class="prog" style="margin:10px 0"><i style="width:${koc.fsrsIlerleme.yuzde}%;background:${koc.fsrsIlerleme.hazir ? 'var(--ok)' : 'var(--acc)'}"></i></div>
        <div class="ilr-ozet">
          <div><b>${kal.ortTahmin === null ? '—' : '%' + Math.round(kal.ortTahmin * 100)}</b><span class="small muted">FSRS tahmin edilen hatırlama</span></div>
          <div><b>${kal.ortGercek === null ? '—' : '%' + Math.round(kal.ortGercek * 100)}</b><span class="small muted">gerçekleşen hatırlama</span></div>
          <div><b>${kal.logLoss === null ? '—' : kal.logLoss}</b><span class="small muted">Log-Loss (düşük = iyi)</span></div>
          <div><b>${kal.gozlemSayisi}</b><span class="small muted">çok günlü gözlem</span></div>
        </div>
        <p class="small">${esc(kal.yorum)}</p>
        ${kal.kovalar.length ? `<div class="kal-kovalar">
          ${kal.kovalar.map(k => `<div class="kal-kova">
            <span class="small"><b>${esc(k.ad)}</b> (${k.adet} tekrar)</span>
            <span class="small muted">Tahmin %${Math.round(k.tahmin * 100)} · Gerçek <b>%${Math.round(k.gercek * 100)}</b></span>
          </div>`).join('')}
        </div>` : ''}
        <div class="row" style="margin-top:12px">
          <button type="button" class="btn ${kal.hazir ? 'primary' : 'small'}" id="fsrs-opt-btn"${kal.hazir ? '' : ' disabled'}>${kal.hazir ? 'FSRS-6 Kişisel Kalibrasyonu Hesapla' : `Optimizasyon için ${kal.kalanTekrar} tekrar daha gerekli`}</button>
        </div>
        <p class="small muted" id="fsrs-opt-sonuc" role="status">${esc(kayitliKalMetin)}</p>
      </section>`;

    kutu.querySelectorAll('[data-sniper]').forEach(btn => {
      btn.onclick = () => sniperDrillBaslat(btn.dataset.sniper, 'studyo');
    });
    kutu.querySelectorAll('[data-koc-idx]').forEach(btn => {
      btn.onclick = async () => {
        const o = koc.oneriler[Number(btn.dataset.kocIdx)];
        if (!o?.aksiyon) return;
        if (o.aksiyon.girisModu) {
          globalThis.calismaYardim?.girisModuYaz?.(o.aksiyon.girisModu);
          toast('Akıllı Mezuniyet modu etkinleştirildi');
          dnaKocModuluCiz(kutu);
          return;
        }
        const { yenile, ...ayarFark } = o.aksiyon;
        Object.assign(D.ayar, ayarFark);
        ayarKaydet();
        durumuKur();
        toast('Koç önerisi uygulandı');
        if (yenile) { if (await ayarYazimi) location.reload(); return; }
        dnaKocModuluCiz(kutu);
      };
    });
    $('#fsrs-opt-btn', kutu)?.addEventListener('click', async e => {
      const btn = e.currentTarget;
      const out = $('#fsrs-opt-sonuc', kutu);
      if (btn.disabled) return;
      btn.disabled = true;
      if (out) out.textContent = 'Hesaplanıyor…';
      let sonuc;
      try { sonuc = await fsrsOptimizeEt(D.kayitlar, gunNo); } catch { sonuc = { ok: false, neden: 'Hesaplama tamamlanamadı.' }; }
      btn.disabled = false;
      if (!sonuc.ok) { if (out) out.textContent = sonuc.neden; return; }
      const kayit = { tarih: new Date().toISOString(), ok: true, gozlem: sonuc.gozlem, testOnce: sonuc.testOnce, testSonra: sonuc.testSonra, iyilesti: sonuc.iyilesti };
      try { localStorage.setItem(FSRS_KAL_ANAHTAR, JSON.stringify(kayit)); } catch {}
      if (out) out.textContent = kalibrasyonMetni(kayit);
      toast('FSRS-6 kalibrasyon analizi tamamlandı');
    });
  }

  function sniperDrillBaslat(katId, donus = 'ana') {
    const aktifKartlar = D.sira.filter(k => !pasifMi(k));
    const dna = hataDnaAnaliz(D.kayitlar, D.kartlar);
    const sorular = sniperDrillSorulari(katId, dna, aktifKartlar, 12);
    if (!sorular.length) return toast('Bu hata kategorisi için aktif soru bulunamadı.');
    const katBilgi = DNA_KATEGORILER.find(k => k.id === katId);
    pratikBaslat(sorular, `5 dk hata çalışması · ${katBilgi?.kisa || katId}`, donus);
  }

  return {
    DNA_KATEGORILER,
    SPRINT_SKOR_ANAHTAR,
    FSRS_KAL_ANAHTAR,
    AKICILIK_SURELER,
    AKICILIK_KONULARI,
    MINIMAL_CIFTLER,
    minimalCiftTestUygunMu,
    diyalogVeriYukle,
    akicilikYardimSeviyesi,
    akicilikHizHesapla,
    hataSiniflandir,
    hataDnaAnaliz,
    sniperDrillSorulari,
    sniperDrillBaslat,
    konusmaKarsilastir,
    konusmaHavuzuSec,
    sesKayitDestegi,
    sesKayitYoneticiOlustur,
    sprintHavuzuSec,
    sprintSkorlariOku,
    sprintSkorKaydet,
    koclukAnalizi,
    fsrsKalibrasyonAnalizi,
    fsrsOptimizeEt,
    studyoEkran,
    temizle,
  };
})();
