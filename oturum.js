// ------------------------------------------------------------ çalışma oturumu
const TUR_GORULDU_ANAHTAR = 'almanca-tur-goruldu';
function turGorulduOku(kartId) {
  try {
    const tum = JSON.parse(localStorage.getItem(TUR_GORULDU_ANAHTAR) || '{}');
    return new Set(tum && Array.isArray(tum[kartId]) ? tum[kartId] : []);
  } catch { return new Set(); }
}
function turGorulduEkle(kartId, ogeIdler) {
  if (!kartId || !ogeIdler?.length) return;
  try {
    const tum = JSON.parse(localStorage.getItem(TUR_GORULDU_ANAHTAR) || '{}') || {};
    const mevcut = new Set(Array.isArray(tum[kartId]) ? tum[kartId] : []);
    for (const id of ogeIdler) if (id) mevcut.add(id);
    tum[kartId] = [...mevcut];
    localStorage.setItem(TUR_GORULDU_ANAHTAR, JSON.stringify(tum));
  } catch {}
}
function tamCumleMi(oge) {
  const ilk = (oge?.cevaplar?.[0] ?? oge?.cevap ?? '').trim();
  return oge?.tip === 'cift' && /[.!?]$/.test(ilk) && ilk.split(/\s+/).length >= 3;
}

function oturumBaslat(sureli = false) {
  const vade = vadesiGelenler();
  const yeni = yeniler(yeniKalan());
  const kuyruk = [];
  let y = 0;
  for (let i = 0; i < vade.length; i++) { kuyruk.push(vade[i]); if ((i + 1) % 4 === 0 && y < yeni.length) kuyruk.push(yeni[y++]); }
  while (y < yeni.length) kuyruk.push(yeni[y++]);
  if (!kuyruk.length) return anaEkran();
  sonBitenOturum = null;
  const basla = Date.now();
  D.oturum = { kuyruk, toplam: kuyruk.length, yapilan: 0, basla, bitis: sureli ? basla + 10 * DK : null,
    ilkCevaplar: new Map(), sonOge: {}, aktif: null, tanitildi: new Set(), secilen: null };
  ekranGoster('calis');
}

function donusOturumuBaslat() {
  const ara = araDurumuAnaliz(D.kayitlar, vadesiGelenler(), D.durum);
  const kuyruk = ara.siraliVade.slice(0, ara.hedefAdet);
  if (!kuyruk.length) return anaEkran();
  sonBitenOturum = null;
  D.oturum = { kuyruk, toplam: kuyruk.length, yapilan: 0, basla: Date.now(), bitis: null,
    ilkCevaplar: new Map(), sonOge: {}, aktif: null, tanitildi: new Set(), secilen: null, donusOturumu: true, seriDogru: 0 };
  ekranGoster('calis');
}

function hizliIsinmaBaslat(adet = 10) {
  const vade = vadesiGelenler();
  const yeni = yeniler(yeniKalan());
  const kuyruk = [];
  let y = 0;
  for (let i = 0; i < vade.length && kuyruk.length < adet; i++) {
    kuyruk.push(vade[i]);
    if ((i + 1) % 4 === 0 && y < yeni.length && kuyruk.length < adet) kuyruk.push(yeni[y++]);
  }
  while (y < yeni.length && kuyruk.length < adet) kuyruk.push(yeni[y++]);
  if (!kuyruk.length) return anaEkran();
  sonBitenOturum = null;
  D.oturum = { kuyruk, toplam: kuyruk.length, yapilan: 0, basla: Date.now(), bitis: null,
    ilkCevaplar: new Map(), sonOge: {}, aktif: null, tanitildi: new Set(), secilen: null, isinmaOturumu: true, seriDogru: 0 };
  ekranGoster('calis');
}

function dikteOturumuBaslat() {
  if (sessizModMu()) sessizModAyarla(false, { sessizBildirim: true, oturumFiltrele: false, yenidenCiz: false });
  const d = bekleyenDikteler();
  const kuyruk = d.liste.length ? d.liste : yeniler(10, { sadeceDikte: true });
  if (!kuyruk.length) { toast('Bekleyen dikte kartı yok.'); return anaEkran(); }
  sonBitenOturum = null;
  D.oturum = { kuyruk, toplam: kuyruk.length, yapilan: 0, basla: Date.now(), bitis: null,
    ilkCevaplar: new Map(), sonOge: {}, aktif: null, tanitildi: new Set(), secilen: null, dikteOturumu: true };
  ekranGoster('calis');
}

function planliGeriAlAnlikAl(o) {
  return {
    kuyruk: [...o.kuyruk],
    planAdimlar: Array.isArray(o.planAdimlar) ? o.planAdimlar.map(ad => ({ ...ad })) : null,
    toplam: o.toplam,
    yapilan: o.yapilan,
    ilkCevaplar: new Map(o.ilkCevaplar),
    sonOge: { ...o.sonOge },
    yardimsizIlkDogru: o.yardimsizIlkDogru || 0,
    yardimsizIlkToplam: o.yardimsizIlkToplam || 0,
    gorulenIlkOge: o.gorulenIlkOge ? new Set(o.gorulenIlkOge) : new Set(),
    tanitildi: o.tanitildi ? new Set(o.tanitildi) : new Set(),
  };
}

function oturumAdimCikar(o, hedefKart, { ilkOnce = false, tumunu = false } = {}) {
  if (!o || !hedefKart) return 0;
  let cikarilan = 0;
  const esles = adim => adim && (adim.kart === hedefKart || (adim.kart?.id && adim.kart.id === hedefKart.id));
  if (ilkOnce && !tumunu && o.kuyruk[0] === hedefKart) {
    o.kuyruk.shift();
    if (Array.isArray(o.planAdimlar) && o.planAdimlar.length) {
      if (esles(o.planAdimlar[0])) o.planAdimlar.shift();
      else {
        const pIdx = o.planAdimlar.findIndex(esles);
        if (pIdx >= 0) o.planAdimlar.splice(pIdx, 1);
      }
    }
    return 1;
  }
  for (let idx = o.kuyruk.length - 1; idx >= 0; idx--) {
    if (o.kuyruk[idx] === hedefKart || (o.kuyruk[idx]?.id && o.kuyruk[idx].id === hedefKart.id)) {
      o.kuyruk.splice(idx, 1);
      if (Array.isArray(o.planAdimlar) && idx < o.planAdimlar.length && esles(o.planAdimlar[idx])) {
        o.planAdimlar.splice(idx, 1);
      } else if (Array.isArray(o.planAdimlar)) {
        const pIdx = o.planAdimlar.findIndex(esles);
        if (pIdx >= 0) o.planAdimlar.splice(pIdx, 1);
      }
      cikarilan++;
      if (!tumunu) break;
    }
  }
  return cikarilan;
}

function oturumAdimTasi(o, kaynakIdx, hedefIdx) {
  if (!o || !Array.isArray(o.kuyruk) || kaynakIdx < 0 || kaynakIdx >= o.kuyruk.length) return;
  const [kart] = o.kuyruk.splice(kaynakIdx, 1);
  const yeniIdx = Math.max(0, Math.min(o.kuyruk.length, hedefIdx));
  o.kuyruk.splice(yeniIdx, 0, kart);
  if (Array.isArray(o.planAdimlar) && kaynakIdx < o.planAdimlar.length) {
    const [adim] = o.planAdimlar.splice(kaynakIdx, 1);
    const pIdx = Math.max(0, Math.min(o.planAdimlar.length, hedefIdx));
    o.planAdimlar.splice(pIdx, 0, adim);
  }
  if (o.planli) yarimOturumKaydet(o);
}

function oturumAdimFiltrele(o, kosulFn) {
  if (!o || !Array.isArray(o.kuyruk)) return 0;
  const once = o.kuyruk.length;
  const yeniKuyruk = [];
  const yeniAdimlar = Array.isArray(o.planAdimlar) ? [] : null;
  for (let i = 0; i < o.kuyruk.length; i++) {
    const k = o.kuyruk[i];
    if (kosulFn(k, i)) {
      yeniKuyruk.push(k);
      if (yeniAdimlar && i < o.planAdimlar.length) yeniAdimlar.push(o.planAdimlar[i]);
    }
  }
  o.kuyruk = yeniKuyruk;
  if (yeniAdimlar) o.planAdimlar = yeniAdimlar;
  o.toplam = o.yapilan + o.kuyruk.length;
  if (o.planli) yarimOturumKaydet(o);
  return once - o.kuyruk.length;
}

function dikteyiErtele() {
  const o = D.oturum;
  if (!o || o.pratik || o.yoklama) return;
  sesDurdur();
  const ertelenen = oturumAdimFiltrele(o, k => k?.tur !== 'dikte');
  o.secilen = null;
  sessizModAyarla(true, { sessizBildirim: true, oturumFiltrele: false, yenidenCiz: false });
  toast(ertelenen > 1 ? `${ertelenen} dikte kartı ertelendi · Sessiz mod açıldı` : 'Dikte kartı ertelendi · Sessiz mod açıldı');
  if (!o.kuyruk.length && !o.yapilan) { D.oturum = null; return ekranGoster('ana'); }
  kartGoster();
}

function kalanOgeler(kart, ham = false) {
  const elenen = D.ogeBilinen.get(kart?.id);
  const ogeler = kart?.ogeler || [];
  if (!elenen?.size) return ogeler;
  const kalan = ogeler.filter(o => !elenen.has(o.id));
  return ham || kalan.length ? kalan : ogeler;
}

function ogeSec(kart) {
  const havuz = kalanOgeler(kart);
  if (havuz.length <= 1 || !D.durum.has(kart.id)) return havuz[0] || kart.ogeler[0];
  const st = D.durum.get(kart.id), son = st?.ogeSon || {}, puan = st?.ogePuan || {};
  const onceki = D.oturum?.sonOge?.[kart.id];
  // Havuz ≥ 3 ise oturumda ve son tekrarda sorulan aday dışı; küçük havuzda yalnız oturum dışlaması.
  const filtreli = havuz.filter(o => o.id !== onceki && (havuz.length < 3 || o.id !== st?.sonOgeId));
  const aday = filtreli.length ? filtreli : havuz;
  const gorulen = turGorulduOku(kart.id);
  const zayif = o => (puan[o.id] <= 2 ? 0 : 1);
  const turSira = o => (gorulen.has(o.id) ? 1 : 0);
  const uretimSira = o => (tamCumleMi(o) ? 0 : 1);
  const karma = o => fnv(`${kart.id}:${o.id}:${st?.tekrar || 0}`);
  return aday.slice().sort((a, b) =>
    zayif(a) - zayif(b)
    || (son[a.id] ?? -1) - (son[b.id] ?? -1)
    || turSira(a) - turSira(b)
    || uretimSira(a) - uretimSira(b)
    || (karma(a) < karma(b) ? -1 : karma(a) > karma(b) ? 1 : 0)
  )[0] || havuz[0];
}

function pratikBaslat(kuyruk, baslik, donus) {
  if (!kuyruk.length) return;
  sonBitenOturum = null;
  D.oturum = { kuyruk, toplam: kuyruk.length, yapilan: 0, dogru: 0, basla: Date.now(), pratik: { baslik, donus, hatalar: new Map() } };
  ekranGoster('calis');
}

function uniteKontrolBaslat(unite) {
  if (!unite || !Array.isArray(unite.kartlar) || !unite.kartlar.length) return;
  const kurallar = unite.kartlar.filter(k => k.tur === 'kural' && k.ogeler?.length);
  const kaliplar = unite.kartlar.filter(k => k.tur === 'kalip' && k.ogeler?.length);
  const kelimeler = unite.kartlar.filter(k => k.tur === 'kelime' && k.ogeler?.length);
  const diger = unite.kartlar.filter(k => !['kural', 'kalip', 'kelime', 'tanima'].includes(k.tur) && k.ogeler?.length);
  const secilen = [];
  const kullanilan = new Set();
  const ekle = (k) => {
    if (!k || secilen.length >= 5) return;
    const oge = k.ogeler[Math.floor(Math.random() * k.ogeler.length)];
    if (!oge) return;
    const anahtar = `${k.id}#${oge.id}`;
    if (kullanilan.has(anahtar)) return;
    kullanilan.add(anahtar);
    secilen.push({ kart: k, oge });
  };
  for (let i = 0; i < 3 && i < kurallar.length; i++) ekle(kurallar[i]);
  if (kaliplar.length) ekle(kaliplar[0]);
  if (kelimeler.length) ekle(kelimeler[0]);
  for (const havuz of [kurallar, kaliplar, kelimeler, diger]) {
    for (const k of havuz) {
      if (secilen.length >= 5) break;
      ekle(k);
    }
  }
  if (!secilen.length) return;
  sonBitenOturum = null;
  D.oturum = {
    kuyruk: secilen,
    toplam: secilen.length,
    yapilan: 0,
    dogru: 0,
    basla: Date.now(),
    kontrol: true,
    tasYasak: true,
    ipucuYasak: true,
    pratik: {
      baslik: `${unite.baslik} — İpucusuz kontrol`,
      donus: 'uniteler',
      hatalar: new Map(),
      kontrol: true,
      uniteId: unite.id,
    },
  };
  ekranGoster('calis');
}
globalThis.uniteKontrolBaslat = uniteKontrolBaslat;

function yarimOturumKaydet(oturum = D.oturum) {
  const bm = globalThis.beceriMotoru;
  if (!bm?.yerelDurumOku || !bm?.yerelDurumYaz || !oturum?.planli) return;
  const depo = typeof localStorage !== 'undefined' ? localStorage : null;
  const kalan = Array.isArray(oturum.planAdimlar) ? oturum.planAdimlar : [];
  const d = bm.yerelDurumOku(depo);
  if (!kalan.length) {
    d.yarimOturum = null;
  } else {
    const aktifGecen = oturum.basla ? Math.max(0, Date.now() - oturum.basla - (oturum.toplamDuraklatmaMs || 0)) : 0;
    d.yarimOturum = {
      gun: oturum.plan?.gun ?? bm.gunNoYerel?.(),
      sureDk: oturum.plan?.sureButcesiDk || 10,
      gecenAktifMs: (oturum.gecenOncekiMs || 0) + aktifGecen,
      kalanAdimlar: kalan.map(ad => ({
        id: ad.id,
        kartId: ad.kart?.id || null,
        ogeId: ad.ogeId ?? ad.oge?.id ?? null,
        adimTuru: ad.adimTuru,
        ekPratik: Boolean(ad.ekPratik),
        aktarim: Boolean(ad.aktarim),
        konuId: ad.konuId || null,
        kalipAnahtar: ad.kalipAnahtar || null,
        kalicilikAsama: ad.kalicilikAsama || null,
        kalicilikEtiket: ad.kalicilikEtiket || null,
        kural: ad.kural || null,
        sekme: ad.sekme || null,
        parcaId: ad.parcaId || null,
        baslik: ad.baslik || '',
        aciklama: ad.aciklama || '',
        tahminiMs: Number(ad.tahminiMs) || 0,
        yaziliEsdeger: Boolean(ad.yaziliEsdeger),
        garanti: Boolean(ad.garanti),
        ...(ad.sanalOge ? { sanalOge: ad.sanalOge } : {}),
        ...(ad.yontemVeri ? { yontemVeri: ad.yontemVeri } : {}),
        ...(ad.etiket ? { etiket: ad.etiket } : {}),
        ...(ad.talimat ? { talimat: ad.talimat } : {}),
        ...(ad.kuralGizle ? { kuralGizle: true } : {}),
        ...(ad.hedefMs ? { hedefMs: ad.hedefMs } : {}),
        ...(ad.dinleme ? { dinleme: true } : {}),
        ...(ad.uretim ? { uretim: true } : {}),
      })).filter(x => x.kartId || x.adimTuru === 'studyo' || x.adimTuru === 'durum' || x.adimTuru === 'eslestir'),
      yapilan: oturum.yapilan || 0,
      dogru: oturum.yardimsizIlkDogru || 0,
      yardimsizToplam: oturum.yardimsizIlkToplam || 0,
      tanitildi: [...(oturum.tanitildi || [])],
      sonrakiHedef: oturum.plan?.sonrakiHedef || '',
    };
  }
  bm.yerelDurumYaz(d, depo);
}

function yarimOturumTemizle() {
  const bm = globalThis.beceriMotoru;
  if (!bm?.yerelDurumOku || !bm?.yerelDurumYaz) return;
  const depo = typeof localStorage !== 'undefined' ? localStorage : null;
  const d = bm.yerelDurumOku(depo);
  if (!d.yarimOturum) return;
  d.yarimOturum = null;
  bm.yerelDurumYaz(d, depo);
}

function planliOturumBaslat(plan, secenek = {}) {
  if (!plan?.adimlar?.length) return;
  sonBitenOturum = null;
  const adimlar = plan.adimlar.map(ad => ({ ...ad }));
  const kuyruk = adimlar.map(ad => ad.kart || {
    id: ad.id,
    tur: 'studyo',
    baslik: ad.baslik || (ad.adimTuru === 'durum' ? 'Durum görevi' : ad.adimTuru === 'eslestir' ? 'Kelime paketi eşleştirmesi' : 'Stüdyo görevi'),
    unite: { id: 'studyo', baslik: 'Antrenman Stüdyosu' },
    ogeler: [],
  });
  const simdi = Date.now();
  const kalanButceMs = Math.max(60000, (plan.butceMs || 600000) - (secenek.gecenAktifMs || 0));
  D.oturum = {
    kuyruk,
    planli: true,
    plan,
    planAdimlar: adimlar,
    toplam: (secenek.yapilan || 0) + kuyruk.length,
    yapilan: secenek.yapilan || 0,
    basla: simdi,
    bitis: simdi + kalanButceMs,
    ilkCevaplar: new Map(),
    sonOge: {},
    aktif: null,
    tanitildi: new Set(Array.isArray(secenek.tanitildi) ? secenek.tanitildi : []),
    secilen: null,
    duraklatildi: false,
    duraklatmaBasla: 0,
    toplamDuraklatmaMs: 0,
    gecenOncekiMs: secenek.gecenAktifMs || 0,
    yardimsizIlkDogru: secenek.dogru || 0,
    yardimsizIlkToplam: secenek.yardimsizToplam || 0,
    gorulenIlkOge: new Set(),
  };
  yarimOturumKaydet(D.oturum);
  ekranGoster('calis');
}

function yarimOturumuSurdur(yarim) {
  if (!yarim?.kalanAdimlar?.length) return;
  const adimlar = [];
  for (const x of yarim.kalanAdimlar) {
    if (x.adimTuru === 'studyo') {
      adimlar.push({
        id: x.id || `studyo:${x.sekme || 'okuma'}`,
        kart: null,
        oge: null,
        ogeId: null,
        adimTuru: 'studyo',
        ekPratik: true,
        aktarim: false,
        fsrsKayit: false,
        sekme: x.sekme || 'okuma',
        parcaId: x.parcaId || null,
        baslik: x.baslik || 'Stüdyo görevi',
        aciklama: x.aciklama || '',
        tahminiMs: Number(x.tahminiMs) || 180000,
        yaziliEsdeger: Boolean(x.yaziliEsdeger),
        garanti: Boolean(x.garanti),
        konuId: null,
      });
      continue;
    }
    const yontemAlan = {
      ...(x.sanalOge ? { sanalOge: x.sanalOge } : {}),
      ...(x.yontemVeri ? { yontemVeri: x.yontemVeri } : {}),
      ...(x.etiket ? { etiket: x.etiket } : {}),
      ...(x.talimat ? { talimat: x.talimat } : {}),
      ...(x.kuralGizle ? { kuralGizle: true } : {}),
      ...(x.hedefMs ? { hedefMs: x.hedefMs } : {}),
      ...(x.dinleme ? { dinleme: true } : {}),
      ...(x.uretim ? { uretim: true } : {}),
    };
    if (x.adimTuru === 'durum') {
      if (!x.yontemVeri) continue;
      adimlar.push({
        id: x.id || 'durum', kart: null, oge: null, ogeId: null, adimTuru: 'durum',
        ekPratik: true, aktarim: false, fsrsKayit: false, baslik: x.baslik || 'Durum görevi',
        tahminiMs: Number(x.tahminiMs) || 180000, konuId: null, ...yontemAlan,
      });
      continue;
    }
    if (x.adimTuru === 'eslestir') {
      if (!x.yontemVeri?.ciftler?.length) continue;
      adimlar.push({
        id: x.id || 'eslestir', kart: null, oge: null, ogeId: null, adimTuru: 'eslestir',
        ekPratik: true, aktarim: false, fsrsKayit: false, baslik: x.baslik || 'Kelime paketi',
        tahminiMs: Number(x.tahminiMs) || 30000, konuId: null, ...yontemAlan,
      });
      continue;
    }
    const kart = D.kartlar.get(x.kartId);
    if (!kart) continue;
    if (x.adimTuru === 'dinle_anla' && !x.yontemVeri) continue;
    const oge = x.sanalOge ? x.sanalOge : x.ogeId !== null && x.ogeId !== undefined
      ? (kart.ogeler || []).find(o => String(o.id) === String(x.ogeId)) || kart.ogeler?.[0]
      : kart.ogeler?.[0];
    adimlar.push({
      ...yontemAlan,
      id: x.id || `${x.adimTuru}:${kart.id}`,
      kart,
      oge,
      ogeId: oge?.id ?? null,
      adimTuru: x.adimTuru || 'tekrar',
      ekPratik: Boolean(x.ekPratik),
      aktarim: Boolean(x.aktarim),
      fsrsKayit: !x.ekPratik,
      konuId: x.konuId || null,
      kalipAnahtar: x.kalipAnahtar || null,
      kalicilikAsama: x.kalicilikAsama || null,
      kalicilikEtiket: x.kalicilikEtiket || null,
      kural: x.kural || null,
    });
  }
  if (!adimlar.length) return yarimOturumTemizle();
  const sureDk = yarim.sureDk || 10;
  planliOturumBaslat({
    surum: 1,
    gun: yarim.gun,
    sureButcesiDk: sureDk,
    butceMs: sureDk * 60000,
    sonrakiHedef: yarim.sonrakiHedef || '',
    adimlar,
    ozet: { toplamAdim: adimlar.length },
  }, yarim);
}

function oturumDuraklatDegistir() {
  const o = D.oturum;
  if (!o) return;
  kartMikTemizle();
  const simdi = Date.now();
  if (!o.duraklatildi) {
    if (o.aktif && !o.aktif.cevaplandi) o.aktif.girdiTaslak = $('#giris')?.value || o.aktif.girdiTaslak || '';
    o.duraklatildi = true;
    o.duraklatmaBasla = simdi;
  } else {
    const bekleMs = o.duraklatmaBasla ? Math.max(0, simdi - o.duraklatmaBasla) : 0;
    o.duraklatildi = false;
    o.duraklatmaBasla = 0;
    o.toplamDuraklatmaMs = (o.toplamDuraklatmaMs || 0) + bekleMs;
    if (o.bitis) o.bitis += bekleMs;
    if (o.aktif) o.aktif.duraklatmaMs = (o.aktif.duraklatmaMs || 0) + bekleMs;
  }
  kartGoster(o.aktif || null);
}

let aktifKartMikDurdur = null;
function kartMikTemizle() {
  if (aktifKartMikDurdur) {
    const fn = aktifKartMikDurdur;
    aktifKartMikDurdur = null;
    try { fn(); } catch {}
  }
}

function planStudyoDonusIsle({ tamamlandi = true } = {}) {
  const donus = D.planStudyoDonus;
  if (!donus?.oturum) {
    D.planStudyoDonus = null;
    return ekranGoster('ana');
  }
  const o = donus.oturum;
  D.planStudyoDonus = null;
  D.oturum = o;
  if (tamamlandi && o.planli && o.kuyruk?.length) {
    if (donus.sekme) globalThis.beceriMotoru?.studyoYapildiYaz?.(donus.sekme);
    o.yapilan++;
    o.kuyruk.shift();
    if (Array.isArray(o.planAdimlar)) o.planAdimlar.shift();
    o.geriAl = null;
    o.secilen = null;
    yarimOturumKaydet(o);
  }
  ekranGoster('calis');
}
globalThis.planStudyoDonusIsle = planStudyoDonusIsle;

function studyoAdimGoster(adim) {
  const o = D.oturum;
  const toplam = Math.max(o.toplam, o.yapilan + o.kuyruk.length);
  const oran = Math.min(100, 100 * o.yapilan / toplam);
  const tahminiDk = Math.max(1, Math.round((adim.tahminiMs || 180000) / 60000));
  if (o.aktif?.aktifAdim?.id !== adim.id) {
    o.aktif = {
      kart: o.kuyruk[0],
      oge: null,
      basla: Date.now(),
      cevaplandi: false,
      ekPratik: true,
      aktifAdim: adim,
      duraklatmaMs: 0,
    };
  }
  const duraklatKutuHtml = o.duraklatildi
    ? `<div class="duraklat-kutu" id="oturum-duraklat-kutu"><div><b>Oturum duraklatıldı</b><p class="small muted" style="margin:2px 0 0">Geçen bekleme süresi hem kart süresinden hem oturum süresinden çıkarılır.</p></div><button class="btn primary" id="oturum-devam" type="button">Devam et</button></div>`
    : '';
  $('#app').innerHTML = `
  <div class="topline">
    <button class="btn small" id="cik" title="Esc">Çık</button>
    <button class="btn small" id="oturum-duraklat" type="button">${o.duraklatildi ? 'Devam et' : 'Duraklat'}</button>
    <div class="prog" role="progressbar" aria-label="Oturum" aria-valuenow="${Math.round(oran)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${oran}%;background:var(--acc)"></i></div>
    <span class="small muted">${oturumSureEtiketi(o)}</span>
  </div>
  ${duraklatKutuHtml}
  <div class="panel kart">
    <div class="meta">
      <span class="chip new">Stüdyo görevi</span>
      ${adim.garanti ? '<span class="chip">Günlük dinleme/konuşma payı</span>' : ''}
      ${adim.yaziliEsdeger ? '<span class="chip">Yazılı / Sessiz</span>' : ''}
      <span class="chip">~${tahminiDk} dk</span>
    </div>
    <div class="tanitim-baslik">${esc(adim.baslik || 'Stüdyo görevi')}</div>
    ${adim.aciklama ? `<p class="muted">${esc(adim.aciklama)}</p>` : ''}
    <div class="row" style="margin-top:14px">
      <button class="btn primary" id="studyo-adim-ac" type="button">Stüdyoda başlat</button>
      <button class="btn" id="studyo-adim-tamam" type="button">Tamamladım · Sıradakine geç</button>
    </div>
  </div>`;
  $('#cik').onclick = oturumdanCik;
  $('#oturum-duraklat').onclick = oturumDuraklatDegistir;
  $('#oturum-devam')?.addEventListener('click', oturumDuraklatDegistir);
  if (o.duraklatildi) return;
  $('#studyo-adim-ac').onclick = () => {
    D.planStudyoDonus = { adimId: adim.id, sekme: adim.sekme, parcaId: adim.parcaId || null, oturum: o };
    ekranGoster('studyo', { sekme: adim.sekme || 'okuma', parcaId: adim.parcaId || null });
  };
  $('#studyo-adim-tamam').onclick = () => {
    if (!o.planli || o.aktif?.ilerlendi) return;
    o.aktif.ilerlendi = true;
    if (adim.sekme) globalThis.beceriMotoru?.studyoYapildiYaz?.(adim.sekme);
    o.yapilan++;
    o.kuyruk.shift();
    if (Array.isArray(o.planAdimlar)) o.planAdimlar.shift();
    o.geriAl = null;
    o.secilen = null;
    yarimOturumKaydet(o);
    kartGoster();
  };
}

// ------------------------------------------------------------ öğrenme yöntemi adımları (FSRS dışı)
function yontemOzetHtml(ozet) {
  const y = ozet?.yontemSayilari;
  if (!y) return '';
  const parca = [
    [y.ayirt, 'ayırt etme'], [y.baglam, 'bağlamda kelime'], [y.zor_kelime, 'zor kelime'],
    [y.eslestir, 'kelime paketi eşleştirmesi'], [y.dinle_anla, 'dinleyip anlama'],
    [y.hiz, 'hızlı tur'], [y.durum, 'durum görevi'], [ozet.onTahminSayisi, 'ön tahmin'],
  ].filter(([n]) => n > 0).map(([n, ad]) => `${n} ${ad}`);
  return parca.length ? `<li>Öğrenme yöntemleri: ${parca.join(' · ')}</li>` : '';
}

function saniyeYaz(ms) {
  return (Math.round((Number(ms) || 0) / 100) / 10).toFixed(1).replace('.', ',');
}

function yontemSonucNotuHtml(a) {
  const adim = a?.aktifAdim;
  const parcalar = [];
  if (adim?.kuralGizle && a.kart?.baslik) parcalar.push(`Gereken kural: <b>${esc(a.kart.baslik)}</b>`);
  if ((adim?.adimTuru === 'baglam' || adim?.adimTuru === 'zor_kelime') && a.oge?.lemma && String(a.oge.lemma).trim().toLowerCase() !== String(a.oge.hedefBicim || '').trim().toLowerCase()) parcalar.push(`Sözlük biçimi: <b lang="de">${esc(a.oge.lemma)}</b> → bu cümlede <b lang="de">${esc(a.oge.hedefBicim || '')}</b>`);
  if (adim?.adimTuru === 'ontahmin') parcalar.push('Tahminin kaydedilmedi; şimdi kuralı öğreneceksin. Doğru cevabı aklında tut.');
  if (a?.hiz?.durum) {
    const sure = `${saniyeYaz(a.ms)} sn (hedef ~${saniyeYaz(a.hiz.hedefMs)} sn)`;
    if (a.hiz.durum === 'hizli') parcalar.push(`Hız: ${sure} · akıcı${a.ekPratik ? '' : ' — <b>Kolay</b> önerildi'}`);
    else if (a.hiz.durum === 'yavas') parcalar.push(`Hız: ${sure} · doğru ama yavaş${a.ekPratik ? '' : ' — <b>İyi</b> önerildi'}`);
    else if (adim?.adimTuru === 'hiz') parcalar.push(`Hız: ${sure}`);
  }
  return parcalar.length ? `<div class="yontem-not small">${parcalar.map(x => `<p>${x}</p>`).join('')}</div>` : '';
}

function yontemAdimIskelet(o, adim, govdeHtml) {
  // Tek bir karta ait yöntem adımlarında (ör. dinleyip anlama) zor listeye ekleme düğmesi gösterilir;
  // birden çok kelimeli eşleştirmede gösterilmez.
  const yontemYildizKart = adim?.adimTuru !== 'eslestir' && typeof adim?.kart?.id === 'string' && TUR_AD[adim.kart.tur] ? adim.kart : null;
  const toplam = Math.max(o.toplam, o.yapilan + o.kuyruk.length);
  const oran = Math.min(100, 100 * o.yapilan / toplam);
  const duraklatKutuHtml = o.duraklatildi
    ? `<div class="duraklat-kutu" id="oturum-duraklat-kutu"><div><b>Oturum duraklatıldı</b><p class="small muted" style="margin:2px 0 0">Geçen bekleme süresi hem kart süresinden hem oturum süresinden çıkarılır.</p></div><button class="btn primary" id="oturum-devam" type="button">Devam et</button></div>`
    : '';
  $('#app').innerHTML = `
  <div class="topline">
    <button class="btn small" id="cik" title="Esc">Çık</button>
    <button class="btn small" id="oturum-duraklat" type="button">${o.duraklatildi ? 'Devam et' : 'Duraklat'}</button>
    <div class="prog" role="progressbar" aria-label="Oturum" aria-valuenow="${Math.round(oran)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${oran}%;background:var(--acc)"></i></div>
    <span class="small muted">${oturumSureEtiketi(o)}</span>
  </div>
  ${duraklatKutuHtml}
  <div class="panel kart">
    <div class="meta"><span class="chip yontem-chip">${esc(adim.etiket || 'Alıştırma')}</span>${yontemYildizKart ? `<span style="margin-left:auto"></span>${yildizButonHtml(yontemYildizKart.id, true)}` : ''}</div>
    ${govdeHtml}
  </div>`;
  if (yontemYildizKart) $('#yildiz')?.addEventListener('click', e => yildizDegistir(yontemYildizKart.id, e.currentTarget, adim.oge?.id));
  $('#cik').onclick = oturumdanCik;
  $('#oturum-duraklat').onclick = oturumDuraklatDegistir;
  $('#oturum-devam')?.addEventListener('click', oturumDuraklatDegistir);
  return !o.duraklatildi;
}

function yontemAktifHazirla(o, adim, ek = {}) {
  if (o.aktif?.aktifAdim?.id !== adim.id) {
    o.aktif = { kart: o.kuyruk[0], oge: adim.oge || null, basla: Date.now(), cevaplandi: false, ekPratik: true, aktifAdim: adim, duraklatmaMs: 0, ...ek };
  }
  return o.aktif;
}

function dinleAnlaAdimGoster(adim) {
  const o = D.oturum;
  const v = adim.yontemVeri;
  const a = yontemAktifHazirla(o, adim, { dinleAnla: true, secim: null, yaziAcik: false });
  const sessiz = sessizModMu();
  const yaziAcik = a.cevaplandi || a.yaziAcik || sessiz;
  const seceneklerHtml = v.secenekler.map((s, i) => {
    let sinif = 'btn dinle-secenek';
    if (a.cevaplandi && i === v.dogruIndeks) sinif += ' dogru';
    else if (a.cevaplandi && i === a.secim) sinif += ' yanlis';
    return `<button class="${sinif}" type="button" data-secenek="${i}"${a.cevaplandi ? ' disabled' : ''}><kbd>${i + 1}</kbd> ${esc(s)}</button>`;
  }).join('');
  const sonucHtml = a.cevaplandi
    ? `<p class="sonuc ${a.sonuc.kod === 'dogru' ? 'ok' : 'bad'}"><b>${a.sonuc.kod === 'dogru' ? 'Doğru' : 'Yanlış'}</b> — <span lang="de">${esc(v.de)}</span> = ${esc(v.dogru)}</p>
       <button class="btn primary" id="sonraki" type="button">${o.kuyruk.length === 1 ? 'Sonucu gör' : 'Sonraki adım'} <kbd>Enter</kbd></button>`
    : '';
  const devam = yontemAdimIskelet(o, adim, `
    <p class="talimat">Cümleyi dinle ve anlamını seç. Önce yazıya bakmadan dene; gerekirse biraz hızlı dinleyerek kendini zorla.</p>
    <div class="dinle-satir">
      <button class="btn primary" id="dinle" type="button">${SES_SVG} Dinle</button>
      <button class="btn" id="dinle-hizli" type="button" title="Doğal hızdan biraz hızlı">Biraz hızlı</button>
      <button class="btn" id="dinle-yavas" type="button">Yavaş</button>
      ${yaziAcik ? '' : '<button class="btn" id="yazi-goster" type="button">Yazıyı göster</button>'}
    </div>
    ${yaziAcik ? `<p class="soru" lang="de">${esc(v.de)}</p>` : ''}
    <div class="dinle-secenekler" role="group" aria-label="Anlam seçenekleri">${seceneklerHtml}</div>
    ${sonucHtml}
    <div class="row"><button class="btn" id="biliyorum" type="button" title="${adim.kart.tur === 'kural' ? 'Yalnız bu soruyu havuzdan çıkar' : 'Bu kartı olgun olarak kaydet'} (Alt+B)">${adim.kart.tur === 'kural' ? 'Bu soruyu biliyorum' : 'Zaten biliyorum'}</button></div>`);
  if (!devam) return;
  $('#biliyorum').onclick = () => (adim.kart.tur === 'kural' ? soruyuBiliyorum(adim.kart, adim.oge) : zatenBiliyorum(adim.kart, adim.oge));
  const de = v.de;
  $('#dinle').onclick = () => seslendir(de, 0.95, { zorla: true });
  $('#dinle-hizli').onclick = () => seslendir(de, 1.15, { zorla: true });
  $('#dinle-yavas').onclick = () => seslendir(de, 0.7, { zorla: true });
  $('#yazi-goster')?.addEventListener('click', () => { a.yaziAcik = true; a.yaziGoruldu = true; dinleAnlaAdimGoster(adim); });
  document.querySelectorAll('[data-secenek]').forEach(btn => {
    btn.onclick = () => dinleAnlaSec(adim, Number(btn.dataset.secenek));
  });
  $('#sonraki')?.addEventListener('click', ekPratikAdimIlerle);
  if (!a.cevaplandi && !a.calindi && !sessiz) {
    a.calindi = true;
    seslendir(de, 0.95, { oto: true, onBitti: r => { if (r && r.ok === false && D.oturum?.aktif === a && !a.cevaplandi) { a.yaziAcik = true; a.yaziGoruldu = true; dinleAnlaAdimGoster(adim); } } });
  }
}

function dinleAnlaSec(adim, i) {
  const o = D.oturum, a = o?.aktif;
  if (!a || a.cevaplandi || a.aktifAdim?.id !== adim.id || o.duraklatildi) return;
  const v = adim.yontemVeri;
  a.cevaplandi = true;
  a.secim = i;
  a.ms = Math.max(0, Date.now() - a.basla - (a.duraklatmaMs || 0));
  a.sonuc = { kod: i === v.dogruIndeks ? 'dogru' : 'yanlis' };
  // Yazıyı görerek seçmek dinleme ölçümüne katılmaz.
  if (a.yaziGoruldu) a.olcumDisi = true;
  dinleAnlaAdimGoster(adim);
}

function durumAdimGoster(adim) {
  kartMikTemizle();
  const o = D.oturum;
  const g = adim.yontemVeri;
  const a = yontemAktifHazirla(o, adim, { durum: true, olcumDisi: true, metin: '' });
  const hedefHtml = g.hedefler.map((h, i) => {
    const d = a.degerlendirme?.hedefler?.[i];
    const isaret = d ? (d.kullanildi ? '<span class="ok">✓</span> ' : '<span class="bad">✗</span> ') : '';
    return `<li>${isaret}${esc(h.tr)}${a.cevaplandi ? ` <span class="muted">→</span> <span lang="de">${esc(h.de)}</span>` : ''}</li>`;
  }).join('');
  const yzAcik = Boolean(globalThis.yzMotoru?.etkinMi?.());
  const degerHtml = a.cevaplandi && a.degerlendirme
    ? `<p class="small">${a.degerlendirme.kullanilan}/${g.hedefler.length} hedef kalıp kullanıldı · ${a.degerlendirme.cumleSayisi} cümle. Yukarıdaki örneklerle kendi cümlelerini karşılaştır.</p>
       ${yzAcik ? '<button class="btn" id="durum-yz" type="button">YZ geri bildirimi al</button>' : '<p class="small muted">Yapay zekâ açılırsa (Ayarlar) metnin için düzeltme ve kısa geri bildirim de alırsın.</p>'}
       <div id="durum-yz-cikti" class="small" role="status">${a.yzHtml || ''}</div>
       <button class="btn primary" id="sonraki" type="button">${o.kuyruk.length === 1 ? 'Sonucu gör' : 'Sonraki adım'} <kbd>Enter</kbd></button>`
    : '';
  const mikVar = Boolean(globalThis.calismaYardim?.sesleYazmaDestegi?.());
  const devam = yontemAdimIskelet(o, adim, `
    <div class="tanitim-baslik">${esc(g.baslik)}</div>
    <p class="talimat">${esc(g.senaryo)}</p>
    <ol class="durum-hedefler">${hedefHtml}</ol>
    <textarea id="durum-metin" class="giris" lang="de" rows="4" maxlength="600" spellcheck="false" placeholder="Almanca cümlelerin…"${a.cevaplandi ? ' disabled' : ''}>${esc(a.metin || '')}</textarea>
    ${a.cevaplandi ? '' : `<div class="umlaut" id="durum-umlaut">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(c => `<button tabindex="-1" type="button" data-c="${c}">${c}</button>`).join('')}</div>`}
    ${a.cevaplandi ? degerHtml : `<div class="row"><button class="btn primary" id="durum-kontrol" type="button">Kontrol et</button>${mikVar ? '<button class="btn mik-btn" id="durum-mik" type="button">Mikrofonla söyle</button>' : ''}<button class="btn" id="durum-atla" type="button">Bu görevi atla</button></div>`}`);
  if (!devam) return;
  const alan = $('#durum-metin');
  if (alan && !a.cevaplandi) {
    alan.addEventListener('input', () => { a.metin = alan.value; });
    alan.focus?.({ preventScroll: true });
    document.querySelectorAll?.('#durum-umlaut button')?.forEach?.(btn => {
      btn.addEventListener('mousedown', e => e.preventDefault());
      btn.addEventListener('click', () => {
        const s = alan.selectionStart ?? alan.value.length, e = alan.selectionEnd ?? s;
        alan.value = alan.value.slice(0, s) + btn.dataset.c + alan.value.slice(e);
        alan.setSelectionRange?.(s + 1, s + 1);
        a.metin = alan.value;
        alan.focus?.();
      });
    });
    const dMik = $('#durum-mik');
    if (dMik && mikVar) {
      let dRec = null;
      const temizleDurumMik = () => {
        if (!dRec) return;
        const r = dRec;
        dRec = null;
        r.onresult = null;
        r.onerror = null;
        r.onend = null;
        try { if (typeof r.abort === 'function') r.abort(); else r.stop(); } catch {}
        dMik.textContent = 'Mikrofonla söyle';
        dMik.classList?.remove?.('dinliyor');
      };
      aktifKartMikDurdur = temizleDurumMik;
      dMik.addEventListener('click', () => {
        if (a.cevaplandi || D.oturum?.aktif !== a) { temizleDurumMik(); return; }
        if (dRec) { temizleDurumMik(); return; }
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) return;
        const rec = new SR();
        dRec = rec;
        aktifKartMikDurdur = temizleDurumMik;
        rec.lang = 'de-DE';
        rec.interimResults = false;
        dMik.textContent = 'Dinleniyor…';
        dMik.classList?.add?.('dinliyor');
        const kapat = () => {
          if (dRec !== rec) return;
          dRec = null;
          if (aktifKartMikDurdur === temizleDurumMik) aktifKartMikDurdur = null;
          dMik.textContent = 'Mikrofonla söyle';
          dMik.classList?.remove?.('dinliyor');
        };
        rec.onresult = ev => {
          if (dRec !== rec || a.cevaplandi || D.oturum?.aktif !== a) return;
          const yazi = ev?.results?.[0]?.[0]?.transcript || '';
          if (yazi && alan) { alan.value = (alan.value ? alan.value + ' ' : '') + yazi; a.metin = alan.value; }
        };
        rec.onerror = kapat;
        rec.onend = kapat;
        try { rec.start(); } catch { kapat(); }
      });
    }
  }
  $('#durum-kontrol')?.addEventListener('click', () => {
    const metin = (alan?.value || '').trim();
    if (!metin) return toast('Önce birkaç Almanca cümle yaz.');
    kartMikTemizle();
    a.metin = metin;
    a.cevaplandi = true;
    a.ms = Math.max(0, Date.now() - a.basla - (a.duraklatmaMs || 0));
    a.degerlendirme = globalThis.yontemMotoru?.durumMetniDegerlendir?.(metin, g.hedefler) || { hedefler: [], kullanilan: 0, cumleSayisi: 0 };
    a.sonuc = { kod: a.degerlendirme.kullanilan >= Math.min(2, g.hedefler.length) ? 'dogru' : 'yanlis' };
    const depo = typeof localStorage !== 'undefined' ? localStorage : null;
    globalThis.beceriMotoru?.beceriOlayiKaydet?.({ beceri: 'konusma', dogru: a.sonuc.kod === 'dogru', yardimsiz: true, uniteId: adim.kart?.unite?.id || null, depo });
    durumAdimGoster(adim);
  });
  $('#durum-atla')?.addEventListener('click', () => {
    kartMikTemizle();
    a.cevaplandi = true;
    a.sonuc = { kod: 'bos' };
    ekPratikAdimIlerle();
  });
  $('#durum-yz')?.addEventListener('click', () => durumYzIste(adim));
  $('#sonraki')?.addEventListener('click', ekPratikAdimIlerle);
}

async function durumYzIste(adim) {
  const o = D.oturum, a = o?.aktif;
  const g = adim.yontemVeri;
  const cikti = $('#durum-yz-cikti');
  const ym = globalThis.yzMotoru;
  if (!a || !cikti || !ym) return;
  cikti.textContent = 'Geri bildirim hazırlanıyor…';
  const sonuc = await ym.istekYap('durum_geri_bildirim', {
    seviye: g.seviye,
    konuAd: g.baslik,
    hedefYapi: g.hedefler.map(h => h.de).join(' / ').slice(0, 120),
    senaryo: g.senaryo,
    metin: a.metin,
  }, () => null);
  if (D.oturum?.aktif !== a) return;
  if (sonuc.kaynak === 'yz' && sonuc.veri) {
    const v = sonuc.veri;
    a.yzHtml = `<p><b>YZ geri bildirimi (geçici):</b> ${esc(v.geriBildirim)}</p>
      ${v.duzeltilmis ? `<p>Düzeltilmiş: <span lang="de">${esc(v.duzeltilmis)}</span></p>` : ''}
      ${v.dahaDogal ? `<p>Daha doğal: <span lang="de">${esc(v.dahaDogal)}</span></p>` : ''}`;
  } else {
    a.yzHtml = `<p class="muted">Yerel mod: ${esc(sonuc.neden || 'yapay zekâ yanıt vermedi')}. Örnek kalıplarla karşılaştırmaya devam edebilirsin.</p>`;
  }
  cikti.innerHTML = a.yzHtml;
}

const YILDIZ_SINIR = 500;
// Zor listedeki kartların en son ne zaman zor-liste pratiğinde çalışıldığı (kartId → ms).
// FSRS dışıdır; yalnızca günlük plandaki "Zor kelime" adımlarının her gün aynı kartları seçmemesi için.
function zorPratikAnahtar() { return 'almanca-zor-pratik-v1'; }
function zorPratikYukle() {
  try {
    const v = JSON.parse(localStorage.getItem(zorPratikAnahtar()) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
// Ek pratikte bilinen soruların dinlenme kaydı ("kartId#ogeId" → { t, n, g }); kuralları yontem.js'te.
function ekPratikSonAnahtar() { return 'almanca-ek-pratik-v1'; }
function ekPratikSonYukle() {
  try {
    const v = JSON.parse(localStorage.getItem(ekPratikSonAnahtar()) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
function ekPratikSonYaz(harita) {
  const anahtarlar = Object.keys(harita);
  if (anahtarlar.length > 2000) {
    anahtarlar.sort((a, b) => harita[a].t - harita[b].t).slice(0, anahtarlar.length - 2000).forEach(k => delete harita[k]);
  }
  D.ekPratikSon = harita;
  try { localStorage.setItem(ekPratikSonAnahtar(), JSON.stringify(harita)); } catch { /* yalnızca ek pratik seçimi etkilenir */ }
}
// Bağlam cümlesi gibi sanal sorular kartın gerçek öğesiyle izlenir.
function ekPratikSoruAnahtari(a) {
  const oge = a?.aktifAdim?.sanalOge ? a.kart?.ogeler?.[0] : a?.oge;
  return a?.kart?.id && oge ? `${a.kart.id}#${oge.id}` : null;
}
function ekPratikSonKaydet(a, sonuc) {
  const anahtar = ekPratikSoruAnahtari(a), ym = globalThis.yontemMotoru;
  if (!anahtar || !ym?.ekPratikKaydi) return;
  const harita = { ...(D.ekPratikSon || {}) };
  harita[anahtar] = ym.ekPratikKaydi(harita[anahtar], sonuc, Date.now());
  ekPratikSonYaz(harita);
}
function zorPratikKaydet(kartId) {
  if (!kartId || typeof kartId !== 'string') return;
  const harita = D.zorSonPratik && typeof D.zorSonPratik === 'object' ? D.zorSonPratik : {};
  harita[kartId] = Date.now();
  const anahtarlar = Object.keys(harita);
  if (anahtarlar.length > 1000) {
    anahtarlar.sort((a, b) => harita[a] - harita[b]).slice(0, anahtarlar.length - 1000).forEach(k => delete harita[k]);
  }
  D.zorSonPratik = harita;
  try { localStorage.setItem(zorPratikAnahtar(), JSON.stringify(harita)); } catch { /* kayıt yapılamazsa yalnızca sıralama etkilenir */ }
}
// Çok öğeli kartlarda (kural havuzu vb.) hangi egzersizin yıldızlandığı (kartId → ogeId). Cihaza özel.
function yildizOgeAnahtar() { return 'almanca-yildiz-oge-v1'; }
function yildizOgeYukle() {
  try {
    const v = JSON.parse(localStorage.getItem(yildizOgeAnahtar()) || '{}');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  } catch { return {}; }
}
D.zorSonPratik = zorPratikYukle();
D.ekPratikSon = ekPratikSonYukle();
D.yildizOge = yildizOgeYukle();
function yildizOgeKaydet(kartId, ogeId) {
  const harita = D.yildizOge && typeof D.yildizOge === 'object' ? D.yildizOge : {};
  if (ogeId == null) delete harita[kartId];
  else harita[kartId] = String(ogeId);
  D.yildizOge = harita;
  try { localStorage.setItem(yildizOgeAnahtar(), JSON.stringify(harita)); } catch { /* yalnızca öğe seçimi etkilenir */ }
}
function yildizliMi(kartId) {
  return Boolean(kartId && Array.isArray(D.ayar.yildizKelime) && D.ayar.yildizKelime.includes(kartId));
}
function yildizButonHtml(kartId, kucuk = false) {
  const acik = yildizliMi(kartId);
  return `<button class="btn${kucuk ? ' small' : ''}" id="yildiz" type="button" aria-pressed="${acik ? 'true' : 'false'}">${acik ? '★ Zor listemde' : '☆ Zor listeme ekle'}</button>`;
}
// "Biliyorum" denen kart zor listeden de çıkar; Geri al için önceki hâli o.geriAl'a yazılır.
function bilineniZorListedenCikar(o, kart) {
  if (!yildizliMi(kart.id)) return;
  (o.geriAl.yildizOnce ??= []).push({ id: kart.id, ogeId: D.yildizOge?.[kart.id] ?? null });
  D.ayar.yildizKelime = D.ayar.yildizKelime.filter(x => x !== kart.id);
  yildizOgeKaydet(kart.id, null);
  ayarKaydet();
}
function yildizDegistir(kartId, btn = $('#yildiz'), ogeId = null) {
  if (!kartId || typeof kartId !== 'string') return;
  const mevcut = Array.isArray(D.ayar.yildizKelime) ? D.ayar.yildizKelime.filter(x => typeof x === 'string') : [];
  const varMi = mevcut.includes(kartId);
  if (!varMi && mevcut.length >= YILDIZ_SINIR) {
    toast(`Zor kelime listesi en fazla ${YILDIZ_SINIR} kelime alabilir.`);
    return;
  }
  const sonraki = varMi ? mevcut.filter(x => x !== kartId) : [...mevcut, kartId];
  D.ayar.yildizKelime = sonraki;
  ayarKaydet();
  // Çok öğeli kartta yıldızlanan egzersizi hatırla (sanal/türetilmiş öğe kimlikleri kaydedilmez).
  const kart = D.kartlar.get(kartId);
  const gercekOge = ogeId != null && kart?.ogeler?.length > 1 && kart.ogeler.some(o => String(o.id) === String(ogeId));
  if (varMi) yildizOgeKaydet(kartId, null);
  else if (gercekOge) yildizOgeKaydet(kartId, ogeId);
  const yeniDurum = !varMi;
  if (btn) {
    btn.setAttribute('aria-pressed', yeniDurum ? 'true' : 'false');
    btn.textContent = yeniDurum ? '★ Zor listemde' : '☆ Zor listeme ekle';
  }
}

function eslestirSirala(n, tohumMetin) {
  let s = parseInt(fnv(String(tohumMetin || 'es')), 36) >>> 0;
  if (!s) s = 1;
  const rnd = globalThis.yontemMotoru?.tohumluRastgele
    ? globalThis.yontemMotoru.tohumluRastgele(s)
    : () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const arr = Array.from({ length: n }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function eslestirAdimGoster(adim) {
  const o = D.oturum;
  if (!o) return;
  const v = adim.yontemVeri || {};
  const a = yontemAktifHazirla(o, adim, {
    eslestir: true,
    olcumDisi: true,
    tur: 1,
    eslesen: [],
    secSr: null,
    secTr: null,
    hata: 0,
    yanlisCift: null,
    sesFallback: false,
  });
  const ciftler = (v.ciftler || []).filter(c => !D.durum.get(c.kartId)?.biliyorum);
  if (ciftler.length < 2) {
    a.cevaplandi = true;
    a.olcumDisi = true;
    a.sonuc = { kod: 'bos' };
    return ekPratikAdimIlerle();
  }
  const sesliTur2 = Boolean(v.sesli && !sessizModMu() && sesVar());
  const dinlemeTuru = a.tur === 2 && sesliTur2 && !a.sesFallback;
  const deSira = eslestirSirala(ciftler.length, `${adim.id}:${a.tur}:de`);
  let trSira = eslestirSirala(ciftler.length, `${adim.id}:${a.tur}:tr`);
  if (ciftler.length >= 2 && deSira.every((x, i) => x === trSira[i])) {
    trSira = [...trSira.slice(1), trSira[0]];
  }
  const eslesenSr = new Set(a.eslesen.map(e => e.deIdx));
  const eslesenTr = new Set(a.eslesen.map(e => e.trIdx));
  const solHtml = deSira.map((i, k) => {
    const c = ciftler[i];
    const eslesti = eslesenSr.has(i);
    const yanlis = a.yanlisCift?.deIdx === i;
    const secili = a.secSr === i && !eslesti;
    const sinif = `btn es-btn${eslesti ? ' dogru' : ''}${yanlis ? ' yanlis' : ''}`;
    const icerik = dinlemeTuru && !eslesti
      ? `${SES_SVG} <span>Ses ${k + 1}</span>`
      : `<span lang="de">${esc(c.de)}</span>`;
    return `<button class="${sinif}" type="button" data-es-de="${i}" aria-pressed="${secili ? 'true' : 'false'}"${eslesti || a.cevaplandi ? ' disabled' : ''}>${icerik}</button>`;
  }).join('');
  const sagHtml = trSira.map(i => {
    const c = ciftler[i];
    const eslesti = eslesenTr.has(i);
    const yanlis = a.yanlisCift?.trIdx === i;
    const secili = a.secTr === i && !eslesti;
    const sinif = `btn es-btn${eslesti ? ' dogru' : ''}${yanlis ? ' yanlis' : ''}`;
    return `<button class="${sinif}" type="button" data-es-tr="${i}" aria-pressed="${secili ? 'true' : 'false'}"${eslesti || a.cevaplandi ? ' disabled' : ''}>${esc(c.tr)}</button>`;
  }).join('');
  const turBilgi = sesliTur2 ? `Tur ${a.tur}/2` : 'Tur 1/1';
  const talimat = dinlemeTuru
    ? 'Sol sütundaki seslere tıklayıp dinle, sağdan Türkçe anlamını eşleştir.'
    : (a.tur === 2 && a.sesFallback
      ? 'Ses çalınamadığı için Almanca yazılar açıldı. Çiftleri eşleştir.'
      : 'Almanca kelimeleri Türkçe anlamlarıyla eşleştir. Sol sütuna tıklayınca okunuşu duyulur.');
  const ozetHtml = a.cevaplandi
    ? `<p class="sonuc ${a.hata ? 'bad' : 'ok'}"><b>${a.hata ? `Tamamlandı · ${a.hata} yanlış deneme` : 'Harika! Hatasız eşleştirdin.'}</b> (FSRS kaydı yazılmaz)</p>
       <ul class="es-ozet">${ciftler.map(c => `<li><b lang="de">${esc(c.de)}</b> — ${esc(c.tr)}</li>`).join('')}</ul>
       <button class="btn primary" id="sonraki" type="button">${o.kuyruk.length === 1 ? 'Sonucu gör' : 'Puanlı sorulara geç'} <kbd>Enter</kbd></button>`
    : `<div class="es-izgara" role="group" aria-label="Kelime eşleştirme">
         <div class="es-sutun"><div class="es-sutun-baslik">${dinlemeTuru ? 'Dinle' : 'Almanca'}</div>${solHtml}</div>
         <div class="es-sutun"><div class="es-sutun-baslik">Türkçe</div>${sagHtml}</div>
       </div>
       <p class="small muted" role="status" aria-live="polite">${a.eslesen.length}/${ciftler.length} eşleşti${a.hata ? ` · ${a.hata} yanlış` : ''}</p>`;
  const devam = yontemAdimIskelet(o, adim, `
    <div class="tanitim-baslik">${esc(adim.baslik || 'Kelime paketi')} · <span class="muted">${turBilgi}</span></div>
    ${a.cevaplandi ? '' : `<p class="talimat">${talimat}</p>`}
    ${ozetHtml}`);
  if (!devam) return;
  document.querySelectorAll('[data-es-de]').forEach(btn => {
    btn.onclick = () => eslestirSec(adim, 'de', Number(btn.dataset.esDe));
  });
  document.querySelectorAll('[data-es-tr]').forEach(btn => {
    btn.onclick = () => eslestirSec(adim, 'tr', Number(btn.dataset.esTr));
  });
  $('#sonraki')?.addEventListener('click', ekPratikAdimIlerle);
}

function eslestirSec(adim, taraf, idx) {
  const o = D.oturum, a = o?.aktif;
  if (!a || a.cevaplandi || a.aktifAdim?.id !== adim.id || o.duraklatildi) return;
  const v = adim.yontemVeri || {};
  const ciftler = (v.ciftler || []).filter(c => !D.durum.get(c.kartId)?.biliyorum);
  if (idx < 0 || idx >= ciftler.length) return;
  if (taraf === 'de' && a.eslesen.some(e => e.deIdx === idx)) return;
  if (taraf === 'tr' && a.eslesen.some(e => e.trIdx === idx)) return;
  const sesliTur2 = Boolean(v.sesli && !sessizModMu() && sesVar());
  if (taraf === 'de') {
    const deMetin = ciftler[idx].de;
    if (a.tur === 2 && sesliTur2 && !a.sesFallback) {
      seslendir(deMetin, 0.95, {
        zorla: true,
        onBitti: r => {
          if (r && r.ok === false && D.oturum?.aktif === a && !a.cevaplandi && a.tur === 2) {
            a.sesFallback = true;
            eslestirAdimGoster(adim);
          }
        },
      });
    } else if (!sessizModMu() && sesVar()) {
      seslendir(deMetin, 0.95, { oto: true });
    }
    a.secSr = idx;
  } else {
    if (a.secTr === idx) {
      a.secTr = null;
      return eslestirAdimGoster(adim);
    }
    a.secTr = idx;
  }
  if (a.secSr === null || a.secTr === null) return eslestirAdimGoster(adim);
  const deIdx = a.secSr;
  const trIdx = a.secTr;
  const dogru = deIdx === trIdx || ciftler[deIdx].tr === ciftler[trIdx].tr || ciftler[deIdx].de === ciftler[trIdx].de;
  if (a._yanlisZaman) { clearTimeout(a._yanlisZaman); a._yanlisZaman = null; }
  if (dogru) {
    a.eslesen.push({ deIdx, trIdx });
    a.secSr = null;
    a.secTr = null;
    a.yanlisCift = null;
    if (a.eslesen.length >= ciftler.length) {
      if (a.tur === 1 && sesliTur2) {
        a.tur = 2;
        a.eslesen = [];
        a.sesFallback = false;
      } else {
        a.cevaplandi = true;
        a.olcumDisi = true;
        a.ms = Math.max(0, Date.now() - a.basla - (a.duraklatmaMs || 0));
        a.sonuc = { kod: a.hata ? 'yanlis' : 'dogru' };
      }
    }
  } else {
    a.hata++;
    a.secSr = null;
    a.secTr = null;
    a.yanlisCift = { deIdx, trIdx };
    a._yanlisZaman = setTimeout(() => {
      if (D.oturum?.aktif === a && !a.cevaplandi) {
        a.yanlisCift = null;
        eslestirAdimGoster(adim);
      }
    }, 450);
  }
  eslestirAdimGoster(adim);
}

function oturumdanCik() {
  kartMikTemizle();
  if (D.oturum?.benzer?.tur) return kuralTuruBitir();
  if (D.oturum?.benzer) return benzerdenDon();
  if (D.oturum?.planli) {
    if (D.oturum.kuyruk?.length) yarimOturumKaydet(D.oturum);
    else yarimOturumTemizle();
  }
  const donus = D.oturum?.pratik?.donus || 'ana';
  D.planStudyoDonus = null;
  D.oturum = null;
  ekranGoster(donus, donus === 'studyo' ? { sekme: 'dna' } : {});
}

const soruMetniTemizle = globalThis.ortak.soruMetniTemizle;
function soruHtml(oge) {
  if (oge.tip === 'bosluk') {
    const metin = oge.parcalar.map((p, i) => i % 2 ? `<span class="bos">___</span>` : esc(p)).join('');
    return metin + (oge.ipucu ? ` <span class="ipucu">(${esc(oge.ipucu)})</span>` : '');
  }
  const { govde, ipucu } = ipucuAyir(soruMetniTemizle(oge.soru));
  return esc(govde) + (ipucu ? ` <span class="ipucu">(${esc(ipucu)})</span>` : '');
}
const TUR_AD = { kelime: 'Kelime', kalip: 'Kalıp', kural: 'Kural', tanima: 'Tanıma', dikte: 'Dikte' };

function artikelKartGoster() {
  const o = D.oturum;
  if (!o || !o.kuyruk.length) return oturumBitti();
  const s = o.kuyruk[0];
  o.aktif = { kart: s.kart, oge: s.oge, soru: s, basla: Date.now(), cevaplandi: false, yardimBiliniyor: true };
  const oran = Math.min(100, 100 * o.yapilan / o.toplam);
  $('#app').innerHTML = `
  <div class="topline">
    <button class="btn small" id="cik" title="Esc">Çık</button>
    <div class="prog" role="progressbar" aria-label="Oturum" aria-valuenow="${Math.round(oran)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${oran}%;background:var(--acc)"></i></div>
    <span class="small muted">${o.yapilan + 1} / ${o.toplam}</span>
  </div>
  <div class="panel kart">
    <div class="meta">
      <span class="chip">Artikel pratiği</span>
      <span class="chip" title="${esc(s.kart.unite.baslik)}">${esc(uniteEtiketi(s.kart.unite))}</span>
      <span style="margin-left:auto"></span>
      ${yildizButonHtml(s.kart.id, true)}
    </div>
    <div class="soru" lang="de"><span class="bos">___</span> ${esc(s.isim)}</div>
    <p class="small muted" style="margin-top:0">${esc(s.anlam)}${s.oge.not ? ` · ${esc(s.oge.not)}` : ''}</p>
    <div class="artikel-secim" id="alt">
      <button type="button" data-art="der"><span class="art art-der">der</span> <kbd>1</kbd></button>
      <button type="button" data-art="die"><span class="art art-die">die</span> <kbd>2</kbd></button>
      <button type="button" data-art="das"><span class="art art-das">das</span> <kbd>3</kbd></button>
    </div>
  </div>`;
  $('#cik').onclick = oturumdanCik;
  $('#yildiz')?.addEventListener('click', e => yildizDegistir(s.kart.id, e.currentTarget, s.oge?.id));
  document.querySelectorAll('[data-art]').forEach(btn => {
    btn.onclick = () => artikelCevapla(btn.dataset.art);
  });
}

function artikelCevapla(secim) {
  const o = D.oturum, a = o?.aktif;
  if (!o?.artikelModu || !a || a.cevaplandi) return;
  a.cevaplandi = true;
  const s = a.soru;
  const dogru = secim === s.artikel;
  a.sonuc = { kod: dogru ? 'dogru' : 'yanlis', hedef: s.tam, tam: s.tam };
  $('#alt').outerHTML = `
    <div class="sonuc ${dogru ? 'ok' : 'bad'}" aria-live="polite">
      <div class="baslik">${dogru ? 'Doğru' : `Yanlış — <span class="yazdin" lang="de">${esc(secim)}</span> seçtin`}</div>
      <div class="cevap"><span lang="de">${artikelRenklendir(s.tam)}</span> <button class="ses simge" id="ses" aria-label="Dinle" title="Dinle">${SES_SVG}</button></div>
      ${s.oge.not ? `<div class="not">${esc(s.oge.not)}</div>` : ''}
    </div>
    <button class="btn primary" id="sonraki">${o.kuyruk.length === 1 ? 'Sonucu gör' : 'Sonraki soru'} <kbd>Enter</kbd></button>`;
  $('#ses').onclick = () => seslendir(s.tam);
  if (D.ayar.sesOto) seslendir(s.tam, 0.95, { oto: true });
  $('#sonraki').onclick = pratikIlerle;
  $('#sonraki').focus({ preventScroll: true });
}

function tasAlaniHtml(tasModu) {
  return `<div class="tas-alani" id="tas-alani"${tasModu ? '' : ' hidden'}>
    <div class="tas-secilen" id="tas-secilen" aria-label="Seçilen kelimeler"><span class="small muted">Kelimelere dokunarak cevabı kur…</span></div>
    <div class="tas-havuz" id="tas-havuz" role="group" aria-label="Kelime taşları"></div>
    <div class="row"><button type="button" class="btn small" id="tas-temizle" hidden>Temizle</button></div>
  </div>`;
}

function tasAlaniniBagla({ kart, oge, tohum, giris, tasModuBaslangic, aktifMi, degisince, zor = false }) {
  const CY = globalThis.calismaYardim;
  let tasModu = Boolean(tasModuBaslangic);
  const tasVeri = CY.taslariUret(kart, oge, tohum, { zor });
  const tasHarita = new Map(tasVeri.taslar.map(t => [t.id, t]));
  let seciliIdler = [];
  const tasAlanEl = $('#tas-alani'), secilenEl = $('#tas-secilen'), havuzEl = $('#tas-havuz'), temizleEl = $('#tas-temizle');
  const tasCiz = () => {
    const seciliTaslar = seciliIdler.map(id => tasHarita.get(id)).filter(Boolean);
    const metin = seciliTaslar.map(t => t.metin).join(' ');
    if (tasModu) giris.value = metin;
    degisince?.(tasModu, seciliTaslar.length);
    if (secilenEl) {
      secilenEl.classList?.toggle?.('dolu', seciliTaslar.length > 0);
      secilenEl.innerHTML = seciliTaslar.length
        ? seciliTaslar.map((t, i) => `<button type="button" class="tas-btn secili" data-secili-idx="${i}" lang="de">${esc(t.metin)}</button>`).join('')
        : '<span class="small muted">Kelimelere dokunarak cevabı kur…</span>';
      secilenEl.querySelectorAll?.('[data-secili-idx]')?.forEach(btn => {
        btn.onclick = () => {
          if (!aktifMi()) return;
          seciliIdler.splice(Number(btn.dataset.seciliIdx), 1);
          tasCiz();
        };
      });
    }
    if (havuzEl) {
      const kullanilan = new Set(seciliIdler);
      havuzEl.innerHTML = tasVeri.taslar.map(t => {
        const kapali = kullanilan.has(t.id);
        return `<button type="button" class="tas-btn${kapali ? ' kullanildi' : ''}" data-tas-id="${esc(t.id)}"${kapali ? ' disabled' : ''} lang="de">${esc(t.metin)}</button>`;
      }).join('');
      havuzEl.querySelectorAll?.('[data-tas-id]')?.forEach(btn => {
        btn.onclick = () => {
          if (!aktifMi()) return;
          const id = btn.dataset.tasId;
          if (tasVeri.mod === 'tek') seciliIdler = [id];
          else if (!seciliIdler.includes(id)) seciliIdler.push(id);
          tasCiz();
        };
      });
    }
    if (temizleEl) temizleEl.hidden = seciliIdler.length === 0;
  };
  if (temizleEl) temizleEl.onclick = () => { if (!aktifMi()) return; seciliIdler = []; tasCiz(); };
  tasCiz();
  let klavyeTaslak = '';
  const modBtn = $('#mod-degis');
  if (modBtn) modBtn.onclick = () => {
    if (!tasModu) klavyeTaslak = giris.value;
    tasModu = !tasModu;
    if (tasAlanEl) tasAlanEl.hidden = !tasModu;
    giris.hidden = tasModu;
    const umlEl = $('.umlaut'); if (umlEl) umlEl.hidden = tasModu;
    const artEl = $('#art-hizli'); if (artEl) artEl.hidden = tasModu;
    modBtn.textContent = tasModu ? 'Klavyeyle yaz' : 'Kelime taşları';
    if (tasModu) tasCiz();
    else {
      if (!seciliIdler.length && klavyeTaslak && !giris.value) giris.value = klavyeTaslak;
      degisince?.(tasModu, seciliIdler.length);
      giris.focus({ preventScroll: true });
    }
  };
  return {
    sonTasCikar: () => { if (aktifMi() && seciliIdler.length) { seciliIdler.pop(); tasCiz(); } },
    temizle: () => { if (aktifMi()) { seciliIdler = []; tasCiz(); } },
    tasModuAl: () => tasModu,
  };
}

function oturumSureEtiketi(o) {
  return o.planli ? `${o.plan.sureButcesiDk} dk · ${o.yapilan + 1}. adım` : `10 dk · ${o.yapilan + 1}. kart`;
}

function kartGoster(geri = null) {
  const o = D.oturum;
  if (!o) return oturumBitti();
  if (o.yoklama) return globalThis.kelimeYoklama?.ciz?.();
  if (!o.benzer && !o.kuyruk.length) return oturumBitti();
  const sureDoldu = Boolean(!geri && !o.benzer && !o.uzat && !o.duraklatildi && o.bitis && o.yapilan && Date.now() >= o.bitis);
  if (sureDoldu && !o.planli) return oturumBitti();
  o.tanitTas = null;
  if (o.artikelModu) return artikelKartGoster();
  const aktifPlanAdim = o.planli && !o.benzer ? (o.planAdimlar?.[0] || null) : null;
  if (aktifPlanAdim?.adimTuru === 'studyo' && (!geri || geri.aktifAdim?.adimTuru === 'studyo')) return studyoAdimGoster(aktifPlanAdim);
  if (aktifPlanAdim?.adimTuru === 'dinle_anla' && aktifPlanAdim.yontemVeri) return dinleAnlaAdimGoster(aktifPlanAdim);
  if (aktifPlanAdim?.adimTuru === 'durum' && aktifPlanAdim.yontemVeri) return durumAdimGoster(aktifPlanAdim);
  if (aktifPlanAdim?.adimTuru === 'eslestir' && aktifPlanAdim.yontemVeri) return eslestirAdimGoster(aktifPlanAdim);
  const ekPratikAdim = Boolean(aktifPlanAdim?.ekPratik);
  const secili = o.benzer?.soru || (o.pratik ? o.kuyruk[0] : null) || (ekPratikAdim && aktifPlanAdim?.oge ? { kart: aktifPlanAdim.kart, oge: aktifPlanAdim.oge } : null);
  const kart = geri?.kart || secili?.kart || o.kuyruk[0];
  if (!geri && !secili && o.secilen?.kart !== kart) o.secilen = { kart, oge: ogeSec(kart) };
  const oge = geri?.oge || secili?.oge || o.secilen.oge;
  const yeni = !secili && !D.durum.has(kart.id);
  const CY = globalThis.calismaYardim;
  const asama = (!o.pratik && !ekPratikAdim && kart.tur === 'kelime') ? CY?.kelimeAsamasi?.(kart, D.durum, D.ayar) : null;
  const anlamaAsamasi = asama?.asama === 1;
  if (!geri && yeni && kart.tur === 'kural' && !(o.tanitildi ||= new Set()).has(kart.id)) return kuralTanit(kart, oge);
  if (!geri && yeni && !anlamaAsamasi && D.ayar.onceGoster !== false && (kart.tur === 'kelime' || kart.tur === 'kalip') && !(o.tanitildi ||= new Set()).has(kart.id)) return kelimeTanit(kart, oge);
  const tanima = kart.tur === 'tanima', ozMod = tanima || anlamaAsamasi, dikte = kart.tur === 'dikte' && sesVar();
  const onceDinle = Boolean(CY?.onceDinleAcikMi?.({ ozMod, ayar: D.ayar, sessiz: sessizModMu() }));
  // Duraklat/devam gibi yeniden çizimlerde açılmış yazı açık kalır.
  const onceDinleYaziAcik = Boolean(geri?.cevaplandi || geri?.yaziAcik);
  const sesler = dikte ? (window.speechSynthesis?.getVoices?.() || []) : [];
  const almancaSesYok = dikte && (globalThis.sesMotoru ? !globalThis.sesMotoru.almancaSesHazirMi() : (sesler.length === 0 || !almancaSes));
  const ipuclu = !dikte && !ozMod && !o?.ipucuYasak ? globalThis.kelimeIpucu?.soruHtml?.(kart, oge, esc) : null;
  const ipucuVar = Boolean(ipuclu?.ipucuVar);
  const yonYazi = ozMod ? (onceDinle ? 'Önce dinle · anlamını aklından söyle, sonra göster' : 'Anlamını aklından söyle, sonra göster')
    : dikte ? 'Dinle ve duyduğun Almanca cümleyi yaz'
    : o?.ipucuYasak ? 'İpucusuz beceri kontrolü'
    : kart.tur === 'kural' ? (ipucuVar ? 'İpucu için altı çizili kelimeye tıkla' : '')
    : (ipucuVar ? 'Almancasını yaz · ipucu için altı çizili kelimeye tıkla' : 'Almancasını yaz');
  const yon = yonYazi ? `<span class="small muted">${yonYazi}</span>` : '';
  // Karma havuzun genel yönergesi ("boşluk doldur, düzelt veya çevir") yerine bu sorunun kendi türü gösterilir.
  const kuralGizle = Boolean(aktifPlanAdim?.kuralGizle);
  const ogeYonergesi = kart.tur === 'kural' ? (CY?.kuralOgeYonergesi?.(oge, kart, { gizli: kuralGizle }) || '') : '';
  const kartTalimat = kart.tur !== 'kural' ? ''
    : kuralGizle ? ogeYonergesi
    : ogeYonergesi ? [kart.otomatik ? kart.talimat.join(' ') : '', ogeYonergesi].filter(Boolean).join(' ')
    : kart.talimat.join(' ');
  const adimTalimat = ekPratikAdim && aktifPlanAdim?.talimat ? aktifPlanAdim.talimat : '';
  const talimat = [adimTalimat, kartTalimat].filter(Boolean).join(' ');
  const boslukNotu = oge.tip === 'bosluk' ? '<p class="talimat">Boşluğu (birden çoksa sırayla) ya da cümlenin tamamını yaz.</p>' : '';
  const dikteUyariHtml = `<p id="dikte-ses-uyari" class="small yuk-uyari" style="margin-top:8px"${almancaSesYok ? '' : ' hidden'}>Tarayıcıda Almanca ses bulunamadı.${globalThis.sesMotoru && typeof caches !== 'undefined' ? ' <button class="btn small" id="dikte-ses-indir" type="button" style="margin-left:4px">Dahili Almanca sesi indir (çevrimdışı)</button>' : ''} Ayarlar’dan Dikte kartlarını kapatabilir ya da Almanca ses paketi yükleyebilirsin.</p>`;
  const ozSoruMetin = anlamaAsamasi ? ilkCevap(oge) : oge.soru;
  const ozDigerHtml = anlamaAsamasi && digerCevaplar(oge).length
    ? `<div class="small muted">ya da: <span lang="de">${digerCevaplar(oge).map(esc).join(' · ')}</span></div>`
    : '';
  const soruIcerik = dikte
    ? `<div class="dinle-satir"><button class="btn primary" id="dinle" type="button" aria-label="Dinle" title="Dinle">${SES_SVG} Dinle</button><button class="btn" id="yavas" type="button" title="Yavaş dinle (Alt+Y)">Yavaş dinle <kbd>Alt+Y</kbd></button>${!o.pratik && !ekPratikAdim ? '<button class="btn" id="dikte-ertele" type="button" title="Puan kırmadan ertele ve Sessiz Modu aç">Şimdi dinleyemiyorum</button>' : ''}</div>${dikteUyariHtml}`
    : ozMod && onceDinle ? `<div class="dinle-satir" id="once-dinle-satir"${geri?.cevaplandi ? ' hidden' : ''}><button class="btn" id="once-dinle" type="button" title="Tekrar dinle">${SES_SVG} Tekrar dinle</button><button class="btn" id="yazi-goster" type="button"${onceDinleYaziAcik ? ' hidden' : ''}>Yazıyı göster</button></div><span id="once-dinle-metin"${onceDinleYaziAcik ? '' : ' hidden'}><span lang="de">${artikelRenklendir(ozSoruMetin, oge.not)}</span> <button class="ses simge" id="ses-soru" aria-label="Dinle" title="Dinle">${SES_SVG}</button>${ozDigerHtml}</span>`
    : ozMod ? `<span lang="de">${artikelRenklendir(ozSoruMetin, oge.not)}</span> <button class="ses simge" id="ses-soru" aria-label="Dinle" title="Dinle">${SES_SVG}</button>${ozDigerHtml}`
    : (ipuclu ? ipuclu.html : soruHtml(oge));
  const tasUygun = !ozMod && !o?.tasYasak && Boolean(CY?.tasUygunMu?.(kart, oge));
  const girisModu = CY?.girisModuOku?.() || 'mezuniyet';
  const kademe = CY?.zorlukKademesi?.(kart, D.durum) || null;
  const zorTas = girisModu === 'mezuniyet' && kademe?.kademe === 'orta';
  const tasSecenek = { adimTuru: aktifPlanAdim?.adimTuru || (o?.kontrol ? 'kontrol' : null), tasYasak: Boolean(o?.kontrol || aktifPlanAdim?.tasYasak) };
  let tasModu = tasUygun && Boolean(CY.karttaTasAcikMi(kart, oge, D.durum, tasSecenek));
  o.aktif = geri || { kart, oge, basla: Date.now(), cevaplandi: false, ipucuSeviye: 0, tasModu, tasSeciliSayisi: 0, taslaCevaplandi: false, anlamaAsamasi, onceDinle, duraklatmaMs: 0, ekPratik: ekPratikAdim, aktifAdim: aktifPlanAdim };
  const isimArt = !ozMod && kart.tur === 'kelime' ? CY?.isimArtikeli?.(oge) : null;
  const mikDestek = !ozMod && !dikte && Boolean(CY?.sesleYazmaDestegi?.());
  const girisUstHtml = ozMod ? '' : `<div class="giris-ust" id="giris-ust">
    ${tasUygun ? `<button type="button" class="btn small" id="mod-degis">${tasModu ? 'Klavyeyle yaz' : 'Kelime taşları'}</button>` : ''}
    ${o?.ipucuYasak ? '' : '<button type="button" class="btn small" id="ipucu-al" title="Kademeli ipucu (Alt+I)">İpucu</button>'}
    ${!o?.ipucuYasak && globalThis.kocMotoru ? '<button type="button" class="btn small" id="koc-ipucu">Koça sor</button>' : ''}
    ${mikDestek ? '<button type="button" class="btn small mik-btn" id="mikrofon" title="Mikrofona Almanca söyle">Mikrofon</button>' : ''}
  </div><div class="kademeli-ipucu" id="kademeli-ipucu" role="status" aria-live="polite" hidden></div>`;
  const tasHtml = tasUygun ? tasAlaniHtml(tasModu) : '';
  const artHizliHtml = isimArt ? `<div class="art-hizli" id="art-hizli"${tasModu ? ' hidden' : ''}>${['der', 'die', 'das'].map(art => `<button type="button" data-art-ekle="${art}"><span class="art art-${art}">${art}</span></button>`).join('')}</div>` : '';
  const girisHtml = ozMod ? '' : `
    ${girisUstHtml}
    ${tasHtml}
    <input class="giris" id="giris" aria-label="Cevabın" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="de" maxlength="1000" placeholder="Cevabın…"${tasModu ? ' hidden' : ''}>
    ${artHizliHtml}
    <div class="umlaut"${tasModu ? ' hidden' : ''}>${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(c => `<button tabindex="-1" data-c="${c}">${c}</button>`).join('')}</div>`;
  const biliyorumGoster = !o.pratik && (!o.benzer || o.benzer.tur);
  const kuralMi = kart.tur === 'kural';
  const biliyorumBtn = biliyorumGoster
    ? (kuralMi
      ? '<button class="btn" id="biliyorum" type="button" title="Yalnızca bu soruyu havuzdan çıkar (Alt+B)">Bu soruyu biliyorum</button>'
      : '<button class="btn" id="biliyorum" type="button" title="Bu kartı olgun olarak kaydet (Alt+B)">Zaten biliyorum</button>')
    : '';
  const altHtml = ozMod
    ? `<div id="alt" class="row"><button class="btn primary" id="goster">Anlamını göster <kbd>Enter</kbd></button>${biliyorumBtn}</div>`
    : `<div id="alt" class="row">
      <button class="btn primary" id="kontrol">Kontrol et <kbd>Enter</kbd></button>
      <button class="btn" id="bilmiyorum">Bilmiyorum</button>
      ${biliyorumBtn}
    </div>`;
  const toplam = Math.max(o.toplam, o.yapilan + o.kuyruk.length);
  const oran = Math.min(100, 100 * o.yapilan / toplam);
  const altKonuKart = kart.tur === 'kural'
    ? (globalThis.animasyonOynatici?.altKonuBul?.(kart.unite.id, { kuralBaslik: kart.baslik, oge }) || null)
    : null;
  const konuDugmeHtml = !kuralGizle && (kart.unite.konu || kart.unite.yazmaGorevleri?.length)
    ? `<button class="btn small" id="konu"${altKonuKart ? ` title="${esc(altKonuKart.baslik)}"` : ''}>${IKON.kitap} Konu${altKonuKart ? ' <span class="anim-chip-mini" aria-hidden="true">▶</span>' : ''}</button>`
    : '';
  const duraklatKutuHtml = o.duraklatildi
    ? `<div class="duraklat-kutu" id="oturum-duraklat-kutu"><div><b>Oturum duraklatıldı</b><p class="small muted" style="margin:2px 0 0">Geçen bekleme süresi hem kart süresinden hem oturum süresinden çıkarılır.</p></div><button class="btn primary" id="oturum-devam" type="button">Devam et</button></div>`
    : '';
  const sureDolduKutuHtml = sureDoldu
    ? `<div class="sure-doldu-kutu" id="oturum-sure-doldu"><div><b>Süren (${o.plan.sureButcesiDk} dk) doldu</b><p class="small muted" style="margin:2px 0 0">${o.kuyruk.length} adım kaldı. Şimdi bitirebilir ya da devam edebilirsin.</p></div><div class="row"><button class="btn primary" id="oturum-sure-bitir" type="button">Oturumu bitir</button><button class="btn" id="oturum-sure-uzat" type="button">Devam et</button></div></div>`
    : '';
  $('#app').innerHTML = `
  <div class="topline">
    <button class="btn small" id="cik" title="Esc">${o.benzer && !o.benzer.tur ? 'Karta dön' : 'Çık'}</button>
    ${o.bitis && !o.benzer ? `<button class="btn small" id="oturum-duraklat" type="button">${o.duraklatildi ? 'Devam et' : 'Duraklat'}</button>` : ''}
    ${o.benzer?.tur ? '<button class="btn small" id="tur-gec" type="button">Turu geç</button>' : ''}
    ${o.geriAl && (!o.benzer || o.benzer.tur) && !o.pratik ? '<button class="btn small" id="geri-al" type="button" title="Son kartı geri al (Ctrl+Z)">' + IKON.geriAl + ' Geri al</button>' : ''}
    <div class="prog" role="progressbar" aria-label="Oturum" aria-valuenow="${Math.round(oran)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${oran}%;background:var(--acc)"></i></div>
    <span class="small muted">${o.benzer?.tur ? `Pekiştirme ${o.benzer.sira + 1} / ${o.benzer.sorular.length}` : o.benzer ? 'Ek pratik' : o.bitis
      ? oturumSureEtiketi(o)
      : `${o.yapilan + 1} / ${toplam}`}</span>
  </div>
  ${duraklatKutuHtml}
  ${sureDolduKutuHtml}
  <div class="panel kart">
    <div class="meta">
      ${yeni ? '<span class="chip new">yeni</span>' : ''}
      ${asama ? `<span class="chip kademe-${asama.asama === 1 ? 'temel' : 'olgun'}">${esc(asama.etiket)}</span>` : ''}
      ${!ozMod && girisModu === 'mezuniyet' && kademe ? `<span class="chip kademe-${esc(kademe.kademe)}">${esc(kademe.etiket)}</span>` : ''}
      ${o.benzer ? '<span class="chip">Benzer soru</span>' : ''}
      ${ekPratikAdim ? `<span class="chip${aktifPlanAdim?.etiket ? ' yontem-chip' : ''}">${esc(aktifPlanAdim?.etiket || (aktifPlanAdim?.aktarim ? 'Aktarım' : 'Alıştırma'))}</span>` : ''}
      ${o.pratik ? '<span class="chip">Kısa pratik</span>' : ''}
      ${kuralGizle ? '<span class="chip">Kural: ?</span>' : kart.tur === 'kural' ? `<span class="chip chip-kural" title="${esc(kart.baslik)}">${TUR_AD[kart.tur]}: ${esc(kart.baslik)}</span>` : `<span class="chip">${TUR_AD[kart.tur]}</span>`}
      ${kuralGizle ? '' : `<span class="chip" title="${esc(kart.unite.baslik)}">${esc(uniteEtiketi(kart.unite))}</span>`}
      <span style="margin-left:auto"></span>
      ${konuDugmeHtml}
    </div>
    ${talimat ? `<p class="talimat">${esc(talimat)}</p>` : ''}
    <div class="soru"${oge.tip === 'bosluk' ? ' lang="de"' : ''}>${soruIcerik}</div>
    <div class="ipucu-kutu" id="kelime-ipucu-kutu" role="status" aria-live="polite" hidden></div>
    ${yon}${boslukNotu}
    ${girisHtml}
    ${altHtml}
  </div>`;
  $('#oturum-duraklat')?.addEventListener('click', oturumDuraklatDegistir);
  $('#oturum-devam')?.addEventListener('click', oturumDuraklatDegistir);
  $('#oturum-sure-bitir')?.addEventListener('click', () => oturumBitti());
  $('#oturum-sure-uzat')?.addEventListener('click', () => { o.uzat = true; kartGoster(); });
  if (o.duraklatildi) {
    $('#cik').onclick = oturumdanCik;
    return;
  }
  const giris = $('#giris');
  if (geri?.cevaplandi) {
    if (giris) giris.value = geri.girdi;
    sonucuGoster(o, geri, false);
    return void ($('#cik').onclick = oturumdanCik);
  }
  if (giris && geri?.girdiTaslak && !giris.value) giris.value = geri.girdiTaslak;
  if (geri?.ilkDeneme) ikinciDenemeIste(geri);
  const soruEl = $('.soru');
  if (ipucuVar && soruEl?.addEventListener) {
    soruEl.addEventListener('mousedown', e => {
      if (e.target?.closest?.('.kelime-ipucu')) e.preventDefault();
    });
    soruEl.addEventListener('click', e => {
      if (o.aktif?.cevaplandi) return;
      const btn = e.target?.closest?.('.kelime-ipucu');
      if (!btn) return;
      const seciliMi = btn.classList?.contains('secili');
      kelimeIpucuKapat();
      if (seciliMi) return;
      if (o.aktif) o.aktif.kelimeIpucuAcildi = true;
      btn.classList?.add('secili');
      btn.setAttribute?.('aria-expanded', 'true');
      const kutu = $('#kelime-ipucu-kutu');
      if (kutu) {
        const ipucuMetin = btn.dataset.ipucu || '';
        const sesBtn = sesVar() && ipucuMetin ? `<button type="button" class="ses simge ipucu-ses" aria-label="Dinle" title="Dinle">${SES_SVG}</button>` : '';
        kutu.innerHTML = `<span class="ipucu-kutu-metin"><span class="muted">${esc(btn.dataset.kelime || btn.textContent || '')}</span><span class="muted">→</span><span class="ipucu-de" lang="de">${artikelRenklendir(ipucuMetin)}</span>${sesBtn}</span><button type="button" class="ipucu-kapat" aria-label="İpucunu kapat" title="Kapat (Esc)">×</button>`;
        kutu.hidden = false;
        kutu.querySelector?.('.ipucu-ses')?.addEventListener('click', () => seslendir(ipucuMetin));
        kutu.querySelector?.('.ipucu-kapat')?.addEventListener('click', kelimeIpucuKapat);
      }
    });
  }
  $('#cik').onclick = oturumdanCik;
  $('#tur-gec')?.addEventListener('click', kuralTuruBitir);
  $('#geri-al')?.addEventListener('click', sonKaydiGeriAl);
  $('#konu')?.addEventListener('click', () => konuAc(kart.unite, kart.tur === 'kural' ? { kuralBaslik: kart.baslik, oge } : {}));
  $('#biliyorum')?.addEventListener('click', () => (kart.tur === 'kural' ? soruyuBiliyorum(kart, oge) : zatenBiliyorum(kart, oge)));
  if (ozMod) {
    $('#goster').onclick = () => cevapla(null);
    $('#goster').focus({ preventScroll: true });
    const ozSes = anlamaAsamasi ? oge.cevap : oge.soru;
    $('#ses-soru').onclick = () => seslendir(ozSes);
    if (onceDinle) {
      $('#once-dinle').onclick = () => seslendir(ozSes);
      $('#yazi-goster').onclick = onceDinleYaziGoster;
      // Ses çalınamazsa (kayıt yok, cihaz sesi yok) kart takılı kalmasın: yazı kendiliğinden açılır.
      const buKart = o.aktif;
      seslendir(ozSes, 0.95, { oto: true, onBitti: r => { if (r && r.ok === false && D.oturum?.aktif === buKart) onceDinleYaziGoster(); } });
    } else if (D.ayar.sesOto) seslendir(ozSes, 0.95, { oto: true });
    return;
  }
  if (dikte) {
    $('#dinle').onclick = () => { seslendir(dikteMetni(oge)); if (!o.aktif?.tasModu) giris.focus(); };
    $('#yavas').onclick = () => { seslendir(dikteMetni(oge), 0.7); if (!o.aktif?.tasModu) giris.focus(); };
    $('#dikte-ertele')?.addEventListener('click', dikteyiErtele);
    const indirBtn = $('#dikte-ses-indir');
    if (indirBtn && globalThis.sesMotoru) {
      indirBtn.onclick = async () => {
        indirBtn.disabled = true;
        indirBtn.textContent = 'İndiriliyor… %0';
        try {
          const secili = globalThis.sesMotoru.tercihOku().model;
          await globalThis.sesMotoru.dahiliIndir(secili, p => {
            indirBtn.textContent = `İndiriliyor… %${p.yuzde}`;
          });
          globalThis.sesMotoru.tercihYaz({ model: secili, mod: 'dahili' });
          const uyari = $('#dikte-ses-uyari');
          if (uyari) uyari.hidden = true;
          toast('Dahili Almanca ses hazır!');
          seslendir(dikteMetni(oge));
          if (!o.aktif?.tasModu) giris.focus();
        } catch (e) {
          indirBtn.disabled = false;
          indirBtn.textContent = 'Dahili Almanca sesi indir (çevrimdışı)';
          toast(`Ses indirilemedi: ${e?.message || 'bağlantı hatası'}`);
        }
      };
    }
    seslendir(dikteMetni(oge), 0.95, { oto: true });
  }
  if (!tasModu) giris.focus({ preventScroll: true });
  document.querySelectorAll('.umlaut button').forEach(b => {
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      if (giris.readOnly) return;
      const s = giris.selectionStart ?? giris.value.length, e = giris.selectionEnd ?? s;
      giris.value = giris.value.slice(0, s) + b.dataset.c + giris.value.slice(e);
      giris.setSelectionRange(s + 1, s + 1); giris.focus();
    });
  });
  if (isimArt) {
    document.querySelectorAll('[data-art-ekle]').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => {
        if (giris.readOnly || o.aktif?.tasModu) return;
        giris.value = CY.artikelEkleMetin(giris.value, b.dataset.artEkle);
        giris.focus();
        giris.setSelectionRange?.(giris.value.length, giris.value.length);
      });
    });
  }
  if (tasUygun) {
    const tasBag = tasAlaniniBagla({
      kart,
      oge,
      tohum: (D.durum.get(kart.id)?.tekrar || 0) + (o.yapilan || 0),
      giris,
      tasModuBaslangic: tasModu,
      zor: zorTas,
      aktifMi: () => !o.aktif?.cevaplandi,
      degisince: (modAcik, seciliSayisi) => {
        if (o.aktif) { o.aktif.tasModu = modAcik; o.aktif.tasSeciliSayisi = seciliSayisi; }
      },
    });
    if (o.aktif) { o.aktif.sonTasCikar = tasBag.sonTasCikar; o.aktif.tasTemizle = tasBag.temizle; }
  }
  $('#koc-ipucu')?.addEventListener('click', () => globalThis.kocMotoru.ac());
  const ipucuBtn = $('#ipucu-al');
  if (ipucuBtn && CY) {
    ipucuBtn.onclick = () => {
      const a = o.aktif;
      if (!a || a.cevaplandi) return;
      a.ipucuSeviye = Math.min(2, (a.ipucuSeviye || 0) + 1);
      const kutu = $('#kademeli-ipucu');
      if (kutu) {
        kutu.innerHTML = `<span class="muted">İpucu ${a.ipucuSeviye}/2:</span> <b lang="de">${esc(CY.ipucuMetni(oge, a.ipucuSeviye))}</b>`;
        kutu.hidden = false;
      }
      if (a.ipucuSeviye >= 2) ipucuBtn.disabled = true;
      if (!o.aktif?.tasModu) giris.focus({ preventScroll: true });
    };
  }
  const mikBtn = $('#mikrofon');
  kartMikTemizle();
  if (mikBtn && CY?.sesleYazmaDestegi?.()) {
    let aktifTanima = null;
    const temizleMik = () => {
      if (!aktifTanima) return;
      const r = aktifTanima;
      aktifTanima = null;
      r.onresult = null;
      r.onerror = null;
      r.onend = null;
      try { if (typeof r.abort === 'function') r.abort(); else r.stop(); } catch {}
      mikBtn.classList?.remove?.('dinliyor');
      mikBtn.textContent = 'Mikrofon';
    };
    aktifKartMikDurdur = temizleMik;
    mikBtn.onclick = () => {
      if (o.aktif?.cevaplandi) return;
      if (aktifTanima) { temizleMik(); return; }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      const rec = new SR();
      aktifTanima = rec;
      rec.lang = 'de-DE';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      mikBtn.classList?.add?.('dinliyor');
      mikBtn.textContent = 'Dinleniyor…';
      const bitir = () => {
        if (aktifTanima !== rec) return;
        aktifTanima = null;
        mikBtn.classList?.remove?.('dinliyor');
        mikBtn.textContent = 'Mikrofon';
      };
      rec.onresult = ev => {
        if (aktifTanima !== rec || o.aktif?.cevaplandi) return;
        const yazi = ev?.results?.[0]?.[0]?.transcript || '';
        if (yazi) {
          if (o.aktif?.tasModu) $('#mod-degis')?.click?.();
          giris.value = yazi;
          giris.focus();
        }
      };
      rec.onerror = ev => {
        if (aktifTanima !== rec) return;
        bitir();
        if (ev?.error && ev.error !== 'aborted') toast('Ses tanıma kullanılamadı: ' + ev.error);
      };
      rec.onend = bitir;
      try { rec.start(); }
      catch { bitir(); toast('Mikrofon başlatılamadı.'); }
    };
  }
  $('#kontrol').onclick = () => cevapla(giris.value);
  $('#bilmiyorum').onclick = () => cevapla('');
  giris.addEventListener('keydown', e => {
    if (dikte && e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat) {
      const tus = (e.key || '').toLowerCase();
      if (tus === 'r') { e.preventDefault(); e.stopPropagation(); seslendir(dikteMetni(oge)); return; }
      if (tus === 'y') { e.preventDefault(); e.stopPropagation(); seslendir(dikteMetni(oge), 0.7); return; }
    }
    if (e.key === 'Enter' && !e.repeat && !e.isComposing && !giris.readOnly) { e.preventDefault(); e.stopPropagation(); cevapla(giris.value); }
  });
}

function onceDinleYaziGoster() {
  if (D.oturum?.aktif) D.oturum.aktif.yaziAcik = true;
  const metin = $('#once-dinle-metin');
  if (metin) metin.hidden = false;
  const btn = $('#yazi-goster');
  if (btn) btn.hidden = true;
}

function siraNotuBul(a, girdi, sonuc) {
  const cySira = globalThis.cevapYardim;
  if (!cySira?.siraNotu || sonuc.kod !== 'yanlis' || sonuc.virgulHatasi || (a.kart?.tur !== 'kural' && a.kart?.tur !== 'kalip')
    || a.oge?.tip !== 'cift' || /sıra/i.test(a.kart.baslik || '')) return null;
  const soruTemiz = ipucuAyir(soruMetniTemizle(a.oge.soru)).govde;
  const gSoz = cySira.sozcukler(girdi);
  const sSoz = cySira.sozcukler(soruTemiz);
  const soruAyni = gSoz.length === sSoz.length && gSoz.every((w, i) => w === sSoz[i]);
  if (soruAyni) return null;
  return cySira.siraNotu(girdi, (a.oge.cevaplar || [a.oge.cevap]).flatMap(c => varyantlar(c)));
}

// İlk yanlışta doğru cevap gösterilmez; yazılan yerinde kalır ve kullanıcı bir kez daha dener.
function ikinciDenemeIste(a) {
  const { girdi, sonuc, siraNotu } = a.ilkDeneme;
  const ipucu = (sonuc.kod === 'umlautEksik' || sonuc.virgulHatasi) ? null : globalThis.beceriMotoru?.ikinciDenemeIpucuBul?.(girdi, a.oge?.cevap, a.kart, a.oge);
  const neden = sonuc.kod === 'umlautEksik' ? 'Umlaut ve ß harflerine bak (ä, ö, ü, ß).'
    : sonuc.virgulHatasi ? 'Kelimeler doğru ama virgül/noktalı virgül kullanımını kontrol et.'
    : siraNotu === 'sira' ? 'Sözcüklerin hepsi doğru, yalnız sıra farklı.'
    : siraNotu === 'fiil' ? 'Sözcüklerin hepsi doğru. Fiilin yerine dikkat et.'
    : ipucu || 'Tam olmadı.';
  const kutu = $('#kademeli-ipucu');
  if (kutu) {
    kutu.innerHTML = `<span class="ikinci-deneme-neden">${esc(neden)}</span> Cevabını düzeltip bir daha dene.`;
    kutu.hidden = false;
  }
  const goster = $('#bilmiyorum');
  if (goster) goster.textContent = 'Cevabı göster';
  if (!a.tasModu) $('#giris')?.focus({ preventScroll: true });
}

function cevapla(girdi) {
  kartMikTemizle();
  const o = D.oturum, a = o?.aktif; if (!a || a.cevaplandi || o?.duraklatildi) return;
  const ozModDeneme = a.oge.tip === 'tanima' || a.anlamaAsamasi;
  if (!ozModDeneme && !a.esAnlamDenendi && !a.ilkDeneme && a.kart?.tur === 'kelime' && globalThis.cevapYardim?.esanlamBul) {
    const hamSonuc = denetle(a.oge, girdi);
    if (hamSonuc.kod === 'yanlis') {
      const es = globalThis.cevapYardim.esanlamBul(girdi, a.kart, D.sira, karsilastir);
      if (es) {
        a.esAnlamDenendi = true;
        const ilkHarf = [...ilkCevap(a.oge).trim()][0] || '';
        const kutu = $('#kademeli-ipucu');
        if (kutu) {
          kutu.innerHTML = `<b lang="de">${esc(es.cevap)}</b> da “${esc(es.anlam)}” demek. Bu kart başka bir karşılığı soruyor: <b lang="de">${esc(ilkHarf)}…</b> Bir daha dene.`;
          kutu.hidden = false;
        }
        const girisEl = $('#giris');
        if (girisEl) {
          girisEl.value = '';
          if (!a.tasModu) girisEl.focus({ preventScroll: true });
        }
        if (a.tasModu) a.tasTemizle?.();
        return;
      }
    }
  }
  const ayniIlkGirdi = a.ilkDeneme && N(girdi) && (
    a.oge?.virgulDuyarli
      ? NV(girdi).toLowerCase() === NV(a.ilkDeneme.girdi).toLowerCase()
      : N(girdi).toLowerCase() === N(a.ilkDeneme.girdi).toLowerCase()
  );
  if (ayniIlkGirdi) return ikinciDenemeIste(a);
  if (a.onceDinle) onceDinleYaziGoster();
  a.cevaplandi = true; a.ms = Math.max(0, Date.now() - a.basla - (a.duraklatmaMs || 0));
  a.girdi = girdi ?? '';
  a.taslaCevaplandi = Boolean(a.tasModu && (a.tasSeciliSayisi || 0) > 0 && String(a.girdi).trim());
  const ozHedef = a.anlamaAsamasi ? a.oge.soru : a.oge.cevap;
  a.sonuc = (a.oge.tip === 'tanima' || a.anlamaAsamasi) ? { kod: 'oz', hedef: ozHedef, tam: ozHedef } : denetle(a.oge, girdi);
  a.siraNotu = siraNotuBul(a, girdi, a.sonuc);
  const onTahminMi = a.aktifAdim?.adimTuru === 'ontahmin';
  if (a.ilkDeneme) {
    // Kayıt, puan sınırı ve istatistik ilk cevaba göre kalır; ikinci deneme yalnızca ekranda gösterilir.
    if (a.sonuc.kod !== 'bos') a.ikinci = { girdi: a.girdi, sonuc: a.sonuc, siraNotu: a.siraNotu };
    Object.assign(a, a.ilkDeneme);
  } else if (!onTahminMi && !a.esAnlamDenendi && ['yanlis', 'umlautEksik'].includes(a.sonuc.kod)) {
    a.ilkDeneme = {
      girdi: a.girdi, sonuc: a.sonuc, siraNotu: a.siraNotu, ms: a.ms, taslaCevaplandi: a.taslaCevaplandi,
      ipucuSeviye: a.ipucuSeviye || 0, kelimeIpucuAcildi: Boolean(a.kelimeIpucuAcildi),
    };
    a.cevaplandi = false;
    return ikinciDenemeIste(a);
  }
  a.aktarimYapiUyari = null;
  if (['aktarim', 'kalicilik'].includes(a.aktifAdim?.adimTuru) && a.sonuc?.kod === 'dogru' && globalThis.planlayiciMotor?.aktarimHedefYapiUygunMu) {
    const yapiKontrol = globalThis.planlayiciMotor.aktarimHedefYapiUygunMu(
      a.girdi,
      a.sonuc.hedef || a.oge.cevap,
      { konuId: a.aktifAdim.konuId || null },
    );
    if (yapiKontrol && yapiKontrol.uygun === false) {
      a.aktarimYapiUyari = yapiKontrol.neden || 'Hedef yapı kullanılmamış.';
    }
  }
  a.oneri = a.ikinci ? Math.min(2, ONERI[a.ikinci.sonuc.kod]) : ONERI[a.sonuc.kod];
  const YMh = globalThis.yontemMotoru;
  if (YMh?.hizPuanOnerisi && !a.anlamaAsamasi && a.oge?.tip !== 'tanima' && a.kart?.tur !== 'dikte'
    && (a.aktifAdim?.adimTuru === 'hiz' || (D.ayar.hizOnerisi !== false && !a.ekPratik && !o.pratik && !o.benzer))) {
    const yardimsiz = !(a.ipucuSeviye > 0) && !a.kelimeIpucuAcildi && !a.taslaCevaplandi;
    const hiz = YMh.hizPuanOnerisi({ kod: a.sonuc.kod, ms: a.ms, cevap: a.sonuc.hedef || a.oge.cevap, yardimsiz, mevcutOneri: a.oneri });
    a.hiz = hiz;
    if (!a.ekPratik) a.oneri = hiz.oneri;
  }
  if (o.benzer && a.kart?.tur === 'kural' && a.oge?.id) turGorulduEkle(a.kart.id, [a.oge.id]);
  sonucuGoster(o, a);
}

// Yeni bir kural konusu ilk kez geldiğinde: talimat, hatırlatma ve 3 çözülmüş örnek; sonra asıl soru.
function kuralTanit(kart, oge) {
  const o = D.oturum;
  o.aktif = null;
  const ornekler = kalanOgeler(kart).filter(x => x !== oge).slice(0, 3);
  const ornekIdler = ornekler.map(x => x.id);
  (o.tanitimOrnekleri ||= new Map()).set(kart.id, ornekIdler);
  turGorulduEkle(kart.id, ornekIdler);
  const altKonu = globalThis.animasyonOynatici?.altKonuBul?.(kart.unite.id, { kuralBaslik: kart.baslik, oge }) || null;
  $('#app').innerHTML = `
  <div class="topline"><button class="btn small" id="cik" title="Esc">Çık</button>${o.geriAl && !o.pratik ? '<button class="btn small" id="geri-al" type="button" title="Son kartı geri al (Ctrl+Z)">' + IKON.geriAl + ' Geri al</button>' : ''}<span class="small muted">Yeni konu tanıtımı</span></div>
  <div class="panel kart">
    <div class="meta">
      <span class="chip new">yeni konu</span>
      <span class="chip" title="${esc(kart.unite.baslik)}">${esc(uniteEtiketi(kart.unite))}</span>
      <span style="margin-left:auto"></span>
      ${(kart.unite.konu || kart.unite.yazmaGorevleri?.length) ? `<button class="btn small" id="konu"${altKonu ? ` title="${esc(altKonu.baslik)}"` : ''}>${IKON.kitap} Konu anlatımı${altKonu ? ' <span class="anim-chip-mini" aria-hidden="true">▶</span>' : ''}</button>` : ''}
    </div>
    <div class="tanitim-baslik">${esc(kart.baslik)}</div>
    ${kart.talimat.length ? `<p class="talimat">${esc(kart.talimat.join(' '))}</p>` : ''}
    ${kart.hatirlatma.length ? `<div class="hatirlatma small">${kart.hatirlatma.map(satirIci).join('<br>')}</div>` : ''}
    ${ornekler.length ? `<p class="small muted">Önce çözülmüş ${ornekler.length} örneğe bak. Sonra bir soruyu kendin çöz; o cevabın puanı tekrar takvimine yazılır.</p>
    <ol class="ornekler">${ornekler.map(x => `<li><div>${soruHtml(x)}</div>
      <div class="ornek-cevap">→ <b lang="de">${esc(x.cevap)}</b> <button class="ses simge" data-ses="${esc(x.cevap)}" aria-label="Dinle" title="Dinle">${SES_SVG}</button></div>
      ${x.not ? `<div class="small muted">${esc(x.not)}</div>` : ''}</li>`).join('')}</ol>` : ''}
    <div class="row">
      <button class="btn primary" id="tanitim-basla">Soruya geç <kbd>Enter</kbd></button>
      <button class="btn" id="tanitim-biliyorum" type="button" title="Bu kural konusundaki tüm egzersizleri olgun olarak kaydet">Tüm konuyu biliyorum</button>
    </div>
  </div>`;
  $('#cik').onclick = oturumdanCik;
  $('#geri-al')?.addEventListener('click', sonKaydiGeriAl);
  $('#konu')?.addEventListener('click', () => konuAc(kart.unite, { kuralBaslik: kart.baslik, oge }));
  $('#tanitim-biliyorum').onclick = () => zatenBiliyorum(kart, oge, { tumKonu: true });
  document.querySelectorAll('[data-ses]').forEach(b => b.onclick = () => seslendir(b.dataset.ses));
  const basla = $('#tanitim-basla');
  basla.onclick = () => { o.tanitildi.add(kart.id); if (o.planli) yarimOturumKaydet(o); window.scrollTo(0, 0); kartGoster(); };
  basla.focus({ preventScroll: true });
}

// Tanıtılan yeni kelime kuyruğun başından çıkarılır ve en çok 4 kart sonra asıl soru olarak döner.
// kalan: tanıtılan kart çıkarıldıktan sonraki kuyruk uzunluğu.
function tanitimSonrasiYer(kalan) {
  return Math.min(4, kalan);
}

function ornekBaglamHtml(ornek, sesBtnId, esBtnId) {
  if (!ornek) return '';
  const CY = globalThis.calismaYardim;
  const vurgulu = CY?.baglamVurgulaHtml ? CY.baglamVurgulaHtml(ornek.cumle, ornek.kelime, esc) : esc(ornek.cumle);
  const esHtml = ornek.esdizim
    ? `<div class="esdizim-satir"><span class="esdizim-etiket">Eşdizim</span> <span lang="de">${esc(ornek.esdizim)}</span> <button class="ses simge" id="${esBtnId}" type="button" data-ses-metin="${esc(ornek.esdizim)}" aria-label="Dinle" title="Dinle">${SES_SVG}</button></div>`
    : '';
  return `<div class="ornek-baglam">${esHtml}<div class="ornek-satir"><span lang="de">${vurgulu}</span> <button class="ses simge" id="${sesBtnId}" type="button" data-ses-metin="${esc(ornek.cumle)}" aria-label="Dinle" title="Dinle">${SES_SVG}</button></div>${ornek.anlam ? `<div class="small muted">${esc(ornek.anlam)}</div>` : ''}</div>`;
}

// Yeni kelime/kalıp ilk kez geldiğinde: Almancası, anlamı ve sesi gösterilir; bir kez yazılır. Kayıt yazılmaz.
function kelimeTanit(kart, oge) {
  const o = D.oturum;
  o.aktif = null;
  o.tanitTas = null;
  const CY = globalThis.calismaYardim;
  const tasUygun = Boolean(CY?.tasUygunMu?.(kart, oge));
  const tasModu = tasUygun && Boolean(CY?.karttaTasAcikMi?.(kart, oge, D.durum, { adimTuru: 'yeni' }));
  const ornek = kart.tur === 'kelime' ? CY?.ornekCumleBul?.(kart, oge) : null;
  const ornekHtml = ornekBaglamHtml(ornek, 'ses-tanit-ornek', 'ses-tanit-esdizim');
  const kBilgi = kart.tur === 'kelime' && CY?.kelimeBilgisiAyristir ? CY.kelimeBilgisiAyristir(ilkCevap(oge), oge.not) : null;
  const metaEtiketler = (kBilgi?.etiketler || []).filter(e => !/^(der|die|das)$/.test(e));
  const metaHtml = metaEtiketler.length
    ? `<div class="kelime-meta-rozetler">${metaEtiketler.map(t => `<span class="meta-rozet">${esc(t)}</span>`).join('')}</div>`
    : '';
  const isimArt = kart.tur === 'kelime' ? CY?.isimArtikeli?.(oge) : null;
  const artHizliHtml = isimArt ? `<div class="art-hizli" id="art-hizli"${tasModu ? ' hidden' : ''}>${['der', 'die', 'das'].map(art => `<button type="button" data-art-ekle="${art}"><span class="art art-${art}">${art}</span></button>`).join('')}</div>` : '';
  const tanitGirisUst = tasUygun ? `<div class="giris-ust" id="giris-ust"><button type="button" class="btn small" id="mod-degis">${tasModu ? 'Klavyeyle yaz' : 'Kelime taşları'}</button></div>` : '';
  const tanitTasHtml = tasUygun ? tasAlaniHtml(tasModu) : '';
  $('#app').innerHTML = `
  <div class="topline"><button class="btn small" id="cik" title="Esc">Çık</button>${o.geriAl && !o.pratik ? '<button class="btn small" id="geri-al" type="button" title="Son kartı geri al (Ctrl+Z)">' + IKON.geriAl + ' Geri al</button>' : ''}<span class="small muted">Yeni ${kart.tur === 'kalip' ? 'kalıp' : 'kelime'} tanıtımı · 1/8 Örnek</span></div>
  <div class="panel kart">
    <div class="meta">
      <span class="chip new">yeni</span>
      <span class="chip">${TUR_AD[kart.tur]}</span>
      <span class="chip" title="${esc(kart.unite.baslik)}">${esc(uniteEtiketi(kart.unite))}</span>
      <span style="margin-left:auto"></span>
      ${yildizButonHtml(kart.id, true)}
      ${kart.unite.konu ? '<button class="btn small" id="konu">' + IKON.kitap + ' Konu</button>' : ''}
    </div>
    <div class="tanitim-baslik"><b lang="de">${artikelRenklendir(ilkCevap(oge), oge.not)}</b> <button class="ses simge" id="ses-tanit" aria-label="Dinle" title="Dinle">${SES_SVG}</button></div>
    ${digerCevaplar(oge).length ? `<div class="small muted">ya da: <span lang="de">${digerCevaplar(oge).map(esc).join(' · ')}</span></div>` : ''}
    <div>${esc(oge.soru)}</div>
    ${metaHtml}
    ${oge.not && !metaEtiketler.length ? `<div class="small muted">${esc(oge.not)}</div>` : ''}
    ${ornekHtml}
    <p class="small muted">Bir kez yaz. Asıl soru birkaç kart sonra gelecek; puanı o zaman verilir.</p>
    ${tanitGirisUst}
    ${tanitTasHtml}
    <input class="giris" id="giris" aria-label="Bir kez yaz" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="de" maxlength="1000" placeholder="Bir kez yaz…"${tasModu ? ' hidden' : ''}>
    ${artHizliHtml}
    <div class="umlaut"${tasModu ? ' hidden' : ''}>${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(c => `<button tabindex="-1" data-c="${c}">${c}</button>`).join('')}</div>
    <p class="small" id="tanit-durum" role="status"></p>
    <div class="row">
      <button class="btn primary" id="tanit-tamam">Devam <kbd>Enter</kbd></button>
      <button class="btn" id="tanit-gec">Geç</button>
      <button class="btn" id="tanit-biliyorum" type="button" title="Bu kartı olgun olarak kaydet">Zaten biliyorum</button>
    </div>
  </div>`;
  const giris = $('#giris');
  const devam = () => {
    o.tanitTas = null;
    o.tanitildi.add(kart.id);
    const idx = o.kuyruk.indexOf(kart);
    if (idx >= 0) {
      let hedef = tanitimSonrasiYer(o.kuyruk.length - 1);
      if (o.planli && Array.isArray(o.planAdimlar)) {
        const e = o.planAdimlar.findIndex((ad, j) => j > idx && ad?.adimTuru === 'eslestir' && (ad.yontemVeri?.ciftler || []).some(c => c.kartId === kart.id));
        if (e > idx) {
          const paketIdler = new Set((o.planAdimlar[e].yontemVeri?.ciftler || []).map(c => c.kartId));
          let m = 0;
          while (o.planAdimlar[e + 1 + m] && o.planAdimlar[e + 1 + m].adimTuru === 'yeni' && paketIdler.has(o.planAdimlar[e + 1 + m].kart?.id)) m++;
          hedef = e + m;
        }
      }
      oturumAdimTasi(o, idx, hedef);
    } else if (o.planli) yarimOturumKaydet(o);
    o.secilen = null;
    window.scrollTo(0, 0);
    kartGoster();
  };
  const dene = () => {
    if (['dogru', 'harf', 'umlaut', 'umlautEksik'].includes(denetle(oge, giris.value).kod)) return devam();
    $('#tanit-durum').textContent = N(giris.value) ? 'Tam olarak bu değil. Yukarıdaki yazılışa bakıp tekrar dene ya da Geç.' : 'Önce yaz ya da Geç.';
    if (!o.tanitTas?.tasModuAl?.()) giris.focus();
  };
  if (tasUygun) {
    const tasBag = tasAlaniniBagla({
      kart,
      oge,
      tohum: o.yapilan || 0,
      giris,
      tasModuBaslangic: tasModu,
      aktifMi: () => true,
    });
    o.tanitTas = { dene, sonTasCikar: tasBag.sonTasCikar, tasModuAl: tasBag.tasModuAl };
  }
  $('#cik').onclick = oturumdanCik;
  $('#geri-al')?.addEventListener('click', sonKaydiGeriAl);
  $('#yildiz')?.addEventListener('click', e => yildizDegistir(kart.id, e.currentTarget, oge?.id));
  $('#konu')?.addEventListener('click', () => konuAc(kart.unite, { kuralBaslik: kart.baslik, oge }));
  $('#ses-tanit').onclick = () => seslendir(ilkCevap(oge));
  $('#ses-tanit-ornek')?.addEventListener('click', () => seslendir(ornek.cumle));
  $('#ses-tanit-esdizim')?.addEventListener('click', e => seslendir(e.currentTarget.dataset.sesMetin));
  document.querySelectorAll('#art-hizli button').forEach(b => {
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      giris.value = CY.artikelEkleMetin ? CY.artikelEkleMetin(giris.value, b.dataset.artEkle) : `${b.dataset.artEkle} ${giris.value.trim()}`;
      giris.focus();
    });
  });
  document.querySelectorAll('.umlaut button').forEach(b => {
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      const s = giris.selectionStart ?? giris.value.length, e = giris.selectionEnd ?? s;
      giris.value = giris.value.slice(0, s) + b.dataset.c + giris.value.slice(e);
      giris.setSelectionRange(s + 1, s + 1); giris.focus();
    });
  });
  $('#tanit-tamam').onclick = dene;
  $('#tanit-gec').onclick = devam;
  $('#tanit-biliyorum').onclick = () => zatenBiliyorum(kart, oge);
  giris.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.repeat && !e.isComposing) { e.preventDefault(); e.stopPropagation(); dene(); }
  });
  if (!tasModu) giris.focus({ preventScroll: true });
  if (D.ayar.sesOto && sesVar()) seslendir(ilkCevap(oge), 0.95, { oto: true });
}

function ikinciDogruMu(a) {
  return ['dogru', 'harf'].includes(a.ikinci?.sonuc.kod);
}

// Ekranda yanlış olarak duran cevap: ikinci deneme de tutmadıysa odur, yoksa ilk cevap.
function yanlisGirdi(a) {
  return a.ikinci && !ikinciDogruMu(a) ? a.ikinci.girdi : a.girdi;
}

// Otomatik kişisel hata kartındaki soru, asıl ünite dosyasındaki soruya itiraz olarak kaydedilir.
function itirazKaydi(a) {
  const k = a.oge.kaynak;
  return { t: new Date().toISOString(), c: k?.kart || a.kart.id, i: k ? k.oge : a.oge.id,
    dosya: k?.dosya || a.kart.unite.dosya, satir: a.oge.satir || 0,
    bolum: a.kart.baslik || TUR_AD[a.kart.tur], soru: a.oge.soru || a.oge.iskelet || '', girdi: yanlisGirdi(a), beklenen: a.oge.cevap };
}

// "Cevabım da doğru": itiraz geri-bildirim/itirazlar.jsonl dosyasına yazılır; ajan inceleyip geçerliyse alternatif ekler.
async function itirazEt(a, btn) {
  btn.disabled = true;
  const kayit = itirazKaydi(a);
  // Koçun kartı depoda değil: ajana bildirilmez, yalnız bu cevap doğru sayılır.
  const kocKarti = String(kayit.c).startsWith('hatalarim:koc:');
  try { if (!kocKarti) await api('/api/itiraz', kayit); }
  catch { btn.disabled = false; return toast('Bildirim kaydedilemedi'); }
  btn.textContent = kocKarti ? 'Doğru sayıldı ✓' : 'Bildirildi ✓';
  // İkinci cevaba itiraz ilk cevabı doğru yapmaz: puan sınırı ve istatistik ilk cevaba göre kalır.
  const ikinciye = Boolean(a.ikinci && !ikinciDogruMu(a));
  if (ikinciye) a.ikinciItiraz = true; else a.itiraz = true;
  toast(kocKarti ? 'Bu cevap doğru sayıldı. Konu hatalıysa Ayarlar → Koç bölümünden kaldırabilirsin.' : 'Not alındı. Ajan inceleyip geçerliyse kabul edilen cevaplara ekleyecek.', 3500);
  if (D.oturum?.pratik) { if (!ikinciye) a.sonuc.kod = 'dogru'; return; }
  a.oneri = Math.min(3, puanSiniri(a).maks);
  document.querySelectorAll('.puan button').forEach(b => {
    if (+b.dataset.g <= puanSiniri(a).maks) b.disabled = false;
    b.classList.toggle('oneri', +b.dataset.g === a.oneri);
  });
  const uyariEl = $('.bos-uyari');
  if (uyariEl && !ikinciye) { uyariEl.hidden = true; uyariEl.remove?.(); }
  puanaOdaklan(a);
}

function benzerSoruyuSec(a) {
  if (a.kart.tur !== 'kural' || a.benzerYapildi || a.sonuc.kod === 'dogru') return null;
  const soru = oge => N(oge.soru || oge.iskelet).toLowerCase();
  const onceki = soru(a.oge), st = D.durum.get(a.kart.id), son = st?.ogeSon || {}, puan = st?.ogePuan || {};
  const gorulen = turGorulduOku(a.kart.id);
  const kova = x => puan[x.id] <= 2 ? 0 : son[x.id] === undefined ? (gorulen.has(x.id) ? 2 : 1) : 3;
  const uretim = x => (tamCumleMi(x) ? 0 : 1);
  const karma = x => fnv(`${a.kart.id}:benzer:${x.id}:${a.oge.id}:${st?.tekrar || 0}`);
  return kalanOgeler(a.kart).filter(oge => soru(oge) !== onceki)
    .sort((x, y) => kova(x) - kova(y)
      || (son[x.id] ?? -1) - (son[y.id] ?? -1)
      || uretim(x) - uretim(y)
      || (karma(x) < karma(y) ? -1 : karma(x) > karma(y) ? 1 : 0))[0] || null;
}

function benzerdenDon() {
  const o = D.oturum;
  if (!o?.benzer) return;
  const tur = o.benzer;
  if (tur.tur) {
    const a = o.aktif;
    if (!a?.cevaplandi) return;
    if (a.sonuc.kod !== 'dogru' && !tur.tekrarlar.has(a.oge.id)) {
      tur.tekrarlar.add(a.oge.id);
      tur.sorular.push(a.oge);
    }
    tur.sira++;
    if (tur.sira >= tur.sorular.length) return kuralTuruBitir();
    tur.soru = { kart: tur.ana.kart, oge: tur.sorular[tur.sira] };
    window.scrollTo(0, 0);
    return kartGoster();
  }
  const ana = o.benzer.ana;
  o.benzer = null;
  window.scrollTo(0, 0);
  kartGoster(ana);
}

function kuralTuruBitir() {
  const o = D.oturum;
  if (!o?.benzer?.tur) return;
  o.benzer = null;
  window.scrollTo(0, 0);
  kartGoster();
}

function kuralTurSorulari(kart, oge, adet, ornekler = []) {
  if (!(adet > 0)) return [];
  const ornekIdler = new Set(ornekler);
  const st = D.durum.get(kart.id), son = st?.ogeSon || {}, puan = st?.ogePuan || {};
  const gorulen = turGorulduOku(kart.id);
  const kova = x => puan[x.id] <= 2 ? 0 : son[x.id] === undefined ? (gorulen.has(x.id) ? 2 : 1) : 3;
  const karma = x => fnv(`${kart.id}:tur:${x.id}:${st?.tekrar || 0}:${oge.id}`);
  const sirala = liste => liste.slice().sort((a, b) =>
    kova(a) - kova(b)
    || (son[a.id] ?? -1) - (son[b.id] ?? -1)
    || (karma(a) < karma(b) ? -1 : karma(a) > karma(b) ? 1 : 0));
  const adaylar = kalanOgeler(kart).filter(x => x.id !== oge.id);
  const ana = sirala(adaylar.filter(x => !ornekIdler.has(x.id)));
  const yedek = sirala(adaylar.filter(x => ornekIdler.has(x.id)));
  const secilen = [], secilenSet = new Set();
  const ekle = x => { if (secilen.length < adet && !secilenSet.has(x.id)) { secilen.push(x); secilenSet.add(x.id); } };
  const tamAna = ana.filter(tamCumleMi);
  const hedefTam = Math.min(tamAna.length, Math.ceil(adet / 2));
  for (let i = 0; i < hedefTam; i++) ekle(tamAna[i]);
  for (const x of ana) ekle(x);
  if (secilen.length < adet) {
    const eksikTam = Math.max(0, Math.ceil(adet / 2) - secilen.filter(tamCumleMi).length);
    for (const x of yedek.filter(tamCumleMi).slice(0, eksikTam)) ekle(x);
    for (const x of yedek) ekle(x);
  }
  return secilen;
}

const BASLIK_GIRDI_SINIR = 40;   // daha uzun girdi başlığa sığmaz; "Senin cevabın" fark satırında gösterilir

// Yanlış/neredeyse cevapta kısa girdi başlığa taşınır ("Yanlış — haben yazdın"); doğru, boş ve tanımada null.
function basliktakiGirdi(sonuc, girdi) {
  if (['dogru', 'bos', 'oz'].includes(sonuc.kod)) return null;
  const g = String(girdi ?? '').trim().replace(/\s+/g, ' ');
  return g && [...g].length <= BASLIK_GIRDI_SINIR ? g : null;
}

function sonucBaslik(sonuc, girdi) {
  const baslik = SONUC_YAZI[sonuc.kod][1];
  const g = basliktakiGirdi(sonuc, girdi);
  return g === null ? baslik : `${baslik} — <span class="yazdin" lang="de">${esc(g)}</span> yazdın`;
}

// Sonuç kutusu + Kural kutusu + katlanır Ayrıntı. Yanlış cevapta >> hatırlatmasının ilk satırı Kural kutusunda;
// not, kalan hatırlatma satırları, diğer kabul edilenler ve dikte anlamı Ayrıntı içinde. Kural kutusu yoksa
// yanlış cevabın notu (ve umlaut açıklaması) kutuda görünür kalır; doğru cevapta katlanır.
function sonucGovdesi(a) {
  const { oge, kart } = a;
  const { girdi, sonuc, siraNotu } = a.ikinci || a;
  const sinif = SONUC_YAZI[sonuc.kod][0];
  const tanima = oge.tip === 'tanima';
  const anlamaAsamasi = Boolean(a.anlamaAsamasi);
  const ozMod = tanima || anlamaAsamasi;
  const hatali = !['dogru', 'bos', 'oz'].includes(sonuc.kod);
  const gosterilen = anlamaAsamasi ? oge.soru : (sonuc.tam || oge.cevap);
  const fark = hatali ? farkHtml(girdi, sonuc.hedef, Boolean(oge?.virgulDuyarli)) : null;
  const dogruHtml = fark && sonuc.hedef === gosterilen
    ? fark.dogru
    : (ozMod ? esc(gosterilen) : (kart?.tur === 'kelime' ? artikelRenklendir(gosterilen) : esc(gosterilen)));
  const digerleri = ozMod ? [] : oge.cevaplar.filter(c => N(c) !== N(gosterilen));
  const hatirlatma = (kart?.hatirlatma || []).map(satirIci);
  const kuralVar = hatirlatma.length > 0 && sonuc.kod !== 'dogru' && sonuc.kod !== 'oz';
  const notAcik = sonuc.kod !== 'dogru' && !kuralVar;
  const buyukHarfNot = sonuc.kod === 'dogru' && !ozMod && buyukHarfHatirlatmasiMi(girdi, sonuc.hedef || gosterilen, oge)
    ? '<div class="not">Hatırlatma: Almancada isimler ve resmî Sie büyük harfle başlar.</div>' : '';
  const artHata = sonuc.kod === 'yanlis' ? globalThis.calismaYardim?.artikelHatasiMi?.(girdi, sonuc.hedef, karsilastir) : null;
  const artNotHtml = artHata ? (artHata.tur === 'yanlis_artikel'
    ? `<div class="not">Kelime doğru, sadece artikeli yanlış — doğrusu <span class="art art-${artHata.beklenen}">${artHata.beklenen}</span> (sen <b>${esc(artHata.yazilan)}</b> yazdın).</div>`
    : `<div class="not">Kelime doğru, ama artikel eksik — doğrusu <span class="art art-${artHata.beklenen}">${artHata.beklenen}</span>.</div>`) : '';
  const asamaNotHtml = anlamaAsamasi
    ? '<div class="not">Aşama 1/2 (Anlama) · Bu kelime S ≥ 7 güne ulaşınca otomatik Türkçe → Almanca üretime geçer.</div>' : '';
  const notlar = (sonuc.kod === 'umlautEksik' ? '<div class="not">Umlaut kelimeyi ya da biçimi değiştirir (schon ≠ schön, hatte ≠ hätte, Mutter ≠ Mütter).</div>' : '') +
    artNotHtml +
    asamaNotHtml +
    (oge.not ? `<div class="not">${esc(oge.not)}</div>` : '');
  const ornekCumle = kart?.tur === 'kelime' ? globalThis.calismaYardim?.ornekCumleBul?.(kart, oge) : null;
  const ornekHtml = ornekBaglamHtml(ornekCumle, 'ses-ornek', 'ses-esdizim');
  const kalanHatir = kuralVar ? hatirlatma.slice(1) : hatirlatma;
  const ayrinti = (notAcik ? '' : notlar) +
    (kalanHatir.length ? `<div class="hatir">${kalanHatir.join('<br>')}</div>` : '') +
    (digerleri.length && oge.tip !== 'bosluk' ? `<div class="alts">Diğer kabul edilenler <span lang="de">${digerleri.map(esc).join(' · ')}</span></div>` : '') +
    (oge.tip === 'dikte' ? `<div class="alts">Anlamı: ${esc(oge.soru)}</div>` : '');
  return `
    <div class="sonuc ${sinif}" aria-live="polite">
      <div class="baslik">${sonucBaslik(sonuc, girdi)}</div>
      ${siraNotu === 'sira' ? '<div class="not sira-notu">Sözcüklerin hepsi doğru, yalnız sıra farklı. Seninki de doğalsa <b>Cevabım da doğru</b> de.</div>' : siraNotu === 'fiil' ? '<div class="not sira-notu">Sözcüklerin hepsi doğru, fiilin yeri farklı. Ana cümlede çekimli fiil ikinci sıradadır; yan cümlenin fiili, Partizip II ve mastar sonda durur.</div>' : ''}
      ${fark && basliktakiGirdi(sonuc, girdi) === null ? `<div class="senin">Senin cevabın <span lang="de">${fark.senin}</span></div>` : ''}
      <div class="cevap"><span${ozMod ? '' : ' lang="de"'}>${dogruHtml}</span> <button class="ses simge" id="ses" aria-label="Dinle" title="Dinle">${SES_SVG}</button></div>
      ${ikinciDogruMu(a) ? `<div class="not">İkinci denemede buldun. İlk cevabın: <span lang="de">${esc(a.girdi)}</span></div>` : ''}
      ${buyukHarfNot}
      ${notAcik ? notlar : ''}
      ${ornekHtml}
    </div>
    ${kuralVar ? `<div class="kural"><span class="ik">Kural</span><p>${hatirlatma[0]}</p></div>` : ''}
    ${ayrinti ? `<details class="ayrinti"${sonuc.kod === 'dogru' ? ' open' : ''}><summary>Ayrıntı</summary>${ayrinti}</details>` : ''}`;
}

function kelimeIpucuKapat() {
  const kutu = $('#kelime-ipucu-kutu');
  if (kutu) {
    kutu.hidden = true;
    kutu.innerHTML = '';
  }
  document.querySelectorAll('.kelime-ipucu.secili').forEach(el => {
    el.classList?.remove('secili');
    el.setAttribute?.('aria-expanded', 'false');
  });
}

function puanSiniri(a) {
  const bos = a.sonuc.kod === 'bos';
  const yanlisKilit = (a.sonuc.kod === 'yanlis' || a.sonuc.kod === 'umlautEksik') && !a.itiraz;
  const ipucuKilit = !bos && !yanlisKilit && ((a.ipucuSeviye || 0) > 0 || Boolean(a.kelimeIpucuAcildi));
  const tasKilit = !bos && !yanlisKilit && !ipucuKilit && Boolean(a.taslaCevaplandi);
  const maks = (bos || yanlisKilit || ipucuKilit) ? 2 : tasKilit ? 3 : 4;
  const sebep = bos ? 'bos' : yanlisKilit ? 'yanlis' : ipucuKilit ? 'ipucu' : tasKilit ? 'tas' : null;
  return { maks, sebep };
}

// Ekran klavyesi görünür alanı küçültür; yakınlaştırma da küçülttüğü için ayrıca elenir.
function ekranKlavyesiAcikMi() {
  const v = window.visualViewport;
  return Boolean(v && v.scale <= 1.01 && document.documentElement.clientHeight - v.height > 150);
}

// Ekran klavyesi açıksa odak görünmez rakam alanına gider: klavye kapanmaz, 1–4 puan verir.
function puanaOdaklan(a) {
  if (!a.rakamla || !ekranKlavyesiAcikMi()) return $('.puan .oneri')?.focus({ preventScroll: true });
  $('#rakam-giris')?.focus({ preventScroll: true });
  $('.puan')?.scrollIntoView?.({ block: 'nearest' });
}

function sonucuGoster(o, a, sesAc = true) {
  kelimeIpucuKapat();
  const { sonuc, oge } = a;
  const giris = $('#giris');
  if (giris) { giris.blur(); giris.hidden = true; }
  if ($('.umlaut')) $('.umlaut').hidden = true;
  for (const s of ['#giris-ust', '#tas-alani', '#art-hizli', '#kademeli-ipucu']) {
    const el = $(s); if (el) el.hidden = true;
  }
  const tanima = oge.tip === 'tanima';
  const ozMod = tanima || Boolean(a.anlamaAsamasi);
  const hatali = !['dogru', 'bos', 'oz'].includes(sonuc.kod);
  const { maks: maksPuan, sebep: kilitSebep } = puanSiniri(a);
  if (a.oneri > maksPuan) a.oneri = maksPuan;
  const kilitUnvan = kilitSebep === 'bos' ? 'Boş cevaba verilemez'
    : kilitSebep === 'yanlis' ? 'Yanlış cevaba verilemez'
    : kilitSebep === 'ipucu' ? 'İpucu kullanıldığı için verilemez'
    : kilitSebep === 'tas' ? 'Kelime taşlarıyla cevaplandığı için Kolay kilitli'
    : '';
  const kilitUyariHtml = kilitSebep === 'bos' ? '<p class="bos-uyari">Boş cevaba yalnızca <b>Tekrar</b> veya <b>Zor</b> verilebilir.</p>'
    : kilitSebep === 'yanlis' && ikinciDogruMu(a) ? '<p class="bos-uyari">İlk cevabın yanlıştı: en fazla <b>Zor</b> verilebilir.</p>'
    : kilitSebep === 'yanlis' ? '<p class="bos-uyari">Yanlış cevaba yalnızca <b>Tekrar</b> veya <b>Zor</b> verilebilir. Cevabın geçerliyse <b>Cevabım da doğru</b> de.</p>'
    : kilitSebep === 'ipucu' ? '<p class="bos-uyari">İpucu kullanıldığı için en fazla <b>Zor</b> verilebilir.</p>'
    : kilitSebep === 'tas' ? '<p class="bos-uyari">Kelime taşlarıyla cevaplandı: en fazla <b>İyi</b> verilebilir (Kolay için klavyeyle yaz).</p>'
    : '';
  const gosterilen = (a.ikinci?.sonuc || sonuc).tam || oge.cevap;
  const sesMetni = tanima ? oge.soru : a.anlamaAsamasi ? ilkCevap(oge) : oge.tip === 'dikte' ? dikteMetni(oge) : gosterilen;
  const benzer = o.benzer || o.pratik || a.ekPratik ? null : benzerSoruyuSec(a);
  const puanlama = !o.pratik && !o.benzer && !a.ekPratik;
  a.rakamla = puanlama && ekranKlavyesiAcikMi();
  const aralikList = puanlama ? [1, 2, 3, 4].map(g => sureYaz(onizle(a.kart, g))) : [];
  let altlik;
  const puanAdlari = ozMod ? ['Bilemedim', 'Zorlandım', 'Bildim', 'Çok kolay'] : ['Tekrar', 'Zor', 'İyi', 'Kolay'];
  if (puanlama) altlik = `<div class="puan">
      ${puanAdlari.map((ad, i) => `<button class="k${i + 1} ${a.oneri === i + 1 ? 'oneri' : ''}" data-g="${i + 1}"${(i + 1) > maksPuan ? ` disabled title="${kilitUnvan}"` : ''}><b>${ad}</b><span>${aralikList[i]}<span class="klavye"> · <kbd>${i + 1}</kbd></span></span></button>`).join('')}${a.rakamla ? '<input id="rakam-giris" type="text" inputmode="numeric" autocomplete="off" tabindex="-1" aria-label="Puan: 1–4 arası rakam yaz">' : ''}
    </div>
    ${kilitUyariHtml}`;
  else if (tanima && (o.pratik || a.ekPratik)) altlik = `<div class="row"><button class="btn primary" id="bildim">Bildim <kbd>3</kbd></button><button class="btn" id="bilemedim">Bilemedim <kbd>1</kbd></button></div>`;
  else altlik = `<button class="btn primary" id="sonraki">${o.benzer?.tur ? 'Sonraki soru' : o.benzer ? 'Asıl karta dön' : a.ekPratik ? (o.kuyruk.length === 1 ? 'Sonucu gör' : 'Sonraki adım') : o.kuyruk.length === 1 ? 'Sonucu gör' : 'Sonraki soru'} <kbd>Enter</kbd></button>`;
  const kuralSonuc = a.kart?.tur === 'kural';
  const yildizUygun = typeof a.kart?.id === 'string' && Boolean(TUR_AD[a.kart.tur]);
  const sanalSoru = Boolean(a.aktifAdim?.sanalOge);
  const biliyorumSonucBtn = puanlama
    ? (kuralSonuc
      ? '<button class="btn" id="sonuc-biliyorum" type="button" title="Yalnızca bu soruyu havuzdan çıkar">Bu soruyu biliyorum</button>'
      : '<button class="btn" id="sonuc-biliyorum" type="button" title="Bu kartı olgun olarak kaydet">Zaten biliyorum</button>')
    : ((o.benzer?.tur || a.ekPratik) && kuralSonuc
      ? '<button class="btn" id="sonuc-biliyorum" type="button" title="Yalnızca bu soruyu havuzdan çıkar">Bu soruyu biliyorum</button>'
      : a.ekPratik
        ? '<button class="btn" id="sonuc-biliyorum" type="button" title="Bu kartı olgun olarak kaydet">Zaten biliyorum</button>'
        : '');
  const anaAksiyonlar = (globalThis.kocMotoru?.dugmeHtml(a) || '') + biliyorumSonucBtn +
    (hatali && !a.itiraz && !a.ikinciItiraz && !sanalSoru ? `<button class="btn" id="itiraz">${ikinciDogruMu(a) ? 'İlk cevabım da doğru' : 'Cevabım da doğru'}</button>` : '') +
    (yildizUygun ? yildizButonHtml(a.kart.id) : '');
  const digerAksiyonlar = (benzer ? '<button class="btn" id="benzer">Benzer soru</button>' : '') +
    (puanlama && kuralSonuc ? '<button class="btn" id="sonuc-tum-konu" type="button" title="Bu kural konusundaki tüm egzersizleri olgun olarak kaydet">Tüm konuyu biliyorum</button>' : '');
  const bm = globalThis.beceriMotoru;
  const hataAciklama = D.ayar.kisiselProgram !== false && hatali && !a.itiraz && typeof a.girdi === 'string' && a.girdi.trim()
    ? bm?.hataAcikla?.(yanlisGirdi(a), a.oge?.cevap, a.kart, a.oge)
    : null;
  if (hatali && !a.itiraz && hataAciklama?.konuId && o) {
    o.kisiselKonuHataSayisi = o.kisiselKonuHataSayisi || {};
    o.kisiselKonuHataSayisi[hataAciklama.konuId] = (o.kisiselKonuHataSayisi[hataAciklama.konuId] || 0) + 1;
  }
  const hataAtlaAnahtar = hataAciklama?.kalipAnahtar
    ? `kalip:${hataAciklama.kalipAnahtar}`
    : hataAciklama?.konuId
      ? `konu:${hataAciklama.konuId}`
      : null;
  const hataAtlandi = hataAtlaAnahtar ? bm?.oneriAtlandiMi?.(hataAtlaAnahtar) : false;
  const konuSecenekleri = bm?.haritaAl?.()?.konular || [];
  const profilAnlik = D.ayar.kisiselProgram !== false && hataAciklama ? kisiselProfilAl() : null;
  const konuHataAdet = (o?.kisiselKonuHataSayisi?.[hataAciklama?.konuId] || 0);
  const destekKontrol = hataAciklama?.konuId && bm?.onKosulKontroluGerekliMi
    ? bm.onKosulKontroluGerekliMi({
        konuId: hataAciklama.konuId,
        uniteId: a.kart?.unite?.id,
        kart: a.kart,
        oge: a.oge,
        profil: profilAnlik,
        D,
        tekrarlayanHata: konuHataAdet >= 1,
      })
    : null;
  const destekSun = Boolean(
    destekKontrol &&
    !destekKontrol.erkenKarsilasma &&
    !destekKontrol.atlandi &&
    hataAciklama?.konuId &&
    bm?.konuBilgisi?.(hataAciklama.konuId) &&
    !o?.pratik &&
    !o?.benzer &&
    !a.ekPratik
  );
  // Koç hazırken aynı işi yapan eski yerel sunucu düğmeleri gösterilmez.
  const eskiYz = globalThis.yzMotoru?.etkinMi?.() && !globalThis.kocMotoru?.hazirMi();
  const aktarimUyariHtml = a.aktarimYapiUyari
    ? `<p class="bos-uyari" id="aktarim-yapi-uyari"><b>Hedef yapı eksik:</b> ${esc(a.aktarimYapiUyari)}</p>`
    : '';
  const karsilastirmaHtml = hataAciklama?.karsilastirma
    ? `<div class="kisisel-karsilastirma">
        <span lang="de">${esc(hataAciklama.karsilastirma.sol)}</span>
        <span class="muted">↔</span>
        <span lang="de">${esc(hataAciklama.karsilastirma.sag)}</span>
        <span class="small muted karsilastirma-not">${esc(hataAciklama.karsilastirma.not)}</span>
      </div>`
    : '';
  const hemenFarkliBtn = (benzer && !destekSun)
    ? '<button class="btn" id="hemen-farkli-soru" type="button">Farklı soruyla hemen dene</button>'
    : '';
  const hataKutuHtml = hataAciklama && !hataAtlandi
    ? `<div class="kisisel-hata-kutu" id="kisisel-hata-aciklama" data-hata-turu="${esc(hataAciklama.hataTuru || 'anlam')}">
        <div class="kisisel-hata-baslik">
          <span class="hata-tur-rozet hata-tur-${esc(hataAciklama.hataTuru || 'anlam')}">${esc(hataAciklama.hataTuruEtiket || 'Anlam / yapı')}</span>
          <span>${esc(hataAciklama.kural || hataAciklama.baslik || 'Hata notu')}</span>
          <span class="kisisel-hata-fark" lang="de">${esc(hataAciklama.yanlisParca)} &rarr; ${esc(hataAciklama.dogruParca)}</span>
        </div>
        <p class="small">${esc(hataAciklama.neden)}</p>
        ${karsilastirmaHtml}
        ${destekKontrol?.erkenKarsilasma ? `<p class="kisa-destek-onizleme">Ön bilgi notu: ${esc(destekKontrol.erkenNot || destekKontrol.neden)}</p>` : ''}
        <div class="kisisel-hata-kontroller">
          ${destekSun ? '<button class="btn" id="kisa-destek-ac" type="button">Kısa destek (2–3 dk)</button>' : ''}
          ${hemenFarkliBtn}
          ${eskiYz ? '<button class="btn" id="yz-hata-acikla" type="button">YZ açıklaması al</button><button class="btn" id="yz-ek-alistirma" type="button">YZ geçici alıştırma</button>' : ''}
          ${konuSecenekleri.length && !globalThis.kocMotoru?.hazirMi() ? `<label class="small muted">Sınıfı düzelt: <select id="kisisel-hata-konu" aria-label="Hata sınıfını düzelt">
            <option value="">Otomatik (${esc(hataAciklama.konuId || 'genel')})</option>
            ${konuSecenekleri.map(k => `<option value="${esc(k.id)}"${k.id === hataAciklama.konuId ? ' selected' : ''}>${esc(k.ad || k.baslik)} (${esc(k.seviye || '')})</option>`).join('')}
          </select></label>` : ''}
          ${hataAtlaAnahtar ? '<button class="btn" id="kisisel-hata-atla" type="button">Öneriyi atla</button>' : ''}
        </div>
        ${eskiYz ? '<div id="yz-hata-cikti" class="small muted" style="margin-top:8px" role="status"></div>' : ''}
      </div>`
    : '';
  $('#alt').outerHTML = `${sonucGovdesi(a)}
    ${aktarimUyariHtml}
    ${yontemSonucNotuHtml(a)}
    ${altlik}
    ${anaAksiyonlar ? `<div class="kart-aksiyonlar row">${anaAksiyonlar}</div>` : ''}
    ${digerAksiyonlar ? `<details class="sonuc-diger"><summary>Diğer</summary><div class="row sonuc-diger-ic">${digerAksiyonlar}</div></details>` : ''}
    ${hataKutuHtml}`;
  $('#kisa-destek-ac')?.addEventListener('click', () => kisaDestekBaslat(a, destekKontrol));
  $('#hemen-farkli-soru')?.addEventListener('click', () => $('#benzer')?.click?.());
  const yzIstekCalistir = async tur => {
    const ciktiEl = $('#yz-hata-cikti');
    const ym = globalThis.yzMotoru;
    if (!ciktiEl || !ym) return;
    ciktiEl.textContent = 'İsteğe bağlı yanıt hazırlanıyor…';
    const beklenen = typeof a.oge?.cevap === 'string'
      ? a.oge.cevap
      : (a.oge?.almanca || (Array.isArray(a.oge?.cevaplar) ? a.oge.cevaplar[0] : '') || '');
    const soruMetni = a.oge?.soru || a.oge?.turkce || '';
    const seviyeHam = typeof uniteSeviyesi === 'function' ? uniteSeviyesi(a.kart?.unite || {}) : 'A1';
    const seviye = ['A1', 'A2', 'B1', 'B2'].includes(seviyeHam) ? seviyeHam : 'B2';
    const yuk = {
      seviye,
      konuId: hataAciklama?.konuId || '',
      konuAd: bm?.konuBilgisi?.(hataAciklama?.konuId)?.ad || hataAciklama?.kural || '',
      hedefYapi: hataAciklama?.kural || bm?.konuBilgisi?.(hataAciklama?.konuId)?.ad || 'Almanca gramer',
      soru: soruMetni,
      girdi: typeof a.girdi === 'string' ? yanlisGirdi(a) : '',
      beklenen,
    };
    const sonucYz = await ym.istekYap(tur, yuk, () => {
      if (tur === 'ek_alistirma') {
        return {
          seviye,
          hedefYapi: yuk.hedefYapi,
          alistirmalar: [{ soru: soruMetni || 'Doğru biçimi yeniden yazın', beklenen, ipucu: hataAciklama?.neden || '' }],
          geciciPratik: true,
          kaliciKartDegil: true,
        };
      }
      return {
        seviye,
        hedefYapi: yuk.hedefYapi,
        aciklama: hataAciklama?.neden || 'Beklenen biçimi kural notuyla karşılaştırın.',
        ipucu: `${hataAciklama?.yanlisParca || ''} → ${hataAciklama?.dogruParca || ''}`.trim(),
        kesinTaniDegil: true,
      };
    });
    const etiket = sonucYz.kaynak === 'yz'
      ? 'YZ önerisi (geçici · kesin tanı değil)'
      : `Yerel yedek (${sonucYz.neden || 'çevrimdışı/kapalı'})`;
    if (tur === 'ek_alistirma' && Array.isArray(sonucYz.veri?.alistirmalar)) {
      ciktiEl.innerHTML = `<p><b>${esc(etiket)}:</b></p><ul>${sonucYz.veri.alistirmalar.map(x => `<li>${esc(x.soru)} &rarr; <b>${esc(x.beklenen)}</b>${x.ipucu ? ` <span class="muted">(${esc(x.ipucu)})</span>` : ''}</li>`).join('')}</ul>`;
    } else if (sonucYz.veri) {
      ciktiEl.innerHTML = `<p><b>${esc(etiket)}:</b> ${esc(sonucYz.veri.aciklama || '')}${sonucYz.veri.ipucu ? `<br><span>${esc(sonucYz.veri.ipucu)}</span>` : ''}</p>`;
    }
  };
  $('#yz-hata-acikla')?.addEventListener('click', () => yzIstekCalistir('hata_aciklama'));
  $('#yz-ek-alistirma')?.addEventListener('click', () => yzIstekCalistir('ek_alistirma'));
  $('#kisisel-hata-konu')?.addEventListener('change', e => {
    const yeniKonu = e.target.value;
    if (!yeniKonu || !bm?.hataSinifDuzelt) return;
    bm.hataSinifDuzelt({ id: a.kayitId, t: Date.now(), c: a.kart.id, i: a.oge?.id }, yeniKonu);
    toast('Hata sınıfı güncellendi');
  });
  $('#kisisel-hata-atla')?.addEventListener('click', () => {
    if (hataAtlaAnahtar && bm?.oneriAtla) bm.oneriAtla(hataAtlaAnahtar);
    $('#kisisel-hata-aciklama')?.remove();
    toast('Öneri geçici olarak atlandı');
  });
  $('#koc-sor')?.addEventListener('click', () => globalThis.kocMotoru.ac());
  $('#sonraki')?.addEventListener('click', o.benzer ? benzerdenDon : a.ekPratik ? ekPratikAdimIlerle : pratikIlerle);
  // Tanıma kartında öz değerlendirme: serbest pratikte ve plandaki ek pratik (ör. zor liste) adımında.
  const ozIlerle = () => (a.ekPratik ? ekPratikAdimIlerle() : pratikIlerle());
  $('#bildim')?.addEventListener('click', () => { a.sonuc.kod = 'dogru'; ozIlerle(); });
  $('#bilemedim')?.addEventListener('click', () => { a.sonuc.kod = 'yanlis'; ozIlerle(); });
  $('#itiraz')?.addEventListener('click', e => itirazEt(a, e.currentTarget));
  $('#sonuc-biliyorum')?.addEventListener('click', () => (kuralSonuc ? soruyuBiliyorum(a.kart, a.oge) : zatenBiliyorum(a.kart, a.oge)));
  $('#sonuc-tum-konu')?.addEventListener('click', () => zatenBiliyorum(a.kart, a.oge, { tumKonu: true }));
  $('#yildiz')?.addEventListener('click', e => yildizDegistir(a.kart.id, e.currentTarget, a.oge?.id));
  $('#ses-ornek')?.addEventListener('click', e => seslendir(e.currentTarget.dataset.sesMetin));
  $('#ses-esdizim')?.addEventListener('click', e => seslendir(e.currentTarget.dataset.sesMetin));
  if (benzer) $('#benzer').onclick = () => {
    a.benzerYapildi = true;
    o.benzer = { ana: a, soru: { kart: a.kart, oge: benzer } };
    window.scrollTo(0, 0);
    kartGoster();
  };
  document.querySelectorAll('.puan button').forEach(b => b.onclick = () => puanla(+b.dataset.g));
  $('#ses').onclick = () => seslendir(sesMetni);
  if (sesAc && D.ayar.sesOto && !tanima) seslendir(sesMetni, 0.95, { oto: true });
  $('#rakam-giris')?.addEventListener('input', e => {
    const alan = e?.target || $('#rakam-giris'), rakam = alan.value.match(/[1-4]/)?.[0];
    alan.value = '';
    if (rakam) puanla(+rakam);
  });
  if (puanlama) puanaOdaklan(a);
  else ($('#sonraki') || $('#bildim'))?.focus({ preventScroll: true });
}

let _kisiselProfilOnbellek = { imza: '', simdi: 0, profil: null };
function kisiselProfilAl(zorla = false) {
  const bm = globalThis.beceriMotoru;
  if (!bm?.profilOlustur) return null;
  const durumYerel = bm.yerelDurumOku?.() || {};
  const duzeltmeSayi = Object.keys(durumYerel.hataDuzeltmeler || {}).length;
  const atlamaSayi = Object.keys(durumYerel.atlananOneriler || {}).length;
  const olaylar = Array.isArray(durumYerel.beceriOlaylari) ? durumYerel.beceriOlaylari : [];
  const olayDogruSayi = olaylar.reduce((s, o) => s + (o?.dogru ? 1 : 0), 0);
  const ilkOlay = olaylar[0];
  const sonOlay = olaylar[olaylar.length - 1];
  const olayImza = `${olaylar.length}|${olayDogruSayi}|${ilkOlay?.t || 0}|${sonOlay ? `${sonOlay.t}|${sonOlay.beceri}|${sonOlay.dogru ? 1 : 0}|${sonOlay.uniteId || ''}` : ''}`;
  const hikayeHam = (() => {
    try { return typeof localStorage !== 'undefined' ? (localStorage.getItem('hikaye-defteri-v1') || '') : ''; } catch { return ''; }
  })();
  const simdi = Date.now();
  const bugunNo = bm.gunNoYerel?.(simdi) ?? 0;
  const imza = `${D.kayitlar.length}:${D.sira.length}:${bugunNo}:${duzeltmeSayi}:${atlamaSayi}:${olayImza}:${hikayeHam.length}`;
  if (!zorla && _kisiselProfilOnbellek.imza === imza && _kisiselProfilOnbellek.profil) {
    return _kisiselProfilOnbellek.profil;
  }
  const hikayeKayitlar = (() => {
    try { return hikayeHam ? JSON.parse(hikayeHam) : []; } catch { return []; }
  })();
  const profil = bm.profilOlustur({
    kayitlar: D.kayitlar,
    durum: D,
    hikayeKayitlar,
    simdi,
    yerelDurum: durumYerel,
  });
  _kisiselProfilOnbellek = { imza, simdi, profil };
  return profil;
}

function kisaDestekBaslat(asilAktif, kontrol) {
  const bm = globalThis.beceriMotoru;
  const o = D.oturum;
  if (!bm || !kontrol?.hedefKonuId) return;
  const haricKey = asilAktif?.kart?.id ? `${asilAktif.kart.id}#${asilAktif.oge?.id ?? '0'}` : null;
  const ayirtSoru = kontrol.ayirtEtmeGerekli && kontrol.onKosulKonuId
    ? bm.ayirtEtmeSorusuSec({
        hedefKonuId: kontrol.hedefKonuId,
        onKosulKonuId: kontrol.onKosulKonuId,
        D,
        haricKey,
      })
    : null;

  const durum = {
    adim: ayirtSoru ? 'ayirt' : 'sorular',
    ayirtSoru,
    plan: ayirtSoru
      ? null
      : bm.kisaDestekPlaniHazirla({
          hedefKonuId: kontrol.hedefKonuId,
          onKosulKonuId: kontrol.onKosulKonuId,
          ayirtEtmeDogruMu: true,
          D,
          asilGorev: asilAktif ? { kart: asilAktif.kart, oge: asilAktif.oge } : null,
          adet: 3,
        }),
    indeks: 0,
    dogruSayisi: 0,
    yanitlandi: false,
    sonuc: null,
  };

  function destekDenetle(oge, girdi) {
    if (oge && typeof denetle === 'function') {
      const r = denetle(oge, girdi);
      return { dogru: ['dogru', 'harf'].includes(r.kod), yakin: ['umlaut', 'yazim', 'umlautEksik'].includes(r.kod), kod: r.kod };
    }
    return bm.cevapKarsilastir(girdi || '', oge?.cevaplar || oge?.cevap || '');
  }

  function umlautCubuguBagla(girdiEl) {
    if (!girdiEl) return;
    document.querySelectorAll('#kisa-destek-kutu .umlaut button').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => {
        const s = girdiEl.selectionStart ?? girdiEl.value.length, e = girdiEl.selectionEnd ?? s;
        girdiEl.value = girdiEl.value.slice(0, s) + b.dataset.c + girdiEl.value.slice(e);
        girdiEl.setSelectionRange(s + 1, s + 1);
        girdiEl.focus();
      });
    });
  }

  function asilGoreveDon() {
    if (o) {
      o.kisaDestekAcik = false;
      o._kisaDestekKapat = null;
    }
    if (durum.plan && bm.destekSonucuKaydet) {
      bm.destekSonucuKaydet({
        hedefKonuId: durum.plan.hedefKonuId,
        temelKonuId: durum.plan.onKosulKonuId,
        secilenKonuId: durum.plan.secilenKonuId,
        dogru: durum.dogruSayisi,
        toplam: durum.plan.sorular.length,
      });
    }
    if (o && asilAktif?.kart) {
      o.secilen = { kart: asilAktif.kart, oge: asilAktif.oge };
      o.aktif = null;
      o.kisaDestekTamam = true;
      kartGoster();
    } else {
      anaEkran();
    }
  }

  if (o) {
    o.kisaDestekAcik = true;
    o._kisaDestekKapat = asilGoreveDon;
  }

  const umlautHtml = `<div class="umlaut" style="margin-top:8px">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(c => `<button type="button" tabindex="-1" data-c="${c}">${c}</button>`).join('')}</div>`;

  function destekCiz() {
    if (durum.adim === 'ayirt' && durum.ayirtSoru) {
      const s = durum.ayirtSoru;
      $('#app').innerHTML = `<div class="panel kisa-destek" id="kisa-destek-kutu" data-adim="ayirt">
        <div class="row" style="justify-content:space-between;align-items:center">
          <span class="chip">Kısa kontrol (ön koşul)</span>
          <button class="btn" id="destek-asil-don" type="button">Asıl göreve dön</button>
        </div>
        <p class="small muted">Bu hızlı soru, temel adımın mı yoksa yeni kuralın mı destekleneceğini seçer. FSRS kaydını değiştirmez.</p>
        <div class="kisa-destek-soru"${s.oge?.tip === 'bosluk' ? ' lang="de"' : ''}>${esc(s.soruMetni)}</div>
        ${durum.yanitlandi ? `
          <div class="kisa-destek-sonuc ${durum.sonuc?.dogru ? 'ok' : 'bad'}">
            <b>${durum.sonuc?.dogru ? 'Temel yapı sağlam görünüyor' : 'Ön koşul desteğine yönlendiriliyor'}</b>
            <p class="small" style="margin:6px 0 0">Beklenen: <b lang="de">${esc(s.beklenen)}</b></p>
          </div>
          <div class="row" style="margin-top:12px">
            <button class="btn primary" id="destek-plana-gec" type="button">2–3 dk pratiğe geç <kbd>Enter</kbd></button>
          </div>` : `
          <div class="row" style="margin-top:10px">
            <input class="giris" lang="de" id="destek-girdi" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Almancasını yaz…" style="flex:1;min-width:200px">
            <button class="btn primary" id="destek-kontrol-btn" type="button">Kontrol et <kbd>Enter</kbd></button>
          </div>${umlautHtml}`}
      </div>`;
      $('#destek-asil-don')?.addEventListener('click', asilGoreveDon);
      const girdiEl = $('#destek-girdi');
      umlautCubuguBagla(girdiEl);
      girdiEl?.focus();
      const gonder = () => {
        const res = destekDenetle(s.oge, girdiEl?.value || '');
        durum.yanitlandi = true;
        durum.sonuc = res;
        durum.plan = bm.kisaDestekPlaniHazirla({
          hedefKonuId: kontrol.hedefKonuId,
          onKosulKonuId: kontrol.onKosulKonuId,
          ayirtEtmeDogruMu: res.dogru,
          D,
          asilGorev: asilAktif ? { kart: asilAktif.kart, oge: asilAktif.oge } : null,
          adet: 3,
        });
        destekCiz();
      };
      $('#destek-kontrol-btn')?.addEventListener('click', gonder);
      girdiEl?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); gonder(); } });
      $('#destek-plana-gec')?.addEventListener('click', () => {
        durum.adim = 'sorular';
        durum.yanitlandi = false;
        durum.sonuc = null;
        destekCiz();
      });
      $('#destek-plana-gec')?.focus();
      return;
    }

    const plan = durum.plan;
    const sorular = plan?.sorular || [];
    const bitti = durum.indeks >= sorular.length;
    const ilkMetin = plan?.ilkAdim?.metin || '';
    const curr = !bitti ? sorular[durum.indeks] : null;
    const destekOzeti = `Kısa destekte ${sorular.length} sorudan ${durum.dogruSayisi} tanesini doğru çözdün (FSRS kaydı değişmedi).`;
    $('#app').innerHTML = `<div class="panel kisa-destek" id="kisa-destek-kutu" data-adim="${bitti ? 'bitti' : 'soru'}">
      <div class="row" style="justify-content:space-between;align-items:center">
        <span class="chip">${esc(plan?.ilkAdim?.konuAd || 'Kısa destek')} · ${bitti ? 'Tamamlandı' : `${durum.indeks + 1}/${sorular.length}`}</span>
        <button class="btn" id="destek-asil-don" type="button">Asıl göreve dön</button>
      </div>
      ${ilkMetin ? `<div class="kisa-destek-ilk"><b>İlk adım (${esc(plan.ilkAdim.uniteBaslik || 'Özet')}):</b> ${esc(ilkMetin)}</div>` : ''}
      ${bitti ? `
        <p>${sorular.length ? `${esc(destekOzeti)} Asıl görevine devam edebilirsin.` : esc(plan?.mesaj || 'Hazır olduğunda asıl görevine dönebilirsin.')}</p>
        <div class="row" style="margin-top:12px">
          <button class="btn primary" id="destek-bitir-don" type="button">Asıl göreve dön <kbd>Enter</kbd></button>
        </div>` : `
        <div class="kisa-destek-soru"${curr.oge?.tip === 'bosluk' ? ' lang="de"' : ''}>${esc(curr.oge.soru)}</div>
        ${durum.yanitlandi ? `
          <div class="kisa-destek-sonuc ${durum.sonuc?.dogru ? 'ok' : 'bad'}">
            <b>${durum.sonuc?.dogru ? 'Doğru' : durum.sonuc?.yakin ? 'Neredeyse doğru (Umlaut/ß)' : 'Doğru biçim aşağıda'}</b>
            <p class="small" style="margin:6px 0 0"><span lang="de">${esc(curr.oge.cevap)}</span>${curr.oge.not ? ` — ${esc(curr.oge.not)}` : ''}</p>
          </div>
          <div class="row" style="margin-top:12px">
            <button class="btn primary" id="destek-sonraki" type="button">${durum.indeks + 1 >= sorular.length ? 'Bitir' : 'Sonraki soru'} <kbd>Enter</kbd></button>
          </div>` : `
          <div class="row" style="margin-top:10px">
            <input class="giris" lang="de" id="destek-girdi" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cevabı yaz…" style="flex:1;min-width:200px">
            <button class="btn primary" id="destek-kontrol-btn" type="button">Kontrol et <kbd>Enter</kbd></button>
          </div>${umlautHtml}`}`}
    </div>`;
    $('#destek-asil-don')?.addEventListener('click', asilGoreveDon);
    $('#destek-bitir-don')?.addEventListener('click', asilGoreveDon);
    $('#destek-bitir-don')?.focus();
    const gEl = $('#destek-girdi');
    umlautCubuguBagla(gEl);
    gEl?.focus();
    const yanitla = () => {
      const r = curr.oge?.tip === 'bosluk' && typeof denetle === 'function'
        ? destekDenetle(curr.oge, gEl?.value || '')
        : bm.cevapKarsilastir(gEl?.value || '', curr.oge.cevaplar || curr.oge.cevap);
      durum.yanitlandi = true;
      durum.sonuc = r;
      if (r.dogru) durum.dogruSayisi++;
      destekCiz();
    };
    $('#destek-kontrol-btn')?.addEventListener('click', yanitla);
    gEl?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); yanitla(); } });
    const sonrakiEl = $('#destek-sonraki');
    sonrakiEl?.addEventListener('click', () => {
      durum.indeks++;
      durum.yanitlandi = false;
      durum.sonuc = null;
      destekCiz();
    });
    sonrakiEl?.focus();
  }

  destekCiz();
}

// Cevaplanmış ek pratik adımının ölçüm ve takip kayıtları (FSRS'e yazmaz).
function ekPratikSonucIsle(o, a) {
  if (a.aktifAdim?.adimTuru === 'zor_kelime') zorPratikKaydet(a.kart?.id);
  const yardimsizMi = !a.olcumDisi && !a.taslaCevaplandi && !(a.ipucuSeviye > 0) && !a.kelimeIpucuAcildi && a.sonuc?.kod !== 'bos' && a.sonuc?.kod !== 'oz';
  const kod = a.sonuc?.kod;
  const gecerliDogru = kod === 'dogru' && !a.aktarimYapiUyari;
  ekPratikSonKaydet(a, gecerliDogru && yardimsizMi ? 'dogru' : (gecerliDogru || ['oz', 'umlaut', 'yazim'].includes(kod)) ? 'yardimli' : 'yanlis');
  const ilkAnahtar = `${a.kart.id}#${a.oge?.id ?? '0'}`;
  if (yardimsizMi && !o.gorulenIlkOge?.has?.(ilkAnahtar)) {
    o.gorulenIlkOge?.add?.(ilkAnahtar);
    o.yardimsizIlkToplam = (o.yardimsizIlkToplam || 0) + 1;
    if (gecerliDogru) o.yardimsizIlkDogru = (o.yardimsizIlkDogru || 0) + 1;
  }
  if (a.aktifAdim?.adimTuru === 'kalicilik' && a.aktifAdim.kalipAnahtar && globalThis.planlayiciMotor?.hataKalicilikSonucKaydet) {
    const sonucKod = gecerliDogru ? (yardimsizMi ? 'yardimsiz_dogru' : 'ipucuyla_dogru') : 'yanlis';
    globalThis.planlayiciMotor.hataKalicilikSonucKaydet({
      kalipAnahtar: a.aktifAdim.kalipAnahtar,
      asama: a.aktifAdim.kalicilikAsama,
      sonuc: sonucKod,
      ogeAnahtar: ilkAnahtar,
      simdi: Date.now(),
      depo: typeof localStorage !== 'undefined' ? localStorage : null,
    });
  }
}

// ekPratikSonucIsle'nin kalıcı depoya yazdıklarının önceki hâli; "Geri al" bunu geri yükler.
function ekPratikOncesiAl(a) {
  const adim = a.aktifAdim;
  const soruAnahtar = ekPratikSoruAnahtari(a);
  const ortak = { soruAnahtar, soruSon: D.ekPratikSon?.[soruAnahtar] };
  if (adim?.adimTuru === 'zor_kelime') return { ...ortak, kartId: a.kart.id, zorT: D.zorSonPratik?.[a.kart.id] };
  if (adim?.adimTuru !== 'kalicilik' || !adim.kalipAnahtar) return ortak;
  const depo = typeof localStorage !== 'undefined' ? localStorage : null;
  return { ...ortak, kalipAnahtar: adim.kalipAnahtar, takip: globalThis.beceriMotoru?.yerelDurumOku?.(depo)?.hataKalicilik?.[adim.kalipAnahtar] };
}

function ekPratikOncesiniYukle(once) {
  if (once?.soruAnahtar) {
    const harita = { ...(D.ekPratikSon || {}) };
    if (once.soruSon === undefined) delete harita[once.soruAnahtar]; else harita[once.soruAnahtar] = once.soruSon;
    ekPratikSonYaz(harita);
  }
  if (once?.kartId) {
    const harita = { ...(D.zorSonPratik || {}) };
    if (once.zorT === undefined) delete harita[once.kartId]; else harita[once.kartId] = once.zorT;
    D.zorSonPratik = harita;
    try { localStorage.setItem(zorPratikAnahtar(), JSON.stringify(harita)); } catch { /* yalnızca sıralama etkilenir */ }
  }
  if (once?.kalipAnahtar && once.takip) {
    const bm = globalThis.beceriMotoru, depo = typeof localStorage !== 'undefined' ? localStorage : null;
    const d = bm.yerelDurumOku(depo);
    d.hataKalicilik = { ...(d.hataKalicilik || {}), [once.kalipAnahtar]: once.takip };
    bm.yerelDurumYaz(d, depo);
  }
}

function ekPratikAdimIlerle() {
  kartMikTemizle();
  const o = D.oturum, a = o?.aktif;
  if (!o?.planli || !a?.cevaplandi || !a.ekPratik || o.benzer) return;
  if (a.ilerlendi) return;
  a.ilerlendi = true;
  o.yapilan++;
  ekPratikSonucIsle(o, a);
  o.kuyruk.shift();
  if (Array.isArray(o.planAdimlar)) o.planAdimlar.shift();
  o.geriAl = null;
  o.secilen = null;
  yarimOturumKaydet(o);
  kartGoster();
}

function pratikIlerle() {
  const o = D.oturum, a = o?.aktif;
  if (!o?.pratik || !a?.cevaplandi || o.benzer) return;
  o.yapilan++;
  if (yildizliMi(a.kart?.id)) zorPratikKaydet(a.kart.id);
  if (a.sonuc.kod === 'dogru') o.dogru++;
  else {
    const k = a.kart;
    const konu = `${uniteEtiketi(k.unite)} · ${k.baslik || TUR_AD[k.tur]}`;
    const hatalar = o.pratik.hatalar;
    hatalar.set(konu, (hatalar.get(konu) || 0) + 1);
  }
  if (o.pratik.kontrol && globalThis.beceriMotoru?.beceriOlayiKaydet) {
    const dogruMu = a.sonuc.kod === 'dogru';
    const depo = typeof localStorage !== 'undefined' ? localStorage : null;
    globalThis.beceriMotoru.beceriOlayiKaydet({ beceri: 'kontrol', dogru: dogruMu, yardimsiz: true, uniteId: o.pratik.uniteId || a.kart?.unite?.id || null, depo });
  }
  o.kuyruk.shift();
  kartGoster();
}

// Tekrar kaydı: yanlış cevapta girdi metni `g` olarak eklenir (hata analizi için); doğru/öz değerlendirme/boş girdide eklenmez.
function kayitOlustur(a, g, simdi) {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
  // Sunucu sınırları: 0 ≤ ms ≤ 1e8 (kart 27 saatten uzun açık kalabilir, saat geri gidebilir),
  // g en çok 200 kod noktası (UTF-16 ile kesmek vekil çiftini bölüp kaydı geçersiz kılardı).
  const ms = Number.isFinite(a.ms) ? Math.min(Math.max(0, Math.round(a.ms)), 1e8) : 0;
  const kod = a.sonuc?.kod;
  const kayit = { id, t: new Date(simdi).toISOString(), c: a.kart.id, i: a.oge.id, r: g, ok: kod, ms };
  let y = null;
  if (kod === 'biliyorum' || kod === 'oge_biliyorum') y = null;
  else if (kod === 'bos') y = 'cozum';
  else if (kod === 'oz' || a.anlamaAsamasi || a.oge?.tip === 'tanima') y = 'oz';
  else if ((a.ipucuSeviye || 0) > 0 || a.kelimeIpucuAcildi) y = 'ipucu';
  else if (a.taslaCevaplandi) y = 'tas';
  else if ('tasModu' in a || 'ipucuSeviye' in a || a.yardimBiliniyor === true) y = 'yok';
  if (y) kayit.y = y;
  const girdi = typeof a.girdi === 'string' ? a.girdi : '';
  if (!['dogru', 'oz', 'biliyorum', 'oge_biliyorum'].includes(kod) && girdi.trim()) kayit.g = [...girdi].slice(0, 200).join('');
  return kayit;
}

function biliniyorKaydet(kart, oge, ms = 0) {
  const kayit = kayitOlustur({ kart, oge, ms, sonuc: { kod: 'biliyorum' }, girdi: '' }, 4, Date.now());
  D.kayitlar.push(kayit);
  kayitUygula(kayit);
  kaydet(kayit);
  return kayit;
}

function yanlisSonrasiOnayGerekliMi(a, kart) {
  return Boolean(a && (a.cevaplandi || a.ilkDeneme) && a.kart === kart && ['yanlis', 'bos', 'umlautEksik'].includes(a.sonuc?.kod) && !a.itiraz);
}

function soruyuBiliyorum(hedefKart = null, hedefOge = null) {
  const o = D.oturum;
  if (!o || o.pratik || o.yoklama || (o.benzer && !o.benzer.tur)) return;
  const a = o.aktif;
  if (a?.puanlandi) return;
  const kart = hedefKart || a?.kart || o.benzer?.soru?.kart || o.kuyruk[0];
  if (!kart) return;
  if (kart.tur !== 'kural') return zatenBiliyorum(kart, hedefOge);
  const oge = hedefOge || a?.oge || o.benzer?.soru?.oge || o.secilen?.oge || ogeSec(kart);
  const kalanSayi = kalanOgeler(kart, true).filter(x => x.id !== oge.id).length;
  if (yanlisSonrasiOnayGerekliMi(a, kart) && typeof window.confirm === 'function') {
    if (!window.confirm('Cevabı göremeden üretemedin. Yine de bu soruyu „biliyorum“ olarak havuzdan çıkarmak istiyor musun?')) return;
  }
  if (a) a.puanlandi = true;
  o.uzat = false;
  o.geriAl = {
    ...planliGeriAlAnlikAl(o),
    eklenenIdler: [],
    secilen: o.benzer?.tur ? null : { kart, oge },
    benzer: o.benzer?.tur ? { ...o.benzer, sorular: [...o.benzer.sorular], tekrarlar: new Set(o.benzer.tekrarlar) } : null,
  };
  if (a?.ekPratik) {
    o.geriAl.ekPratikOnce = ekPratikOncesiAl(a);
    if (a.cevaplandi) ekPratikSonucIsle(o, a);
    ekPratikSonKaydet(a, 'biliyorum');
  }
  const ms = a ? Date.now() - a.basla : 0;
  const kayit = kayitOlustur({ kart, oge, ms, sonuc: { kod: 'oge_biliyorum' }, girdi: '' }, 4, Date.now());
  D.kayitlar.push(kayit);
  kayitUygula(kayit);
  kaydet(kayit);
  o.geriAl.eklenenIdler.push(kayit.id);
  if (kalanSayi === 0 || String(D.yildizOge?.[kart.id]) === String(oge.id)) bilineniZorListedenCikar(o, kart);
  if (kalanSayi === 0) {
    // Konudaki bütün sorular tek tek bilindi: kart da kapanır ki bilinen sorular vadesi gelince geri dönmesin.
    o.geriAl.eklenenIdler.push(biliniyorKaydet(kart, oge).id);
    if (o.benzer?.tur) o.benzer = null; else o.yapilan++;
    if (!o.ilkCevaplar.has(kart.id)) o.ilkCevaplar.set(kart.id, { kart, oge, kod: 'dogru' });
    o.sonOge[kart.id] = oge.id;
    o.secilen = null;
    oturumAdimCikar(o, kart, { tumunu: true });
    if (o.planli) {
      o.toplam = o.yapilan + o.kuyruk.length;
      yarimOturumKaydet(o);
    }
    toast('Bu soru havuzdan çıkarıldı; konunun son sorusuydu, konu tamamlandı');
    window.scrollTo(0, 0);
    return kartGoster();
  }
  if (o.benzer?.tur) {
    const tur = o.benzer;
    tur.sira++;
    if (tur.sira >= tur.sorular.length) {
      toast('Bu soru havuzdan çıkarıldı');
      return kuralTuruBitir();
    }
    tur.soru = { kart: tur.ana.kart, oge: tur.sorular[tur.sira] };
    toast('Bu soru havuzdan çıkarıldı');
    window.scrollTo(0, 0);
    return kartGoster();
  }
  o.secilen = null;
  if (a?.ekPratik) {
    // Ek pratik adımının sorusu sabittir: adım ilerler, aynı sorunun kalan ek adımları da çıkar.
    o.yapilan++;
    for (let idx = o.planAdimlar.length - 1; idx >= 0; idx--) {
      const ad = o.planAdimlar[idx];
      if (idx > 0 && !(ad?.ekPratik && ad.kart?.id === kart.id && ad.oge?.id === oge.id)) continue;
      o.planAdimlar.splice(idx, 1);
      o.kuyruk.splice(idx, 1);
    }
    o.toplam = o.yapilan + o.kuyruk.length;
  }
  if (o.planli) yarimOturumKaydet(o);
  toast(`Bu soru havuzdan çıkarıldı (${kalanSayi} soru kaldı)`);
  window.scrollTo(0, 0);
  kartGoster();
}

function zatenBiliyorum(hedefKart = null, hedefOge = null, secenek = {}) {
  const o = D.oturum;
  if (!o || o.pratik || o.benzer || o.yoklama) return;
  const a = o.aktif;
  const kart = hedefKart || a?.kart || o.kuyruk[0];
  if (!kart) return;
  if (a && a.kart === kart && a.puanlandi) return;
  const hamOge = hedefOge || a?.oge || o.secilen?.oge || ogeSec(kart);
  // Bağlam cümlesi gibi sanal sorular kayda kartın gerçek öğesiyle geçer.
  const oge = a?.aktifAdim?.sanalOge && hamOge === a.aktifAdim.sanalOge ? kart.ogeler[0] : hamOge;
  if (kart.tur === 'kural' && !secenek.tumKonu) {
    return soruyuBiliyorum(kart, oge);
  }
  if (hedefKart && !o.kuyruk.includes(kart)) return;
  if (yanlisSonrasiOnayGerekliMi(a, kart) && typeof window.confirm === 'function') {
    if (!window.confirm(kart.tur === 'kural'
      ? `Cevabı göremeden üretemedin. „${kart.baslik}“ kural konusundaki tüm egzersizler (${kart.ogeler?.length || 0} soru) 1 yıl sonrasına ertelenecek. Emin misin?`
      : 'Cevabı göremeden üretemedin. Yine de bu kartı „zaten biliyorum“ (1 yıl sonrasına) olarak kaydetmek istediğine emin misin?')) return;
  } else if (kart.tur === 'kural' && typeof window.confirm === 'function') {
    const sayi = kart.ogeler?.length || 0;
    if (!window.confirm(`„${kart.baslik}“ kural konusundaki tüm egzersizler (${sayi} soru) 1 yıl sonrasına ertelenecek. Emin misin?`)) return;
  }
  if (a && a.kart === kart) a.puanlandi = true;
  o.uzat = false;
  o.secilen = null;
  o.geriAl = {
    ...planliGeriAlAnlikAl(o),
    eklenenIdler: [],
  };
  if (a?.ekPratik) {
    o.geriAl.ekPratikOnce = ekPratikOncesiAl(a);
    if (a.cevaplandi) ekPratikSonucIsle(o, a);
    ekPratikSonKaydet(a, 'biliyorum');
  }
  const simdi = Date.now();
  const ms = a && a.kart === kart ? simdi - a.basla : 0;
  const kayit = biliniyorKaydet(kart, oge, ms);
  o.geriAl.eklenenIdler.push(kayit.id);
  bilineniZorListedenCikar(o, kart);
  o.yapilan++;
  if (!o.ilkCevaplar.has(kart.id)) o.ilkCevaplar.set(kart.id, { kart, oge, kod: 'dogru' });
  o.sonOge[kart.id] = oge.id;
  oturumAdimCikar(o, kart, a?.ekPratik ? { tumunu: true } : { ilkOnce: true });
  // Kalıp ↔ Dikte ikiz senkronizasyonu: aynı ünitedeki ikiz kart da otomatik olgun kaydedilir.
  let ikizKaydedildi = false;
  if (kart.tur === 'kalip' || kart.tur === 'dikte') {
    const hedefTur = kart.tur === 'kalip' ? 'dikte' : 'kalip';
    const ikiz = (kart.unite?.kartlar || []).find(k => k.tur === hedefTur && k.ogeler[0]?.cevap === oge.cevap);
    if (ikiz && kartDurumu(ikiz) !== 'olgun') {
      const ikizOge = ikiz.ogeler[0];
      const ikizKayit = biliniyorKaydet(ikiz, ikizOge);
      o.geriAl.eklenenIdler.push(ikizKayit.id);
      bilineniZorListedenCikar(o, ikiz);
      oturumAdimCikar(o, ikiz, { tumunu: true });
      ikizKaydedildi = true;
    }
  }
  if (o.planli) {
    o.toplam = o.yapilan + o.kuyruk.length;
    yarimOturumKaydet(o);
  }
  toast(ikizKaydedildi ? 'Kart ve dikte/kalıp ikizi „zaten biliyorum“ olarak kaydedildi' : 'Kart „zaten biliyorum“ olarak kaydedildi');
  window.scrollTo(0, 0);
  kartGoster();
}

function puanla(g) {
  const o = D.oturum, a = o?.aktif; if (!a || !a.cevaplandi || a.puanlandi || o.pratik || o.benzer || o.yoklama || a.ekPratik) return;
  const { maks: maksPuan, sebep: kilitSebep } = puanSiniri(a);
  if (g > maksPuan) {
    const mesaj = kilitSebep === 'bos' ? 'Boş cevaba İyi veya Kolay verilemez. Biliyorsan cevabı yazıp kontrol et.'
      : kilitSebep === 'yanlis' ? 'Yanlış cevaba İyi veya Kolay verilemez. Cevabın doğruysa „Cevabım da doğru“ düğmesini kullan.'
      : kilitSebep === 'ipucu' ? 'İpucu kullanıldığı için en fazla Zor verilebilir.'
      : 'Kelime taşlarıyla cevaplandığı için Kolay verilemez.';
    return toast(mesaj, 3500);
  }
  const yeniKural = !D.durum.has(a.kart.id);
  const simdiMs = Date.now();
  const ogrenmeAdimi = ogrenmeAdimiMi(D.durum.get(a.kart.id), g, simdiMs);
  a.puanlandi = true;
  document.querySelectorAll('.puan button').forEach(b => { b.disabled = true; });
  o.uzat = false;
  o.secilen = null;
  o.geriAl = {
    ...planliGeriAlAnlikAl(o),
    eklenenIdler: [],
  };
  const kayit = kayitOlustur(a, g, simdiMs);
  o.geriAl.eklenenIdler.push(kayit.id);
  D.kayitlar.push(kayit);
  kayitUygula(kayit);
  kaydet(kayit);
  o.yapilan++;
  const ilkKod = a.sonuc.kod === 'oz' ? (g >= 3 ? 'dogru' : 'yanlis') : a.itiraz ? 'dogru' : a.sonuc.kod;
  if (!o.ilkCevaplar.has(a.kart.id)) o.ilkCevaplar.set(a.kart.id, { kart: a.kart, oge: a.oge, kod: ilkKod });
  if (o.planli) {
    const ilkAnahtar = `${a.kart.id}#${a.oge.id}`;
    if (!o.gorulenIlkOge?.has?.(ilkAnahtar)) {
      o.gorulenIlkOge?.add?.(ilkAnahtar);
      if (kayit.y === 'yok') {
        o.yardimsizIlkToplam = (o.yardimsizIlkToplam || 0) + 1;
        if (kayit.ok === 'dogru') o.yardimsizIlkDogru = (o.yardimsizIlkDogru || 0) + 1;
      }
    }
  }
  o.sonOge[a.kart.id] = a.oge.id;
  o.kuyruk.shift();
  // Tekrar 3 kart, öğrenme adımı 4 kart sonra yeniden sorulur. Arada en az 2 kart kalmıyorsa öğrenme adımı
  // hemen ardı ardına sorulmaz; kart 10 dk'lık vadesiyle sonraki oturumda (ya da ertesi gün) gelir.
  const yenidenSor = g === 1 || (ogrenmeAdimi && o.kuyruk.length >= 2);
  const yenidenAra = g === 1 ? 3 : 4;
  if (yenidenSor) o.kuyruk.splice(Math.min(yenidenAra, o.kuyruk.length), 0, a.kart);
  if (o.planli && Array.isArray(o.planAdimlar)) {
    o.planAdimlar.shift();
    if (yenidenSor) {
      o.planAdimlar.splice(Math.min(yenidenAra, o.planAdimlar.length), 0, {
        id: `${g === 1 ? 'tekrar_yeniden' : 'ogrenme_adimi'}:${a.kart.id}`,
        kart: a.kart,
        oge: a.oge,
        ogeId: a.oge.id,
        adimTuru: 'tekrar',
        ekPratik: false,
        fsrsKayit: true,
      });
    }
    o.toplam = Math.max(o.toplam || 0, o.yapilan + o.kuyruk.length);
    yarimOturumKaydet(o);
  }
  if (D.ayar.kuralTur !== false && a.kart.tur === 'kural' && (yeniKural || g <= 2)) {
    const sorular = kuralTurSorulari(a.kart, a.oge, yeniKural ? 5 : 3, o.tanitimOrnekleri?.get(a.kart.id));
    if (sorular.length) o.benzer = { tur: true, ana: a, sorular, sira: 0, tekrarlar: new Set(), soru: { kart: a.kart, oge: sorular[0] } };
  }
  kartGoster();
}

function sonKaydiGeriAl() {
  const o = D.oturum, g = o?.geriAl;
  if (!o || !g) return;
  if (!geriAlmayiKuyrugaEkle(g.eklenenIdler)) return toast('Geri alma tarayıcıya kaydedilemedi. Son işlem korunuyor; yeniden dene.', 5000);
  const silinecek = new Set(g.eklenenIdler);
  D.kayitlar = D.kayitlar.filter(l => !silinecek.has(l.id));
  for (const id of silinecek) kuyruktanSil(KAYIT_ONEK + 'id:' + id);
  kaydet();
  durumuKur();
  if (g.yoklama) {
    D.oturum = null;
    toast('Yoklama kayıtları geri alındı');
    window.scrollTo(0, 0);
    ekranGoster('ana');
    return;
  }
  o.kuyruk = g.kuyruk;
  if (g.planAdimlar) o.planAdimlar = g.planAdimlar;
  if (g.toplam !== undefined) o.toplam = g.toplam;
  o.yapilan = g.yapilan;
  o.ilkCevaplar = g.ilkCevaplar;
  o.sonOge = g.sonOge;
  if (g.yardimsizIlkDogru !== undefined) o.yardimsizIlkDogru = g.yardimsizIlkDogru;
  if (g.yardimsizIlkToplam !== undefined) o.yardimsizIlkToplam = g.yardimsizIlkToplam;
  if (g.gorulenIlkOge) o.gorulenIlkOge = new Set(g.gorulenIlkOge);
  if (g.tanitildi) o.tanitildi = new Set(g.tanitildi);
  o.uzat = true;
  o.secilen = g.secilen || null;
  o.geriAl = null;
  o.benzer = g.benzer || null;
  // Yöntem adımları aynı adımda etkin durumu yeniden kullanır; geri alınan adım temiz başlasın.
  if (o.aktif?.ekPratik) o.aktif = null;
  ekPratikOncesiniYukle(g.ekPratikOnce);
  if (g.yildizOnce?.length) {
    D.ayar.yildizKelime = [...new Set([...(D.ayar.yildizKelime || []), ...g.yildizOnce.map(x => x.id)])];
    for (const x of g.yildizOnce) if (x.ogeId != null) yildizOgeKaydet(x.id, x.ogeId);
    ayarKaydet();
  }
  if (o.planli) yarimOturumKaydet(o);
  toast('Son işlem geri alındı');
  window.scrollTo(0, 0);
  kartGoster();
}

function bittiGeriAl() {
  if (!sonBitenOturum) return;
  const kurtarilan = sonBitenOturum;
  sonBitenOturum = null;
  D.oturum = kurtarilan;
  D.ekran = 'calis';
  $('header')?.classList?.add('odak-modu');
  document.body?.classList?.add('calisma-ekrani');
  sonKaydiGeriAl();
  if (D.oturum?.geriAl) { sonBitenOturum = D.oturum; D.oturum = null; }
}

function oturumOnerisi(cevaplar) {
  const konular = new Map();
  for (const { kart, oge, kod } of cevaplar) {
    if (kod === 'dogru') continue;
    const anahtar = kart.tur === 'kural' ? kart.id : kart.unite.id + ':' + kart.tur;
    if (!konular.has(anahtar)) konular.set(anahtar, { kart, yanlislar: new Set(), adet: 0 });
    const konu = konular.get(anahtar);
    konu.adet++;
    konu.yanlislar.add(oge);
  }
  const konu = [...konular.values()].sort((a, b) => b.adet - a.adet)[0];
  if (!konu) return null;
  const k = konu.kart;
  const kartlar = k.tur === 'kural' ? [k] : k.unite.kartlar.filter(c => c.tur === k.tur);
  const havuz = kartlar.flatMap(kart => kart.ogeler.map(oge => ({ kart, oge })));
  const sorular = havuz.filter(s => !konu.yanlislar.has(s.oge)).concat(havuz.filter(s => konu.yanlislar.has(s.oge))).slice(0, 5);
  return { baslik: `${uniteEtiketi(k.unite)} · ${k.baslik || TUR_AD[k.tur]}`, sorular };
}

function oturumOzeti(o, simdi = Date.now()) {
  const takilan = [];
  const gorulen = new Set();
  for (const { kart, oge, kod } of (o?.ilkCevaplar?.values?.() || [])) {
    if (!['yanlis', 'bos', 'umlautEksik'].includes(kod)) continue;
    const tanima = kart?.tur === 'tanima' || oge?.tip === 'tanima';
    const de = tanima ? String(oge?.soru || '') : ilkCevap(oge);
    const tr = tanima ? String(oge?.cevap || '') : String(oge?.soru || oge?.iskelet || '');
    const anahtar = `${de}|${tr}`;
    if (gorulen.has(anahtar)) continue;
    gorulen.add(anahtar);
    takilan.push({ de, tr });
  }
  const basla = o?.basla ?? Infinity;
  let yeniSayi = 0;
  const b = gunNo(simdi);
  const yarinBas = gunBasi(b + 1);
  const oburBas = gunBasi(b + 2);
  let yarinVade = 0;
  for (const k of D.sira) {
    const st = D.durum.get(k.id);
    if (!st) continue;
    if (st.ilk >= basla) yeniSayi++;
    if (!pasifMi(k) && st.vade >= yarinBas && st.vade < oburBas) yarinVade++;
  }
  return { takilan, yeniSayi, yarinVade };
}

function oturumBitti() {
  const o = D.oturum;
  sonBitenOturum = o?.geriAl && !o.pratik ? o : null;
  if (o?.planli) yarimOturumTemizle();
  D.oturum = null;
  // Oturumda biriken hatalardan yeni kişisel kart doğduysa sıradaki plana girsin.
  durumuKur();
  if (o?.pratik) {
    const konular = [...o.pratik.hatalar].sort((a, b) => b[1] - a[1]).slice(0, 3);
    const yuzde = o.yapilan ? Math.round(100 * o.dogru / o.yapilan) : 0;
    const kontrolUnite = o.pratik.kontrol && o.pratik.uniteId ? D.uniteler.find(u => u.id === o.pratik.uniteId) : null;
    const gorevBtnHtml = kontrolUnite?.yazmaGorevleri?.length
      ? `<button class="btn primary-soft" id="kontrol-gorev-ac" type="button">Ünite iletişim görevini aç</button>`
      : '';
    $('#app').innerHTML = `<div class="panel bitti">
      <h1 class="ekran-baslik">${esc(o.pratik.baslik)}</h1>
      <div class="bitti-ozet">
        <div><b>${o.dogru} / ${o.yapilan}</b><span>doğru cevap</span></div>
        <div><b>%${yuzde}</b><span>başarı oranı</span></div>
      </div>
      ${o.pratik.kontrol ? `<p class="small muted">Bu kontrol ipucusuz ve kelime taşsız yapıldı; FSRS kart aralığını değiştirmez, beceri profiline kaydedilir.</p>` : ''}
      ${konular.length ? `<p class="small muted">Yeniden bakabileceğin konular<br>${konular.map(([konu]) => esc(konu)).join('<br>')}</p>` : ''}
      <div class="row" style="justify-content:center">
        ${gorevBtnHtml}
        ${o.pratik.donus !== 'ana' ? `<button class="btn" id="pratik-tekrar">${o.pratik.donus === 'ilerleme' ? 'İlerlemeye dön' : o.pratik.donus === 'studyo' ? 'Stüdyoya dön' : o.pratik.donus === 'uniteler' ? 'Ünitelere dön' : 'Konu seçimine dön'}</button>` : ''}
        <button class="btn primary" id="ana">Bugün’e dön</button>
      </div>
    </div>`;
    $('#ana').onclick = () => ekranGoster('ana');
    $('#kontrol-gorev-ac')?.addEventListener?.('click', () => { if (kontrolUnite) konuAc(kontrolUnite, { kuralBaslik: true }); });
    const tekrar = $('#pratik-tekrar');
    if (tekrar) tekrar.onclick = () => ekranGoster(o.pratik.donus, o.pratik.donus === 'studyo' ? { sekme: 'dna' } : {});
    return;
  }
  const aktifSureMs = o ? Math.max(0, Date.now() - o.basla - (o.toplamDuraklatmaMs || 0)) : 0;
  const dk = o ? Math.max(1, Math.round(aktifSureMs / 6e4)) : 0;
  const ilk = [...(o?.ilkCevaplar?.values() || [])];
  const dogru = ilk.filter(x => x.kod === 'dogru').length;
  const yardimsizSayi = o?.planli ? (o.yardimsizIlkToplam || 0) : 0;
  const yardimsizDogru = o?.planli ? (o.yardimsizIlkDogru || 0) : 0;
  const sonrakiHedef = o?.plan?.sonrakiHedef || null;
  const oneri = oturumOnerisi(ilk);
  const ozet = oturumOzeti(o);
  const gosterilenTakilan = ozet.takilan.slice(0, 8);
  const kalanTakilan = ozet.takilan.length - gosterilenTakilan.length;
  const takilanHtml = gosterilenTakilan.length
    ? `<section class="bitti-takilan" aria-label="Takıldıkların">
        <h2>Takıldıkların</h2>
        <ul class="bitti-takilan-liste">
          ${gosterilenTakilan.map(x => `<li class="bitti-takilan-satir"><div class="bitti-takilan-metin"><b lang="de">${esc(x.de)}</b><span>${esc(x.tr)}</span></div><button class="ses simge" type="button" data-ozet-ses="${esc(x.de)}" aria-label="Dinle" title="Dinle">${SES_SVG}</button></li>`).join('')}
        </ul>
        ${kalanTakilan > 0 ? `<p class="small muted" style="margin:6px 0 0">+${kalanTakilan} daha</p>` : ''}
      </section>`
    : '';
  $('#app').innerHTML = `<div class="panel bitti">
    <h1 class="ekran-baslik">${o?.kuyruk.length ? 'Kısa oturum tamamlandı' : 'Çalışma tamamlandı'}</h1>
    <div class="bitti-ozet">
      <div><b>${o?.yapilan || 0}</b><span>cevap</span></div>
      <div><b>${dk} dk</b><span>oturum süresi</span></div>
      ${o?.planli && yardimsizSayi > 0
        ? `<div><b>${yardimsizDogru} / ${yardimsizSayi}</b><span>yardımsız ilk deneme</span></div>`
        : (ilk.length ? `<div><b>${dogru} / ${ilk.length}</b><span>ilk cevapta doğru</span></div>` : '')}
    </div>
    ${takilanHtml}
    <p class="small muted" id="bitti-yarin-ozet">${ozet.yeniSayi} yeni kart öğrendin · Yarın ${ozet.yarinVade} tekrar</p>
    ${sonrakiHedef ? `<p class="small" id="bitti-sonraki-hedef">Sıradaki hedef: <b>${esc(sonrakiHedef)}</b></p>` : ''}
    ${oneri ? `<p class="small muted">Sıradaki pratik · ${esc(oneri.baslik)}</p>` : ''}
    <div class="row" style="justify-content:center">
      ${sonBitenOturum ? '<button class="btn" id="bitti-geri-al" type="button">' + IKON.geriAl + ' Son kartı geri al</button>' : ''}
      ${globalThis.kocMotoru && ozet.takilan.length ? '<button class="btn" id="koc-oturum" type="button">Hatalarımı koça sor</button>' : ''}
      ${oneri ? `<button class="btn primary" id="oturum-pratik">Bu konudan ${oneri.sorular.length} soru çöz</button>` : ''}
      <button class="btn${oneri ? '' : ' primary'}" id="ana">Bugün’e dön</button>
    </div>
  </div>`;
  document.querySelectorAll?.('[data-ozet-ses]')?.forEach?.(btn => {
    btn.onclick = () => seslendir(btn.dataset.ozetSes);
  });
  $('#ana').onclick = () => ekranGoster('ana');
  $('#koc-oturum')?.addEventListener('click', () => globalThis.kocMotoru.ac('Bugünkü hatalarımın ortak nedenleri ne?'));
  $('#bitti-geri-al')?.addEventListener('click', bittiGeriAl);
  if (oneri) $('#oturum-pratik').onclick = () => pratikBaslat(oneri.sorular, oneri.baslik, 'ana');
  void globalThis.kocIcerik?.duzenliBak();
}

// ------------------------------------------------------------ sessiz mod & klavye & tema
const SESSIZ_ANAHTAR = 'almanca-sessiz-mod';
function sessizModMu() {
  try { return localStorage.getItem(SESSIZ_ANAHTAR) === '1'; } catch { return false; }
}
function sesDurdur() {
  try { globalThis.sesMotoru?.durdur?.(); } catch {}
  try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch {}
  document.querySelectorAll?.('.modal audio, .modal video')?.forEach?.(m => {
    try { m.pause?.(); m.muted = true; } catch {}
  });
}
function sessizDugmeGuncelle() {
  const acik = sessizModMu();
  document.documentElement?.toggleAttribute?.('data-sessiz', acik);
  const btn = $('#sessiz-btn');
  if (!btn) return;
  btn.classList?.toggle?.('on', acik);
  btn.setAttribute?.('aria-pressed', acik ? 'true' : 'false');
  btn.innerHTML = acik ? `${IKON.sesKapali}<span class="sessiz-yazi">Sessiz</span>` : IKON.sesAcik;
  const etiket = acik ? 'Sessiz mod etkin (sesli moda geçmek için tıkla)' : 'Sessiz modu aç (otomatik ses ve dikteleri ertele)';
  btn.title = etiket;
  btn.setAttribute?.('aria-label', etiket);
}
function sessizModAyarla(acik, secenek = {}) {
  const yeni = Boolean(acik);
  try { localStorage.setItem(SESSIZ_ANAHTAR, yeni ? '1' : '0'); } catch {}
  sessizDugmeGuncelle();
  let ertelenen = 0;
  if (yeni) {
    sesDurdur();
    if (D.oturum && secenek.oturumFiltrele !== false) {
      if (D.oturum.dikteOturumu) {
        D.oturum = null;
        if (secenek.yenidenCiz !== false) ekranGoster('ana');
        if (!secenek.sessizBildirim) toast('Sessiz mod açıldı — dikte oturumu beklemeye alındı');
        return;
      }
      if (!D.oturum.pratik && !D.oturum.yoklama) {
        const simdikiDikte = D.oturum.aktif?.kart?.tur === 'dikte' && !D.oturum.aktif.cevaplandi;
        ertelenen = oturumAdimFiltrele(D.oturum, k => k?.tur !== 'dikte');
        if (simdikiDikte) { D.oturum.secilen = null; kartGoster(); }
      }
    }
  } else {
    document.querySelectorAll?.('.modal audio, .modal video')?.forEach?.(m => { try { m.muted = false; } catch {} });
  }
  if ((D.ekran === 'ana' || D.ekran === 'studyo') && secenek.yenidenCiz !== false) ekranGoster(D.ekran);
  if (!secenek.sessizBildirim) {
    toast(yeni
      ? (ertelenen > 0 ? `Sessiz mod açık — oturumdaki ${ertelenen} dikte ertelendi` : 'Sessiz mod açık — sesler kapalı, dikteler ertelendi')
      : 'Sesli mod açık — seslendirme ve dikteler yeniden etkin');
  }
}
globalThis.sessizModMu = sessizModMu;
globalThis.sessizModAyarla = sessizModAyarla;
try { sessizDugmeGuncelle(); } catch {}
$('#sessiz-btn')?.addEventListener('click', () => sessizModAyarla(!sessizModMu()));

const TEMA_ANAHTAR = 'almanca-tema';
function temaUygula(secim) {
  if (document.documentElement?.setAttribute) {
    if (secim === 'light' || secim === 'dark') document.documentElement.setAttribute('data-theme', secim);
    else document.documentElement.removeAttribute('data-theme');
  }
  const btn = $('#tema-btn');
  if (btn) {
    btn.innerHTML = secim === 'dark' ? IKON.ay : secim === 'light' ? IKON.gunes : IKON.otoTema;
    const etiket = secim === 'dark' ? 'Koyu tema etkin (değiştirmek için tıkla)'
      : secim === 'light' ? 'Açık tema etkin (değiştirmek için tıkla)'
      : 'Sistem teması etkin (değiştirmek için tıkla)';
    btn.title = etiket;
    btn.setAttribute?.('aria-label', etiket);
  }
}
try { temaUygula(localStorage.getItem(TEMA_ANAHTAR)); } catch {}
$('#tema-btn')?.addEventListener('click', () => {
  const mevcut = document.documentElement.getAttribute('data-theme');
  const koyuMu = mevcut ? mevcut === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const yeni = koyuMu ? 'light' : 'dark';
  try { localStorage.setItem(TEMA_ANAHTAR, yeni); } catch {}
  temaUygula(yeni);
});

document.addEventListener('keydown', e => {
  if (document.querySelector('.modal')) return;
  if (D.ekran === 'ana' && e.key === 'Enter' && e.target === document.body) {
    const anaBtn = $('#kisisel-yarim-devam.primary') || $('#basla');
    if (anaBtn) { e.preventDefault(); anaBtn.click(); return; }
  }
  if (D.ekran !== 'calis') return;
  const o = D.oturum, a = o?.aktif;
  if (e.key === 'Escape') {
    const kutu = $('#kelime-ipucu-kutu');
    if (kutu && !kutu.hidden && kutu.innerHTML) { kelimeIpucuKapat(); return; }
    if (o?.kisaDestekAcik && typeof o._kisaDestekKapat === 'function') { o._kisaDestekKapat(); return; }
    oturumdanCik(); return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && (o?.geriAl || sonBitenOturum) && (!e.target.matches?.('input') || !e.target.value)) {
    e.preventDefault();
    if (o?.geriAl) sonKaydiGeriAl(); else bittiGeriAl();
    return;
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat && a && !a.cevaplandi && a.kart?.tur === 'dikte') {
    const tus = e.key.toLowerCase();
    if (tus === 'r') { e.preventDefault(); seslendir(dikteMetni(a.oge)); return; }
    if (tus === 'y') { e.preventDefault(); seslendir(dikteMetni(a.oge), 0.7); return; }
  }
  if (e.altKey && e.key.toLowerCase() === 'b' && !o?.pratik && (!o?.benzer || o.benzer.tur) && !o?.yoklama && !(a?.ekPratik && !a.oge)) {
    e.preventDefault();
    const hedef = a?.kart || o?.benzer?.soru?.kart || o?.kuyruk?.[0];
    if (hedef?.tur === 'kural') soruyuBiliyorum(); else zatenBiliyorum();
    return;
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat && e.key.toLowerCase() === 'i' && a && !a.cevaplandi) {
    e.preventDefault(); $('#ipucu-al')?.click?.(); return;
  }
  if (!a && o?.tanitTas?.tasModuAl?.() && !e.repeat && !e.isComposing) {
    if (e.key === 'Enter' && !e.target.closest?.('button, summary, a')) {
      e.preventDefault(); o.tanitTas.dene(); return;
    }
    if (e.key === 'Backspace' && !e.target.matches?.('input, textarea')) {
      e.preventDefault(); o.tanitTas.sonTasCikar(); return;
    }
  }
  if (a && !a.cevaplandi && a.tasModu && !e.repeat && !e.isComposing) {
    if (e.key === 'Enter' && !e.target.closest?.('button, summary, a') && $('#giris')?.value?.trim()) {
      e.preventDefault(); cevapla($('#giris').value); return;
    }
    if (e.key === 'Backspace' && !e.target.matches?.('input, textarea')) {
      e.preventDefault(); a.sonTasCikar?.(); return;
    }
  }
  if (o?.yoklama?.asama === 'soru' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && ['1', '2', '3', '4'].includes(e.key) && !e.target.matches?.('input, textarea')) {
    e.preventDefault(); globalThis.kelimeYoklama?.cevapla?.(+e.key - 1); return;
  }
  if (a?.dinleAnla && !a.cevaplandi && !e.repeat && ['1', '2', '3', '4'].includes(e.key) && !e.target.matches?.('input, textarea')) {
    e.preventDefault(); dinleAnlaSec(a.aktifAdim, +e.key - 1); return;
  }
  if (o?.artikelModu && a && !a.cevaplandi && !e.repeat && ['1', '2', '3'].includes(e.key)) {
    e.preventDefault(); artikelCevapla(['der', 'die', 'das'][+e.key - 1]); return;
  }
  if (a && !a.cevaplandi && (a.oge?.tip === 'tanima' || a.anlamaAsamasi) && e.key === 'Enter' && !e.repeat && !e.target.closest?.('button, summary, a')) {
    e.preventDefault(); cevapla(null); return;
  }
  if (!a?.cevaplandi) return;
  if (!e.repeat && (e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault(); $('#ses')?.click(); return;
  }
  if (o.pratik || o.benzer || a.ekPratik) {
    const ozDugme = e.repeat ? null : e.key === '1' ? $('#bilemedim') : e.key === '3' ? $('#bildim') : null;
    if (ozDugme) { e.preventDefault(); ozDugme.click(); return; }
    if (e.key === 'Enter' && !e.repeat && !e.target.closest?.('button, summary')) {
      e.preventDefault();
      if (o.benzer) benzerdenDon();
      else if (a.ekPratik) { if (a.sonuc?.kod === 'oz' && a.oge?.tip === 'tanima') a.sonuc.kod = 'dogru'; ekPratikAdimIlerle(); }
      else { if (a.sonuc?.kod === 'oz') a.sonuc.kod = 'dogru'; pratikIlerle(); }
    }
    return;
  }
  if (!e.repeat && e.key >= '1' && e.key <= '4') { e.preventDefault(); puanla(+e.key); }
  else if (!e.repeat && e.key === 'Enter' && !e.target.closest?.('button, summary')) { e.preventDefault(); puanla(a.oneri); }
});
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => {
  if (D.oturum?.planli && D.oturum.kuyruk?.length) yarimOturumKaydet(D.oturum);
  D.planStudyoDonus = null;
  D.oturum = null;
  ekranGoster(b.dataset.ekran);
});

// ------------------------------------------------------------ açılış
async function basla() {
  if (location.protocol === 'file:') {
    $('#app').innerHTML = `<div class="panel"><b>Bu sayfa doğrudan açılamaz.</b>
      <p>Klasördeki <code>calis.cmd</code> dosyasına çift tıkla; tarayıcı <code>http://localhost:8077</code> adresinde açılır.</p></div>`;
    return;
  }
  if (globalThis.senkron) await globalThis.senkron.baslat();
  if (globalThis.sesMotoru) await globalThis.sesMotoru.baslat();
  void globalThis.animasyonOynatici?.altKatalogHazirla?.()?.catch?.(() => null);
  kuyruguOku();
  kayitDurumunuGoster();
  try {
    const [icerik, kayitlar, ayar] = await Promise.all([
      api('/api/icerik'),
      api('/api/tekrarlar'),
      api('/api/ayarlar'),
      globalThis.beceriMotoru?.haritaHazirla?.()?.catch?.(() => null),
      globalThis.calismaYardim?.baglamHazirla?.()?.catch?.(() => null),
      globalThis.gramerLab?.hazirla?.()?.catch?.(() => null),
    ]);
    Object.assign(D.ayar, ayar || {});
    D.ayar.yildizKelime = Array.isArray(D.ayar.yildizKelime) ? [...D.ayar.yildizKelime] : [];
    D.uyarilar = [];
    D.uniteler = icerik.map(f => uniteAyristir(f.ad, f.metin));
    D.kartlar = new Map(); D.sira = [];
    for (const u of D.uniteler) for (const k of u.kartlar) { D.kartlar.set(k.id, k); D.sira.push(k); }
    globalThis.kelimeIpucu?.kur?.(D.uniteler);
    globalThis.calismaYardim?.ornekCumleIndeksiKur?.(D.uniteler, globalThis.okumaKutuphanesi?.PARCALAR);
    void globalThis.animasyonOynatici?.altKatalogHazirla?.()?.catch?.(() => null);
    kayitlariYukle(kayitlar);
    kayitHazir = true;
    kayitHata = false;
    kayitDurumunuGoster();
    ekranGoster('ana');
    kaydet();
    globalThis.senkron?.acilisSonrasi?.(async (manuel) => {
      const [yeniKayitlar, yeniAyar] = await Promise.all([api('/api/tekrarlar'), api('/api/ayarlar')]);
      Object.assign(D.ayar, yeniAyar || {});
      kayitlariYukle(yeniKayitlar);
      // Arka plandaki eşitleme yazıyı, ses kaydını veya süreli turu sıfırlamasın.
      if (D.ekran !== 'studyo' && (manuel || D.ekran !== 'calis')) ekranGoster(D.ekran);
    }, D.ayar);
    void globalThis.kocIcerik?.duzenliBak();
  } catch (e) {
    kayitHata = true;
    kayitDurumunuGoster();
    $('#app').innerHTML = `<div class="panel"><b>Sunucuya ulaşılamadı.</b><p class="muted">calis.cmd ile başlattığından emin ol. (${esc(e.message)})</p></div>`;
  }
}
document.addEventListener('DOMContentLoaded', basla);
