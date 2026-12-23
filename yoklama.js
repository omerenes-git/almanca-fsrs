'use strict';
// Kelime yoklaması: bilinen ünite kelimelerini 10 soruluk hızlı kontrolle geçme.
globalThis.kelimeYoklama = (() => {
  const ORTAK = globalThis.ortak || (typeof require === 'function' ? require('./ortak.js') : null);
  const SORU_SAYISI = 10;
  const TOPLU_ESIK = 9;

  function tohumlu(tohum) {
    let s = (Number(tohum) >>> 0) || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 0x100000000;
    };
  }

  function anlamParcalari(metin) {
    return String(metin || '')
      .replace(/\([^()]*\)/g, '')
      .split(/\s+\/\s+/)
      .map(p => p.trim().toLocaleLowerCase('tr-TR').replace(/[.!?]+$/g, '').trim())
      .filter(Boolean);
  }

  function yeniKelimeler(unite, durum) {
    return (unite?.kartlar || []).filter(k => k.tur === 'kelime' && !durum?.has?.(k.id));
  }

  function uygunUnite(uniteler, durum, pasif = []) {
    const pasifSet = new Set(Array.isArray(pasif) ? pasif : []);
    for (const u of uniteler || []) {
      if (!u || pasifSet.has(u.id)) continue;
      if (yeniKelimeler(u, durum).length >= SORU_SAYISI) return u;
    }
    return null;
  }

  function sonrakiUygunUnite(mevcut) {
    const liste = Array.isArray(D.uniteler) ? D.uniteler : [];
    const pasifSet = new Set(Array.isArray(D.ayar?.pasif) ? D.ayar.pasif : []);
    if (!liste.length) return null;
    const bas = mevcut ? liste.findIndex(u => u && u.id === mevcut.id) : -1;
    for (let i = 1; i <= liste.length; i++) {
      const idx = (bas + i) % liste.length;
      const u = liste[idx];
      if (!u || (mevcut && u.id === mevcut.id) || pasifSet.has(u.id)) continue;
      if (yeniKelimeler(u, D.durum).length >= SORU_SAYISI) return u;
    }
    return null;
  }

  const karistir = (dizi, rnd) => ORTAK.karistir(dizi, rnd);

  function sec(unite, durum, tohum = 1, tumUniteler = null) {
    const yeni = yeniKelimeler(unite, durum);
    if (yeni.length < SORU_SAYISI) return [];
    const rnd = tohumlu(tohum);
    const dilimler = Array.from({ length: SORU_SAYISI }, () => []);
    for (let i = 0; i < yeni.length; i++) {
      const d = Math.floor(SORU_SAYISI * i / yeni.length);
      dilimler[Math.min(SORU_SAYISI - 1, d)].push(yeni[i]);
    }
    const secilenKartlar = dilimler.map(d => d[Math.floor(rnd() * d.length)]);
    const ayniUnite = (unite.kartlar || []).filter(k => k.tur === 'kelime');
    const kaynakUniteler = Array.isArray(tumUniteler) ? tumUniteler : (typeof D !== 'undefined' ? D.uniteler : []);
    const digerUniteler = kaynakUniteler
      .filter(u => u && u.id !== unite.id)
      .flatMap(u => (u.kartlar || []).filter(k => k.tur === 'kelime'));

    return secilenKartlar.map(kart => {
      const dogruMetin = String(kart.ogeler?.[0]?.soru || '').trim();
      const kullanilanMetin = new Set([dogruMetin]);
      const kullanilanParca = new Set(anlamParcalari(dogruMetin));
      const secenekler = [dogruMetin];

      const adaylardanEkle = havuz => {
        for (const aday of karistir(havuz, rnd)) {
          if (secenekler.length >= 4) break;
          if (aday.id === kart.id) continue;
          const m = String(aday.ogeler?.[0]?.soru || '').trim();
          if (!m || kullanilanMetin.has(m)) continue;
          const parcalar = anlamParcalari(m);
          if (!parcalar.length || parcalar.some(p => kullanilanParca.has(p))) continue;
          kullanilanMetin.add(m);
          parcalar.forEach(p => kullanilanParca.add(p));
          secenekler.push(m);
        }
      };

      adaylardanEkle(ayniUnite);
      if (secenekler.length < 4) adaylardanEkle(digerUniteler);

      const karisik = karistir(secenekler, rnd);
      return {
        kart,
        secenekler: karisik,
        dogruIndeks: karisik.indexOf(dogruMetin),
      };
    });
  }

  function karar(sonuclar) {
    const liste = Array.isArray(sonuclar) ? sonuclar : [];
    const dogru = liste.filter(Boolean).length;
    const toplam = liste.length;
    return { dogru, toplam, topluOner: toplam >= SORU_SAYISI && dogru >= TOPLU_ESIK };
  }

  function sayiBelirtme(no) {
    const ekler = {
      0: 'ını', 1: 'ini', 2: 'sini', 3: 'ünü', 4: 'ünü', 5: 'ini',
      6: 'sını', 7: 'sini', 8: 'ini', 9: 'unu', 10: 'unu',
    };
    const n = Math.abs(Number(no) || 0);
    if (ekler[n]) return ekler[n];
    return ekler[n % 10] || 'ini';
  }

  function iyelikEki(no) {
    const ekler = {
      0: 'ın', 1: 'in', 2: 'nin', 3: 'ün', 4: 'ün', 5: 'in', 6: 'nın', 7: 'nin', 8: 'in', 9: 'un',
      10: 'un', 20: 'nin', 30: 'un',
    };
    const n = Math.abs(Number(no) || 0);
    if (ekler[n]) return ekler[n];
    return ekler[n % 10] || 'in';
  }

  function belirtmeEki(no) {
    const ekler = {
      0: 'ı', 1: 'i', 2: 'yi', 3: 'ü', 4: 'ü', 5: 'i', 6: 'yı', 7: 'yi', 8: 'i', 9: 'u',
      10: 'u', 20: 'yi', 30: 'u',
    };
    const n = Math.abs(Number(no) || 0);
    if (ekler[n]) return ekler[n];
    return ekler[n % 10] || 'i';
  }

  function adIyelik(u) {
    const ad = etiketBul(u);
    return u?.no !== null && u?.no !== undefined ? `${ad}'${iyelikEki(u.no)}` : ad;
  }

  function adBelirtme(u) {
    const ad = etiketBul(u);
    return u?.no !== null && u?.no !== undefined ? `${ad}'${belirtmeEki(u.no)}` : ad;
  }

  function soruMetni(oge) {
    if (typeof ilkCevap === 'function') return ilkCevap(oge);
    return String(oge?.cevaplar?.[0] || oge?.cevap || '');
  }

  function htmlKacis(s) {
    if (typeof esc === 'function') return esc(s);
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function etiketBul(u) {
    if (typeof uniteEtiketi === 'function') return uniteEtiketi(u);
    return u?.no !== null && u?.no !== undefined ? `Ünite ${u.no}` : String(u?.baslik || '');
  }

  function baslat(uniteId) {
    const unite = (D.uniteler || []).find(u => u.id === uniteId);
    if (!unite) return false;
    const sorular = sec(unite, D.durum, Date.now() & 0xffff, D.uniteler);
    if (sorular.length < SORU_SAYISI) {
      if (typeof toast === 'function') toast('Yoklama için en az 10 görülmemiş kelime gerekiyor.');
      return false;
    }
    if (typeof sonBitenOturum !== 'undefined') sonBitenOturum = null;
    D.oturum = {
      kuyruk: [],
      toplam: sorular.length,
      yapilan: 0,
      basla: Date.now(),
      ilkCevaplar: new Map(),
      sonOge: {},
      aktif: null,
      tanitildi: new Set(),
      secilen: null,
      geriAl: null,
      yoklama: {
        unite,
        sorular,
        sira: 0,
        sonuclar: [],
        asama: 'soru',
        kalan: [],
        eklenenIdler: [],
        dogru: 0,
      },
    };
    ekranGoster('calis');
    return true;
  }

  function geriAlBagla(o) {
    const y = o.yoklama;
    o.geriAl = y.eklenenIdler.length
      ? {
          eklenenIdler: [...y.eklenenIdler],
          kuyruk: [],
          yapilan: 0,
          ilkCevaplar: new Map(),
          sonOge: {},
          yoklama: true,
        }
      : null;
  }

  function ciz() {
    const o = D.oturum;
    const y = o?.yoklama;
    const app = document.querySelector('#app');
    if (!y || !app) return;

    if (y.asama === 'oneri') {
      const k = y.kalan;
      const uAd = etiketBul(y.unite);
      const sonraki = sonrakiUygunUnite(y.unite);
      const listeHtml = k.map(kart => `<li><b lang="de">${htmlKacis(soruMetni(kart.ogeler[0]))}</b> — ${htmlKacis(kart.ogeler[0].soru)}</li>`).join('');
      app.innerHTML = `<div class="panel bitti yoklama-panel">
        <h2>${htmlKacis(uAd)} kelimeleri yoklandı</h2>
        <p>10 kelimenin <b>${y.dogru}</b>'${sayiBelirtme(y.dogru)} bildin. ${htmlKacis(adIyelik(y.unite))} kalan <b>${k.length}</b> kelimesini de biliyor sayalım mı?</p>
        <details class="ayrinti" style="text-align:left;width:100%"><summary>Listeye bak (${k.length})</summary><ul class="yoklama-liste">${listeHtml}</ul></details>
        <div class="row" style="justify-content:center">
          <button class="btn primary" id="yoklama-toplu-onay" type="button">Evet, geç</button>
          <button class="btn" id="yoklama-toplu-red" type="button">Hayır, tek tek öğreneyim</button>
        </div>
        <p class="small muted">Bunlar uzun aralıkla yine sorulur; unuttuğun olursa geri döner.</p>
        <div class="row" style="justify-content:center">
          ${y.eklenenIdler.length ? '<button class="btn" id="bitti-geri-al" type="button">Geri al</button>' : ''}
          ${sonraki ? `<button class="btn" id="yoklama-sonraki" type="button">${htmlKacis(adBelirtme(sonraki))} yokla</button>` : ''}
        </div>
      </div>`;
      document.querySelector('#yoklama-toplu-onay')?.addEventListener('click', topluOnayla);
      document.querySelector('#yoklama-toplu-red')?.addEventListener('click', topluReddet);
      document.querySelector('#bitti-geri-al')?.addEventListener('click', sonKaydiGeriAl);
      if (sonraki) document.querySelector('#yoklama-sonraki')?.addEventListener('click', () => baslat(sonraki.id));
      return;
    }

    if (y.asama === 'bitti') {
      const sonraki = sonrakiUygunUnite(y.unite);
      app.innerHTML = `<div class="panel bitti yoklama-panel">
        <h2>${htmlKacis(etiketBul(y.unite))} yoklaması tamamlandı</h2>
        <p>${htmlKacis(y.ozetMetin || `10 kelimenin ${y.dogru}'${sayiBelirtme(y.dogru)} bildin. Kalanlar programa sırayla gelecek.`)}</p>
        <div class="row" style="justify-content:center">
          ${y.eklenenIdler.length ? '<button class="btn" id="bitti-geri-al" type="button">Geri al</button>' : ''}
          ${sonraki ? `<button class="btn" id="yoklama-sonraki" type="button">${htmlKacis(adBelirtme(sonraki))} yokla</button>` : ''}
          <button class="btn primary" id="ana" type="button">Bugün’e dön</button>
        </div>
      </div>`;
      document.querySelector('#bitti-geri-al')?.addEventListener('click', sonKaydiGeriAl);
      if (sonraki) document.querySelector('#yoklama-sonraki')?.addEventListener('click', () => baslat(sonraki.id));
      document.querySelector('#ana')?.addEventListener('click', () => {
        D.oturum = null;
        ekranGoster('ana');
      });
      return;
    }

    const q = y.sorular[y.sira];
    if (!q) return tamamla();
    const de = soruMetni(q.kart.ogeler[0]);
    const oran = Math.round(100 * y.sira / y.sorular.length);
    const sesIcon = typeof SES_SVG !== 'undefined' ? SES_SVG : '';
    const sessiz = typeof sessizModMu === 'function' ? sessizModMu() : false;
    const secHtml = q.secenekler.map((s, i) =>
      `<button class="btn dinle-secenek" type="button" data-yoklama-sec="${i}"><kbd>${i + 1}</kbd> ${htmlKacis(s)}</button>`
    ).join('');

    app.innerHTML = `
      <div class="topline">
        <button class="btn small" id="cik" type="button" title="Esc">Çık</button>
        <div class="prog" role="progressbar" aria-label="Yoklama" aria-valuenow="${oran}" aria-valuemin="0" aria-valuemax="100"><i style="width:${oran}%;background:var(--acc)"></i></div>
        <span class="small muted">${htmlKacis(etiketBul(y.unite))} · ${y.sira + 1} / ${y.sorular.length}</span>
      </div>
      <div class="panel kart">
        <div class="meta"><span class="chip">Kelime yoklaması</span><span class="chip">${htmlKacis(etiketBul(y.unite))}</span></div>
        <div class="soru"><span lang="de">${htmlKacis(de)}</span>${sessiz ? '' : ` <button class="ses simge" id="yoklama-ses" type="button" aria-label="Dinle" title="Dinle">${sesIcon}</button>`}</div>
        <div class="dinle-secenekler" role="group" aria-label="Türkçe anlam seçenekleri">${secHtml}</div>
      </div>`;

    document.querySelector('#cik')?.addEventListener('click', () => {
      D.oturum = null;
      ekranGoster('ana');
    });
    document.querySelector('#yoklama-ses')?.addEventListener('click', () => seslendir(de));
    for (let i = 0; i < q.secenekler.length; i++) {
      const btn = document.querySelector(`[data-yoklama-sec="${i}"]`);
      if (btn) btn.addEventListener('click', () => cevapla(i));
    }
    if (!sessiz && typeof seslendir === 'function') {
      seslendir(de, 0.95, { oto: true });
    }
  }

  function cevapla(indeks) {
    const o = D.oturum;
    const y = o?.yoklama;
    if (!y || y.asama !== 'soru') return;
    const q = y.sorular[y.sira];
    if (!q) return;
    y.sonuclar.push(Number(indeks) === q.dogruIndeks);
    y.sira++;
    if (y.sira >= y.sorular.length) tamamla();
    else ciz();
  }

  function tamamla() {
    const o = D.oturum;
    const y = o?.yoklama;
    if (!y) return;
    const sonuc = karar(y.sonuclar);
    y.dogru = sonuc.dogru;
    const eklenen = [];
    const sorulanIds = new Set(y.sorular.map(q => q.kart.id));
    for (let i = 0; i < y.sorular.length; i++) {
      if (!y.sonuclar[i]) continue;
      const kart = y.sorular[i].kart;
      if (D.durum.has(kart.id)) continue;
      const kayit = biliniyorKaydet(kart, kart.ogeler[0]);
      if (kayit?.id) eklenen.push(kayit.id);
    }
    y.eklenenIdler = eklenen;
    y.kalan = yeniKelimeler(y.unite, D.durum).filter(k => !sorulanIds.has(k.id));
    geriAlBagla(o);
    if (sonuc.topluOner && y.kalan.length > 0) {
      y.asama = 'oneri';
    } else {
      y.asama = 'bitti';
      y.ozetMetin = `10 kelimenin ${y.dogru}'${sayiBelirtme(y.dogru)} bildin. Kalanlar programa sırayla gelecek.`;
    }
    ciz();
  }

  function topluOnayla() {
    const o = D.oturum;
    const y = o?.yoklama;
    if (!y || y.asama !== 'oneri') return;
    const eklenen = [...y.eklenenIdler];
    for (const kart of y.kalan) {
      if (D.durum.has(kart.id)) continue;
      const kayit = biliniyorKaydet(kart, kart.ogeler[0]);
      if (kayit?.id) eklenen.push(kayit.id);
    }
    y.eklenenIdler = eklenen;
    geriAlBagla(o);
    y.asama = 'bitti';
    y.ozetMetin = `${etiketBul(y.unite)} içindeki ${eklenen.length} kelime biliniyor olarak işaretlendi.`;
    ciz();
  }

  function topluReddet() {
    const o = D.oturum;
    const y = o?.yoklama;
    if (!y) return;
    y.asama = 'bitti';
    y.ozetMetin = `10 kelimenin ${y.dogru}'${sayiBelirtme(y.dogru)} bildin. Kalanlar programa sırayla gelecek.`;
    ciz();
  }

  return {
    uygunUnite,
    sonrakiUygunUnite,
    sec,
    karar,
    baslat,
    ciz,
    cevapla,
    sayiBelirtme,
    belirtmeEki,
    iyelikEki,
  };
})();
