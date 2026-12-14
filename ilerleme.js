'use strict';

/* İlerleme (İstatistik) ekranı: konu ilerlemesi, günlük aktivite grafikleri,
   kart durumu/türü dağılımı (SVG halka + yatay çubuklar), hata analizi ve tekrar takvimi.
   Ünite durumları:
     Başlanmadı → hiçbir kartı görülmedi
     Devam ediyor → bazı kartları görüldü
     Tamamlandı → bütün kartları en az bir kez görüldü
     Pekişti → bütün kartları görüldü ve en az %80'i olgun (FSRS kararlılığı ≥ 21 gün) */
const ilerlemeEkran = (() => {
  const SEVIYELER = ['A1', 'A2', 'B1', 'B2'];
  const PEKISME_ORANI = 0.8;
  const MIN_GUN = 7, SON_GUN = 14, BAKILAN_GUN = 42;
  const sayi = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
  const DURUM_AD = { baslanmadi: 'Başlanmadı', devam: 'Devam ediyor', tamam: 'Tamamlandı', pekisti: 'Pekişti' };
  const KART_AD = { yeni: 'Yeni', ogren: 'Öğreniliyor', genc: 'Genç', olgun: 'Olgun' };
  const GUN_KISA = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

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
  const genislik = (a, b) => (b ? 100 * a / b : 0).toFixed(1) + '%';

  function cubuk(t, etiket) {
    return `<div class="prog" role="progressbar" aria-label="${esc(etiket)}" aria-valuemin="0" aria-valuemax="${t.kart || 1}" aria-valuenow="${t.goruldu}">
      <i style="width:${genislik(t.olgun, t.kart)};background:var(--ok)"></i>
      <i style="width:${genislik(t.goruldu - t.olgun, t.kart)};background:var(--acc);opacity:.55"></i>
    </div>`;
  }

  // Son `gunSayisi` çalışma gününün yığılmış aktivite verisi (doğru/iyi vs tekrar/zor ve süre).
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
      if (l.ok === 'biliyorum' || l.r >= 3) veri.dogru++;
      else veri.zor++;
      if (l.ms > 0) veri.ms += l.ms;
    }
    return [...harita.values()];
  }

  // Son `gunSayisi` gündeki çalışma metrikleri (toplam tekrar, doğruluk oranı, süre, ortalama sn, biliyorum sayısı).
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
      const ok = bil || l.r >= 3 || l.ok === 'dogru';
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

  // Kart türlerine göre (Kelime, Kalıp, Kural, Tanıma, Dikte) ilerleme dağılımı.
  function kartTuruDagilimi(kartlar) {
    const turler = ['kelime', 'kalip', 'kural', 'tanima', 'dikte'];
    return turler.map(tur => {
      const liste = kartlar.filter(k => k.tur === tur);
      let goruldu = 0, olgun = 0;
      for (const k of liste) {
        const d = kartDurumu(k);
        if (d !== 'yeni') goruldu++;
        if (d === 'olgun') olgun++;
      }
      return { tur, ad: TUR_AD[tur] || tur, toplam: liste.length, goruldu, olgun };
    }).filter(x => x.toplam > 0);
  }

  // SVG Halka (Donut) grafiği: Olgun, Genç, Öğreniliyor, Yeni kart oranlarını görselleştirir.
  function halkaGrafikHtml(say, toplam) {
    const top = toplam || 1;
    const r = 44, cevre = 2 * Math.PI * r;
    const dilimler = [
      { ad: 'Olgun', deger: say.olgun, renk: 'var(--ok)' },
      { ad: 'Genç', deger: say.genc, renk: 'var(--acc)' },
      { ad: 'Öğreniliyor', deger: say.ogren, renk: 'var(--warn)' },
      { ad: 'Yeni', deger: say.yeni, renk: 'var(--chip)' },
    ];
    let ofset = 0;
    const halkalar = dilimler.filter(d => d.deger > 0).map(d => {
      const uzunluk = (d.deger / top) * cevre;
      const cizgi = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${d.renk}" stroke-width="14" stroke-dasharray="${uzunluk.toFixed(2)} ${(cevre - uzunluk).toFixed(2)}" stroke-dashoffset="${(-ofset).toFixed(2)}" transform="rotate(-90 60 60)"/>`;
      ofset += uzunluk;
      return cizgi;
    }).join('');
    const gorulen = say.olgun + say.genc + say.ogren;
    return `<div class="ilr-donut-kapsam">
      <svg class="ilr-donut" viewBox="0 0 120 120" role="img" aria-label="Kart dağılımı grafiği">
        <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--chip)" stroke-width="14"/>
        ${halkalar}
        <text x="60" y="56" text-anchor="middle" class="ilr-donut-ana">${yuzde(gorulen, toplam)}</text>
        <text x="60" y="73" text-anchor="middle" class="ilr-donut-alt">görüldü</text>
      </svg>
      <div class="ilr-donut-liste">
        ${dilimler.map(d => `<div class="ilr-donut-satir">
          <span><i class="dot" style="background:${d.renk}"></i>${d.ad}</span>
          <b>${sayi.format(d.deger)} <span class="small muted">(${yuzde(d.deger, toplam)})</span></b>
        </div>`).join('')}
      </div>
    </div>`;
  }

  // Son 42 takvim gününde, her çalışma gününde ilk kez görülen kart sayısı ('biliyorum' hariç).
  function yeniKartHizi(hedefKartlar) {
    const hedef = new Set(hedefKartlar.map(k => k.id)), b = bugun();
    const gunler = new Map(), ilk = new Set();
    const olaylar = D.kayitlar.map(l => ({ c: l.c, ok: l.ok, t: Date.parse(l.t) })).filter(x => Number.isFinite(x.t)).sort((a, b) => a.t - b.t);
    for (const { c, ok, t } of olaylar) {
      if (ok === 'oge_biliyorum') continue;
      const g = gunNo(t);
      if (g > b) continue;
      if (ok !== 'biliyorum' && g > b - BAKILAN_GUN && !gunler.has(g)) gunler.set(g, 0);
      if (ilk.has(c)) continue;
      ilk.add(c);
      if (ok !== 'biliyorum' && gunler.has(g) && hedef.has(c)) gunler.set(g, gunler.get(g) + 1);
    }
    return [...gunler.values()].slice(-SON_GUN);
  }

  function ceyrek(s, oran) {
    const i = (s.length - 1) * oran, a = Math.floor(i), u = Math.ceil(i);
    return s[a] + (s[u] - s[a]) * (i - a);
  }

  function haftaYaz(gun, haftaGunu) { return haftaGunu ? ` · yaklaşık ${sayi.format(gun / haftaGunu)} hafta` : ''; }

  function tahminHtml(kalan, hizlar, gunlukYeni, haftaGunu) {
    if (!kalan) return '<p><b>Hedefteki bütün kartları gördün.</b> Artık tekrarlarla pekiştirme aşamasındasın.</p>';
    let kisisel;
    if (hizlar.length < MIN_GUN) kisisel = `Kişisel tahmin için <b>${hizlar.length} / ${MIN_GUN}</b> çalışma günü kaydedildi.`;
    else {
      const s = [...hizlar].sort((a, b) => a - b), hizli = ceyrek(s, .75), yavas = ceyrek(s, .25);
      if (!hizli) kisisel = 'Son çalışma günlerinde hedefe ait yeni kart görülmedi.';
      else {
        const alt = Math.ceil(kalan / hizli), ust = yavas > 0 ? Math.ceil(kalan / yavas) : null;
        kisisel = `Mevcut temponla <b>yaklaşık ${sayi.format(alt)}${ust && ust !== alt ? '–' + sayi.format(ust) : ''} çalışma günü</b>${haftaYaz(alt, haftaGunu)}.`;
      }
    }
    const senaryo = Math.ceil(kalan / gunlukYeni);
    return `<p>${kisisel}</p><p>Günde ${sayi.format(gunlukYeni)} yeni kartla <b>${sayi.format(senaryo)} çalışma günü</b>${haftaYaz(senaryo, haftaGunu)}.</p>`;
  }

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
      if (l.r <= 2) k.hata++;
    }
    return [...konular.values()].filter(k => k.hata)
      .sort((a, b) => b.hata - a.hata || b.hata / b.toplam - a.hata / a.toplam).slice(0, 3)
      .map(k => ({ ...k, ad: `${uniteEtiketi(k.kart.unite)} · ${k.kart.baslik || TUR_AD[k.kart.tur]}`, sorular: konuSorulari(k.kart) }));
  }

  // Kartın konusundan (kural kartı ya da ünitedeki aynı türden kartlar) en uzun süredir sorulmayan sorular.
  function konuSorulari(kart, adet = 5) {
    const kaynak = kart.tur === 'kural' ? [kart] : kart.unite.kartlar.filter(c => c.tur === kart.tur);
    return kaynak.flatMap(k => k.ogeler.map(oge => ({ kart: k, oge, son: D.durum.get(k.id)?.ogeSon?.[oge.id] ?? -Infinity })))
      .sort((a, b) => a.son - b.son).slice(0, adet);
  }

  // Sıradaki ünite: seviyeli, aktif ve henüz bütün kartları görülmemiş ilk ünite.
  function siradakiUnite(olcumler = D.uniteler.map(u => ({ u, o: uniteOlc(u), sv: seviye(u.no) }))) {
    return olcumler.find(x => x.o.toplam && x.sv && !D.ayar.pasif.includes(x.u.id) && x.o.goruldu < x.o.toplam);
  }

  const HATA_AD = { dogru: 'Doğru', harf: 'Büyük/küçük harf', umlaut: 'Umlaut yazımı', umlautEksik: 'Umlaut eksik',
    yazim: 'Yazım', yanlis: 'Yanlış', bos: 'Boş', oz: 'Öz değerlendirme', biliyorum: 'Zaten biliyorum', oge_biliyorum: 'Soru geçildi' };

  // Unutma sayısı eşiği aşan kartlar, en çok unutulan önce.
  function sulukKartlar(kartlar, esik = 4) {
    return kartlar.filter(k => (D.durum.get(k.id)?.unutma || 0) >= esik)
      .sort((a, b) => D.durum.get(b.id).unutma - D.durum.get(a.id).unutma);
  }

  // Son `gun` günün kayıtlarında sonuç koduna (ok) göre sayım.
  function hataTurleri(kayitlar, gun = 30, simdi = Date.now()) {
    const sinir = simdi - gun * 86400000, sayim = {};
    for (const l of kayitlar) {
      if (l.ok === 'oge_biliyorum') continue;
      const t = Date.parse(l.t);
      if (!l.ok || !(t >= sinir)) continue;
      sayim[l.ok] = (sayim[l.ok] || 0) + 1;
    }
    return sayim;
  }

  // Panelde yalnız hata türleri: doğru, büyük/küçük harf (harf), öz değerlendirme (oz) ve biliyorum sayılmaz.
  function hataPaneli(sayim) {
    return Object.entries(sayim).filter(([kod]) => !['dogru', 'harf', 'oz', 'biliyorum', 'oge_biliyorum'].includes(kod)).sort((a, b) => b[1] - a[1]);
  }

  function uniteSatiri(u, o) {
    const kurallar = u.kartlar.filter(k => k.tur === 'kural');
    const pasif = D.ayar.pasif.includes(u.id);
    return `<details class="ilr-unite">
      <summary>
        <span class="ilr-ad">${esc(u.baslik)}${pasif ? ' <span class="chip">Kapalı</span>' : ''}</span>
        <span class="ilr-durum d-${o.durum}">${DURUM_AD[o.durum]}</span>
        <span class="small muted ilr-sayi">${o.goruldu}/${o.toplam} kart · olgun ${yuzde(o.olgun, o.toplam)}</span>
      </summary>
      <div class="ilr-ic">
        ${cubuk({ kart: o.toplam, goruldu: o.goruldu, olgun: o.olgun }, u.baslik)}
        ${kurallar.length ? `<ul class="ilr-kurallar">${kurallar.map(k => {
          const d = kartDurumu(k);
          return `<li><span>${esc(k.baslik)}</span><span class="ilr-kart k-${d}">${KART_AD[d]}</span></li>`;
        }).join('')}</ul>` : ''}
        <div class="row">
          ${u.konu ? `<button class="btn small" data-konu="${esc(u.id)}">Konu anlatımı</button>` : ''}
          <button class="btn small" data-pratik="${esc(u.id)}">Bu üniteden pratik</button>
        </div>
      </div>
    </details>`;
  }

  function stilleriYukle() {
    if (document.getElementById('ilerleme-stilleri')) return;
    const stil = document.createElement('style');
    stil.id = 'ilerleme-stilleri';
    stil.textContent = `
      #ilerleme-sayfasi h1{font-size:1.625rem;margin:0 0 6px;letter-spacing:-.025em;line-height:1.18}
      @media(max-width:600px){#ilerleme-sayfasi h1{font-size:1.425rem}}
      #ilerleme-sayfasi p{margin:.5em 0}
      .ilr-ozet{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7.5rem),1fr));gap:10px;margin:14px 0}
      .ilr-ozet div{background:var(--panel-2);border:1px solid var(--line);border-radius:var(--radius);padding:11px 13px}
      .ilr-ozet b{display:block;font-size:1.45em;font-variant-numeric:tabular-nums;line-height:1.2}
      .ilr-seviye-izgara{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:12px;margin-top:8px}
      .ilr-seviye-kart{background:var(--panel-2);border:1px solid var(--line);border-radius:var(--radius);padding:13px 15px;display:grid;gap:8px;box-shadow:var(--shadow-sm)}
      .ilr-seviye-baslik{display:flex;justify-content:space-between;align-items:baseline}
      .ilr-seviye-baslik b{font-size:1.25em}
      .ilr-seviye-yuzde{font-weight:700;font-size:1.15em;color:var(--acc);font-variant-numeric:tabular-nums}
      .ilr-grup>summary{cursor:pointer;padding:10px 6px;margin:0 -6px;font-weight:600;border-radius:var(--radius-sm);transition:background-color .14s}
      .ilr-grup>summary:hover,.ilr-unite summary:hover{background:var(--panel-2)}
      .ilr-grup>summary:focus-visible,.ilr-unite summary:focus-visible,.ilr-secim select:focus-visible,.ilr-secim input:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
      .ilr-unite{border-top:1px solid var(--line)}
      .ilr-unite summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:10px 6px;margin:0 -6px;border-radius:var(--radius-sm);list-style-position:inside;transition:background-color .14s}
      .ilr-ad{flex:1 1 16rem;min-width:0;font-weight:500}
      .ilr-sayi{flex-basis:100%;padding-left:1.2em;font-variant-numeric:tabular-nums}
      .ilr-durum,.ilr-kart{font-size:12px;border-radius:99px;padding:2px 9px;background:var(--bg-subtle);border:1px solid var(--line);color:var(--muted);white-space:nowrap}
      .d-devam,.k-ogren{background:var(--warn-bg);border-color:var(--warn-border);color:var(--warn)}
      .d-tamam,.k-genc{background:var(--acc-soft);border-color:color-mix(in srgb,var(--acc) 26%,var(--line));color:var(--acc)}
      .d-pekisti,.k-olgun{background:var(--ok-bg);border-color:var(--ok-border);color:var(--ok)}
      .ilr-ic{padding:0 0 14px 1.2em;display:grid;gap:10px}
      .ilr-kurallar{list-style:none;margin:0;padding:0;display:grid;gap:6px}
      .ilr-kurallar li{display:flex;justify-content:space-between;gap:10px;font-size:14px;padding:4px 0;border-bottom:1px solid var(--line)}
      .ilr-kurallar li:last-child{border-bottom:0}
      .ilr-secim{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;align-items:center}
      .ilr-secim select,.ilr-secim input{border:1px solid var(--line-strong);border-radius:var(--radius-sm);background:var(--panel-2);color:inherit;padding:7px 10px;min-height:40px}
      .ilr-secim input{width:6.5rem;font-variant-numeric:tabular-nums}
      .ilr-tahmin{background:var(--panel-2);border:1px solid var(--line);padding:10px 13px;border-radius:var(--radius);margin-top:12px}
      .ilr-zayif{list-style:none;padding:0;margin:0}
      .ilr-zayif li{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 0;border-top:1px solid var(--line)}
      .ilr-zayif li:first-child{border-top:0}
      .ilr-aktivite{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:5px;align-items:end;height:126px;margin:14px 0 8px;padding-top:16px}
      .ilr-akt-sutun{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;font-size:11px;color:var(--muted);min-width:0}
      .ilr-akt-yigin{width:76%;display:flex;flex-direction:column;justify-content:flex-end;border-radius:4px 4px 0 0;overflow:hidden;min-height:2px;background:var(--bg-subtle)}
      .ilr-akt-yigin i{display:block;width:100%}
      .ilr-akt-sayi{font-size:11px;font-weight:600;color:var(--ink);font-variant-numeric:tabular-nums;margin-bottom:2px}
      .ilr-akt-etiket{margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
      .ilr-donut-kapsam{display:grid;grid-template-columns:130px 1fr;gap:18px;align-items:center;margin:10px 0 16px}
      .ilr-donut{width:130px;height:130px;display:block}
      .ilr-donut-ana{font-size:18px;font-weight:700;fill:var(--ink);font-variant-numeric:tabular-nums}
      .ilr-donut-alt{font-size:11px;fill:var(--muted)}
      .ilr-donut-liste{display:grid;gap:6px}
      .ilr-donut-satir{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:14px;font-variant-numeric:tabular-nums}
      .ilr-tur-liste{display:grid;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
      .ilr-tur-satir{display:grid;gap:4px}
      .ilr-hata-cubuk{height:7px;background:var(--bg-subtle);border-radius:99px;overflow:hidden;margin-top:4px;width:100%}
      .ilr-hata-cubuk i{display:block;height:100%;background:var(--bad);border-radius:99px}
      @media(max-width:480px){
        .ilr-donut-kapsam{grid-template-columns:1fr;justify-items:center}
        .ilr-donut-liste{width:100%}
        .ilr-akt-etiket{font-size:9px}
      }
      @media(max-width:380px){.ilr-secim{grid-template-columns:1fr}}
    `;
    document.head.append(stil);
  }

  function ayarSayi(deger, alt, ust, varsayilan) {
    return Number.isInteger(deger) && deger >= alt && deger <= ust ? deger : varsayilan;
  }

  const f = function ilerlemeEkran(secenek = {}) {
    stilleriYukle();
    const hedef = SEVIYELER.includes(D.ayar.ilerlemeHedefi) ? D.ayar.ilerlemeHedefi : 'B2';
    const hedefSira = SEVIYELER.indexOf(hedef);
    const haftaGunu = ayarSayi(D.ayar.calismaGunleri, 0, 7, 0);
    const gunlukYeni = ayarSayi(D.ayar.tahminYeniGunluk, 1, 500, ayarSayi(D.ayar.yeniLimit, 1, 500, 20));

    const olcumler = D.uniteler.map(u => ({ u, o: uniteOlc(u), sv: seviye(u.no) }));
    const kartli = olcumler.filter(x => x.o.toplam);
    const genel = topla(kartli.filter(x => x.sv));
    const siradaki = siradakiUnite(kartli);
    const hedefListe = kartli.filter(x => x.sv && !D.ayar.pasif.includes(x.u.id) && SEVIYELER.indexOf(x.sv) <= hedefSira);
    const hedefT = topla(hedefListe);
    const hedefKartlar = hedefListe.flatMap(x => x.u.kartlar);
    const aktifKartlar = D.sira.filter(k => !pasifMi(k));
    const zayif = zayifKonular(aktifKartlar);
    const suluk = sulukKartlar(aktifKartlar);
    const hataListe = hataPaneli(hataTurleri(D.kayitlar));
    const hataToplam = hataListe.reduce((a, [, n]) => a + n, 0);
    const hataMax = hataListe.length ? hataListe[0][1] : 1;
    const st = globalThis.studyoMotor;
    const dna = st ? st.hataDnaAnaliz(D.kayitlar, D.kartlar) : null;
    const kal = st ? st.fsrsKalibrasyonAnalizi(D.kayitlar, FSRS, gunNo) : null;

    // Yeni görsel istatistik verileri
    const aktivite = gunlukAktivite(D.kayitlar, 14);
    const aktMax = Math.max(1, ...aktivite.map(x => x.toplam));
    const metrik = calismaMetrikleri(D.kayitlar, 30);
    const durumSay = { yeni: 0, ogren: 0, genc: 0, olgun: 0 };
    for (const k of aktifKartlar) durumSay[kartDurumu(k)]++;
    const turDagilim = kartTuruDagilimi(aktifKartlar);

    const aktiviteHtml = `<section class="panel">
      <h2>Çalışma aktivitesi ve performans</h2>
      <div class="ilr-ozet">
        <div><b>${sayi.format(metrik.yanitlananTekrar)}</b><span class="small muted">son 30 gün yanıt${metrik.toplamTekrar > metrik.yanitlananTekrar ? ` (+${sayi.format(metrik.toplamTekrar - metrik.yanitlananTekrar)} eleme)` : ''}</span></div>
        <div><b>${metrik.yanitDogrulukOrani === null ? '—' : yuzde(metrik.yanitDogrulukOrani, 1)}</b><span class="small muted">yanıt doğruluk oranı</span></div>
        <div><b>${metrik.toplamDakika ? metrik.toplamDakika + ' dk' : '—'}</b><span class="small muted">son 30 gün süre</span></div>
        <div><b>${metrik.ortSaniye ? sayi.format(metrik.ortSaniye) + ' sn' : '—'}</b><span class="small muted">kart başına süre</span></div>
      </div>
      <h3 class="small" style="margin:12px 0 4px">Son 14 gün çözülen kartlar</h3>
      <div class="ilr-aktivite" role="img" aria-label="Son 14 günlük çalışma aktivitesi grafiği">
        ${aktivite.map(g => {
          const boy = g.toplam ? Math.max(6, Math.round(82 * g.toplam / aktMax)) : 2;
          const dogruOran = g.toplam ? (100 * g.dogru / g.toplam).toFixed(1) : 0;
          const zorOran = g.toplam ? (100 * g.zor / g.toplam).toFixed(1) : 0;
          return `<div class="ilr-akt-sutun" title="${g.tarih}: ${g.toplam} cevap (${g.dogru} iyi/doğru, ${g.zor} tekrar/zor)">
            <span class="ilr-akt-sayi">${g.toplam || ''}</span>
            <div class="ilr-akt-yigin" style="height:${boy}%">
              ${g.zor ? `<i style="height:${zorOran}%;background:var(--warn)"></i>` : ''}
              ${g.dogru ? `<i style="height:${dogruOran}%;background:var(--ok)"></i>` : ''}
            </div>
            <span class="ilr-akt-etiket">${esc(g.etiket)}</span>
          </div>`;
        }).join('')}
      </div>
      <div class="legend">
        <span><i class="dot" style="background:var(--ok)"></i>İyi / Kolay / Biliyorum</span>
        <span><i class="dot" style="background:var(--warn)"></i>Tekrar / Zor</span>
        ${metrik.biliyorumSayisi ? `<span>· Toplam <b>${sayi.format(metrik.biliyorumSayisi)}</b> kart „zaten biliyorum“ olarak geçildi</span>` : ''}
      </div>
    </section>`;

    const dagilimHtml = `<section class="panel">
      <h2>Kart dağılımı ve türler</h2>
      ${halkaGrafikHtml(durumSay, aktifKartlar.length)}
      <div class="ilr-tur-liste">
        ${turDagilim.map(t => `<div class="ilr-tur-satir">
          <div class="row spread"><span class="small"><b>${esc(t.ad)}</b></span><span class="small muted">${sayi.format(t.goruldu)} / ${sayi.format(t.toplam)} görüldü · olgun ${yuzde(t.olgun, t.toplam)}</span></div>
          ${cubuk({ kart: t.toplam, goruldu: t.goruldu, olgun: t.olgun }, t.ad + ' ilerlemesi')}
        </div>`).join('')}
      </div>
    </section>`;

    const seviyeHtml = `<div class="ilr-seviye-izgara">${SEVIYELER.map(sv => {
      const t = topla(kartli.filter(x => x.sv === sv));
      if (!t.unite) return '';
      return `<div class="ilr-seviye-kart">
        <div class="ilr-seviye-baslik"><b>${sv}</b><span class="ilr-seviye-yuzde">${yuzde(t.goruldu, t.kart)}</span></div>
        ${cubuk(t, sv + ' ilerlemesi')}
        <div class="small muted">${t.tamam}/${t.unite} ünite tamam · ${t.pekisti} pekişti · ${sayi.format(t.olgun)}/${sayi.format(t.kart)} olgun</div>
      </div>`;
    }).join('')}</div>`;

    const gruplar = [...SEVIYELER, null].map(sv => {
      const liste = olcumler.filter(x => x.sv === sv && (x.o.toplam || x.u.konu));
      if (!liste.length) return '';
      const acik = siradaki ? siradaki.sv === sv : sv === 'B2';
      return `<details class="ilr-grup" ${acik ? 'open' : ''}>
        <summary>${sv ? sv + ' üniteleri' : 'Kişisel'}</summary>
        ${liste.map(({ u, o }) => o.toplam ? uniteSatiri(u, o)
          : `<div class="ilr-unite" style="padding:9px 0"><span>${esc(u.baslik)}</span> <button class="btn small" data-konu="${esc(u.id)}">Konu anlatımı</button></div>`).join('')}
      </details>`;
    }).join('');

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
    const raporHtml = rapor ? `<section class="panel" id="haftalik-ogretmen-raporu">
      <div class="row spread" style="margin-bottom:6px"><h2 style="margin:0">Haftalık öğretmen raporu</h2><span class="chip">${esc(raporDurumEtiketi[rapor.gelisim.durum] || 'Bugün hariç')} · bugün hariç</span></div>
      <div class="ilr-ozet">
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
      ${globalThis.yzMotoru?.etkinMi?.() ? '<div id="rapor-yz-cikti" class="small muted" style="margin-top:8px" role="status"></div>' : ''}
    </section>` : '';

    const b2 = globalThis.b2Performans;
    const b2SeciliModul = b2?.MODULLER?.[secenek?.b2Modul] ? secenek.b2Modul : 'lesen';
    const b2Ozet = b2?.genelOzet?.({ depo: yerelDepo }) || null;
    const b2ModBilgi = b2?.MODULLER?.[b2SeciliModul] || null;
    const b2BugunStr = new Date().toISOString().slice(0, 10);
    const b2OlcutHtml = (m) => (m?.olcutler?.length
      ? `<p class="small muted" style="margin:4px 0 0">Ölçüt bazlı değerlendirme (${esc(m.ad)}): ${m.olcutler.map(esc).join(' · ')}</p>`
      : '<p class="small muted" style="margin:4px 0 0">Cevap anahtarı puanına dayalı kayıt (kelime sayısı veya konuşma süresinden puan türetilmez).</p>');
    const b2Html = b2Ozet ? `<section class="panel" id="b2-performans-bolumu">
      <div class="row spread" style="margin-bottom:6px">
        <div>
          <h2 style="margin:0">Goethe-Zertifikat B2 Performans Takibi</h2>
          <p class="small muted" style="margin:4px 0 0">Dört modül ayrı izlenir; birleşik sınav puanı veya geçme garantisi verilmez.</p>
        </div>
        <span class="chip">Hedef: ${esc(b2Ozet.hedefTarih)}</span>
      </div>
      <p class="small muted" style="margin:0 0 8px">${esc(b2Ozet.cihazYerelNotu)} ${esc(b2Ozet.resmiKaynak.not)}</p>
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
      <p class="small muted" style="margin:6px 0 8px">Resmî kaynak (${esc(b2Ozet.resmiKaynak.tarih)}): ${b2Ozet.resmiKaynak.baglantilar.map(b => `<a href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">${esc(b.ad)}</a>`).join(' · ')}</p>
      <div class="row" style="margin-bottom:8px">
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
          : '<p class="small muted" id="b2-kayit-liste" style="margin:6px 0 0">Henüz kayıtlı B2 denemesi veya kısa pratiği yok.</p>'}
      </div>
    </section>` : '';

    $('#app').innerHTML = `<div id="ilerleme-sayfasi">
      <section class="panel">
        <h1>Konu ilerlemesi ve İstatistikler</h1>
        <p>${siradaki ? `Sıradaki ünite: <b>${esc(siradaki.u.baslik)}</b> · ${siradaki.o.goruldu}/${siradaki.o.toplam} kart görüldü`
          : '<b>Aktif ünitelerdeki bütün kartları gördün.</b>'}</p>
        <div class="ilr-ozet">
          <div><b>${genel.tamam}/${genel.unite}</b><span class="small muted">ünite tamamlandı</span></div>
          <div><b>${genel.pekisti}</b><span class="small muted">ünite pekişti</span></div>
          <div><b>${yuzde(genel.goruldu, genel.kart)}</b><span class="small muted">kart görüldü</span></div>
          <div><b>${yuzde(genel.olgun, genel.kart)}</b><span class="small muted">kart olgun</span></div>
        </div>
        ${cubuk(genel, 'Genel ilerleme')}
        <div class="legend"><span><i class="dot" style="background:var(--ok)"></i>Olgun</span><span><i class="dot" style="background:var(--acc);opacity:.55"></i>Görüldü</span><span><i class="dot" style="background:var(--chip)"></i>Görülmedi</span></div>
        <p class="small muted">Bir ünitenin bütün kartlarını en az bir kez gördüğünde ünite <b>Tamamlandı</b> olur. Kartlarının en az %80'i olgunlaştığında (tekrar aralığı 3 haftayı geçtiğinde) <b>Pekişti</b> olur.</p>
      </section>
      ${raporHtml}
      ${b2Html}
      ${aktiviteHtml}
      ${dagilimHtml}
      <section class="panel"><h2>Seviyeler</h2>${seviyeHtml}</section>
      <section class="panel">
        <h2>Bitirme tahmini</h2>
        <div class="ilr-secim">
          <label for="ilr-hedef">Hedef seviye (öncekileri de kapsar)</label>
          <select id="ilr-hedef">${SEVIYELER.map(s => `<option ${s === hedef ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <label for="ilr-gunluk">Günde kaç yeni kart?</label>
          <input id="ilr-gunluk" type="number" min="1" max="500" inputmode="numeric" value="${gunlukYeni}">
          <label for="ilr-hafta">Haftada kaç gün çalışırsın?</label>
          <select id="ilr-hafta"><option value="0">Belirtme</option>${[1, 2, 3, 4, 5, 6, 7].map(i => `<option ${i === haftaGunu ? 'selected' : ''}>${i}</option>`).join('')}</select>
        </div>
        <p><b>${hedefT.tamam}/${hedefT.unite}</b> ünite tamamlandı · ${sayi.format(hedefT.kart - hedefT.goruldu)} kart henüz görülmedi</p>
        <div class="ilr-tahmin" aria-live="polite">${tahminHtml(hedefT.kart - hedefT.goruldu, yeniKartHizi(hedefKartlar), gunlukYeni, haftaGunu)}</div>
      </section>
      ${zayif.length ? `<section class="panel"><h2>Zorlandığın konular</h2>
        <p class="small muted">Son ${SON_GUN} günde Tekrar veya Zor puanı verdiğin konular.</p>
        <ul class="ilr-zayif">${zayif.map((z, i) => `<li><span>${esc(z.ad)} <span class="small muted">· ${z.hata}/${z.toplam}</span></span>
          <button class="btn small" data-zayif="${i}">${z.sorular.length} soru çöz</button></li>`).join('')}</ul></section>` : ''}
      ${suluk.length ? `<section class="panel"><h2>Takıldığın kartlar</h2>
        <p class="small muted">4 ya da daha fazla kez unuttuğun kartlar.</p>
        <ul class="ilr-zayif">${suluk.slice(0, 10).map((k, i) => `<li><span>${esc(uniteEtiketi(k.unite))} · ${esc(k.baslik || TUR_AD[k.tur])} <span class="small muted">· ${D.durum.get(k.id).unutma} kez unutuldu</span></span>
          <span class="row"><button class="btn small" data-suluk-konu="${i}">Konu</button> <button class="btn small" data-suluk="${i}">5 soru</button></span></li>`).join('')}</ul></section>` : ''}
      ${hataToplam ? `<section class="panel"><h2>Hata türleri</h2>
        <p class="small muted">Son 30 gündeki yanlış ve yarı doğru cevapların dağılımı (${sayi.format(hataToplam)} hata).</p>
        <ul class="ilr-zayif">${hataListe.map(([kod, n]) => `<li style="display:block">
          <div class="row spread"><span>${esc(HATA_AD[kod] || kod)}</span><b>${n} <span class="small muted">(${yuzde(n, hataToplam)})</span></b></div>
          <div class="ilr-hata-cubuk"><i style="width:${(100 * n / hataMax).toFixed(1)}%"></i></div>
        </li>`).join('')}</ul></section>` : ''}
      ${dna?.kategoriler?.length ? `<section class="panel">
        <div class="row spread" style="margin-bottom:6px"><h2 style="margin:0">Hata DNA’sı &amp; Sniper Drill</h2><button class="btn small" type="button" data-ilr-studyo="dna">Tüm Koç Paneli</button></div>
        <p class="small muted">Son 30 günün hataları Almanca dil bilgisi kalıplarına göre gruplandı.</p>
        <ul class="ilr-zayif">${dna.kategoriler.slice(0, 4).map(k => `<li>
          <span><b>${esc(k.ad)}</b> <span class="small muted">· ${k.adet} hata (${yuzde(k.oran, 1)})</span></span>
          <button class="btn small" type="button" data-ilr-sniper="${esc(k.id)}">5 dk Sniper Drill</button>
        </li>`).join('')}</ul>
      </section>` : ''}
      ${kal ? `<section class="panel">
        <div class="row spread" style="margin-bottom:6px"><h2 style="margin:0">FSRS-6 Kalibrasyon Durumu</h2><span class="chip">${kal.toplamTekrar} / 1.000 tekrar</span></div>
        <div class="prog" style="margin:8px 0"><i style="width:${Math.min(100, Math.round(100 * kal.toplamTekrar / 1000))}%;background:${kal.hazir ? 'var(--ok)' : 'var(--acc)'}"></i></div>
        <p class="small muted">${esc(kal.yorum)}</p>
        <div class="row"><button class="btn small" type="button" data-ilr-studyo="dna">Kalibrasyon ve Koç Detayı</button></div>
      </section>` : ''}
      <section class="panel"><h2>Üniteler ve konular</h2>${gruplar}</section>
      ${gelecekTekrarlarHtml()}
    </div>`;

    const ayarla = (id, anahtar, donustur) => {
      $('#' + id).onchange = e => {
        const deger = donustur(e.target.value);
        if (deger === undefined) return;
        D.ayar[anahtar] = deger;
        ayarKaydet();
        ilerlemeEkran();
        $('#' + id)?.focus({ preventScroll: true });
      };
    };
    ayarla('ilr-hedef', 'ilerlemeHedefi', x => SEVIYELER.includes(x) ? x : 'B2');
    ayarla('ilr-gunluk', 'tahminYeniGunluk', x => ayarSayi(Number(x), 1, 500, undefined));
    ayarla('ilr-hafta', 'calismaGunleri', x => ayarSayi(Number(x), 0, 7, 0));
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
        ? 'YZ haftalık geri bildirim (FSRS dışı)'
        : `Yerel özet (${sonuc.neden || 'çevrimdışı/kapalı'})`;
      ciktiEl.innerHTML = sonuc.veri
        ? `<b>${esc(kaynakNotu)}:</b> ${esc(sonuc.veri.ozet || '')}${sonuc.veri.odakOnerisi ? ` — <span>${esc(sonuc.veri.odakOnerisi)}</span>` : ''}`
        : esc(kaynakNotu);
    };
    const sayfa = $('#ilerleme-sayfasi');
    const b2Form = b2 ? $('#b2-kayit-form') : null;
    const b2ModulSec = b2 ? $('#b2-modul') : null;
    const b2VarsayilanAyarla = (mId) => {
      const m = b2?.MODULLER?.[mId];
      if (!m) return;
      const duzenleId = $('#b2-duzenle-id')?.value;
      if (!duzenleId) {
        if ($('#b2-mumkun')) $('#b2-mumkun').value = String(m.varsayilanMumkun);
        if ($('#b2-kaynak')) $('#b2-kaynak').value = m.varsayilanKaynak;
      }
      const rehber = $('#b2-olcut-rehber');
      if (rehber) rehber.innerHTML = b2OlcutHtml(m);
    };
    if (b2ModulSec && typeof b2ModulSec === 'object') {
      b2ModulSec.onchange = () => b2VarsayilanAyarla(b2ModulSec.value);
    }
    if (b2Form && typeof b2Form === 'object') {
      b2Form.onsubmit = e => {
        e?.preventDefault?.();
        const duzenleId = $('#b2-duzenle-id')?.value?.trim() || '';
        const girdi = {
          modul: $('#b2-modul')?.value || 'lesen',
          tarih: $('#b2-tarih')?.value || b2BugunStr,
          ad: $('#b2-ad')?.value || '',
          tur: $('#b2-tur')?.value || 'tam_deneme',
          kaynak: $('#b2-kaynak')?.value || 'cevap_anahtari',
          alinanPuan: $('#b2-alinan')?.value,
          mumkunPuan: $('#b2-mumkun')?.value,
          not: $('#b2-not')?.value || '',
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

    sayfa.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.raporPratik) raporAdimBaslat();
      else if (b.dataset.raporAtla) {
        globalThis.beceriMotoru?.oneriAtla?.(b.dataset.raporAtla, rapor?.bugun, 'rapor', yerelDepo);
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
        if (rehber) rehber.innerHTML = b2OlcutHtml(b2.MODULLER[kayit.modul]);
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
      else if (b.dataset.konu) konuAc(D.uniteler.find(u => u.id === b.dataset.konu));
      else if (b.dataset.ilrSniper) st?.sniperDrillBaslat?.(b.dataset.ilrSniper, 'ilerleme');
      else if (b.dataset.ilrStudyo) ekranGoster('studyo', { sekme: b.dataset.ilrStudyo });
      else if (b.dataset.zayif) { const z = zayif[+b.dataset.zayif]; pratikBaslat(z.sorular, z.ad, 'ilerleme'); }
      else if (b.dataset.sulukKonu) konuAc(suluk[+b.dataset.sulukKonu].unite);
      else if (b.dataset.suluk) {
        const k = suluk[+b.dataset.suluk];
        const sorular = k.ogeler.map(oge => ({ kart: k, oge, son: D.durum.get(k.id)?.ogeSon?.[oge.id] ?? -Infinity }))
          .sort((a, b) => a.son - b.son).slice(0, 5);
        pratikBaslat(sorular, `${uniteEtiketi(k.unite)} · ${k.baslik || TUR_AD[k.tur]}`, 'ilerleme');
      }
      else if (b.dataset.pratik) {
        const u = D.uniteler.find(x => x.id === b.dataset.pratik);
        const sorular = u.kartlar.flatMap(kart => kart.ogeler.map(oge => ({ kart, oge })));
        for (let i = sorular.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sorular[i], sorular[j]] = [sorular[j], sorular[i]]; }
        pratikBaslat(sorular.slice(0, PRATIK_LIMIT), u.baslik, 'ilerleme');
      }
    });
  };
  f.yardimci = { sulukKartlar, hataTurleri, hataPaneli, konuSorulari, siradakiUnite, gunlukAktivite, calismaMetrikleri, kartTuruDagilimi, yeniKartHizi };
  return f;
})();
