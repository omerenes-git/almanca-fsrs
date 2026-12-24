'use strict';

/* Kişisel Almanca Öğrenme Sistemi — Süre Bütçeli Günlük Program,
   Aktarım Pratiği, Hikâye Kalıcılığı ve Haftalık Öğretmen Raporu Motoru. */
globalThis.planlayiciMotor = (() => {
  const ORTAK = globalThis.ortak || (typeof require === 'function' ? require('./ortak.js') : null);
  const SURE_SECENEKLERI = [10, 20, 30, 60];
  const DURAKLATMA_ESIK_MS = 90000; // >90 sn beklemeler aktif yanıt süresi hesabına katılmaz
  const GUN_MS = 86400000;

  const VARSAYILAN_SURE_MS = {
    tanima: 6000,
    kelime: 8000,
    kalip: 12000,
    dikte: 13000,
    kural: 16000,
    aktarim: 18000,
    destek: 15000,
    yazma: 25000,
  };

  function bm() {
    return globalThis.beceriMotoru || null;
  }

  function ym() {
    return globalThis.yontemMotoru || null;
  }

  function medyan(sayilar) {
    if (!Array.isArray(sayilar) || !sayilar.length) return null;
    const sirali = [...sayilar].sort((a, b) => a - b);
    const orta = Math.floor(sirali.length / 2);
    return sirali.length % 2 === 1
      ? sirali[orta]
      : Math.round((sirali[orta - 1] + sirali[orta]) / 2);
  }

  function kartHaritasiYap(D) {
    const map = new Map();
    for (const k of D?.sira || []) {
      if (k?.id) map.set(k.id, k);
    }
    return map;
  }

  function aktifKartSuresiMs(kayitlar = [], tur = null, kartHaritasi = null) {
    const turSureleri = [];
    const genelSureleri = [];
    for (const k of Array.isArray(kayitlar) ? kayitlar : []) {
      if (!k || typeof k !== 'object') continue;
      if (k.ok === 'biliyorum' || k.ok === 'oge_biliyorum' || k.ok === 'geri' || k.y === 'eleme') continue;
      const ms = Number(k.ms);
      if (!Number.isFinite(ms) || ms <= 0 || ms > DURAKLATMA_ESIK_MS) continue;
      genelSureleri.push(ms);
      const kartTur = k.tur || kartHaritasi?.get(k.c)?.tur || null;
      if (!tur || kartTur === tur) turSureleri.push(ms);
    }
    let secilen = null;
    if (turSureleri.length >= 3) secilen = medyan(turSureleri);
    else if (tur && turSureleri.length > 0 && genelSureleri.length >= 5) {
      secilen = Math.round((medyan(turSureleri) + (VARSAYILAN_SURE_MS[tur] || 12000)) / 2);
    } else if (!tur && genelSureleri.length >= 3) {
      secilen = medyan(genelSureleri);
    }
    const taban = secilen ?? (VARSAYILAN_SURE_MS[tur] || 12000);
    return Math.min(45000, Math.max(3000, Math.round(taban)));
  }

  function gunNoAl(simdi = Date.now()) {
    const motor = bm();
    if (motor?.gunNoYerel) return motor.gunNoYerel(simdi);
    const d = new Date(simdi);
    const kayma = d.getHours() < 4 ? 1 : 0;
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - kayma) / GUN_MS);
  }

  function kartDurumuAl(D, id) {
    const durum = D?.durum;
    if (!durum || !id) return null;
    return typeof durum.get === 'function' ? (durum.get(id) || null) : (durum[id] || null);
  }

  function vadeGeldiMi(vade, bugun, simdi = Date.now()) {
    const v = Number(vade);
    if (!Number.isFinite(v)) return false;
    return v <= 100000 ? v <= bugun : v <= simdi + 15 * 60000;
  }

  function sessizAcikMi(D) {
    if (D?.ayar?.sessiz || (D?.ayar?.sesOto === false && D?.ayar?.dikte === false)) return true;
    try { return globalThis.localStorage?.getItem?.('almanca-sessiz-mod') === '1'; } catch { return false; }
  }

  function vadesiGelenKartlariSec(D, bugun, simdi = Date.now()) {
    const pasifSet = new Set(D?.ayar?.pasif || []);
    const sessiz = sessizAcikMi(D);
    const liste = [];
    for (const k of D?.sira || []) {
      if (!k || pasifSet.has(k.unite?.id)) continue;
      if (sessiz && k.tur === 'dikte') continue;
      const d = kartDurumuAl(D, k.id);
      if (!d || d.son === undefined) continue;
      if (vadeGeldiMi(d.vade, bugun, simdi)) liste.push(k);
    }
    liste.sort((a, b) => {
      const da = kartDurumuAl(D, a.id);
      const db = kartDurumuAl(D, b.id);
      const refA = Number(da.vade) <= 100000 ? bugun : simdi;
      const refB = Number(db.vade) <= 100000 ? bugun : simdi;
      const gecA = (refA - Number(da.vade)) / Math.max(1, Number(da.S) || 1);
      const gecB = (refB - Number(db.vade)) / Math.max(1, Number(db.S) || 1);
      if (gecB !== gecA) return gecB - gecA;
      return (Number(da.vade) || 0) - (Number(db.vade) || 0);
    });
    // Aynı ünite ve türden 2'den fazla kart art arda gelirse hafifçe serpiştir (en acil kart sabit).
    const anahtar = k => `${k?.unite?.id || ''}:${k?.tur || ''}`;
    for (let i = 2; i < liste.length; i++) {
      const a0 = anahtar(liste[i - 2]);
      if (a0 === anahtar(liste[i - 1]) && a0 === anahtar(liste[i])) {
        const j = liste.findIndex((x, idx) => idx > i && anahtar(x) !== a0);
        if (j > i) {
          const [sec] = liste.splice(j, 1);
          liste.splice(i, 0, sec);
        }
      }
    }
    return liste;
  }

  function yeniKartlariSec(D) {
    const pasifSet = new Set(D?.ayar?.pasif || []);
    const sessiz = sessizAcikMi(D);
    const liste = [];
    for (const k of D?.sira || []) {
      if (!k || pasifSet.has(k.unite?.id)) continue;
      if (sessiz && k.tur === 'dikte') continue;
      const d = kartDurumuAl(D, k.id);
      if (!d || d.son === undefined) liste.push(k);
    }
    return liste;
  }

  function bugunYeniSayisi(kayitlar, bugun, D) {
    const ilkGorulen = new Map();
    const norm = bm()?.kayitlariNormalizeEt
      ? bm().kayitlariNormalizeEt(kayitlar, D?.iptalIdler)
      : (Array.isArray(kayitlar) ? kayitlar : []);
    for (const k of norm) {
      if (!k || !k.c || k.ok === 'biliyorum' || k.ok === 'oge_biliyorum') continue;
      const g = k._gun ?? gunNoAl(k.t);
      if (g === null) continue;
      if (!ilkGorulen.has(k.c) || g < ilkGorulen.get(k.c)) ilkGorulen.set(k.c, g);
    }
    const bugunIds = new Set();
    for (const [cid, g] of ilkGorulen.entries()) {
      if (g === bugun) bugunIds.add(cid);
    }
    const durum = D?.durum;
    if (durum) {
      const iter = typeof durum.entries === 'function' ? durum.entries() : Object.entries(durum);
      for (const [cid, st] of iter) {
        if (!cid || !st || st.biliyorum || ilkGorulen.has(cid)) continue;
        const g = st.ilk !== undefined ? gunNoAl(st.ilk) : null;
        if (g === bugun) bugunIds.add(cid);
      }
    }
    return bugunIds.size;
  }

  function yukCarpaniHesapla(vadeSayisi, dunIlkDogruOrani = null) {
    return ORTAK.yukCarpani(vadeSayisi, dunIlkDogruOrani);
  }

  function dunIlkDogruOraniHesapla(kayitlar, bugun, D = null) {
    const dun = bugun - 1;
    const norm = bm()?.kayitlariNormalizeEt
      ? bm().kayitlariNormalizeEt(kayitlar, D?.iptalIdler)
      : (Array.isArray(kayitlar) ? kayitlar : []);
    return ORTAK.ilkDogruOrani(norm, dun, gunNoAl);
  }

  function kullanilabilirYeniKota({
    D,
    kayitlar = null,
    vadeSayisi = null,
    bugun = null,
    simdi = Date.now(),
    dunIlkDogruOrani = undefined,
  } = {}) {
    const b = bugun ?? gunNoAl(simdi);
    const aktifKayitlar = Array.isArray(kayitlar) ? kayitlar : (Array.isArray(D?.kayitlar) ? D.kayitlar : []);
    const kaliciYeniLimit = Math.max(0, Number(D?.ayar?.yeniLimit ?? 20));
    const ek = Math.max(0, Math.floor(Number(D?.ayar?.ekYeni?.[b] || D?.ayar?.ekYeni?.[String(b)] || 0)));
    const vade = (vadeSayisi !== null && Number.isFinite(Number(vadeSayisi)))
      ? Number(vadeSayisi)
      : vadesiGelenKartlariSec(D, b, simdi).length;
    const dunOran = dunIlkDogruOrani === undefined
      ? dunIlkDogruOraniHesapla(aktifKayitlar, b, D)
      : dunIlkDogruOrani;
    const carpan = D?.ayar?.yukKoruma === false ? 1 : yukCarpaniHesapla(vade, dunOran);
    const tabanKota = Math.floor(kaliciYeniLimit * carpan);
    const yapilan = bugunYeniSayisi(aktifKayitlar, b, D);
    const kalan = Math.max(0, tabanKota + ek - yapilan);
    return {
      bugun: b,
      kaliciYeniLimit,
      carpan,
      tabanKota,
      ek,
      yapilan,
      kalan,
      yukAzaldi: D?.ayar?.yukKoruma !== false && carpan < 1,
    };
  }

  function kartOgeSec(kart) {
    if (!kart?.ogeler?.length) return null;
    return kart.ogeler[0];
  }

  const TANITIM_KELIME_MS = 18000;
  const TANITIM_KURAL_MS = 25000;
  const PEKISTIRME_MS = 60000;
  const OGRENME_ADIMI_ORAN = 0.6;

  function adimTahminiSureMs(adim, D, sureGetir) {
    if (!adim) return 0;
    if (adim.adimTuru === 'studyo') return Math.max(60000, Number(adim.tahminiMs) || 180000);
    const kart = adim.kart;
    const temelMs = Number.isFinite(Number(adim.tahminiMs)) ? Number(adim.tahminiMs) : sureGetir(kart?.tur);
    if (adim.adimTuru === 'yeni' && kart) {
      const gorulmedi = typeof D?.durum?.has === 'function' ? !D.durum.has(kart.id) : !D?.durum?.[kart.id];
      if (gorulmedi) {
        // Aynı gün öğrenme adımı: yeni kart oturumda bir kez daha sorulur (ikinci soru daha kısa sürer).
        const adimMs = Math.round(temelMs * OGRENME_ADIMI_ORAN);
        if (kart.tur === 'kural') {
          return temelMs + adimMs + TANITIM_KURAL_MS + (D?.ayar?.kuralTur !== false ? PEKISTIRME_MS : 0);
        }
        if (kart.tur === 'kelime' || kart.tur === 'kalip') {
          return temelMs + adimMs + (D?.ayar?.onceGoster !== false ? TANITIM_KELIME_MS : 0);
        }
        return temelMs + adimMs;
      }
    }
    return temelMs;
  }

  // Tekrarlar bütçeyi doldursa bile her gün kulak ve ağız çalışsın: bütçenin %20'si
  // (en az 2 dk) dinlemeye veya konuşmaya ayrılır. ≤30 dk'da günden güne sırayla
  // dinleme/konuşma, 60 dk'da ikisi birden. Sessiz modda ses gerektirdiği için eklenmez.
  function garantiDinlemeKonusmaSec({ sureButcesiDk, D, sessiz = false, tumYeni = [], tumVade = [], bugun = 0, yapilan = null } = {}) {
    if (sessiz) return [];
    const okumaLib = globalThis.okumaKutuphanesi || null;
    const studyoLib = globalThis.studyoMotor || null;
    const payMs = Math.max(120000, Math.round(sureButcesiDk * 60000 * 0.2));
    const konusmaAcik = D?.ayar?.konusmaGorevi !== false;
    const pasifSet = new Set(D?.ayar?.pasif || []);
    const aktifUnite = tumYeni.find(k => !pasifSet.has(k.unite?.id))?.unite
      || tumVade.find(k => !pasifSet.has(k.unite?.id))?.unite
      || (D?.uniteler || []).find(u => !pasifSet.has(u.id))
      || null;
    const parca = okumaLib?.uniteIcinParca ? okumaLib.uniteIcinParca(Number.isInteger(aktifUnite?.no) ? aktifUnite.no : 0) : null;
    const dinleme = ms => (parca ? {
      id: `studyo:garanti:dinleme:${parca.id}`,
      sekme: 'okuma',
      parcaId: parca.id,
      baslik: `Günlük dinleme (${parca.seviye}) · ~${Math.round(ms / 60000)} dk`,
      aciklama: `${parca.baslik} — önce “Metni Gizle (Hören)” ile yalnız dinle, sonra metni açıp soruları yanıtla.`,
      tahminiMs: ms,
    } : null);
    const konusma = ms => (studyoLib && konusmaAcik ? {
      id: 'studyo:garanti:konusma',
      sekme: 'konusma',
      parcaId: null,
      baslik: `Günlük konuşma · ~${Math.round(ms / 60000)} dk`,
      aciklama: 'Gölgeleme: birkaç cümleyi dinle ve yüksek sesle tekrar et ya da mikrofonla söyle.',
      tahminiMs: ms,
    } : null);
    let gorevler;
    if (sureButcesiDk >= 60 && konusmaAcik) {
      gorevler = [dinleme(payMs / 2), konusma(payMs / 2)];
    } else {
      const sira = Math.abs(Number(bugun) || 0) % 2 === 0 ? [dinleme, konusma] : [konusma, dinleme];
      gorevler = [sira[0](payMs) || sira[1](payMs)];
    }
    // Pay günlüktür: bugün yapılan görev sonraki oturumda yeniden istenmez.
    const yapildi = sekme => Boolean(yapilan?.has?.(sekme));
    if (gorevler.length === 1 && (yapildi('okuma') || yapildi('konusma'))) return [];
    return gorevler.filter(g => g && !yapildi(g.sekme)).map(g => ({
      ...g,
      kart: null,
      oge: null,
      ogeId: null,
      adimTuru: 'studyo',
      garanti: true,
      ekPratik: true,
      aktarim: false,
      fsrsKayit: false,
      yaziliEsdeger: false,
      konuId: null,
    }));
  }

  function studyoGorevleriSec({
    sureButcesiDk,
    kalanMs,
    D,
    sessiz = false,
    tumYeni = [],
    tumVade = [],
    haricSekmeler = null,
  } = {}) {
    const okumaLib = globalThis.okumaKutuphanesi || null;
    const studyoLib = globalThis.studyoMotor || null;
    if (!okumaLib && !studyoLib) return [];
    if (kalanMs < 180000) return [];

    const pasifSet = new Set(D?.ayar?.pasif || []);
    const aktifUnite = tumYeni.find(k => !pasifSet.has(k.unite?.id))?.unite
      || tumVade.find(k => !pasifSet.has(k.unite?.id))?.unite
      || (D?.uniteler || []).find(u => !pasifSet.has(u.id))
      || null;
    const aktifUniteNo = Number(aktifUnite?.no) || 1;
    const parca = okumaLib?.uniteIcinParca ? okumaLib.uniteIcinParca(aktifUniteNo) : (okumaLib?.PARCALAR?.[0] || null);
    const b2Parca = (okumaLib?.PARCALAR || []).find(p => p.seviye === 'B2') || parca;

    const adaylar = [];
    if (sureButcesiDk === 10) {
      if (studyoLib) {
        adaylar.push({
          id: 'studyo:sprint:hiz',
          sekme: 'sprint',
          parcaId: null,
          baslik: '3 dk Refleks Hız Turu',
          aciklama: 'Kısa süreli otomatik Almanca üretim refleksi.',
          tahminiMs: 180000,
          yaziliEsdeger: true,
        });
      }
      if (okumaLib && parca) {
        adaylar.push({
          id: `studyo:okuma:${parca.id}`,
          sekme: 'okuma',
          parcaId: parca.id,
          baslik: sessiz ? `Kısa Okuma (${parca.seviye})` : `Kısa Okuma & Dinleme (${parca.seviye})`,
          aciklama: `${parca.baslik} — metni incele ve 3 soruyu yanıtla.`,
          tahminiMs: 240000,
          yaziliEsdeger: Boolean(sessiz),
        });
      }
    } else if (sureButcesiDk === 20) {
      if (okumaLib && parca) {
        adaylar.push({
          id: `studyo:okuma:${parca.id}`,
          sekme: 'okuma',
          parcaId: parca.id,
          baslik: sessiz ? `Okuma & Anlama (${parca.seviye})` : `Okuma & Dinleme (${parca.seviye})`,
          aciklama: `${parca.baslik} — bağlam içinde okuma ve 3 sınav sorusu.`,
          tahminiMs: 300000,
          yaziliEsdeger: Boolean(sessiz),
        });
      }
      if (studyoLib) {
        adaylar.push({
          id: 'studyo:sprint:refleks',
          sekme: 'sprint',
          parcaId: null,
          baslik: '3 dk Refleks Hız Turu',
          aciklama: 'Kısa üretim refleks pratiği (yazılı eşdeğer destekli).',
          tahminiMs: 180000,
          yaziliEsdeger: true,
        });
      }
    } else if (sureButcesiDk === 30) {
      if (okumaLib && parca) {
        adaylar.push({
          id: `studyo:okuma:${parca.id}`,
          sekme: 'okuma',
          parcaId: parca.id,
          baslik: sessiz ? `Sessiz Okuma & Anlama (${parca.seviye})` : `Dinleme & Okuma (${parca.seviye})`,
          aciklama: sessiz ? `${parca.baslik} — ses olmadan metin ve anlama soruları.` : `${parca.baslik} — cümle bazlı dinleme ve 3 sınav sorusu.`,
          tahminiMs: 300000,
          yaziliEsdeger: Boolean(sessiz),
        });
      }
      if (studyoLib && !sessiz) {
        adaylar.push({
          id: 'studyo:konusma:432',
          sekme: 'konusma',
          parcaId: null,
          baslik: 'Konuşma & Gölgeleme (4/3/2)',
          aciklama: 'Sesli tekrar veya 4/3/2 akıcılık turu.',
          tahminiMs: 300000,
          yaziliEsdeger: false,
        });
      } else if (studyoLib && sessiz) {
        adaylar.push({
          id: 'studyo:yazma:essiz',
          sekme: 'yazma',
          parcaId: null,
          baslik: 'Kısa Yazılı Üretim (Sessiz Eşdeğer)',
          aciklama: 'Konuşma yerine yazılı cümle ve paragraf üretimi (mikrofonsuz).',
          tahminiMs: 420000,
          yaziliEsdeger: true,
        });
      }
      if (studyoLib) {
        adaylar.push({
          id: 'studyo:sprint:refleks',
          sekme: 'sprint',
          parcaId: null,
          baslik: '3 dk Refleks Hız Turu',
          aciklama: 'Otomatik cümle kurma refleksi.',
          tahminiMs: 180000,
          yaziliEsdeger: true,
        });
      }
    } else {
      // 60 dk: yazma + süreli okuma/sınav pratiği + dinleme/konuşma + refleks
      if (studyoLib) {
        adaylar.push({
          id: 'studyo:yazma:b2',
          sekme: 'yazma',
          parcaId: null,
          baslik: 'B2 Yazma & Üretim Stüdyosu',
          aciklama: 'Planlı paragraf ve Redemittel ile serbest yazma çalışması.',
          tahminiMs: 900000,
          yaziliEsdeger: true,
        });
      }
      if (okumaLib && b2Parca) {
        adaylar.push({
          id: `studyo:okuma:${b2Parca.id}`,
          sekme: 'okuma',
          parcaId: b2Parca.id,
          baslik: sessiz ? `Süreli Okuma Pratiği (${b2Parca.seviye})` : `Süreli Dinleme & Okuma (${b2Parca.seviye})`,
          aciklama: `${b2Parca.baslik} — Goethe formatında anlama soruları.`,
          tahminiMs: 420000,
          yaziliEsdeger: Boolean(sessiz),
        });
      }
      if (studyoLib && !sessiz) {
        adaylar.push({
          id: 'studyo:konusma:60',
          sekme: 'konusma',
          parcaId: null,
          baslik: 'Konuşma & Gölgeleme (4/3/2)',
          aciklama: 'Konuşma akıcılığı ve gölgeleme pratiği.',
          tahminiMs: 360000,
          yaziliEsdeger: false,
        });
      }
      if (studyoLib) {
        adaylar.push({
          id: 'studyo:sprint:60',
          sekme: 'sprint',
          parcaId: null,
          baslik: '3 dk Refleks Hız Turu',
          aciklama: 'Hızlı üretim pekiştirmesi.',
          tahminiMs: 180000,
          yaziliEsdeger: true,
        });
      }
    }

    const secilenler = [];
    const gorulenIds = new Set();
    const konusmaKapali = D?.ayar?.konusmaGorevi === false;
    let kalan = kalanMs;
    for (const a of adaylar) {
      // Çıkarılacak görev süre ayrılmadan elenir; yoksa sığan başka görevi dışarıda bırakır.
      if (gorulenIds.has(a.id) || haricSekmeler?.has?.(a.sekme)) continue;
      if (konusmaKapali && a.sekme === 'konusma') continue;
      if (a.tahminiMs > kalan) continue;
      gorulenIds.add(a.id);
      secilenler.push({
        ...a,
        kart: null,
        oge: null,
        ogeId: null,
        adimTuru: 'studyo',
        ekPratik: true,
        aktarim: false,
        fsrsKayit: false,
        konuId: null,
      });
      kalan -= a.tahminiMs;
    }
    return secilenler;
  }

  // Bugün tekrarı da olan zor kelimenin alıştırması, tekrarından en az 4 adım sonraya alınır:
  // önce puanlı hatırlama, araya başka kartlar, sonra yazarak üretim.
  const ZOR_ARA = 4;
  function zorAdimlariYerlestir(adimlar, tumVade) {
    const vade = new Set(tumVade.map(k => k.id));
    const tasinan = adimlar.filter(a => a.adimTuru === 'zor_kelime' && vade.has(a.kart.id));
    for (const a of tasinan) adimlar.splice(adimlar.indexOf(a), 1);
    for (const a of tasinan) {
      const yer = adimlar.findIndex(x => x.adimTuru === 'tekrar' && x.kart.id === a.kart.id);
      adimlar.splice(Math.min(yer + ZOR_ARA, adimlar.length), 0, a);
    }
  }

  function gunlukPlanOlustur({
    sureDk = 10,
    D,
    profil = null,
    simdi = Date.now(),
    yerelDurum = null,
    depo = null,
    vadeListe = null,
    yeniListe = null,
    aktarimSorulari = null,
    sessiz: sessizParam = null,
    yontemYardim = null,
  } = {}) {
    const motor = bm();
    const yontem = D?.ayar?.yontemAdimlari === false ? null : ym();
    const yontemPay = yontem?.yontemPayi?.(sureDk) || null;
    const bugun = gunNoAl(simdi);
    const sessiz = sessizParam === null || sessizParam === undefined ? sessizAcikMi(D) : Boolean(sessizParam);
    const sureButcesiDk = SURE_SECENEKLERI.includes(Number(sureDk)) ? Number(sureDk) : 10;
    const butceMs = sureButcesiDk * 60000;
    const aktifYerel = yerelDurum || motor?.yerelDurumOku?.(depo) || {};
    const kartHaritasi = kartHaritasiYap(D);
    const kayitlar = Array.isArray(D?.kayitlar) ? D.kayitlar : [];

    const aktifProfil = profil || motor?.profilOlustur?.({
      kayitlar,
      durum: D,
      simdi,
      yerelDurum: aktifYerel,
    }) || null;

    const hamVade = Array.isArray(vadeListe) ? vadeListe : vadesiGelenKartlariSec(D, bugun, simdi);
    const tumVade = sessiz ? hamVade.filter(k => k?.tur !== 'dikte') : hamVade;
    const hamYeni = Array.isArray(yeniListe) ? yeniListe : yeniKartlariSec(D);
    const tumYeni = sessiz ? hamYeni.filter(k => k?.tur !== 'dikte') : hamYeni;

    // Tür bazlı aktif yanıt süresi (eleme ve >90s duraklama hariç)
    const turSureCache = new Map();
    const sureGetir = (tur) => {
      if (!turSureCache.has(tur)) turSureCache.set(tur, aktifKartSuresiMs(kayitlar, tur, kartHaritasi));
      return turSureCache.get(tur);
    };

    let tumVadeSureMs = 0;
    for (const k of tumVade) tumVadeSureMs += sureGetir(k.tur);
    const tahminiBitisDk = tumVade.length === 0 ? 0 : Math.max(1, Math.round(tumVadeSureMs / 60000));

    // Kullanıcının kalıcı D.ayar.yeniLimit değerini ASLA değiştirmeden kullanılabilir kotayı hesapla
    const kota = kullanilabilirYeniKota({
      D,
      kayitlar,
      vadeSayisi: tumVade.length,
      bugun,
      simdi,
    });
    const kalanYeniKota = kota.kalan;
    const yogunGun = (tumVadeSureMs > butceMs * 0.75) || tumVade.length >= 2.5 * sureButcesiDk;
    let efektifYeniLimit = kalanYeniKota;
    let yukAzaltildi = kota.yukAzaldi;
    if (yogunGun && kalanYeniKota > 0) {
      yukAzaltildi = true;
      const tabanKalan = Math.max(0, kota.tabanKota - kota.yapilan);
      const ekKalan = Math.max(0, kalanYeniKota - tabanKalan);
      const kisitliTaban = tumVadeSureMs >= butceMs ? 0 : Math.min(2, tabanKalan);
      efektifYeniLimit = tumVadeSureMs >= butceMs ? 0 : Math.min(kalanYeniKota, kisitliTaban + ekKalan);
    } else if (sureButcesiDk === 10 && kota.ek === 0 && kalanYeniKota > 5) {
      efektifYeniLimit = Math.min(5, kalanYeniKota);
    }

    const adimlar = [];
    const secilenKartIds = new Set();
    const studyoYapilan = new Set(aktifYerel.studyoGun?.gun === bugun ? aktifYerel.studyoGun.sekmeler : []);
    const garantiAdimlar = garantiDinlemeKonusmaSec({ sureButcesiDk, D, sessiz, tumYeni, tumVade, bugun, yapilan: studyoYapilan });
    const garantiMs = garantiAdimlar.reduce((t, g) => t + g.tahminiMs, 0);
    // Pay en baştan harcanmış sayılır; kart adımları kalan bütçeye sığdırılır.
    let harcananMs = garantiMs;

    // Öğrenme yöntemleri (FSRS dışı): ayırt etme, bağlamda kelime, dinleyip anlama, hızlı tur, durum görevi, zor kelimeler, eşleştirme.
    const yontemSayilari = { ayirt: 0, baglam: 0, dinle_anla: 0, hiz: 0, durum: 0, zor_kelime: 0, eslestir: 0 };
    let yontemListeler = null;
    const yontemAdimMs = ad => {
      if (ad.adimTuru === 'ayirt') return sureGetir('kural');
      if (ad.adimTuru === 'baglam' || ad.adimTuru === 'zor_kelime') return Math.round(sureGetir('kelime') * 1.4);
      if (ad.adimTuru === 'dinle_anla') return 15000;
      if (ad.adimTuru === 'hiz') return (ad.hedefMs || 5000) + 3000;
      if (ad.adimTuru === 'durum') return 180000;
      if (ad.adimTuru === 'eslestir') return Number(ad.tahminiMs) || 30000;
      return 15000;
    };
    // Listeden bütçeye sığdığı kadar adımı hedef diziye ekler; eklenenler listeden çıkar.
    const yontemEkle = (hedef, liste, sinirMs = butceMs) => {
      while (liste?.length) {
        const ad = liste[0];
        const ms = yontemAdimMs(ad);
        if (harcananMs + ms > sinirMs) break;
        liste.shift();
        hedef.push({ ...ad, tahminiMs: ms, konuId: ad.konuId || null });
        yontemSayilari[ad.adimTuru] = (yontemSayilari[ad.adimTuru] || 0) + 1;
        harcananMs += ms;
      }
    };
    const yontemRezerv = [];
    const sigmayan = new Set();
    let zorSec = null, zorAdet = 0;
    if (yontem && yontemPay && !Array.isArray(aktarimSorulari)) {
      const yy = yontemYardim || {};
      const ornekBul = yy.ornekBul || globalThis.calismaYardim?.ornekCumleBul;
      const ayristir = yy.ayristir || globalThis.boslukAyristir;
      const harici = new Set(tumVade.map(k => k.id));
      zorAdet = yontemPay.zor ? yontem.zorAdimSayisi(yontemPay.zor, yontem.zorCalisilacaklar({ D }).length) : 0;
      const durumAdim = yontemPay.durum ? yontem.durumAdimiSec({ D, gun: bugun }) : null;
      yontemListeler = {
        ayirt: yontemPay.ayirt ? yontem.ayirtAdimlariSec({ D, simdi, adet: yontemPay.ayirt, gun: bugun }) : [],
        baglam: yontemPay.baglam ? yontem.baglamAdimlariSec({ D, adet: yontemPay.baglam, ornekBul, ayristir, simdi, haricKartIds: harici }) : [],
        dinle_anla: yontemPay.dinle && !sessiz ? yontem.dinleAnlaAdimlariSec({ D, simdi, adet: yontemPay.dinle, gun: bugun, haricKartIds: harici }) : [],
        hiz: yontemPay.hiz ? yontem.hizAdimlariSec({ D, simdi, adet: yontemPay.hiz, gun: bugun, haricKartIds: harici }) : [],
        durum: durumAdim ? [durumAdim] : [],
        zor: [],
      };
      // Tekrarlar bütçeyi doldursa da yöntemler kaybolmasın: bütçenin ~%15'i en baştan ayrılır.
      const rezervSinir = harcananMs + Math.round(butceMs * 0.15);
      const pay = { ayirt: 2, baglam: 1, dinle_anla: 2 };
      for (const [tur, adet] of Object.entries(pay)) {
        const parca = (yontemListeler[tur] || []).slice(0, adet);
        const once = parca.length;
        yontemEkle(yontemRezerv, parca, rezervSinir);
        yontemListeler[tur].splice(0, once - parca.length);
      }
      // Zor kelimeler için ayrı ~%10 rezerv; liste uzunsa ~%15.
      const zorSinir = Math.min(butceMs, harcananMs + Math.round(butceMs * (zorAdet > yontemPay.zor ? 0.15 : 0.10)));
      // Bugün vadesi gelen zor kelime de alınır; yoksa her gün unutulan kelime hiç alıştırma görmez.
      // Tekrarı bu oturuma sığmayacak olan alınmaz: alıştırma tekrardan önce cevabı göstermesin.
      let vadeMs = zorSinir;
      for (const k of tumVade) {
        vadeMs += sureGetir(k.tur);
        if (vadeMs > butceMs) sigmayan.add(k.id);
      }
      zorSec = haric => (zorAdet ? yontem.zorKelimeAdimlariSec({ D, simdi, adet: zorAdet, ornekBul, ayristir, gun: bugun, haricKartIds: haric, sessiz }) : []);
      yontemListeler.zor = zorSec(sigmayan);
      yontemEkle(yontemRezerv, yontemListeler.zor, zorSinir);
    }

    // 1. Vadesi gelen FSRS tekrarlarını öncele
    for (const kart of tumVade) {
      const kartMs = sureGetir(kart.tur);
      if (adimlar.length > 0 && harcananMs + kartMs > butceMs) break;
      const oge = kartOgeSec(kart);
      const konuEs = motor?.kartKonuBul?.(kart, oge?.id) || {};
      adimlar.push({
        id: `tekrar:${kart.id}`,
        kart,
        oge,
        ogeId: oge?.id ?? null,
        adimTuru: 'tekrar',
        ekPratik: false,
        fsrsKayit: true,
        tahminiMs: kartMs,
        konuId: konuEs.konuId || null,
      });
      secilenKartIds.add(kart.id);
      harcananMs += kartMs;
    }

    const secilenVadeSayisi = adimlar.length;
    const kalanTekrar = Math.max(0, tumVade.length - secilenVadeSayisi);
    // Ayrılan pay bütünüyle kullanılmayınca tekrarların hepsi sığabilir: başta elenen zor kelimeler
    // yeni kartlardan önce kalan süreye alınır.
    if (zorSec && sigmayan.size && kalanTekrar === 0) {
      const alinan = yontemRezerv.filter(a => a.adimTuru === 'zor_kelime');
      const ek = zorSec(new Set(alinan.map(a => a.kart.id))).filter(a => sigmayan.has(a.kart.id));
      yontemEkle(yontemRezerv, ek.slice(0, Math.max(0, zorAdet - alinan.length)));
    }

    // 2. Kalan süre varsa hedefli kısa destek / zayıf konu ek pratiği (FSRS dışı)
    const p7 = aktifProfil?.pencereler?.[7];
    const p30 = aktifProfil?.pencereler?.[30];
    const adayZayif = p7?.ozet?.zayifKonular?.[0] || p30?.ozet?.zayifKonular?.[0] || null;
    const darHata = p7?.darHatalar?.[0] || p30?.darHatalar?.[0] || null;
    const oneriKonu = adayZayif || (darHata?.konuId ? { id: darHata.konuId, etiket: darHata.kural, dar: true, darHata } : null);
    let kullanilanOneriAnahtar = null;
    // Ek pratikte yakında doğru bilinen sorular destek ve aktarımda da hemen yinelenmez.
    const ekDinlenen = ym()?.ekDinlenenler?.(D, simdi) || new Set();

    if (kalanTekrar === 0 && (butceMs - harcananMs) >= 45000 && oneriKonu && motor?.kisaDestekPlaniHazirla) {
      const destekAtlandi = motor.oneriAtlandiMi?.(`konu:${oneriKonu.id}`, bugun, 7, aktifYerel) ||
        motor.oneriAtlandiMi?.(`plan:${oneriKonu.id}`, bugun, 7, aktifYerel);
      if (!destekAtlandi) {
        const onKosulKontrol = motor.onKosulKontroluGerekliMi?.({
          konuId: oneriKonu.id,
          profil: aktifProfil,
          D,
          tekrarlayanHata: Boolean(oneriKonu.dar || oneriKonu.darHata),
        }) || null;
        const onKosulKonuId = onKosulKontrol?.onKosulKonuId || null;
        const destekPlan = motor.kisaDestekPlaniHazirla({
          hedefKonuId: oneriKonu.id,
          onKosulKonuId,
          ayirtEtmeDogruMu: !onKosulKonuId || !onKosulKontrol?.ayirtEtmeGerekli,
          D,
          adet: sureButcesiDk >= 30 ? 4 : 2,
          haricOgeler: ekDinlenen,
        });
        const soruMs = sureGetir('kural');
        for (const s of destekPlan?.sorular || []) {
          if (harcananMs + soruMs > butceMs) break;
          adimlar.push({
            id: `destek:${s.kart.id}#${s.oge.id}`,
            kart: s.kart,
            oge: s.oge,
            ogeId: s.oge.id,
            adimTuru: 'destek',
            ekPratik: true,
            fsrsKayit: false,
            tahminiMs: soruMs,
            konuId: s.konuId || oneriKonu.id,
          });
          harcananMs += soruMs;
        }
        if (destekPlan?.sorular?.length) {
          kullanilanOneriAnahtar = `konu:${oneriKonu.id}`;
        }
      }
    }

    // 3. Süre kaldıysa ve tekrar yükü izin veriyorsa yeni kartları yerleştir (tanıtım & pekiştirme süreleri dahil)
    const adayYeniSirali = (sureButcesiDk === 20 && !Array.isArray(yeniListe))
      ? [...tumYeni].sort((a, b) => (b.tur === 'kural' ? 1 : 0) - (a.tur === 'kural' ? 1 : 0))
      : tumYeni;
    let eklenenYeni = 0;
    let onTahminSayisi = 0;
    if (kalanTekrar === 0 && efektifYeniLimit > 0) {
      for (const kart of adayYeniSirali) {
        if (eklenenYeni >= efektifYeniLimit) break;
        if (secilenKartIds.has(kart.id)) continue;
        const kartMs = adimTahminiSureMs({ kart, adimTuru: 'yeni' }, D, sureGetir);
        if (adimlar.length > 0 && harcananMs + kartMs > butceMs) break;
        const oge = kartOgeSec(kart);
        const konuEs = motor?.kartKonuBul?.(kart, oge?.id) || {};
        // Ön tahmin: yeni kural tanıtılmadan önce bir soru tahmin edilir (pretest etkisi).
        if (yontem && kart.tur === 'kural' && onTahminSayisi < (yontemPay?.ontahmin || 0)) {
          const onAdim = yontem.onTahminAdimi?.(kart, oge);
          const onMs = Math.round(sureGetir('kural') * 0.6);
          if (onAdim && harcananMs + kartMs + onMs <= butceMs) {
            adimlar.push({ ...onAdim, tahminiMs: onMs, konuId: konuEs.konuId || null });
            harcananMs += onMs;
            onTahminSayisi++;
          }
        }
        adimlar.push({
          id: `yeni:${kart.id}`,
          kart,
          oge,
          ogeId: oge?.id ?? null,
          adimTuru: 'yeni',
          ekPratik: false,
          fsrsKayit: true,
          tahminiMs: kartMs,
          konuId: konuEs.konuId || null,
        });
        secilenKartIds.add(kart.id);
        eklenenYeni++;
        harcananMs += kartMs;
      }
    }

    // 4. Yeni kelime/kalıp paketleri: paketin son yeni kartının hemen arkasına eşleştirme adımı eklenir.
    const paketler = yontem?.kelimePaketleriKur?.(adimlar, { sesli: !sessiz }) || [];
    for (const p of [...paketler].reverse()) {
      if (harcananMs + p.adim.tahminiMs <= butceMs) {
        adimlar.splice(p.sonIndeks + 1, 0, p.adim);
        harcananMs += p.adim.tahminiMs;
        yontemSayilari.eslestir = (yontemSayilari.eslestir || 0) + 1;
      }
    }

    // 4:1 serpiştirme (tekrar → yeni): her eşleştirme adımı kendi paketindeki yeni kartların hemen arkasında kalır.
    const tekrarHavuz = adimlar.filter(a => a.adimTuru === 'tekrar');
    const yeniHavuz = adimlar.filter(a => a.adimTuru === 'yeni' || a.adimTuru === 'eslestir' || a.adimTuru === 'ontahmin');
    const digerHavuz = adimlar.filter(a => a.adimTuru !== 'tekrar' && a.adimTuru !== 'yeni' && a.adimTuru !== 'eslestir' && a.adimTuru !== 'ontahmin');
    if (tekrarHavuz.length >= 4 && yeniHavuz.length > 0) {
      const yeniBloklar = [];
      let aktifBlok = [];
      for (const item of yeniHavuz) {
        aktifBlok.push(item);
        if (item.adimTuru === 'yeni' || item.adimTuru === 'eslestir') {
          yeniBloklar.push(aktifBlok);
          aktifBlok = [];
        }
      }
      if (aktifBlok.length) yeniBloklar.push(aktifBlok);
      // Yalnızca eslestir bloğunu bozmadan: tekrarlar arasında 4'te 1 yeni öğe/blok yerleştir.
      const karisik = [];
      let ti = 0, yi = 0;
      while (ti < tekrarHavuz.length || yi < yeniBloklar.length) {
        for (let k = 0; k < 4 && ti < tekrarHavuz.length; k++) karisik.push(tekrarHavuz[ti++]);
        if (yi < yeniBloklar.length) {
          const blk = yeniBloklar[yi++];
          for (const b of blk) karisik.push(b);
        }
      }
      adimlar.splice(0, adimlar.length, ...karisik, ...digerHavuz);
    }

    // 4a. Vadesi gelen somut hata kalıcılık kontrollerine (+1/+7/+30) isteğe bağlı yöntemlerden önce bütçenin %10'unu ayır.
    const eklenenKalicilikKeys = new Set();
    let kalicilikBilgi = { kontroller: [], yetersizler: [] };
    if (kalanTekrar === 0 && (butceMs - harcananMs) >= 30000 && !Array.isArray(aktarimSorulari)) {
      kalicilikBilgi = vadesiGelenHataKontrolleri({
        D,
        kayitlar,
        yerelDurum: aktifYerel,
        depo,
        simdi,
        adet: sureButcesiDk >= 30 ? 3 : 2,
      });
      const kalicilikMs = sureGetir('aktarim');
      const kalicilikSinir = Math.min(butceMs, harcananMs + Math.max(kalicilikMs, Math.round(butceMs * 0.10)));
      for (const k of kalicilikBilgi.kontroller || []) {
        const s = k?.soru;
        if (!s?.kart || !s?.oge) continue;
        if (sessiz && s.kart.tur === 'dikte') continue;
        if (harcananMs + kalicilikMs > kalicilikSinir) break;
        const anahtar = `${s.kart.id}#${s.oge.id}`;
        eklenenKalicilikKeys.add(anahtar);
        adimlar.push({
          id: `kalicilik:${k.kalipAnahtar}:${k.asama}`,
          kart: s.kart,
          oge: s.oge,
          ogeId: s.oge.id,
          adimTuru: 'kalicilik',
          ekPratik: true,
          aktarim: true,
          fsrsKayit: false,
          kalipAnahtar: k.kalipAnahtar,
          kalicilikAsama: k.asama,
          kalicilikEtiket: k.asamaEtiketi,
          kural: k.kural,
          dongu: k.dongu,
          tahminiMs: kalicilikMs,
          konuId: k.konuId || null,
        });
        harcananMs += kalicilikMs;
      }
    }

    // Öğrenme yöntemlerinin kalanı: kalıcılık rezervi ayrıldıktan sonra kalan süreye eklenir.
    if (yontemListeler && kalanTekrar === 0 && adimlar.length > 0) {
      for (const tur of ['zor', 'ayirt', 'baglam', 'dinle_anla', 'hiz', 'durum']) yontemEkle(adimlar, yontemListeler[tur]);
    }

    const aktarimKalanMs = butceMs - harcananMs;
    let aktarimBilgi = null;
    if (kalanTekrar === 0 && aktarimKalanMs >= 45000 && (Array.isArray(aktarimSorulari) || kayitlar.length > 0)) {
      let adayAktarim = Array.isArray(aktarimSorulari) ? aktarimSorulari : [];
      if (!Array.isArray(aktarimSorulari)) {
        const adayKonular = [
          ...(p30?.ozet?.gucluKonular || []).map(x => x.id),
          ...(p30?.ozet?.gelisenKonular || []).map(x => x.id),
          ...(oneriKonu?.id ? [oneriKonu.id] : []),
        ].filter((v, i, arr) => v && arr.indexOf(v) === i);
        const gecmis = Array.isArray(aktifYerel?.aktarimGecmisi) ? aktifYerel.aktarimGecmisi : [];
        const aktarimKonu = adayKonular.find(id => !gecmis.slice(-2).includes(id)) || adayKonular[0] || null;
        if (aktarimKonu) {
          aktarimBilgi = aktarimSorulariSec({
            konuId: aktarimKonu,
            D,
            kayitlar,
            simdi,
            adet: sureButcesiDk >= 30 ? 3 : 2,
            haricOgeAnahtarlari: new Set([...eklenenKalicilikKeys, ...ekDinlenen]),
          });
          adayAktarim = aktarimBilgi.sorular || [];
          if (adayAktarim.length && depo && motor?.yerelDurumYaz) {
            const yeniGecmis = [...gecmis.filter(x => x !== aktarimKonu), aktarimKonu].slice(-8);
            aktifYerel.aktarimGecmisi = yeniGecmis;
            motor.yerelDurumYaz(aktifYerel, depo);
          }
        }
      }
      const aktarimMs = sureGetir('aktarim');
      for (const s of adayAktarim) {
        if (!s?.kart || !s?.oge) continue;
        if (sessiz && s.kart.tur === 'dikte') continue;
        if (eklenenKalicilikKeys.has(`${s.kart.id}#${s.oge.id}`)) continue;
        if (harcananMs + aktarimMs > butceMs) break;
        adimlar.push({
          id: `aktarim:${s.kart.id}#${s.oge.id}`,
          kart: s.kart,
          oge: s.oge,
          ogeId: s.oge.id,
          adimTuru: 'aktarim',
          ekPratik: true,
          aktarim: true,
          fsrsKayit: false,
          tahminiMs: aktarimMs,
          konuId: s.konuId || null,
        });
        harcananMs += aktarimMs;
      }
    }

    // 4b. Süreye uygun Stüdyo görevleri (okuma/dinleme, konuşma, yazma, refleks — FSRS dışı)
    // Oturum yarıda bırakılsa da kaçmasın diye pay kart adımlarının ortasına yerleşir.
    adimlar.splice(Math.ceil(adimlar.length / 2), 0, ...garantiAdimlar);
    // Ayrılmış yöntem payı tekrarların arasına (ilk üçte birin sonuna) serpiştirilir.
    if (yontemRezerv.length) adimlar.splice(Math.ceil(adimlar.length / 3), 0, ...yontemRezerv);

    zorAdimlariYerlestir(adimlar, tumVade);

    if (adimlar.length > 0 && kalanTekrar === 0 && (butceMs - harcananMs) >= 180000) {
      const studyoGorevler = studyoGorevleriSec({
        sureButcesiDk,
        kalanMs: butceMs - harcananMs,
        D,
        sessiz,
        tumYeni,
        tumVade,
        haricSekmeler: new Set([...garantiAdimlar.map(g => g.sekme), ...studyoYapilan]),
      });
      for (const g of studyoGorevler) {
        if (harcananMs + g.tahminiMs > butceMs) break;
        adimlar.push(g);
        harcananMs += g.tahminiMs;
      }
    }

    // 5. Özet ve kuyruk TEK KAYNAKTAN (adimlar dizisinden) üretilir
    let tekrarSayisi = 0;
    let yeniSayisi = 0;
    let destekSayisi = 0;
    let aktarimSayisi = 0;
    let kalicilikSayisi = 0;
    let studyoSayisi = 0;
    let dinlemeSayisi = 0;
    let uretimSayisi = 0;
    let ekPratikSayisi = 0;
    let fsrsSayisi = 0;
    for (const adim of adimlar) {
      if (adim.adimTuru === 'tekrar') tekrarSayisi++;
      else if (adim.adimTuru === 'yeni') yeniSayisi++;
      else if (adim.adimTuru === 'destek') destekSayisi++;
      else if (adim.adimTuru === 'kalicilik') kalicilikSayisi++;
      else if (adim.adimTuru === 'aktarim') aktarimSayisi++;
      else if (adim.adimTuru === 'studyo') studyoSayisi++;
      if (adim.kart?.tur === 'dikte' || adim.dinleme || (adim.garanti && adim.sekme === 'okuma')) dinlemeSayisi++;
      if (!adim.dinleme && (['kural', 'kalip', 'yazma'].includes(adim.kart?.tur) || adim.uretim || adim.sekme === 'yazma' || adim.sekme === 'konusma')) uretimSayisi++;
      if (adim.ekPratik) ekPratikSayisi++;
      else fsrsSayisi++;
    }

    const oturumTahminiDk = adimlar.length === 0 ? 0 : Math.max(1, Math.round(harcananMs / 60000));
    let kisaPlanNedeni = '';
    if (adimlar.length > 0 && harcananMs < butceMs * 0.7 && (sureButcesiDk - oturumTahminiDk) >= 2) {
      if (kalanYeniKota === 0 && tumVade.length === 0) {
        kisaPlanNedeni = `Günlük yeni kart sınırın (${kota.kaliciYeniLimit}) tamamlandığı ve bekleyen ek uygun görev kalmadığı için program ${oturumTahminiDk} dk sürüyor; sınır artırılmadı ve kart tekrarlanmadı.`;
      } else if (eklenenYeni >= adayYeniSirali.length) {
        kisaPlanNedeni = `Aktif ünitelerdeki uygun yeni kartlar bittiği ve kart tekrarı yapılmadığı için program ${oturumTahminiDk} dk ile sınırlı kaldı.`;
      } else {
        kisaPlanNedeni = `Günlük yeni kart sınırın (${kota.kaliciYeniLimit}) korunduğu ve uygun ek görev bulunmadığı için ${sureButcesiDk} dk yerine ${oturumTahminiDk} dk planlandı.`;
      }
    }

    // Veriye dayalı tek kısa gerekçe
    let gerekce = '';
    if (!kayitlar.length) {
      gerekce = adimlar.length
        ? `İlk oturumun için ${sureButcesiDk} dk içine ${yeniSayisi} temel kart${studyoSayisi ? ` ve ${studyoSayisi} Stüdyo görevi` : ''} yerleştirildi.`
        : 'Şu anda aktif ünitelerde çalışılacak kart yok.';
    } else if (kalanTekrar > 0) {
      gerekce = `${tumVade.length} vadesi gelen tekrardan ${tekrarSayisi} tanesi ${sureButcesiDk} dk içine alındı (${kalanTekrar} tekrar kaldı).${yukAzaltildi ? ' Tekrarlar biriktiği için yeni kart yükü bugün azaltıldı.' : ''}`;
    } else if (adayZayif && destekSayisi > 0) {
      const yanlisSayi = adayZayif.yardimsiz - adayZayif.yardimsizDogru;
      const pencereGun = p7?.ozet?.zayifKonular?.some(z => z.id === adayZayif.id) ? 7 : 30;
      gerekce = `Son ${pencereGun} günde ${adayZayif.etiket} alanında ${adayZayif.yardimsiz} ilk denemenin ${yanlisSayi}'inde zorlandın; bugün ${destekSayisi} kısa destek sorusu eklendi.`;
    } else if (darHata && destekSayisi > 0) {
      gerekce = `Son günlerde ${darHata.kural} kalıbında ${darHata.sayi} hata görüldü; odaklı kısa tekrar eklendi.`;
    } else if (adimlar.length > 0) {
      const parcalar = [];
      if (tekrarSayisi) parcalar.push(`${tekrarSayisi} tekrar`);
      if (yeniSayisi) parcalar.push(`${yeniSayisi} yeni kart`);
      if (kalicilikSayisi) parcalar.push(`${kalicilikSayisi} kalıcılık kontrolü`);
      if (aktarimSayisi) parcalar.push(`${aktarimSayisi} aktarım`);
      if (studyoSayisi) parcalar.push(`${studyoSayisi} Stüdyo görevi`);
      const yontemToplam = Object.values(yontemSayilari).reduce((t, x) => t + x, 0);
      if (yontemToplam) parcalar.push(`${yontemToplam} alıştırma`);
      gerekce = `${sureButcesiDk} dk için ${parcalar.join(', ')} planlandı${sessiz ? ' (sessiz mod: yazılı eşdeğer).' : '.'}`;
    } else {
      gerekce = p30?.genel?.yeterli
        ? 'Bugünkü vadesi gelen tekrarların ve hedeflerin tamamı temiz.'
        : 'Henüz yeterli veri yok; vadesi gelen veya yeni kart bulunduğunda burada planlanır.';
    }
    if (garantiMs > 0) gerekce += ` Her gün dinleme/konuşma için ~${Math.round(garantiMs / 60000)} dk ayrıldı.`;

    const sonrakiHedef = adayZayif
      ? `${adayZayif.etiket} konusunda yardımsız başarıyı yükseltmek`
      : kalanTekrar > 0
        ? `Kalan ${kalanTekrar} vadesi gelen tekrarı tamamlamak`
        : tumYeni.length > 0
          ? `${tumYeni[0].unite?.ad || tumYeni[0].unite?.baslik || 'Sıradaki ünite'} kartlarına devam etmek`
          : 'Mevcut konuları pekiştirmek';

    const tabanKalanGun = Math.max(0, kota.tabanKota - kota.yapilan);
    return {
      surum: 1,
      gun: bugun,
      sureButcesiDk,
      butceMs,
      oturumTahminiDk,
      tahminiBitisDk,
      tumVadeSureMs,
      yukAzaltildi,
      efektifYeniLimit,
      kalanYeniKota,
      ekYeni: kota.ek,
      ekYeniKullanildi: Math.max(0, eklenenYeni - tabanKalanGun),
      oturumDisiKalanYeni: Math.max(0, kalanYeniKota - eklenenYeni),
      kisaPlanNedeni,
      sessizMod: sessiz,
      sesVeyaMikrofonZorunlu: false,
      ozet: {
        toplamAdim: adimlar.length,
        tekrarSayisi,
        yeniSayisi,
        destekSayisi,
        kalicilikSayisi,
        aktarimSayisi,
        studyoSayisi,
        dinlemeSayisi,
        uretimSayisi,
        ekPratikSayisi,
        fsrsSayisi,
        yontemSayilari,
        onTahminSayisi,
        toplamVade: tumVade.length,
        kalanTekrar,
        tahminiSureMs: harcananMs,
      },
      adimlar,
      gerekce,
      oneriAnahtar: kullanilanOneriAnahtar,
      sonrakiHedef,
      aktarimNotu: aktarimBilgi && !aktarimBilgi.bulundu ? aktarimBilgi.mesaj : '',
      kalicilikUyarilari: kalicilikBilgi.yetersizler || [],
    };
  }

  /* =====================================================================
     Aşama 5: Farklı bağlamda aktarım soruları ve hikâye kalıcılığı
     ===================================================================== */
  function kisiZamirTespiti(metin) {
    const k = String(metin || '').toLowerCase();
    const bulunan = new Set();
    if (/\b(ich|mich|mir|mein\w*)\b/.test(k)) bulunan.add('1sg');
    if (/\b(du|dich|dir|dein\w*)\b/.test(k)) bulunan.add('2sg');
    if (/\b(er|ihn|ihm|sein\w*|sie|ihr\w*|es|man)\b/.test(k)) bulunan.add('3sg');
    if (/\b(wir|uns|unser\w*)\b/.test(k)) bulunan.add('1pl');
    if (/\b(ihr|euch|euer\w*)\b/.test(k)) bulunan.add('2pl');
    if (/\b(sie|ihnen)\b/.test(k)) bulunan.add('3pl_sie');
    return bulunan;
  }

  function zamanYapiTespiti(metin) {
    const k = String(metin || '').toLowerCase();
    const bulunan = new Set();
    if (/\b(wird|werden|werde|wurde|wurden|worden)\b/.test(k)) bulunan.add('passiv_futur');
    if (/\b(würde|hätte|wäre|könnte|sollte|müsste|dürfte|wollte)\b/.test(k)) bulunan.add('konj2');
    if (/\b(hatte|war|waren|hatten|ge\w{2,}|partizip)\b/.test(k)) bulunan.add('gecmis');
    if (/\b(habe|hast|hat|habt|bin|bist|ist|sind|seid)\b/.test(k)) bulunan.add('perfekt');
    if (!bulunan.size) bulunan.add('simdiki');
    return bulunan;
  }

  const DATIV_ISARETCI = new Set([
    'mir', 'dir', 'ihm', 'ihr', 'uns', 'euch', 'ihnen',
    'dem', 'der', 'den', 'einem', 'einer', 'keinem', 'keiner', 'keinen',
    'meinem', 'meiner', 'meinen', 'deinem', 'deiner', 'deinen',
    'seinem', 'seiner', 'seinen', 'ihrem', 'ihrer', 'ihren',
    'unserem', 'unserer', 'unseren', 'eurem', 'eurer', 'euren',
    'diesem', 'dieser', 'diesen', 'welchem', 'welcher', 'welchen',
  ]);
  const YARDIMCI_FIIL_SET = new Set(['habe', 'hast', 'hat', 'haben', 'habt', 'bin', 'bist', 'ist', 'sind', 'seid']);
  const KALICILIK_ASAMALAR = [
    { ad: 'gun1', etiket: '+1 gün', gecikme: 1, pencere: 3 },
    { ad: 'gun7', etiket: '+7 gün', gecikme: 7, pencere: 11 },
    { ad: 'gun30', etiket: '+30 gün', gecikme: 30, pencere: 45 },
  ];
  const KALICILIK_DURUM_ETIKET = {
    takipte: 'Takipte',
    kalici_duzeldi: 'Kalıcı olarak düzeldi',
    yeniden_takip: 'Yeniden takipte',
    havuz_yetersiz: 'Uygun soru havuzu yetersiz',
  };
  const ASAMA_DURUM_ETIKET = {
    bekliyor: 'Bekliyor',
    yardimsiz_dogru: 'Yardımsız doğru',
    ipucuyla_dogru: 'İpucuyla doğru',
    yanlis: 'Yanlış',
    kacirildi: 'Kaçırıldı (yanlış sayılmaz)',
  };

  function konuIdFromKalip(kalipAnahtar, motor = bm()) {
    if (!kalipAnahtar || typeof kalipAnahtar !== 'string') return null;
    if (kalipAnahtar.startsWith('dativ_fiil:')) return 'dativ';
    if (kalipAnahtar === 'perfekt:yardimci_fiil') return 'perfekt_sein';
    if (kalipAnahtar === 'sozdizimi:yan_cumle') return 'yan_cumle_temel';
    if (kalipAnahtar === 'sozdizimi:v2') return 'temel_soz_dizimi';
    if (kalipAnahtar.startsWith('konu:')) return kalipAnahtar.slice(5);
    if (kalipAnahtar.startsWith('edat:')) {
      const edat = kalipAnahtar.slice(5);
      if (motor?.DATIV_EDAT?.has?.(edat)) return 'dativ';
      if (motor?.AKK_EDAT?.has?.(edat)) return 'akkusativ';
      if (motor?.WECHSEL_EDAT?.has?.(edat)) return 'wechselpraposition';
      if (motor?.GEN_EDAT?.has?.(edat)) return 'genitiv';
    }
    return null;
  }

  function ogeTamMetin(oge) {
    if (!oge) return '';
    if (Array.isArray(oge.tamlar) && oge.tamlar[0]) return String(oge.tamlar[0]);
    if (typeof oge.soru === 'string' && /\{[^{}]+\}/.test(oge.soru)) return oge.soru.replace(/\{([^{}]*)\}/g, '$1');
    return String(oge.cevap || '');
  }

  function ogeBoslukParcalari(oge) {
    if (!oge) return [];
    const cikti = [];
    if (Array.isArray(oge.bosluklar) && oge.bosluklar.length) {
      for (const b of oge.bosluklar) {
        if (Array.isArray(b)) for (const v of b) cikti.push(String(v).toLowerCase());
      }
      return cikti;
    }
    if (typeof oge.soru === 'string' && /\{[^{}]+\}/.test(oge.soru)) {
      const esles = [...oge.soru.matchAll(/\{([^{}]+)\}/g)];
      for (const m of esles) for (const v of m[1].split('|')) cikti.push(v.trim().toLowerCase());
      return cikti;
    }
    if (oge.tip === 'bosluk' && Array.isArray(oge.parcalar)) {
      for (let idx = 0; idx < oge.parcalar.length; idx++) {
        const p = oge.parcalar[idx];
        if (p && typeof p === 'object' && typeof p.cevap === 'string') cikti.push(p.cevap.toLowerCase());
        else if (idx % 2 === 1 && typeof p === 'string') cikti.push(p.toLowerCase());
      }
    }
    return cikti;
  }

  function kelimelereBol(metin) {
    return String(metin || '').toLowerCase().replace(/[^a-zäöüß\s]/gi, ' ').trim().split(/\s+/).filter(Boolean);
  }

  function hedefKalipOgeUygunMu(kart, oge, kalipAnahtar, motor = bm()) {
    if (!kalipAnahtar || !oge) return true;
    const tam = ogeTamMetin(oge);
    const tamKelimeler = kelimelereBol(tam);
    const boslukParcalari = ogeBoslukParcalari(oge);
    const boslukKelimeler = boslukParcalari.flatMap(kelimelereBol);
    const boslukMu = boslukParcalari.length > 0;

    if (kalipAnahtar.startsWith('dativ_fiil:')) {
      const lemma = kalipAnahtar.slice('dativ_fiil:'.length);
      const fiilListesi = motor?.DATIV_FIILLER || [{ lemma: 'helfen', formlar: ['helfe', 'hilfst', 'hilft', 'helft', 'helfen', 'half', 'halfst', 'halfen', 'geholfen'] }];
      const fiil = fiilListesi.find(f => f.lemma === lemma);
      const formlar = fiil ? fiil.formlar : [lemma];
      const fiilVar = tamKelimeler.some(w => formlar.includes(w)) || (lemma === 'weh tun' && tamKelimeler.includes('weh'));
      if (!fiilVar) return false;
      const dativTamVar = tamKelimeler.some(w => DATIV_ISARETCI.has(w));
      if (!dativTamVar) return false;
      if (boslukMu) {
        return boslukKelimeler.some(w => DATIV_ISARETCI.has(w));
      }
      return true;
    }

    if (kalipAnahtar.startsWith('edat:')) {
      const edat = kalipAnahtar.slice(5);
      if (!tamKelimeler.includes(edat)) return false;
      if (boslukMu) {
        return boslukKelimeler.includes(edat) || boslukKelimeler.some(w => DATIV_ISARETCI.has(w) || ['den', 'die', 'das', 'einen', 'eine', 'ein', 'im', 'ins', 'am', 'ans', 'zum', 'zur', 'vom', 'beim', 'mich', 'dich', 'ihn'].includes(w));
      }
      return true;
    }

    if (kalipAnahtar === 'perfekt:yardimci_fiil') {
      const auxVar = tamKelimeler.some(w => YARDIMCI_FIIL_SET.has(w));
      if (!auxVar) return false;
      if (boslukMu) return boslukKelimeler.some(w => YARDIMCI_FIIL_SET.has(w));
      return true;
    }

    if (kalipAnahtar === 'sozdizimi:yan_cumle') {
      return /\b(weil|dass|obwohl|wenn|als|ob|nachdem|bevor|während)\b/i.test(tam);
    }

    if (kalipAnahtar.startsWith('artikel:')) {
      const isim = kalipAnahtar.slice('artikel:'.length);
      if (isim && !tamKelimeler.includes(isim)) return false;
      if (boslukMu) return boslukKelimeler.some(w => DATIV_ISARETCI.has(w) || ['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer'].includes(w));
      return true;
    }

    const hedefKonu = konuIdFromKalip(kalipAnahtar, motor);
    if (hedefKonu && motor?.kartKonuBul) {
      const es = motor.kartKonuBul(kart, oge.id);
      return es?.konuId === hedefKonu || (es?.ikincilKonular || []).includes(hedefKonu);
    }
    return true;
  }

  function aktarimSorulariSec({
    konuId = null,
    kalipAnahtar = null,
    D,
    kayitlar = null,
    simdi = Date.now(),
    adet = 3,
    haricOgeAnahtarlari = null,
  } = {}) {
    const motor = bm();
    const hedefKonuId = konuId || konuIdFromKalip(kalipAnahtar, motor);
    if ((!hedefKonuId && !kalipAnahtar) || !D) {
      return {
        bulundu: false,
        konuId: hedefKonuId || null,
        kalipAnahtar: kalipAnahtar || null,
        sorular: [],
        farkliBaglamSayisi: 0,
        eksikNedeni: 'parametre_eksik',
        mesaj: 'Son 7 günde görülmemiş farklı bağlamda uygun aktarım sorusu bulunamadı.',
      };
    }

    const bugun = gunNoAl(simdi);
    const aktifKayitlar = Array.isArray(kayitlar) ? kayitlar : (Array.isArray(D.kayitlar) ? D.kayitlar : []);
    const norm = motor?.kayitlariNormalizeEt
      ? motor.kayitlariNormalizeEt(aktifKayitlar, D?.iptalIdler)
      : aktifKayitlar;

    const son7Gorulen = new Set();
    const gorulenKartIds = new Set();
    const gorulenKisi = new Set();
    const gorulenZaman = new Set();

    const kartMap = kartHaritasiYap(D);
    for (const k of norm) {
      const gun = k._gun ?? gunNoAl(k.t);
      if (gun === null || gun < bugun - 6 || gun > bugun) continue;
      const ogeId = motor?.kayitOgeDegeri ? motor.kayitOgeDegeri(k) : String(k.i ?? k.oge ?? '0');
      son7Gorulen.add(`${k.c}#${ogeId}`);
      const es = motor?.kartKonuBul?.(kartMap.get(k.c), ogeId);
      if (hedefKonuId && (es?.konuId === hedefKonuId || (es?.ikincilKonular || []).includes(hedefKonuId))) {
        gorulenKartIds.add(k.c);
        const kart = kartMap.get(k.c);
        const oge = kart?.ogeler?.find(x => String(x.id) === String(ogeId));
        if (oge?.cevap) {
          for (const p of kisiZamirTespiti(oge.cevap)) gorulenKisi.add(p);
          for (const z of zamanYapiTespiti(oge.cevap)) gorulenZaman.add(z);
        }
      }
    }

    const haricSet = new Set(haricOgeAnahtarlari instanceof Set ? haricOgeAnahtarlari : (Array.isArray(haricOgeAnahtarlari) ? haricOgeAnahtarlari : []));
    const pasifSet = new Set(D?.ayar?.pasif || []);
    const havuz = [];
    const gorulenAday = new Set();

    if (hedefKonuId && motor?.konuIcinOgeler) {
      for (const item of motor.konuIcinOgeler(hedefKonuId, D, { pasifDahil: false })) {
        const key = `${item.kart?.id}#${item.oge?.id}`;
        if (!gorulenAday.has(key)) {
          gorulenAday.add(key);
          havuz.push({ ...item, konuUyumlu: true });
        }
      }
    }
    if (kalipAnahtar) {
      for (const kart of D?.sira || []) {
        if (!kart || pasifSet.has(kart.unite?.id)) continue;
        if (kart.tur !== 'kural' && kart.tur !== 'kalip') continue;
        for (const oge of kart.ogeler || []) {
          const key = `${kart.id}#${oge.id}`;
          if (gorulenAday.has(key)) continue;
          gorulenAday.add(key);
          havuz.push({ kart, oge, konuUyumlu: false });
        }
      }
    }

    const adaylar = havuz.filter(({ kart, oge }) => {
      if (!kart || !oge || !oge.soru || !oge.cevap) return false;
      const key = `${kart.id}#${oge.id}`;
      if (son7Gorulen.has(key) || haricSet.has(key)) return false;
      // "Bu soruyu biliyorum" ile havuzdan çıkarılan soru aktarım/kalıcılıkta da gelmez.
      if (D?.ogeBilinen?.get?.(kart.id)?.has?.(oge.id) || D?.durum?.get?.(kart.id)?.kapali) return false;
      if (kalipAnahtar && !hedefKalipOgeUygunMu(kart, oge, kalipAnahtar, motor)) return false;
      return true;
    });

    if (!adaylar.length) {
      return {
        bulundu: false,
        konuId: hedefKonuId,
        kalipAnahtar: kalipAnahtar || null,
        sorular: [],
        farkliBaglamSayisi: 0,
        eksikNedeni: 'havuz_yetersiz',
        mesaj: 'Son 7 günde görülmemiş farklı bağlamda uygun aktarım sorusu bulunamadı (uygun havuz örneği yetersiz).',
      };
    }

    const puanli = adaylar.map(({ kart, oge, konuUyumlu }) => {
      let baglamSkor = konuUyumlu ? 1 : 0;
      const farklar = [];
      if (!gorulenKartIds.has(kart.id)) {
        baglamSkor += 3;
        farklar.push('farkli_havuz');
      }
      const tam = ogeTamMetin(oge);
      const kisiler = kisiZamirTespiti(tam);
      if ([...kisiler].some(p => !gorulenKisi.has(p))) {
        baglamSkor += 2;
        farklar.push('farkli_kisi');
      }
      const zamanlar = zamanYapiTespiti(tam);
      if ([...zamanlar].some(z => !gorulenZaman.has(z))) {
        baglamSkor += 2;
        farklar.push('farkli_zaman');
      }
      if (oge.tip !== 'bosluk') baglamSkor += 1;
      return { kart, oge, baglamSkor, farklar };
    });

    puanli.sort((a, b) => b.baglamSkor - a.baglamSkor || String(a.kart.id).localeCompare(String(b.kart.id)));

    const havuzGruplari = new Map();
    for (const item of puanli) {
      if (!havuzGruplari.has(item.kart.id)) havuzGruplari.set(item.kart.id, []);
      havuzGruplari.get(item.kart.id).push(item);
    }
    const hedefAdet = Math.max(1, Math.min(10, Number(adet) || 3));
    const secilenler = [];
    const eklenenKeys = new Set();
    let tur = 0;
    while (secilenler.length < hedefAdet) {
      let eklendi = false;
      for (const grup of havuzGruplari.values()) {
        if (tur < grup.length && secilenler.length < hedefAdet) {
          const item = grup[tur];
          const k = `${item.kart.id}#${item.oge.id}`;
          if (!eklenenKeys.has(k)) {
            eklenenKeys.add(k);
            secilenler.push({
              kart: item.kart,
              oge: item.oge,
              konuId: hedefKonuId,
              kalipAnahtar: kalipAnahtar || null,
              ekPratik: true,
              aktarim: true,
              fsrsKayit: false,
              baglamFarki: item.farklar,
            });
            eklendi = true;
          }
        }
      }
      if (!eklendi) break;
      tur++;
    }

    const farkliBaglamSayisi = secilenler.filter(x => x.baglamFarki.length > 0).length;
    return {
      bulundu: secilenler.length > 0,
      konuId: hedefKonuId,
      kalipAnahtar: kalipAnahtar || null,
      sorular: secilenler,
      farkliBaglamSayisi,
      mesaj: `${secilenler.length} yeni bağlam aktarım sorusu hazırlandı.`,
    };
  }

  function kalicilikTakipGorunum(takip, bugun) {
    const asamalar = {};
    let basariliSayisi = 0;
    let kacirilanSayisi = 0;
    let yanlisSayisi = 0;
    const farkliOgeler = new Set();
    for (const def of KALICILIK_ASAMALAR) {
      const a = takip.asamalar?.[def.ad] || { vadeGun: takip.tespitGun + def.gecikme, sonGun: takip.tespitGun + def.pencere, durum: 'bekliyor', ogeAnahtar: null, sonucGun: null, yardimsiz: null };
      let durum = a.durum;
      if (durum === 'bekliyor' && Number.isFinite(bugun) && bugun > a.sonGun) {
        durum = 'kacirildi';
      }
      if (durum === 'yardimsiz_dogru') {
        basariliSayisi++;
        if (a.ogeAnahtar) farkliOgeler.add(a.ogeAnahtar);
      } else if (durum === 'kacirildi') kacirilanSayisi++;
      else if (durum === 'yanlis') yanlisSayisi++;
      asamalar[def.ad] = {
        ...a,
        durum,
        etiket: ASAMA_DURUM_ETIKET[durum] || durum,
        asamaEtiketi: def.etiket,
      };
    }
    const kaliciDuzeldi = basariliSayisi === 3 && farkliOgeler.size >= 3;
    const durum = kaliciDuzeldi ? 'kalici_duzeldi' : (takip.durum || 'takipte');
    return {
      ...takip,
      durum,
      durumEtiketi: KALICILIK_DURUM_ETIKET[durum] || KALICILIK_DURUM_ETIKET.takipte,
      asamalar,
      basariliSayisi,
      kacirilanSayisi,
      yanlisSayisi,
      donguSayisi: takip.dongu || 1,
      oncekiDonguler: Array.isArray(takip.gecmis) ? takip.gecmis : [],
    };
  }

  function asamalarOlustur(tespitGun) {
    const out = {};
    for (const def of KALICILIK_ASAMALAR) {
      out[def.ad] = {
        vadeGun: tespitGun + def.gecikme,
        sonGun: tespitGun + def.pencere,
        durum: 'bekliyor',
        ogeAnahtar: null,
        sonucGun: null,
        yardimsiz: null,
      };
    }
    return out;
  }

  const OTO_HATA_ONEK = 'hatalarim:oto:';

  function kisaOzet(metin) {
    let h = 5381;
    for (const ch of String(metin)) h = ((h * 33) ^ ch.codePointAt(0)) >>> 0;
    return h.toString(36);
  }

  // Aynı hata kalıbı `pencereGun` içinde `esik` kez yardımsız tekrarlanınca, hata yapılan
  // asıl sorulardan "Hatalarım" için kişisel kural kartı üretir. Yalnız kayıtlardan türetilir;
  // böylece her cihazda aynı kimlikle oluşur ve FSRS geçmişi senkronla korunur.
  function otomatikHataKartlariUret({ D, kayitlar = null, simdi = Date.now(), esik = 3, pencereGun = 30, enCokOge = 8 } = {}) {
    const motor = bm();
    if (!motor?.hataAcikla || !D) return [];
    const bugun = gunNoAl(simdi);
    const aktifKayitlar = Array.isArray(kayitlar) ? kayitlar : (Array.isArray(D.kayitlar) ? D.kayitlar : []);
    const norm = motor.kayitlariNormalizeEt ? motor.kayitlariNormalizeEt(aktifKayitlar, D.iptalIdler) : aktifKayitlar;
    const kartMap = kartHaritasiYap(D);
    const gruplar = new Map();
    // Aslına "biliyorum" denen soru kopyalanmaz. Durum henüz kurulmadığı için kayıtlardan okunur.
    const bilinenOge = new Set(), sonKayit = new Map();
    for (const k of norm) {
      if (!k?.c) continue;
      if (k.ok === 'oge_biliyorum') bilinenOge.add(`${k.c}#${motor.kayitOgeDegeri ? motor.kayitOgeDegeri(k) : String(k.i ?? '0')}`);
      else if (!sonKayit.has(k.c) || Date.parse(k.t) >= sonKayit.get(k.c).t) sonKayit.set(k.c, { t: Date.parse(k.t), ok: k.ok });
    }
    for (const k of norm) {
      if (!k || typeof k.c !== 'string' || k.c.startsWith(OTO_HATA_ONEK)) continue;
      if (k.ok === 'dogru' || k.ok === 'biliyorum' || k.ok === 'oge_biliyorum' || k.ok === 'geri' || k.ok === 'oz') continue;
      if (k.y && k.y !== 'yok') continue;
      const girdi = typeof k.g === 'string' ? k.g.trim() : '';
      if (!girdi) continue;
      const kart = kartMap.get(k.c);
      if (!kart) continue;
      const ogeId = motor.kayitOgeDegeri ? motor.kayitOgeDegeri(k) : String(k.i ?? '0');
      const oge = kart.ogeler?.find(x => String(x.id) === String(ogeId)) || kart.ogeler?.[0];
      if (!oge?.cevap) continue;
      const gun = k._gun ?? gunNoAl(k.t);
      if (gun === null || gun > bugun) continue;
      const detay = motor.hataAcikla(girdi, oge.cevap, kart, oge);
      if (!detay?.kalipAnahtar || detay.kalipAnahtar === 'genel:fark') continue;
      if (!gruplar.has(detay.kalipAnahtar)) gruplar.set(detay.kalipAnahtar, { detay, hatalar: new Map() });
      // Aynı gün aynı soruda yinelenen yanlış tek hata sayılır (oturum içi tekrar şişirmesin).
      const ogeAnahtar = `${kart.id}#${oge.id}`;
      gruplar.get(detay.kalipAnahtar).hatalar.set(`${gun}|${ogeAnahtar}`, { gun, tMs: Date.parse(k.t || 0) || 0, kart, oge, ogeAnahtar });
    }

    const sonuc = [];
    for (const [kalipAnahtar, { detay, hatalar }] of gruplar) {
      const liste = [...hatalar.values()].sort((a, b) => a.gun - b.gun || a.tMs - b.tMs);
      let esikAsildi = false;
      for (let j = 0; j + esik - 1 < liste.length; j++) {
        if (liste[j + esik - 1].gun - liste[j].gun < pencereGun) { esikAsildi = true; break; }
      }
      if (!esikAsildi) continue;
      const ogeler = [];
      const gorulen = new Set();
      for (const h of [...liste].reverse()) {
        if (gorulen.has(h.ogeAnahtar)) continue;
        gorulen.add(h.ogeAnahtar);
        if (bilinenOge.has(h.ogeAnahtar) || sonKayit.get(h.kart.id)?.ok === 'biliyorum') continue;
        // İtiraz ("Cevabım da doğru") asıl soruya gidebilsin diye kaynak korunur.
        ogeler.push({ ...h.oge, id: h.ogeAnahtar, kaynak: { dosya: h.kart.unite?.dosya || '', kart: h.kart.id, oge: h.oge.id } });
        if (ogeler.length >= enCokOge) break;
      }
      if (!ogeler.length) continue;
      const baslik = detay.baslik || detay.kural || kalipAnahtar;
      sonuc.push({
        id: OTO_HATA_ONEK + kisaOzet(kalipAnahtar),
        tur: 'kural',
        otomatik: true,
        kalipAnahtar,
        baslik: `Hatam: ${baslik}`,
        talimat: [`Bu kalıpta ${liste.length} kez yanıldın; doğru Almancasını yaz.`],
        hatirlatma: detay.neden ? [detay.neden] : [],
        ogeler: ogeler.reverse(),
      });
    }
    return sonuc;
  }

  function hataTakipleriniGuncelle({
    D,
    kayitlar = null,
    yerelDurum = null,
    depo = null,
    simdi = Date.now(),
    minTekrar = 2,
  } = {}) {
    const motor = bm();
    const bugun = gunNoAl(simdi);
    const baz = yerelDurum || motor?.yerelDurumOku?.(depo) || { surum: 2, hataKalicilik: {} };
    const aktifYerel = motor?.yerelDurumTemizle ? motor.yerelDurumTemizle(baz) : { ...baz, hataKalicilik: { ...(baz.hataKalicilik || {}) } };
    if (!aktifYerel.hataKalicilik || typeof aktifYerel.hataKalicilik !== 'object') aktifYerel.hataKalicilik = {};
    aktifYerel.surum = Math.max(2, Number(aktifYerel.surum) || 2);

    // 1) Mevcut takiplerde penceresi geçmiş bekleyen aşamaları kaçırıldı olarak işaretle (yanlış sayılmaz)
    for (const takip of Object.values(aktifYerel.hataKalicilik)) {
      for (const def of KALICILIK_ASAMALAR) {
        const a = takip.asamalar?.[def.ad];
        if (a && a.durum === 'bekliyor' && Number.isFinite(bugun) && bugun > a.sonGun) {
          a.durum = 'kacirildi';
        }
      }
    }

    // 2) Somut tekrarlayan hataları grupla
    const aktifKayitlar = Array.isArray(kayitlar) ? kayitlar : (Array.isArray(D?.kayitlar) ? D.kayitlar : []);
    const norm = motor?.kayitlariNormalizeEt
      ? motor.kayitlariNormalizeEt(aktifKayitlar, D?.iptalIdler)
      : aktifKayitlar;
    const kartMap = kartHaritasiYap(D);
    const gruplar = new Map();

    for (const k of norm) {
      if (!k || k.ok === 'biliyorum' || k.ok === 'oge_biliyorum' || k.ok === 'geri') continue;
      if (k.y && k.y !== 'yok') continue;
      const tam = k.ok === 'dogru' || (k.ok === 'oz' && Number(k.r) >= 3);
      const girdiMetin = typeof k.g === 'string' && k.g.trim() ? k.g : (typeof k.girdi === 'string' ? k.girdi : '');
      if (tam || !girdiMetin) continue;
      const kart = kartMap.get(k.c);
      if (!kart) continue;
      const ogeId = motor?.kayitOgeDegeri ? motor.kayitOgeDegeri(k) : String(k.i ?? k.oge ?? '0');
      const oge = kart.ogeler?.find(x => String(x.id) === String(ogeId)) || kart.ogeler?.[0];
      if (!oge?.cevap) continue;
      const detay = motor?.hataAcikla?.(girdiMetin, oge.cevap, kart, oge);
      if (!detay?.kalipAnahtar || detay.kalipAnahtar === 'genel:fark') continue;
      const gun = k._gun ?? gunNoAl(k.t);
      if (gun === null || gun > bugun) continue;
      if (!gruplar.has(detay.kalipAnahtar)) {
        gruplar.set(detay.kalipAnahtar, { detay, hatalar: [] });
      }
      gruplar.get(detay.kalipAnahtar).hatalar.push({
        gun,
        tMs: k._tMs ?? Date.parse(k.t || 0),
        ogeAnahtar: `${kart.id}#${oge.id}`,
      });
    }

    for (const [kalipAnahtar, { detay, hatalar }] of gruplar.entries()) {
      hatalar.sort((a, b) => a.gun - b.gun || a.tMs - b.tMs);
      const mevcut = aktifYerel.hataKalicilik[kalipAnahtar];
      if (!mevcut) {
        if (hatalar.length < minTekrar) continue;
        const ilkHata = hatalar[minTekrar - 1];
        const ornekKaynaklar = [...new Set(hatalar.map(h => h.ogeAnahtar))].slice(-20);
        aktifYerel.hataKalicilik[kalipAnahtar] = {
          kalipAnahtar,
          konuId: detay.konuId || konuIdFromKalip(kalipAnahtar, motor),
          kural: detay.kural || kalipAnahtar,
          neden: detay.neden || '',
          baslik: detay.baslik || detay.kural || kalipAnahtar,
          tespitGun: ilkHata.gun,
          dongu: 1,
          durum: 'takipte',
          hataSayisi: hatalar.length,
          sonHataGun: hatalar[hatalar.length - 1].gun,
          ornekKaynaklar,
          sonKontrolGun: null,
          sonKontrolAsama: null,
          havuzYetersizMesaji: '',
          asamalar: asamalarOlustur(ilkHata.gun),
          gecmis: [],
        };
      } else {
        // Önceki döngü kalıcı düzeldikten veya bir aşama yanlış olduktan sonra yeni tekrarlayan hata gelirse eski geçmişi saklayıp yeniden takibe al
        const nuksEsikGun = Math.max(mevcut.tespitGun, mevcut.sonKontrolGun || 0, mevcut.sonHataGun || 0);
        const birAsamaYanlis = Object.values(mevcut.asamalar || {}).some(a => a?.durum === 'yanlis');
        const yeniHatalar = hatalar.filter(h => h.gun > nuksEsikGun);
        if ((mevcut.durum === 'kalici_duzeldi' || birAsamaYanlis) && yeniHatalar.length >= minTekrar) {
          const bitis = mevcut.sonKontrolGun || bugun;
          const arsiv = {
            dongu: mevcut.dongu || 1,
            tespitGun: mevcut.tespitGun,
            durum: mevcut.durum,
            bitisGun: bitis,
            asamalar: {
              gun1: { ...mevcut.asamalar.gun1 },
              gun7: { ...mevcut.asamalar.gun7 },
              gun30: { ...mevcut.asamalar.gun30 },
            },
          };
          const yeniTespit = yeniHatalar[minTekrar - 1].gun;
          mevcut.gecmis = [...(mevcut.gecmis || []), arsiv].slice(-10);
          mevcut.dongu = (mevcut.dongu || 1) + 1;
          mevcut.durum = 'yeniden_takip';
          mevcut.tespitGun = yeniTespit;
          mevcut.hataSayisi = yeniHatalar.length;
          mevcut.sonHataGun = yeniHatalar[yeniHatalar.length - 1].gun;
          mevcut.sonKontrolGun = null;
          mevcut.sonKontrolAsama = null;
          mevcut.havuzYetersizMesaji = '';
          mevcut.ornekKaynaklar = [...new Set([...(mevcut.ornekKaynaklar || []), ...yeniHatalar.map(h => h.ogeAnahtar)])].slice(-30);
          mevcut.asamalar = asamalarOlustur(yeniTespit);
        }
      }
    }

    if (yerelDurum && typeof yerelDurum === 'object') {
      yerelDurum.surum = aktifYerel.surum;
      yerelDurum.hataKalicilik = aktifYerel.hataKalicilik;
    }
    if (depo || !yerelDurum) {
      motor?.yerelDurumYaz?.(aktifYerel, depo);
    }
    return aktifYerel;
  }

  function hataKalicilikSonucKaydet({
    kalipAnahtar,
    asama,
    sonuc,
    ogeAnahtar = null,
    simdi = Date.now(),
    yerelDurum = null,
    depo = null,
  } = {}) {
    const motor = bm();
    const bugun = gunNoAl(simdi);
    const baz = yerelDurum || motor?.yerelDurumOku?.(depo) || { surum: 2, hataKalicilik: {} };
    const aktifYerel = motor?.yerelDurumTemizle ? motor.yerelDurumTemizle(baz) : { ...baz, hataKalicilik: { ...(baz.hataKalicilik || {}) } };
    const takip = aktifYerel.hataKalicilik?.[kalipAnahtar];
    if (!takip) return { kaydedildi: false, neden: 'takip_yok', takip: null };
    const asamaObj = takip.asamalar?.[asama];
    if (!asamaObj) return { kaydedildi: false, neden: 'asama_gecersiz', takip: kalicilikTakipGorunum(takip, bugun) };

    if (asamaObj.durum !== 'bekliyor' && asamaObj.durum !== 'kacirildi') {
      return { kaydedildi: false, neden: 'ilk_sonuc_korundu', takip: kalicilikTakipGorunum(takip, bugun) };
    }
    if (takip.sonKontrolGun !== null && takip.sonKontrolGun === bugun) {
      return { kaydedildi: false, neden: 'ayni_gun_cift_kayit', takip: kalicilikTakipGorunum(takip, bugun) };
    }

    const normSonuc = ['yardimsiz_dogru', 'ipucuyla_dogru', 'yanlis'].includes(sonuc) ? sonuc : 'yanlis';
    asamaObj.durum = normSonuc;
    if (ogeAnahtar) {
      asamaObj.ogeAnahtar = String(ogeAnahtar);
      if (!takip.ornekKaynaklar.includes(String(ogeAnahtar))) {
        takip.ornekKaynaklar = [...takip.ornekKaynaklar, String(ogeAnahtar)].slice(-30);
      }
    }
    asamaObj.sonucGun = bugun;
    asamaObj.yardimsiz = normSonuc === 'yardimsiz_dogru';
    takip.sonKontrolGun = bugun;
    takip.sonKontrolAsama = asama;

    const ucuYardimsiz = KALICILIK_ASAMALAR.every(d => takip.asamalar[d.ad]?.durum === 'yardimsiz_dogru');
    const farkliOgeler = new Set(KALICILIK_ASAMALAR.map(d => takip.asamalar[d.ad]?.ogeAnahtar).filter(Boolean));
    if (ucuYardimsiz && farkliOgeler.size >= 3) {
      takip.durum = 'kalici_duzeldi';
    }

    if (yerelDurum && typeof yerelDurum === 'object') {
      yerelDurum.surum = aktifYerel.surum;
      yerelDurum.hataKalicilik = aktifYerel.hataKalicilik;
    }
    if (depo || !yerelDurum) {
      motor?.yerelDurumYaz?.(aktifYerel, depo);
    }
    return {
      kaydedildi: true,
      sonuc: normSonuc,
      takip: kalicilikTakipGorunum(takip, bugun),
      yerelDurum: aktifYerel,
    };
  }

  function vadesiGelenHataKontrolleri({
    D,
    kayitlar = null,
    yerelDurum = null,
    depo = null,
    simdi = Date.now(),
    adet = 3,
  } = {}) {
    const motor = bm();
    const bugun = gunNoAl(simdi);
    const aktifYerel = hataTakipleriniGuncelle({ D, kayitlar, yerelDurum, depo, simdi });
    const kontroller = [];
    const yetersizler = [];

    for (const takip of Object.values(aktifYerel.hataKalicilik || {})) {
      if (kontroller.length >= adet) break;
      if (takip.durum === 'kalici_duzeldi') continue;
      if (takip.sonKontrolGun === bugun) continue;

      const bekleyen = KALICILIK_ASAMALAR.find(def => {
        const a = takip.asamalar?.[def.ad];
        return a && a.durum === 'bekliyor' && bugun >= a.vadeGun && bugun <= a.sonGun;
      });
      if (!bekleyen) continue;

      const haric = [
        ...(takip.ornekKaynaklar || []),
        ...KALICILIK_ASAMALAR.map(d => takip.asamalar?.[d.ad]?.ogeAnahtar).filter(Boolean),
      ];
      const secim = aktarimSorulariSec({
        konuId: takip.konuId,
        kalipAnahtar: takip.kalipAnahtar,
        D,
        kayitlar,
        simdi,
        adet: 1,
        haricOgeAnahtarlari: haric,
      });

      if (secim.bulundu && secim.sorular.length) {
        takip.havuzYetersizMesaji = '';
        kontroller.push({
          kalipAnahtar: takip.kalipAnahtar,
          konuId: takip.konuId,
          kural: takip.kural,
          asama: bekleyen.ad,
          asamaEtiketi: bekleyen.etiket,
          dongu: takip.dongu || 1,
          soru: secim.sorular[0],
        });
      } else {
        takip.havuzYetersizMesaji = secim.mesaj;
        yetersizler.push({
          kalipAnahtar: takip.kalipAnahtar,
          kural: takip.kural,
          asama: bekleyen.ad,
          mesaj: secim.mesaj,
        });
      }
    }

    if (yerelDurum && typeof yerelDurum === 'object') {
      yerelDurum.hataKalicilik = aktifYerel.hataKalicilik;
    }
    if (depo || !yerelDurum) {
      motor?.yerelDurumYaz?.(aktifYerel, depo);
    }
    return { kontroller, yetersizler, yerelDurum: aktifYerel };
  }

  function hataKalicilikOzeti({
    yerelDurum = null,
    depo = null,
    simdi = Date.now(),
  } = {}) {
    const motor = bm();
    const bugun = gunNoAl(simdi);
    const aktifYerel = yerelDurum || motor?.yerelDurumOku?.(depo) || {};
    const liste = Object.values(aktifYerel.hataKalicilik || {})
      .map(t => kalicilikTakipGorunum(t, bugun))
      .sort((a, b) => b.sonHataGun - a.sonHataGun);
    return {
      surum: 2,
      cihazYerelNotu: 'Hata kalıcılık takibi yalnızca bu cihazda saklanır; kart tekrar takvimini ve hikâyeleri değiştirmez.',
      kayitSayisi: liste.length,
      kaliciDuzelenSayisi: liste.filter(x => x.durum === 'kalici_duzeldi').length,
      takipteSayisi: liste.filter(x => x.durum !== 'kalici_duzeldi').length,
      kayitlar: liste,
    };
  }

  function aktarimHedefYapiUygunMu(girdi, beklenen, { konuId = null } = {}) {
    const motor = bm();
    const temelSonuc = motor?.cevapKarsilastir
      ? motor.cevapKarsilastir(girdi, beklenen)
      : { dogru: String(girdi || '').trim().toLowerCase() === String(beklenen || '').trim().toLowerCase(), kod: 'yanlis' };
    if (!temelSonuc.dogru) {
      return { uygun: false, kazanildi: false, neden: 'İstenen biçimle eşleşmiyor.', kod: temelSonuc.kod };
    }
    const g = String(girdi || '').toLowerCase();
    const b = String(beklenen || '').toLowerCase();

    if ((konuId === 'passiv_temel' || konuId === 'passiv_ileri') &&
      /\b(wird|werden|wurde|wurden|worden)\b/.test(b) &&
      !/\b(wird|werden|werde|wirst|werdet|wurde|wurden|worden|zu\s+\w+|lässt|lassen)\b/.test(g)) {
      return { uygun: false, kazanildi: false, neden: 'Edilgen (Passiv) hedef yapısı atlanmış; etken karşılık hedef kazanım sayılmaz.', kod: 'hedef_yapi_eksik' };
    }
    if ((konuId === 'konjunktiv2_temel' || konuId === 'konjunktiv2_gecmis') &&
      /\b(würde|hätte|wäre|könnte|sollte|müsste|dürfte)\b/.test(b) &&
      !/\b(würde|hätte|wäre|könnte|sollte|müsste|dürfte|gäbe|käme|ginge)\b/.test(g)) {
      return { uygun: false, kazanildi: false, neden: 'Konjunktiv II hedef yapısı atlanmış.', kod: 'hedef_yapi_eksik' };
    }
    if (konuId === 'infinitiv_amac' &&
      /\b(um\s+.*\bzu\b|damit|ohne\s+.*\bzu\b|statt\s+.*\bzu\b)/.test(b) &&
      !/\b(zu|damit)\b/.test(g)) {
      return { uygun: false, kazanildi: false, neden: 'İstenen amaç yan cümlesi/mastar yapısı kullanılmamış.', kod: 'hedef_yapi_eksik' };
    }
    return { uygun: true, kazanildi: true, neden: '', kod: 'dogru' };
  }

  function hikayeGunNo(kayit) {
    if (!kayit || typeof kayit !== 'object') return null;
    if (Number.isFinite(Number(kayit.g)) && Number(kayit.g) > 1000) return Number(kayit.g);
    if (kayit.t) return gunNoAl(kayit.t);
    if (typeof kayit.g === 'string' && kayit.g.includes('-')) return gunNoAl(kayit.g);
    return null;
  }

  const VARSAYILAN_HIKAYE_ADLARI = [
    'Sabah telefonu',
    'Berlin yolculuğu',
    'Doktor randevusu',
    'Kiralık daire',
    'İş görüşmesi',
    'Bilet değişikliği',
    'Resmî e-posta',
    'Destek hattı',
  ];

  function hikayeKimlikAl(d) {
    if (d === null || d === undefined) return null;
    if (typeof d === 'number') {
      return Number.isInteger(d) && d >= 0 ? String(d) : null;
    }
    if (typeof d === 'string') {
      const s = d.trim();
      if (!s) return null;
      if (/^-?\d+$/.test(s)) {
        const n = Number(s);
        return Number.isInteger(n) && n >= 0 ? String(n) : null;
      }
      return s;
    }
    return null;
  }

  function kalicilikAnalizi({
    hikayeKayitlar = null,
    simdi = Date.now(),
    dersler = null,
    depo = null,
  } = {}) {
    let liste = [];
    if (Array.isArray(hikayeKayitlar)) {
      liste = hikayeKayitlar;
    } else {
      const d = depo || (() => { try { return globalThis.localStorage; } catch { return null; } })();
      if (d && typeof d.getItem === 'function') {
        try {
          const ham = d.getItem('hikaye-defteri-v1');
          const acilan = ham ? JSON.parse(ham) : [];
          if (Array.isArray(acilan)) liste = acilan;
        } catch {
          liste = [];
        }
      }
    }

    const bugun = gunNoAl(simdi);
    const dersHarita = new Map();
    if (Array.isArray(dersler)) {
      for (const h of dersler) {
        if (h?.id !== undefined && h?.id !== null) dersHarita.set(String(h.id), h.ad || h.baslik || String(h.id));
      }
    }

    const gruplar = new Map();
    for (const r of liste) {
      if (!r || typeof r !== 'object') continue;
      const hid = hikayeKimlikAl(r.d);
      if (hid === null) continue;
      if (!gruplar.has(hid)) gruplar.set(hid, { 4: null, 5: null, 6: null });
      const idx = Number(r.i);
      if ((idx === 4 || idx === 5 || idx === 6) && !gruplar.get(hid)[idx]) {
        gruplar.get(hid)[idx] = r;
      }
    }

    const asamaDurumu = (kayit, tip, g0) => {
      if (kayit) {
        const g = hikayeGunNo(kayit);
        if (kayit.ok === false || kayit.ok === 'yanlis') {
          return { durum: 'yanlis', etiket: 'Yanlış', destekli: Boolean(kayit.ipucu), gun: g, tamamlandi: true };
        }
        if (kayit.ipucu) {
          return { durum: 'destekli_dogru', etiket: 'İpucuyla doğru', destekli: true, gun: g, tamamlandi: true };
        }
        return { durum: 'yardimsiz_dogru', etiket: 'Yardımsız doğru', destekli: false, gun: g, tamamlandi: true };
      }
      if (tip === 'gun1' || g0 === null || bugun === null) {
        return { durum: 'bekliyor', etiket: 'Bekliyor', destekli: null, gun: null, tamamlandi: false };
      }
      const pencere = tip === 'gunSonrasi' ? 7 : 45;
      const fark = bugun - g0;
      if (fark > pencere) {
        return { durum: 'kacirildi', etiket: 'Kaçırıldı (yanlış sayılmaz)', destekli: null, gun: null, tamamlandi: false };
      }
      return { durum: 'bekliyor', etiket: 'Bekliyor', destekli: null, gun: null, tamamlandi: false };
    };

    const hikayeler = [];
    let gun1Dogru = 0;
    let gunSonrasiDogru = 0;
    let gun30Dogru = 0;
    let yanlisSayisi = 0;
    let bekleyenSayisi = 0;
    let kacirilanSayisi = 0;

    for (const [id, gr] of gruplar.entries()) {
      const g0 = gr[4] ? hikayeGunNo(gr[4]) : null;
      const gun1 = asamaDurumu(gr[4], 'gun1', g0);
      const gunSonrasi = asamaDurumu(gr[5], 'gunSonrasi', g0);
      const gun30 = asamaDurumu(gr[6], 'gun30', g0);

      for (const a of [gun1, gunSonrasi, gun30]) {
        if (a.durum === 'yanlis') yanlisSayisi++;
        else if (a.durum === 'bekliyor') bekleyenSayisi++;
        else if (a.durum === 'kacirildi') kacirilanSayisi++;
      }
      if (gun1.durum === 'yardimsiz_dogru' || gun1.durum === 'destekli_dogru') gun1Dogru++;
      if (gunSonrasi.durum === 'yardimsiz_dogru' || gunSonrasi.durum === 'destekli_dogru') gunSonrasiDogru++;
      if (gun30.durum === 'yardimsiz_dogru' || gun30.durum === 'destekli_dogru') gun30Dogru++;

      const varsayilanAd = (/^\d+$/.test(id) && Number(id) < VARSAYILAN_HIKAYE_ADLARI.length)
        ? VARSAYILAN_HIKAYE_ADLARI[Number(id)]
        : id;

      hikayeler.push({
        id,
        ad: dersHarita.get(id) || varsayilanAd,
        gun1,
        gunSonrasi,
        gun30,
      });
    }

    return {
      surum: 1,
      kaynak: 'hikaye_yerel',
      kartKayitlarindanAyri: true,
      eskiVeriKorundu: true,
      bekleyenVeyaKacirilanYanlisSayilmaz: true,
      cihazYerelNotu: 'Hikâye kayıtları yalnızca bu cihazda saklanır; cihazlar arasında eşitlenmez.',
      hikayeSayisi: hikayeler.length,
      hikayeler,
      ozet: {
        gun1Dogru,
        gunSonrasiDogru,
        gun30Dogru,
        yanlisSayisi,
        bekleyenSayisi,
        kacirilanSayisi,
      },
    };
  }

  /* =====================================================================
     Aşama 6: Haftalık öğretmen raporu ([b-7, b-1] vs [b-14, b-8])
     ===================================================================== */
  function haftalikOgretmenRaporu({
    D,
    profil = null,
    kayitlar = null,
    hikayeKayitlar = null,
    simdi = Date.now(),
    yerelDurum = null,
    depo = null,
    iptalIdler = null,
  } = {}) {
    const motor = bm();
    const bugun = gunNoAl(simdi);
    const aktifYerel = yerelDurum || motor?.yerelDurumOku?.(depo) || {};
    const aktifKayitlar = Array.isArray(kayitlar) ? kayitlar : (Array.isArray(D?.kayitlar) ? D.kayitlar : []);

    // Bugün (b) hariç tutulur; tamamlanmış son 7 çalışma günü vs önceki ayrık 7 gün
    const sonBas = bugun - 7;
    const sonBit = bugun - 1;
    const oncekiBas = bugun - 14;
    const oncekiBit = bugun - 8;

    const aktifIptal = iptalIdler || D?.iptalIdler || null;
    const kanitEsik = motor?.KANIT_ESIK || { minOrnek: 5, minFarkliOge: 3, minGun: 2 };

    const aktifProfil = profil || motor?.profilOlustur?.({
      kayitlar: aktifKayitlar,
      durum: D,
      simdi,
      iptalIdler: aktifIptal,
      yerelDurum: aktifYerel,
    }) || null;

    const son7Pencere = motor?.profilOlustur?.({
      kayitlar: aktifKayitlar,
      durum: D,
      simdi,
      iptalIdler: aktifIptal,
      yerelDurum: aktifYerel,
      ozelPencere: { baslangicGun: sonBas, bitisGun: sonBit },
    })?.ozel || null;

    const onceki7Pencere = motor?.profilOlustur?.({
      kayitlar: aktifKayitlar,
      durum: D,
      simdi,
      iptalIdler: aktifIptal,
      yerelDurum: aktifYerel,
      ozelPencere: { baslangicGun: oncekiBas, bitisGun: oncekiBit },
    })?.ozel || null;

    const sonOrnek = son7Pencere?.genel?.yardimsiz || 0;
    const oncekiOrnek = onceki7Pencere?.genel?.yardimsiz || 0;
    const sonYuzde = son7Pencere?.genel?.yuzde ?? null;
    const oncekiYuzde = onceki7Pencere?.genel?.yuzde ?? null;
    const yeterliSon = Boolean(son7Pencere?.genel?.yeterli);
    const yeterliOnceki = Boolean(onceki7Pencere?.genel?.yeterli);
    const karsilastirilabilir = yeterliSon && yeterliOnceki;

    let enIyiKonuGelisim = null;
    let enKotulenKonu = null;
    let gelisim = {
      durum: 'yetersiz',
      dogrulandi: false,
      karsilastirilabilir,
      farkPuan: null,
      konuId: null,
      baslik: 'Karşılaştırılabilir yeterli veri yok',
      aciklama: `Her iki 7 günlük tamamlanmış dönem de asgari kanıt eşiğini (en az ${kanitEsik.minOrnek} yardımsız ilk deneme, ${kanitEsik.minFarkliOge} farklı öğe, ${kanitEsik.minGun} gün) doldurduğunda gelişim karşılaştırması yapılır.`,
    };

    if (karsilastirilabilir) {
      for (const [kid, kSon] of Object.entries(son7Pencere.konular || {})) {
        const kOnc = onceki7Pencere.konular?.[kid];
        if (!kSon?.yeterli || !kOnc?.yeterli || kSon.oran === null || kOnc.oran === null) continue;
        const fark = Math.round((kSon.oran - kOnc.oran) * 100);
        if (fark >= 5 && (!enIyiKonuGelisim || fark > enIyiKonuGelisim.farkPuan)) {
          enIyiKonuGelisim = {
            konuId: kid,
            etiket: kSon.etiket,
            farkPuan: fark,
            oncekiYuzde: kOnc.yuzde,
            sonYuzde: kSon.yuzde,
            sonDeneme: kSon.yardimsiz,
            sonDogru: kSon.yardimsizDogru,
          };
        }
        if (fark <= -5 && (!enKotulenKonu || fark < enKotulenKonu.farkPuan)) {
          enKotulenKonu = {
            konuId: kid,
            etiket: kSon.etiket,
            farkPuan: fark,
            oncekiYuzde: kOnc.yuzde,
            sonYuzde: kSon.yuzde,
            sonDeneme: kSon.yardimsiz,
            sonDogru: kSon.yardimsizDogru,
          };
        }
      }
      const genelFark = (son7Pencere.genel.oran !== null && onceki7Pencere.genel.oran !== null)
        ? Math.round((son7Pencere.genel.oran - onceki7Pencere.genel.oran) * 100)
        : 0;

      if ((enIyiKonuGelisim && enKotulenKonu) || (enIyiKonuGelisim && genelFark <= -3) || (enKotulenKonu && genelFark >= 3)) {
        gelisim = {
          durum: 'celiskili',
          dogrulandi: false,
          karsilastirilabilir: true,
          farkPuan: genelFark,
          konuId: enKotulenKonu?.konuId || enIyiKonuGelisim?.konuId || null,
          baslik: enIyiKonuGelisim && enKotulenKonu
            ? `Çelişkili sonuçlar: ${enIyiKonuGelisim.etiket} (+${enIyiKonuGelisim.farkPuan}) / ${enKotulenKonu.etiket} (${enKotulenKonu.farkPuan})`
            : `Çelişkili sonuçlar (%${oncekiYuzde} → %${sonYuzde})`,
          aciklama: enIyiKonuGelisim && enKotulenKonu
            ? `${enIyiKonuGelisim.etiket} %${enIyiKonuGelisim.oncekiYuzde}→%${enIyiKonuGelisim.sonYuzde} yükselirken ${enKotulenKonu.etiket} %${enKotulenKonu.oncekiYuzde}→%${enKotulenKonu.sonYuzde} geriledi.`
            : 'Bir konuda belirgin artış görülürken genel başarı aynı yönde ilerlemedi; gerileyen yapıya odaklanmak gerekir.',
        };
      } else if (enKotulenKonu) {
        gelisim = {
          durum: 'gerileme',
          dogrulandi: false,
          karsilastirilabilir: true,
          farkPuan: enKotulenKonu.farkPuan,
          konuId: enKotulenKonu.konuId,
          baslik: `${enKotulenKonu.etiket}: ${enKotulenKonu.farkPuan} puan gerileme`,
          aciklama: `Yardımsız ilk deneme başarısı %${enKotulenKonu.oncekiYuzde} düzeyinden %${enKotulenKonu.sonYuzde} düzeyine düştü.`,
        };
      } else if (genelFark <= -3) {
        gelisim = {
          durum: 'gerileme',
          dogrulandi: false,
          karsilastirilabilir: true,
          farkPuan: genelFark,
          konuId: null,
          baslik: `Genel başarıda gerileme: ${genelFark} puan (%${oncekiYuzde} → %${sonYuzde})`,
          aciklama: `Önceki haftadaki %${oncekiYuzde} seviyesinden son 7 günde %${sonYuzde} seviyesine geriledi; aşağıdaki öncelikli konuya odaklanmak gerekir.`,
        };
      } else if (enIyiKonuGelisim) {
        gelisim = {
          durum: 'ilerleme',
          dogrulandi: true,
          karsilastirilabilir: true,
          farkPuan: enIyiKonuGelisim.farkPuan,
          konuId: enIyiKonuGelisim.konuId,
          baslik: `${enIyiKonuGelisim.etiket}: +${enIyiKonuGelisim.farkPuan} puan`,
          aciklama: `Yardımsız ilk deneme başarısı %${enIyiKonuGelisim.oncekiYuzde} düzeyinden %${enIyiKonuGelisim.sonYuzde} düzeyine yükseldi.`,
        };
      } else if (genelFark >= 3) {
        gelisim = {
          durum: 'ilerleme',
          dogrulandi: true,
          karsilastirilabilir: true,
          farkPuan: genelFark,
          konuId: null,
          baslik: `Genel yardımsız başarı: +${genelFark} puan`,
          aciklama: `Önceki haftadaki %${oncekiYuzde} seviyesinden son 7 günde %${sonYuzde} seviyesine çıktı.`,
        };
      } else {
        gelisim = {
          durum: 'denge',
          dogrulandi: false,
          karsilastirilabilir: true,
          farkPuan: genelFark,
          konuId: null,
          baslik: `Genel denge (%${oncekiYuzde} → %${sonYuzde})`,
          aciklama: 'Bu hafta belirgin bir puan artışı veya düşüşü ölçülmedi; aşağıdaki öncelikli konuya odaklanmak yararlı olur.',
        };
      }
    }

    const kalicilik = kalicilikAnalizi({ hikayeKayitlar, simdi, depo });
    const hataKalicilik = hataKalicilikOzeti({ yerelDurum: aktifYerel, depo, simdi });

    // Bağlam ayrımı: genel (kart ilk denemeleri) vs farklı bağlam (aktarım/kalıcılık + hikâye i=5,6 yardımsız)
    const baglamTopla = (pencereBas) => {
      let dogru = 0;
      let toplam = 0;
      for (const h of kalicilik.hikayeler || []) {
        for (const a of [h.gunSonrasi, h.gun30]) {
          if (!a || (a.durum !== 'yardimsiz_dogru' && a.durum !== 'yanlis') || a.destekli) continue;
          if (a.gun !== null && (a.gun < pencereBas || a.gun > sonBit)) continue;
          toplam++;
          if (a.durum === 'yardimsiz_dogru') dogru++;
        }
      }
      for (const t of Object.values(aktifYerel?.hataKalicilik || {})) {
        if (!t || typeof t !== 'object') continue;
        const asamalar = [t.asamalar?.gun1, t.asamalar?.gun7, t.asamalar?.gun30];
        for (const g of [...(Array.isArray(t.gecmis) ? t.gecmis : []), ...(Array.isArray(t.sonGecmis) ? t.sonGecmis : [])]) {
          if (g?.asamalar && typeof g.asamalar === 'object') asamalar.push(g.asamalar.gun1, g.asamalar.gun7, g.asamalar.gun30);
          else if (g && typeof g === 'object') asamalar.push(g.gun1, g.gun7, g.gun30);
        }
        for (const a of asamalar) {
          if (!a) continue;
          const d = a.durum || a.sonuc;
          const dogruMu = d === 'yardimsiz_dogru' || d === 'dogru';
          const yanlisMu = d === 'yanlis' && a.yardimsiz !== false;
          if (!dogruMu && !yanlisMu) continue;
          const sg = Number.isFinite(Number(a.sonucGun)) ? Number(a.sonucGun) : null;
          if (sg !== null && (sg < pencereBas || sg > sonBit)) continue;
          toplam++;
          if (dogruMu) dogru++;
        }
      }
      return { dogru, toplam };
    };
    const baglam7 = baglamTopla(sonBas);
    const baglamSec = baglam7.toplam >= 3 ? { ...baglam7, pencere: 'Son 7 gün' } : { ...baglamTopla(bugun - 30), pencere: 'Son 30 gün' };
    const baglamYeterli = baglamSec.toplam >= 3;
    const baglamAyrimi = {
      genelYuzde: yeterliSon ? sonYuzde : null,
      genelOrnek: sonOrnek,
      genelYeterli: yeterliSon,
      farkliBaglamYuzde: baglamYeterli ? Math.round((baglamSec.dogru / baglamSec.toplam) * 100) : null,
      farkliBaglamOrnek: baglamSec.toplam,
      farkliBaglamDogru: baglamSec.dogru,
      yeterli: baglamYeterli,
      pencere: baglamSec.pencere,
      aciklama: baglamYeterli
        ? `Genel başarı ${yeterliSon ? `%${sonYuzde} (${sonOrnek} deneme)` : 'yetersiz veri'} · Farklı bağlamda başarı %${Math.round((baglamSec.dogru / baglamSec.toplam) * 100)} (${baglamSec.dogru}/${baglamSec.toplam} yardımsız, ${baglamSec.pencere}).`
        : `Farklı bağlamda henüz yeterli yardımsız örnek yok (${baglamSec.toplam}/3; uydurma oran gösterilmez).`,
    };

    // Öncelikli ihtiyaç, güçlü/zorlanılan yapı ve çalışılabilir en fazla 1 öncelikli öneri
    const plan = gunlukPlanOlustur({
      sureDk: [10, 20, 30, 60].includes(aktifYerel?.secilenSureDk) ? aktifYerel.secilenSureDk : 10,
      D,
      profil: aktifProfil,
      simdi,
      yerelDurum: aktifYerel,
      depo,
    });

    const p7 = aktifProfil?.pencereler?.[7];
    const p30 = aktifProfil?.pencereler?.[30];
    const gucluSec = (konular) => Object.values(konular || {})
      .filter(k => k?.yeterli && k.yuzde !== null && k.yuzde >= 75)
      .sort((a, b) => b.yuzde - a.yuzde || b.yardimsiz - a.yardimsiz)[0] || null;
    const gucluK = gucluSec(son7Pencere?.konular) || gucluSec(p7?.konular) || gucluSec(p30?.konular) || null;
    const gucluYapi = gucluK
      ? {
          konuId: gucluK.id,
          baslik: gucluK.etiket,
          yuzde: gucluK.yuzde,
          denemeSayisi: gucluK.yardimsiz,
          dogruSayisi: gucluK.yardimsizDogru,
          aciklama: `${gucluK.etiket}: %${gucluK.yuzde} (${gucluK.yardimsizDogru}/${gucluK.yardimsiz} yardımsız ilk deneme).`,
        }
      : null;

    // Aday zayıf konuları ve dar kalıp hatalarını atlama durumuna göre filtrele
    const adayKonular = [];
    const gorulenKonu = new Set();
    for (const k of [...(p7?.ozet?.zayifKonular || []), ...(p30?.ozet?.zayifKonular || []), ...(enKotulenKonu ? [p7?.konular?.[enKotulenKonu.konuId] || p30?.konular?.[enKotulenKonu.konuId]].filter(Boolean) : [])]) {
      if (!k?.id || gorulenKonu.has(k.id)) continue;
      if (motor?.oneriAtlandiMi?.(`konu:${k.id}`, bugun, 7, aktifYerel)) continue;
      gorulenKonu.add(k.id);
      adayKonular.push(k);
    }
    const adayDarlar = [...(p7?.darHatalar || []), ...(p30?.darHatalar || [])]
      .filter(d => d?.kalipAnahtar && !motor?.oneriAtlandiMi?.(`kalip:${d.kalipAnahtar}`, bugun, 7, aktifYerel));

    const ihtiyacKonu = adayKonular[0] || null;
    const darIhtiyac = !ihtiyacKonu ? (adayDarlar[0] || null) : null;

    const zorKonuHam = enKotulenKonu
      ? (p7?.konular?.[enKotulenKonu.konuId] || p30?.konular?.[enKotulenKonu.konuId] || {
          id: enKotulenKonu.konuId,
          etiket: enKotulenKonu.etiket,
          yuzde: enKotulenKonu.sonYuzde,
          yardimsiz: enKotulenKonu.sonDeneme,
          yardimsizDogru: enKotulenKonu.sonDogru,
        })
      : (ihtiyacKonu || Object.values(p7?.konular || {}).filter(k => k?.yeterli && k.yuzde !== null && k.yuzde < 70).sort((a, b) => a.yuzde - b.yuzde)[0] || null);
    const zorlanilanYapi = zorKonuHam
      ? {
          konuId: zorKonuHam.id,
          baslik: zorKonuHam.etiket,
          yuzde: zorKonuHam.yuzde,
          denemeSayisi: zorKonuHam.yardimsiz,
          hataSayisi: Math.max(0, (zorKonuHam.yardimsiz || 0) - (zorKonuHam.yardimsizDogru || 0)),
          aciklama: `${zorKonuHam.etiket}: ${zorKonuHam.yardimsiz} yardımsız ilk denemede ${Math.max(0, (zorKonuHam.yardimsiz || 0) - (zorKonuHam.yardimsizDogru || 0))} hata (%${zorKonuHam.yuzde}).`,
        }
      : (darIhtiyac ? {
          konuId: darIhtiyac.konuId || null,
          baslik: darIhtiyac.kural,
          yuzde: null,
          denemeSayisi: darIhtiyac.sayi,
          hataSayisi: darIhtiyac.sayi,
          aciklama: `${darIhtiyac.kural}: ${darIhtiyac.sayi} kez görülen dar kalıp hatası.`,
        } : null);

    let oncelikliIhtiyac = {
      konuId: null,
      baslik: 'Henüz belirgin zayıf konu yok',
      neden: plan.gerekce,
      yeterliVeri: Boolean(aktifProfil?.yeterliVeriVarMi),
    };
    let oncelikliOneri = null;
    if (ihtiyacKonu) {
      const hataSayisi = Math.max(0, (ihtiyacKonu.yardimsiz || 0) - (ihtiyacKonu.yardimsizDogru || 0));
      const denemeSayisi = ihtiyacKonu.yardimsiz || 0;
      const yarinDakika = hataSayisi >= 4 ? 10 : 5;
      oncelikliIhtiyac = {
        konuId: ihtiyacKonu.id,
        baslik: ihtiyacKonu.etiket,
        neden: `${denemeSayisi} yardımsız ilk denemede %${ihtiyacKonu.yuzde} başarı (${hataSayisi} hata).`,
        yeterliVeri: true,
      };
      oncelikliOneri = {
        atlamaAnahtar: `konu:${ihtiyacKonu.id}`,
        konuId: ihtiyacKonu.id,
        baslik: ihtiyacKonu.etiket,
        hataSayisi,
        denemeSayisi,
        basariYuzde: ihtiyacKonu.yuzde,
        yarinKonu: ihtiyacKonu.etiket,
        yarinDakika,
        neden: `${ihtiyacKonu.etiket} yapısında ${denemeSayisi} yardımsız ilk denemede ${hataSayisi} hata (%${ihtiyacKonu.yuzde} başarı); yarın ${yarinDakika} dk doğrudan pratik ve kısa destek ayrılacak.`,
      };
    } else if (darIhtiyac) {
      const yarinDakika = darIhtiyac.sayi >= 4 ? 10 : 5;
      oncelikliIhtiyac = {
        konuId: darIhtiyac.konuId || null,
        baslik: darIhtiyac.kural,
        neden: `${darIhtiyac.sayi} kez görülen dar kalıp hatası.`,
        yeterliVeri: true,
      };
      oncelikliOneri = {
        atlamaAnahtar: `kalip:${darIhtiyac.kalipAnahtar}`,
        konuId: darIhtiyac.konuId || null,
        baslik: darIhtiyac.kural,
        hataSayisi: darIhtiyac.sayi,
        denemeSayisi: darIhtiyac.sayi,
        basariYuzde: null,
        yarinKonu: darIhtiyac.kural,
        yarinDakika,
        neden: `${darIhtiyac.kural} kalıbı ${darIhtiyac.sayi} denemede tekrarlandı; yarın ${yarinDakika} dk hedefli pratik önerilir.`,
      };
    }

    const ilkAktifKart = (D?.sira || []).find(k => !(D?.ayar?.pasif || []).includes(k.unite?.id)) || D?.sira?.[0] || null;
    const ilkKonuEs = ilkAktifKart ? (motor?.kartKonuBul?.(ilkAktifKart, ilkAktifKart.ogeler?.[0]?.id) || {}) : {};
    const olcumOnerisi = oncelikliOneri ? null : {
      konuId: ilkKonuEs.konuId || null,
      yarinKonu: ilkKonuEs.etiket || (ilkAktifKart?.unite?.baslik || 'Aktif ünite temel kartları'),
      yarinDakika: 10,
      neden: `Sağlam ölçüm için en az ${kanitEsik.minGun} farklı günde ${kanitEsik.minOrnek} yardımsız ilk deneme ve ${kanitEsik.minFarkliOge} farklı öğe tamamla; yarın 10 dk karışık çalışma yap.`,
    };

    const hedefKonuId = oncelikliOneri?.konuId || oncelikliIhtiyac.konuId;
    const aktifOgeler = (hedefKonuId && motor?.konuIcinOgeler)
      ? motor.konuIcinOgeler(hedefKonuId, D, { pasifDahil: false })
      : [];
    const sonrakiAdim = (oncelikliOneri && aktifOgeler.length > 0)
      ? {
          tur: 'konu_pratik',
          konuId: hedefKonuId,
          baslik: `${oncelikliOneri.baslik} — ${Math.min(5, aktifOgeler.length)} kısa soru`,
          adet: Math.min(5, aktifOgeler.length),
          etiket: `Şimdi çalış (${Math.min(5, aktifOgeler.length)} soru)`,
        }
      : {
          tur: 'gunluk_plan',
          konuId: null,
          baslik: `${plan.sureButcesiDk} dk günlük programa başla`,
          sureDk: plan.sureButcesiDk,
          etiket: plan.ozet.toplamAdim > 0 ? `Günlük programı başlat (${plan.sureButcesiDk} dk)` : 'Bugün ekranına dön',
        };

    return {
      surum: 2,
      bugun,
      cevrimdisiUygun: true,
      hariciServisGerekmez: true,
      bugunHaricTutuldu: true,
      donemler: {
        onceki7: {
          baslangicGun: oncekiBas,
          bitisGun: oncekiBit,
          baslangicTarih: onceki7Pencere?.baslangicTarih || motor?.gunTarihiEtiketi?.(oncekiBas) || '',
          bitisTarih: onceki7Pencere?.bitisTarih || motor?.gunTarihiEtiketi?.(oncekiBit) || '',
          etiket: `${onceki7Pencere?.baslangicKisa || ''} – ${onceki7Pencere?.bitisKisa || ''}`.trim(),
          ornekSayisi: oncekiOrnek,
          toplamIlkDeneme: onceki7Pencere?.genel?.toplamIlkDeneme || 0,
          yeterli: yeterliOnceki,
          yuzde: oncekiYuzde,
        },
        son7: {
          baslangicGun: sonBas,
          bitisGun: sonBit,
          baslangicTarih: son7Pencere?.baslangicTarih || motor?.gunTarihiEtiketi?.(sonBas) || '',
          bitisTarih: son7Pencere?.bitisTarih || motor?.gunTarihiEtiketi?.(sonBit) || '',
          etiket: `${son7Pencere?.baslangicKisa || ''} – ${son7Pencere?.bitisKisa || ''}`.trim(),
          ornekSayisi: sonOrnek,
          toplamIlkDeneme: son7Pencere?.genel?.toplamIlkDeneme || 0,
          yeterli: yeterliSon,
          yuzde: sonYuzde,
        },
      },
      karsilastirilabilir,
      gelisim,
      baglamAyrimi,
      gucluYapi,
      zorlanilanYapi,
      oncelikliOneri,
      olcumOnerisi,
      oncelikliIhtiyac,
      sonrakiAdim,
      kalicilik,
      hataKalicilik,
    };
  }

  return {
    SURE_SECENEKLERI,
    DURAKLATMA_ESIK_MS,
    VARSAYILAN_SURE_MS,
    VARSAYILAN_HIKAYE_ADLARI,
    hikayeKimlikAl,
    medyan,
    aktifKartSuresiMs,
    adimTahminiSureMs,
    studyoGorevleriSec,
    vadesiGelenKartlariSec,
    yeniKartlariSec,
    garantiDinlemeKonusmaSec,
    otomatikHataKartlariUret,
    bugunYeniSayisi,
    yukCarpaniHesapla,
    dunIlkDogruOraniHesapla,
    kullanilabilirYeniKota,
    gunlukPlanOlustur,
    aktarimSorulariSec,
    hedefKalipOgeUygunMu,
    aktarimHedefYapiUygunMu,
    hataTakipleriniGuncelle,
    hataKalicilikSonucKaydet,
    vadesiGelenHataKontrolleri,
    hataKalicilikOzeti,
    kalicilikAnalizi,
    haftalikOgretmenRaporu,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.planlayiciMotor;
}
