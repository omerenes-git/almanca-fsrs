'use strict';

/* İlerleme ekranı: genel durum, son 14 gün, seviyeler, zorlanılan konular,
   takılınan kartlar, haftalık rapor ve B2 sınav performans defteri. */
const ilerlemeEkran = (() => {
  const SEVIYELER = ['A1', 'A2', 'B1', 'B2'];
  const PEKISME_ORANI = 0.8;
  const SON_GUN = 14;
  const sayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
  const GUN_KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
  const GUN_UZUN = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  function seviye(no) {
    if (!(no >= 1)) return null;          // kişisel dosyalar (Hatalarım)
    return no <= 12 ? 'A1' : no <= 24 ? 'A2' : no <= 36 ? 'B1' : 'B2';
  }

  function uniteOlc(u) {
    const o = { toplam: u.kartlar.length, goruldu: 0, olgun: 0, durum: 'baslanmadi' };
    for (const k of u.kartlar) {
      const d = kartDurumu(k);
      if (d !== 'yeni') o.goruldu++;
      if (d === 'olgun') o.olgun++;
    }
    if (o.goruldu) o.durum = 'devam';
    if (o.toplam && o.goruldu === o.toplam) o.durum = o.olgun >= PEKISME_ORANI * o.toplam ? 'pekisti' : 'tamam';
    return o;
  }

  function topla(liste) {
    const t = { unite: 0, tamam: 0, pekisti: 0, kart: 0, goruldu: 0, olgun: 0 };
    for (const { o } of liste) {
      if (!o.toplam) continue;
      t.unite++; t.kart += o.toplam; t.goruldu += o.goruldu; t.olgun += o.olgun;
      if (o.durum === 'tamam' || o.durum === 'pekisti') t.tamam++;
      if (o.durum === 'pekisti') t.pekisti++;
    }
    return t;
  }

  const yuzde = (a, b) => b ? '%' + sayi.format(100 * a / b) : '—';
  function gunlukAktivite(kayitlar, gunSayisi = 14, simdi = Date.now()) {
    const b = gunNo(simdi);
    const harita = new Map();
    for (let i = gunSayisi - 1; i >= 0; i--) {
      const g = b - i;
      const d = new Date(gunBasi(g));
      const etiket = i === 0 ? 'Bugün' : GUN_KISA[d.getDay()];
      const tarih = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
      harita.set(g, { gun: g, etiket, tarih, toplam: 0, dogru: 0, zor: 0, ms: 0 });
    }
    for (const l of kayitlar) {
      if (l.ok === 'oge_biliyorum') continue;
      const t = Date.parse(l.t);
      if (!Number.isFinite(t)) continue;
      const g = gunNo(t);
      const veri = harita.get(g);
      if (!veri) continue;
      veri.toplam++;
      if (globalThis.ortak.basariliMi(l)) veri.dogru++;
      else veri.zor++;
      if (l.ms > 0) veri.ms += l.ms;
    }
    return [...harita.values()];
  }

  function calismaMetrikleri(kayitlar, gunSayisi = 30, simdi = Date.now()) {
    const sinir = simdi - gunSayisi * 86400000;
    let toplamTekrar = 0, basarili = 0, yanitlananTekrar = 0, yanitBasarili = 0;
    let toplamMs = 0, sureliAdet = 0, biliyorumSayisi = 0;
    for (const l of kayitlar) {
      if (l.ok === 'oge_biliyorum') continue;
      const bil = l.ok === 'biliyorum';
      if (bil) biliyorumSayisi++;
      const t = Date.parse(l.t);
      if (!(t >= sinir)) continue;
      toplamTekrar++;
      const ok = globalThis.ortak.basariliMi(l);
      if (ok) basarili++;
      if (!bil) {
        yanitlananTekrar++;
        if (ok) yanitBasarili++;
        if (l.ms > 0) {
          toplamMs += Math.min(l.ms, 120000);
          sureliAdet++;
        }
      }
    }
    return {
      toplamTekrar,
      dogrulukOrani: toplamTekrar ? basarili / toplamTekrar : null,
      yanitlananTekrar,
      yanitDogrulukOrani: yanitlananTekrar ? yanitBasarili / yanitlananTekrar : null,
      toplamDakika: Math.round(toplamMs / 60000),
      ortSaniye: sureliAdet ? Math.round((toplamMs / sureliAdet) / 100) / 10 : null,
      biliyorumSayisi,
    };
  }

  // Son 14 tam günde (boş günler dahil) günde ortalama kaç yeni müfredat kartı görüldü.
  // Bugün bitmediği için yalnız çalışmaya bugün başlandıysa sayılır.
  function yeniKartHizi(kartlar) {
    const hedef = new Set(kartlar.map(k => k.id)), b = bugun(), ilk = new Map();
    let basla = Infinity;
    for (const l of D.kayitlar) {
      const g = gunNo(Date.parse(l.t));
      if (l.ok === 'oge_biliyorum' || !Number.isFinite(g) || g > b) continue;
      if (l.ok !== 'biliyorum') basla = Math.min(basla, g);
      if (hedef.has(l.c) && !(ilk.get(l.c)?.g <= g)) ilk.set(l.c, { g, bil: l.ok === 'biliyorum' });
    }
    if (basla === Infinity) return { hiz: 0, gunSayisi: 0 };
    const son = basla === b ? b : b - 1, gunSayisi = Math.min(SON_GUN, son - basla + 1);
    const yeni = [...ilk.values()].filter(x => !x.bil && x.g <= son && x.g > son - gunSayisi).length;
    return { hiz: yeni / gunSayisi, gunSayisi };
  }

  // Seviyeler sırayla biter: her satır önceki seviyelerin kalanını da kapsar.
  function bitisTahmini(gunluk) {
    const kartlar = D.sira.filter(k => seviye(k.unite?.no) && !pasifMi(k));
    const { hiz, gunSayisi } = yeniKartHizi(kartlar);
    const gun = (kalan, h) => (h > 0 ? Math.ceil(kalan / h) : null);
    let kalan = 0;
    const satirlar = SEVIYELER.map(sv => {
      const liste = kartlar.filter(k => seviye(k.unite.no) === sv);
      const buSeviye = liste.filter(k => kartDurumu(k) === 'yeni').length;
      kalan += buSeviye;
      return { sv, toplam: liste.length, buSeviye, kalan, gidisat: gun(kalan, hiz), senaryo: gun(kalan, gunluk) };
    }).filter(x => x.toplam);
    return { toplam: kartlar.length, kalan, hiz, gunSayisi, satirlar };
  }

  const tarihYaz = (g, ay = 'short', yil = 'numeric') => new Date(gunBasi(bugun() + g)).toLocaleDateString('tr-TR', { day: 'numeric', month: ay, ...(yil ? { year: yil } : {}) });
  const uzakMi = g => g > 3650;

  // Yolun üstündeki seviye durakları (yer: yolun yüzdesi). Aynı yerde bitenler birleşir;
  // kısa yolda (pay: panel eninin yüzdesi) sonrakine binecek durak gizlenir, bitiş hep kalır.
  function yolDuraklari(satirlar, pay) {
    const duraklar = [], toplam = satirlar.at(-1).kalan;
    for (const s of satirlar) {
      if (!s.kalan) continue;
      const yer = 100 * s.kalan / toplam;
      if (duraklar.at(-1)?.yer === yer) duraklar.at(-1).sv += `, ${s.sv}`;
      else duraklar.push({ sv: s.sv, yer });
    }
    let sinir = Infinity;
    return duraklar.reverse().filter(d => {
      if ((sinir - d.yer) * pay / 100 < 7.5) return false;
      sinir = d.yer;
      return true;
    }).reverse();
  }

  // Tek hız için yol: uzunluğu gün sayısıyla orantılı, kısa olan daha erken biter.
  function yolSatiri(t, sinif, baslik, gunler, ek, enUzun) {
    const son = gunler.at(-1), pay = Math.max(3, 100 * son / enUzun);
    const etiket = t.satirlar.map((x, i) => `${x.sv} ${x.kalan ? tarihYaz(gunler[i]) : 'bitti'}`).join(', ');
    const duraklar = yolDuraklari(t.satirlar, pay), bugunSigar = duraklar[0].yer * pay / 100 >= 16;
    return `<div class="ilr-yol ${sinif}">
        <p class="ilr-yol-bas"><span>${baslik}</span><b>${uzakMi(son) ? '10 yıldan sonra' : tarihYaz(son, 'long')}</b></p>
        <p class="ilr-yol-sure"><b>${sayi.format(son)} gün</b>${ek ? `<span>${ek}</span>` : ''}</p>
        <div class="ilr-yol-ray" role="img" aria-label="${etiket}" style="--u:${pay.toFixed(1)}%"><div class="ilr-yol-dolu"><i class="bas">${bugunSigar ? '<span>Bugün</span>' : ''}</i>${duraklar.map(d => `<i style="left:${d.yer.toFixed(1)}%"><span>${d.sv}</span></i>`).join('')}</div></div>
      </div>`;
  }

  // Sürgüyle değişen iki parça: üstte yollar, sürgünün altında tablo.
  function bitisGovde(t, gunluk) {
    const plan = t.satirlar.map(x => Math.ceil(x.kalan / gunluk)), gidisat = t.hiz ? t.satirlar.map(x => x.gidisat) : null;
    const enUzun = Math.max(plan.at(-1), gidisat?.at(-1) || 0), fark = gidisat ? gidisat.at(-1) - plan.at(-1) : 0;
    const ek = !gidisat ? '' : fark ? `${sayi.format(Math.abs(fark))} gün daha ${fark > 0 ? 'erken' : 'geç'}` : 'aynı gün';
    return `${gidisat ? yolSatiri(t, 'y-gidisat', `Bu gidişle, günde ${sayi.format(t.hiz)} yeni kartla`, gidisat, '', enUzun) : ''}
      ${yolSatiri(t, 'y-plan', `Günde ${sayi.format(gunluk)} yeni kartla`, plan, ek, enUzun)}`;
  }

  function bitisTablosu(t, gunluk) {
    const plan = x => Math.ceil(x.kalan / gunluk), sinir = D.ayar.yeniLimit;
    const hucre = (g, kalan) => (!kalan ? 'Bitti' : g === null ? '—' : `<b>${sayi.format(g)} gün</b><span>${uzakMi(g) ? '10 yıldan çok' : tarihYaz(g)}</span>`);
    return `<table class="ilr-bitis"><thead><tr><th scope="col">Seviye</th><th scope="col"><i class="ilr-anahtar a-gidisat"></i>Bu gidişle</th><th scope="col"><i class="ilr-anahtar a-plan"></i>Günde ${sayi.format(gunluk)} kartla</th></tr></thead>
        <tbody>${t.satirlar.map(x => `<tr><th scope="row">${x.sv}<span>${x.buSeviye ? `${sayi.format(x.buSeviye)} kart` : 'hepsi görüldü'}</span></th><td>${hucre(x.gidisat, x.kalan)}</td><td>${hucre(plan(x), x.kalan)}</td></tr>`).join('')}</tbody></table>
      <p class="small muted">Tarihler bütün yeni kartları ilk kez görmüş olacağın gündür; tekrarlar sonra da sürer.${sinir < gunluk ? ` Günlük yeni kart sınırın şu an ${sayi.format(sinir)}; günde ${sayi.format(gunluk)} kart için Ayarlar’dan yükseltmen gerekir.` : ''}</p>`;
  }

  function bitisBolumu() {
    const kayitli = D.ayar.tahminYeniGunluk;
    let gunluk = Number.isInteger(kayitli) && kayitli >= 1 && kayitli <= 500 ? kayitli : 40;
    const t = bitisTahmini(gunluk);
    if (!t.toplam) return { html: '', bagla() {} };
    if (!t.kalan) return { html: '<section class="panel"><h2>Müfredatın bitişi</h2><p><b>Müfredattaki bütün kartları gördün.</b> Artık tekrarlarla pekiştiriyorsun.</p></section>', bagla() {} };
    const ust = Math.max(100, gunluk), surguYeri = n => (100 * (n - 1) / (ust - 1)).toFixed(1) + '%';
    const html = `<section class="panel" id="ilr-bitis">
      <h2>Müfredatın bitişi</h2>
      <p class="ilr-bitis-kalan"><b>${sayi.format(t.toplam - t.kalan)}</b> kart gördün, <b>${sayi.format(t.kalan)}</b> kart kaldı.</p>
      <div id="ilr-bitis-govde" class="ilk">${bitisGovde(t, gunluk)}</div>
      <div class="ilr-gunluk"><label for="ilr-gunluk">Günde kaç yeni kart görsem?</label><output id="ilr-gunluk-deger" for="ilr-gunluk">${gunluk}</output>
        <input id="ilr-gunluk" type="range" min="1" max="${ust}" step="1" value="${gunluk}" style="--p:${surguYeri(gunluk)}"></div>
      <div id="ilr-bitis-tablo">${bitisTablosu(t, gunluk)}</div>
      <p class="small muted">${t.hiz ? `Bu gidiş, son ${t.gunSayisi} günün ortalamasıdır: günde <b>${sayi.format(t.hiz)}</b> yeni kart.${t.gunSayisi < 7 ? ' Henüz az gün var, tahmin kabadır.' : ''}`
        : t.gunSayisi ? `Son ${t.gunSayisi} günde yeni kart görmedin; bu gidişle bitiş tarihi çıkmıyor.` : 'Çalışmaya başlayınca kendi hızına göre tahmin burada görünecek.'}</p>
    </section>`;
    const bagla = () => {
      const govde = $('#ilr-bitis-govde'), giris = $('#ilr-gunluk');
      if (!govde || !giris) return;
      const oku = e => { const n = Number(e.target.value); return Number.isInteger(n) && n >= 1 && n <= 500 ? n : null; };
      giris.oninput = e => {
        const n = oku(e);
        if (n === null) return;
        gunluk = n;
        govde.classList?.remove('ilk');
        $('#ilr-gunluk-deger').textContent = String(n);
        giris.style?.setProperty?.('--p', surguYeri(n));
        govde.innerHTML = bitisGovde(t, n);
        $('#ilr-bitis-tablo').innerHTML = bitisTablosu(t, n);
      };
      giris.onchange = e => { const n = oku(e); if (n !== null) { D.ayar.tahminYeniGunluk = n; ayarKaydet(); } };
    };
    return { html, bagla };
  }

  // Genel durum halkası: koyu dilim olgun, açık dilim görülmüş ama henüz oturmamış kartlar.
  function halka(g) {
    const olgun = g.kart ? 100 * g.olgun / g.kart : 0, genc = g.kart ? 100 * (g.goruldu - g.olgun) / g.kart : 0;
    const dilim = (oran, bas, sinif) => (oran > 0 ? `<circle class="${sinif}" cx="70" cy="70" r="58" pathLength="100" stroke-dasharray="${Math.max(0.6, oran - 0.5).toFixed(2)} 100" stroke-dashoffset="${(-bas).toFixed(2)}"/>` : '');
    return `<svg class="ilr-halka" viewBox="0 0 140 140" role="img" aria-label="Kartların ${yuzde(g.goruldu, g.kart)} kadarı görüldü, ${yuzde(g.olgun, g.kart)} kadarı olgun">
      <circle class="h-iz" cx="70" cy="70" r="58"/><g transform="rotate(-90 70 70)">${dilim(olgun, 0, 'h-olgun')}${dilim(genc, olgun, 'h-goruldu')}</g>
      <text class="h-sayi" x="70" y="72">${yuzde(g.goruldu, g.kart)}</text><text class="h-alt" x="70" y="91">görüldü</text></svg>`;
  }

  // Dokununca ayrıntısını gösteren grafik parçası. Gruba tek sekmeyle girilir, içinde oklarla gezilir.
  const parcaOzellik = (ad, bilgi, durak) => `role="button" tabindex="${durak ? 0 : -1}" aria-label="${esc(`${ad}: ${bilgi}`)}" data-bilgi="${esc(`${ad}|${bilgi}`)}"`;

  const sureYaz = dk => (dk >= 60 ? `${Math.floor(dk / 60)} sa ${dk % 60} dk` : `${dk} dk`);

  function zayifKonular(kartlar) {
    const b = bugun(), konular = new Map(), harita = new Map(kartlar.map(k => [k.id, k]));
    for (const l of D.kayitlar) {
      if (l.ok === 'oge_biliyorum') continue;
      const kart = harita.get(l.c);
      if (!kart || b - gunNo(Date.parse(l.t)) > SON_GUN) continue;
      const id = kart.tur === 'kural' ? kart.id : kart.unite.id + ':' + kart.tur;
      if (!konular.has(id)) konular.set(id, { id, kart, hata: 0, toplam: 0 });
      const k = konular.get(id);
      k.toplam++;
      if (!globalThis.ortak.basariliMi(l)) k.hata++;
    }
    return [...konular.values()].filter(k => k.hata)
      .sort((a, b) => b.hata - a.hata || b.hata / b.toplam - a.hata / a.toplam)
      .map(k => ({ ...k, ad: `${uniteEtiketi(k.kart.unite)} · ${k.kart.baslik || TUR_AD[k.kart.tur]}`, sorular: konuSorulari(k.kart) })).filter(k => k.sorular.length).slice(0, 3);
  }

  function konuSorulari(kart, adet = 5) {
    const kaynak = kart.tur === 'kural' ? [kart] : kart.unite.kartlar.filter(c => c.tur === kart.tur);
    return kaynak.filter(k => !D.durum.get(k.id)?.kapali).flatMap(k => k.ogeler.filter(oge => !D.ogeBilinen.get(k.id)?.has(oge.id)).map(oge => ({ kart: k, oge, son: D.durum.get(k.id)?.ogeSon?.[oge.id] ?? -Infinity })))
      .sort((a, b) => a.son - b.son).slice(0, adet);
  }

  function siradakiUnite(olcumler = D.uniteler.map(u => ({ u, o: uniteOlc(u), sv: seviye(u.no) }))) {
    return olcumler.find(x => x.o.toplam && x.sv && !D.ayar.pasif.includes(x.u.id) && x.o.goruldu < x.o.toplam);
  }

  function sulukKartlar(kartlar, esik = 4) {
    return kartlar.filter(k => (D.durum.get(k.id)?.unutma || 0) >= esik && !D.durum.get(k.id).kapali)
      .sort((a, b) => D.durum.get(b.id).unutma - D.durum.get(a.id).unutma);
  }


  const f = function ilerlemeEkran(secenek = {}) {
    const olcumler = D.uniteler.map(u => ({ u, o: uniteOlc(u), sv: seviye(u.no) }));
    const kartli = olcumler.filter(x => x.o.toplam);
    const genel = topla(kartli.filter(x => x.sv));
    const siradaki = siradakiUnite(kartli);
    const aktifKartlar = D.sira.filter(k => !pasifMi(k));
    const zayif = zayifKonular(aktifKartlar);
    const suluk = sulukKartlar(aktifKartlar);

    const aktivite = gunlukAktivite(D.kayitlar, 14);
    const aktMax = Math.max(1, ...aktivite.map(x => x.toplam));
    const metrik = calismaMetrikleri(D.kayitlar, 30);

    const calisilan = aktivite.filter(g => g.toplam).length;
    const aktToplam = aktivite.reduce((a, g) => a + g.toplam, 0);
    const aktEn = aktivite.findLastIndex(g => g.toplam && g.toplam === aktMax);
    const aktiviteHtml = `<section class="panel yarim">
      <h2>Son 14 gün</h2>
      <p class="ilr-bilgi" aria-live="polite">${aktToplam ? `<b>${calisilan} gün</b> çalıştın, ${sayi.format(aktToplam)} yanıt verdin.` : 'Çalıştığın günler burada sütun olarak görünecek.'}</p>
      <div class="ilr-aktivite" role="group" aria-label="Son 14 günün yanıtları">
        ${aktivite.map((g, i) => {
          const yaz = g.toplam && (i === aktEn || i === aktivite.length - 1);
          const bilgi = g.toplam ? `${sayi.format(g.toplam)} yanıt, ${sayi.format(g.zor)} tanesi tekrar veya zor` : 'çalışma yok';
          return `<div class="ilr-akt-sutun" ${parcaOzellik(`${tarihYaz(g.gun - bugun(), 'long', '')} ${GUN_UZUN[new Date(gunBasi(g.gun)).getDay()]}`, bilgi, i === aktivite.length - 1)}>
            ${yaz ? `<span class="ilr-akt-sayi">${sayi.format(g.toplam)}</span>` : ''}
            <div class="ilr-akt-yigin" style="height:${g.toplam ? Math.max(5, 100 * g.toplam / aktMax).toFixed(1) : 0}%">
              ${g.zor ? `<i class="r-zor" style="flex-grow:${g.zor}"></i>` : ''}${g.dogru ? `<i class="r-iyi" style="flex-grow:${g.dogru}"></i>` : ''}
            </div>
            <span class="ilr-akt-etiket">${i === aktivite.length - 1 ? 'Bugün' : i === aktivite.length - 2 ? '' : +g.tarih.slice(0, 2)}</span>
          </div>`;
        }).join('')}
      </div>
      <div class="legend"><span><i class="dot r-iyi"></i>İyi, kolay veya biliyorum</span><span><i class="dot r-zor"></i>Tekrar veya zor</span></div>
      <h3>Son 30 gün</h3>
      <dl class="ilr-sayilar">
        <div><dt>Yanıt</dt><dd>${sayi.format(metrik.yanitlananTekrar)}</dd></div>
        <div><dt>Doğruluk</dt><dd>${metrik.yanitDogrulukOrani === null ? '—' : yuzde(metrik.yanitDogrulukOrani, 1)}</dd></div>
        <div><dt>Süre</dt><dd>${metrik.toplamDakika ? sureYaz(metrik.toplamDakika) : '—'}</dd></div>
        <div><dt>Kart başına</dt><dd>${metrik.ortSaniye ? sayi.format(metrik.ortSaniye) + ' sn' : '—'}</dd></div>
      </dl>
      ${metrik.biliyorumSayisi ? `<p class="small muted">Şimdiye kadar ${sayi.format(metrik.biliyorumSayisi)} kartı “zaten biliyorum” diye geçtin.</p>` : ''}
    </section>`;

    const seviyeHtml = `<p class="ilr-bilgi" aria-live="polite">Her kutu bir ünite. Adını görmek için dokun.</p>${SEVIYELER.map(sv => {
      const liste = kartli.filter(x => x.sv === sv), t = topla(liste);
      if (!t.unite) return '';
      const oran = (a, b) => (100 * a / b).toFixed(1) + '%';
      return `<div class="ilr-seviye">
        <div class="ilr-seviye-baslik"><h3>${sv}</h3><span class="small muted">${t.tamam}/${t.unite} ünite tamam${t.pekisti ? `, ${t.pekisti} pekişti` : ''}</span><b>${yuzde(t.goruldu, t.kart)}</b></div>
        <div class="ilr-harita" role="group" aria-label="${sv} üniteleri">${liste.map(({ u, o }, i) => `<div class="ilr-hucre${siradaki?.u === u ? ' siradaki' : ''}" style="--o:${oran(o.olgun, o.toplam)};--g:${oran(o.goruldu, o.toplam)}" ${parcaOzellik(u.baslik, `${o.goruldu}/${o.toplam} kart görüldü, ${o.olgun} olgun`, i === 0)}><i></i><span>${u.no}</span></div>`).join('')}</div>
      </div>`;
    }).join('')}`;

    const pm = globalThis.planlayiciMotor;
    const yerelDepo = typeof localStorage !== 'undefined' ? localStorage : null;
    const rapor = D.ayar?.kisiselProgram !== false && pm?.haftalikOgretmenRaporu
      ? pm.haftalikOgretmenRaporu({
          D,
          profil: typeof kisiselProfilAl === 'function' ? kisiselProfilAl() : null,
          kayitlar: D.kayitlar,
          iptalIdler: D.iptalIdler,
          simdi: Date.now(),
          depo: yerelDepo,
        })
      : null;
    const raporDurumEtiketi = {
      ilerleme: 'İlerleme',
      gerileme: 'Gerileme',
      celiskili: 'Çelişkili',
      denge: 'Denge',
      yetersiz: 'Veri birikiyor',
    };
    const raporBosMu = Boolean(rapor && !rapor.donemler.son7.ornekSayisi && !rapor.donemler.onceki7.ornekSayisi && !rapor.kalicilik.hikayeSayisi && !rapor.hataKalicilik?.kayitSayisi);
    const raporHtml = rapor ? `<section class="panel" id="haftalik-ogretmen-raporu">
      <h2>Haftalık rapor</h2>
      <details id="rapor-detay">
        <summary>${raporBosMu ? 'Henüz kayıt yok' : `${esc(raporDurumEtiketi[rapor.gelisim.durum] || 'Bugün hariç')} · bugün hariç`}</summary>
        ${raporBosMu
          ? `<p class="small muted">Henüz kayıt yok.</p>
             <div class="row"><button class="btn primary small" id="rapor-pratik-basla" data-rapor-pratik="1" type="button">${esc(rapor.sonrakiAdim.etiket)}</button></div>`
          : `<div class="ilr-ozet">
              <div><b>${esc(rapor.donemler.onceki7.yuzde === null ? '—' : '%' + rapor.donemler.onceki7.yuzde)}</b><span class="small muted">${esc(rapor.donemler.onceki7.baslangicTarih)} .. ${esc(rapor.donemler.onceki7.bitisTarih)} (${rapor.donemler.onceki7.ornekSayisi} yardımsız${!rapor.donemler.onceki7.yeterli && rapor.donemler.onceki7.ornekSayisi > 0 ? ' · az veri' : ''})</span></div>
              <div><b>${esc(rapor.donemler.son7.yuzde === null ? '—' : '%' + rapor.donemler.son7.yuzde)}</b><span class="small muted">${esc(rapor.donemler.son7.baslangicTarih)} .. ${esc(rapor.donemler.son7.bitisTarih)} (${rapor.donemler.son7.ornekSayisi} yardımsız${!rapor.donemler.son7.yeterli && rapor.donemler.son7.ornekSayisi > 0 ? ' · az veri' : ''})</span></div>
            </div>
            <p class="small"><b>Gelişim:</b> ${esc(rapor.gelisim.baslik)} — <span class="muted">${esc(rapor.gelisim.aciklama)}</span></p>
            ${rapor.baglamAyrimi ? `<p class="small"><b>Genel ve farklı bağlam ayrımı:</b> <span class="muted">${esc(rapor.baglamAyrimi.aciklama)}</span></p>` : ''}
            ${rapor.gucluYapi ? `<p class="small"><b>Güçlü yapı:</b> <span class="muted">${esc(rapor.gucluYapi.aciklama)}</span></p>` : ''}
            ${rapor.zorlanilanYapi ? `<p class="small"><b>Zorlanılan yapı:</b> <span class="muted">${esc(rapor.zorlanilanYapi.aciklama)}</span></p>` : ''}
            ${rapor.oncelikliOneri
              ? `<p class="small" id="rapor-oncelik-metin"><b>Tek öncelikli öneri (${esc(rapor.oncelikliOneri.yarinKonu)} · yarın ${rapor.oncelikliOneri.yarinDakika} dk):</b> <span class="muted">${esc(rapor.oncelikliOneri.neden)}</span></p>`
              : `<p class="small" id="rapor-oncelik-metin"><b>Ölçüm önerisi (yarın ${rapor.olcumOnerisi?.yarinDakika || 10} dk):</b> <span class="muted">${esc(rapor.olcumOnerisi?.neden || rapor.oncelikliIhtiyac.neden)}</span></p>`}
            ${rapor.kalicilik.hikayeSayisi ? `<div class="small" style="margin-top:8px">
              <p class="small muted" style="margin:0 0 6px">Hikâye kalıcılığı (kartlardan ayrı · cihaz yerel): 1. gün ${rapor.kalicilik.ozet.gun1Dogru} · +1 gün ${rapor.kalicilik.ozet.gunSonrasiDogru} · 30. gün ${rapor.kalicilik.ozet.gun30Dogru} doğru (bekleyen ${rapor.kalicilik.ozet.bekleyenSayisi}, kaçırılan ${rapor.kalicilik.ozet.kacirilanSayisi}). ${esc(rapor.kalicilik.cihazYerelNotu)}</p>
              <ul class="ilr-zayif" id="hikaye-kalicilik-liste">${rapor.kalicilik.hikayeler.map(h => `<li><span><b>${esc(h.ad)}</b></span><span class="small muted">1. gün: ${esc(h.gun1.etiket)} · +1 gün: ${esc(h.gunSonrasi.etiket)} · 30. gün: ${esc(h.gun30.etiket)}</span></li>`).join('')}</ul>
            </div>` : ''}
            ${rapor.hataKalicilik?.kayitSayisi ? `<div class="small" style="margin-top:8px">
              <p class="small muted" style="margin:0 0 6px"><b>Somut hata kalıcılık takibi</b> (${rapor.hataKalicilik.kaliciDuzelenSayisi}/${rapor.hataKalicilik.kayitSayisi} kalıcı düzeldi · cihaz yerel): ${esc(rapor.hataKalicilik.cihazYerelNotu)}</p>
              <ul class="ilr-zayif" id="hata-kalicilik-liste">${rapor.hataKalicilik.kayitlar.map(t => `<li><span><b>${esc(t.kural)}</b> <span class="chip">${esc(t.durumEtiketi)}</span>${t.donguSayisi > 1 ? ` <span class="chip">Döngü ${t.donguSayisi}</span>` : ''}</span><span class="small muted">+1g: ${esc(t.asamalar.gun1.etiket)} · +7g: ${esc(t.asamalar.gun7.etiket)} · +30g: ${esc(t.asamalar.gun30.etiket)}${t.havuzYetersizMesaji ? ' · Havuz yetersiz' : ''}</span></li>`).join('')}</ul>
            </div>` : ''}
            <div class="row">
              <button class="btn primary" id="rapor-pratik-basla" data-rapor-pratik="1" type="button">${esc(rapor.sonrakiAdim.etiket)}</button>
              ${rapor.oncelikliOneri ? `<button class="btn" id="rapor-oneri-atla" data-rapor-atla="${esc(rapor.oncelikliOneri.atlamaAnahtar)}" type="button">Öneriyi atla</button>` : ''}
              ${globalThis.yzMotoru?.etkinMi?.() ? '<button class="btn" id="rapor-yz-ozet" data-rapor-yz="1" type="button">YZ haftalık geri bildirim</button>' : ''}
            </div>
            ${globalThis.yzMotoru?.etkinMi?.() ? '<div id="rapor-yz-cikti" class="small muted" style="margin-top:8px" role="status"></div>' : ''}`}
      </details>
    </section>` : '';

    const b2 = globalThis.b2Performans;
    const b2SeciliModul = b2?.MODULLER?.[secenek?.b2Modul] ? secenek.b2Modul : 'lesen';
    const b2Ozet = b2?.genelOzet?.({ depo: yerelDepo }) || null;
    const b2Mayis = b2?.mayis2027Ozeti?.(Date.now(), { depo: yerelDepo }) || null;
    const b2ModBilgi = b2?.MODULLER?.[b2SeciliModul] || null;
    const b2BugunStr = new Date().toISOString().slice(0, 10);
    const b2OlcutAlanlariHtml = m => {
      if (!m?.olcutler?.length) return '';
      return `<div class="b2-olcut-giris" id="b2-olcut-giris">
        <p class="small muted" style="margin:6px 0 4px">İsteğe bağlı 4 ölçüt puanı (her biri 0–25; doldurursan toplam otomatik hesaplanır):</p>
        <div class="b2-form-izgara">
          ${m.olcutler.map((oAd, i) => `<label>${esc(oAd)} <input type="number" min="0" max="25" step="0.5" data-b2-olcut="${i}" placeholder="0–25"></label>`).join('')}
        </div>
      </div>`;
    };
    const b2OlcutHtml = m => (m?.olcutler?.length
      ? `<p class="small muted" style="margin:4px 0 0">Ölçüt bazlı değerlendirme (${esc(m.ad)}): ${m.olcutler.map(esc).join(' · ')}</p>${b2OlcutAlanlariHtml(m)}`
      : '<p class="small muted" style="margin:4px 0 0">Cevap anahtarı puanına dayalı kayıt (kelime sayısı veya konuşma süresinden puan türetilmez).</p>');
    const profilVeri = typeof kisiselProfilAl === 'function' ? kisiselProfilAl() : null;
    const ab = profilVeri?.altiBeceri || null;
    const abSatirHtml = s => {
      if (!s) return '';
      const oran = s.yuzde === null ? 0 : Math.min(100, Math.max(0, s.yuzde));
      const yazi = s.yuzde === null ? 'Veri yok' : (s.id === 'ipucuyla_basari' ? `%${s.yuzde} destekli (${s.ornekSayisi} deneme)` : `%${s.yuzde} (${s.dogruSayisi}/${s.ornekSayisi})`);
      return `<div class="ab-satir" data-ab-beceri="${esc(s.id)}">
        <div class="row spread small"><b>${esc(s.etiket)}</b><span class="muted">${esc(yazi)}</span></div>
        <div class="prog mini" aria-hidden="true"><i style="width:${oran}%;background:${s.id === 'ipucuyla_basari' ? 'var(--warn, #d97706)' : 'var(--ok)'}"></i></div>
      </div>`;
    };
    const altiBeceriHtml = ab ? `<div class="ab-blok" id="alti-beceri-profili">
      <div class="row spread" style="gap:4px 8px"><h3>Beceri ve Bağımsız Üretim Profili</h3><span class="small muted">Son 30 gün · 6 beceri ayrı</span></div>
      <div class="ab-izgara">
        ${abSatirHtml(ab.tanima)}
        ${abSatirHtml(ab.bagimsizUretim)}
        ${abSatirHtml(ab.ipucuylaBasari)}
        ${abSatirHtml(ab.dinleme)}
        ${abSatirHtml(ab.konusma)}
        ${abSatirHtml(ab.aktarim)}
      </div>
      ${ab.ipucuBagimliligiUyari ? `<p class="small ab-uyari" role="status">İpucu ve kelime taşı kullanımın %${Math.round((ab.ipucuBagimliligiOrani || 0) * 100)}. Bağımsız üretim için ipucusuz denemeleri ve ünite sonu kontrollerini artır.</p>` : ''}
    </div>` : '';
    const b2BosMu = Boolean(b2Ozet && !b2Ozet.kayitlar.length);
    const b2Html = b2Ozet ? `<section class="panel" id="b2-performans-bolumu">
      <h2>Goethe B2 sınavına hazırlık</h2>
      ${b2Mayis ? `<div class="b2-mayis-serit" id="b2-mayis-serit">
        <span><b>Mayıs 2027 hedefi:</b> ${b2Mayis.kalanGun} gün (${b2Mayis.kalanHafta} hafta) · Tam denemede %60+ geçen modül: <b>${b2Mayis.gecenModulSayisi}/${b2Mayis.toplamModul}</b></span>
      </div>` : ''}
      <details id="b2-detay"${secenek?.b2Modul ? ' open' : ''}>
        <summary>${b2BosMu ? 'Henüz kayıt yok' : `${b2Ozet.kayitlar.length} kayıt · ${esc(b2Ozet.hedefTarih)}`}</summary>
        ${b2Mayis ? `<p class="small muted" style="margin:6px 0 4px">${esc(b2Mayis.uyariNotu)}</p>` : ''}
        <p class="small muted" style="margin:6px 0 8px">Dört modül (Lesen, Hören, Schreiben, Sprechen) ayrı izlenir; %60 geçme eşiği esas alınır. ${esc(b2Ozet.cihazYerelNotu)} ${esc(b2Ozet.resmiKaynak.not)}</p>
        <p class="small muted" style="margin:0 0 8px">Resmî kaynak (${esc(b2Ozet.resmiKaynak.tarih)}): ${b2Ozet.resmiKaynak.baglantilar.map(b => `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.ad)}</a>`).join(' · ')}</p>
        <div class="b2-modul-izgara">
          ${Object.values(b2Ozet.moduller).map(m => `<article class="b2-modul-kart" data-b2-modul-kart="${esc(m.modulId)}">
            <div class="row spread"><h3 style="margin:0">${esc(m.modul.ad)}</h3><span class="chip">${m.olculdu ? (m.tamDenemeSayisi ? `${m.tamDenemeSayisi} tam` : `${m.kisaPratikSayisi} kısa`) : '0 kayıt'}</span></div>
            <p class="small muted" style="margin:0">${esc(m.modul.altBaslik)}</p>
            <p class="small" style="margin:2px 0"><b>Son durum:</b> ${esc(m.durumEtiketi)}</p>
            <p class="small muted" style="margin:0">Son tarih: <b>${esc(m.sonKayit?.tarih || '—')}</b> · Tam deneme: ${m.tamDenemeSayisi} · Kısa pratik: ${m.kisaPratikSayisi}${m.modul.olcumTipi === 'olcut_bazli' ? ` · Öz: ${m.kaynakSayilari.oz_degerlendirme} / Öğretmen: ${m.kaynakSayilari.ogretmen}` : ''}</p>
            <p class="small muted" style="margin:0">${esc(m.degisimAciklama)}</p>
            <p class="small" style="margin:0"><b>Öneri:</b> <span class="muted">${esc(m.oneri)}</span></p>
            <div class="row" style="margin-top:4px">
              <button type="button" class="btn small" data-b2-studyo="${esc(m.modul.studyoSekme)}">Stüdyo’da çalış</button>
              <button type="button" class="btn small" data-b2-form-modul="${esc(m.modulId)}">Sonuç ekle</button>
            </div>
          </article>`).join('')}
        </div>
        <div class="row" style="margin:8px 0">
          <button type="button" class="btn small" id="b2-okuma-aktar" data-b2-aktar="1">Uygulama içi okuma skorlarını aktar</button>
          <span class="small muted" id="b2-aktar-durum" role="status"></span>
        </div>
        <form class="b2-kayit-form" id="b2-kayit-form">
          <input type="hidden" id="b2-duzenle-id" value="">
          <div class="row spread"><b id="b2-form-baslik">Yeni B2 Deneme / Pratik Kaydı</b><button type="button" class="btn small" id="b2-iptal-btn" hidden>Düzenlemeyi iptal et</button></div>
          <div class="b2-form-izgara">
            <label>Modül <select id="b2-modul">${Object.values(b2.MODULLER).map(m => `<option value="${esc(m.id)}"${m.id === b2SeciliModul ? ' selected' : ''}>${esc(m.ad)}</option>`).join('')}</select></label>
            <label>Tarih <input type="date" id="b2-tarih" value="${b2BugunStr}" required></label>
            <label>Deneme / kaynak adı <input type="text" id="b2-ad" maxlength="120" placeholder="Örn. Goethe Modellsatz 1" required></label>
            <label>Ölçüm türü <select id="b2-tur"><option value="tam_deneme">Tam deneme</option><option value="kisa_pratik">Kısa pratik</option></select></label>
            <label>Kaynak <select id="b2-kaynak">${Object.entries(b2.KAYNAKLAR).map(([k, v]) => `<option value="${esc(k)}"${k === b2ModBilgi?.varsayilanKaynak ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
            <label>Alınan puan <input type="number" id="b2-alinan" min="0" step="0.5" value="0" required></label>
            <label>Mümkün puan <input type="number" id="b2-mumkun" min="1" step="0.5" value="${b2ModBilgi?.varsayilanMumkun || 30}" required></label>
            <label>Not (isteğe bağlı) <input type="text" id="b2-not" maxlength="400" placeholder="Ölçüt veya hata notu…"></label>
          </div>
          <div id="b2-olcut-rehber">${b2OlcutHtml(b2ModBilgi)}</div>
          <div class="row">
            <button type="submit" class="btn primary small" id="b2-kaydet-btn">Kaydı Deftere Ekle</button>
            <span class="small muted" id="b2-form-durum" role="status"></span>
          </div>
        </form>
        <div id="b2-kayit-kapsam">
          ${b2Ozet.kayitlar.length
            ? `<ul class="b2-kayit-liste" id="b2-kayit-liste">${b2Ozet.kayitlar.map(k => `<li class="b2-kayit-satir" data-b2-id="${esc(k.id)}">
                <div>
                  <div><b>${esc(b2.MODULLER[k.modul]?.ad || k.modul)}</b> · ${esc(k.ad)} <span class="chip">${esc(b2.TURLER[k.tur] || k.tur)}</span> <span class="chip">${esc(b2.KAYNAKLAR[k.kaynak] || k.kaynak)}</span></div>
                  <div class="small muted">${esc(k.tarih)} · <b>${k.alinanPuan} / ${k.mumkunPuan} (%${k.yuzde})</b>${k.not ? ` · ${esc(k.not)}` : ''}</div>
                </div>
                <div class="row" data-b2-eylem="${esc(k.id)}">
                  <button type="button" class="btn small" data-b2-duzenle="${esc(k.id)}">Düzenle</button>
                  <button type="button" class="btn small" data-b2-sil="${esc(k.id)}">Sil</button>
                </div>
              </li>`).join('')}</ul>`
            : '<p class="small muted" id="b2-kayit-liste" style="margin:6px 0 0">Henüz kayıt yok.</p>'}
        </div>
      </details>
    </section>` : '';

    const appEl = $('#app'), bitis = bitisBolumu();
    appEl.innerHTML = `<div id="ilerleme-sayfasi">
      <section class="panel">
        <h1 class="ekran-baslik" style="margin-bottom:8px">İlerleme</h1>
        <h2>Genel durum</h2>
        <div class="ilr-genel-satir"><div class="ilr-genel">
          ${halka(genel)}
          <dl class="ilr-dokum">
            <div><dt><i class="dot r-iyi"></i>Olgun</dt><dd>${sayi.format(genel.olgun)}</dd></div>
            <div><dt><i class="dot r-goruldu"></i>Görüldü, pekişiyor</dt><dd>${sayi.format(genel.goruldu - genel.olgun)}</dd></div>
            <div><dt><i class="dot r-yeni"></i>Henüz görülmedi</dt><dd>${sayi.format(genel.kart - genel.goruldu)}</dd></div>
            <div><dt>Tamamlanan ünite</dt><dd>${genel.tamam}/${genel.unite}</dd></div>
          </dl>
        </div>
        ${siradaki ? `<div class="ilr-siradaki"><p><span>Sıradaki ünite</span><b>${esc(siradaki.u.baslik)}</b></p>
          <div class="prog" role="progressbar" aria-label="Sıradaki ünitede görülen kart" aria-valuemin="0" aria-valuemax="${siradaki.o.toplam}" aria-valuenow="${siradaki.o.goruldu}"><i class="r-iyi" style="width:${(100 * siradaki.o.goruldu / siradaki.o.toplam).toFixed(1)}%"></i></div>
          <span class="small muted">${siradaki.o.goruldu}/${siradaki.o.toplam} kart görüldü</span></div>`
          : '<p><b>Aktif ünitelerdeki bütün kartları gördün.</b></p>'}
        </div>
        ${altiBeceriHtml}
      </section>
      ${bitis.html}
      ${aktiviteHtml}
      <section class="panel yarim"><h2>Seviyeler</h2>${seviyeHtml}</section>
      ${zayif.length ? `<section class="panel yarim"><h2>Zorlandığın konular</h2>
        <p class="small muted">Son ${SON_GUN} günde Tekrar veya Zor puanı verdiğin konular.</p>
        <ul class="ilr-konular">${zayif.map((z, i) => `<li><div><b>${esc(z.ad)}</b><div class="ilr-hata-cubuk" aria-hidden="true"><i style="width:${(100 * z.hata / z.toplam).toFixed(1)}%"></i></div><span class="small muted">${z.toplam} yanıtta ${z.hata} hata</span></div>
          <button class="btn small" data-zayif="${i}">${z.sorular.length} soru çöz</button></li>`).join('')}</ul></section>` : ''}
      ${suluk.length ? `<section class="panel yarim"><h2>Takıldığın kartlar</h2>
        <p class="small muted">4 ya da daha fazla kez unuttuğun kartlar.</p>
        <ul class="ilr-konular">${suluk.slice(0, 10).map((k, i) => `<li><div><b>${esc(uniteEtiketi(k.unite))} · ${esc(k.baslik || TUR_AD[k.tur])}</b><span class="small muted">${D.durum.get(k.id).unutma} kez unutuldu</span></div>
          <span class="row"><button class="btn small" data-suluk-konu="${i}">Konu</button> <button class="btn small" data-suluk="${i}">5 soru</button></span></li>`).join('')}</ul></section>` : ''}
      ${raporHtml}
      ${b2Html}
    </div>`;

    const raporAdimBaslat = () => {
      if (!rapor) return;
      if (rapor.sonrakiAdim.tur === 'konu_pratik' && rapor.sonrakiAdim.konuId && globalThis.beceriMotoru?.konuIcinOgeler) {
        const sorular = globalThis.beceriMotoru.konuIcinOgeler(rapor.sonrakiAdim.konuId, D, { pasifDahil: false })
          .slice(0, rapor.sonrakiAdim.adet || 5)
          .map(x => ({ kart: x.kart, oge: x.oge }));
        if (sorular.length) return pratikBaslat(sorular, rapor.sonrakiAdim.baslik, 'ilerleme');
      }
      if (pm?.gunlukPlanOlustur && typeof planliOturumBaslat === 'function') {
        const plan = pm.gunlukPlanOlustur({ sureDk: rapor.sonrakiAdim.sureDk || 10, D, simdi: Date.now() });
        if (plan?.adimlar?.length) return planliOturumBaslat(plan);
      }
      ekranGoster('ana');
    };
    const raporYzGetir = async () => {
      const ciktiEl = $('#rapor-yz-cikti');
      const ym = globalThis.yzMotoru;
      if (!rapor || !ciktiEl || !ym) return;
      ciktiEl.textContent = 'Haftalık yapay zekâ geri bildirimi hazırlanıyor…';
      const yuk = {
        seviye: rapor.oncelikliIhtiyac?.konuId ? (globalThis.beceriMotoru?.konuBilgisi?.(rapor.oncelikliIhtiyac.konuId)?.seviye || 'A1') : 'A1',
        konuId: rapor.oncelikliIhtiyac?.konuId || '',
        konuAd: rapor.oncelikliIhtiyac?.baslik || '',
        hedefYapi: rapor.oncelikliIhtiyac?.baslik || '',
        donemOzet: {
          son7Yuzde: rapor.donemler?.son7?.yuzde ?? null,
          onceki7Yuzde: rapor.donemler?.onceki7?.yuzde ?? null,
          son7Ornek: rapor.donemler?.son7?.ornekSayisi || 0,
          onceki7Ornek: rapor.donemler?.onceki7?.ornekSayisi || 0,
          gelisimDurum: rapor.gelisim?.baslik || '',
          oncelikBaslik: rapor.oncelikliIhtiyac?.baslik || '',
          oncelikKonuId: rapor.oncelikliIhtiyac?.konuId || '',
        },
      };
      const sonuc = await ym.istekYap('haftalik_geri_bildirim', yuk, () => ({
        seviye: yuk.seviye,
        ozet: `${rapor.gelisim?.baslik || ''} — ${rapor.gelisim?.aciklama || ''}`.trim(),
        odakOnerisi: rapor.oncelikliIhtiyac?.neden || rapor.sonrakiAdim?.etiket || '',
      }));
      const kaynakNotu = sonuc.kaynak === 'yz'
        ? 'YZ haftalık geri bildirim'
        : `Yerel özet (${sonuc.neden || 'çevrimdışı/kapalı'})`;
      ciktiEl.innerHTML = sonuc.veri
        ? `<b>${esc(kaynakNotu)}:</b> ${esc(sonuc.veri.ozet || '')}${sonuc.veri.odakOnerisi ? ` — <span>${esc(sonuc.veri.odakOnerisi)}</span>` : ''}`
        : esc(kaynakNotu);
    };

    bitis.bagla();

    const sayfa = $('#ilerleme-sayfasi');
    const b2Form = b2 ? $('#b2-kayit-form') : null;
    const b2ModulSec = b2 ? $('#b2-modul') : null;
    const b2OlcutBagla = () => {
      const inputs = b2Form?.querySelectorAll?.('[data-b2-olcut]');
      if (!inputs?.length) return;
      inputs.forEach(inp => {
        inp.addEventListener('input', () => {
          const degerler = [...inputs].map(x => x.value === '' ? null : Number(x.value)).filter(v => v !== null && Number.isFinite(v));
          if (!degerler.length) return;
          const toplam = Math.min(100, Math.round(degerler.reduce((a, b) => a + b, 0) * 10) / 10);
          if ($('#b2-alinan')) $('#b2-alinan').value = String(toplam);
          if ($('#b2-mumkun')) $('#b2-mumkun').value = '100';
        });
      });
    };
    const b2VarsayilanAyarla = mId => {
      const m = b2?.MODULLER?.[mId];
      if (!m) return;
      const duzenleId = $('#b2-duzenle-id')?.value;
      if (!duzenleId) {
        if ($('#b2-mumkun')) $('#b2-mumkun').value = String(m.varsayilanMumkun);
        if ($('#b2-kaynak')) $('#b2-kaynak').value = m.varsayilanKaynak;
      }
      const rehber = $('#b2-olcut-rehber');
      if (rehber) rehber.innerHTML = b2OlcutHtml(m);
      b2OlcutBagla();
    };
    b2OlcutBagla();
    if (b2ModulSec && typeof b2ModulSec === 'object') {
      b2ModulSec.onchange = () => b2VarsayilanAyarla(b2ModulSec.value);
    }
    if (b2Form && typeof b2Form === 'object') {
      b2Form.onsubmit = e => {
        e?.preventDefault?.();
        const duzenleId = $('#b2-duzenle-id')?.value?.trim() || '';
        const modulId = $('#b2-modul')?.value || 'lesen';
        const mod = b2?.MODULLER?.[modulId];
        let olcutler = null;
        const oInputs = b2Form.querySelectorAll?.('[data-b2-olcut]') || [];
        if (oInputs.length && mod?.olcutler?.length) {
          const gecici = {};
          oInputs.forEach(inp => {
            if (inp.value === '') return;
            const val = Number(inp.value);
            const idx = Number(inp.dataset.b2Olcut);
            const anahtar = mod.olcutler[idx];
            if (anahtar && Number.isFinite(val) && val >= 0 && val <= 25) gecici[anahtar] = val;
          });
          if (Object.keys(gecici).length) olcutler = gecici;
        }
        const girdi = {
          modul: modulId,
          tarih: $('#b2-tarih')?.value || b2BugunStr,
          ad: $('#b2-ad')?.value || '',
          tur: $('#b2-tur')?.value || 'tam_deneme',
          kaynak: $('#b2-kaynak')?.value || 'cevap_anahtari',
          alinanPuan: $('#b2-alinan')?.value,
          mumkunPuan: $('#b2-mumkun')?.value,
          not: $('#b2-not')?.value || '',
          ...(olcutler ? { olcutler } : {}),
        };
        const r = duzenleId
          ? b2.kayitGuncelle(duzenleId, girdi, { depo: yerelDepo })
          : b2.kayitEkle(girdi, { depo: yerelDepo });
        if (!r.ok) {
          const durumEl = $('#b2-form-durum');
          if (durumEl) durumEl.textContent = r.hata || 'Kayıt doğrulanamadı.';
          return;
        }
        toast(duzenleId ? 'B2 kaydı güncellendi' : 'B2 kaydı deftere eklendi');
        ilerlemeEkran({ b2Modul: girdi.modul });
      };
    }
    if (secenek?.b2Modul && b2?.MODULLER?.[secenek.b2Modul]) {
      try { $('#b2-performans-bolumu')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); } catch {}
    }

    sayfa.addEventListener('keydown', e => {
      const parca = e.target.closest?.('[data-bilgi]');
      if (!parca) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); parca.click(); return; }
      const hedef = e.key === 'ArrowRight' ? parca.nextElementSibling : e.key === 'ArrowLeft' ? parca.previousElementSibling : null;
      if (!hedef) return;
      e.preventDefault();
      parca.tabIndex = -1; hedef.tabIndex = 0; hedef.focus(); hedef.click();
    });
    sayfa.addEventListener('click', e => {
      const parca = e.target.closest('[data-bilgi]');
      if (parca) {
        const bolum = parca.closest('section'), [ad, bilgi] = parca.dataset.bilgi.split('|');
        bolum.querySelectorAll('.secili').forEach(x => x.classList.remove('secili'));
        parca.classList.add('secili');
        bolum.querySelector('.ilr-bilgi').innerHTML = `<b>${esc(ad)}</b> ${esc(bilgi)}`;
        return;
      }
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.raporPratik) raporAdimBaslat();
      else if (b.dataset.raporAtla) {
        globalThis.beceriMotoru?.oneriAtla?.(b.dataset.raporAtla, rapor?.bugun, { tur: 'rapor', depo: yerelDepo });
        toast('Öneri atlandı');
        ilerlemeEkran();
      }
      else if (b.dataset.raporYz) raporYzGetir();
      else if (b.dataset.b2Studyo) ekranGoster('studyo', { sekme: b.dataset.b2Studyo });
      else if (b.dataset.b2FormModul && b2) {
        if ($('#b2-duzenle-id')) $('#b2-duzenle-id').value = '';
        if ($('#b2-form-baslik')) $('#b2-form-baslik').textContent = 'Yeni B2 Deneme / Pratik Kaydı';
        if ($('#b2-kaydet-btn')) $('#b2-kaydet-btn').textContent = 'Kaydı Deftere Ekle';
        if ($('#b2-iptal-btn')) $('#b2-iptal-btn').hidden = true;
        if ($('#b2-modul')) $('#b2-modul').value = b.dataset.b2FormModul;
        b2VarsayilanAyarla(b.dataset.b2FormModul);
        $('#b2-ad')?.focus?.();
      }
      else if (b.dataset.b2Aktar && b2) {
        const sonuc = b2.okumaSkorlariniAktar({ depo: yerelDepo, okumaKutuphanesi: globalThis.okumaKutuphanesi });
        toast(sonuc.eklenen ? `${sonuc.eklenen} okuma sonucu B2 defterine aktarıldı` : 'Aktarılacak yeni okuma sonucu yok');
        ilerlemeEkran({ b2Modul: 'lesen' });
      }
      else if (b.dataset.b2Duzenle && b2) {
        const kayit = b2Ozet?.kayitlar?.find(x => x.id === b.dataset.b2Duzenle);
        if (!kayit) return;
        if ($('#b2-duzenle-id')) $('#b2-duzenle-id').value = kayit.id;
        if ($('#b2-form-baslik')) $('#b2-form-baslik').textContent = 'B2 Kaydını Düzenle';
        if ($('#b2-kaydet-btn')) $('#b2-kaydet-btn').textContent = 'Değişiklikleri Kaydet';
        if ($('#b2-iptal-btn')) $('#b2-iptal-btn').hidden = false;
        if ($('#b2-modul')) $('#b2-modul').value = kayit.modul;
        if ($('#b2-tarih')) $('#b2-tarih').value = kayit.tarih;
        if ($('#b2-ad')) $('#b2-ad').value = kayit.ad;
        if ($('#b2-tur')) $('#b2-tur').value = kayit.tur;
        if ($('#b2-kaynak')) $('#b2-kaynak').value = kayit.kaynak;
        if ($('#b2-alinan')) $('#b2-alinan').value = String(kayit.alinanPuan);
        if ($('#b2-mumkun')) $('#b2-mumkun').value = String(kayit.mumkunPuan);
        if ($('#b2-not')) $('#b2-not').value = kayit.not || '';
        const rehber = $('#b2-olcut-rehber');
        const mBilgi = b2.MODULLER[kayit.modul];
        if (rehber) rehber.innerHTML = b2OlcutHtml(mBilgi);
        b2OlcutBagla();
        if (kayit.olcutler && mBilgi?.olcutler?.length) {
          b2Form?.querySelectorAll?.('[data-b2-olcut]')?.forEach?.(inp => {
            const ad = mBilgi.olcutler[Number(inp.dataset.b2Olcut)];
            if (ad && kayit.olcutler[ad] !== undefined) inp.value = String(kayit.olcutler[ad]);
          });
        }
        $('#b2-ad')?.focus?.();
      }
      else if (b.id === 'b2-iptal-btn') {
        ilerlemeEkran({ b2Modul: $('#b2-modul')?.value || 'lesen' });
      }
      else if (b.dataset.b2Sil) {
        const kId = b.dataset.b2Sil;
        const kutu = document.querySelector?.(`[data-b2-eylem="${kId}"]`);
        if (kutu) {
          kutu.innerHTML = `<button type="button" class="btn small danger" data-b2-sil-onay="${esc(kId)}">Silmeyi onayla</button><button type="button" class="btn small" data-b2-sil-iptal="${esc(kId)}">Vazgeç</button>`;
        }
      }
      else if (b.dataset.b2SilIptal) {
        const kId = b.dataset.b2SilIptal;
        const kutu = document.querySelector?.(`[data-b2-eylem="${kId}"]`);
        if (kutu) {
          kutu.innerHTML = `<button type="button" class="btn small" data-b2-duzenle="${esc(kId)}">Düzenle</button><button type="button" class="btn small" data-b2-sil="${esc(kId)}">Sil</button>`;
        }
      }
      else if (b.dataset.b2SilOnay && b2) {
        const s = b2.kayitSil(b.dataset.b2SilOnay, { onayli: true, depo: yerelDepo });
        if (s.ok) {
          toast('B2 kaydı silindi');
          ilerlemeEkran({ b2Modul: $('#b2-modul')?.value || 'lesen' });
        }
      }
      else if (b.dataset.zayif) { const z = zayif[+b.dataset.zayif]; pratikBaslat(z.sorular, z.ad, 'ilerleme'); }
      else if (b.dataset.sulukKonu) konuAc(suluk[+b.dataset.sulukKonu].unite);
      else if (b.dataset.suluk) {
        const k = suluk[+b.dataset.suluk];
        const sorular = k.ogeler.map(oge => ({ kart: k, oge, son: D.durum.get(k.id)?.ogeSon?.[oge.id] ?? -Infinity }))
          .sort((a, b) => a.son - b.son).slice(0, 5);
        pratikBaslat(sorular, `${uniteEtiketi(k.unite)} · ${k.baslik || TUR_AD[k.tur]}`, 'ilerleme');
      }
    });
  };
  f.yardimci = { seviye, sulukKartlar, konuSorulari, siradakiUnite, gunlukAktivite, calismaMetrikleri, bitisTahmini, yolDuraklari };
  return f;
})();
globalThis.ilerlemeEkran = ilerlemeEkran;
