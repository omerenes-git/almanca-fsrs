'use strict';
/* Goethe-Zertifikat B2 Sınav Merkezi (2019+ / Stand 1.9.2025).
   Lesen (65 dk, 5 Teil, 30 puan ölçeği), Hören (~40 dk, 4 Teil, katı 1×/2× dinleme kilidi),
   Sprechen (15 dk hazırlık, Vortrag + Rückfragen + Diskussion + 4 ölçüt), Schreiben köprüsü.
   Sonuçlar b2Performans defterine ayrı modül puanı olarak yazılır; FSRS kart ustalığıyla karıştırılmaz. */
globalThis.b2Sinav = (() => {
  let veri = null;
  let aktifTimer = null;
  let aktifKayitci = null;
  let aktifGorunum = 0;

  function kacis(s) {
    if (typeof globalThis.esc === 'function') return globalThis.esc(s);
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function veriYukle(json) {
    if (!json || typeof json !== 'object') return false;
    veri = json;
    return true;
  }

  async function hazirla() {
    if (veri) return true;
    if (typeof fetch !== 'function') return false;
    try {
      const r = await fetch('./b2-sinav-veri.json', { cache: 'no-store' });
      if (!r?.ok) return false;
      veri = await r.json();
      return Boolean(veri);
    } catch {
      return false;
    }
  }

  function sayacTemizle() {
    if (aktifTimer) { clearInterval(aktifTimer); aktifTimer = null; }
  }

  function kayitciTemizle() {
    if (aktifKayitci) {
      try { aktifKayitci.temizle?.(); } catch {}
      aktifKayitci = null;
    }
  }

  function temizle() {
    aktifGorunum++;
    sayacTemizle();
    kayitciTemizle();
  }

  function sureYaz(sn) {
    const k = Math.max(0, Math.floor(sn));
    return `${String(Math.floor(k / 60)).padStart(2, '0')}:${String(k % 60).padStart(2, '0')}`;
  }

  function lesenPuanHesapla(secimler, lesenVeri = veri?.lesen) {
    let dogru = 0, toplam = 0;
    for (const teil of lesenVeri?.teile || []) {
      for (let i = 0; i < (teil.sorular || []).length; i++) {
        toplam++;
        if (secimler?.[`${teil.no}:${i}`] === teil.sorular[i].dogru) dogru++;
      }
    }
    const olcek = toplam ? Math.round((dogru / toplam) * (lesenVeri?.resmiPuan || 30) * 10) / 10 : 0;
    const yuzde = toplam ? Math.round((dogru / toplam) * 100) : 0;
    return { dogru, toplam, olcek, mumkun: lesenVeri?.resmiPuan || 30, yuzde, gecti: yuzde >= 60 };
  }

  function horenPuanHesapla(secimler, horenVeri = veri?.horen) {
    let dogru = 0, toplam = 0;
    for (const teil of horenVeri?.teile || []) {
      for (let i = 0; i < (teil.sorular || []).length; i++) {
        toplam++;
        if (secimler?.[`${teil.no}:${i}`] === teil.sorular[i].dogru) dogru++;
      }
    }
    const olcek = toplam ? Math.round((dogru / toplam) * (horenVeri?.resmiPuan || 30) * 10) / 10 : 0;
    const yuzde = toplam ? Math.round((dogru / toplam) * 100) : 0;
    return { dogru, toplam, olcek, mumkun: horenVeri?.resmiPuan || 30, yuzde, gecti: yuzde >= 60 };
  }

  function dinlemeIzinVarMi(teil, kullanilanSayac) {
    const hak = Number(teil?.dinlemeHakki) || 1;
    const kul = Number(kullanilanSayac?.[teil?.no]) || 0;
    return { izin: kul < hak, kalan: Math.max(0, hak - kul), hak };
  }

  function sprechenOlcutListesi(sp = veri?.sprechen) {
    const resmi = globalThis.b2Performans?.MODULLER?.sprechen?.olcutler;
    const kaynak = sp?.olcutler || [];
    if (Array.isArray(resmi) && resmi.length) {
      return resmi.map((ad, i) => ({ ad, max: kaynak[i]?.max || 25 }));
    }
    return kaynak.map(o => ({ ad: o.ad, max: o.max || 25 }));
  }

  function ciz(kutu, secenek = {}) {
    temizle();
    const gorunumNo = aktifGorunum;
    if (!kutu) return;
    if (!veri) {
      kutu.innerHTML = '<div class="panel"><p class="muted">Goethe B2 sınav verileri yükleniyor…</p></div>';
      hazirla().then(ok => {
        if (gorunumNo !== aktifGorunum) return;
        if (ok && kutu.isConnected) ciz(kutu, secenek);
        else if (kutu.isConnected) kutu.innerHTML = '<div class="panel"><p class="muted">Goethe B2 sınav verileri yüklenemedi.</p></div>';
      });
      return;
    }

    let sekme = secenek.modul || 'ozet'; // 'ozet' | 'lesen' | 'horen' | 'sprechen'
    let kalanSn = 0, timerAktif = false;
    const lesenSecim = {};
    let lesenBitti = false;
    const horenSecim = {};
    const horenSayac = {};
    let horenBitti = false;
    let horenMetinAcik = false;
    let sprechenVortragIdx = 0;
    let sprechenDiskIdx = 0;

    const bugunStr = () => new Date().toISOString().slice(0, 10);
    const sayacBaslat = (dk, onTik, onBitti) => {
      sayacTemizle();
      kalanSn = dk * 60;
      timerAktif = true;
      onTik();
      aktifTimer = setInterval(() => {
        if (gorunumNo !== aktifGorunum || !kutu.isConnected) {
          sayacTemizle();
          timerAktif = false;
          kalanSn = 0;
          return;
        }
        kalanSn = Math.max(0, kalanSn - 1);
        onTik();
        if (kalanSn <= 0) {
          sayacTemizle();
          timerAktif = false;
          kalanSn = 0;
          onBitti?.();
        }
      }, 1000);
    };

    const ustMenuHtml = () => `<div class="panel b2s-ust">
      <div class="row spread" style="gap:8px;flex-wrap:wrap">
        <div>
          <h2 style="margin:0 0 2px">Goethe-Zertifikat B2 Sınav Merkezi</h2>
          <p class="small muted" style="margin:0">${kacis(veri.format || 'Resmî format')} · Her modülde geçme eşiği <b>%60</b>. Kart FSRS puanıyla karıştırılmaz.</p>
        </div>
        <span class="chip" id="b2s-sure-rozet"${timerAktif ? '' : ' hidden'}>${sureYaz(kalanSn)}</span>
      </div>
      <div class="row b2s-sekmeler" style="margin-top:10px">
        ${[['ozet', 'Genel'], ['lesen', 'Lesen (65 dk)'], ['horen', 'Hören (~40 dk)'], ['sprechen', 'Sprechen (15+9 dk)']].map(([k, ad]) =>
          `<button type="button" class="btn small${sekme === k ? ' primary' : ''}" data-b2s-sekme="${k}">${kacis(ad)}</button>`).join('')}
        <button type="button" class="btn small" data-b2s-schreiben="1">Schreiben (75 dk → Yazma)</button>
      </div>
    </div>`;

    const ozetHtml = () => {
      const m = globalThis.b2Performans?.mayis2027Ozeti?.() || null;
      return `<div class="panel">
        ${m ? `<div class="b2s-hedef-bant">
          <b>Hedef: Mayıs 2027</b> · ${m.kalanGun > 0 ? `${m.kalanGun} gün (${m.kalanHafta} hafta) kaldı` : 'Sınav dönemi geldi!'} · %60 eşiğini geçen modül: <b>${m.gecenModulSayisi} / 4</b>
        </div>` : ''}
        <div class="b2s-izgara" style="margin-top:12px">
          <div class="b2s-kart">
            <b>Lesen · 65 dk · 5 Teil</b>
            <p class="small muted">Forum görüş eşleştirme, cümle yerleştirme (Teil 2), çoktan seçmeli makale, yorum eşleştirme ve kural metni.</p>
            <button type="button" class="btn small primary" data-b2s-sekme="lesen">Lesen denemesi başlat</button>
          </div>
          <div class="b2s-kart">
            <b>Hören · ~40 dk · 4 Teil</b>
            <p class="small muted">Katı sınav kuralı: <b>Teil 1 &amp; 4 yalnız 1×</b>, <b>Teil 2 &amp; 3 en fazla 2×</b> dinleme hakkı.</p>
            <button type="button" class="btn small primary" data-b2s-sekme="horen">Hören denemesi başlat</button>
          </div>
          <div class="b2s-kart">
            <b>Schreiben · 75 dk · 2 Teil</b>
            <p class="small muted">Teil 1 Forum yazısı (≥150 kelime, %60) + Teil 2 Resmî e-posta (≥100 kelime, %40).</p>
            <button type="button" class="btn small primary" data-b2s-schreiben="1">Yazma Stüdyosu’na git</button>
          </div>
          <div class="b2s-kart">
            <b>Sprechen · 15 dk hazırlık</b>
            <p class="small muted">Teil 1 Vortrag (~4 dk) + etkileşimli Rückfragen, Teil 2 Diskussion (~5 dk uzlaşı) + 4 resmî ölçüt.</p>
            <button type="button" class="btn small primary" data-b2s-sekme="sprechen">Sprechen pratiği başlat</button>
          </div>
        </div>
        <div class="row" style="margin-top:12px">
          <button type="button" class="btn small" id="b2s-deftere-git">B2 Deneme Defterini Gör (İlerleme)</button>
        </div>
      </div>`;
    };

    const lesenHtml = () => {
      const sonuc = lesenBitti ? lesenPuanHesapla(lesenSecim, veri.lesen) : null;
      return `<div class="panel">
        <div class="row spread" style="margin-bottom:10px">
          <h3 style="margin:0">Lesen — 5 Bölüm (65 dk)</h3>
          <div class="row">
            <button type="button" class="btn small" id="b2s-lesen-sayac">${timerAktif ? 'Sayacı durdur' : '65 dk sayaç başlat'}</button>
            <button type="button" class="btn small primary" id="b2s-lesen-bitir">${lesenBitti ? 'Sonucu yenile' : 'Sınavı Bitir ve Puanla'}</button>
          </div>
        </div>
        ${sonuc ? `<div class="b2s-sonuc ${sonuc.gecti ? 'ok' : 'bad'}" role="status">
          <b>Lesen Sonucu: ${sonuc.dogru}/${sonuc.toplam} doğru · %${sonuc.yuzde} (${sonuc.olcek}/${sonuc.mumkun} B2 ölçeği)</b>
          <span class="small"> · ${sonuc.gecti ? '%60 eşiği üstünde' : '%60 eşiği altında'}</span>
          <button type="button" class="btn small" id="b2s-lesen-kaydet" style="margin-left:8px">B2 Defterine Kaydet</button>
        </div>` : ''}
        ${(veri.lesen?.teile || []).map(teil => `<article class="b2s-teil">
          <h4>${kacis(teil.ad)}</h4>
          <p class="small muted">${kacis(teil.yonerge || '')}</p>
          ${teil.metin ? `<p class="b2s-metin" lang="de">${kacis(teil.metin)}</p>` : ''}
          ${(teil.metinler || []).map(m => `<div class="b2s-kisi-metin"><b>${kacis(m.ad)}:</b> <span lang="de">${kacis(m.metin)}</span></div>`).join('')}
          ${(teil.sorular || []).map((s, si) => {
            const key = `${teil.no}:${si}`;
            const sec = lesenSecim[key];
            return `<div class="b2s-soru">
              <div lang="de"><b>${si + 1}.</b> ${kacis(s.soru)}</div>
              <div class="row" style="margin-top:6px;flex-wrap:wrap">
                ${(s.secenekler || []).map((opt, oi) => {
                  const sinif = lesenBitti
                    ? (oi === s.dogru ? ' gl-dogru' : (oi === sec ? ' gl-yanlis' : ''))
                    : (oi === sec ? ' primary' : '');
                  return `<button type="button" class="btn small${sinif}" data-b2s-l="${key}:${oi}" lang="de">${kacis(opt)}</button>`;
                }).join('')}
              </div>
              ${lesenBitti ? `<p class="small muted" style="margin:4px 0 0">${kacis(s.aciklama || '')}</p>` : ''}
            </div>`;
          }).join('')}
        </article>`).join('')}
      </div>`;
    };

    const horenHtml = () => {
      const sonuc = horenBitti ? horenPuanHesapla(horenSecim, veri.horen) : null;
      return `<div class="panel">
        <div class="row spread" style="margin-bottom:10px">
          <h3 style="margin:0">Hören — 4 Bölüm (Katı 1× / 2× Dinleme Kilidi)</h3>
          <div class="row">
            <button type="button" class="btn small" id="b2s-horen-sayac">${timerAktif ? 'Sayacı durdur' : '40 dk sayaç başlat'}</button>
            <button type="button" class="btn small primary" id="b2s-horen-bitir">${horenBitti ? 'Sonucu yenile' : 'Sınavı Bitir ve Puanla'}</button>
          </div>
        </div>
        ${sonuc ? `<div class="b2s-sonuc ${sonuc.gecti ? 'ok' : 'bad'}" role="status">
          <b>Hören Sonucu: ${sonuc.dogru}/${sonuc.toplam} doğru · %${sonuc.yuzde} (${sonuc.olcek}/${sonuc.mumkun} B2 ölçeği)</b>
          <span class="small"> · ${sonuc.gecti ? '%60 eşiği üstünde' : '%60 eşiği altında'}</span>
          <button type="button" class="btn small" id="b2s-horen-kaydet" style="margin-left:8px">B2 Defterine Kaydet</button>
          <button type="button" class="btn small" id="b2s-horen-transkript" style="margin-left:6px">${horenMetinAcik ? 'Transkripti Gizle' : 'Transkripti Göster'}</button>
        </div>` : ''}
        ${(veri.horen?.teile || []).map(teil => {
          const hakBilgi = dinlemeIzinVarMi(teil, horenSayac);
          return `<article class="b2s-teil">
            <div class="row spread">
              <h4 style="margin:0">${kacis(teil.ad)}</h4>
              <div class="row">
                <span class="chip">${hakBilgi.kalan} / ${hakBilgi.hak} dinleme hakkı</span>
                <button type="button" class="btn small primary" data-b2s-dinle="${teil.no}"${hakBilgi.izin ? '' : ' disabled'}>${hakBilgi.izin ? 'Sesi Oynat' : 'Hak doldu'}</button>
              </div>
            </div>
            ${horenBitti && horenMetinAcik ? `<p class="b2s-metin" lang="de" style="margin-top:8px">${kacis(teil.metin)}</p>` : ''}
            ${(teil.sorular || []).map((s, si) => {
              const key = `${teil.no}:${si}`;
              const sec = horenSecim[key];
              return `<div class="b2s-soru">
                <div lang="de"><b>${si + 1}.</b> ${kacis(s.soru)}</div>
                <div class="row" style="margin-top:6px;flex-wrap:wrap">
                  ${(s.secenekler || []).map((opt, oi) => {
                    const sinif = horenBitti
                      ? (oi === s.dogru ? ' gl-dogru' : (oi === sec ? ' gl-yanlis' : ''))
                      : (oi === sec ? ' primary' : '');
                    return `<button type="button" class="btn small${sinif}" data-b2s-h="${key}:${oi}" lang="de">${kacis(opt)}</button>`;
                  }).join('')}
                </div>
                ${horenBitti ? `<p class="small muted" style="margin:4px 0 0">${kacis(s.aciklama || '')}</p>` : ''}
              </div>`;
            }).join('')}
          </article>`;
        }).join('')}
      </div>`;
    };

    const sprechenHtml = () => {
      const sp = veri.sprechen || {};
      const vortrag = (sp.vortragKonular || [])[sprechenVortragIdx] || null;
      const disk = (sp.diskussionKonular || [])[sprechenDiskIdx] || null;
      const olcutler = sprechenOlcutListesi(sp);
      return `<div class="panel">
        <div class="row spread" style="margin-bottom:10px">
          <h3 style="margin:0">Sprechen — 15 dk Hazırlık + Vortrag + Diskussion</h3>
          <div class="row">
            <button type="button" class="btn small" id="b2s-sp-hazirlik">15 dk hazırlık</button>
            <button type="button" class="btn small" id="b2s-sp-vortrag">4 dk Vortrag</button>
            <button type="button" class="btn small" id="b2s-sp-disk">5 dk Diskussion</button>
          </div>
        </div>
        ${vortrag ? `<article class="b2s-teil">
          <div class="row spread">
            <h4 style="margin:0">Teil 1 — Vortrag (~4 dk): <span lang="de">${kacis(vortrag.baslik)}</span></h4>
            <button type="button" class="btn small" id="b2s-sp-vdegis">Konu değiştir</button>
          </div>
          <ul class="small">${(vortrag.noktalar || []).map(n => `<li lang="de">${kacis(n)}</li>`).join('')}</ul>
          <details style="margin-top:6px"><summary class="small"><b>Rückfragen (Takip soruları — dinlemek için aç)</b></summary>
            <ul class="small">${(vortrag.ruckfragen || []).map((q, qi) => `<li class="row spread" style="margin:4px 0"><span lang="de">${kacis(q)}</span><button type="button" class="btn small" data-b2s-rq="${qi}">Dinle</button></li>`).join('')}</ul>
          </details>
        </article>` : ''}
        ${disk ? `<article class="b2s-teil">
          <div class="row spread">
            <h4 style="margin:0">Teil 2 — Diskussion (~5 dk): <span lang="de">${kacis(disk.baslik)}</span></h4>
            <button type="button" class="btn small" id="b2s-sp-ddegis">Konu değiştir</button>
          </div>
          <p class="small" lang="de">${kacis(disk.durum)}</p>
        </article>` : ''}
        <div class="b2s-teil">
          <label class="small" for="b2s-sp-not"><b>Hazırlık notların (isteğe bağlı)</b></label>
          <textarea id="b2s-sp-not" class="giris" rows="4" lang="de" placeholder="Einleitung · Vorteile · Nachteile · Alternative · Fazit…"></textarea>
          <div id="b2s-kayit-kutu" style="margin-top:8px"></div>
        </div>
        <div class="b2s-teil">
          <h4 style="margin:0 0 8px">4 Ölçütlü Goethe B2 Öz Değerlendirme (her biri 0–25)</h4>
          <div class="b2-olcut-izgara">
            ${olcutler.map((o, i) => `<label class="small">${kacis(o.ad)}<input type="number" min="0" max="${o.max || 25}" step="1" value="15" data-b2s-olcut="${i}"></label>`).join('')}
          </div>
          <div class="row" style="margin-top:10px">
            <button type="button" class="btn small primary" id="b2s-sp-kaydet">Sprechen Puanını B2 Defterine Kaydet</button>
            <span class="small muted" id="b2s-sp-durum" role="status"></span>
          </div>
        </div>
      </div>`;
    };

    const guncelleSure = () => {
      const el = kutu.querySelector('#b2s-sure-rozet');
      if (el) {
        el.hidden = !timerAktif;
        el.textContent = sureYaz(kalanSn);
      }
    };

    const lesenBitir = () => {
      sayacTemizle();
      timerAktif = false;
      kalanSn = 0;
      const ilkBitis = !lesenBitti;
      lesenBitti = true;
      if (ilkBitis) {
        const r = lesenPuanHesapla(lesenSecim, veri.lesen);
        globalThis.beceriMotoru?.beceriOlayiKaydet?.({ beceri: 'tanima', dogru: r.gecti, yardimsiz: true, uniteId: 'unite-56' });
      }
      cizEkran();
    };
    const horenBitir = () => {
      sayacTemizle();
      timerAktif = false;
      kalanSn = 0;
      const ilkBitis = !horenBitti;
      horenBitti = true;
      if (ilkBitis) {
        const r = horenPuanHesapla(horenSecim, veri.horen);
        globalThis.beceriMotoru?.beceriOlayiKaydet?.({ beceri: 'dinleme', dogru: r.gecti, yardimsiz: true, uniteId: 'unite-56' });
      }
      cizEkran();
    };

    const cizEkran = () => {
      kayitciTemizle();
      kutu.innerHTML = ustMenuHtml() + (sekme === 'lesen' ? lesenHtml() : sekme === 'horen' ? horenHtml() : sekme === 'sprechen' ? sprechenHtml() : ozetHtml());

      kutu.querySelectorAll('[data-b2s-sekme]').forEach(btn => {
        btn.addEventListener('click', () => {
          const yeni = btn.dataset.b2sSekme;
          if (yeni !== sekme) {
            sayacTemizle();
            timerAktif = false;
            kalanSn = 0;
            sekme = yeni;
          }
          cizEkran();
        });
      });
      kutu.querySelectorAll('[data-b2s-schreiben]').forEach(btn => {
        btn.addEventListener('click', () => globalThis.ekranGoster?.('studyo', { sekme: 'yazma' }));
      });
      kutu.querySelector('#b2s-deftere-git')?.addEventListener('click', () => globalThis.ekranGoster?.('ilerleme', { b2Modul: 'lesen' }));

      if (sekme === 'lesen') {
        kutu.querySelector('#b2s-lesen-sayac')?.addEventListener('click', () => {
          if (timerAktif) { sayacTemizle(); timerAktif = false; kalanSn = 0; cizEkran(); }
          else { sayacBaslat(veri.lesen?.sureDk || 65, guncelleSure, lesenBitir); cizEkran(); }
        });
        kutu.querySelectorAll('[data-b2s-l]').forEach(btn => {
          btn.addEventListener('click', () => {
            const [t, s, o] = btn.dataset.b2sL.split(':');
            lesenSecim[`${t}:${s}`] = Number(o);
            cizEkran();
          });
        });
        kutu.querySelector('#b2s-lesen-bitir')?.addEventListener('click', lesenBitir);
        kutu.querySelector('#b2s-lesen-kaydet')?.addEventListener('click', () => {
          const r = lesenPuanHesapla(lesenSecim, veri.lesen);
          const ek = globalThis.b2Performans?.kayitEkle?.({
            modul: 'lesen', tarih: bugunStr(), ad: 'Sınav Merkezi — Lesen (5 Teil)', tur: 'kisa_pratik',
            kaynak: 'cevap_anahtari', alinanPuan: r.olcek, mumkunPuan: r.mumkun,
            not: `Uygulama içi 5 bölümlü Lesen denemesi (${r.dogru}/${r.toplam} doğru).`,
          });
          globalThis.toast?.(ek?.ok ? 'Lesen sonucu B2 defterine kaydedildi' : (ek?.hata || 'Kaydedilemedi'));
        });
      }

      if (sekme === 'horen') {
        kutu.querySelector('#b2s-horen-sayac')?.addEventListener('click', () => {
          if (timerAktif) { sayacTemizle(); timerAktif = false; kalanSn = 0; cizEkran(); }
          else { sayacBaslat(veri.horen?.sureDk || 40, guncelleSure, horenBitir); cizEkran(); }
        });
        kutu.querySelectorAll('[data-b2s-dinle]').forEach(btn => {
          btn.addEventListener('click', () => {
            const no = Number(btn.dataset.b2sDinle);
            const teil = (veri.horen?.teile || []).find(t => t.no === no);
            const hak = dinlemeIzinVarMi(teil, horenSayac);
            if (!teil || !hak.izin) return;
            if (globalThis.sessizModMu?.()) {
              globalThis.toast?.('Sessiz mod açık — dinlemek için üstteki hoparlör simgesine tıkla.', 2800);
              return;
            }
            if (typeof globalThis.seslendir !== 'function') {
              globalThis.toast?.('Seslendirme bu ortamda kullanılamıyor.');
              return;
            }
            horenSayac[no] = (horenSayac[no] || 0) + 1;
            let iadeEdildi = false;
            const hakIadeEt = () => {
              if (iadeEdildi) return;
              iadeEdildi = true;
              horenSayac[no] = Math.max(0, (horenSayac[no] || 0) - 1);
            };
            let senkronCagri = true;
            try {
              globalThis.seslendir(teil.metin, 0.95, {
                onBitti: sonuc => {
                  if (sonuc && sonuc.ok === false) {
                    hakIadeEt();
                    if (!senkronCagri && gorunumNo === aktifGorunum && kutu.isConnected && sekme === 'horen') cizEkran();
                  }
                },
              });
            } catch {
              hakIadeEt();
            }
            senkronCagri = false;
            cizEkran();
          });
        });
        kutu.querySelectorAll('[data-b2s-h]').forEach(btn => {
          btn.addEventListener('click', () => {
            const [t, s, o] = btn.dataset.b2sH.split(':');
            horenSecim[`${t}:${s}`] = Number(o);
            cizEkran();
          });
        });
        kutu.querySelector('#b2s-horen-bitir')?.addEventListener('click', horenBitir);
        kutu.querySelector('#b2s-horen-transkript')?.addEventListener('click', () => {
          horenMetinAcik = !horenMetinAcik;
          cizEkran();
        });
        kutu.querySelector('#b2s-horen-kaydet')?.addEventListener('click', () => {
          const r = horenPuanHesapla(horenSecim, veri.horen);
          const ek = globalThis.b2Performans?.kayitEkle?.({
            modul: 'horen', tarih: bugunStr(), ad: 'Sınav Merkezi — Hören (4 Teil)', tur: 'kisa_pratik',
            kaynak: 'cevap_anahtari', alinanPuan: r.olcek, mumkunPuan: r.mumkun,
            not: `Uygulama içi 4 bölümlü Hören denemesi (${r.dogru}/${r.toplam} doğru, 1×/2× kilitli).`,
          });
          globalThis.toast?.(ek?.ok ? 'Hören sonucu B2 defterine kaydedildi' : (ek?.hata || 'Kaydedilemedi'));
        });
      }

      if (sekme === 'sprechen') {
        kutu.querySelector('#b2s-sp-hazirlik')?.addEventListener('click', () => { sayacBaslat(15, guncelleSure, guncelleSure); guncelleSure(); });
        kutu.querySelector('#b2s-sp-vortrag')?.addEventListener('click', () => { sayacBaslat(4, guncelleSure, guncelleSure); guncelleSure(); });
        kutu.querySelector('#b2s-sp-disk')?.addEventListener('click', () => { sayacBaslat(5, guncelleSure, guncelleSure); guncelleSure(); });
        kutu.querySelector('#b2s-sp-vdegis')?.addEventListener('click', () => {
          sprechenVortragIdx = (sprechenVortragIdx + 1) % Math.max(1, (veri.sprechen?.vortragKonular || []).length);
          cizEkran();
        });
        kutu.querySelector('#b2s-sp-ddegis')?.addEventListener('click', () => {
          sprechenDiskIdx = (sprechenDiskIdx + 1) % Math.max(1, (veri.sprechen?.diskussionKonular || []).length);
          cizEkran();
        });
        kutu.querySelectorAll('[data-b2s-rq]').forEach(btn => {
          btn.addEventListener('click', () => {
            const v = (veri.sprechen?.vortragKonular || [])[sprechenVortragIdx];
            const q = v?.ruckfragen?.[Number(btn.dataset.b2sRq)];
            if (q) globalThis.seslendir?.(q, 0.95);
          });
        });
        const kayitKutu = kutu.querySelector('#b2s-kayit-kutu');
        if (kayitKutu && globalThis.studyoMotor?.sesKayitYoneticiOlustur) {
          const destek = Boolean(globalThis.studyoMotor.sesKayitDestegi?.());
          kayitKutu.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap">
            <button type="button" class="btn small" id="b2s-rec-btn" aria-pressed="false"${destek ? '' : ' disabled'}>Sprechen provanı kaydet</button>
            <button type="button" class="btn small" id="b2s-rec-dinle" disabled>Kaydını dinle</button>
            <button type="button" class="btn small" id="b2s-rec-sil" disabled>Sil</button>
          </div>
          <p class="small muted" id="b2s-rec-durum" role="status" style="margin:4px 0 0">${destek ? '' : 'Bu tarayıcı ses kaydını (MediaRecorder) desteklemiyor.'}</p>`;
          const recBtn = kayitKutu.querySelector('#b2s-rec-btn');
          const dinleBtn = kayitKutu.querySelector('#b2s-rec-dinle');
          const silBtn = kayitKutu.querySelector('#b2s-rec-sil');
          const durumEl = kayitKutu.querySelector('#b2s-rec-durum');
          const guncelle = () => {
            const kay = Boolean(aktifKayitci?.kaydediyorMu?.());
            const varMi = Boolean(aktifKayitci?.kayitliMi?.());
            if (recBtn) {
              recBtn.setAttribute('aria-pressed', kay ? 'true' : 'false');
              recBtn.textContent = kay ? 'Kaydı Durdur' : 'Sprechen provanı kaydet';
            }
            if (dinleBtn) dinleBtn.disabled = !varMi || kay;
            if (silBtn) silBtn.disabled = !varMi || kay;
          };
          aktifKayitci = globalThis.studyoMotor.sesKayitYoneticiOlustur({
            onDurum: msg => { if (durumEl) durumEl.textContent = msg; guncelle(); },
            onDegisti: guncelle,
          });
          recBtn?.addEventListener('click', () => {
            if (!aktifKayitci) return;
            if (aktifKayitci.kaydediyorMu()) aktifKayitci.durdur();
            else void aktifKayitci.baslat();
          });
          dinleBtn?.addEventListener('click', () => {
            if (!aktifKayitci) return;
            aktifKayitci.kendiCal();
          });
          silBtn?.addEventListener('click', () => {
            if (!aktifKayitci) return;
            aktifKayitci.sil();
          });
          guncelle();
        }
        kutu.querySelector('#b2s-sp-kaydet')?.addEventListener('click', () => {
          const olcutListesi = sprechenOlcutListesi(veri.sprechen);
          const olcutler = {};
          let toplam = 0;
          kutu.querySelectorAll('[data-b2s-olcut]').forEach(inp => {
            const tanim = olcutListesi[Number(inp.dataset.b2sOlcut)];
            const maxPuan = tanim?.max || 25;
            const v = Math.max(0, Math.min(maxPuan, Number(inp.value) || 0));
            if (tanim?.ad) olcutler[tanim.ad] = v;
            toplam += v;
          });
          const r = globalThis.b2Performans?.kayitEkle?.({
            modul: 'sprechen', tarih: bugunStr(), ad: 'Sınav Merkezi — Sprechen (Öz Değerlendirme)', tur: 'kisa_pratik',
            kaynak: 'oz_degerlendirme', alinanPuan: toplam, mumkunPuan: 100, olcutler,
            not: 'Vortrag + Diskussion 4 ölçütlü öz değerlendirme.',
          });
          globalThis.beceriMotoru?.beceriOlayiKaydet?.({ beceri: 'konusma', dogru: toplam >= 60, yardimsiz: true, uniteId: 'unite-56' });
          const durum = kutu.querySelector('#b2s-sp-durum');
          if (durum) durum.textContent = r?.ok ? `Kaydedildi: ${toplam}/100` : (r?.hata || 'Kaydedilemedi');
        });
      }
    };

    cizEkran();
  }

  return { veriYukle, hazirla, temizle, lesenPuanHesapla, horenPuanHesapla, dinlemeIzinVarMi, sprechenOlcutListesi, ciz };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.b2Sinav;
}
