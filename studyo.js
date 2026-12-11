'use strict';

/* Almanca FSRS — Antrenman Stüdyosu ve Kişisel Koçluk Motoru
   1. Aktif Konuşma & Gölgeleme (Shadowing) Antrenörü (5 dk)
   2. Otomatik Hata DNA'sı & 5 Dakikalık Sniper Drill
   3. Ünite Sonu Mikro-Okuma & Mikro-Dinleme (Goethe A1 → B2 Köprüsü)
   4. 3 Dakika Refleks Hız Turu (Olgun kart refleksi + Skor Tablosu)
   5. Goethe B2 Yazma Stüdyosu (yazma.js ile entegre)
   6. Kişisel Koçluk & FSRS-6 Parametre Kalibrasyonu */
globalThis.studyoMotor = (() => {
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

    // 2. Fiil konumu / söz dizimi: aynı kelimelerin çoğu var ama sıra farklı
    if (ga.length >= 3 && ha.length >= 3) {
      const haSet = new Set(ha);
      const ortak = ga.filter(w => haSet.has(w)).length;
      if (ortak >= Math.min(ga.length, ha.length) - 1 && ga.join(' ') !== ha.join(' ')) {
        const siraFarkli = ga.filter((w, idx) => ha[idx] && ha[idx] !== w).length >= 2;
        if (siraFarkli) return 'fiil_konum';
      }
    }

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
  function konusmaKarsilastir(soylenen, hedef) {
    const a = temizKelimeler(soylenen);
    const b = temizKelimeler(hedef);
    if (!b.length) return { yuzde: 0, tamEslesme: false, parcalar: [] };
    if (!a.length) {
      return {
        yuzde: 0,
        tamEslesme: false,
        parcalar: b.map(metin => ({ metin, durum: 'eksik' })),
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
    return { yuzde, tamEslesme: eslesen === m && fazlaSayi === 0, parcalar };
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
    const karistir = arr => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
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
      if (l.ok === 'dogru' || l.ok === 'harf' || (l.ok === 'oz' && l.r >= 3)) son30Dogru++;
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

  // FSRS-6 hafif koordinat inişi (≥1000 tekrarda kişisel w parametrelerini log-loss'a göre iyileştirir).
  function fsrsOptimizeEt(kayitlar, temelW, gunNoFn) {
    const sirali = (kayitlar || [])
      .filter(l => l && l.ok !== 'oge_biliyorum' && l.ok !== 'biliyorum' && l.r >= 1 && l.r <= 4 && Number.isFinite(Date.parse(l.t)))
      .slice()
      .sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
    if (sirali.length < 1000 || !Array.isArray(temelW) || temelW.length < 21) {
      return { basarili: false, sebep: 'En az 1.000 gerçek tekrar gerekli.' };
    }

    const logLossHesapla = w => {
      const DECAY = -w[20], FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
      const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
      const R = (t, S) => Math.pow(1 + FACTOR * t / S, DECAY);
      const ilkS = g => Math.max(w[g - 1], 0.001);
      const hamD = g => w[4] - Math.exp(w[5] * (g - 1)) + 1;
      const ilkD = g => clamp(hamD(g), 1, 10);
      const sonrakiD = (D, g) => clamp(w[7] * hamD(4) + (1 - w[7]) * (D + (-w[6] * (g - 3)) * (10 - D) / 9), 1, 10);
      const kisaS = (S, g) => { let inc = Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(S, -w[19]); if (g >= 3) inc = Math.max(inc, 1); return Math.max(S * inc, 0.001); };
      const hatirlaS = (D, S, r, g) => S * (1 + Math.exp(w[8]) * (11 - D) * Math.pow(S, -w[9]) * (Math.exp((1 - r) * w[10]) - 1) * (g === 2 ? w[15] : 1) * (g === 4 ? w[16] : 1));
      const unutS = (D, S, r) => Math.max(Math.min(w[11] * Math.pow(D, -w[12]) * (Math.pow(S + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]), S / Math.exp(w[17] * w[18])), 0.001);

      const durum = new Map();
      let ll = 0, n = 0;
      for (const l of sirali) {
        const t = Date.parse(l.t);
        const st = durum.get(l.c);
        if (!st) {
          durum.set(l.c, { S: ilkS(l.r), D: ilkD(l.r), son: t });
        } else {
          const gecen = Math.max(0, gunNoFn(t) - gunNoFn(st.son));
          if (gecen >= 1) {
            const r = Math.min(0.999, Math.max(0.001, R(gecen, st.S)));
            const y = l.r === 1 ? 0 : 1;
            ll += -(y * Math.log(r) + (1 - y) * Math.log(1 - r));
            n++;
            const S = l.r === 1 ? unutS(st.D, st.S, r) : hatirlaS(st.D, st.S, r, l.r);
            durum.set(l.c, { S, D: sonrakiD(st.D, l.r), son: t });
          } else {
            durum.set(l.c, { S: kisaS(st.S, l.r), D: sonrakiD(st.D, l.r), son: t });
          }
        }
      }
      return n ? ll / n : Infinity;
    };

    const enIyiW = [...temelW];
    const onceki = logLossHesapla(enIyiW);
    let mevcut = onceki;
    const hedefler = [
      { i: 0, min: 0.05, max: 5, adim: 0.15 },
      { i: 1, min: 0.2, max: 10, adim: 0.3 },
      { i: 2, min: 0.5, max: 20, adim: 0.5 },
      { i: 3, min: 1.5, max: 40, adim: 1.2 },
      { i: 8, min: 0.4, max: 3.5, adim: 0.2 },
      { i: 11, min: 0.2, max: 4.0, adim: 0.2 },
    ];
    for (let tur = 0; tur < 2; tur++) {
      for (const h of hedefler) {
        const d = h.adim / (tur + 1);
        for (const yon of [-1, 1]) {
          const aday = [...enIyiW];
          aday[h.i] = Math.min(h.max, Math.max(h.min, aday[h.i] + yon * d));
          if (h.i <= 3 && !(aday[0] <= aday[1] && aday[1] <= aday[2] && aday[2] <= aday[3])) continue;
          const l = logLossHesapla(aday);
          if (l + 1e-4 < mevcut) {
            mevcut = l;
            enIyiW[h.i] = Math.round(aday[h.i] * 10000) / 10000;
          }
        }
      }
    }
    return {
      basarili: true,
      oncekiLogLoss: Math.round(onceki * 1000) / 1000,
      yeniLogLoss: Math.round(mevcut * 1000) / 1000,
      iyilesme: Math.round((onceki - mevcut) * 1000) / 1000,
      w: enIyiW,
    };
  }

  // ------------------------------------------------------------ Stüdyo Arayüzü
  let aktifSekme = 'konusma';
  let aktifZamanlayici = null;
  let sesDurdurucu = null;

  function temizle() {
    if (aktifZamanlayici) { clearInterval(aktifZamanlayici); aktifZamanlayici = null; }
    if (sesDurdurucu) { sesDurdurucu(); sesDurdurucu = null; }
    globalThis.yazmaEkran?.sayacDurdur?.();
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
      ['dna', 'Hata DNA & Koç'],
    ];

    $('#app').innerHTML = `
      <div class="studyo-kabuk">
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
    else dnaKocModuluCiz(kutu);
  }

  // -------------------- 1. Konuşma & Gölgeleme Antrenörü (5 dk)
  function konusmaModuluCiz(kutu) {
    const aktifKartlar = D.sira.filter(k => !pasifMi(k));
    const mikVar = Boolean(globalThis.calismaYardim?.sesleYazmaDestegi?.());
    let mod = 'golgeleme'; // 'golgeleme' | 'kur'
    let havuz = konusmaHavuzuSec(aktifKartlar, D.durum, 12, mod);
    let sira = 0, hiz = 1.0, metinGizli = false, kalanSn = 300, sayacAcik = false;
    let skorlar = [];
    let aktifRec = null;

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
    sesDurdurucu = bitirRec;

    const turOzetiCiz = (sebep = 'Tamamlandı') => {
      bitirRec();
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
        </div>
      </div>`;
      $('#kon-yeniden', kutu).onclick = () => konusmaModuluCiz(kutu);
    };

    const ciz = () => {
      bitirRec();
      if (!havuz.length) {
        kutu.innerHTML = '<div class="panel"><p class="muted">Aktif ünitelerde bu konuşma modu için uygun cümle bulunamadı.</p></div>';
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
        <div class="row spread" style="margin-bottom:12px">
          <div class="row">
            <button type="button" class="btn small${mod === 'golgeleme' ? ' primary' : ''}" data-kon-mod="golgeleme">Gölgeleme (Dinle &amp; Tekrar Et)</button>
            <button type="button" class="btn small${mod === 'kur' ? ' primary' : ''}" data-kon-mod="kur">Konuşarak Kur (TR → DE)</button>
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
          mod = b.dataset.konMod;
          havuz = konusmaHavuzuSec(aktifKartlar, D.durum, 12, mod);
          sira = 0;
          skorlar = [];
          ciz();
        };
      });
      kutu.querySelectorAll('[data-kon-hiz]').forEach(b => {
        b.onclick = () => { hiz = parseFloat(b.dataset.konHiz); ciz(); };
      });
      $('#kon-sesli-ac', kutu)?.addEventListener('click', () => globalThis.sessizModAyarla?.(false));
      $('#kon-gizle', kutu)?.addEventListener('click', () => { metinGizli = !metinGizli; ciz(); });
      $('#kon-dinle', kutu).onclick = () => seslendir(oge.de, hiz);

      const sonucCiz = metin => {
        const res = konusmaKarsilastir(metin, oge.de);
        skorlar[sira] = res.yuzde;
        const sinif = res.yuzde >= 85 ? 'ok' : res.yuzde >= 55 ? 'mid' : 'bad';
        const gizliEl = $('#kon-hedef-gizli', kutu);
        if (gizliEl) gizliEl.hidden = false;
        $('#kon-sonuc', kutu).innerHTML = `<div class="sonuc ${sinif}">
          <div class="row spread"><div class="baslik">Konuşma Eşleşmesi: %${res.yuzde}</div><span class="small muted">${res.tamEslesme ? 'Mükemmel akıcılık!' : 'Yeşil: doğru · Kırmızı: eksik · Çizili: fazla'}</span></div>
          <div class="kon-diff" lang="de">${res.parcalar.map(p => `<span class="kon-parca kon-${p.durum}">${esc(p.metin)}</span>`).join(' ')}</div>
          <div class="small muted" style="margin-top:6px" lang="de">Hedef: <b>${esc(oge.de)}</b></div>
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

      $('#kon-onceki', kutu).onclick = () => { if (sira > 0) { sira--; ciz(); } };
      $('#kon-sonraki', kutu).onclick = () => { sira++; ciz(); };
    };

    ciz();
  }

  // -------------------- 2. Mikro-Okuma & Mikro-Dinleme (Goethe B2 Köprüsü)
  function okumaModuluCiz(kutu, baslangicParcaId = null) {
    const lib = globalThis.okumaKutuphanesi;
    if (!lib) { kutu.innerHTML = '<div class="panel"><p class="muted">Okuma kütüphanesi yüklenemedi.</p></div>'; return; }
    const liste = lib.parcalar();
    let secili = (baslangicParcaId && liste.find(p => p.id === baslangicParcaId)) || liste[0];
    let sevFiltre = 'tumu';
    let hiz = 1.0, metinGizli = false, oynuyor = false, aktifCumle = -1, oynatmaJetonu = 0;
    let beklemeTimer = null, bekciTimer = null;
    let cevaplar = {}, kontrolEdildi = false;

    const zamanTemizle = () => {
      if (beklemeTimer) { clearTimeout(beklemeTimer); beklemeTimer = null; }
      if (bekciTimer) { clearTimeout(bekciTimer); bekciTimer = null; }
    };

    const durdur = () => {
      oynatmaJetonu++;
      oynuyor = false;
      aktifCumle = -1;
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
      aktifCumle = idx;
      kutu.querySelectorAll('.ok-cumle').forEach((el, i) => el.classList.toggle('aktif', i === idx));
      const metin = secili.cumleler[idx];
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
          ${secili.kelimeler?.length ? `<div class="ok-kelimeler">
            <span class="small muted" style="font-weight:600">Anahtar Kelimeler:</span>
            ${secili.kelimeler.map(k => `<span class="ok-kel-hap"><b lang="de">${esc(k.de)}</b> <span class="muted">— ${esc(k.tr)}</span></span>`).join('')}
          </div>` : ''}
          <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
          <h3>Goethe Anlama Soruları (3 Soru)</h3>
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
            <button type="button" class="btn primary" id="ok-kontrol"${kontrolEdildi ? ' hidden' : ''}>Cevapları Kontrol Et</button>
            ${kontrolEdildi ? '<button type="button" class="btn" id="ok-sifirla">Tekrar Çöz</button>' : ''}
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
        lib.skorKaydet(secili.id, dogru, secili.sorular.length);
        ciz();
        const oz = $('#ok-sonuc-ozet', kutu);
        if (oz) oz.textContent = `Sonuç: ${dogru} / ${secili.sorular.length} doğru!`;
      });
      $('#ok-sifirla', kutu)?.addEventListener('click', () => {
        cevaplar = {}; kontrolEdildi = false; ciz();
      });
    };

    ciz();
  }

  // -------------------- 3. 3 Dakika Refleks Hız Sprinti
  function sprintModuluCiz(kutu) {
    const aktifKartlar = D.sira.filter(k => !pasifMi(k));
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
    const kayitliKalMetin = kayitliKal?.basarili
      ? `Son kalibrasyon (${String(kayitliKal.tarih || '').slice(0, 10)}): Log-Loss ${kayitliKal.oncekiLogLoss} → ${kayitliKal.yeniLogLoss} (${kayitliKal.iyilesme > 0 ? '-' + kayitliKal.iyilesme + ' iyileşme' : 'varsayılan FSRS-6 zaten optimal'}).`
      : '';

    kutu.innerHTML = `
      <section class="panel">
        <div class="row spread" style="margin-bottom:8px">
          <div>
            <h2 style="margin:0 0 4px">Otomatik Hata DNA’sı (Son 30 Gün)</h2>
            <p class="small muted" style="margin:0">Yanlış cevapların tarayıcıda dil bilgisi kalıplarına ayrılır. En çok kaçak veren alana tek tıkla 5 dakikalık Sniper Drill başlat.</p>
          </div>
          ${dna.toplamHata ? `<span class="chip">${dna.toplamHata} hata analiz edildi</span>` : ''}
        </div>
        ${siraliDna.length ? `<div class="dna-liste">
          ${siraliDna.map(k => {
            const birincil = k.id === oncelikliId;
            return `<div class="dna-satir${birincil ? ' en-buyuk' : ''}">
            <div class="dna-bilgi">
              <div class="row spread">
                <b>${birincil ? '1. Kaçak · ' : ''}${esc(k.ad)}</b>
                <span class="small"><b>${k.adet}</b> <span class="muted">(%${Math.round(k.oran * 100)})</span></span>
              </div>
              <div class="prog" style="margin:6px 0"><i style="width:${Math.max(4, Math.round(k.oran * 100))}%;background:${birincil ? 'var(--bad)' : 'var(--warn)'}"></i></div>
              <p class="small muted" style="margin:0">${esc(k.aciklama)}</p>
              ${k.ornekler.length ? `<div class="dna-ornekler">${k.ornekler.map(o => `<span class="dna-ornek-hap"><del lang="de">${esc(o.girdi)}</del> → <b lang="de">${esc(o.beklenen)}</b></span>`).join('')}</div>` : ''}
            </div>
            <button type="button" class="btn ${birincil ? 'primary' : 'small'}" data-sniper="${esc(k.id)}">5 dk Sniper Drill</button>
          </div>`;
          }).join('')}
        </div>` : '<p class="small muted">Son 30 günde analiz edilecek hata kaydı yok. Çalıştıkça Hata DNA’n otomatik oluşur.</p>'}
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
    $('#fsrs-opt-btn', kutu)?.addEventListener('click', () => {
      const sonuc = fsrsOptimizeEt(D.kayitlar, W, gunNo);
      const out = $('#fsrs-opt-sonuc', kutu);
      if (!sonuc.basarili) { if (out) out.textContent = sonuc.sebep; return; }
      try { localStorage.setItem(FSRS_KAL_ANAHTAR, JSON.stringify({ tarih: new Date().toISOString(), ...sonuc })); } catch {}
      if (out) out.textContent = `Kalibrasyon tamamlandı: Log-Loss ${sonuc.oncekiLogLoss} → ${sonuc.yeniLogLoss} (${sonuc.iyilesme > 0 ? '-' + sonuc.iyilesme + ' iyileşme' : 'varsayılan FSRS-6 zaten optimal'}).`;
      toast('FSRS-6 kalibrasyon analizi tamamlandı');
    });
  }

  function sniperDrillBaslat(katId, donus = 'ana') {
    const aktifKartlar = D.sira.filter(k => !pasifMi(k));
    const dna = hataDnaAnaliz(D.kayitlar, D.kartlar);
    const sorular = sniperDrillSorulari(katId, dna, aktifKartlar, 12);
    if (!sorular.length) return toast('Bu hata kategorisi için aktif soru bulunamadı.');
    const katBilgi = DNA_KATEGORILER.find(k => k.id === katId);
    pratikBaslat(sorular, `5 dk Sniper Drill · ${katBilgi?.kisa || katId}`, donus);
  }

  return {
    DNA_KATEGORILER,
    SPRINT_SKOR_ANAHTAR,
    FSRS_KAL_ANAHTAR,
    hataSiniflandir,
    hataDnaAnaliz,
    sniperDrillSorulari,
    sniperDrillBaslat,
    konusmaKarsilastir,
    konusmaHavuzuSec,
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
