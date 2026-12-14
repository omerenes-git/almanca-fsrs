'use strict';

/* Goethe B2 Yazma Stüdyosu.
   Görevler icerik/*.md içindeki "## yazma" bölümlerinden gelir (### başlık = bir görev).
   - 30 dakikalık Goethe B2 sınav sayacı (başlat / duraklat / sıfırla)
   - Canlı 150+ kelime hedef göstergesi ve ilerleme çubuğu
   - Zorunlu Redemittel kalıplarını metinde yazdıkça otomatik yeşil tikleyen canlı kontrol listesi
   - Bilgisayarda yazilar/ klasörüne kayıt (/api/yazi), çevrimdışı PWA'da .md indirme + kopyalama. */
/* Taslak, görevi sıra numarasıyla değil ünite+başlıkla tutar; içerik değişince taslak yanlış göreve kaymaz. */
const gorevAnahtari = g => g.unite.id + '|' + g.baslik;
function taslakGorevIndeksi(gorevler, taslak) {
  const k = taslak && taslak.gorev;
  if (!k) return -1;
  const i = gorevler.findIndex(g => gorevAnahtari(g) === k);
  if (i >= 0) return i;
  if (/^\d+$/.test(String(k)) && gorevler[+k]) return +k; // eski taslak: sıra numarası
  return -1;
}

const REDEMITTEL_GRUPLARI = [
  {
    id: 'giris',
    ad: 'Giriş & Konu Çerçevesi',
    ornek: 'In diesem Beitrag möchte ich auf das Thema … eingehen.',
    ekle: 'In diesem Beitrag möchte ich auf das Thema eingehen.',
    desen: /\b(in diesem beitrag|heutzutage|zurzeit|immer häufiger|wird (?:oft|häufig|viel|intensiv) diskutiert|spielt .* eine (?:große|wichtige) rolle|sehr geehrte|ich schreibe ihnen)\b/i,
  },
  {
    id: 'gorus',
    ad: 'Kişisel Görüş & Tez',
    ornek: 'Meines Erachtens … / Ich bin der Überzeugung, dass …',
    ekle: 'Meines Erachtens ',
    desen: /\b(meiner meinung nach|meines erachtens|meiner ansicht nach|aus meiner sicht|ich bin der (?:meinung|ansicht|überzeugung)|ich halte .* für|ich finde,? dass)\b/i,
  },
  {
    id: 'karsi',
    ad: 'Karşı Görüş & Taviz',
    ornek: 'Zwar …, aber … / Dagegen spricht, dass …',
    ekle: 'Dagegen spricht, dass ',
    desen: /\b(zwar\b[\s\S]{1,140}\baber|einerseits[\s\S]{1,160}andererseits|dagegen spricht|allerdings|jedoch|trotzdem|dennoch|obwohl|während)\b/i,
  },
  {
    id: 'gerekce',
    ad: 'Gerekçe & Bağlayıcılar',
    ornek: 'Ein wichtiger Grund dafür ist, dass … / Darüber hinaus …',
    ekle: 'Ein wichtiger Grund dafür ist, dass ',
    desen: /\b(weil|da\s+[a-zäöüß]|deshalb|daher|darüber hinaus|außerdem|zudem|ein (?:wichtiger|wesentlicher) grund|zum beispiel|beispielsweise|aufgrund)\b/i,
  },
  {
    id: 'sonuc',
    ad: 'Öneri, Koşul & Sonuç',
    ornek: 'Zusammenfassend lässt sich sagen, dass … / Es wäre sinnvoll, …',
    ekle: 'Zusammenfassend lässt sich sagen, dass ',
    desen: /\b(zusammenfassend|alles in allem|abschließend|ich schlage vor|es wäre sinnvoll|als alternative|man sollte|mit freundlichen grüßen|ich bitte um|vielen dank im voraus)\b/i,
  },
];

function redemittelKontrol(metin) {
  const s = String(metin || '');
  const sonuclar = REDEMITTEL_GRUPLARI.map(g => ({
    ...g,
    tamam: g.desen.test(s),
  }));
  const tamamSayisi = sonuclar.filter(x => x.tamam).length;
  return { sonuclar, tamamSayisi, toplam: sonuclar.length };
}

const yazmaEkran = (() => {
  const TASLAK = 'almanca-yazi-taslak';
  const SINAV_SN = 30 * 60;
  const kelimeSay = s => (String(s || '').match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) || []).length;
  const taslakOku = () => { try { return JSON.parse(localStorage.getItem(TASLAK) || 'null'); } catch { return null; } };
  const taslakYaz = v => { try { v ? localStorage.setItem(TASLAK, JSON.stringify(v)) : localStorage.removeItem(TASLAK); } catch {} };
  const sureBicim = sn => `${String(Math.floor(sn / 60)).padStart(2, '0')}:${String(sn % 60).padStart(2, '0')}`;
  let sayacInterval = null;

  function sayacDurdur() {
    if (sayacInterval) {
      clearInterval(sayacInterval);
      sayacInterval = null;
    }
  }

  function yaziBilgisi(y) {
    const satirlar = y.metin.split(/\r?\n/);
    const baslik = (satirlar[0] || '').replace(/^#\s*/, '') || y.ad;
    const tarih = y.ad.slice(0, 10);
    return { ...y, baslik, tarih, govde: satirlar.slice(1).join('\n'), duzeltildi: /^###\s+Düzeltme/m.test(y.metin) };
  }

  function mdBelgeUret(baslik, gorev, uniteId, metin) {
    const n = kelimeSay(metin);
    const simdi = new Date();
    const tarihStr = `${simdi.getFullYear()}-${String(simdi.getMonth() + 1).padStart(2, '0')}-${String(simdi.getDate()).padStart(2, '0')} ${String(simdi.getHours()).padStart(2, '0')}:${String(simdi.getMinutes()).padStart(2, '0')}`;
    const parcalar = [
      `# ${baslik}`,
      '',
      `tarih: ${tarihStr} · kelime: ${n}${uniteId ? ` · ünite: ${uniteId}` : ''}`,
      '',
    ];
    if (gorev && gorev.trim()) parcalar.push('### Görev', gorev.trim(), '');
    parcalar.push('### Metin', metin.trim(), '');
    return parcalar.join('\n');
  }

  async function listeyiGoster(kapsayici) {
    const kutu = $('#yz-liste', kapsayici);
    if (!kutu) return;
    if (globalThis.senkron?.pwaModu?.()) {
      kutu.innerHTML = '<p class="small muted">Çevrimdışı PWA modunda metnini <b>.md indir</b> düğmesiyle indirip bilgisayardaki <code>yazilar/</code> klasörüne bırakabilirsin.</p>';
      return;
    }
    let yazilar;
    try { yazilar = (await api('/api/yazilar')).map(yaziBilgisi); }
    catch { kutu.textContent = 'Yazılar okunamadı.'; return; }
    if (!$('#yz-liste', kapsayici)) return;
    if (!yazilar.length) { kutu.innerHTML = '<p class="small muted">Henüz kaydedilmiş yazın yok.</p>'; return; }
    kutu.innerHTML = `<ul class="yz-liste">${yazilar.map((y, i) => `<li>
      <span><b>${esc(y.baslik)}</b> <span class="small muted">· ${esc(y.tarih)}</span></span>
      <span class="row"><span class="ilr-durum ${y.duzeltildi ? 'd-pekisti' : 'd-devam'}">${y.duzeltildi ? 'Düzeltildi' : 'Düzeltme bekliyor'}</span>
      <button class="btn small" type="button" data-yazi="${i}">Aç</button></span></li>`).join('')}</ul>`;
    kutu.onclick = e => {
      const b = e.target.closest('[data-yazi]'); if (!b) return;
      const y = yazilar[+b.dataset.yazi];
      modalAc(y.baslik, md(y.govde));
    };
  }

  const f = function yazmaEkran(hedefEl = null) {
    sayacDurdur();
    const kapsayici = hedefEl || $('#app');
    const gorevler = D.uniteler.flatMap(u => u.yazmaGorevleri.map(g => ({ ...g, unite: u })));
    const taslak = taslakOku() || {};
    const pwa = Boolean(globalThis.senkron?.pwaModu?.());

    kapsayici.innerHTML = `<div class="panel yz-studyo-panel">
      <div class="row spread" style="margin-bottom:10px">
        <div>
          <h2 style="margin:0 0 4px">Goethe B2 Yazma Stüdyosu</h2>
          <p class="small muted" style="margin:0">30 dk sınav sayacı, canlı 150+ kelime hedefi ve otomatik Redemittel kontrol listesi.</p>
        </div>
        <div class="yz-sayac-kutu" id="yz-timer-kutu">
          <span class="yz-timer-rakam" id="yz-timer" aria-live="off">30:00</span>
          <button class="btn small" type="button" id="yz-timer-btn">Başlat</button>
          <button class="btn small" type="button" id="yz-timer-sifirla" aria-label="Sayacı sıfırla" title="Sayacı sıfırla">Sıfırla</button>
        </div>
      </div>
      <div class="pratik-secim">
        <label>Görev <select id="yz-gorev"><option value="">Serbest B2 Konusu</option>${gorevler.map((g, i) =>
          `<option value="${i}">${esc(uniteEtiketi(g.unite))} · ${esc(g.baslik)}</option>`).join('')}</select></label>
        <label id="yz-serbest-etiket">Konu başlığı <input id="yz-serbest" class="giris" style="font-size:15px;padding:9px 12px" maxlength="120" placeholder="Örn. Homeoffice: Vor- und Nachteile…"></label>
      </div>
      <div id="yz-metin" class="konu yz-gorev"></div>
      <div class="yz-izgara">
        <div class="yz-editor-sutun">
          <div class="row spread" style="margin-bottom:6px">
            <label class="yz-etiket" for="yz-yazi">Metnin (Almanca)</label>
            <span class="yz-kelime-rozet" id="yz-sayac" aria-live="polite">0 / 150 kelime</span>
          </div>
          <div class="prog" style="margin-bottom:10px" role="progressbar" aria-label="Kelime hedefi" aria-valuemin="0" aria-valuemax="150" aria-valuenow="0" id="yz-prog"><i id="yz-prog-i" style="width:0%;background:var(--acc)"></i></div>
          <textarea id="yz-yazi" class="giris yz-alan" rows="11" lang="de" spellcheck="false" autocapitalize="sentences" placeholder="In diesem Beitrag möchte ich auf das Thema … eingehen…"></textarea>
          <div class="umlaut" id="yz-umlaut">${['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(c => `<button tabindex="-1" type="button" data-c="${c}">${c}</button>`).join('')}</div>
          <div class="row spread">
            <div class="row">
              <button class="btn small" type="button" id="yz-indir">.md indir</button>
              <button class="btn small" type="button" id="yz-kopyala">Kopyala</button>
              <button class="btn small" type="button" id="yz-b2-defter">B2 Defterine Kaydet</button>
            </div>
            ${pwa ? '' : '<button class="btn primary" type="button" id="yz-kaydet">yazilar/ klasörüne kaydet</button>'}
          </div>
          <p class="small muted" id="yz-durum" role="status"></p>
        </div>
        <aside class="yz-redemittel" aria-label="Goethe B2 Redemittel Kontrol Listesi">
          <div class="row spread" style="margin-bottom:8px">
            <b class="small">Redemittel Kontrolü</b>
            <span class="chip" id="yz-rm-skor">0 / ${REDEMITTEL_GRUPLARI.length}</span>
          </div>
          <p class="small muted" style="margin:0 0 10px">Metinde kullandıkça otomatik yeşil tiklenir. Tıklayarak kalıp ekle:</p>
          <ul class="yz-rm-liste" id="yz-rm-liste"></ul>
        </aside>
      </div>
    </div>
    <div class="panel"><h2>Yazılarım</h2><div id="yz-liste"><p class="small muted">Yükleniyor…</p></div></div>`;

    const secim = $('#yz-gorev', kapsayici), alan = $('#yz-yazi', kapsayici), serbest = $('#yz-serbest', kapsayici);
    const sayac = $('#yz-sayac', kapsayici), durum = $('#yz-durum', kapsayici);
    const progEl = $('#yz-prog', kapsayici), progI = $('#yz-prog-i', kapsayici);
    const rmListe = $('#yz-rm-liste', kapsayici), rmSkor = $('#yz-rm-skor', kapsayici);
    const timerEl = $('#yz-timer', kapsayici), timerBtn = $('#yz-timer-btn', kapsayici), timerKutu = $('#yz-timer-kutu', kapsayici);

    let kalanSn = SINAV_SN, calisiyor = false;
    const timerGuncelle = () => {
      if (!timerEl?.isConnected) { sayacDurdur(); return; }
      timerEl.textContent = sureBicim(kalanSn);
      timerKutu?.classList?.toggle('uyari', kalanSn <= 300 && kalanSn > 60);
      timerKutu?.classList?.toggle('kritik', kalanSn <= 60);
    };
    timerBtn.onclick = () => {
      if (calisiyor) {
        calisiyor = false; sayacDurdur(); timerBtn.textContent = 'Devam';
      } else {
        if (kalanSn <= 0) kalanSn = SINAV_SN;
        calisiyor = true; timerBtn.textContent = 'Duraklat';
        sayacInterval = setInterval(() => {
          if (!timerEl?.isConnected) { sayacDurdur(); return; }
          kalanSn = Math.max(0, kalanSn - 1);
          timerGuncelle();
          if (kalanSn === 0) {
            calisiyor = false; sayacDurdur(); timerBtn.textContent = 'Süre doldu';
            toast('30 dakikalık sınav süresi tamamlandı!');
          }
        }, 1000);
      }
    };
    $('#yz-timer-sifirla', kapsayici).onclick = () => {
      calisiyor = false; sayacDurdur(); kalanSn = SINAV_SN; timerBtn.textContent = 'Başlat'; timerGuncelle();
    };

    const hedefKelimeBul = () => {
      const g = gorevler[secim.value];
      const m = g?.metin.match(/(\d{2,3})\s*(?:kelime|Wörter)/i)?.[1];
      return m ? Math.max(80, Number(m)) : 150;
    };

    const gorevGoster = () => {
      const g = gorevler[secim.value];
      const metinEl = $('#yz-metin', kapsayici);
      metinEl.innerHTML = g ? md(g.metin) : '';
      metinEl.hidden = !g;
      $('#yz-serbest-etiket', kapsayici).hidden = !!g;
    };

    const redemittelKur = () => {
      rmListe.innerHTML = REDEMITTEL_GRUPLARI.map(r => `<li data-rm-id="${esc(r.id)}">
        <button type="button" class="yz-rm-btn" data-ekle="${esc(r.ekle || r.ornek.split(' / ')[0].replace(/\s*…\s*/g, ' ').replace(/\s+,/g, ',').trim())}">
          <span class="yz-rm-tik" aria-hidden="true">○</span>
          <span class="yz-rm-icerik"><b>${esc(r.ad)}</b><span class="small muted" lang="de">${esc(r.ornek)}</span></span>
        </button>
      </li>`).join('');
      rmListe.querySelectorAll('[data-ekle]').forEach(btn => {
        btn.onclick = () => {
          const parca = btn.dataset.ekle.trim() + ' ';
          const s = alan.selectionStart ?? alan.value.length, e = alan.selectionEnd ?? s;
          const on = alan.value.slice(0, s);
          const bosluk = on && !/\s$/.test(on) ? ' ' : '';
          alan.value = on + bosluk + parca + alan.value.slice(e);
          const pos = (on + bosluk + parca).length;
          alan.setSelectionRange?.(pos, pos);
          alan.focus();
          sayacGuncelle();
          taslakKaydet();
        };
      });
    };

    const redemittelGuncelle = () => {
      const kontrol = redemittelKontrol(alan.value);
      rmSkor.textContent = `${kontrol.tamamSayisi} / ${kontrol.toplam}`;
      rmSkor.classList?.toggle('tamam', kontrol.tamamSayisi === kontrol.toplam);
      for (const r of kontrol.sonuclar) {
        const li = rmListe.querySelector?.(`[data-rm-id="${r.id}"]`);
        if (!li) continue;
        li.classList?.toggle('ok', r.tamam);
        const tik = li.querySelector?.('.yz-rm-tik');
        if (tik) tik.textContent = r.tamam ? '✓' : '○';
      }
    };

    const sayacGuncelle = () => {
      const n = kelimeSay(alan.value), hedef = hedefKelimeBul();
      const yuzde = Math.min(100, Math.round(100 * n / hedef));
      sayac.textContent = `${n} / ${hedef}+ kelime${n >= hedef ? ' ✓' : ''}`;
      sayac.classList?.toggle('tamam', n >= hedef);
      if (progEl) { progEl.setAttribute('aria-valuemax', String(hedef)); progEl.setAttribute('aria-valuenow', String(n)); }
      if (progI) { progI.style.width = yuzde + '%'; progI.style.background = n >= hedef ? 'var(--ok)' : 'var(--acc)'; }
      redemittelGuncelle();
    };

    const taslakKaydet = () => taslakYaz({
      gorev: gorevler[secim.value] ? gorevAnahtari(gorevler[secim.value]) : '',
      serbest: serbest.value,
      metin: alan.value,
    });

    const ti = taslakGorevIndeksi(gorevler, taslak);
    if (ti >= 0) secim.value = String(ti);
    serbest.value = taslak.serbest || '';
    alan.value = taslak.metin || '';
    redemittelKur();
    gorevGoster(); sayacGuncelle(); timerGuncelle();

    secim.onchange = () => { gorevGoster(); sayacGuncelle(); taslakKaydet(); };
    serbest.oninput = taslakKaydet;
    alan.oninput = () => { sayacGuncelle(); taslakKaydet(); };

    kapsayici.querySelectorAll('#yz-umlaut button').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.onclick = () => {
        const s = alan.selectionStart ?? alan.value.length, e = alan.selectionEnd ?? s;
        alan.value = alan.value.slice(0, s) + b.dataset.c + alan.value.slice(e);
        alan.setSelectionRange?.(s + 1, s + 1); alan.focus(); sayacGuncelle(); taslakKaydet();
      };
    });

    $('#yz-kopyala', kapsayici).onclick = async () => {
      const metin = alan.value.trim();
      if (!metin) return toast('Önce metnini yaz.');
      try {
        await navigator.clipboard?.writeText?.(metin);
        toast('Metin panoya kopyalandı');
      } catch {
        toast('Panoya kopyalanamadı');
      }
    };

    $('#yz-b2-defter', kapsayici)?.addEventListener('click', () => {
      globalThis.ekranGoster?.('ilerleme', { b2Modul: 'schreiben' });
    });

    $('#yz-indir', kapsayici).onclick = () => {
      const metin = alan.value.trim();
      if (kelimeSay(metin) < 5) { durum.textContent = 'İndirmek için en az 5 kelime yaz.'; return; }
      const g = gorevler[secim.value];
      const baslik = g ? g.baslik : (serbest.value.trim() || 'Serbest B2 Yazısı');
      const belge = mdBelgeUret(baslik, g ? g.metin : '', g ? g.unite.id : '', metin);
      const url = URL.createObjectURL(new Blob([belge], { type: 'text/markdown;charset=utf-8' }));
      const a = document.createElement('a');
      const tarih = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
      a.href = url;
      a.download = `${tarih}-yazi.md`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      durum.textContent = 'Markdown dosyası indirildi. Düzeltme için yazilar/ klasörüne ekleyebilirsin.';
    };

    const kaydetBtn = $('#yz-kaydet', kapsayici);
    if (kaydetBtn) {
      kaydetBtn.onclick = async () => {
        const metin = alan.value.trim();
        if (kelimeSay(metin) < 5) { durum.textContent = 'Kaydetmek için en az 5 kelime yaz.'; return; }
        const g = gorevler[secim.value];
        const govde = {
          baslik: g ? g.baslik : (serbest.value.trim() || 'Serbest yazı'),
          gorev: g ? g.metin : '',
          unite: g ? g.unite.id : '',
          metin,
        };
        kaydetBtn.disabled = true;
        durum.textContent = 'Kaydediliyor…';
        try {
          const r = await api('/api/yazi', govde);
          taslakYaz(null);
          alan.value = ''; sayacGuncelle();
          durum.innerHTML = `Kaydedildi: <code>yazilar/${esc(r.ad)}</code>. Düzeltme için ajanına “yazılarımı düzelt” diyebilirsin.`;
          listeyiGoster(kapsayici);
        } catch (e) {
          durum.textContent = `Kaydedilemedi. ${e.message}`;
        } finally { kaydetBtn.disabled = false; }
      };
    }

    listeyiGoster(kapsayici);
  };

  f.sayacDurdur = sayacDurdur;
  f.kelimeSay = kelimeSay;
  f.redemittelKontrol = redemittelKontrol;
  f.REDEMITTEL_GRUPLARI = REDEMITTEL_GRUPLARI;
  return f;
})();
globalThis.yazmaEkran = yazmaEkran;
