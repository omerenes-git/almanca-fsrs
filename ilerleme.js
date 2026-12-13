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

  // Tek kaynak: gece.js geceMotor.seviye (yüklenme sırası: gece.js, ilerleme.js'ten önce). Kişisel dosyalar (Hatalarım) → null.
  function seviye(no) {
    const s = globalThis.geceMotor.seviye(no);
    return s === 'Kişisel' ? null : s;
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
  // Çubuk katmanı ölçeği: oran [0,1] aralığına sıkıştırılır, toplam 0 ise 0; en çok 3 ondalık.
  const olcek = (a, b) => `scaleX(${b > 0 ? Number(Math.min(1, Math.max(0, a / b)).toFixed(3)) : 0})`;

  function cubuk(t, etiket) {
    return `<div class="prog" role="progressbar" aria-label="${esc(etiket)}" aria-valuemin="0" aria-valuemax="${t.kart || 1}" aria-valuenow="${t.goruldu}">
      <i style="transform:${olcek(t.goruldu, t.kart)};background:var(--acc);opacity:.55"></i>
      <i style="transform:${olcek(t.olgun, t.kart)};background:var(--ok)"></i>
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

  // Gaslicht sahnesinin altındaki tek bulgu: en çok titreyen ünite (eşitlikte düşük numara).
  // Pasif üniteler ve numarasız Kişisel dosyalar (Hatalarım) bulguya girmez.
  function gaslichtBulgu(veri) {
    let en = null;
    for (const b of (veri && veri.binalar) || []) {
      if (!(b.no >= 1) || b.pasif || !(b.say && b.say.titrek > 0)) continue;
      if (!en || b.say.titrek > en.say.titrek || (b.say.titrek === en.say.titrek && b.no < en.no)) en = b;
    }
    return en ? `En çok titreyen: Ünite ${en.no}, ${en.say.titrek} pencere` : 'Hiçbir pencerenin ışığı zayıflamadı';
  }

  function gaslichtDokum(bina) {
    const ad = bina.no >= 1 ? `Ünite ${bina.no}` : (bina.id === 'hatalarim' ? 'Hatalarım' : String(bina.id));
    const s = bina.say || {};
    return `<div class="ilr-gl-dokum-ust"><b>${esc(ad)}${bina.pasif ? ' (kapalı)' : ''}</b>
      <button class="btn small" type="button" id="gaslicht-dokum-kapat">Kapat</button></div>
      <dl class="ilr-gl-say">
        <div><dt>Işıkta</dt><dd><b>${s.isik | 0}</b></dd></div>
        <div><dt>Titrek</dt><dd><b>${s.titrek | 0}</b></dd></div>
        <div><dt>Karanlık</dt><dd><b>${s.karanlik | 0}</b></dd></div>
      </dl>`;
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
      .ilr-gl-bulgu{margin:10px 0 0;font-weight:600}
      .ilr-gl-dokum{margin-top:10px;padding:12px 14px;border:1px solid var(--line);border-radius:var(--radius);background:var(--panel-2)}
      .ilr-gl-dokum[hidden]{display:none}
      .ilr-gl-dokum:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
      .ilr-gl-dokum-ust{display:flex;justify-content:space-between;align-items:center;gap:10px}
      .ilr-gl-dokum .btn{min-height:44px;min-width:44px}
      .ilr-gl-say{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0 0}
      .ilr-gl-say div{padding:8px 10px;border:1px solid var(--line);border-radius:var(--radius-sm)}
      .ilr-gl-say dt{font-size:.85rem;color:var(--muted)}
      .ilr-gl-say dd{margin:0;font-variant-numeric:tabular-nums}
      .ilr-gl-say b{font-size:1.3em}
      .ilr-seviye-izgara{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:12px;margin-top:8px}
      .ilr-seviye-kart{background:var(--panel-2);border:1px solid var(--line);border-radius:var(--radius);padding:13px 15px;display:grid;gap:8px;box-shadow:var(--shadow-sm)}
      .ilr-seviye-baslik{display:flex;justify-content:space-between;align-items:baseline}
      .ilr-seviye-baslik b{font-size:1.25em}
      .ilr-seviye-yuzde{font-weight:600;font-size:1.15em;color:var(--acc);font-variant-numeric:tabular-nums}
      .ilr-grup>summary{cursor:pointer;padding:10px 6px;margin:0 -6px;font-weight:600;border-radius:var(--radius-sm);transition:background-color .14s}
      @media (hover: hover) and (pointer: fine){.ilr-grup>summary:hover,.ilr-unite summary:hover{background:var(--panel-2)}}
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
      .ilr-donut-ana{font-size:18px;font-weight:600;fill:var(--ink);font-variant-numeric:tabular-nums}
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

  // Her çalışma gününde kartın ilk yanıtı başarıyı, tüm yanıtları süreyi belirler.
  function donemOzeti(kayitlar, gun, simdi = Date.now()) {
    const bas = gunNo(simdi) - gun + 1;
    const gunler = Array.from({ length: gun }, (_, i) => ({
      tarih: new Date(gunBasi(bas + i)), ms: 0, ilk: new Map()
    }));
    const secilen = [];
    for (const l of kayitlar) {
      const t = Date.parse(l.t), g = gunler[gunNo(t) - bas];
      if (!g || t > simdi || !l.c || l.ok === 'oge_biliyorum' || l.ok === 'biliyorum') continue;
      secilen.push(l);
      if (l.ms > 0) g.ms += Math.min(l.ms, 120000);
      if (!g.ilk.has(l.c) || t < g.ilk.get(l.c).t) g.ilk.set(l.c, { t, l });
    }
    let toplam = 0, dogru = 0;
    for (const g of gunler) {
      for (const { l } of g.ilk.values()) {
        if (!l.ok) continue;
        toplam++;
        if (l.ok === 'dogru' || (l.ok === 'oz' && l.r >= 3)) dogru++;
      }
    }
    return { gunler, kayitlar: secilen, aktifGun: gunler.filter(g => g.ilk.size).length,
      ilkDogru: toplam ? dogru / toplam : null };
  }

  const donemler = [7, 14, 30, 90];
  let seciliDonem = 30;

  function grafikHtml(gunler) {
    const enCok = Math.max(...gunler.map(g => g.ms)) / 60000;
    const adim = enCok > 10 ? 10 : 2;
    const tavan = enCok ? Math.ceil(enCok / adim) * adim : 30;
    const son = gunler.length - 1;
    const tarihler = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' });
    return `<div class="ilr-sure">
      <div class="ilr-olcek" aria-hidden="true"><span>${tavan}</span><span>${tavan/2}</span><span>0</span></div>
      <div class="ilr-grafik" role="group" aria-label="Günlük çalışma süresi, günleri ok tuşlarıyla incele">
        ${gunler.map(({ tarih, ms }, i) => {
          const etiket = tarihler.format(tarih);
          const sure = ms > 0 && ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + ' sn' : sayi.format(ms / 60000) + ' dk';
          const isaret = i === 0 || i === son || (son === 29 ? [7, 14, 21].includes(i) : [1,2,3].some(x => Math.round(son*x/4) === i));
          return `<button type="button" tabindex="${i === son ? 0 : -1}" class="ilr-gun" aria-label="${etiket} · ${sure}">
            <i style="height:${(100*ms/(tavan*60000)).toFixed(3)+'%'};min-height:${ms ? 3 : 0}px"></i>
            ${isaret ? `<span>${etiket}</span>` : ''}
          </button>`;
        }).join('')}
        ${enCok ? '' : '<span class="ilr-bos-sure">Bu dönemde kayıtlı çalışma süresi yok.</span>'}
      </div>
    </div>`;
  }

  function ozetHtml(hedef, sayim, ozet, hata, pratikVar) {
    return `<section class="ilr-berlin">
      <div class="ilr-ust">
        <div class="ilr-baslik">
          <h1>İlerleme</h1>
          <select id="ilr-donem" aria-label="Özet için tarih aralığı">${donemler.map(g =>
            `<option value="${g}" ${g === seciliDonem ? 'selected' : ''}>Son ${g} gün</option>`).join('')}</select>
        </div>
        <div class="ilr-rakamlar">
          <div><strong>${ozet.aktifGun}</strong>Çalışılan gün</div>
          <div title="Her kartın her çalışma günündeki ilk yanıtı"><strong>${ozet.ilkDogru === null ? 'Veri yok' : '%' + Math.round(100 * ozet.ilkDogru)}</strong>İlk denemede doğru</div>
        </div>
        <div class="ilr-model">
          <canvas id="ilr-kapi" aria-label="Brandenburg Kapısı. Üniteler tamamlandıkça parçalar birleşir. Sürükleyerek veya ok tuşlarıyla döndür." title="Sürükle veya ok tuşlarıyla döndür · Başa almak için Home"></canvas>
          <div class="ilr-yedek" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        </div>
      </div>
      <div class="ilr-yol">
        <b>${sayim.tamam} / ${sayim.unite} ünite</b>
        <progress aria-label="Tamamlanan üniteler" max="${sayim.unite || 1}" value="${sayim.tamam}"></progress>
        ${D.kayitlar.length ? `<label for="ilr-hedef">Hedef Goethe ${hedef}</label>` : `<span>Hedef Goethe ${hedef}</span>`}
      </div>
      <h2>Günlük çalışma süresi <small>dk</small></h2>
      ${grafikHtml(ozet.gunler)}
      <div class="ilr-pratik">
        <b>En sık hata</b><span>${hata ? esc(hata.kisa) : 'Hata kaydı yok'}</span>
        ${!D.kayitlar.length ? '<button type="button" id="basla-ilerleme">İlk oturumu başlat <span aria-hidden="true">→</span></button>' : ''}
        ${pratikVar ? '<button type="button" data-ilr-pratik>Kısa pratik <span aria-hidden="true">→</span></button>' : ''}
      </div>
    </section>`;
  }

  function grafikBagla(sayfa) {
    const gunler = [...sayfa.querySelectorAll('.ilr-gun')];
    const sec = b => {
      for (const g of gunler) g.tabIndex = g === b ? 0 : -1;
      b.focus({ preventScroll: true });
    };
    gunler.forEach((b, i) => {
      b.onclick = () => sec(b);
      b.onkeydown = e => {
        const hedef = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: gunler.length - 1 }[e.key];
        if (hedef === undefined) return;
        e.preventDefault();
        if (gunler[hedef]) sec(gunler[hedef]);
      };
    });
  }

  // Brandenburg Kapısı. İlerledikçe önce sütunlar, sonra kanatlar ve çatı yerlerine oturur.
  function kapiModeli(T, sahne, oran) {
    const grup = (ana, x = 0, y = 0, z = 0) => {
      const g = new T.Group();
      g.position.set(x, y, z);
      ana.add(g);
      return g;
    };
    const kapi = grup(sahne);
    const kutu = new T.BoxGeometry(), kure = new T.SphereGeometry(1, 12, 8);
    const yuvarlak = new T.CylinderGeometry(1, 1, 1, 24);
    const sutun = new T.CylinderGeometry(.91, 1, 1, 64);
    const vertex = sutun.attributes.position;
    for (let i = 0; i < vertex.count; i += 2) {
      vertex.setXYZ(i, vertex.getX(i) * .956, vertex.getY(i), vertex.getZ(i) * .956);
    }
    sutun.computeVertexNormals();
    // Kumtaşı dokusu yerelde hesaplanır, ek ağ isteği gerekmez.
    const tane = new Uint8Array(128 * 128 * 4);
    for (let i = 0; i < tane.length; i += 4) {
      const v = 190 + Math.floor(Math.random() * 54);
      tane.set([v,v,v,255],i);
    }
    const doku = new T.DataTexture(tane,128,128);
    doku.wrapS = doku.wrapT = T.RepeatWrapping;
    doku.magFilter = T.LinearFilter;
    doku.minFilter = T.LinearMipmapLinearFilter;
    doku.generateMipmaps = true;
    doku.needsUpdate = true;
    const tas = new T.MeshStandardMaterial({ color: 0xf8d3aa, roughness: .85, map:doku });
    const golge = new T.MeshStandardMaterial({ color: 0xbf926c });
    const mermer = new T.MeshStandardMaterial({ color: 0xffe1b9 });
    const bronz = new T.MeshStandardMaterial({ color: 0x417a66, roughness: .5, metalness: .24 });
    const altin = new T.MeshStandardMaterial({ color: 0xbd8631, roughness: .38, metalness: .28 });
    const parca = (g, geo, mat, x,y,z, w,h,d) => {
      const m = new T.Mesh(geo, mat);
      m.scale.set(w,h,d);
      m.position.set(x,y,z);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const blok = (g, ...a) => parca(g, kutu, ...a);
    const oval = (g, ...a) => parca(g, kure, ...a);
    const disk = (g, ...a) => parca(g, yuvarlak, ...a);
    const kilavuz = new T.LineDashedMaterial({ color: 0xb87623, dashSize: .09, gapSize: .065 });
    function cizgi(x,y,z, a,b,c) {
      const geo = new T.BufferGeometry().setFromPoints([new T.Vector3(x,y,z), new T.Vector3(a,b,c)]);
      const cizim = new T.Line(geo, kilavuz);
      cizim.computeLineDistances();
      kapi.add(cizim);
    }

    for (let i = 0; i < 4; i++) blok(kapi, i%2 ? tas : mermer, 0,.09 + .18*i,0, 14.5-i*.44,.18,4-i*.43);
    const bosluk = 1 - oran;
    const sutunY = Math.max(0, .32 - oran) * .83;
    const catiY = 5.36 + sutunY + 1.38*bosluk;
    for (const x of [-4.3,-2.68,-1.03,1.03,2.68,4.3]) {
      for (const z of [-.87, .87]) {
        const g = grup(kapi, x, .72 + sutunY, z);
        blok(g, tas, 0,.08,0, 1.13,.16,1.13);
        disk(g, golge, 0,.215,0, .56,.11,.56);
        disk(g, mermer, 0,.325,0, .515,.11,.515);
        parca(g, sutun, tas, 0,2.31,0, .452,3.86,.452);
        for(let i=1; i<8; i++) {
          const r = .446 - i*.005;
          disk(g, golge, 0,.38+i*.48,0, r,.013,r);
        }
        disk(g, golge, 0,4.265,0, .44,.075,.44);
        disk(g, mermer, 0,4.36,0, .515,.12,.515);
        disk(g, golge, 0,4.45,0, .55,.06,.55);
        blok(g, mermer, 0,4.56,0, 1.2,.16,1.2);
        if (bosluk && z > 0) cizgi(x, 5.36 + sutunY, z, x, catiY, z);
      }
      blok(kapi, tas, x, 5.335 + sutunY, 0, 1.2,.05,2.94);
    }
    for (const kant of [-1,1]) {
      const x = kant * (5.78 + .95 * bosluk);
      const g = grup(kapi, x,.18+.56*bosluk,0);
      blok(g, golge, 0,.13,0, 1.75,.26,2.62);
      for(const i of [-1,1]){
        blok(g, tas, .544*i,1.64,0, .47,2.8,2.26);
        for (let j=1;j<=5;j++) blok(g, golge, .544*i,.26+j*.46,0, .48,.014,2.27);
        blok(g, mermer, .544*i,1.64,1.16, .25,2.8,.09);
        blok(g, mermer, .44*i,3.77,0, 1.12,.15,2.75).rotation.z=-i*.53;
        if (bosluk) cizgi(kant*4.86, 1.3+(i+1)*1.13, 1, x-.78*kant,1.3+(i+1)*1.13,1);
      }
      blok(g, tas, 0,3.23,0, 1.6,.46,2.42);
      blok(g, mermer, 0,3.48,0, 1.9,.13,2.8);
      blok(g, golge, 0,3.58,0, 1.42,.1,2.52);
      blok(g, tas, 0,3.72,0, .83,.2,2.52);
    }

    const cati = grup(kapi, 0,catiY,0);
    blok(cati, tas, 0,.57,0, 10.6,1.14,3.08);
    for(const [y,w,h,m] of [[.07,10.74,.14,mermer],[.26,10.68,.06,golge],[.96,10.82,.07,golge],[1.04,11,.09,mermer],[1.12,11.24,.07,tas],[1.22,11.42,.13,mermer],[1.33,10.97,.09,golge],[1.43,10.3,.14,mermer]]) {
      blok(cati,m,0,y,0,w,h,3.24+(w-10.8)*.42);
    }
    for(const z of [-1,1]) {
      for (let i=-8; i<=8; i++) {
        const x = i*.613;
        blok(cati, golge, x,.59,z*1.545,.52,.57,.06);
        blok(cati, mermer, x-.295,.59,z*1.59,.076,.66,.14);
        blok(cati, mermer, x,.59,z*1.575,.42,.46,.05);
        oval(cati, tas, x,.59,z*1.63,.12,.18,.085);
        blok(cati, mermer, x,.97,z*1.67,.18,.105,.17);
      }
    }
    blok(cati, tas, 0,1.62,0, 4.28,.25,2.5);
    blok(cati, mermer, 0,1.79,0, 4.56,.09,2.66);
    const heykel = grup(cati,0,1.84 + .18*bosluk,0);
    // Quadriga, Victoria ve zafer çelengi
    for (const x of [-1.48,-.525,.525,1.48]) {
      const at = grup(heykel, x,0,.36);
      at.rotation.y = x*.32;
      oval(at, bronz, 0,.63,0, .2,.235,.59);
      oval(at, bronz, 0,.9,.42, .142,.365,.196).rotation.x=.29;
      oval(at, bronz, 0,1.164,.599, .128,.135,.234).rotation.x=.49;
      oval(at, altin, 0,1.31,.51, .044,.118,.05);
      oval(at, altin, 0,.654,.195, .222,.247,.066);
      for(const side of [-1,1]){
        oval(at, bronz, side*.083,1.312,.548,.032,.091,.04);
        for(const j of [-1,1]){
          const lift = side*j > 0;
          disk(at, bronz, side*.139,.443,j*.335,.066,.392,.068).rotation.x=lift ? -.56 : .12;
          disk(at, bronz, side*.139,lift?.217:.142,j*.335+(lift?.077:0),.047,.28,.045).rotation.x=lift?.57:-.27;
        }
      }
    }
    oval(heykel, bronz, 0,.52,-.46,.53,.42,.46);
    disk(heykel, bronz, 0,1,-.41,.147,.62,.15);
    oval(heykel, bronz, 0,1.44,-.41,.132,.166,.135);
    disk(heykel, altin, .16,1.53,-.29,.035,1.46,.035);
    parca(heykel,new T.TorusGeometry(.204,.037,8,24),altin,.16,2,-.29,1,1,1);
    for(const s of [-1,1]){
      oval(heykel,altin,.16+s*.222,2.39,-.29,.093,.337,.061).rotation.z=-s*.91;
      oval(heykel,bronz,s*.21,1.175,-.41,.071,.263,.085).rotation.z=s*.78;
      disk(heykel,altin,s*.44,.335,-.46,.333,.071,.333).rotation.z=Math.PI/2;
    }
    return kapi;
  }

  async function kapiBagla(canvas, oran) {
    if (!canvas?.isConnected) return;
    let T, renderer;
    try {
      T = await import('./three.module.js');
      if (!canvas.isConnected) return;
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return; // WebGL yoksa CSS silüeti ve HTML ölçümleri kalır.
    }
    const sahne = new T.Scene(), kamera = new T.PerspectiveCamera(23, 1, .5, 90);
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const gunes = new T.DirectionalLight(0xffeacd, 3.35);
    gunes.position.set(12,10,8);
    gunes.castShadow = true;
    gunes.shadow.mapSize.set(1024,1024);
    Object.assign(gunes.shadow.camera, { top:14, bottom:-12, left:-13, right:13, near:.1, far:45 });
    gunes.shadow.normalBias = .035;
    gunes.shadow.bias = -.0004;
    sahne.add(new T.HemisphereLight(0xfffaff,0xc69e81,1.95), gunes);
    const zemin = new T.Mesh(new T.PlaneGeometry(54,54), new T.ShadowMaterial({ opacity:.19, color:0x5b3519 }));
    zemin.rotation.x = -Math.PI/2;
    zemin.receiveShadow = true;
    sahne.add(zemin);
    const kapi = kapiModeli(T, sahne, oran);
    let aci = -.19, yukseklik = 3.95, tut, kare, gorunur = false;
    const hareket = matchMedia('(prefers-reduced-motion: reduce)');
    let giris = !hareket.matches, basla;
    const ciz = t => {
      kare = null;
      if (!gorunur || document.hidden || !canvas.isConnected) return;
      basla ??= t;
      const kalan = giris && !hareket.matches ? Math.max(0, 1 - (t-basla)/700) ** 3 : 0;
      kapi.rotation.y = aci - kalan * .29;
      kamera.position.y = yukseklik;
      kamera.lookAt(0,5.48,0);
      renderer.render(sahne,kamera);
      if (kalan) iste();
    };
    function iste() {
      if (!kare && gorunur && !document.hidden) kare = requestAnimationFrame(ciz);
    }
    const boyut = new ResizeObserver(() => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      kamera.aspect = w/h;
      kamera.position.z = Math.max(31, 40.5/kamera.aspect);
      kamera.updateProjectionMatrix();
      renderer.setSize(w,h,false);
      iste();
    });
    const alan = new IntersectionObserver(([kayit]) => {
      gorunur = kayit.isIntersecting;
      if (!gorunur && basla) giris = false;
      iste();
    });
    const degistir = (x,y) => {
      giris = false;
      aci = x;
      yukseklik = Math.max(1.5,Math.min(13,y));
      iste();
    };
    canvas.tabIndex = 0;
    canvas.onkeydown = e => {
      const adim = { ArrowLeft:[aci-.15,yukseklik], ArrowRight:[aci+.15,yukseklik],
        ArrowUp:[aci,yukseklik+1], ArrowDown:[aci,yukseklik-1], Home:[-.19,3.95] }[e.key];
      if (adim) { e.preventDefault(); degistir(...adim); }
    };
    canvas.onpointerdown = e => {
      if (!e.isPrimary) return;
      tut = { x:e.clientX,y:e.clientY,aci,yukseklik };
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = e => {
      if (tut && e.isPrimary) degistir(tut.aci+(e.clientX-tut.x)*.011,tut.yukseklik+(e.clientY-tut.y)*.045);
    };
    canvas.onlostpointercapture = () => { tut = null; };
    boyut.observe(canvas);
    alan.observe(canvas);
    document.addEventListener('visibilitychange',iste);
    const ayril = new MutationObserver(() => {
      if (canvas.isConnected) return;
      ayril.disconnect();
      boyut.disconnect();
      alan.disconnect();
      cancelAnimationFrame(kare);
      document.removeEventListener('visibilitychange',iste);
      const kaynaklar = new Set();
      sahne.traverse(m => { if (m.geometry) { kaynaklar.add(m.geometry); kaynaklar.add(m.material); if (m.material.map) kaynaklar.add(m.material.map); } });
      kaynaklar.forEach(k => k.dispose());
      gunes.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    });
    ayril.observe($('#app'), { childList: true });
  }

  function ayarSayi(deger, alt, ust, varsayilan) {
    return Number.isInteger(deger) && deger >= alt && deger <= ust ? deger : varsayilan;
  }

  const f = function ilerlemeEkran() {
    if (typeof gaslichtTemizle === 'function') gaslichtTemizle();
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
    const ozet = donemOzeti(D.kayitlar, seciliDonem);
    // Filtreleme yukarıda çalışma gününe göre yapıldı. Ek gün saat değişiminin ilk kayıtları elemesini önler.
    const donemDna = st?.hataDnaAnaliz(ozet.kayitlar, D.kartlar, Date.now(), seciliDonem + 1);
    const hata = donemDna?.kategoriler[0];
    const pratikKartlari = () => globalThis.sessizModMu?.() ? aktifKartlar.filter(k => k.tur !== 'dikte') : aktifKartlar;
    const kapak = ozetHtml(hedef, hedefT, ozet, hata, D.kayitlar.length && pratikKartlari().length);
    const ozetBagla = sayfa => {
      $('#ilr-donem').onchange = e => {
        const gun = Number(e.target.value);
        if (!donemler.includes(gun)) return;
        seciliDonem = gun;
        ilerlemeEkran();
        $('#ilr-donem').focus({ preventScroll: true });
      };
      if (sayfa.querySelectorAll) {
        grafikBagla(sayfa);
        kapiBagla($('#ilr-kapi'), hedefT.tamam / (hedefT.unite || 1));
      }
    };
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

    if (!D.kayitlar.length) {
      // Hiç tekrar kaydı yok: boş "—" göstergeleri yerine davet.
      $('#app').innerHTML = `<div id="ilerleme-sayfasi">${kapak}<section class="panel ilr-bos">
        <h2>Konu ilerlemesi ve İstatistikler</h2>
        <p>İlk oturumundan sonra burada ilerlemeni, doğruluk oranını ve takıldığın konuları göreceksin.</p>
      </section></div>`;
      ozetBagla($('#ilerleme-sayfasi'));
      $('#basla-ilerleme')?.addEventListener('click', () => oturumBaslat(true));
      return;
    }
    const gece = globalThis.geceMotor;
    const glVeri = gece?.gaslichtVerisi?.({ uniteler: D.uniteler, durum: D.durum, pasif: D.ayar.pasif, simdi: Date.now(), bugunBas: gunBasi(bugun()) });
    const gaslichtBolumu = glVeri ? `<details id="ilr-sehir"><summary>Berlin’in ışıkları · Ünite haritası</summary>${gece.gaslichtHtml({ toplam: glVeri.toplam })}
      <p class="ilr-gl-bulgu" id="gaslicht-bulgu">${esc(gaslichtBulgu(glVeri))}</p>
      <div class="ilr-gl-dokum" id="gaslicht-dokum" tabindex="-1" hidden></div></details>` : '';
    $('#app').innerHTML = `<div id="ilerleme-sayfasi">${kapak}
      <section class="panel">
        <h2>Konu ilerlemesi ve İstatistikler</h2>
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
      ${gaslichtBolumu}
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
        <div class="row spread" style="margin-bottom:6px"><h2 style="margin:0">Konulara göre hatalar</h2><button class="btn small" type="button" data-ilr-studyo="dna">Tüm öneriler</button></div>
        <p class="small muted">Son 30 günün hataları Almanca dil bilgisi kalıplarına göre gruplandı.</p>
        <ul class="ilr-zayif">${dna.kategoriler.slice(0, 4).map(k => `<li>
          <span><b>${esc(k.ad)}</b> <span class="small muted">· ${k.adet} hata (${yuzde(k.oran, 1)})</span></span>
          <button class="btn small" type="button" data-ilr-sniper="${esc(k.id)}">Kısa pratik</button>
        </li>`).join('')}</ul>
      </section>` : ''}
      ${kal ? `<section class="panel">
        <div class="row spread" style="margin-bottom:6px"><h2 style="margin:0">FSRS-6 Kalibrasyon Durumu</h2><span class="chip">${kal.toplamTekrar} / 1.000 tekrar</span></div>
        <div class="prog" style="margin:8px 0"><i style="transform:${olcek(kal.toplamTekrar, 1000)};background:${kal.hazir ? 'var(--ok)' : 'var(--acc)'}"></i></div>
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
    // Gizli tuval çizilmez. Boyut ve klavye dinleyicileri yalnız açıkken gereklidir.
    const sehir = $('#ilr-sehir');
    if (sehir && glVeri && typeof gaslichtKur === 'function') sehir.ontoggle = () => {
      if (sehir.isConnected === false) return;
      if (!sehir.open) return gaslichtTemizle();
      gaslichtKur(glVeri, {
        lambalar: gece.lambalar(D.kayitlar, Date.now()),
        uniteler: D.uniteler,
        onBina: id => {
          const bina = glVeri.binalar.find(b => b.id === id), kutu = $('#gaslicht-dokum');
          if (!bina || !kutu) return;
          kutu.innerHTML = gaslichtDokum(bina);
          kutu.hidden = false;
          kutu.focus?.({ preventScroll: true });
          $('#gaslicht-dokum-kapat')?.addEventListener('click', () => {
            kutu.hidden = true;
            $('#gaslicht-tuval')?.focus?.({ preventScroll: true });
          });
        },
      });
    };
    const sayfa = $('#ilerleme-sayfasi');
    ozetBagla(sayfa);
    sayfa.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ilrPratik !== undefined) {
        const uygun = pratikKartlari();
        if (!uygun.length) return toast('Sessiz modda çalışılabilecek kart yok.');
        const sorular = hata && st.sniperDrillSorulari(hata.id, donemDna, uygun, 12);
        if (sorular?.length) pratikBaslat(sorular, 'Pratik · ' + hata.kisa, 'ilerleme');
        else {
          const sonraki = uygun.filter(k => k.unite === siradaki?.u);
          const kartlar = sonraki.length ? sonraki : uygun;
          pratikBaslat(kartlar.slice(0, 12).map(kart => ({ kart, oge: kart.ogeler[0] })), 'Kısa pratik', 'ilerleme');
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
  f.yardimci = { donemOzeti, seviye, gaslichtBulgu, cubuk, sulukKartlar, hataTurleri, hataPaneli, konuSorulari, siradakiUnite, gunlukAktivite, calismaMetrikleri, kartTuruDagilimi, yeniKartHizi };
  return f;
})();
