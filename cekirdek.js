'use strict';
const SES_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
const IKON = {
  gunes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>',
  ay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  otoTema: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor" stroke="none"/></svg>',
  geriAl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>',
  kitap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>',
  hedef: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>',
  zor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M13 2 3 14h9l-1 8 10-12h-9z"/></svg>',
  artikel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9h8M8 14h5"/></svg>',
  ara: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  mikrofon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg>',
  okuma: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  sprint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5"/><path d="M9 2h6"/></svg>',
  kalem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  sesAcik: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>',
  sesKapali: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>',
};
/* =====================================================================
   Almanca FSRS — İçerik: ../icerik/*.md (sunucu /api/icerik)
   Kayıt: her cevap /api/tekrar → ilerleme/tekrarlar-<pc>.jsonl
   Durum (stability/difficulty/due) her açılışta kayıtlardan yeniden hesaplanır.
   ===================================================================== */

// ------------------------------------------------------------ yardımcılar
const $ = (s, el = document) => el.querySelector(s);
const esc = globalThis.ortak.esc;
function fnv(s) { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
const DK = 6e4, SAAT = 36e5, GUN = 864e5, DEVIR_SAATI = 4;           // gün 04:00'te döner
function gunNo(t) { const off = new Date(t).getTimezoneOffset() * DK; return Math.floor((t - off - DEVIR_SAATI * SAAT) / GUN); }
function gunBasi(k) { const yaklasik = k * GUN + DEVIR_SAATI * SAAT; return yaklasik + new Date(yaklasik).getTimezoneOffset() * DK; }
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), ms); }
function sureYaz(gun) {
  if (gun < 1) return Math.max(1, Math.round(gun * 1440)) + ' dk';
  if (gun < 30) return Math.round(gun) + ' g';
  if (gun < 365) return (gun / 30).toFixed(gun < 60 ? 1 : 0).replace('.', ',') + ' ay';
  return (gun / 365).toFixed(1).replace('.', ',') + ' yıl';
}

// ------------------------------------------------------------ FSRS-6
const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
           1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
const FSRS = globalThis.ortak.fsrsFormul(W);
// Kişisel FSRS ağırlıkları (Ayarlar → FSRS'i kayıtlarıma göre ayarla). DECAY (W[20]) sabit kalır.
const VARSAYILAN_W = W.slice();
function fsrsAgirlikUygula() {
  const w = D.ayar?.fsrsW;
  const dogrula = globalThis.yontemMotoru?.agirlikGecerliMi;
  const gecerli = Array.isArray(w) && w.length === 21 && w.every(x => typeof x === 'number' && Number.isFinite(x) && x >= 0)
    && (!dogrula || dogrula(w));
  const kaynak = gecerli ? w : VARSAYILAN_W;
  for (let i = 0; i < 20; i++) W[i] = kaynak[i];
}

// ------------------------------------------------------------ durum
const VARSAYILAN_AYAR = {
  yeniLimit: 20, hedef: 0.9, sesOto: false, yeniSira: 'kural-once',
  pasif: [], ekYeni: {}, dikte: true, onceGoster: true, kuralTur: true,
  yukKoruma: true, ciftAsama: false, kisiselProgram: true,
  yontemAdimlari: true, hizOnerisi: true, yildizKelime: [],
};
const D = {
  uniteler: [], kartlar: new Map(), sira: [], uyarilar: [],
  kayitlar: [], durum: new Map(), ogeBilinen: new Map(),
  ayar: { ...VARSAYILAN_AYAR, yildizKelime: [] },
  oturum: null, ekran: 'ana',
  zorSonPratik: {},
  ekPratikSon: {},
  yildizOge: {},
};
globalThis.D = D;
const pasifMi = c => D.ayar.pasif.includes(c.unite.id);
function maksAralik() { return 3650; }
function aralikGun(S) { return Math.min(maksAralik(), Math.max(1, Math.round(FSRS.aralik(S, D.ayar.hedef)))); }

// Aralık bulanıklaştırma (FSRS "fuzz"; ts-fsrs/py-fsrs ile aynı bantlar). Aynı gün öğrenilen kartların
// hep aynı gün vadeye gelip yığılmasını önler. Kayıtlar her açılışta yeniden oynatıldığından rastgelelik
// kart kimliği + tekrar sayısından türetilir: her cihazda, her açılışta ve düğme önizlemesinde aynı sonuç.
const BULANIK_BANTLAR = [[2.5, 7, 0.15], [7, 20, 0.1], [20, Infinity, 0.05]];
function bulanikOran(tohum) {
  let h = 0x811c9dc5;
  for (const ch of String(tohum)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function bulanikSinirlar(gun, gecen) {
  let delta = 1;
  for (const [bas, son, oran] of BULANIK_BANTLAR) delta += oran * Math.max(Math.min(gun, son) - bas, 0);
  let alt = Math.max(2, Math.round(gun - delta));
  const ust = Math.min(Math.round(gun + delta), maksAralik());
  if (gun > gecen) alt = Math.max(alt, gecen + 1);
  return [Math.min(alt, ust), ust];
}
function bulaniklastir(gun, gecen, oran) {
  if (oran == null || gun < 2.5) return gun;
  const [alt, ust] = bulanikSinirlar(gun, gecen);
  return Math.floor(oran * (ust - alt + 1) + alt);
}
function bulanikTohum(kartId, st) { return `${kartId}:${st?.tekrar || 0}`; }

// Aynı gün öğrenme adımı: yeni bir karta ilk kez Zor/İyi verilince kart kalıcı aralığa geçmeden önce
// 10 dk sonra (oturumda birkaç kart sonra) bir kez daha sorulur; ikinci cevap FSRS'in kısa vadeli
// kararlılığıyla mezuniyet aralığını belirler. Kolay adımı atlar, Tekrar zaten 10 dk'ya döner.
// Kural kayıttan belirlenir (yeni alan yok): yalnız bu tarihten sonraki cevaplara uygulanır, böylece
// geçmiş kayıtların vadeleri değişmez ve tüm cihazlar aynı sonucu hesaplar.
const OGRENME_ADIMI_BASLANGIC = Date.parse('2026-12-24T00:00:00Z');
const OGRENME_ADIMI_DK = 10;
function ogrenmeAdimiMi(stOnce, g, t) {
  return !stOnce && (g === 2 || g === 3) && t >= OGRENME_ADIMI_BASLANGIC;
}

// tohum verilirse aralıklar bulanıklaştırılır; üç puan aynı oranı kullanır, sonra Zor ≤ İyi < Kolay korunur.
function araliklar(st, gecen, tohum = null) {
  const oran = tohum == null ? null : bulanikOran(tohum);
  const gec = st ? gecen : 0;
  const [zor, iyi, kolay] = [2, 3, 4].map(g => bulaniklastir(aralikGun(FSRS.adim(st || null, g, gec).S), gec, oran));
  const z = Math.min(zor, iyi);
  const i = Math.max(iyi, z + 1);
  return [z, i, Math.max(kolay, i + 1)];
}

// ------------------------------------------------------------ içerik ayrıştırıcı
function alternatifler(s) { return s.split(/\s\|\s/).map(x => x.trim()).filter(Boolean); }
function ilkCevap(oge) {
  const liste = Array.isArray(oge?.cevaplar) && oge.cevaplar.length ? oge.cevaplar : alternatifler(String(oge?.cevap ?? ''));
  return liste[0] || String(oge?.cevap ?? '');
}
function digerCevaplar(oge) {
  const liste = Array.isArray(oge?.cevaplar) && oge.cevaplar.length ? oge.cevaplar : alternatifler(String(oge?.cevap ?? ''));
  const ilk = liste[0];
  if (!ilk) return [];
  const gorulen = new Set([N(ilk)]);
  const out = [];
  for (let i = 1; i < liste.length; i++) {
    const k = N(liste[i]);
    if (k && !gorulen.has(k)) { gorulen.add(k); out.push(liste[i]); }
  }
  return out;
}
function ipucuAyir(s) {
  const m = s.match(/^(.*\S)\s*\(([^()]*)\)\s*$/);
  return m ? { govde: m[1], ipucu: m[2] } : { govde: s, ipucu: '' };
}
function boslukAyristir(govde) {
  const kapanis = govde.lastIndexOf('}');
  let cekirdek = govde, ipucu = '';
  const acilis = govde.lastIndexOf('(');
  if (/\)\s*$/.test(govde) && acilis > kapanis) { cekirdek = govde.slice(0, acilis).trim(); ipucu = govde.slice(acilis + 1, govde.lastIndexOf(')')).trim(); }
  const bosluklar = [];
  const parcalar = cekirdek.split(/\{([^{}]*)\}/);         // çift indeks: metin, tek: boşluk
  for (let i = 1; i < parcalar.length; i += 2) bosluklar.push(parcalar[i].split('|').map(x => x.trim()).filter(Boolean));
  // tam cümle varyantları (en çok 24)
  let tamlar = [''];
  parcalar.forEach((p, i) => {
    if (i % 2 === 0) tamlar = tamlar.map(t => t + p);
    else { const yeni = []; for (const t of tamlar) for (const a of bosluklar[(i - 1) / 2]) yeni.push(t + a); tamlar = yeni.slice(0, 24); }
  });
  let dolgular = [[]];
  for (const b of bosluklar) { const yeni = []; for (const d of dolgular) for (const a of b) yeni.push([...d, a]); dolgular = yeni.slice(0, 24); }
  const ekTamlar = [];
  const turlar = cekirdek.split(/(?=—)/);
  const boslukluTurIdx = turlar.map((t, i) => (/\{[^{}]*\}/.test(t) ? i : -1)).filter(i => i >= 0);
  if (turlar.length > 1 && boslukluTurIdx.length === 1) {
    const idx = boslukluTurIdx[0];
    for (const tam of tamlar) {
      const tur = (tam.split(/(?=—)/)[idx] || '').replace(/^—\s*/, '').replace(/\s*\([^()]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
      if (tur) ekTamlar.push({ h: tur, tam });
    }
  }
  return { parcalar, bosluklar, ipucu, tamlar, dolgular: dolgular.map(d => d.join(' ')), ekTamlar,
           iskelet: parcalar.map((p, i) => i % 2 ? '___' : p).join('') };
}
globalThis.boslukAyristir = boslukAyristir;

function uniteAyristir(dosya, metin) {
  const id = dosya.replace(/\.md$/i, '');
  const mNo = id.match(/\d+/);
  const no = mNo ? parseInt(mNo[0], 10) : null; // numarasız dosya (hatalarim.md) "Kişisel"dir
  const u = { id, dosya, no, baslik: id, konu: '', yazmaGorevleri: [], kartlar: [] };
  const konu = [], yazma = [], idler = new Set();
  let bolum = null, kural = null;
  const tekil = base => { let x = base, n = 2; while (idler.has(x)) x = base + '~' + n++; idler.add(x); return x; };
  const uyar = (no, m) => D.uyarilar.push(`${dosya}:${no}  ${m}`);

  metin.split(/\r?\n/).forEach((ham, i) => {
    const s = ham.trim(), satir = i + 1;
    if (/^#\s/.test(s)) { u.baslik = s.replace(/^#\s+/, ''); return; }
    if (/^##\s/.test(s)) {
      const b = s.replace(/^##\s+/, '');
      const m = b.match(/^kural\s*:\s*(.+)$/i);
      kural = null;
      if (m) {
        bolum = 'kural';
        const baslik = m[1].trim();
        kural = { id: tekil(`${id}:r:${fnv(baslik.toLowerCase())}`), unite: u, tur: 'kural', baslik, talimat: [], hatirlatma: [], ogeler: [], ogeIdler: new Set() };
        u.kartlar.push(kural);
      } else {
        const k = b.toLowerCase().replace(/ı/g, 'i');
        if (['konu', 'kelime', 'kalip', 'tanima', 'yazma'].includes(k)) bolum = k;
        else { bolum = '?'; uyar(satir, `bilinmeyen bölüm: "## ${b}"`); }
      }
      return;
    }
    if (bolum === 'konu') { konu.push(ham); return; }
    if (bolum === 'yazma') { yazma.push(ham); return; }
    if (!s || s.startsWith('//') || bolum === '?') return;
    if (!bolum) { uyar(satir, 'bölüm başlığından (##) önce satır'); return; }
    const notIdx = s.search(/\s#\s/);
    const govde = (notIdx >= 0 ? s.slice(0, notIdx) : s).trim();
    const not = notIdx >= 0 ? s.slice(notIdx).replace(/^\s#\s/, '').trim() : '';

    if (bolum === 'kelime' || bolum === 'kalip' || bolum === 'tanima') {
      const j = govde.indexOf(' = ');
      if (j < 0 || govde.includes('=>')) { uyar(satir, `"Almanca = Türkçe" biçiminde değil: ${s.slice(0, 60)}`); return; }
      const de = govde.slice(0, j).trim(), tr = govde.slice(j + 3).trim();
      const harf = { kelime: 'k', kalip: 'p', tanima: 't' }[bolum];
      const oge = bolum === 'tanima'
        ? { id: '0', tip: 'tanima', soru: de, cevap: tr, cevaplar: [tr], not, satir }
        : { id: '0', tip: 'cift', soru: tr, cevap: de, cevaplar: alternatifler(de), not, satir };
      u.kartlar.push({ id: tekil(`${id}:${harf}:${fnv(de.toLowerCase())}`), unite: u, tur: bolum, ogeler: [oge] });
      return;
    }
    // kural
    if (s.startsWith('>>')) { kural.hatirlatma.push(s.replace(/^>>\s*/, '')); return; }
    if (s.startsWith('>')) { kural.talimat.push(s.replace(/^>\s*/, '')); return; }
    let oge, anahtar;
    const ok = govde.indexOf('=>');
    if (ok >= 0) {
      const soru = govde.slice(0, ok).trim(), cevap = govde.slice(ok + 2).trim();
      if (!soru || !cevap) { uyar(satir, 'soru ya da cevap boş'); return; }
      oge = { tip: 'cift', soru, cevap: alternatifler(cevap)[0], cevaplar: alternatifler(cevap) };
      anahtar = soru;
    } else if (/\{[^{}]+\}/.test(govde)) {
      const b = boslukAyristir(govde);
      oge = { tip: 'bosluk', ...b, cevap: b.tamlar[0], cevaplar: b.tamlar };
      anahtar = b.iskelet;
    } else { uyar(satir, `kural satırında "=>" ya da {boşluk} yok: ${s.slice(0, 60)}`); return; }
    let oid = fnv(anahtar.toLowerCase().replace(/\s+/g, ' ')), n = 2;
    while (kural.ogeIdler.has(oid)) oid = oid + '~' + n++;
    kural.ogeIdler.add(oid);
    const virgulDuyarli = /kommasetzung|virgül/i.test(kural.baslik || '');
    kural.ogeler.push({ ...oge, id: oid, not, satir, ...(virgulDuyarli ? { virgulDuyarli: true } : {}) });
  });
  u.konu = konu.join('\n').trim();
  // Yalnız eksiksiz bir giriş varsa ayır. Diğer notlar eski biçimde okunur.
  const adim = u.konu.match(/^### İlk adım\n\*\*Hedef\*\* (.+)\n\*\*Örnek\*\* (.+)\n\*\*Anlamı\*\* (.+)\n\*\*Kural\*\* (.+)\n\*\*Sen dene\*\* (.+)\n\*\*Örnek yanıt\*\* (.+)/);
  if (adim) {
    const [blok, hedef, ornek, anlam, kural, soru, yanit] = adim;
    u.ilkAdim = { hedef, ornek, anlam, kural, soru, yanit };
    u.konu = u.konu.slice(blok.length).trim();
  }
  u.yazmaGorevleri = yazmaAyristir(yazma.join('\n'));
  u.kartlar = u.kartlar.filter(k => k.ogeler.length || (uyar(0, `boş kural bölümü: ${k.baslik}`), false));
  // Dikte: her kalıp cümlesi ayrıca dinlenip yazılır (Ayarlar'dan kapatılabilir).
  if (D.ayar.dikte !== false) {
    for (const k of u.kartlar.filter(x => x.tur === 'kalip')) {
      const oge = k.ogeler[0];
      if (/…|\.\.\./.test(oge.cevap)) continue;
      u.kartlar.push({ id: tekil(`${id}:d:${fnv(oge.cevap.toLowerCase())}`), unite: u, tur: 'dikte', ogeler: [{ ...oge, tip: 'dikte' }] });
    }
  }
  return u;
}
function yazmaAyristir(metin) {
  const gorevler = [];
  for (const satir of metin.split(/\r?\n/)) {
    const m = satir.match(/^###\s+(.+)$/);
    if (m) gorevler.push({ baslik: m[1].trim(), satirlar: [] });
    else if (gorevler.length) gorevler[gorevler.length - 1].satirlar.push(satir);
    else if (satir.trim()) gorevler.push({ baslik: 'Yazma görevi', satirlar: [satir] });
  }
  return gorevler.map(g => ({ baslik: g.baslik, metin: g.satirlar.join('\n').trim() }));
}
// Dikte için seslendirilecek metin: ilk alternatif, isteğe bağlı kelimeler okunur, "a/b" seçeneğinden ilki.
function dikteMetni(oge) {
  return alternatifler(oge.cevap)[0].replace(/[()]/g, '').replace(/([\p{L}'-]+)\/([\p{L}'-]+)/gu, '$1').replace(/\s+/g, ' ').trim();
}
const uniteEtiketi = u => u.no ? 'Ünite ' + u.no : u.baslik.replace(/\s*\([^()]*\)\s*$/, '');
const sesVar = () => Boolean('speechSynthesis' in window || globalThis.sesMotoru?.sesVar?.());
function artikelRenklendir(metin, not = '') {
  const plMi = /\(Pl\.\)|\(çoğul\)/i.test(String(metin || '')) || /\b(?:sadece çoğul|yalnız çoğul|çoğul ad|çoğul isim|Pl\.)/i.test(String(not || ''));
  return esc(metin).replace(/(^|\s|\/|\()((?:der|die|das))(?=\s+[A-ZÄÖÜ])/g,
    (m, on, art) => `${on}<span class="art art-${plMi && art === 'die' ? 'pl' : art}">${art}</span>`);
}

// ------------------------------------------------------------ cevap denetimi
const N = s => String(s).normalize('NFC')
  .replace(/[ıİ]/g, 'i').replace(/i\u0307/g, 'i')
  .replace(/[’‘`´]/g, "'").replace(/[„“”«»"]/g, ' ').replace(/[–—]/g, '-')
  .replace(/[.,!?;:()…¿¡\[\]]/g, ' ').replace(/(^|\s)-(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();
// Virgül/noktalı virgül duyarlı normalleştirme (Kommasetzung alıştırmaları için).
const NV = s => String(s).normalize('NFC')
  .replace(/[ıİ]/g, 'i').replace(/i\u0307/g, 'i')
  .replace(/[’‘`´]/g, "'").replace(/[„“”«»"]/g, ' ').replace(/[–—]/g, '-')
  .replace(/[.!?:()…¿¡\[\]]/g, ' ')
  .replace(/(^|\s)-(?=\s|$)/g, ' ')
  .replace(/\s*([,;])\s*/g, '$1 ')
  .replace(/\s+/g, ' ')
  .trim()
  .replace(/\s+([,;])/g, '$1');
function virgulKonumlari(s) {
  return NV(s).split(' ').filter(Boolean).map(p => (p.match(/[,;]+$/)?.[0] || '')).join('|');
}
const ilkKucuk = s => s ? s[0].toLowerCase() + s.slice(1) : s;
const katla = s => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const aksansiz = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
function lev(a, b) {             // Damerau (OSA): yer değiştirme = 1 hata
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  const d = Array.from({ length: m + 1 }, (_, i) => { const r = new Array(n + 1).fill(0); r[0] = i; return r; });
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    const c = a[i - 1] === b[j - 1] ? 0 : 1;
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[m][n];
}
// Yazım hatası toleransı: yalnız kelime gövdesinde, uzun kelimede, tek harf. Ek/çekim farkı (son 2 harf) HATA sayılır.
function yazimHatasiMi(a, b) {
  const x = a.split(' '), y = b.split(' ');
  if (x.length !== y.length) return false;
  let fark = 0;
  for (let i = 0; i < x.length; i++) {
    if (x[i] === y[i]) continue;
    fark++;
    const p = x[i], q = y[i];
    if (q.length < 6 || Math.abs(p.length - q.length) > 1 || lev(p, q) > 1) return false;
    if (p.length === q.length && q.startsWith('ge')) {   // Partizip II'de tek ünlü değişimi yazım değil, kök ünlüsü hatasıdır (gesangen ≠ gesungen)
      const k = [...p].findIndex((c, j) => c !== q[j]);
      if (k >= 0 && 'aeiouäöü'.includes(p[k]) && 'aeiouäöü'.includes(q[k])) return false;
    }
    let ortak = 0; while (ortak < p.length && p[ortak] === q[ortak]) ortak++;
    if (ortak >= q.length - 2) return false;
  }
  return fark > 0 && fark <= Math.max(1, Math.floor(y.length / 8));
}
const SIRA = { dogru: 0, harf: 1, umlaut: 2, yazim: 3, umlautEksik: 4, yanlis: 5, bos: 6 };
function umlautDurumu(al, bl) {
  const as = al.replace(/ß/g, 'ss'), bs = bl.replace(/ß/g, 'ss');
  let i = 0, j = 0, eksik = false;
  while (i < as.length && j < bs.length) {
    if (as[i] === bs[j]) { i++; j++; continue; }
    if ('äöü'.includes(bs[j])) {
      if (as.slice(i, i + 2) === katla(bs[j])) { i += 2; j++; continue; }
      if ('aou'.includes(as[i]) && aksansiz(bs[j]) === as[i]) { eksik = true; i++; j++; continue; }
    }
    if (aksansiz(as[i]) === aksansiz(bs[j])) { i++; j++; continue; }
    return null;
  }
  return i === as.length && j === bs.length ? (eksik ? 'umlautEksik' : 'umlaut') : null;
}
function karsilastir(girdi, hedef) {
  const a = N(girdi), b = N(hedef);
  if (!a) return 'bos';
  const al = a.toLowerCase(), bl = b.toLowerCase();
  if (al === bl) return 'dogru';
  if (katla(al) === katla(bl)) return 'umlaut';
  const uDurum = umlautDurumu(al, bl);
  if (uDurum) return uDurum;
  if (aksansiz(katla(al)) === aksansiz(katla(bl)) || aksansiz(al) === aksansiz(bl)) return 'umlaut';
  if (yazimHatasiMi(al, bl)) return 'yazim';
  return 'yanlis';
}
// Doğru sayılan cevapta cümle ortası Almanca isim veya resmî Sie/Ihnen/Ihr küçük yazılmışsa hatırlatma üretir.
function buyukHarfHatirlatmasiMi(girdi, hedef, oge) {
  const a = N(girdi), b = N(hedef);
  if (!a || !b || a === b) return false;
  const wa = a.split(' '), wb = b.split(' ');
  if (wa.length !== wb.length) return false;
  if (wb.length === 1) {
    const cumleBasi = !oge || oge.tip !== 'bosluk' || /(^|[.!?])[\s—–\-„"«]*$/.test(oge.parcalar?.[0] || '');
    return !cumleBasi && /^[A-ZÄÖÜ]/.test(wb[0]) && /^[a-zäöü]/.test(wa[0]);
  }
  const ham = String(hedef).trim().split(/\s+/).filter(t => N(t));
  for (let i = 1; i < wb.length; i++) {
    if (ham.length === wb.length && /[.!?]["»”)]*$/.test(ham[i - 1])) continue;
    if (/^[A-ZÄÖÜ]/.test(wb[i]) && /^[a-zäöü]/.test(wa[i])) return true;
  }
  return false;
}
// "a / b / c" cevabının kabul edilen açılımları. İlk parça tam cevaptır; sonrakiler:
// - ilk parça noktalama ile bitiyorsa her parça bağımsız cümledir ("Mir geht es gut. / Mir ist schlecht.");
// - ilk kelimesi ya da son kelimesi ilk parçayla aynı olan parça paralel tam alternatiftir ("Bis später / bis bald");
// - büyük harfle başlayan parça kendi başına da kabul edilir ("Zum Wohl / Prost");
// - öteki parçalar ilk parçanın sonundaki kelimelerin yerine geçer ("Ich hatte keine Zeit / keine Lust"
//   → "Ich hatte keine Lust"); kalan baş tek kelimeye inerse yalnız son kelime değişir ("Das ist halt / eben so."
//   → "Das ist eben so."). Baş kalmıyorsa parça tam alternatiftir ("der Chef / die Chefin").
//   Küçük harfli parça, başı olan bir cümlede tek başına asla kabul edilmez ("keine Lust").
// - içerik kelimesiyle başlayan çok kelimeli parça ortadaki tek kelimeyi değiştirir, kalanı ortak sondur
//   ("Ich stehe früh / spät auf." → "Ich stehe früh auf." ve "Ich stehe spät auf.").
// "…" içeren biçim açılmaz; "…" atılmış kopyası zaten varyantlar arasındadır.
const ISLEV = new Set(('der die das den dem des ein eine einen einem einer eines kein keine keinen keinem keiner '
  + 'mein meine dein deine sein seine ihr ihre unser unsere euer eure zum zur im am ins ans an auf in mit von zu '
  + 'bei nach aus für über unter vor hinter neben zwischen durch gegen ohne um sich').split(' '));
function egikParcalar(x) {
  const p = x.split(' / ').map(z => z.trim()).filter(Boolean);
  if (p.length < 2 || /…|\.\.\./.test(x)) return [];
  const son = (p[p.length - 1].match(/[.!?]+$/) || [''])[0];
  const noktali = z => (son && !/[.!?]$/.test(z) ? z + son : z);
  if (/[.!?]$/.test(p[0])) return p;
  const kelimeler = z => z.split(/\s+/).filter(Boolean);
  const sade = w => w.toLowerCase().replace(/[.!?,;:]+$/, '');
  const w0 = kelimeler(p[0]), n0 = w0.length;
  const out = [noktali(p[0])];
  const bagla = (bas, z) => {
    if (!bas.length || sade(bas[bas.length - 1]) === sade(kelimeler(z)[0])) return;   // baş yok ya da kelime tekrarı
    out.push(noktali(bas.join(' ') + ' ' + z));
  };
  for (const z of p.slice(1)) {
    const wz = kelimeler(z), k = wz.length;
    const buyuk = /^[A-ZÄÖÜ]/.test(z);
    if (sade(wz[0]) === sade(w0[0]) || sade(wz[k - 1]) === sade(w0[n0 - 1])) { out.push(noktali(z)); continue; }
    if (buyuk || k >= n0) out.push(noktali(z));
    if (!buyuk && n0 >= 2 && k > n0 && !ISLEV.has(sade(wz[0]))) {
      // Ne sondan ne ortadan değişimle açılan küçük harfli parça: eski tek kelime takası
      // ("Ich gehe / fahre nach Hause." → "Ich gehe nach Hause." ve "Ich fahre nach Hause.").
      for (const takas of [x.replace(/(\S+) \/ (\S+)/g, '$1'), x.replace(/(\S+) \/ (\S+)/g, '$2')]) {
        const t = kelimeler(takas);
        if (!t.some((w, i) => i > 0 && sade(w) === sade(t[i - 1]))) out.push(takas);
      }
    }
    if (k >= 2 && !ISLEV.has(sade(wz[0])) && (k < n0 || (buyuk && k <= 2))) {   // ortada tek kelime değişimi
      bagla(w0.slice(0, n0 - 1), z);
      out.push(noktali(p[0] + ' ' + wz.slice(1).join(' ')));
    }
    if (k >= n0) { if (buyuk && k <= 2) bagla(w0.slice(0, n0 - 1), z); continue; }
    const bas = w0.slice(0, n0 - k);
    if (k === 1 || bas.length >= 2) bagla(bas, z); else bagla(w0.slice(0, n0 - 1), z);
  }
  return out;
}
function varyantlar(cevap) {
  const out = new Set([cevap]);
  const temiz = z => z.replace(/\s+/g, ' ').replace(/ ([.!?,;:])/g, '$1').trim();
  const ekle = f => { for (const x of [...out]) { const y = f(x); if (y && y.trim()) out.add(temiz(y)); } };
  ekle(x => x.replace(/\s*(…|\.\.\.)\s*/g, ' '));
  // isteğe bağlı (…) grupları: ≤4 grupta bütün birleşimler, fazlasında hepsi/hiçbiri
  for (const x of [...out]) {
    const n = (x.match(/\([^()]*\)/g) || []).length;
    if (!n) continue;
    const maskeler = n <= 4 ? Array.from({ length: 1 << n }, (_, m) => m) : [0, (1 << n) - 1];
    for (const m of maskeler) {
      let i = 0;
      const y = x.replace(/\s*\(([^()]*)\)\s*/g, (_, ic) => ((m >> i++) & 1 ? ' ' + ic + ' ' : ' '));
      if (y.trim()) out.add(temiz(y));
    }
  }
  ekle(x => x.replace(/[()]/g, ''));                          // (…) var
  // tek kelimelik a/b/c zincirleri: her seçenek sırayla açılır ("der/die/das Kind")
  const sik = /[\p{L}'-]+(?:\/[\p{L}'-]+)+/gu;
  for (const x of [...out]) {
    const enCok = Math.max(0, ...(x.match(sik) || []).map(z => z.split('/').length));
    for (let i = 0; i < enCok; i++)
      out.add(temiz(x.replace(sik, z => { const q = z.split('/'); return q[Math.min(i, q.length - 1)]; })));
  }
  for (const x of [...out]) if (x.includes(' / ')) egikParcalar(x).forEach(z => out.add(temiz(z)));
  return [...out].slice(0, 60);
}
function denetle(oge, girdi) {
  const yazi = N(girdi).toLowerCase();
  if (!yazi) return { kod: 'bos', hedef: oge.cevap, tam: oge.cevap };
  const hedefler = oge.cevaplar.flatMap(c => varyantlar(c).map(h => ({ h, tam: h })));
  if (oge.tip === 'bosluk') {
    // cümle başındaki boşluk ({Mir} tut …): yalnız boşluğu yazarken küçük harf hata değil
    const cumleBasi = /(^|[.!?])[\s—–\-„"«]*$/.test(oge.parcalar[0]);
    oge.dolgular.forEach((dolgu, i) => {
      const bicimler = varyantlar(dolgu);
      if (cumleBasi) bicimler.push(...varyantlar(ilkKucuk(dolgu)));
      for (const h of bicimler) hedefler.push({ h, tam: oge.tamlar[i] });
    });
    for (const x of oge.ekTamlar || []) {
      for (const h of varyantlar(x.h)) hedefler.push({ h, tam: x.tam });
    }
  }
  let en = { kod: 'yanlis', hedef: oge.cevap, tam: oge.cevap };
  let mesafe = Infinity;
  for (const { h, tam } of hedefler) {
    let kod = karsilastir(girdi, h);
    let virgulHatasi = false;
    if (oge.virgulDuyarli && kod !== 'yanlis' && kod !== 'bos' && virgulKonumlari(girdi) !== virgulKonumlari(h)) {
      kod = 'yanlis';
      virgulHatasi = true;
    }
    if (kod === 'dogru') return { kod, hedef: h, tam };
    if (SIRA[kod] > SIRA[en.kod]) continue;
    const fark = lev(yazi.slice(0, 240), N(h).toLowerCase().slice(0, 240));
    if (SIRA[kod] < SIRA[en.kod] || fark < mesafe || (fark === mesafe && virgulHatasi && !en.virgulHatasi)) {
      en = virgulHatasi ? { kod, hedef: h, tam, virgulHatasi: true } : { kod, hedef: h, tam };
      mesafe = fark;
    }
  }
  if (en.kod === 'yanlis' && !oge.virgulDuyarli && oge.tip === 'cift' && globalThis.cevapYardim?.gecerliSiraEsdegeriMi) {
    for (const { h, tam } of hedefler) {
      if (globalThis.cevapYardim.gecerliSiraEsdegeriMi(girdi, h)) {
        return { kod: 'dogru', hedef: h, tam, esdegerSira: true };
      }
    }
  }
  return en;
}
const ONERI = { dogru: 3, harf: 3, umlaut: 2, yazim: 2, umlautEksik: 1, yanlis: 1, bos: 1, oz: 3 };
const SONUC_YAZI = {
  dogru: ['ok', 'Doğru'], harf: ['ok', 'Doğru'], umlaut: ['mid', 'Neredeyse — umlaut / ß hatası'],
  yazim: ['mid', 'Neredeyse — küçük yazım hatası'], umlautEksik: ['bad', 'Yanlış — umlaut eksik'], yanlis: ['bad', 'Yanlış'], bos: ['bad', 'Cevap'], oz: ['ok', 'Anlamı'],
};
// kelime düzeyinde fark: girdideki fazlalar <del>, doğru cevaptaki eksikler <ins>
function farkHtml(girdi, hedef, virgulDuyarli = false) {
  const a = girdi.trim().split(/\s+/).filter(Boolean), b = hedef.trim().split(/\s+/).filter(Boolean);
  const k = virgulDuyarli ? x => NV(x).toLowerCase() : x => N(x).toLowerCase();
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    L[i][j] = k(a[i]) === k(b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ia = new Set(), ib = new Set(); let i = 0, j = 0;
  while (i < a.length && j < b.length) { if (k(a[i]) === k(b[j])) { ia.add(i); ib.add(j); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return {
    senin: a.map((w, x) => ia.has(x) ? esc(w) : `<del>${esc(w)}</del>`).join(' '),
    dogru: b.map((w, x) => ib.has(x) ? esc(w) : `<ins>${esc(w)}</ins>`).join(' '),
  };
}

// ------------------------------------------------------------ kayıtlar → durum
function kayitUygula(l) {
  const kart = D.kartlar.get(l.c); if (!kart) return;
  const t = Date.parse(l.t), g = l.r; if (!(g >= 1 && g <= 4) || isNaN(t)) return;
  if (l.ok === 'oge_biliyorum') {
    if (l.i != null) {
      let kume = D.ogeBilinen.get(l.c);
      if (!kume) { kume = new Set(); D.ogeBilinen.set(l.c, kume); }
      kume.add(l.i);
    }
    return;
  }
  let st = D.durum.get(l.c);
  if (l.ok === 'biliyorum') {
    // Toplu "Zaten biliyorum" işaretlenen kartlar bir yıl sonra aynı güne yığılmasın diye bulanıklaştırılır.
    const aralik = bulaniklastir(365, st ? gunNo(t) - gunNo(st.son) : 0, bulanikOran(bulanikTohum(l.c, st)));
    st = {
      S: Math.max(st?.S || 0, 365),
      D: 1,
      tekrar: (st?.tekrar || 0) + 1,
      unutma: st?.unutma || 0,
      ilk: st ? st.ilk : t,
      son: t,
      sonPuan: 4,
      vade: gunBasi(gunNo(t) + aralik),
      biliyorum: !st ? true : !!st.biliyorum,
      kapali: true, // son söz "biliyorum": vadesi gelene dek ek pratikte de sorulmaz
      ogeSon: st?.ogeSon || {},
      ogePuan: st?.ogePuan || {},
      sonOgeId: st?.sonOgeId,
    };
    if (l.i != null) {
      st.ogeSon[l.i] = t;
      st.ogePuan[l.i] = 4;
      st.sonOgeId = l.i;
    }
    D.durum.set(l.c, st);
    return;
  }
  const adim = ogrenmeAdimiMi(st, g, t);
  const aralik = g === 1 || adim ? 0 : araliklar(st || null, st ? gunNo(t) - gunNo(st.son) : 0, bulanikTohum(l.c, st))[g - 2];
  if (!st) { st = { ...FSRS.adim(null, g), tekrar: 0, unutma: 0, ilk: t, son: t, ogeSon: {}, ogePuan: {} }; }
  else { Object.assign(st, FSRS.adim(st, g, gunNo(t) - gunNo(st.son))); if (g === 1) st.unutma++; }
  st.tekrar++; st.son = t; st.sonPuan = g; st.kapali = false;
  st.vade = g === 1 ? t + 10 * DK : adim ? t + OGRENME_ADIMI_DK * DK : gunBasi(gunNo(t) + aralik);
  if (l.i != null) {
    st.ogeSon[l.i] = t;
    (st.ogePuan = st.ogePuan || {})[l.i] = g; st.sonOgeId = l.i;
  }
  D.durum.set(l.c, st);
}
// Tekrarlanan hata kalıplarından üretilen kişisel kartları "Hatalarım" ünitesine yerleştirir.
// Kayıtlar uygulanmadan önce çalışır ki bu kartların kendi FSRS kayıtları da işlensin.
function otomatikHataKartlariniKur() {
  const kisisel = (D.uniteler || []).find(u => u.no === null);
  const uret = globalThis.planlayiciMotor?.otomatikHataKartlariUret;
  if (!kisisel || typeof uret !== 'function') return;
  const eskiler = new Map(kisisel.kartlar.filter(k => k.otomatik).map(k => [k.id, k]));
  let yeniler = [];
  try { yeniler = uret({ D, kayitlar: D.kayitlar }); } catch { yeniler = []; }
  // Var olan kart nesnesi korunur (açık oturumdaki başvurular bozulmasın), içeriği güncellenir.
  const kartlar = yeniler.map(y => Object.assign(eskiler.get(y.id) || {}, y, { unite: kisisel }));
  if (!kartlar.length && !eskiler.size) return;
  kisisel.kartlar = [...kisisel.kartlar.filter(k => !k.otomatik), ...kartlar];
  D.kartlar = new Map(); D.sira = [];
  for (const u of D.uniteler) for (const k of u.kartlar) { D.kartlar.set(k.id, k); D.sira.push(k); }
}
function durumuKur() {
  fsrsAgirlikUygula();
  D.durum = new Map();
  D.ogeBilinen = new Map();
  D.kayitlar.sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
  otomatikHataKartlariniKur();
  globalThis.kocIcerik?.kur();
  for (const l of D.kayitlar) kayitUygula(l);
}
function onizle(kart, g, simdi = Date.now()) {
  const st = D.durum.get(kart.id);
  if (g === 1) return 10 / 1440;
  if (ogrenmeAdimiMi(st, g, simdi)) return OGRENME_ADIMI_DK / 1440;
  return araliklar(st || null, st ? gunNo(simdi) - gunNo(st.son) : 0, bulanikTohum(kart.id, st))[g - 2];
}

// ------------------------------------------------------------ sunucu
async function api(yol, govde, signal) {
  if (globalThis.senkron?.pwaModu?.()) return globalThis.senkron.yerelApi(yol, govde);
  const r = await fetch(yol, govde === undefined ? { cache: 'no-store', signal } :
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde), signal });
  if (!r.ok) {
    const veri = await r.json().catch(() => null);
    const hata = new Error(veri?.hata || yol + ' ' + r.status);
    hata.durum = r.status;
    throw hata;
  }
  return r.json();
}
const ESKI_BEKLEYEN = 'almanca-bekleyen';
const KAYIT_ONEK = ESKI_BEKLEYEN + ':';
const RED_ONEK = 'almanca-reddedilen:';
const IPTAL_ONEK = 'almanca-geri-al:';
// Sunucunun kalıcı olarak reddettiği (4xx) kayıtlar: kuyruğu tıkamasınlar diye ayrı saklanır.
const KALICI_RED = new Set([400, 413, 415, 421]);
const bekleyen = new Map(), reddedilen = new Map();
const iptaller = new Map(), geriAlinanIdler = new Set();
const kayitAnahtari = l => l.id ? 'id:' + l.id : JSON.stringify([l.t, l.c, l.i, l.r, l.ok, l.ms]);
let kayitHazir = false, kayitHata = false, gonderim = null, yenidenDene;

function kayitDurumMesaji() {
  if (globalThis.senkron?.pwaModu?.()) return globalThis.senkron.durumMesaji(bekleyen.size, iptaller.size, kayitHazir);
  const n = bekleyen.size;
  const bellekte = [...bekleyen.values()].some(x => !x.tarayici);
  let mesaj = 'Kayıtlar yükleniyor…';
  if (n && bellekte) mesaj = `${n} kayıt bekliyor. Kaydedilene kadar bu sekmeyi kapatma.`;
  else if (n) mesaj = gonderim ? `${n} kayıt gönderiliyor…` : `${n} kayıt tarayıcıda bekliyor.`;
  else if (kayitHazir) mesaj = 'İlerleme çalışma klasörüne kaydedildi.';
  else if (kayitHata) mesaj = 'Çalışma klasöründeki kayıtlara ulaşılamadı.';
  if (iptaller.size) {
    const iptalMesaji = `${iptaller.size} geri alma ${gonderim ? 'gönderiliyor' : 'tarayıcıda bekliyor'}.`;
    mesaj = n ? mesaj + ' ' + iptalMesaji : iptalMesaji;
  }
  if (reddedilen.size) mesaj += ` ${reddedilen.size} kayıt sunucu tarafından reddedildi.`;
  return mesaj;
}

function kayitDurumunuGoster() {
  const el = $('#kayit-durum'), n = bekleyen.size + iptaller.size;
  const bellekte = [...bekleyen.values()].some(x => !x.tarayici);
  const uyari = bellekte || kayitHata || reddedilen.size > 0;
  const mesaj = kayitDurumMesaji();
  if (el.textContent !== mesaj) el.textContent = mesaj;
  el.classList.toggle('uyari-renk', uyari);
  $('#kayit-dene').hidden = !n || !!gonderim;
  const bari = $('.kayit-bari');
  if (bari?.classList) bari.classList.toggle('dikkat', uyari || n > 0);
  const rozet = $('#kayit-rozet');
  if (rozet) {
    const kisa = uyari ? 'Kayıt uyarısı' : n ? `${n} bekliyor` : kayitHazir ? 'Kaydedildi' : 'Yükleniyor';
    const yazi = rozet.querySelector?.('.rozet-yazi');
    if (yazi) { if (yazi.textContent !== kisa) yazi.textContent = kisa; }
    else if (rozet.textContent !== kisa) rozet.textContent = kisa;
    rozet.classList?.toggle('durum-uyari', uyari);
    rozet.classList?.toggle('durum-bekliyor', !uyari && n > 0);
    rozet.classList?.toggle('durum-ok', !uyari && !n && kayitHazir);
    rozet.title = mesaj;
    rozet.setAttribute?.('aria-label', mesaj);
  }
  globalThis.senkron?.rozetGuncelle?.();
}

function kayitReddet(anahtar, kayit) {
  kuyruktanSil(anahtar);
  const red = RED_ONEK + kayitAnahtari(kayit);
  reddedilen.set(red, kayit);
  try { localStorage.setItem(red, JSON.stringify(kayit)); } catch {}
}

function kuyrugaEkle(kayit) {
  if (geriAlinanIdler.has(kayit.id)) return;
  const anahtar = KAYIT_ONEK + kayitAnahtari(kayit);
  if (bekleyen.get(anahtar)?.tarayici) return;
  let tarayici = false;
  try {
    localStorage.setItem(anahtar, JSON.stringify(kayit));
    tarayici = true;
  } catch {}
  bekleyen.set(anahtar, { kayit, tarayici });
}

function kuyruguOku() {
  try {
    for (const anahtar of Object.keys(localStorage)) {
      if (anahtar.startsWith(IPTAL_ONEK)) {
        try {
          const idler = JSON.parse(localStorage.getItem(anahtar));
          if (Array.isArray(idler) && idler.length && idler.every(id => typeof id === 'string' && id.trim() && id.length <= 128)) {
            iptaller.set(anahtar, { idler });
            idler.forEach(id => geriAlinanIdler.add(id));
          }
        } catch {}
        continue;
      }
      if (anahtar.startsWith(RED_ONEK)) {
        try { reddedilen.set(anahtar, JSON.parse(localStorage.getItem(anahtar))); } catch {}
        continue;
      }
      if (!anahtar.startsWith(KAYIT_ONEK)) continue;
      try {
        const kayit = JSON.parse(localStorage.getItem(anahtar));
        if (kayit?.c && kayit.t) bekleyen.set(anahtar, { kayit, tarayici: true });
      } catch {}
    }
    for (const [anahtar, { kayit }] of bekleyen) if (geriAlinanIdler.has(kayit.id)) kuyruktanSil(anahtar);
    const eski = JSON.parse(localStorage.getItem(ESKI_BEKLEYEN) || '[]');
    if (!Array.isArray(eski)) return;
    for (const kayit of eski) kuyrugaEkle(kayit);
    if (eski.length && eski.every(l => bekleyen.get(KAYIT_ONEK + kayitAnahtari(l))?.tarayici)) {
      localStorage.removeItem(ESKI_BEKLEYEN);
    }
  } catch {}
}

function kuyruktanSil(anahtar) {
  bekleyen.delete(anahtar);
  try { localStorage.removeItem(anahtar); } catch {}
}

function geriAlmayiKuyrugaEkle(idler) {
  const benzersiz = [...new Set(idler)].filter(Boolean);
  if (!benzersiz.length) return true;
  const parcalar = [];
  for (let i = 0; i < benzersiz.length; i += 50) {
    parcalar.push(benzersiz.slice(i, i + 50));
  }
  const yazilan = [];
  for (const parca of parcalar) {
    const anahtar = IPTAL_ONEK + parca.join(',');
    try {
      localStorage.setItem(anahtar, JSON.stringify(parca));
      yazilan.push([anahtar, parca]);
    } catch {
      for (const [k] of yazilan) {
        try { localStorage.removeItem(k); } catch {}
      }
      return false;
    }
  }
  for (const [anahtar, parca] of yazilan) {
    iptaller.set(anahtar, { idler: parca });
    parca.forEach(id => geriAlinanIdler.add(id));
  }
  return true;
}

function kayitlariYukle(kayitlar) {
  kayitlar = kayitlar.filter(l => !geriAlinanIdler.has(l.id));
  const sunucudakiler = new Set(kayitlar.map(kayitAnahtari));
  for (const [anahtar, { kayit }] of bekleyen) {
    if (sunucudakiler.has(kayitAnahtari(kayit))) kuyruktanSil(anahtar);
  }
  D.kayitlar = [...kayitlar, ...[...bekleyen.values()].map(x => x.kayit)];
  durumuKur();
}

// Her kayıt, sunucu yazmayı onaylayana kadar tarayıcı kuyruğunda kalır.
function kaydet(kayit) {
  if (kayit) kuyrugaEkle(kayit);
  if (gonderim || (!bekleyen.size && !iptaller.size)) return gonderim;
  clearTimeout(yenidenDene);
  gonderim = (async () => {
    while (bekleyen.size || iptaller.size) {
      const geriAlma = iptaller.size > 0;
      const [anahtar, islem] = (geriAlma ? iptaller : bekleyen).entries().next().value;
      const siradaki = islem.kayit;
      if (!geriAlma && geriAlinanIdler.has(siradaki.id)) { kuyruktanSil(anahtar); continue; }
      const iptal = new AbortController();
      const sure = setTimeout(() => iptal.abort(), 8000);
      try {
        await api(geriAlma ? '/api/geri-al' : '/api/tekrar', geriAlma ? { idler: islem.idler } : siradaki, iptal.signal);
        if (geriAlma) {
          iptaller.delete(anahtar);
          try { localStorage.removeItem(anahtar); } catch {}
        } else kuyruktanSil(anahtar);
        kayitHata = false;
        kayitDurumunuGoster();
        globalThis.senkron?.pcKayitBildir?.();
      } catch (e) {
        // Kalıcı ret (4xx) yeniden denenmez; kayıt ayrılır, sıradakiler gönderilmeye devam eder.
        if (!geriAlma && KALICI_RED.has(e?.durum)) {
          kayitReddet(anahtar, siradaki);
          kayitDurumunuGoster();
          continue;
        }
        kayitHata = true;
        return;
      } finally {
        clearTimeout(sure);
      }
    }
  })().finally(() => {
    gonderim = null;
    kayitDurumunuGoster();
    if (bekleyen.size || iptaller.size) yenidenDene = setTimeout(() => kaydet(), 15000);
  });
  kayitDurumunuGoster();
  return gonderim;
}
$('#kayit-dene').onclick = () => kaydet();
window.addEventListener('online', () => kaydet());
document.addEventListener('visibilitychange', () => { if (!document.hidden) kaydet(); });

let ayarYazimi = Promise.resolve(true);
function ayarKaydet() {
  const ayar = { ...D.ayar };
  globalThis.senkron?.pcAyarDamgala?.(ayar);
  ayarYazimi = ayarYazimi.then(() => api('/api/ayarlar', ayar)).then(() => true, () => {
    toast('Ayarlar kaydedilemedi');
    return false;
  });
}

