'use strict';

/* Kişisel Almanca Öğrenme Sistemi — Beceri Haritası, Öğrenme Profili,
   Hata Analizi ve Ön Koşula Dayalı Kısa Destek Motoru. */
globalThis.beceriMotoru = (() => {
  const GUN_MS = 86400000;
  const DK_MS = 60000;
  const SAAT_MS = 3600000;
  const DEVIR_SAATI = 4;

  const BECERI_TURLERI = [
    'tanima',
    'hatirlama',
    'yazili_uretim',
    'dinleme',
    'konusma_oz',
    'aktarim',
  ];

  const BECERI_ETIKET = {
    tanima: 'Tanıma & Anlama',
    hatirlama: 'Kelime & Biçim Hatırlama',
    yazili_uretim: 'Yazılı Cümle Üretimi',
    dinleme: 'Dinleme & Dikte',
    konusma_oz: 'Konuşma (Öz Değerlendirme)',
    aktarim: 'Yeni Bağlamda Aktarım',
  };

  let aktifHarita = null;
  let konuHarita = new Map();
  let erkenHarita = new Map();

  function haritaYukle(veri) {
    if (!veri || typeof veri !== 'object') {
      aktifHarita = null;
      konuHarita = new Map();
      erkenHarita = new Map();
      return null;
    }
    aktifHarita = veri;
    konuHarita = new Map();
    for (const k of veri.konular || []) {
      if (k && k.id) konuHarita.set(k.id, k);
    }
    erkenHarita = new Map();
    for (const e of veri.erkenKarsilasma || []) {
      if (!e || !e.uniteId) continue;
      if (!erkenHarita.has(e.uniteId)) erkenHarita.set(e.uniteId, []);
      erkenHarita.get(e.uniteId).push(e);
    }
    return aktifHarita;
  }

  async function haritaHazirla() {
    if (typeof fetch !== 'function') return null;
    try {
      const r = await fetch('./beceri-haritasi.json', { cache: 'no-store' });
      if (!r?.ok) return null;
      const veri = await r.json();
      return haritaYukle(veri);
    } catch {
      return null;
    }
  }

  function haritaAl() {
    return aktifHarita;
  }

  function konuBilgisi(konuId) {
    return konuHarita.get(konuId) || null;
  }

  function erkenKarsilasmaBilgisi(uniteId) {
    return erkenHarita.get(uniteId) || [];
  }

  function kartBeceriTuru(kart, kayit = null) {
    if (kayit?.beceriTuru && BECERI_TURLERI.includes(kayit.beceriTuru)) {
      return kayit.beceriTuru;
    }
    if (kayit?.aktarim === true || kayit?.kaynak === 'aktarim') return 'aktarim';
    if (kayit?.kaynak === 'hikaye') {
      const idx = Number(kayit.i);
      if (idx === 0) return 'dinleme';
      if (idx === 1) return 'tanima';
      if (idx === 2) return 'hatirlama';
      if (idx === 3) return 'konusma_oz';
      if (idx === 4) return 'yazili_uretim';
      if (idx === 5 || idx === 6 || idx === 7) return 'aktarim';
    }
    if (kayit?.kaynak === 'konusma') return 'konusma_oz';
    if (kayit?.kaynak === 'okuma') return 'tanima';
    if (kayit?.artikelModu) return 'hatirlama';
    const tur = kart?.tur;
    if (tur === 'dikte') return 'dinleme';
    if (tur === 'tanima') return 'tanima';
    if (tur === 'kelime') {
      if (kayit?.ok === 'oz' || kayit?.y === 'oz') return 'tanima';
      return 'hatirlama';
    }
    if (tur === 'kalip' || tur === 'kural' || tur === 'yazma') return 'yazili_uretim';
    return 'hatirlama';
  }

  function kartKonuBul(kart, ogeId = null, harita = aktifHarita) {
    if (!harita || !kart) {
      return { konuId: null, seviye: null, kaynak: 'eslesmedi' };
    }
    if (ogeId !== null && ogeId !== undefined) {
      const anahtar = `${kart.id}#${ogeId}`;
      const ogeKonu = harita.ogeler?.[anahtar];
      if (ogeKonu) {
        const info = konuHarita.get(ogeKonu) || (harita.konular || []).find(x => x.id === ogeKonu);
        return { konuId: ogeKonu, seviye: info?.seviye || null, kaynak: 'oge' };
      }
    }
    const kuralKayit = harita.kurallar?.[kart.id];
    if (kuralKayit?.konuId) {
      const info = konuHarita.get(kuralKayit.konuId) || (harita.konular || []).find(x => x.id === kuralKayit.konuId);
      return {
        konuId: kuralKayit.konuId,
        ikincilKonular: kuralKayit.ikincilKonular || [],
        seviye: info?.seviye || null,
        kaynak: 'kural',
      };
    }
    const uid = kart.unite?.id;
    const uKayit = uid ? harita.uniteler?.[uid] : null;
    if (uKayit?.anaKonu) {
      return {
        konuId: uKayit.anaKonu,
        seviye: uKayit.seviye || null,
        kaynak: 'unite',
      };
    }
    return { konuId: null, seviye: null, kaynak: 'eslesmedi' };
  }

  function eslesmeyenleriBul(D, harita = aktifHarita) {
    const sonuc = { uniteler: [], kurallar: [], ogeler: [], bayatKurallar: [], toplam: 0 };
    if (!harita || !D) return sonuc;
    for (const u of D.uniteler || []) {
      if (!harita.uniteler?.[u.id]) sonuc.uniteler.push(u.id);
    }
    const gecerliKartIds = new Set();
    for (const k of D.sira || []) {
      gecerliKartIds.add(k.id);
      if (k.tur !== 'kural') continue;
      const kuralKayit = harita.kurallar?.[k.id];
      if (!kuralKayit) {
        sonuc.kurallar.push(k.id);
        continue;
      }
      if (kuralKayit.cokluKonu) {
        for (const o of k.ogeler || []) {
          const ok = `${k.id}#${o.id}`;
          if (!harita.ogeler?.[ok]) sonuc.ogeler.push(ok);
        }
      }
    }
    for (const cid of Object.keys(harita.kurallar || {})) {
      if (!gecerliKartIds.has(cid)) sonuc.bayatKurallar.push(cid);
    }
    sonuc.toplam = sonuc.uniteler.length + sonuc.kurallar.length + sonuc.ogeler.length + sonuc.bayatKurallar.length;
    return sonuc;
  }

  function haritaDogrula(harita = aktifHarita, D = null) {
    const hatalar = [];
    if (!harita || typeof harita !== 'object') {
      return { gecerli: false, hatalar: ['Harita yüklenmedi.'], donguler: [], eslesmeyenler: null };
    }
    const konuIds = new Set();
    const yinelenenKonu = [];
    for (const k of harita.konular || []) {
      if (!k || !k.id) {
        hatalar.push('Kimliği olmayan konu kaydı var.');
        continue;
      }
      if (konuIds.has(k.id)) yinelenenKonu.push(k.id);
      konuIds.add(k.id);
    }
    if (yinelenenKonu.length) hatalar.push(`Yinelenen konu kimliği: ${yinelenenKonu.join(', ')}`);

    const uniteIds = new Set(Object.keys(harita.uniteler || {}));
    for (const k of harita.konular || []) {
      if (k.ilkAdimUnite && !uniteIds.has(k.ilkAdimUnite)) {
        hatalar.push(`Eksik ilkAdimUnite (${k.id}): ${k.ilkAdimUnite}`);
      }
      for (const p of k.onKosullar || []) {
        if (!konuIds.has(p)) hatalar.push(`Eksik ön koşul (${k.id}): ${p}`);
      }
    }
    for (const [uid, u] of Object.entries(harita.uniteler || {})) {
      if (!konuIds.has(u.anaKonu)) hatalar.push(`Ünite anaKonu bulunamadı (${uid}): ${u.anaKonu}`);
      for (const c of u.konular || []) {
        if (!konuIds.has(c)) hatalar.push(`Ünite konusu bulunamadı (${uid}): ${c}`);
      }
    }
    for (const [kid, kr] of Object.entries(harita.kurallar || {})) {
      if (!konuIds.has(kr.konuId)) hatalar.push(`Kural konusu bulunamadı (${kid}): ${kr.konuId}`);
      for (const c of kr.ikincilKonular || []) {
        if (!konuIds.has(c)) hatalar.push(`Kural ikincil konusu bulunamadı (${kid}): ${c}`);
      }
    }
    for (const [oid, cid] of Object.entries(harita.ogeler || {})) {
      if (!konuIds.has(cid)) hatalar.push(`Öğe konusu bulunamadı (${oid}): ${cid}`);
    }
    for (const e of harita.erkenKarsilasma || []) {
      if (!uniteIds.has(e.uniteId) || !uniteIds.has(e.asilUniteId) || !konuIds.has(e.konuId)) {
        hatalar.push(`Geçersiz erkenKarsilasma kaydı: ${JSON.stringify(e)}`);
      }
    }
    for (const [hid, h] of Object.entries(harita.hikayeler || {})) {
      if (!konuIds.has(h.konuId)) hatalar.push(`Hikâye konusu bulunamadı (${hid}): ${h.konuId}`);
    }

    // Ön koşul döngü kontrolü (3 renkli DFS)
    const renk = new Map(); // 0/undef: beyaz, 1: gri, 2: siyah
    const donguler = [];
    const komsu = new Map((harita.konular || []).map(k => [k.id, k.onKosullar || []]));
    function dfs(u, yol) {
      renk.set(u, 1);
      for (const v of komsu.get(u) || []) {
        const r = renk.get(v) || 0;
        if (r === 1) {
          donguler.push([...yol.slice(yol.indexOf(v)), v].join(' -> '));
        } else if (r === 0 && komsu.has(v)) {
          dfs(v, [...yol, v]);
        }
      }
      renk.set(u, 2);
    }
    for (const k of harita.konular || []) {
      if ((renk.get(k.id) || 0) === 0) dfs(k.id, [k.id]);
    }
    if (donguler.length) hatalar.push(`Ön koşul döngüsü: ${donguler.join('; ')}`);

    const eslesmeyenler = D ? eslesmeyenleriBul(D, harita) : null;
    if (eslesmeyenler && eslesmeyenler.toplam > 0) {
      if (eslesmeyenler.uniteler.length) hatalar.push(`Eşleşmeyen üniteler: ${eslesmeyenler.uniteler.join(', ')}`);
      if (eslesmeyenler.kurallar.length) hatalar.push(`Eşleşmeyen kurallar: ${eslesmeyenler.kurallar.join(', ')}`);
      if (eslesmeyenler.ogeler.length) hatalar.push(`Eşleşmeyen öğeler: ${eslesmeyenler.ogeler.length}`);
      if (eslesmeyenler.bayatKurallar.length) hatalar.push(`İçerikte bulunmayan harita kuralı: ${eslesmeyenler.bayatKurallar.join(', ')}`);
    }

    return {
      gecerli: hatalar.length === 0,
      hatalar,
      donguler,
      eslesmeyenler,
    };
  }

  function konuIcinOgeler(konuId, D, secenek = {}) {
    const pasifDahil = Boolean(secenek.pasifDahil);
    const pasifSet = new Set(D?.ayar?.pasif || []);
    const sonuc = [];
    for (const kart of D?.sira || []) {
      if (!pasifDahil && pasifSet.has(kart.unite?.id)) continue;
      if (kart.tur !== 'kural') continue;
      for (const oge of kart.ogeler || []) {
        const es = kartKonuBul(kart, oge.id);
        if (es.konuId === konuId || (es.ikincilKonular || []).includes(konuId)) {
          sonuc.push({ kart, oge, pasif: pasifSet.has(kart.unite?.id) });
        }
      }
    }
    return sonuc;
  }

  /* =====================================================================
     Aşama 2: Yerel durum, 04:00 gün sınırı, normalizasyon, hata açıklaması
     ve 7 / 30 / 90 günlük öğrenme profili
     ===================================================================== */
  const YEREL_DURUM_ANAHTAR = 'almanca-kisisel-durum-v1';
  const KANIT_ESIK = { minOrnek: 5, minFarkliOge: 3, minGun: 2 };
  const PENCERELER = [7, 30, 90];
  const AY_KISA = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

  const DATIV_FIILLER = [
    { lemma: 'helfen', formlar: ['helfe', 'hilfst', 'hilft', 'helft', 'helfen', 'half', 'halfst', 'halfen', 'geholfen'] },
    { lemma: 'danken', formlar: ['danke', 'dankst', 'dankt', 'danken', 'dankte', 'gedankt'] },
    { lemma: 'gehören', formlar: ['gehöre', 'gehörst', 'gehört', 'gehören', 'gehörte'] },
    { lemma: 'gefallen', formlar: ['gefalle', 'gefällst', 'gefällt', 'gefallen', 'gefiel'] },
    { lemma: 'folgen', formlar: ['folge', 'folgst', 'folgt', 'folgen', 'folgte', 'gefolgt'] },
    { lemma: 'antworten', formlar: ['antworte', 'antwortest', 'antwortet', 'antworten', 'antwortete', 'geantwortet'] },
    { lemma: 'passen', formlar: ['passe', 'passt', 'passen', 'passte', 'gepasst'] },
    { lemma: 'schmecken', formlar: ['schmecke', 'schmeckst', 'schmeckt', 'schmecken', 'schmeckte', 'geschmeckt'] },
    { lemma: 'vertrauen', formlar: ['vertraue', 'vertraust', 'vertraut', 'vertrauen', 'vertraute'] },
    { lemma: 'gratulieren', formlar: ['gratuliere', 'gratulierst', 'gratuliert', 'gratulieren', 'gratulierte'] },
    { lemma: 'glauben', formlar: ['glaube', 'glaubst', 'glaubt', 'glauben', 'glaubte', 'geglaubt'] },
    { lemma: 'fehlen', formlar: ['fehle', 'fehlst', 'fehlt', 'fehlen', 'fehlte', 'gefehlt'] },
    { lemma: 'schaden', formlar: ['schade', 'schadest', 'schadet', 'schaden', 'schadete', 'geschadet'] },
  ];
  const DATIV_EDAT = new Set(['mit', 'nach', 'bei', 'seit', 'von', 'vom', 'zu', 'zum', 'zur', 'aus', 'gegenüber', 'außer']);
  const AKK_EDAT = new Set(['für', 'ohne', 'gegen', 'durch', 'um', 'bis', 'entlang']);
  const WECHSEL_EDAT = new Set(['in', 'im', 'ins', 'an', 'am', 'ans', 'auf', 'unter', 'über', 'vor', 'hinter', 'neben', 'zwischen']);
  const GEN_EDAT = new Set(['wegen', 'trotz', 'während', 'statt', 'anstatt', 'außerhalb', 'innerhalb']);
  const YAN_CUMLE_BAGLAC = new Set(['weil', 'dass', 'obwohl', 'wenn', 'als', 'ob', 'nachdem', 'bevor', 'während']);
  const SEIN_CEKIM = new Set(['bin', 'bist', 'ist', 'sind', 'seid']);
  const HABEN_CEKIM = new Set(['habe', 'hast', 'hat', 'haben', 'habt']);

  function gunNoYerel(t) {
    let ms;
    if (t === undefined || t === null) ms = Date.now();
    else if (typeof t === 'number') ms = t;
    else if (t instanceof Date) ms = t.getTime();
    else ms = Date.parse(String(t));
    if (!Number.isFinite(ms)) return null;
    const d = new Date(ms);
    const kayma = d.getHours() < DEVIR_SAATI ? 1 : 0;
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - kayma) / GUN_MS);
  }

  function gunTarihiEtiketi(gun) {
    if (!Number.isFinite(gun)) return '';
    const d = new Date(gun * GUN_MS);
    const y = d.getUTCFullYear();
    const a = String(d.getUTCMonth() + 1).padStart(2, '0');
    const g = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${a}-${g}`;
  }

  function gunKisaEtiketi(gun) {
    if (!Number.isFinite(gun)) return '';
    const d = new Date(gun * GUN_MS);
    return `${d.getUTCDate()} ${AY_KISA[d.getUTCMonth()]}`;
  }

  function varsayilanYerelDurum() {
    return {
      surum: 2,
      secilenSureDk: 10,
      hataDuzeltmeler: {},
      atlananOneriler: {},
      destekGecmisi: [],
      yarimOturum: null,
      hataKalicilik: {},
      studyoGun: null, // { gun, sekmeler }: bugün yapılan Stüdyo görevleri
      beceriOlaylari: [], // son 400 beceri/kontrol/dinleme/konuşma olayı
      aktarimGecmisi: [], // son 8 aktarım konusu kimliği
    };
  }

  const GECERLI_BECERI_OLAYLARI = new Set([
    'tanima', 'bagimsiz_uretim', 'ipucuyla_basari', 'dinleme', 'konusma', 'aktarim', 'kontrol',
  ]);

  function beceriOlayiTemizle(ham) {
    if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return null;
    const beceri = String(ham.beceri || '').trim();
    if (!GECERLI_BECERI_OLAYLARI.has(beceri)) return null;
    const t = Number(ham.t);
    const gun = Number(ham.gun);
    if (!Number.isFinite(t) || !Number.isFinite(gun)) return null;
    return {
      t: Math.floor(t),
      gun: Math.floor(gun),
      beceri,
      dogru: Boolean(ham.dogru),
      yardimsiz: ham.yardimsiz !== false,
      destekli: Boolean(ham.destekli),
      uniteId: typeof ham.uniteId === 'string' && ham.uniteId ? ham.uniteId.slice(0, 40) : null,
      konuId: typeof ham.konuId === 'string' && ham.konuId ? ham.konuId.slice(0, 60) : null,
    };
  }

  const GECERLI_KALICILIK_ASAMA_DURUMLARI = new Set(['bekliyor', 'yardimsiz_dogru', 'ipucuyla_dogru', 'yanlis', 'kacirildi']);

  function asamaTemizle(ham) {
    if (!ham || typeof ham !== 'object') return null;
    const vadeGun = Number(ham.vadeGun);
    const sonGun = Number(ham.sonGun);
    if (!Number.isFinite(vadeGun) || !Number.isFinite(sonGun)) return null;
    return {
      vadeGun: Math.floor(vadeGun),
      sonGun: Math.floor(sonGun),
      durum: GECERLI_KALICILIK_ASAMA_DURUMLARI.has(ham.durum) ? ham.durum : 'bekliyor',
      ogeAnahtar: typeof ham.ogeAnahtar === 'string' && ham.ogeAnahtar ? ham.ogeAnahtar : null,
      sonucGun: Number.isFinite(Number(ham.sonucGun)) ? Math.floor(Number(ham.sonucGun)) : null,
      yardimsiz: typeof ham.yardimsiz === 'boolean' ? ham.yardimsiz : null,
    };
  }

  function hataKalicilikKaydiTemizle(anahtar, deger) {
    if (!anahtar || !deger || typeof deger !== 'object' || Array.isArray(deger)) return null;
    const tespitGun = Number(deger.tespitGun);
    if (!Number.isFinite(tespitGun)) return null;
    const a = deger.asamalar && typeof deger.asamalar === 'object' ? deger.asamalar : {};
    const gun1 = asamaTemizle(a.gun1) || { vadeGun: tespitGun + 1, sonGun: tespitGun + 3, durum: 'bekliyor', ogeAnahtar: null, sonucGun: null, yardimsiz: null };
    const gun7 = asamaTemizle(a.gun7) || { vadeGun: tespitGun + 7, sonGun: tespitGun + 11, durum: 'bekliyor', ogeAnahtar: null, sonucGun: null, yardimsiz: null };
    const gun30 = asamaTemizle(a.gun30) || { vadeGun: tespitGun + 30, sonGun: tespitGun + 45, durum: 'bekliyor', ogeAnahtar: null, sonucGun: null, yardimsiz: null };
    const gecerliDurum = new Set(['takipte', 'kalici_duzeldi', 'yeniden_takip', 'havuz_yetersiz']);
    const gecmis = Array.isArray(deger.gecmis)
      ? deger.gecmis.filter(g => g && typeof g === 'object' && Number.isFinite(Number(g.tespitGun))).slice(-10).map(g => ({
          dongu: Math.max(1, Math.floor(Number(g.dongu) || 1)),
          tespitGun: Math.floor(Number(g.tespitGun)),
          durum: typeof g.durum === 'string' ? g.durum : 'takipte',
          bitisGun: Number.isFinite(Number(g.bitisGun)) ? Math.floor(Number(g.bitisGun)) : null,
          asamalar: g.asamalar && typeof g.asamalar === 'object' ? {
            gun1: asamaTemizle(g.asamalar.gun1),
            gun7: asamaTemizle(g.asamalar.gun7),
            gun30: asamaTemizle(g.asamalar.gun30),
          } : {},
        }))
      : [];
    return {
      kalipAnahtar: String(anahtar),
      konuId: typeof deger.konuId === 'string' && deger.konuId ? deger.konuId : null,
      kural: typeof deger.kural === 'string' ? deger.kural : String(anahtar),
      neden: typeof deger.neden === 'string' ? deger.neden : '',
      baslik: typeof deger.baslik === 'string' ? deger.baslik : '',
      tespitGun: Math.floor(tespitGun),
      dongu: Math.max(1, Math.floor(Number(deger.dongu) || 1)),
      durum: gecerliDurum.has(deger.durum) ? deger.durum : 'takipte',
      hataSayisi: Math.max(0, Math.floor(Number(deger.hataSayisi) || 0)),
      sonHataGun: Number.isFinite(Number(deger.sonHataGun)) ? Math.floor(Number(deger.sonHataGun)) : Math.floor(tespitGun),
      ornekKaynaklar: Array.isArray(deger.ornekKaynaklar) ? deger.ornekKaynaklar.filter(x => typeof x === 'string' && x).slice(-30) : [],
      sonKontrolGun: Number.isFinite(Number(deger.sonKontrolGun)) ? Math.floor(Number(deger.sonKontrolGun)) : null,
      sonKontrolAsama: typeof deger.sonKontrolAsama === 'string' ? deger.sonKontrolAsama : null,
      havuzYetersizMesaji: typeof deger.havuzYetersizMesaji === 'string' ? deger.havuzYetersizMesaji : '',
      asamalar: { gun1, gun7, gun30 },
      gecmis,
    };
  }

  function yerelDurumTemizle(ham) {
    const temiz = varsayilanYerelDurum();
    if (!ham || typeof ham !== 'object') return temiz;
    if ([10, 20, 30, 60].includes(Number(ham.secilenSureDk))) {
      temiz.secilenSureDk = Number(ham.secilenSureDk);
    }
    if (ham.hataDuzeltmeler && typeof ham.hataDuzeltmeler === 'object' && !Array.isArray(ham.hataDuzeltmeler)) {
      for (const [anahtar, deger] of Object.entries(ham.hataDuzeltmeler)) {
        if (!anahtar || !deger || typeof deger !== 'object') continue;
        if (typeof deger.konuId !== 'string' || !deger.konuId.trim()) continue;
        temiz.hataDuzeltmeler[anahtar] = {
          konuId: deger.konuId.trim(),
          guncellendi: typeof deger.guncellendi === 'string' ? deger.guncellendi : '',
        };
      }
    }
    if (ham.atlananOneriler && typeof ham.atlananOneriler === 'object' && !Array.isArray(ham.atlananOneriler)) {
      for (const [anahtar, deger] of Object.entries(ham.atlananOneriler)) {
        if (!anahtar || !deger || typeof deger !== 'object') continue;
        if (!Number.isFinite(Number(deger.gun))) continue;
        temiz.atlananOneriler[anahtar] = {
          gun: Number(deger.gun),
          tur: typeof deger.tur === 'string' ? deger.tur : 'oneri',
        };
      }
    }
    if (Array.isArray(ham.destekGecmisi)) {
      temiz.destekGecmisi = ham.destekGecmisi
        .filter(x => x && typeof x === 'object' && typeof x.hedefKonuId === 'string')
        .slice(-30)
        .map(x => ({
          gun: Number.isFinite(Number(x.gun)) ? Number(x.gun) : null,
          hedefKonuId: String(x.hedefKonuId),
          temelKonuId: typeof x.temelKonuId === 'string' ? x.temelKonuId : null,
          secilenKonuId: typeof x.secilenKonuId === 'string' ? x.secilenKonuId : null,
          dogru: Number(x.dogru) || 0,
          toplam: Number(x.toplam) || 0,
        }));
    }
    if (ham.yarimOturum && typeof ham.yarimOturum === 'object' && !Array.isArray(ham.yarimOturum)) {
      const y = ham.yarimOturum;
      temiz.yarimOturum = {
        gun: Number.isFinite(Number(y.gun)) ? Number(y.gun) : null,
        sureDk: Number(y.sureDk) || 10,
        gecenAktifMs: Math.max(0, Number(y.gecenAktifMs) || 0),
        kalanAdimlar: Array.isArray(y.kalanAdimlar) ? y.kalanAdimlar.slice(0, 120) : [],
        yapilan: Math.max(0, Number(y.yapilan) || 0),
        dogru: Math.max(0, Number(y.dogru) || 0),
        yardimsizToplam: Math.max(0, Number(y.yardimsizToplam) || 0),
        tanitildi: Array.isArray(y.tanitildi) ? y.tanitildi.filter(x => typeof x === 'string' && x).slice(0, 200) : [],
        sonrakiHedef: typeof y.sonrakiHedef === 'string' ? y.sonrakiHedef : '',
      };
    }
    if (ham.hataKalicilik && typeof ham.hataKalicilik === 'object' && !Array.isArray(ham.hataKalicilik)) {
      for (const [anahtar, deger] of Object.entries(ham.hataKalicilik)) {
        const kayit = hataKalicilikKaydiTemizle(anahtar, deger);
        if (kayit) temiz.hataKalicilik[anahtar] = kayit;
      }
    }
    if (Number.isFinite(ham.studyoGun?.gun) && Array.isArray(ham.studyoGun.sekmeler)) {
      temiz.studyoGun = { gun: ham.studyoGun.gun, sekmeler: ham.studyoGun.sekmeler.filter(x => typeof x === 'string').slice(0, 10) };
    }
    if (Array.isArray(ham.beceriOlaylari)) {
      temiz.beceriOlaylari = ham.beceriOlaylari.map(beceriOlayiTemizle).filter(Boolean).slice(-400);
    }
    if (Array.isArray(ham.aktarimGecmisi)) {
      const sonuc = [];
      for (const x of ham.aktarimGecmisi) {
        if (typeof x !== 'string') continue;
        const id = x.trim().slice(0, 60);
        if (!id) continue;
        const idx = sonuc.indexOf(id);
        if (idx !== -1) sonuc.splice(idx, 1);
        sonuc.push(id);
      }
      temiz.aktarimGecmisi = sonuc.slice(-8);
    }
    return temiz;
  }

  function yerelDurumBirlestir(yerel, disari) {
    const a = yerelDurumTemizle(yerel);
    const b = yerelDurumTemizle(disari);
    const birlesikAktarim = [];
    for (const id of [...a.aktarimGecmisi, ...b.aktarimGecmisi]) {
      const idx = birlesikAktarim.indexOf(id);
      if (idx !== -1) birlesikAktarim.splice(idx, 1);
      birlesikAktarim.push(id);
    }
    const birlesik = {
      ...a,
      hataDuzeltmeler: { ...a.hataDuzeltmeler, ...b.hataDuzeltmeler },
      atlananOneriler: { ...a.atlananOneriler, ...b.atlananOneriler },
      // Aynı yedek yeniden yüklenirse kayıtlar çoğalmasın.
      destekGecmisi: [...new Map([...a.destekGecmisi, ...b.destekGecmisi].map(x => [JSON.stringify(x), x])).values()].slice(-30),
      hataKalicilik: { ...a.hataKalicilik },
      beceriOlaylari: [...new Map([...a.beceriOlaylari, ...b.beceriOlaylari].map(x => [`${x.t}|${x.beceri}|${x.uniteId || ''}|${x.dogru}`, x])).values()]
        .sort((x, y) => x.t - y.t)
        .slice(-400),
      aktarimGecmisi: birlesikAktarim.slice(-8),
    };
    for (const [k, tkB] of Object.entries(b.hataKalicilik || {})) {
      const tkA = birlesik.hataKalicilik[k];
      if (!tkA || (tkB.dongu > tkA.dongu) || (tkB.dongu === tkA.dongu && (tkB.sonKontrolGun || 0) > (tkA.sonKontrolGun || 0))) {
        birlesik.hataKalicilik[k] = tkB;
      }
    }
    return birlesik;
  }

  function depoAl(depo) {
    if (depo && typeof depo.getItem === 'function' && typeof depo.setItem === 'function') return depo;
    try {
      return globalThis.localStorage || null;
    } catch {
      return null;
    }
  }

  function yerelDurumOku(depo = null) {
    const hedef = depoAl(depo);
    if (!hedef) return varsayilanYerelDurum();
    try {
      const ham = hedef.getItem(YEREL_DURUM_ANAHTAR);
      if (!ham) return varsayilanYerelDurum();
      return yerelDurumTemizle(JSON.parse(ham));
    } catch {
      return varsayilanYerelDurum();
    }
  }

  function yerelDurumYaz(durum, depo = null) {
    const temiz = yerelDurumTemizle(durum);
    const hedef = depoAl(depo);
    if (!hedef) return temiz;
    try {
      hedef.setItem(YEREL_DURUM_ANAHTAR, JSON.stringify(temiz));
    } catch {
      // Depo doluysa veya gizlilik modundaysa bellek içi dönüşü koru
    }
    return temiz;
  }

  function yerelDurumGeriYukle(disari, depo = null) {
    return yerelDurumYaz(yerelDurumBirlestir(yerelDurumOku(depo), disari), depo);
  }

  function studyoYapilanlar(gun = gunNoYerel(Date.now()), depo = null) {
    const s = yerelDurumOku(depo).studyoGun;
    return new Set(s?.gun === gun ? s.sekmeler : []);
  }
  function studyoYapildiYaz(sekme, gun = gunNoYerel(Date.now()), depo = null) {
    const d = yerelDurumOku(depo);
    d.studyoGun = { gun, sekmeler: [...studyoYapilanlar(gun, depo).add(sekme)] };
    return yerelDurumYaz(d, depo);
  }

  function kayitOgeDegeri(k) {
    if (k && k.i !== undefined && k.i !== null && k.i !== '') return String(k.i);
    if (k && k.oge !== undefined && k.oge !== null && k.oge !== '') return String(k.oge);
    if (k && k.ogeId !== undefined && k.ogeId !== null && k.ogeId !== '') return String(k.ogeId);
    return '0';
  }

  function kayitGunOgeAnahtari(k, simdi = null) {
    if (!k || typeof k !== 'object') return '';
    const c = k.c || k.kartId || k.kart?.id || '';
    const gun = Number.isFinite(k._gun)
      ? k._gun
      : Number.isFinite(k.gun)
        ? k.gun
        : gunNoYerel(k.t ?? simdi ?? Date.now());
    const ogeId = kayitOgeDegeri(k);
    return c && gun !== null ? `${gun}:${c}:${ogeId}` : '';
  }

  function hataSinifDuzelt(kayitVeyaAnahtar, yeniKonuId, secenek = {}) {
    if (typeof yeniKonuId !== 'string' || !yeniKonuId.trim()) return null;
    const temizKonu = yeniKonuId.trim();
    if (aktifHarita && !konuHarita.has(temizKonu)) return null;
    const anahtarlar = [];
    if (typeof kayitVeyaAnahtar === 'string' && kayitVeyaAnahtar.trim()) {
      anahtarlar.push(kayitVeyaAnahtar.trim());
    } else if (kayitVeyaAnahtar && typeof kayitVeyaAnahtar === 'object') {
      if (kayitVeyaAnahtar.id) anahtarlar.push(String(kayitVeyaAnahtar.id));
      const gunOge = kayitGunOgeAnahtari(kayitVeyaAnahtar, secenek.simdi);
      if (gunOge) anahtarlar.push(gunOge);
    }
    if (!anahtarlar.length) return null;
    const durum = yerelDurumOku(secenek.depo);
    const zaman = new Date(secenek.simdi ?? Date.now()).toISOString();
    for (const a of anahtarlar) {
      durum.hataDuzeltmeler[a] = { konuId: temizKonu, guncellendi: zaman };
    }
    return yerelDurumYaz(durum, secenek.depo);
  }

  function oneriAtla(anahtar, gun = null, secenek = {}) {
    if (!anahtar || typeof anahtar !== 'string') return null;
    const g = Number.isFinite(Number(gun)) ? Number(gun) : gunNoYerel(secenek.simdi ?? Date.now());
    const durum = yerelDurumOku(secenek.depo);
    durum.atlananOneriler[anahtar] = {
      gun: g,
      tur: secenek.tur || 'oneri',
    };
    return yerelDurumYaz(durum, secenek.depo);
  }

  function oneriAtlandiMi(anahtar, bugun = gunNoYerel(), pencereGun = 7, yerelDurum = null) {
    const durum = yerelDurum || yerelDurumOku();
    const kayit = durum?.atlananOneriler?.[anahtar];
    if (!kayit || !Number.isFinite(kayit.gun) || !Number.isFinite(bugun)) return false;
    const fark = bugun - kayit.gun;
    return fark >= 0 && fark <= pencereGun;
  }

  function kayitlariNormalizeEt(kayitlar, iptalIdler = null) {
    const iptalSet = new Set();
    if (iptalIdler) {
      const setMi = iptalIdler instanceof Set || Object.prototype.toString.call(iptalIdler) === '[object Set]';
      const liste = setMi ? [...iptalIdler] : Array.isArray(iptalIdler) ? iptalIdler : Object.keys(iptalIdler);
      for (const x of liste) {
        if (!x) continue;
        if (typeof x === 'string') iptalSet.add(x);
        else if (typeof x === 'object' && (x.iptalId || x.hedefId || x.id)) {
          iptalSet.add(String(x.iptalId || x.hedefId || x.id));
        }
      }
    }
    const hamListe = Array.isArray(kayitlar) ? kayitlar : [];
    for (const k of hamListe) {
      if (k && (k.ok === 'geri' || k.tur === 'geri')) {
        const hedefId = k.iptalId || k.iptal || k.hedefId;
        if (hedefId) iptalSet.add(String(hedefId));
      }
    }

    const gorulen = new Set();
    const sonuc = [];
    for (let idx = 0; idx < hamListe.length; idx++) {
      const k = hamListe[idx];
      if (!k || typeof k !== 'object') continue;
      if (k.ok === 'geri' || k.tur === 'geri') continue;
      if (k.id && iptalSet.has(String(k.id))) continue;
      if (!k.c) continue;
      const tMs = typeof k.t === 'number' ? k.t : Date.parse(String(k.t || ''));
      if (!Number.isFinite(tMs)) continue;
      const gun = gunNoYerel(tMs);
      if (gun === null) continue;
      const ogeId = kayitOgeDegeri(k);
      const tekil = k.id
        ? `id:${k.id}`
        : `sig:${tMs}:${k.c}:${ogeId}:${k.ok || ''}:${k.r ?? k.q ?? ''}:${k.y || ''}`;
      if (gorulen.has(tekil)) continue;
      gorulen.add(tekil);
      sonuc.push({
        ...k,
        _tMs: tMs,
        _gun: gun,
        _ogeId: ogeId,
        _sira: idx,
      });
    }

    sonuc.sort((a, b) => {
      if (a._tMs !== b._tMs) return a._tMs - b._tMs;
      const cid = String(a.c).localeCompare(String(b.c));
      if (cid !== 0) return cid;
      const oid = String(a._ogeId).localeCompare(String(b._ogeId));
      if (oid !== 0) return oid;
      return String(a.id || a._sira).localeCompare(String(b.id || b._sira));
    });
    return sonuc;
  }

  function alternatifleriAyir(hedef) {
    if (typeof hedef !== 'string' || !hedef.trim()) return [];
    const parca = hedef.split('|').map(x => x.trim()).filter(Boolean);
    return parca.map(s => s.replace(/\(([^)]+)\)/g, '$1').replace(/\s+/g, ' ').trim());
  }

  function metinKelimeleri(metin) {
    return String(metin || '')
      .replace(/[.,!?;:"„“‚‘()[\]]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function enYakinHedefiSec(girdi, hedef) {
    const altlar = alternatifleriAyir(hedef);
    if (!altlar.length) return String(hedef || '');
    if (altlar.length === 1) return altlar[0];
    const gSet = new Set(metinKelimeleri(girdi).map(x => x.toLowerCase()));
    let enIyi = altlar[0];
    let enYuksek = -1;
    for (const alt of altlar) {
      const kListe = metinKelimeleri(alt).map(x => x.toLowerCase());
      let ortak = 0;
      for (const w of kListe) if (gSet.has(w)) ortak++;
      const skor = ortak - Math.abs(kListe.length - gSet.size) * 0.25;
      if (skor > enYuksek) {
        enYuksek = skor;
        enIyi = alt;
      }
    }
    return enIyi;
  }

  function asciiKatla(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/ä/g, 'a')
      .replace(/ö/g, 'o')
      .replace(/ü/g, 'u')
      .replace(/ß/g, 'ss');
  }

  function ikiMetinFarkParcasi(girdi, dogru) {
    const gKelime = metinKelimeleri(girdi);
    const dKelime = metinKelimeleri(dogru);
    let bas = 0;
    while (bas < gKelime.length && bas < dKelime.length && gKelime[bas] === dKelime[bas]) bas++;
    let gSon = gKelime.length - 1;
    let dSon = dKelime.length - 1;
    while (gSon >= bas && dSon >= bas && gKelime[gSon] === dKelime[dSon]) {
      gSon--;
      dSon--;
    }
    const yanlisParca = gKelime.slice(bas, gSon + 1).join(' ') || String(girdi || '').trim();
    const dogruParca = dKelime.slice(bas, dSon + 1).join(' ') || String(dogru || '').trim();
    return { yanlisParca, dogruParca, bas, gKelime, dKelime };
  }

  function dativFiilBul(dKelime) {
    const kucukler = dKelime.map(x => x.toLowerCase());
    if (kucukler.includes('weh') && kucukler.some(w => ['tue', 'tust', 'tut', 'tun'].includes(w))) {
      return 'weh tun';
    }
    for (const f of DATIV_FIILLER) {
      if (kucukler.some(w => f.formlar.includes(w))) return f.lemma;
    }
    return null;
  }

  function artikelCiftimi(w) {
    return /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein|keine|keinen|keinem|keiner|mein|meine|meinen|meinem|meiner|dein|deine|deinen|deinem|deiner|sein|seine|seinen|seinem|seiner|ihr|ihre|ihren|ihrem|ihrer|unser|unsere|unseren|unserem|unserer|euer|eure|euren|eurem|eurer|dieser|diese|dieses|diesen|diesem|welcher|welche|welches|welchen|welchem)$/i.test(w);
  }

  function hataAcikla(girdi, hedef, kart = null, oge = null, secenek = {}) {
    const hamGirdiHam = typeof girdi === 'string' ? girdi.trim() : '';
    if (!hamGirdiHam || !hedef) return null;
    const tekBoslukTam = (oge?.tip === 'bosluk' && Array.isArray(oge.parcalar) && oge.parcalar.length === 3
      && typeof oge.parcalar[0] === 'string' && typeof oge.parcalar[2] === 'string'
      && metinKelimeleri(hamGirdiHam).length < metinKelimeleri(String(oge.cevap || hedef)).length - 1
      && (!oge.parcalar[0].trim() || !hamGirdiHam.toLowerCase().startsWith(oge.parcalar[0].trim().toLowerCase())))
      ? `${oge.parcalar[0]}${hamGirdiHam}${oge.parcalar[2]}`.replace(/\s+/g, ' ').trim()
      : hamGirdiHam;
    const hamGirdi = tekBoslukTam;
    const seciliHedef = enYakinHedefiSec(hamGirdi, hedef);
    if (!seciliHedef || hamGirdi === seciliHedef) return null;

    const esleme = kartKonuBul(kart, oge?.id);
    const konuInfo = esleme.konuId ? konuBilgisi(esleme.konuId) : null;
    const fark = ikiMetinFarkParcasi(hamGirdi, seciliHedef);
    const { gKelime, dKelime, bas } = fark;
    let sonuc = null;

    // 1. Dativ isteyen fiil kontrolü (örn. helfen + Dativ: meinen Bruder -> meinem Bruder)
    const dativFiil = dativFiilBul(dKelime);
    if (dativFiil) {
      const gKucuk = gKelime.map(x => x.toLowerCase());
      const dKucuk = dKelime.map(x => x.toLowerCase());
      const yanlisZamir = gKucuk.find((w, idx) => ['mich', 'dich', 'ihn', 'sie'].includes(w) && ['mir', 'dir', 'ihm', 'ihr', 'ihnen'].includes(dKucuk[idx]));
      const yanlisDet = gKucuk.findIndex((w, idx) => artikelCiftimi(w) && artikelCiftimi(dKucuk[idx] || '') && w !== dKucuk[idx]);
      if (yanlisDet >= 0) {
        const isimG = gKelime[yanlisDet + 1] ? ` ${gKelime[yanlisDet + 1]}` : '';
        const isimD = dKelime[yanlisDet + 1] ? ` ${dKelime[yanlisDet + 1]}` : '';
        const yanlisParca = `${gKelime[yanlisDet]}${isimG}`;
        const dogruParca = `${dKelime[yanlisDet]}${isimD}`;
        sonuc = {
          konuId: 'dativ',
          kalipAnahtar: `dativ_fiil:${dativFiil}`,
          genelEksikCikarilmaz: true,
          yanlisParca,
          dogruParca,
          kural: `${dativFiil} + Dativ`,
          neden: `${dativFiil} fiili doğrudan Dativ nesne alır; "${yanlisParca}" yerine "${dogruParca}" yazılmalı.`,
          baslik: `Dativ fiili (${dativFiil})`,
          kaynak: 'kural_analizi',
        };
      } else if (yanlisZamir) {
        const idx = gKucuk.indexOf(yanlisZamir);
        sonuc = {
          konuId: 'dativ',
          kalipAnahtar: `dativ_fiil:${dativFiil}`,
          genelEksikCikarilmaz: true,
          yanlisParca: gKelime[idx],
          dogruParca: dKelime[idx],
          kural: `${dativFiil} + Dativ`,
          neden: `${dativFiil} fiili Dativ zamir ister; "${gKelime[idx]}" yerine "${dKelime[idx]}" kullanılmalı.`,
          baslik: `Dativ fiili (${dativFiil})`,
          kaynak: 'kural_analizi',
        };
      }
    }

    // 2. Edat + hâl kontrolü (Dativ / Akkusativ / Wechselpräpositionen / Genitiv)
    if (!sonuc && bas >= 0) {
      for (let i = 0; i < dKelime.length; i++) {
        const edat = dKelime[i].toLowerCase();
        if (!DATIV_EDAT.has(edat) && !AKK_EDAT.has(edat) && !WECHSEL_EDAT.has(edat) && !GEN_EDAT.has(edat)) continue;
        const gAday = gKelime[i]?.toLowerCase() || '';
        const dSonraki = dKelime[i + 1] || '';
        const gSonraki = gKelime[i + 1] || '';
        if (gAday === edat && dSonraki && gSonraki && dSonraki.toLowerCase() !== gSonraki.toLowerCase()) {
          const yanlisParca = `${gKelime[i]} ${gSonraki}${gKelime[i + 2] ? ' ' + gKelime[i + 2] : ''}`;
          const dogruParca = `${dKelime[i]} ${dSonraki}${dKelime[i + 2] ? ' ' + dKelime[i + 2] : ''}`;
          const edatKonu = DATIV_EDAT.has(edat)
            ? 'dativ'
            : AKK_EDAT.has(edat)
              ? 'akkusativ'
              : WECHSEL_EDAT.has(edat)
                ? 'wechselpraposition'
                : 'genitiv';
          const halEtiketi = edatKonu === 'dativ' ? 'Dativ' : edatKonu === 'akkusativ' ? 'Akkusativ' : edatKonu === 'wechselpraposition' ? 'Wechselpräposition (konum Dativ / yön Akkusativ)' : 'Genitiv';
          sonuc = {
            konuId: edatKonu,
            kalipAnahtar: `edat:${edat}`,
            genelEksikCikarilmaz: false,
            yanlisParca,
            dogruParca,
            kural: `${dKelime[i]} + ${halEtiketi}`,
            neden: `"${dKelime[i]}" edatından sonra ${halEtiketi} kullanılır: "${yanlisParca}" yerine "${dogruParca}" olmalı.`,
            baslik: `Edat ve hâl (${dKelime[i]})`,
            kaynak: 'kural_analizi',
          };
          break;
        }
        if ((edat === 'im' && gAday === 'ins') || (edat === 'ins' && gAday === 'im') || (edat === 'am' && gAday === 'ans') || (edat === 'ans' && gAday === 'am')) {
          const yanlisParca = `${gKelime[i]}${gSonraki ? ' ' + gSonraki : ''}`;
          const dogruParca = `${dKelime[i]}${dSonraki ? ' ' + dSonraki : ''}`;
          sonuc = {
            konuId: 'wechselpraposition',
            kalipAnahtar: `edat:${edat}`,
            genelEksikCikarilmaz: false,
            yanlisParca,
            dogruParca,
            kural: 'Konum (Wo?) Dativ, yön (Wohin?) Akkusativ',
            neden: `Durum/yer için "${edat === 'im' ? 'im = in dem' : 'am = an dem'}" (Dativ), yön için "${edat === 'ins' ? 'ins = in das' : 'ans = an das'}" (Akkusativ) kullanılır: "${yanlisParca}" yerine "${dogruParca}".`,
            baslik: 'Wechselpräposition seçimi',
            kaynak: 'kural_analizi',
          };
          break;
        }
      }
    }

    // 3. Artikel / determiner uyumsuzluğu
    const artikelUyarisi = globalThis.calismaYardim?.artikelHatasiMi?.(hamGirdi, seciliHedef, globalThis.karsilastir) || false;
    if (!sonuc && (artikelUyarisi || (gKelime.length === dKelime.length && gKelime.some((w, i) => artikelCiftimi(w) && artikelCiftimi(dKelime[i]) && w.toLowerCase() !== dKelime[i].toLowerCase())))) {
      const idx = gKelime.findIndex((w, i) => artikelCiftimi(w) && artikelCiftimi(dKelime[i] || '') && w.toLowerCase() !== dKelime[i].toLowerCase());
      if (idx >= 0) {
        const isimG = gKelime[idx + 1] ? ` ${gKelime[idx + 1]}` : '';
        const isimD = dKelime[idx + 1] ? ` ${dKelime[idx + 1]}` : '';
        const yanlisParca = `${gKelime[idx]}${isimG}`;
        const dogruParca = `${dKelime[idx]}${isimD}`;
        const hedefKonu = esleme.konuId || 'artikel_cinsiyet';
        sonuc = {
          konuId: hedefKonu,
          kalipAnahtar: `artikel:${(dKelime[idx + 1] || dKelime[idx]).toLowerCase()}`,
          genelEksikCikarilmaz: true,
          yanlisParca,
          dogruParca,
          kural: konuInfo?.ad || konuInfo?.baslik || 'Artikel ve hâl uyumu',
          neden: `"${yanlisParca}" yerine doğru artikel/biçim "${dogruParca}" olmalı.`,
          baslik: 'Artikel / biçim farkı',
          kaynak: 'artikel_analizi',
        };
      }
    }

    // 4. Perfekt yardımcı fiili (haben / sein)
    if (!sonuc) {
      const gK = gKelime.map(x => x.toLowerCase());
      const dK = dKelime.map(x => x.toLowerCase());
      const yanlisIdx = gK.findIndex((w, i) => ((HABEN_CEKIM.has(w) && SEIN_CEKIM.has(dK[i] || '')) || (SEIN_CEKIM.has(w) && HABEN_CEKIM.has(dK[i] || ''))));
      if (yanlisIdx >= 0) {
        const seinGerekli = SEIN_CEKIM.has(dK[yanlisIdx]);
        sonuc = {
          konuId: seinGerekli ? 'perfekt_sein' : 'perfekt_haben',
          kalipAnahtar: 'perfekt:yardimci_fiil',
          genelEksikCikarilmaz: false,
          yanlisParca: gKelime[yanlisIdx],
          dogruParca: dKelime[yanlisIdx],
          kural: seinGerekli ? 'Perfekt: hareket/durum değişiminde sein' : 'Perfekt: geçişli/durum fiillerinde haben',
          neden: `Bu cümlede yardımcı fiil "${gKelime[yanlisIdx]}" değil "${dKelime[yanlisIdx]}" olmalı.${oge?.not ? ` (${oge.not})` : ''}`,
          baslik: 'Perfekt yardımcı fiili',
          kaynak: 'kural_analizi',
        };
      }
    }

    // 5. Fiil sırası (Yan cümlede fiil sonda / Ana cümlede V2)
    if (!sonuc && gKelime.length >= 3 && gKelime.length === dKelime.length) {
      const gSirali = [...gKelime].map(x => x.toLowerCase()).sort().join('|');
      const dSirali = [...dKelime].map(x => x.toLowerCase()).sort().join('|');
      if (gSirali === dSirali) {
        const yanBaglacVar = dKelime.some(w => YAN_CUMLE_BAGLAC.has(w.toLowerCase()));
        sonuc = {
          konuId: yanBaglacVar ? 'yan_cumle_temel' : 'temel_soz_dizimi',
          kalipAnahtar: yanBaglacVar ? 'sozdizimi:yan_cumle' : 'sozdizimi:v2',
          genelEksikCikarilmaz: false,
          yanlisParca: hamGirdi,
          dogruParca: seciliHedef,
          kural: yanBaglacVar ? 'Yan cümlede çekimli fiil sona gider' : 'Ana cümlede çekimli fiil 2. sıradadır (V2)',
          neden: yanBaglacVar
            ? `Tüm kelimeler doğru ancak yan cümlede çekimli fiil cümlenin sonuna gitmeli: "${seciliHedef}".`
            : `Tüm kelimeler doğru ancak ana cümlede çekimli fiil 2. öge olarak kalmalı: "${seciliHedef}".`,
          baslik: 'Söz dizimi (fiil konumu)',
          kaynak: 'kural_analizi',
        };
      }
    }

    // 6. Umlaut / ß / büyük harf yazımı
    if (!sonuc && asciiKatla(hamGirdi) === asciiKatla(seciliHedef)) {
      const sadeceBuyukKucuk = hamGirdi.toLowerCase() === seciliHedef.toLowerCase();
      sonuc = {
        konuId: esleme.konuId || null,
        kalipAnahtar: sadeceBuyukKucuk ? 'yazim:buyuk_harf' : 'yazim:umlaut',
        genelEksikCikarilmaz: true,
        yanlisParca: fark.yanlisParca,
        dogruParca: fark.dogruParca,
        kural: sadeceBuyukKucuk ? 'Almancada tüm isimler büyük harfle başlar' : 'Umlaut (ä/ö/ü) veya ß yazımı anlamı değiştirir',
        neden: sadeceBuyukKucuk
          ? `Büyük/küçük harf farkı var: "${fark.yanlisParca}" yerine "${fark.dogruParca}" yazılmalı.`
          : `Özel Almanca harf eksik/farklı: "${fark.yanlisParca}" yerine "${fark.dogruParca}" yazılmalı.`,
        baslik: sadeceBuyukKucuk ? 'Büyük/küçük harf' : 'Umlaut / ß yazımı',
        kaynak: 'yazim_analizi',
      };
    }

    // 7. Yedek: somut fark parçası + studyoMotor / ünite konu notu
    if (!sonuc) {
      const stSinif = globalThis.studyoMotor?.hataSiniflandir?.({ g: hamGirdi, ok: 'yanlis', i: oge?.id }, kart) || null;
      const altKonu = esleme.konuId || null;
      const notBilgi = oge?.not ? ` İpucu: ${oge.not}.` : '';
      sonuc = {
        konuId: altKonu,
        kalipAnahtar: stSinif ? `studyo:${stSinif}` : (altKonu ? `konu:${altKonu}` : 'genel:fark'),
        genelEksikCikarilmaz: Boolean(kart?.tur === 'kelime' || kart?.tur === 'kalip'),
        yanlisParca: fark.yanlisParca,
        dogruParca: fark.dogruParca,
        kural: konuInfo?.ad || konuInfo?.baslik || (kart?.baslik || 'Doğru biçim'),
        neden: `"${fark.yanlisParca}" yerine "${fark.dogruParca}" bekleniyordu.${notBilgi}`,
        baslik: konuInfo?.ad || konuInfo?.baslik || 'Biçim / kelime farkı',
        kaynak: stSinif ? 'studyo_yedek' : 'fark_analizi',
      };
    }

    if (secenek.duzeltilmisKonuId && typeof secenek.duzeltilmisKonuId === 'string') {
      sonuc.konuId = secenek.duzeltilmisKonuId;
      sonuc.duzeltildi = true;
    }

    // 6 açık hata türü sınıflandırması + cevap sızdırmayan 2. deneme koçluğu + karşılaştırmalı örnek
    const ka = String(sonuc.kalipAnahtar || '');
    const kucukHedef = String(seciliHedef || '').toLowerCase();
    const kucukBaslik = String(kart?.baslik || '').toLowerCase();
    const HATA_ETIKET = {
      artikel: 'Artikel',
      kasus: 'Hâl (Kasus)',
      kelime_sirasi: 'Kelime sırası',
      yazim: 'Yazım',
      umlaut: 'Umlaut / ß',
      anlam: 'Anlam / yapı',
    };
    let hataTuru = 'anlam';
    if (ka === 'yazim:umlaut') hataTuru = 'umlaut';
    else if (ka === 'yazim:buyuk_harf' || ka === 'studyo:yazim') hataTuru = 'yazim';
    else if (ka.startsWith('sozdizimi:') || ka === 'studyo:sira') hataTuru = 'kelime_sirasi';
    else if (ka.startsWith('dativ_fiil:') || ka.startsWith('edat:') || ka === 'studyo:edat' || ka === 'studyo:kasus') hataTuru = 'kasus';
    else if (ka.startsWith('artikel:') || ka === 'studyo:artikel') hataTuru = 'artikel';

    let ikinciDenemeIpucu = 'Beklenen yapıyı ve sözcük seçimini gözden geçir.';
    if (ka === 'perfekt:yardimci_fiil') ikinciDenemeIpucu = 'Bu fiilde yardımcı fiil haben mi, sein mı olmalı?';
    else if (hataTuru === 'kasus') ikinciDenemeIpucu = 'Edatın veya fiilin istediği hâle (Dativ / Akkusativ / Genitiv) dikkat et.';
    else if (hataTuru === 'artikel') ikinciDenemeIpucu = 'İsmin artikeline (der / die / das) yeniden bak.';
    else if (hataTuru === 'kelime_sirasi') ikinciDenemeIpucu = 'Sözcükler doğru; ana cümlede çekimli fiil 2. sırada, yan cümlede en sonda olmalı.';
    else if (hataTuru === 'umlaut') ikinciDenemeIpucu = 'Umlaut (ä, ö, ü) ve ß harflerini kontrol et.';
    else if (hataTuru === 'yazim') ikinciDenemeIpucu = 'İsimlerin büyük harfle başlamasına ve yazıma bak.';
    else if (/\b(nicht|kein|keine|keinen|keinem|keiner)\b/.test(kucukHedef) && /nicht|kein/.test(kucukBaslik)) {
      ikinciDenemeIpucu = 'Olumsuzlama: belirsiz/artikelsiz isim mi yoksa fiil/sıfat/belirli artikel mi?';
    } else if (/\b(weiß|weißt|wissen|kenne|kennst|kennen)\b/.test(kucukHedef)) {
      ikinciDenemeIpucu = 'Bir bilgi/olgu mu (yan cümle), yoksa bir kişi/yer/eser tanımak mı?';
    } else if (/\b(als|wenn|wann)\b/.test(kucukHedef) && /als|wenn|wann/.test(kucukBaslik)) {
      ikinciDenemeIpucu = 'Geçmişteki tek olay mı, tekrar/şart mı, yoksa soru kelimesi mi?';
    }

    let karsilastirma = null;
    if (sonuc.konuId === 'wechselpraposition' || /\b(im park|in den park|ins |in dem |am |ans )\b/.test(kucukHedef)) {
      karsilastirma = { sol: 'Ich laufe im Park. (Wo? Dativ)', sag: 'Ich laufe in den Park. (Wohin? Akkusativ)', not: 'Alan içi hareket = Dativ; yer değişimi = Akkusativ' };
    } else if (/\b(liegen|liegt|legen|legt|stehen|steht|stellen|stellt|gelegen|gelegt|gestanden|gestellt)\b/.test(kucukHedef) && /liegen|legen|stehen|stellen|duruş|koyuş/.test(kucukBaslik)) {
      karsilastirma = { sol: 'liegen / stehen (+ Dativ)', sag: 'legen / stellen (+ Akkusativ)', not: 'Duruş (Wo?) düzensiz; koyuş (Wohin?) düzenli' };
    } else if (/\b(nicht|kein|keine|keinen)\b/.test(kucukHedef) && /nicht|kein|olumsuz/.test(kucukBaslik)) {
      karsilastirma = { sol: 'Ich habe kein Auto. (isim)', sag: 'Ich kaufe das Auto nicht. (fiil / belirli)', not: 'ein/artikelsiz isim → kein; diğerleri → nicht' };
    } else if (/\b(weiß|weißt|wissen|kenne|kennst|kennen)\b/.test(kucukHedef) && /wissen|kennen/.test(kucukBaslik)) {
      karsilastirma = { sol: 'Ich weiß, dass … (bilgi / yan cümle)', sag: 'Ich kenne Berlin. (kişi / yer / eser)', not: 'wissen = olgu/bilgi; kennen = tanımak (+ Akk)' };
    } else if (/\b(als|wenn|wann)\b/.test(kucukHedef) && /als|wenn|wann/.test(kucukBaslik)) {
      karsilastirma = { sol: 'als (geçmiş tek olay)', sag: 'wenn (şart / tekrar) · wann? (soru)', not: 'als/wenn yan cümle kurar (fiil sonda)' };
    } else if (/\b(weil|denn|deshalb)\b/.test(kucukHedef) && /weil|denn|deshalb|neden/.test(kucukBaslik)) {
      karsilastirma = { sol: 'weil …, fiil sonda | denn + düz cümle', sag: 'deshalb + fiil + özne (devrik V2)', not: 'Üçü de neden-sonuç anlatır, fiil yeri farklıdır' };
    } else if (/\b(obwohl|trotzdem)\b/.test(kucukHedef) && /obwohl|trotzdem|zıtlık/.test(kucukBaslik)) {
      karsilastirma = { sol: 'obwohl + …, fiil sonda', sag: 'trotzdem + fiil + özne (devrik V2)', not: 'obwohl yan cümle; trotzdem bağlayıcı zarf' };
    } else if (/\b(um\b.*\bzu|damit)\b/.test(kucukHedef) && /um\s.*zu|damit|amaç/.test(kucukBaslik)) {
      karsilastirma = { sol: 'um … zu + Inf. (aynı özne)', sag: 'damit + …, fiil sonda (farklı özne)', not: 'Özne aynıysa um…zu; farklıysa damit' };
    } else if (ka === 'perfekt:yardimci_fiil' || sonuc.konuId === 'perfekt_sein' || sonuc.konuId === 'perfekt_haben') {
      karsilastirma = { sol: 'Ich habe gearbeitet. (eylem/nesne)', sag: 'Ich bin gefahren. (yer/durum değişimi)', not: 'Yer veya durum değişimi → sein; diğerleri → haben' };
    } else if (sonuc.konuId === 'dativ' || sonuc.konuId === 'akkusativ') {
      karsilastirma = { sol: 'Akkusativ: Wen/Was? (den / einen)', sag: 'Dativ: Wem? (dem / einem)', not: 'Eril isimde Akk -n, Dat -m alır' };
    }

    sonuc.hataTuru = hataTuru;
    sonuc.hataTuruEtiket = HATA_ETIKET[hataTuru] || 'Anlam / yapı';
    sonuc.ikinciDenemeIpucu = ikinciDenemeIpucu;
    sonuc.karsilastirma = karsilastirma;
    sonuc.aciklama = sonuc.neden;
    return sonuc;
  }

  function bosKova(id, etiket, ek = {}) {
    return {
      id,
      etiket,
      ...ek,
      yardimsiz: 0,
      yardimsizDogru: 0,
      yardimsizYakin: 0,
      yardimsizYanlis: 0,
      destekli: 0,
      cozumGosterimi: 0,
      ozDegerlendirme: 0,
      eleme: 0,
      yardimBilinmeyen: 0,
      tekrarDeneme: 0,
      tekrarDenemeDogru: 0,
      toplamIlkDeneme: 0,
      aktifSureMs: 0,
      aktifSureSayisi: 0,
      _ogeler: new Set(),
      _gunler: new Set(),
      _sonuclar: [],
      _kaliplar: new Map(),
      _konuOrijinal: null,
    };
  }

  function yardimKovasiBelirle(k) {
    const ok = k.ok || '';
    const y = k.y || '';
    if (y === 'eleme' || ok === 'biliyorum' || ok === 'oge_biliyorum') return 'eleme';
    if (y === 'oz' || ok === 'oz') return 'ozDegerlendirme';
    if (y === 'cozum' || ok === 'bos') return 'cozumGosterimi';
    if (y === 'ipucu' || y === 'tas') return 'destekli';
    if (y === 'yok') return 'yardimsiz';
    return 'yardimBilinmeyen';
  }

  function denemeBasariliMi(k) {
    const ok = k.ok || '';
    if (ok === 'dogru' || ok === 'evet') return { tam: true, yakin: false };
    if (ok === 'umlautEksik' || ok === 'yakin') return { tam: false, yakin: true };
    if (!ok && Number(k.r ?? k.q) >= 3) return { tam: true, yakin: false };
    return { tam: false, yakin: false };
  }

  function celiskiliKanitMi(sonuclar) {
    if (!Array.isArray(sonuclar) || sonuclar.length < 4) return false;
    for (let kuyrukUzunluk = Math.min(5, sonuclar.length - 1); kuyrukUzunluk >= 3; kuyrukUzunluk--) {
      const onde = sonuclar.slice(0, sonuclar.length - kuyrukUzunluk);
      const kuyruk = sonuclar.slice(sonuclar.length - kuyrukUzunluk);
      const ondeHata = onde.filter(v => !v).length;
      if (ondeHata < 1) continue;
      const kuyrukDogru = kuyruk.filter(Boolean).length;
      const kuyrukOran = kuyrukDogru / kuyruk.length;
      if (kuyrukOran >= 0.8) {
        const son3 = sonuclar.slice(-3);
        const son3Dogru = son3.filter(Boolean).length;
        if (son3Dogru / 3 >= 0.66) return true;
      }
    }
    return false;
  }

  function kovaSonuclandir(kova, bugun, yerelDurum) {
    const farkliOgeSayisi = kova._ogeler.size;
    const gunSayisi = kova._gunler.size;
    const yardimsiz = kova.yardimsiz;
    const oran = yardimsiz > 0 ? kova.yardimsizDogru / yardimsiz : null;
    const yeterli = yardimsiz >= KANIT_ESIK.minOrnek &&
      farkliOgeSayisi >= KANIT_ESIK.minFarkliOge &&
      gunSayisi >= KANIT_ESIK.minGun;

    // Dar hata baskısı: tüm/baskın hatalar tek bir genelEksikCikarilmaz=true kalıptan (1-2 öğe) geliyorsa genel zayıflık çıkarma
    let darKalip = null;
    if (kova.yardimsizYanlis > 0 && kova._kaliplar.size > 0) {
      let baskin = null;
      for (const kp of kova._kaliplar.values()) {
        if (!baskin || kp.sayi > baskin.sayi) baskin = kp;
      }
      if (baskin && baskin.genelEksikCikarilmaz && baskin.ogeler.size < 3 && baskin.sayi >= kova.yardimsizYanlis * 0.7) {
        darKalip = {
          kalipAnahtar: baskin.kalipAnahtar,
          kural: baskin.kural,
          neden: baskin.neden,
          sayi: baskin.sayi,
          ogeler: baskin.ogeler.size,
        };
      }
    }

    const celiskili = celiskiliKanitMi(kova._sonuclar);
    let durum = 'yetersiz_veri';
    let mesaj = 'Henüz yeterli veri yok';
    let genelEksik = false;

    if (!yeterli) {
      durum = 'yetersiz_veri';
      mesaj = 'Henüz yeterli veri yok';
    } else if (celiskili) {
      durum = 'toparlaniyor';
      mesaj = 'Önceki hatalara karşın son denemeler toparlanıyor; veri çelişkili';
    } else if (darKalip) {
      durum = 'dar_hata';
      mesaj = `Dar kalıp odaklı hata (${darKalip.kural}); konunun tamamında genel eksik kanıtlanmadı`;
    } else if (oran < 0.70) {
      durum = 'zayif';
      genelEksik = true;
      mesaj = 'Yardımsız ilk denemelerde destek gerekiyor';
    } else if (oran < 0.85) {
      durum = 'gelisiyor';
      mesaj = 'Gelişiyor';
    } else {
      durum = 'saglam';
      mesaj = 'Sağlam';
    }

    const atlandi = oneriAtlandiMi(`konu:${kova.id}`, bugun, 7, yerelDurum);
    return {
      id: kova.id,
      etiket: kova.etiket,
      seviye: kova.seviye || null,
      yardimsiz,
      yardimsizDogru: kova.yardimsizDogru,
      yardimsizYakin: kova.yardimsizYakin,
      yardimsizYanlis: kova.yardimsizYanlis,
      oran,
      yuzde: oran === null ? null : Math.round(oran * 100),
      destekli: kova.destekli,
      cozumGosterimi: kova.cozumGosterimi,
      ozDegerlendirme: kova.ozDegerlendirme,
      eleme: kova.eleme,
      yardimBilinmeyen: kova.yardimBilinmeyen,
      tekrarDeneme: kova.tekrarDeneme,
      tekrarDenemeDogru: kova.tekrarDenemeDogru,
      toplamIlkDeneme: kova.toplamIlkDeneme,
      farkliOgeSayisi,
      gunSayisi,
      yeterli,
      celiskili,
      genelEksik,
      darKalip,
      atlandi,
      durum,
      mesaj,
      aktifSureMs: kova.aktifSureMs,
    };
  }

  function kartHaritasiKur(kartlar, durum) {
    const map = new Map();
    if (kartlar instanceof Map) {
      for (const [k, v] of kartlar.entries()) if (v) map.set(k, v);
    } else if (Array.isArray(kartlar)) {
      for (const k of kartlar) if (k?.id) map.set(k.id, k);
    } else if (kartlar && typeof kartlar === 'object') {
      for (const [k, v] of Object.entries(kartlar)) if (v) map.set(k, v);
    }
    for (const k of durum?.sira || []) {
      if (k?.id && !map.has(k.id)) map.set(k.id, k);
    }
    return map;
  }

  function kartOgeleriniHazirla(kartHaritasi) {
    const ogeMap = new Map();
    for (const kart of kartHaritasi.values()) {
      for (const o of kart.ogeler || []) {
        if (o && o.id !== undefined && o.id !== null) {
          ogeMap.set(`${kart.id}#${o.id}`, o);
        }
      }
    }
    return ogeMap;
  }

  function tekPencereAnalizi({ normKayitlar, baslangicGun, bitisGun, kartHaritasi, ogeHaritasi, yerelDurum, bugun }) {
    const genel = bosKova('genel', 'Genel');
    const beceriler = {};
    for (const tur of BECERI_TURLERI) {
      beceriler[tur] = bosKova(tur, BECERI_ETIKET[tur] || tur);
    }
    const konular = {};
    for (const k of aktifHarita?.konular || []) {
      konular[k.id] = bosKova(k.id, k.ad || k.baslik || k.id, { seviye: k.seviye || null });
    }
    const konuAl = (konuId) => {
      if (!konuId) return null;
      if (!konular[konuId]) {
        const info = konuBilgisi(konuId);
        konular[konuId] = bosKova(konuId, info?.ad || info?.baslik || konuId, { seviye: info?.seviye || null });
      }
      return konular[konuId];
    };

    const ilkDenemeSet = new Set();
    const aktifGunSet = new Set();
    const darHataHarita = new Map();
    let toplamKayit = 0;
    let toplamAktifSureMs = 0;

    for (const k of normKayitlar) {
      if (k._gun < baslangicGun || k._gun > bitisGun) continue;
      toplamKayit++;
      aktifGunSet.add(k._gun);

      const kart = kartHaritasi.get(k.c) || null;
      const oge = ogeHaritasi.get(`${k.c}#${k._ogeId}`) || null;
      const beceriTur = kartBeceriTuru(kart, k);
      const beceriKova = beceriler[beceriTur] || (beceriler[beceriTur] = bosKova(beceriTur, BECERI_ETIKET[beceriTur] || beceriTur));

      const gunOgeAnahtar = `${k._gun}:${k.c}:${k._ogeId}`;
      const duzeltme = (k.id && yerelDurum.hataDuzeltmeler[k.id]) || yerelDurum.hataDuzeltmeler[gunOgeAnahtar] || null;
      const eslesme = kartKonuBul(kart, k._ogeId);
      const hedefKonuId = duzeltme?.konuId || eslesme.konuId || null;
      const konuKova = konuAl(hedefKonuId);

      const aktifMs = (k.ok !== 'biliyorum' && k.ok !== 'oge_biliyorum' && Number.isFinite(k.ms) && k.ms > 0)
        ? Math.min(k.ms, 90000)
        : 0;
      toplamAktifSureMs += aktifMs;

      // Aynı gün (gun, kart, oge) için ikinci ve sonraki denemeler ilk deneme oranını etkilemez
      if (ilkDenemeSet.has(gunOgeAnahtar)) {
        const basari = denemeBasariliMi(k);
        for (const kv of [genel, beceriKova, konuKova]) {
          if (!kv) continue;
          kv.tekrarDeneme++;
          if (basari.tam) kv.tekrarDenemeDogru++;
          kv.aktifSureMs += aktifMs;
          if (aktifMs > 0) kv.aktifSureSayisi++;
        }
        continue;
      }
      ilkDenemeSet.add(gunOgeAnahtar);

      const yKova = yardimKovasiBelirle(k);
      const basari = denemeBasariliMi(k);
      const ogeAnahtari = `${k.c}#${k._ogeId}`;
      let hataDetay = null;
      if (!basari.tam && typeof k.g === 'string' && k.g.trim() && oge?.cevap) {
        hataDetay = hataAcikla(k.g, oge.cevap, kart, oge, {
          duzeltilmisKonuId: duzeltme?.konuId || null,
        });
      }

      for (const kv of [genel, beceriKova, konuKova]) {
        if (!kv) continue;
        kv.toplamIlkDeneme++;
        kv[yKova]++;
        kv.aktifSureMs += aktifMs;
        if (aktifMs > 0) kv.aktifSureSayisi++;
        if (yKova === 'yardimsiz') {
          kv._ogeler.add(ogeAnahtari);
          kv._gunler.add(k._gun);
          kv._sonuclar.push(basari.tam);
          if (basari.tam) kv.yardimsizDogru++;
          else {
            if (basari.yakin) kv.yardimsizYakin++;
            else kv.yardimsizYanlis++;
            if (hataDetay && hataDetay.kalipAnahtar) {
              if (!kv._kaliplar.has(hataDetay.kalipAnahtar)) {
                kv._kaliplar.set(hataDetay.kalipAnahtar, {
                  kalipAnahtar: hataDetay.kalipAnahtar,
                  kural: hataDetay.kural,
                  neden: hataDetay.neden,
                  genelEksikCikarilmaz: Boolean(hataDetay.genelEksikCikarilmaz),
                  sayi: 0,
                  ogeler: new Set(),
                  konuId: hataDetay.konuId || hedefKonuId,
                });
              }
              const kp = kv._kaliplar.get(hataDetay.kalipAnahtar);
              kp.sayi++;
              kp.ogeler.add(ogeAnahtari);
            }
          }
        }
      }

      if (hataDetay && hataDetay.genelEksikCikarilmaz && yKova === 'yardimsiz' && !basari.tam) {
        const mevcut = darHataHarita.get(hataDetay.kalipAnahtar) || {
          kalipAnahtar: hataDetay.kalipAnahtar,
          konuId: hataDetay.konuId || hedefKonuId,
          kural: hataDetay.kural,
          neden: hataDetay.neden,
          sayi: 0,
          atlandi: oneriAtlandiMi(`kalip:${hataDetay.kalipAnahtar}`, bugun, 7, yerelDurum),
        };
        mevcut.sayi++;
        darHataHarita.set(hataDetay.kalipAnahtar, mevcut);
      }
    }

    const beceriSonuc = {};
    for (const [id, kv] of Object.entries(beceriler)) {
      beceriSonuc[id] = kovaSonuclandir(kv, bugun, yerelDurum);
    }
    const konuSonuc = {};
    const zayifKonular = [];
    const toparlananKonular = [];
    const yetersizKonular = [];
    const gucluKonular = [];
    const atlananKonular = [];

    for (const [id, kv] of Object.entries(konular)) {
      const r = kovaSonuclandir(kv, bugun, yerelDurum);
      konuSonuc[id] = r;
      if (r.atlandi && (r.durum === 'zayif' || r.durum === 'toparlaniyor')) {
        atlananKonular.push(r);
      } else if (r.durum === 'zayif') {
        zayifKonular.push(r);
      } else if (r.durum === 'toparlaniyor') {
        toparlananKonular.push(r);
      } else if (r.durum === 'saglam') {
        gucluKonular.push(r);
      } else if (r.yardimsiz > 0) {
        yetersizKonular.push(r);
      }
    }

    zayifKonular.sort((a, b) => (a.oran ?? 1) - (b.oran ?? 1) || b.yardimsiz - a.yardimsiz);
    toparlananKonular.sort((a, b) => (a.oran ?? 1) - (b.oran ?? 1));
    gucluKonular.sort((a, b) => (b.oran ?? 0) - (a.oran ?? 0));

    return {
      gun: bitisGun - baslangicGun + 1,
      baslangicGun,
      bitisGun,
      baslangicTarih: gunTarihiEtiketi(baslangicGun),
      bitisTarih: gunTarihiEtiketi(bitisGun),
      baslangicKisa: gunKisaEtiketi(baslangicGun),
      bitisKisa: gunKisaEtiketi(bitisGun),
      toplamKayit,
      aktifGunSayisi: aktifGunSet.size,
      aktifSureMs: toplamAktifSureMs,
      genel: kovaSonuclandir(genel, bugun, yerelDurum),
      beceriler: beceriSonuc,
      konular: konuSonuc,
      darHatalar: [...darHataHarita.values()].filter(x => !x.atlandi),
      ozet: {
        zayifKonular,
        toparlananKonular,
        yetersizKonular,
        gucluKonular,
        atlananKonular,
      },
    };
  }

  function profilOlustur({
    kayitlar = [],
    kartlar = null,
    durum = null,
    hikayeKayitlar = null,
    simdi = Date.now(),
    iptalIdler = null,
    yerelDurum = null,
    ozelPencere = null,
  } = {}) {
    const bugun = gunNoYerel(simdi) ?? gunNoYerel(Date.now());
    const aktifYerelDurum = yerelDurum ? yerelDurumTemizle(yerelDurum) : yerelDurumOku();
    const normKayitlar = kayitlariNormalizeEt(kayitlar, iptalIdler);
    const kartHaritasi = kartHaritasiKur(kartlar, durum);
    const ogeHaritasi = kartOgeleriniHazirla(kartHaritasi);

    const pencereler = {};
    for (const pGun of PENCERELER) {
      pencereler[pGun] = tekPencereAnalizi({
        normKayitlar,
        baslangicGun: bugun - (pGun - 1),
        bitisGun: bugun,
        kartHaritasi,
        ogeHaritasi,
        yerelDurum: aktifYerelDurum,
        bugun,
      });
    }

    let ozel = null;
    if (ozelPencere && Number.isFinite(ozelPencere.baslangicGun) && Number.isFinite(ozelPencere.bitisGun)) {
      ozel = tekPencereAnalizi({
        normKayitlar,
        baslangicGun: ozelPencere.baslangicGun,
        bitisGun: ozelPencere.bitisGun,
        kartHaritasi,
        ogeHaritasi,
        yerelDurum: aktifYerelDurum,
        bugun,
      });
    }

    const anaPencere = pencereler[30];
    const olayBaslangicGun = bugun - 29;
    const sonOlaylar = (aktifYerelDurum.beceriOlaylari || []).filter(o => o.gun >= olayBaslangicGun && o.gun <= bugun);
    const olayOzet = (turList) => {
      const filt = sonOlaylar.filter(o => turList.includes(o.beceri));
      return { toplam: filt.length, dogru: filt.filter(o => o.dogru).length };
    };
    const bStat = (id, etiket, kova, ekstraOlay = null) => {
      const kartTop = kova?.yardimsiz || 0;
      const kartDogru = kova?.yardimsizDogru || 0;
      const olayTop = ekstraOlay?.toplam || 0;
      const olayDogru = ekstraOlay?.dogru || 0;
      const ornek = kartTop + olayTop;
      const dogru = kartDogru + olayDogru;
      return {
        id,
        etiket,
        ornekSayisi: ornek,
        dogruSayisi: dogru,
        yuzde: ornek > 0 ? Math.round((dogru / ornek) * 100) : null,
        yeterli: ornek >= 5,
      };
    };
    const uretimKova = {
      yardimsiz: (anaPencere.beceriler?.hatirlama?.yardimsiz || 0) + (anaPencere.beceriler?.yazili_uretim?.yardimsiz || 0),
      yardimsizDogru: (anaPencere.beceriler?.hatirlama?.yardimsizDogru || 0) + (anaPencere.beceriler?.yazili_uretim?.yardimsizDogru || 0),
    };
    const ipucuOlay = olayOzet(['ipucuyla_basari']);
    const kartDestekli = anaPencere.genel?.destekli || 0;
    const kartYardimsiz = anaPencere.genel?.yardimsiz || 0;
    const ipucuToplam = kartDestekli + ipucuOlay.toplam;
    const denemePayda = kartYardimsiz + ipucuToplam;
    const ipucuBagimliligiOrani = denemePayda > 0 ? Math.round((ipucuToplam / denemePayda) * 100) / 100 : null;
    const altiBeceri = {
      tanima: bStat('tanima', 'Tanıma ve Anlama', anaPencere.beceriler?.tanima, olayOzet(['tanima'])),
      bagimsizUretim: bStat('bagimsiz_uretim', 'Bağımsız Üretim', uretimKova, olayOzet(['bagimsiz_uretim', 'kontrol'])),
      ipucuylaBasari: {
        id: 'ipucuyla_basari',
        etiket: 'İpucu / Taş Destekli',
        ornekSayisi: ipucuToplam,
        dogruSayisi: ipucuOlay.dogru,
        yuzde: ipucuBagimliligiOrani !== null ? Math.round(ipucuBagimliligiOrani * 100) : null,
        yeterli: denemePayda >= 10,
      },
      dinleme: bStat('dinleme', 'Dinleme ve Dikte', anaPencere.beceriler?.dinleme, olayOzet(['dinleme'])),
      konusma: bStat('konusma', 'Konuşma', anaPencere.beceriler?.konusma_oz, olayOzet(['konusma'])),
      aktarim: bStat('aktarim', 'Yeni Bağlama Aktarım', anaPencere.beceriler?.aktarim, olayOzet(['aktarim', 'kontrol'])),
      ipucuBagimliligiOrani,
      ipucuBagimliligiUyari: Boolean(ipucuBagimliligiOrani !== null && denemePayda >= 10 && ipucuBagimliligiOrani > 0.35),
    };
    return {
      surum: 1,
      olusturulma: new Date(simdi).toISOString(),
      bugun,
      esik: { ...KANIT_ESIK },
      hikayeSayisi: Array.isArray(hikayeKayitlar) ? hikayeKayitlar.length : 0,
      pencereler,
      ozel,
      genel: anaPencere.genel,
      altiBeceri,
      zayifKonular: anaPencere.ozet.zayifKonular,
      toparlananKonular: anaPencere.ozet.toparlananKonular,
      darHatalar: anaPencere.darHatalar,
      gucluKonular: anaPencere.ozet.gucluKonular,
      yeterliVeriVarMi: anaPencere.genel.yeterli,
      durumMesaji: anaPencere.genel.yeterli ? anaPencere.genel.mesaj : 'Henüz yeterli veri yok',
    };
  }

  function beceriOlayiKaydet({ beceri, dogru = false, yardimsiz = true, destekli = false, uniteId = null, konuId = null, simdi = Date.now(), depo = null } = {}) {
    if (!GECERLI_BECERI_OLAYLARI.has(beceri)) return null;
    const durum = yerelDurumOku(depo);
    const zaman = Number.isFinite(Number(simdi)) ? Math.floor(Number(simdi)) : Date.now();
    const gun = gunNoYerel(zaman) ?? gunNoYerel(Date.now());
    const olay = beceriOlayiTemizle({ t: zaman, gun, beceri, dogru, yardimsiz, destekli, uniteId, konuId });
    if (!olay) return null;
    durum.beceriOlaylari = [...(durum.beceriOlaylari || []), olay].slice(-400);
    return yerelDurumYaz(durum, depo);
  }

  /* =====================================================================
     Aşama 3: Ön koşula dayalı kısa destek (ayırt etme + İlk adım + 2–5 soru)
     ===================================================================== */
  function htmlDuzMetin(html) {
    return String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n\s+/g, '\n')
      .replace(/\n{2,}/g, '\n')
      .trim();
  }

  function cevapKarsilastir(girdi, beklenen) {
    const ham = typeof girdi === 'string' ? girdi.trim() : '';
    if (!ham) return { dogru: false, yakin: false, kod: 'bos' };
    const temizle = (s) => String(s || '')
      .replace(/[.,!?;:"„“‚‘]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const gTemiz = temizle(ham);
    const altlar = (Array.isArray(beklenen) ? beklenen : String(beklenen || '').split('|')).map(x => x.trim()).filter(Boolean);
    const adaylar = [];
    for (const alt of altlar) {
      adaylar.push(temizle(alt.replace(/\(([^)]+)\)/g, '$1')));
      adaylar.push(temizle(alt.replace(/\([^)]*\)/g, '')));
    }
    const tekilAday = [...new Set(adaylar.filter(Boolean))];
    for (const a of tekilAday) {
      if (gTemiz.toLowerCase() === a.toLowerCase()) {
        return { dogru: true, yakin: false, kod: 'dogru' };
      }
    }
    for (const a of tekilAday) {
      if (asciiKatla(gTemiz) === asciiKatla(a)) {
        return { dogru: false, yakin: true, kod: 'umlautEksik' };
      }
    }
    return { dogru: false, yakin: false, kod: 'yanlis' };
  }

  function erkenKarsilasmaKontrol({ konuId, uniteId, D = null }) {
    if (!uniteId || !konuId) return null;
    const kayitlar = erkenKarsilasmaBilgisi(uniteId);
    for (const e of kayitlar) {
      if (e.konuId === konuId && e.asilUniteId !== uniteId) return e;
    }
    const u = (D?.uniteler || []).find(x => x.id === uniteId);
    if (u?.onBilgi && kayitlar.length > 0 && kayitlar.some(e => e.konuId === konuId)) {
      return kayitlar.find(e => e.konuId === konuId);
    }
    return null;
  }

  function onKosulKontroluGerekliMi({
    konuId = null,
    uniteId = null,
    kart = null,
    oge = null,
    profil = null,
    harita = aktifHarita,
    D = null,
    tekrarlayanHata = false,
    yerelDurum = null,
  } = {}) {
    const esleme = (!konuId && kart) ? kartKonuBul(kart, oge?.id, harita) : { konuId };
    const hedefKonuId = konuId || esleme.konuId || null;
    const gercekUniteId = uniteId || kart?.unite?.id || null;
    if (!hedefKonuId) {
      return {
        gerekli: false,
        erkenKarsilasma: false,
        hedefKonuId: null,
        onKosulKonuId: null,
        ayirtEtmeGerekli: false,
        uniteSirasiTekBasinaKanitDegil: true,
        neden: 'Konu eşlemesi bulunamadı.',
      };
    }

    const erken = erkenKarsilasmaKontrol({ konuId: hedefKonuId, uniteId: gercekUniteId, D });
    if (erken) {
      return {
        gerekli: false,
        erkenKarsilasma: true,
        erkenNot: erken.not || '',
        asilUniteId: erken.asilUniteId || null,
        hedefKonuId,
        onKosulKonuId: null,
        ayirtEtmeGerekli: false,
        uniteSirasiTekBasinaKanitDegil: true,
        neden: erken.not || 'Bu yapı henüz ön izleme düzeyinde; asıl ünitesinde öğretilecek.',
      };
    }

    const aktifYerel = yerelDurum || yerelDurumOku();
    const bugun = profil?.bugun ?? gunNoYerel();
    if (oneriAtlandiMi(`destek:${hedefKonuId}`, bugun, 7, aktifYerel) ||
      oneriAtlandiMi(`konu:${hedefKonuId}`, bugun, 7, aktifYerel)) {
      return {
        gerekli: false,
        atlandi: true,
        erkenKarsilasma: false,
        hedefKonuId,
        onKosulKonuId: null,
        ayirtEtmeGerekli: false,
        uniteSirasiTekBasinaKanitDegil: true,
        neden: 'Kullanıcı bu konu desteğini atladı.',
      };
    }

    const konuHaritasi = profil?.pencereler?.[30]?.konular || profil?.konular || {};
    const hedefStat = konuHaritasi[hedefKonuId] || null;
    const sinyalVar = Boolean(
      tekrarlayanHata ||
      hedefStat?.durum === 'zayif' ||
      hedefStat?.durum === 'dar_hata' ||
      (hedefStat && hedefStat.yardimsizYanlis >= 2)
    );
    if (!sinyalVar) {
      return {
        gerekli: false,
        erkenKarsilasma: false,
        hedefKonuId,
        onKosulKonuId: null,
        ayirtEtmeGerekli: false,
        uniteSirasiTekBasinaKanitDegil: true,
        neden: 'Tekrarlayan hata veya yetersizlik kanıtı yok.',
      };
    }

    const info = konuHarita.get(hedefKonuId) || (harita?.konular || []).find(x => x.id === hedefKonuId) || null;
    const onKosullar = Array.isArray(info?.onKosullar) ? info.onKosullar : [];
    let secilenOnKosul = null;
    let enDusukSkor = Infinity;
    for (const pId of onKosullar) {
      const pStat = konuHaritasi[pId] || null;
      // Ön koşul sağlam ve yeterli kanıtlıysa geri dönmeye gerek yok
      if (pStat?.yeterli && pStat?.durum === 'saglam') continue;
      const skor = pStat?.oran !== null && pStat?.oran !== undefined ? pStat.oran : 0.5;
      if (skor < enDusukSkor) {
        enDusukSkor = skor;
        secilenOnKosul = pId;
      }
    }

    return {
      gerekli: true,
      erkenKarsilasma: false,
      hedefKonuId,
      onKosulKonuId: secilenOnKosul,
      ayirtEtmeGerekli: Boolean(secilenOnKosul),
      ilkAdimUnite: info?.ilkAdimUnite || null,
      uniteSirasiTekBasinaKanitDegil: true,
      neden: secilenOnKosul
        ? `Ön koşul (${konuBilgisi(secilenOnKosul)?.ad || secilenOnKosul}) ile ayırt etme önerilir.`
        : `Hedef konu (${info?.ad || hedefKonuId}) için kısa destek önerilir.`,
    };
  }

  function ayirtEtmeSorusuSec({
    hedefKonuId,
    onKosulKonuId,
    D,
    harita = aktifHarita,
    haricKey = null,
  } = {}) {
    const kaynakKonu = onKosulKonuId || hedefKonuId;
    if (!kaynakKonu || !D) return null;
    const adaylar = konuIcinOgeler(kaynakKonu, D, { pasifDahil: false })
      .filter(({ kart, oge }) => {
        if (!oge || !oge.soru || !oge.cevap) return false;
        const k = `${kart.id}#${oge.id}`;
        if (haricKey && k === haricKey) return false;
        return true;
      });
    if (!adaylar.length) return null;

    adaylar.sort((a, b) => {
      const aSkor = (a.oge.soru.length + a.oge.cevap.length) + (a.oge.cevap.includes('|') ? 40 : 0);
      const bSkor = (b.oge.soru.length + b.oge.cevap.length) + (b.oge.cevap.includes('|') ? 40 : 0);
      return aSkor - bSkor;
    });
    const secilen = adaylar[0];
    return {
      tip: 'ayirt_etme',
      konuId: kaynakKonu,
      hedefKonuId,
      kart: secilen.kart,
      oge: secilen.oge,
      anahtar: `${secilen.kart.id}#${secilen.oge.id}`,
      soruMetni: secilen.oge.soru,
      beklenen: secilen.oge.cevap,
    };
  }

  function ilkAdimOrnegiBul(konuId, D, harita = aktifHarita) {
    const info = konuHarita.get(konuId) || (harita?.konular || []).find(x => x.id === konuId) || null;
    const uniteId = info?.ilkAdimUnite || null;
    const u = (D?.uniteler || []).find(x => x.id === uniteId) || null;
    const pasifSet = new Set(D?.ayar?.pasif || []);
    let metin = '';
    if (u?.ilkAdim) {
      if (typeof u.ilkAdim === 'string') {
        metin = htmlDuzMetin(u.ilkAdim);
      } else if (typeof u.ilkAdim === 'object') {
        const parcalar = [u.ilkAdim.baslik, u.ilkAdim.hedef, u.ilkAdim.kural, u.ilkAdim.ornek, u.ilkAdim.anlam, u.ilkAdim.ceviri, u.ilkAdim.aciklama]
          .filter(Boolean)
          .map(x => htmlDuzMetin(x));
        metin = parcalar.join(' — ');
      }
    }
    if (!metin && info) {
      metin = `${info.ad}: ${info.aciklama || ''}`.trim();
    }
    return {
      konuId,
      konuAd: info?.ad || konuId,
      uniteId,
      uniteBaslik: u?.baslik || uniteId || '',
      metin,
      kaynakPasif: Boolean(uniteId && pasifSet.has(uniteId)),
      pasifAktiflestirilmedi: true,
    };
  }

  function kisaDestekPlaniHazirla({
    hedefKonuId,
    onKosulKonuId = null,
    ayirtEtmeDogruMu = true,
    D,
    harita = aktifHarita,
    asilGorev = null,
    adet = 3,
    haricOgeler = null,
  } = {}) {
    const secilenKonuId = (!ayirtEtmeDogruMu && onKosulKonuId) ? onKosulKonuId : hedefKonuId;
    const hedefAdet = Math.min(5, Math.max(2, Number(adet) || 3));
    const haricSet = new Set(haricOgeler || []);
    if (asilGorev?.kart?.id && asilGorev?.oge?.id !== undefined && asilGorev?.oge?.id !== null) {
      haricSet.add(`${asilGorev.kart.id}#${asilGorev.oge.id}`);
    }

    const adaylar = konuIcinOgeler(secilenKonuId, D, { pasifDahil: false })
      .filter(({ kart, oge }) => oge?.soru && oge?.cevap && !haricSet.has(`${kart.id}#${oge.id}`)
        // "Bu soruyu biliyorum" ile havuzdan çıkarılan soru ek pratikte de gelmez.
        && !D?.ogeBilinen?.get?.(kart.id)?.has?.(oge.id) && !D?.durum?.get?.(kart.id)?.kapali);

    // Farklı kural havuzlarından çeşitlilik sağlayarak en çok hedefAdet (2-5) seç
    const havuzGruplari = new Map();
    for (const a of adaylar) {
      if (!havuzGruplari.has(a.kart.id)) havuzGruplari.set(a.kart.id, []);
      havuzGruplari.get(a.kart.id).push(a);
    }
    const secilenler = [];
    const gorulen = new Set();
    let tur = 0;
    while (secilenler.length < hedefAdet) {
      let eklendi = false;
      for (const liste of havuzGruplari.values()) {
        if (tur < liste.length && secilenler.length < hedefAdet) {
          const item = liste[tur];
          const k = `${item.kart.id}#${item.oge.id}`;
          if (!gorulen.has(k)) {
            gorulen.add(k);
            secilenler.push({
              kart: item.kart,
              oge: item.oge,
              konuId: secilenKonuId,
              ekPratik: true,
              fsrsKayitYok: true,
            });
            eklendi = true;
          }
        }
      }
      if (!eklendi) break;
      tur++;
    }

    const ilkAdim = ilkAdimOrnegiBul(secilenKonuId, D, harita);
    return {
      surum: 1,
      tur: 'kisa_destek',
      ekPratik: true,
      fsrsKayitYok: true,
      pasifAktiflestirilmedi: true,
      kilitlemez: true,
      hedefKonuId,
      onKosulKonuId,
      secilenKonuId,
      dal: secilenKonuId === onKosulKonuId && onKosulKonuId ? 'on_kosul' : 'hedef',
      ilkAdim,
      sorular: secilenler,
      soruSayisi: secilenler.length,
      asilGorev,
      mesaj: secilenler.length
        ? `${ilkAdim.konuAd} için ${secilenler.length} kısa soru hazırlandı.`
        : 'Aktif ünitelerde bu konu için ek soru kalmadı; doğrudan asıl göreve devam edebilirsin.',
    };
  }

  function destekSonucuKaydet(sonuc, secenek = {}) {
    if (!sonuc || !sonuc.hedefKonuId) return null;
    const durum = yerelDurumOku(secenek.depo);
    const gun = Number.isFinite(Number(sonuc.gun)) ? Number(sonuc.gun) : gunNoYerel(secenek.simdi ?? Date.now());
    durum.destekGecmisi.push({
      gun,
      hedefKonuId: String(sonuc.hedefKonuId),
      temelKonuId: sonuc.temelKonuId ? String(sonuc.temelKonuId) : null,
      secilenKonuId: sonuc.secilenKonuId ? String(sonuc.secilenKonuId) : String(sonuc.hedefKonuId),
      dogru: Number(sonuc.dogru) || 0,
      toplam: Number(sonuc.toplam) || 0,
    });
    return yerelDurumYaz(durum, secenek.depo);
  }

  function ikinciDenemeIpucuBul(girdi, hedef, kart = null, oge = null) {
    return hataAcikla(girdi, hedef, kart, oge)?.ikinciDenemeIpucu || null;
  }

  return {
    BECERI_TURLERI,
    BECERI_ETIKET,
    YEREL_DURUM_ANAHTAR,
    KANIT_ESIK,
    PENCERELER,
    DATIV_FIILLER,
    DATIV_EDAT,
    AKK_EDAT,
    WECHSEL_EDAT,
    GEN_EDAT,
    dativFiilBul,
    haritaYukle,
    haritaHazirla,
    haritaAl,
    konuBilgisi,
    erkenKarsilasmaBilgisi,
    kartBeceriTuru,
    kartKonuBul,
    eslesmeyenleriBul,
    haritaDogrula,
    konuIcinOgeler,
    gunNoYerel,
    gunTarihiEtiketi,
    gunKisaEtiketi,
    yerelDurumOku,
    yerelDurumYaz,
    studyoYapilanlar,
    studyoYapildiYaz,
    yerelDurumTemizle,
    yerelDurumBirlestir,
    yerelDurumGeriYukle,
    kayitOgeDegeri,
    kayitlariNormalizeEt,
    hataSinifDuzelt,
    oneriAtla,
    oneriAtlandiMi,
    hataAcikla,
    ikinciDenemeIpucuBul,
    profilOlustur,
    beceriOlayiKaydet,
    cevapKarsilastir,
    onKosulKontroluGerekliMi,
    ayirtEtmeSorusuSec,
    ilkAdimOrnegiBul,
    kisaDestekPlaniHazirla,
    destekSonucuKaydet,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.beceriMotoru;
}
