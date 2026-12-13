'use strict';

/* Kişisel Almanca Öğrenme Sistemi — Süre Bütçeli Günlük Program,
   Aktarım Pratiği, Hikâye Kalıcılığı ve Haftalık Öğretmen Raporu Motoru. */
globalThis.planlayiciMotor = (() => {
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
      if (!k.c || k.ok === 'biliyorum' || k.ok === 'oge_biliyorum') continue;
      const g = k._gun ?? gunNoAl(k.t);
      if (!ilkGorulen.has(k.c) || g < ilkGorulen.get(k.c)) ilkGorulen.set(k.c, g);
    }
    let sayac = 0;
    for (const g of ilkGorulen.values()) {
      if (g === bugun) sayac++;
    }
    return sayac;
  }

  function kartOgeSec(kart) {
    if (!kart?.ogeler?.length) return null;
    return kart.ogeler[0];
  }

  function gunlukPlanOlustur({
    sureDk = 10,
    D,
    profil = null,
    simdi = Date.now(),
    yerelDurum = null,
    vadeListe = null,
    yeniListe = null,
    aktarimSorulari = null,
    sessiz: sessizParam = null,
  } = {}) {
    const motor = bm();
    const bugun = gunNoAl(simdi);
    const sessiz = sessizParam === null || sessizParam === undefined ? sessizAcikMi(D) : Boolean(sessizParam);
    const sureButcesiDk = SURE_SECENEKLERI.includes(Number(sureDk)) ? Number(sureDk) : 10;
    const butceMs = sureButcesiDk * 60000;
    const aktifYerel = yerelDurum || motor?.yerelDurumOku?.() || {};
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

    // Kullanıcının kalıcı D.ayar.yeniLimit değerini ASLA değiştirmeden yoğunluk azaltımı hesapla
    const kaliciYeniLimit = Math.max(0, Number(D?.ayar?.yeniLimit ?? 15));
    const yapilanYeni = bugunYeniSayisi(kayitlar, bugun, D);
    const kalanYeniKota = Math.max(0, kaliciYeniLimit - yapilanYeni);
    const yogunGun = (tumVadeSureMs > butceMs * 0.75) || tumVade.length >= 25;
    let efektifYeniLimit = kalanYeniKota;
    let yukAzaltildi = false;
    if (yogunGun && kalanYeniKota > 0) {
      yukAzaltildi = true;
      efektifYeniLimit = tumVadeSureMs >= butceMs ? 0 : Math.min(2, kalanYeniKota);
    } else if (sureButcesiDk === 10 && kalanYeniKota > 5) {
      efektifYeniLimit = Math.min(5, kalanYeniKota);
    }

    const adimlar = [];
    const secilenKartIds = new Set();
    let harcananMs = 0;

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

    // 2. Kalan süre varsa hedefli kısa destek / zayıf konu ek pratiği (FSRS dışı)
    const p7 = aktifProfil?.pencereler?.[7];
    const p30 = aktifProfil?.pencereler?.[30];
    const adayZayif = p7?.ozet?.zayifKonular?.[0] || p30?.ozet?.zayifKonular?.[0] || null;
    const darHata = p7?.darHatalar?.[0] || p30?.darHatalar?.[0] || null;
    const oneriKonu = adayZayif || (darHata?.konuId ? { id: darHata.konuId, etiket: darHata.kural, dar: true, darHata } : null);
    let kullanilanOneriAnahtar = null;

    if (kalanTekrar === 0 && (butceMs - harcananMs) >= 45000 && oneriKonu && motor?.kisaDestekPlaniHazirla) {
      const destekAtlandi = motor.oneriAtlandiMi?.(`konu:${oneriKonu.id}`, bugun, 7, aktifYerel) ||
        motor.oneriAtlandiMi?.(`plan:${oneriKonu.id}`, bugun, 7, aktifYerel);
      if (!destekAtlandi) {
        const destekPlan = motor.kisaDestekPlaniHazirla({
          hedefKonuId: oneriKonu.id,
          D,
          adet: sureButcesiDk >= 30 ? 4 : 2,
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

    // 3. Süre kaldıysa ve tekrar yükü izin veriyorsa yeni kartları yerleştir
    let eklenenYeni = 0;
    if (kalanTekrar === 0 && efektifYeniLimit > 0) {
      for (const kart of tumYeni) {
        if (eklenenYeni >= efektifYeniLimit) break;
        if (secilenKartIds.has(kart.id)) continue;
        const kartMs = sureGetir(kart.tur);
        if (adimlar.length > 0 && harcananMs + kartMs > butceMs) break;
        const oge = kartOgeSec(kart);
        const konuEs = motor?.kartKonuBul?.(kart, oge?.id) || {};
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

    // 4. Süre hâlâ elveriyorsa aktarım / üretim ek pratiği (FSRS dışı)
    const kalanMs = butceMs - harcananMs;
    let aktarimBilgi = null;
    if (kalanTekrar === 0 && kalanMs >= 45000 && (Array.isArray(aktarimSorulari) || kayitlar.length > 0)) {
      let adayAktarim = Array.isArray(aktarimSorulari) ? aktarimSorulari : [];
      if (!Array.isArray(aktarimSorulari)) {
        const aktarimKonu = p30?.ozet?.gucluKonular?.[0]?.id || oneriKonu?.id || null;
        if (aktarimKonu) {
          aktarimBilgi = aktarimSorulariSec({
            konuId: aktarimKonu,
            D,
            kayitlar,
            simdi,
            adet: sureButcesiDk >= 30 ? 3 : 2,
          });
          adayAktarim = aktarimBilgi.sorular || [];
        }
      }
      const aktarimMs = sureGetir('aktarim');
      for (const s of adayAktarim) {
        if (!s?.kart || !s?.oge) continue;
        if (sessiz && s.kart.tur === 'dikte') continue;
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

    // 5. Özet ve kuyruk TEK KAYNAKTAN (adimlar dizisinden) üretilir
    let tekrarSayisi = 0;
    let yeniSayisi = 0;
    let destekSayisi = 0;
    let aktarimSayisi = 0;
    let dinlemeSayisi = 0;
    let uretimSayisi = 0;
    let ekPratikSayisi = 0;
    let fsrsSayisi = 0;
    for (const adim of adimlar) {
      if (adim.adimTuru === 'tekrar') tekrarSayisi++;
      else if (adim.adimTuru === 'yeni') yeniSayisi++;
      else if (adim.adimTuru === 'destek') destekSayisi++;
      else if (adim.adimTuru === 'aktarim') aktarimSayisi++;
      if (adim.kart?.tur === 'dikte') dinlemeSayisi++;
      if (['kural', 'kalip', 'yazma'].includes(adim.kart?.tur)) uretimSayisi++;
      if (adim.ekPratik) ekPratikSayisi++;
      else fsrsSayisi++;
    }

    const oturumTahminiDk = adimlar.length === 0 ? 0 : Math.max(1, Math.round(harcananMs / 60000));

    // Veriye dayalı tek kısa gerekçe
    let gerekce = '';
    if (!kayitlar.length) {
      gerekce = adimlar.length
        ? `İlk oturumun için ${sureButcesiDk} dk bütçeye ${yeniSayisi} temel kart yerleştirildi.`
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
      if (aktarimSayisi) parcalar.push(`${aktarimSayisi} aktarım`);
      gerekce = `${sureButcesiDk} dk bütçe için ${parcalar.join(', ')} planlandı${sessiz ? ' (sessiz mod: dinleme hariç).' : '.'}`;
    } else {
      gerekce = p30?.genel?.yeterli
        ? 'Bugünkü vadesi gelen tekrarların ve hedeflerin tamamı temiz.'
        : 'Henüz yeterli veri yok; vadesi gelen veya yeni kart bulunduğunda burada planlanır.';
    }

    const sonrakiHedef = adayZayif
      ? `${adayZayif.etiket} konusunda yardımsız başarıyı yükseltmek`
      : kalanTekrar > 0
        ? `Kalan ${kalanTekrar} vadesi gelen tekrarı tamamlamak`
        : tumYeni.length > 0
          ? `${tumYeni[0].unite?.ad || tumYeni[0].unite?.baslik || 'Sıradaki ünite'} kartlarına devam etmek`
          : 'Mevcut konuları pekiştirmek';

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
      sessizMod: sessiz,
      sesVeyaMikrofonZorunlu: false,
      ozet: {
        toplamAdim: adimlar.length,
        tekrarSayisi,
        yeniSayisi,
        destekSayisi,
        aktarimSayisi,
        dinlemeSayisi,
        uretimSayisi,
        ekPratikSayisi,
        fsrsSayisi,
        toplamVade: tumVade.length,
        kalanTekrar,
        tahminiSureMs: harcananMs,
      },
      adimlar,
      gerekce,
      oneriAnahtar: kullanilanOneriAnahtar,
      sonrakiHedef,
      aktarimNotu: aktarimBilgi && !aktarimBilgi.bulundu ? aktarimBilgi.mesaj : '',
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

  function aktarimSorulariSec({
    konuId,
    D,
    kayitlar = null,
    simdi = Date.now(),
    adet = 3,
  } = {}) {
    const motor = bm();
    if (!konuId || !D || !motor?.konuIcinOgeler) {
      return {
        bulundu: false,
        konuId: konuId || null,
        sorular: [],
        farkliBaglamSayisi: 0,
        mesaj: 'Son 7 günde görülmemiş farklı bağlamda uygun aktarım sorusu bulunamadı.',
      };
    }

    const bugun = gunNoAl(simdi);
    const aktifKayitlar = Array.isArray(kayitlar) ? kayitlar : (Array.isArray(D.kayitlar) ? D.kayitlar : []);
    const norm = motor.kayitlariNormalizeEt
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
      const ogeId = motor.kayitOgeDegeri ? motor.kayitOgeDegeri(k) : String(k.i ?? k.oge ?? '0');
      son7Gorulen.add(`${k.c}#${ogeId}`);
      const es = motor.kartKonuBul?.(kartMap.get(k.c), ogeId);
      if (es?.konuId === konuId || (es?.ikincilKonular || []).includes(konuId)) {
        gorulenKartIds.add(k.c);
        const kart = kartMap.get(k.c);
        const oge = kart?.ogeler?.find(x => String(x.id) === String(ogeId));
        if (oge?.cevap) {
          for (const p of kisiZamirTespiti(oge.cevap)) gorulenKisi.add(p);
          for (const z of zamanYapiTespiti(oge.cevap)) gorulenZaman.add(z);
        }
      }
    }

    const adaylar = motor.konuIcinOgeler(konuId, D, { pasifDahil: false })
      .filter(({ kart, oge }) => {
        if (!kart || !oge || !oge.soru || !oge.cevap) return false;
        return !son7Gorulen.has(`${kart.id}#${oge.id}`);
      });

    if (!adaylar.length) {
      return {
        bulundu: false,
        konuId,
        sorular: [],
        farkliBaglamSayisi: 0,
        mesaj: 'Son 7 günde görülmemiş farklı bağlamda uygun aktarım sorusu bulunamadı.',
      };
    }

    const puanli = adaylar.map(({ kart, oge }) => {
      let baglamSkor = 0;
      const farklar = [];
      if (!gorulenKartIds.has(kart.id)) {
        baglamSkor += 3;
        farklar.push('farkli_havuz');
      }
      const kisiler = kisiZamirTespiti(oge.cevap);
      if ([...kisiler].some(p => !gorulenKisi.has(p))) {
        baglamSkor += 2;
        farklar.push('farkli_kisi');
      }
      const zamanlar = zamanYapiTespiti(oge.cevap);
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
              konuId,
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
      konuId,
      sorular: secilenler,
      farkliBaglamSayisi,
      mesaj: `${secilenler.length} yeni bağlam aktarım sorusu hazırlandı.`,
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
      for (const h of dersler) if (h?.id) dersHarita.set(h.id, h.ad || h.baslik || h.id);
    }

    const gruplar = new Map();
    for (const r of liste) {
      if (!r || typeof r !== 'object' || !r.d) continue;
      if (!gruplar.has(r.d)) gruplar.set(r.d, { 4: null, 5: null, 6: null });
      const idx = Number(r.i);
      if (idx === 4 || idx === 5 || idx === 6) {
        gruplar.get(r.d)[idx] = r;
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

      hikayeler.push({
        id,
        ad: dersHarita.get(id) || id,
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

    const aktifProfil = profil || motor?.profilOlustur?.({
      kayitlar: aktifKayitlar,
      durum: D,
      simdi,
      iptalIdler,
      yerelDurum: aktifYerel,
    }) || null;

    const son7Pencere = motor?.profilOlustur?.({
      kayitlar: aktifKayitlar,
      durum: D,
      simdi,
      iptalIdler,
      yerelDurum: aktifYerel,
      ozelPencere: { baslangicGun: sonBas, bitisGun: sonBit },
    })?.ozel || null;

    const onceki7Pencere = motor?.profilOlustur?.({
      kayitlar: aktifKayitlar,
      durum: D,
      simdi,
      iptalIdler,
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

    let gelisim = {
      dogrulandi: false,
      karsilastirilabilir,
      farkPuan: null,
      konuId: null,
      baslik: 'Karşılaştırılabilir yeterli veri yok',
      aciklama: 'Her iki 7 günlük tamamlanmış dönem de asgari kanıt eşiğini (en az 5 yardımsız ilk deneme, 3 farklı öğe, 2 gün) doldurduğunda gelişim karşılaştırması yapılır.',
    };

    if (karsilastirilabilir) {
      let enIyiKonuGelisim = null;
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
          };
        }
      }
      const genelFark = (son7Pencere.genel.oran !== null && onceki7Pencere.genel.oran !== null)
        ? Math.round((son7Pencere.genel.oran - onceki7Pencere.genel.oran) * 100)
        : 0;

      if (enIyiKonuGelisim) {
        gelisim = {
          dogrulandi: true,
          karsilastirilabilir: true,
          farkPuan: enIyiKonuGelisim.farkPuan,
          konuId: enIyiKonuGelisim.konuId,
          baslik: `${enIyiKonuGelisim.etiket}: +${enIyiKonuGelisim.farkPuan} puan`,
          aciklama: `Yardımsız ilk deneme başarısı %${enIyiKonuGelisim.oncekiYuzde} düzeyinden %${enIyiKonuGelisim.sonYuzde} düzeyine yükseldi.`,
        };
      } else if (genelFark >= 3) {
        gelisim = {
          dogrulandi: true,
          karsilastirilabilir: true,
          farkPuan: genelFark,
          konuId: null,
          baslik: `Genel yardımsız başarı: +${genelFark} puan`,
          aciklama: `Önceki haftadaki %${oncekiYuzde} seviyesinden son 7 günde %${sonYuzde} seviyesine çıktı.`,
        };
      } else {
        gelisim = {
          dogrulandi: false,
          karsilastirilabilir: true,
          farkPuan: genelFark,
          konuId: null,
          baslik: `Genel denge (%${oncekiYuzde} → %${sonYuzde})`,
          aciklama: 'Bu hafta belirgin bir puan artışı ölçülmedi; aşağıdaki öncelikli konuya odaklanmak yararlı olur.',
        };
      }
    }

    // Öncelikli ihtiyaç ve çalışılabilir sonraki adım aynı profil/plan hesabından gelir
    const plan = gunlukPlanOlustur({
      sureDk: [10, 20, 30, 60].includes(aktifYerel?.secilenSureDk) ? aktifYerel.secilenSureDk : 10,
      D,
      profil: aktifProfil,
      simdi,
      yerelDurum: aktifYerel,
    });

    const p7 = aktifProfil?.pencereler?.[7];
    const p30 = aktifProfil?.pencereler?.[30];
    const ihtiyacKonu = p7?.ozet?.zayifKonular?.[0] || p30?.ozet?.zayifKonular?.[0] || null;
    const darIhtiyac = !ihtiyacKonu ? (p7?.darHatalar?.[0] || p30?.darHatalar?.[0] || null) : null;

    let oncelikliIhtiyac = {
      konuId: null,
      baslik: 'Henüz belirgin zayıf konu yok',
      neden: plan.gerekce,
      yeterliVeri: Boolean(aktifProfil?.yeterliVeriVarMi),
    };
    if (ihtiyacKonu) {
      oncelikliIhtiyac = {
        konuId: ihtiyacKonu.id,
        baslik: ihtiyacKonu.etiket,
        neden: `${ihtiyacKonu.yardimsiz} yardımsız ilk denemede %${ihtiyacKonu.yuzde} başarı (${ihtiyacKonu.yardimsiz - ihtiyacKonu.yardimsizDogru} hata).`,
        yeterliVeri: true,
      };
    } else if (darIhtiyac) {
      oncelikliIhtiyac = {
        konuId: darIhtiyac.konuId || null,
        baslik: darIhtiyac.kural,
        neden: `${darIhtiyac.sayi} kez görülen dar kalıp hatası.`,
        yeterliVeri: true,
      };
    }

    const hedefKonuId = oncelikliIhtiyac.konuId;
    const aktifOgeler = (hedefKonuId && motor?.konuIcinOgeler)
      ? motor.konuIcinOgeler(hedefKonuId, D, { pasifDahil: false })
      : [];
    const sonrakiAdim = aktifOgeler.length > 0
      ? {
          tur: 'konu_pratik',
          konuId: hedefKonuId,
          baslik: `${oncelikliIhtiyac.baslik} — 5 kısa soru`,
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

    const kalicilik = kalicilikAnalizi({ hikayeKayitlar, simdi, depo });

    return {
      surum: 1,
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
      oncelikliIhtiyac,
      sonrakiAdim,
      kalicilik,
    };
  }

  return {
    SURE_SECENEKLERI,
    DURAKLATMA_ESIK_MS,
    VARSAYILAN_SURE_MS,
    medyan,
    aktifKartSuresiMs,
    vadesiGelenKartlariSec,
    yeniKartlariSec,
    gunlukPlanOlustur,
    aktarimSorulariSec,
    aktarimHedefYapiUygunMu,
    kalicilikAnalizi,
    haftalikOgretmenRaporu,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.planlayiciMotor;
}
