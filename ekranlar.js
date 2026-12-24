// ------------------------------------------------------------ istatistik
function bugun() { return gunNo(Date.now()); }
function bugunYeni() { let n = 0; const b = bugun(); for (const st of D.durum.values()) if (!st.biliyorum && gunNo(st.ilk) === b) n++; return n; }
function bugunTekrar() { const b = bugun(); return D.kayitlar.filter(l => l.ok !== 'oge_biliyorum' && l.ok !== 'biliyorum' && gunNo(Date.parse(l.t)) === b).length; }
function uniteOdagi(yeniListe) {
  let kelime = null, kural = null;
  for (const k of yeniListe || []) {
    const no = k?.unite?.no;
    if (no === null || no === undefined) continue;
    if (kelime === null && k.tur === 'kelime') kelime = no;
    else if (kural === null && (k.tur === 'kural' || k.tur === 'kalip')) kural = no;
    if (kelime !== null && kural !== null) break;
  }
  return { kelime, kural };
}
function yukCarpani(vadeSayisi, dunIlkDogruOrani) {
  return globalThis.ortak.yukCarpani(vadeSayisi, dunIlkDogruOrani);
}
function yeniKalan() {
  const pm = globalThis.planlayiciMotor;
  if (pm?.kullanilabilirYeniKota) {
    return pm.kullanilabilirYeniKota({
      D,
      kayitlar: D.kayitlar,
      vadeSayisi: vadesiGelenler().length,
      bugun: bugun(),
      dunIlkDogruOrani: dunOzeti(D.kayitlar, D.sira).ilkDogruOrani,
    }).kalan;
  }
  const ek = D.ayar.ekYeni?.[bugun()] || 0;
  const carpan = D.ayar.yukKoruma === false ? 1 : yukCarpani(vadesiGelenler().length, dunOzeti(D.kayitlar, D.sira).ilkDogruOrani);
  return Math.max(0, Math.floor(D.ayar.yeniLimit * carpan) + ek - bugunYeni());
}
function kartSessizUygun(k, secenek = {}) {
  if (secenek.sadeceDikte) return k.tur === 'dikte';
  const dikteDahil = secenek.dikteDahil ?? !sessizModMu();
  return dikteDahil ? true : k.tur !== 'dikte';
}
function vadesiGelenler(pay = 15 * DK, secenek = {}) {
  const sinir = Date.now() + pay;
  return D.sira.filter(k => !pasifMi(k) && kartSessizUygun(k, secenek) && D.durum.has(k.id) && D.durum.get(k.id).vade <= sinir)
    .sort((a, b) => D.durum.get(a.id).vade - D.durum.get(b.id).vade);
}
function kuralOnceSec(liste, adet, gunlukLimit, bugunTurSayilari = {}) {
  const secilen = [], idler = new Set();
  const ekle = k => {
    if (secilen.length >= adet || idler.has(k.id)) return false;
    secilen.push(k); idler.add(k.id); return true;
  };
  for (const k of liste) {
    if (secilen.length >= adet) break;
    if (!k.unite?.no) ekle(k);
  }
  let ilkKelimeNo = Infinity, ilkKuralNo = Infinity;
  for (const k of liste) {
    const no = k.unite?.no || 0;
    if (no > 0) {
      if (no < ilkKelimeNo) ilkKelimeNo = no;
      if ((k.tur === 'kural' || k.tur === 'kalip') && no < ilkKuralNo) ilkKuralNo = no;
    }
  }
  if (!Number.isFinite(ilkKelimeNo)) ilkKelimeNo = 0;
  if (!Number.isFinite(ilkKuralNo)) ilkKuralNo = ilkKelimeNo;
  const bas = ilkKuralNo <= ilkKelimeNo + 2 ? ilkKelimeNo : Math.min(ilkKuralNo, ilkKelimeNo + 6);
  const kotalar = {
    kural: Math.min(6, Math.max(1, Math.round(gunlukLimit * 0.15))),
    kalip: Math.round(gunlukLimit * 0.25),
  };
  if (bas > 0) {
    for (const tur of ['kural', 'kalip']) {
      let kalan = Math.max(0, kotalar[tur] - (bugunTurSayilari[tur] || 0));
      for (const k of liste) {
        if (kalan <= 0 || secilen.length >= adet) break;
        const no = k.unite?.no || 0;
        if (k.tur === tur && no >= bas && no <= bas + 2 && ekle(k)) kalan--;
      }
    }
  }
  for (const k of liste) { if (secilen.length >= adet) break; ekle(k); }
  return secilen;
}
function yeniler(adet, secenek = {}) {
  let liste = D.sira.filter(k => !pasifMi(k) && kartSessizUygun(k, secenek) && !D.durum.has(k.id));
  if (D.ayar.yeniSira === 'kural-once') {
    const sayilar = { kural: 0, kalip: 0 }, b = bugun();
    for (const k of D.sira) {
      const st = D.durum.get(k.id);
      if (k.tur in sayilar && st && !st.biliyorum && gunNo(st.ilk) === b) sayilar[k.tur]++;
    }
    return kuralOnceSec(liste, adet, D.ayar.yeniLimit, sayilar);
  }
  if (D.ayar.yeniSira === 'karisik') liste = liste.slice().sort((a, b) => fnv(a.id) < fnv(b.id) ? -1 : 1);
  return liste.slice(0, adet);
}

// ------------------------------------------------------------ Bugün ekranı yardımcıları
const TAHMIN_GUN = 14, VARSAYILAN_KART_MS = 12000, TAKILAN_ESIK = 4;
// Kalan kartların süresi: son 14 gündeki cevap sürelerinin (ms) medyanı × kart sayısı, dakika olarak.
function tahminiDakika(kalanKart, kayitlar, simdi = Date.now()) {
  const b = gunNo(simdi);
  const sureler = kayitlar.filter(l => { const g = b - gunNo(Date.parse(l.t)); return l.ok !== 'oge_biliyorum' && g >= 0 && g < TAHMIN_GUN && l.ms > 0; })
    .map(l => l.ms).sort((x, y) => x - y);
  const n = sureler.length, orta = n >> 1;
  const medyan = !n ? VARSAYILAN_KART_MS : n % 2 ? sureler[orta] : (sureler[orta - 1] + sureler[orta]) / 2;
  return Math.min(180, Math.max(1, Math.ceil(medyan * kalanKart / DK)));
}
// Ardışık çalışma günleri (bugün çalışılmadıysa dünden geriye) ve son 7 gün (eskiden yeniye).
function gunlukSeri(kayitlar, simdi = Date.now()) {
  const gunler = new Set(kayitlar.filter(l => l.ok !== 'oge_biliyorum').map(l => gunNo(Date.parse(l.t))));
  const b = gunNo(simdi);
  let g = gunler.has(b) ? b : b - 1, n = 0;
  while (gunler.has(g)) { n++; g--; }
  return { seri: n, son7: Array.from({ length: 7 }, (_, i) => gunler.has(b - 6 + i)) };
}
// Dünkü çalışmanın özeti. İlk cevap: dün her kartın ilk cevabı; öz değerlendirmede İyi/Kolay doğru sayılır.
function dunOzeti(kayitlar, kartlar, simdi = Date.now()) {
  const dun = gunNo(simdi) - 1, harita = new Map(kartlar.map(k => [k.id, k]));
  const dunku = kayitlar.map(l => ({ l, t: Date.parse(l.t) })).filter(x => x.l.ok !== 'oge_biliyorum' && gunNo(x.t) === dun).sort((x, y) => x.t - y.t);
  const konular = new Map();
  for (const { l } of dunku) {
    const kart = harita.get(l.c);
    if (!kart || globalThis.ortak.basariliMi(l)) continue;
    const id = kart.tur === 'kural' ? kart.id : kart.unite.id + ':' + kart.tur;
    if (!konular.has(id)) konular.set(id, { id, kart, hata: 0 });
    konular.get(id).hata++;
  }
  const en = [...konular.values()].sort((x, y) => y.hata - x.hata)[0];
  return {
    ilkDogruOrani: globalThis.ortak.ilkDogruOrani(kayitlar, dun, gunNo),
    takilan: kartlar.filter(k => (D.durum.get(k.id)?.unutma || 0) >= TAKILAN_ESIK).length,
    zorKonu: en ? { id: en.id, ad: `${uniteEtiketi(en.kart.unite)} · ${en.kart.baslik || TUR_AD[en.kart.tur]}`, kart: en.kart } : null,
  };
}
function bekleyenDikteler() {
  if (D.ayar.dikte === false) return { vade: [], yeni: [], toplam: 0, liste: [] };
  const vade = vadesiGelenler(15 * DK, { sadeceDikte: true });
  const yeni = yeniler(yeniKalan(), { sadeceDikte: true });
  return { vade, yeni, toplam: vade.length + yeni.length, liste: [...vade, ...yeni] };
}
// Bugünkü hedef: verilen cevaplar + vadesi gelen tekrarlar + bugün kalan yeni kartlar.
function bugunIlerleme() {
  const yapilan = bugunTekrar(), vade = vadesiGelenler().length, yeni = Math.min(yeniKalan(), yeniler(1e6).length);
  const ertelenenDikte = sessizModMu() ? bekleyenDikteler().toplam : 0;
  return { yapilan, vade, yeni, toplam: yapilan + vade + yeni, ertelenenDikte };
}
function kartDurumu(k) {
  const st = D.durum.get(k.id);
  if (!st) return 'yeni';
  if (st.sonPuan === 1 || st.S < 7) return 'ogren';
  return st.S >= 21 ? 'olgun' : 'genc';
}

// ------------------------------------------------------------ ses
let almancaSes = null;
let _aktifKonusma = null;
function sesSec() {
  if (globalThis.sesMotoru) {
    almancaSes = globalThis.sesMotoru._ic?.sesSec?.() ?? globalThis.sesMotoru.tarayiciSesi?.() ?? null;
    return almancaSes;
  }
  if (!('speechSynthesis' in window)) return null;
  const vs = (speechSynthesis.getVoices() || []).filter(v => /^de([-_]|$)/i.test(v?.lang || ''));
  const yerel = vs.filter(v => v.localService !== false);
  const secimHavuzu = globalThis.navigator?.onLine === false ? yerel : vs;
  almancaSes = secimHavuzu.find(v => /natural|online|neural/i.test(v.name || '') && /de[-_]DE/i.test(v.lang))
    || secimHavuzu.find(v => /de[-_]DE/i.test(v.lang)) || secimHavuzu[0] || null;
  return almancaSes;
}
if ('speechSynthesis' in window) { sesSec(); speechSynthesis.onvoiceschanged = sesSec; }
const SES_KISALTMA = { jdn: 'jemanden', jdm: 'jemandem', jds: 'jemandes', etw: 'etwas' };
function sesMetniTemizle(metin) {
  let s = alternatifler(String(metin ?? '').replace(/[{}]/g, '')).shift() || '';
  s = s.replace(/\s*\([^()]*→[^()]*\)/g, ''); // "(gut → best-)": ipucu okunmaz
  s = s.replace(/(?:Yazılı|Konuşma):\s*/g, '');
  s = s.split('→').pop(); // "kochen → Das Kochen …": yalnız cevap cümlesi okunur
  s = s.replace(/(^|[^\p{L}])(jdn|jdm|jds|etw)\./gu, (_, bas, k) => bas + SES_KISALTMA[k]);
  s = s.replace(/\s*\([^()]*\)\s*$/, '');
  if (s.includes('/') || /[()]/.test(s)) {
    const temiz = varyantlar(s).find(v => !v.includes('/') && !/[()]/.test(v));
    if (temiz) return temiz;
  }
  return s.replace(/[()]/g, '').replace(/([\p{L}'-]+)\/([\p{L}'-]+)/gu, '$1').replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();
}
function seslendir(metin, hiz = 0.95, secenek = {}) {
  if (sessizModMu() && !secenek?.zorla) {
    if (!secenek?.oto) toast('Sessiz mod açık — dinlemek için üstteki hoparlör simgesine tıkla.', 2800);
    if (typeof secenek?.onBitti === 'function') try { secenek.onBitti({ ok: false, kaynak: 'sessiz' }); } catch {}
    return;
  }
  const temiz = sesMetniTemizle(metin);
  if (globalThis.sesMotoru) return globalThis.sesMotoru.seslendir(temiz, hiz, secenek);
  if (!('speechSynthesis' in window)) {
    toast('Tarayıcı seslendirmeyi desteklemiyor');
    if (typeof secenek?.onBitti === 'function') try { secenek.onBitti({ ok: false, kaynak: 'yok' }); } catch {}
    return;
  }
  sesSec();
  if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
  if (speechSynthesis.paused && typeof speechSynthesis.resume === 'function') speechSynthesis.resume();
  const u = new SpeechSynthesisUtterance(temiz);
  u.lang = almancaSes?.lang || 'de-DE'; if (almancaSes) u.voice = almancaSes; u.rate = hiz;
  _aktifKonusma = u;
  u.onend = () => {
    if (_aktifKonusma === u) _aktifKonusma = null;
    if (typeof secenek?.onBitti === 'function') try { secenek.onBitti({ ok: true, kaynak: 'tarayici' }); } catch {}
  };
  u.onerror = () => {
    if (_aktifKonusma === u) _aktifKonusma = null;
    if (typeof secenek?.onBitti === 'function') try { secenek.onBitti({ ok: false, kaynak: 'tarayici' }); } catch {}
  };
  speechSynthesis.speak(u);
}

// ------------------------------------------------------------ markdown (konu)
function satirIci(s) {
  // Kod parçaları önce ayrılır: dil bilgisinde yanlış biçimi gösteren `*` italik sanılmasın.
  const kodlar = [];
  return esc(s).replace(/`([^`]+)`/g, (_, kod) => `\u0000${kodlar.push(kod) - 1}\u0000`)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(?=[^\s*])([^*]*[^\s*])\*/g, '<em>$1</em>')
    .replace(/<\/b> \| <b>/g, '</b> · <b>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${kodlar[i]}</code>`)
    .replace(/\[tr\](.+?)\[\/tr\]/g, '<span class="tr">$1</span>').replace(/\[\/?tr\]/g, '');
}
function md(src, secenek = {}) {
  const uniteId = secenek?.uniteId;
  const L = src.split(/\r?\n/); let h = '', i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    if (/^#{3,6}\s/.test(l)) {
      const ham = l.replace(/^#+\s*/, '');
      const alt = uniteId ? globalThis.animasyonOynatici?.konuBaslikEslesmesi?.(uniteId, ham) : null;
      h += alt
        ? `<h3 class="konu-alt-baslik"><span>${satirIci(ham)}</span><button type="button" class="btn small konu-alt-izle-btn" data-alt-konu-ac="${esc(alt.id)}">▶ Anlatımı izle</button></h3>`
        : `<h3>${satirIci(ham)}</h3>`;
      i++; continue;
    }
    if (/^\s*\|/.test(l)) {
      const satirlar = []; while (i < L.length && /^\s*\|/.test(L[i])) satirlar.push(L[i++]);
      const hucre = r => r.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim());
      const govde = satirlar.filter(r => !/^\s*\|[\s\-:|]+\|?\s*$/.test(r));
      h += '<table>' + govde.map((r, x) => '<tr>' + hucre(r).map(c => x === 0 ? `<th>${satirIci(c)}</th>` : `<td>${satirIci(c)}</td>`).join('') + '</tr>').join('') + '</table>';
      continue;
    }
    if (/^\s*>/.test(l)) { const b = []; while (i < L.length && /^\s*>/.test(L[i])) b.push(L[i++].replace(/^\s*>\s?/, '')); h += `<blockquote>${b.map(satirIci).join('<br>')}</blockquote>`; continue; }
    if (/^\s*[-*•]\s/.test(l)) { const b = []; while (i < L.length && /^\s*[-*•]\s/.test(L[i])) b.push(L[i++].replace(/^\s*[-*•]\s/, '')); h += `<ul>${b.map(x => `<li>${satirIci(x)}</li>`).join('')}</ul>`; continue; }
    const p = []; while (i < L.length && L[i].trim() && !/^(#{3,6}\s|\s*\||\s*>|\s*[-*•]\s)/.test(L[i])) p.push(L[i++]);
    h += `<p>${p.map(satirIci).join('<br>')}</p>`;
  }
  return h;
}
function konuAc(unite, secenek = {}) {
  if (!unite) return;
  const kelimeSay = (unite.kartlar || []).filter(k => k.tur === 'kelime' || k.tur === 'tanima').length;
  const kelimeSerit = kelimeSay
    ? `<div class="row spread kl-ozet" style="margin-bottom:14px"><span class="small">Bu ünitede <b>${kelimeSay}</b> kelime kartı var.</span><button type="button" class="btn small primary-soft" data-kelime-listesi="${esc(unite.id)}">Bu ünitenin kelimeleri (${kelimeSay})</button></div>`
    : '';
  const animHtml = globalThis.animasyonOynatici?.konuIcinHtml?.(unite.id, secenek) || '';
  const labHtml = globalThis.gramerLab?.html?.(unite.id) || '';
  const kontrolBtnHtml = (unite.kartlar?.length || 0) >= 3
    ? `<button type="button" class="btn small primary-soft" data-unite-kontrol="${esc(unite.id)}">İpucusuz kontrol (5 soru)</button>`
    : '';
  const yazmaHtml = unite.yazmaGorevleri?.length
    ? `<hr><h3>Yazma ve Konuşma Görevleri</h3>
      <p class="small muted">Metnini dışarıda yazıp <code>yazilar/</code> klasörüne <code>.md</code> dosyası olarak kaydedebilir ve ajandan düzeltme isteyebilirsin.</p>
      ${unite.yazmaGorevleri.map(g => `<div class="yazma-gorev"><h4>${esc(g.baslik)}</h4>${md(g.metin || '')}</div>`).join('')}`
    : '';
  const konuHtml = unite.konu ? md(unite.konu, { uniteId: unite.id }) : (yazmaHtml || animHtml || labHtml ? '' : '<p class="muted">Bu ünitede konu anlatımı yok.</p>');
  const a = unite.ilkAdim;
  const ozet = a ? `<section class="ilk-adim">
    <h3>${esc(a.hedef)}</h3>
    <p class="ders-ornek" lang="de">${satirIci(a.ornek)}</p>
    <p class="muted">${esc(a.anlam)}</p>
    <p>${esc(a.kural)}</p>
    <p><b>Sen dene</b> &nbsp;${esc(a.soru)}</p>
    <details class="ornek-yanit"><summary>Örnek yanıtı gör</summary>
      <p class="ders-ornek" lang="de">${esc(a.yanit)}</p>
    </details>
    <div class="row" style="margin-top:8px">
      ${!sessizModMu() ? '<button type="button" class="btn small" data-ders-dinle>Örneği dinle</button>' : ''}
      ${kontrolBtnHtml}
    </div>
  </section>` : (kontrolBtnHtml ? `<div class="row" style="margin-bottom:10px">${kontrolBtnHtml}</div>` : '');
  const icerik = animHtml + labHtml + konuHtml + yazmaHtml;
  const govde = a ? ozet + `<details class="ders-ayrinti"${secenek.kuralBaslik ? ' open' : ''}>
    <summary>Ayrıntılı anlatım${animHtml ? ' ve animasyon' : ''}${labHtml ? ' · laboratuvar' : ''}</summary>${icerik}</details>` + kelimeSerit
    : kelimeSerit + icerik;
  const m = modalAc(unite.baslik, govde, { ...secenek, uniteId: unite.id });
  const yanit = m?.querySelector?.('.ornek-yanit');
  const dinle = m?.querySelector?.('[data-ders-dinle]');
  yanit?.addEventListener('toggle', () => {
    yanit.querySelector('summary').textContent = yanit.open ? 'Yanıtı gizle' : 'Örnek yanıtı gör';
    if (dinle) dinle.textContent = yanit.open ? 'Yanıtı dinle' : 'Örneği dinle';
  });
  if (dinle) dinle.onclick = () => seslendir(yanit.open ? a.yanit : a.ornek.replaceAll('**', ''));
  globalThis.gramerLab?.bagla?.(m);
  m?.querySelector?.('[data-unite-kontrol]')?.addEventListener?.('click', () => {
    m.querySelector?.('[data-kapat]')?.click?.();
    globalThis.uniteKontrolBaslat?.(unite);
  });
  m?.querySelector?.('[data-kelime-listesi]')?.addEventListener?.('click', () => {
    m.querySelector?.('[data-kapat]')?.click?.();
    kelimeListesiAc(unite.id);
  });
}
const KL_DURUM_AD = { yeni: 'Yeni', ogren: 'Öğreniyor', genc: 'Genç', olgun: 'Olgun' };
function kelimeListesiAc(uniteId) {
  const unite = typeof uniteId === 'string' ? D.uniteler.find(u => u.id === uniteId) : uniteId;
  if (!unite) return null;
  const tum = (unite.kartlar || [])
    .filter(k => k.tur === 'kelime' || k.tur === 'tanima')
    .map(kart => {
      const oge = kart.ogeler[0];
      const de = kart.tur === 'tanima' ? oge.soru : oge.cevap;
      const tr = kart.tur === 'tanima' ? oge.cevap : oge.soru;
      const durum = kartDurumu(kart);
      const st = D.durum.get(kart.id);
      const zor = yildizliMi(kart.id) || Boolean(st && (st.unutma >= 2 || st.sonPuan === 1));
      return { kart, oge, de, tr, durum, zor };
    });
  if (!tum.length) return null;
  const say = { yeni: 0, ogren: 0, olgun: 0, zor: 0, kelime: 0, tanima: 0 };
  for (const x of tum) {
    if (x.durum === 'yeni') say.yeni++;
    else if (x.durum === 'olgun') say.olgun++;
    else say.ogren++;
    if (x.zor) say.zor++;
    if (x.kart.tur === 'tanima') say.tanima++;
    else say.kelime++;
  }
  const yoklanacak = tum.filter(x => x.kart.tur === 'kelime' && !D.durum.has(x.kart.id)).length;
  const kirilim = say.tanima ? ` (${say.kelime} üretken · ${say.tanima} tanıma)` : '';
  let filtre = 'tumu';
  let arama = '';
  const suz = () => {
    const ham = arama.trim();
    const araTr = ham.toLocaleLowerCase('tr-TR');
    const araStd = ham.toLowerCase();
    return tum.filter(x => {
      if (filtre === 'yeni' && x.durum !== 'yeni') return false;
      if (filtre === 'ogren' && (x.durum !== 'ogren' && x.durum !== 'genc')) return false;
      if (filtre === 'olgun' && x.durum !== 'olgun') return false;
      if (filtre === 'zor' && !x.zor) return false;
      if (ham) {
        const d1 = x.de.toLowerCase(), t1 = x.tr.toLocaleLowerCase('tr-TR'), n1 = (x.oge.not || '').toLocaleLowerCase('tr-TR');
        if (!d1.includes(araStd) && !t1.includes(araTr) && !n1.includes(araTr)) return false;
      }
      return true;
    });
  };
  const satirlarHtml = liste => liste.map(x => `<div class="kl-satir">
    <div class="kl-metin">
      <div class="kl-de"><span>${artikelRenklendir(x.de)}</span>${x.kart.tur === 'tanima' ? '<span class="chip">Tanıma</span>' : ''}</div>
      <div class="kl-tr">${esc(x.tr)}</div>
      ${x.oge.not ? `<div class="kl-not">${esc(x.oge.not)}</div>` : ''}
    </div>
    <div class="kl-sag">
      <span class="kl-durum ${esc(x.durum)}">${KL_DURUM_AD[x.durum]}</span>
      <button type="button" class="ses simge" data-ses="${esc(x.de)}" aria-label="${esc(x.de)} telaffuz dinle">${SES_SVG}</button>
    </div>
  </div>`).join('') || '<p class="small muted">Eşleşen kelime bulunamadı.</p>';
  const sekmeler = [
    ['tumu', 'Tümü', tum.length],
    ['yeni', 'Yeni', say.yeni],
    ['ogren', 'Öğreniyor', say.ogren],
    ['olgun', 'Olgun', say.olgun],
    ['zor', 'Zorlandıklarım', say.zor],
  ];
  const govde = `<div class="kl-ozet">
      <div class="kl-sayilar">
        <span><b>${tum.length}</b> kelime${kirilim}</span>
        <span class="chip tamam">Olgun ${say.olgun}</span>
        <span class="chip">Öğreniyor ${say.ogren}</span>
        <span class="chip new">Yeni ${say.yeni}</span>
      </div>
      <div class="prog mini"><i style="width:${(100 * say.olgun / (tum.length || 1)).toFixed(1)}%;background:var(--ok)"></i><i style="width:${(100 * say.ogren / (tum.length || 1)).toFixed(1)}%;background:var(--acc);opacity:.55"></i></div>
      <div class="kl-eylemler">
        <button type="button" class="btn small primary" id="kl-calis">Bu ünitenin kelimelerini çalış</button>
        ${yoklanacak >= 10 ? `<button type="button" class="btn small" id="kl-yokla">Kelimeleri yokla</button>` : ''}
      </div>
    </div>
    <div class="kl-filtre">
      <div class="unite-sekmeler" id="kl-sekmeler">${sekmeler.map(([kod, ad, n]) => `<button type="button" data-kl-filtre="${kod}" class="${filtre === kod ? 'on' : ''}">${ad}<span class="say">${n}</span></button>`).join('')}</div>
      <div class="unite-ara-kapsam">${IKON.ara}<input class="unite-ara" id="kl-ara" type="search" placeholder="Kelime veya anlam ara…" aria-label="Kelime ara"></div>
    </div>
    <div class="kl-liste" id="kl-liste">${satirlarHtml(tum)}</div>`;
  const m = modalAc(`${uniteEtiketi(unite)} — Kelimeler`, govde);
  const guncelle = () => {
    const listeEl = m.querySelector?.('#kl-liste');
    if (listeEl) listeEl.innerHTML = satirlarHtml(suz());
    m.querySelectorAll?.('[data-kl-filtre]')?.forEach?.(b => b.classList?.toggle?.('on', b.dataset?.klFiltre === filtre));
  };
  m.addEventListener?.('click', e => {
    const fBtn = e.target?.closest?.('[data-kl-filtre]');
    if (fBtn) { filtre = fBtn.dataset.klFiltre; guncelle(); return; }
    const sBtn = e.target?.closest?.('[data-ses]');
    if (sBtn) { seslendir(sBtn.dataset.ses); return; }
  });
  m.querySelector?.('#kl-ara')?.addEventListener?.('input', e => {
    arama = e.target?.value || '';
    const listeEl = m.querySelector?.('#kl-liste');
    if (listeEl) listeEl.innerHTML = satirlarHtml(suz());
  });
  m.querySelector?.('#kl-calis')?.addEventListener?.('click', () => {
    const havuz = suz();
    const secilen = (havuz.length ? havuz : tum).slice(0, PRATIK_LIMIT).map(x => ({ kart: x.kart, oge: x.oge }));
    if (!secilen.length) return;
    m.querySelector?.('[data-kapat]')?.click?.();
    pratikBaslat(secilen, `${uniteEtiketi(unite)} · Kelimeler`, 'uniteler');
  });
  m.querySelector?.('#kl-yokla')?.addEventListener?.('click', () => {
    m.querySelector?.('[data-kapat]')?.click?.();
    globalThis.kelimeYoklama?.baslat?.(unite.id);
  });
  return m;
}
let modalSayac = 0;
function modalAc(baslik, govdeHtml, secenek = {}) {
  const m = document.createElement('div');
  const baslikId = `modal-baslik-${++modalSayac}`;
  m.className = 'modal';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-labelledby', baslikId);
  m.innerHTML = `<div class="panel konu"><div class="row spread konu-baslik"><b id="${baslikId}">${esc(baslik)}</b><button class="btn small" data-kapat>Kapat <kbd>Esc</kbd></button></div>
    <div class="konu-govde">${govdeHtml}</div></div>`;
  const oncekiOdak = typeof document !== 'undefined' ? document.activeElement : null;
  const oncekiOverflow = document.body?.style?.overflow;
  if (document.body?.style) document.body.style.overflow = 'hidden';
  const odaklanabilirler = () => [...(m.querySelectorAll?.('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])') || [])]
    .filter(el => el && !el.hidden && !el.closest?.('[hidden]'));
  const kapat = () => {
    globalThis.animasyonOynatici?.temizle?.(m);
    m.remove();
    secenek?.kapaninca?.();
    document.removeEventListener('keydown', esck, true);
    if (document.body?.style && !document.querySelector('.modal')) document.body.style.overflow = oncekiOverflow || '';
    if (oncekiOdak && oncekiOdak.isConnected !== false) { try { oncekiOdak.focus?.(); } catch {} }
  };
  const esck = e => {
    if (e.key === 'Escape') { e.stopPropagation(); kapat(); return; }
    if (e.key === 'Tab') {
      const liste = odaklanabilirler();
      if (!liste.length) return;
      const ilk = liste[0], son = liste[liste.length - 1];
      const aktif = document.activeElement;
      if (e.shiftKey && (aktif === ilk || !m.contains?.(aktif))) {
        e.preventDefault(); son.focus?.();
      } else if (!e.shiftKey && (aktif === son || !m.contains?.(aktif))) {
        e.preventDefault(); ilk.focus?.();
      }
    }
  };
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-kapat]')) kapat(); });
  document.addEventListener('keydown', esck, true);
  document.body.appendChild(m);
  try { m.querySelector?.('[data-kapat]')?.focus?.({ preventScroll: true }); } catch {}
  if (secenek?.uniteId) {
    const detay = m.querySelector?.('.ders-ayrinti');
    const oynatici = () => {
      if (!detay || detay.open) globalThis.animasyonOynatici?.bagla?.(m, secenek.uniteId, secenek);
      else globalThis.animasyonOynatici?.temizle?.(m);
    };
    // <details open> eklenince tarayıcı bir toggle olayı daha gönderir; durum değişmediyse oynatıcıyı yeniden kurma.
    let sonAcik = !detay || detay.open;
    if (sonAcik) oynatici();
    detay?.addEventListener('toggle', () => {
      if (!m.isConnected || detay.open === sonAcik) return;
      sonAcik = detay.open;
      oynatici();
    });
  }
  return m;
}

// ------------------------------------------------------------ ekranlar
const BUGUN_SERIT_ANAHTAR = 'almanca-bugun-serit';
const bugunSeritOturum = { gun: null, aktif: new Set(), kapali: new Set() };
function bugunSeritDurumuOku() {
  try {
    const parsed = JSON.parse(localStorage.getItem(BUGUN_SERIT_ANAHTAR) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}
function bugunSeritDurumuYaz(durum) {
  try { localStorage.setItem(BUGUN_SERIT_ANAHTAR, JSON.stringify(durum)); } catch {}
}
function bugunSeritGorunurMu(tur, uygun, simdi = Date.now()) {
  if (!uygun) return false;
  const g = gunNo(simdi);
  if (bugunSeritOturum.gun !== g) {
    bugunSeritOturum.gun = g;
    bugunSeritOturum.aktif.clear();
    bugunSeritOturum.kapali.clear();
  }
  const durum = bugunSeritDurumuOku();
  const kayit = durum[tur];
  if (kayit?.kapali === g || bugunSeritOturum.kapali.has(tur)) return false;
  if (bugunSeritOturum.aktif.has(tur)) return true;
  if (kayit?.goruldu === g) return false;
  durum[tur] = { ...kayit, goruldu: g };
  bugunSeritDurumuYaz(durum);
  bugunSeritOturum.aktif.add(tur);
  return true;
}
function bugunSeritKapat(tur, simdi = Date.now()) {
  const g = gunNo(simdi);
  if (bugunSeritOturum.gun !== g) {
    bugunSeritOturum.gun = g;
    bugunSeritOturum.aktif.clear();
    bugunSeritOturum.kapali.clear();
  }
  const durum = bugunSeritDurumuOku();
  durum[tur] = { ...durum[tur], goruldu: g, kapali: g };
  bugunSeritDurumuYaz(durum);
  bugunSeritOturum.aktif.delete(tur);
  bugunSeritOturum.kapali.add(tur);
}

let sonBitenOturum = null;
function ekranGoster(ad, secenek = {}) {
  if (ad !== 'ana') bugunSeritOturum.aktif.clear();
  if (ad !== 'calis') sonBitenOturum = null;
  if (ad !== 'studyo') globalThis.studyoMotor?.temizle?.();
  D.ekran = ad;
  const sekme = ad === 'calis'
    ? (D.oturum?.pratik?.donus === 'ilerleme' ? 'ilerleme' : D.oturum?.pratik?.donus === 'studyo' ? 'studyo' : 'ana')
    : ad === 'odak' ? 'ana' : ad;
  const odak = ad === 'calis';
  $('header')?.classList?.toggle('odak-modu', odak);
  document.body?.classList?.toggle('calisma-ekrani', odak);
  document.querySelectorAll('#nav button').forEach(b => {
    const secili = b.dataset.ekran === sekme;
    b.classList.toggle('on', secili);
    if (secili) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  window.scrollTo(0, 0);
  ({ ana: anaEkran, uniteler: uniteEkran, ayarlar: ayarEkran, odak: odakEkran, calis: kartGoster,
     ilerleme: () => ilerlemeEkran(secenek || {}),
     studyo: () => globalThis.studyoMotor?.studyoEkran?.(secenek?.sekme || null, secenek) })[ad]?.();
}

const BUGUN_EK_ANAHTAR = 'almanca-bugun-ek-acik';
function bugunEkAcikMi() {
  try { return localStorage.getItem(BUGUN_EK_ANAHTAR) === '1'; } catch { return false; }
}
function bugunEkAcikYaz(acik) {
  try { localStorage.setItem(BUGUN_EK_ANAHTAR, acik ? '1' : '0'); } catch {}
}

function araDurumuAnaliz(kayitlar, vadeKartlar, durumHaritasi, simdi = Date.now()) {
  const liste = Array.isArray(vadeKartlar) ? vadeKartlar : [];
  let sonGun = null;
  for (const l of kayitlar || []) {
    if (!l || l.ok === 'oge_biliyorum' || !l.t) continue;
    const ms = Date.parse(l.t);
    if (!Number.isFinite(ms)) continue;
    const g = gunNo(ms);
    if (sonGun === null || g > sonGun) sonGun = g;
  }
  const araGun = sonGun === null ? 0 : Math.max(0, gunNo(simdi) - sonGun);
  const vadeSayisi = liste.length;
  const oner = vadeSayisi >= 20 && (araGun >= 3 || vadeSayisi >= 50);
  const siraliVade = liste.slice().sort((a, b) => {
    const sa = durumHaritasi?.get?.(a.id), sb = durumHaritasi?.get?.(b.id);
    const ra = sa?.S > 0 ? FSRS.R(Math.max(0.01, (simdi - (sa.son || simdi)) / GUN), sa.S) : 0;
    const rb = sb?.S > 0 ? FSRS.R(Math.max(0.01, (simdi - (sb.son || simdi)) / GUN), sb.S) : 0;
    return rb - ra || (sa?.vade || 0) - (sb?.vade || 0);
  });
  const hedefAdet = Math.min(vadeSayisi, Math.max(15, Math.min(25, Math.ceil(vadeSayisi / 5))));
  const yayilimGun = hedefAdet ? Math.ceil(vadeSayisi / hedefAdet) : 0;
  return { oner, araGun, vadeSayisi, hedefAdet, yayilimGun, siraliVade };
}

function anaEkran() {
  const { yapilan, vade, yeni, toplam } = bugunIlerleme();
  const kartVar = vade + yeni > 0;
  const yeniKartVar = yeniler(1).length > 0;
  const oran = toplam ? yapilan / toplam : 0, yuzde = Math.round(100 * oran);
  const { seri: sr, son7 } = gunlukSeri(D.kayitlar);
  const dunVar = D.kayitlar.some(l => gunNo(Date.parse(l.t)) === bugun() - 1);
  // ilerleme.js yüklenemediyse ya da eski sürümü önbellekten geldiyse Bugün ekranı yine açılır.
  const yrd = (typeof ilerlemeEkran !== 'undefined' && ilerlemeEkran.yardimci) || {};
  const aktif = D.sira.filter(k => !pasifMi(k));
  const dun = dunVar ? dunOzeti(D.kayitlar, aktif) : null;
  const yukAzaldi = D.ayar.yukKoruma !== false && yukCarpani(vade, dun?.ilkDogruOrani) < 1;
  const yukMesaji = vade > 120 ? 'Bekleyen tekrar çok olduğu için bugün yeni kart azaltıldı.' : 'Dünkü doğru oranı düşük olduğu için bugün yeni kart azaltıldı.';
  const siradaki = dunVar ? yrd.siradakiUnite?.() : null;
  const zorSorular = (dun?.zorKonu && yrd.konuSorulari?.(dun.zorKonu.kart)) || [];
  const gunEtiketi = k => new Date(gunBasi(k)).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const sessiz = sessizModMu();
  const bekDikte = bekleyenDikteler();
  const ayarOnerisiGoster = D.ayar.yeniSira === 'sirali' || D.ayar.yeniLimit > 50 || D.ayar.hedef < 0.9 || (!sessiz && D.ayar.sesOto === false);
  const yoklamaUnite = globalThis.kelimeYoklama?.uygunUnite?.(D.uniteler, D.durum, D.ayar.pasif) || null;
  const pratikDugmeleri = `<button class="btn pratik-btn" id="odak-sec">${IKON.hedef}<span>Konu seç</span></button>
      <button class="btn pratik-btn" id="zorlandiklarim">${IKON.zor}<span>Zorlandıklarım</span></button>
      <button class="btn pratik-btn" id="artikel-pratik">${IKON.artikel}<span>Artikel pratiği (der/die/das)</span></button>
      ${yoklamaUnite ? `<button class="btn pratik-btn" id="bugun-yokla">${IKON.kitap}<span>${esc(uniteEtiketi(yoklamaUnite))} kelimelerini yokla · 1 dk</span></button>` : ''}`;
  const st = globalThis.studyoMotor;
  const dna = st ? st.hataDnaAnaliz(D.kayitlar, D.kartlar) : null;
  const araDurumu = araDurumuAnaliz(D.kayitlar, vadesiGelenler(), D.durum);
  const donusGoster = bugunSeritGorunurMu('donus', araDurumu.oner);
  const ayarOneriGoster = bugunSeritGorunurMu('ayar', ayarOnerisiGoster);
  const sniperGoster = bugunSeritGorunurMu('sniper', Boolean(dna?.enBuyukKacak));
  const donusHtml = donusGoster ? `<div class="sniper-serit donus-serit" id="donus-serit" role="region" aria-label="Aradan Dönüş">
    <div class="sniper-serit-metin">
      <b>${araDurumu.araGun >= 3 ? `${araDurumu.araGun} gün aradan sonra hoş geldin` : 'Biriken tekrarları yumuşakça erit'}</b>
      <span class="small muted">${araDurumu.vadeSayisi} tekrar var — baskı yapmadan ${araDurumu.yayilimGun} güne yayalım (en kolay hatırlanacaklardan başlar).</span>
    </div>
    <div class="sniper-serit-islem">
      <button class="btn primary small" id="donus-basla" type="button">Yumuşak Dönüş (${araDurumu.hedefAdet} kart · ~${tahminiDakika(araDurumu.hedefAdet, D.kayitlar)} dk)</button>
      <button class="serit-kapat" id="donus-kapat" type="button" aria-label="Aradan dönüş önerisini bugün için kapat" title="Bugün için kapat">×</button>
    </div>
  </div>` : '';
  const sniperHtml = sniperGoster ? `<div class="sniper-serit" role="region" aria-label="Hata çalışması">
    <div class="sniper-serit-metin">
      <b>En sık hata: ${esc(dna.enBuyukKacak.ad)} (${dna.enBuyukKacak.adet} hata · %${Math.round(dna.enBuyukKacak.oran * 100)})</b>
      <span class="small muted">${esc(dna.enBuyukKacak.aciklama)}</span>
    </div>
    <div class="sniper-serit-islem">
      <button class="btn primary small" id="bugun-sniper" type="button">5 dk hata çalışması</button>
      <button class="serit-kapat" id="bugun-sniper-kapat" type="button" aria-label="Hata çalışması önerisini bugün için kapat" title="Bugün için kapat">×</button>
    </div>
  </div>` : '';
  const sessizSeritHtml = sessiz ? `<div class="sessiz-serit" role="region" aria-label="Sessiz çalışma modu">
    <div class="sniper-serit-metin">
      <b>Sessiz mod açık</b>
      <span class="small muted">Otomatik sesler ve efektler kapalı${bekDikte.toplam ? ` · ${bekDikte.toplam} dikte bekliyor` : ''}.</span>
    </div>
    <div class="sniper-serit-islem">
      ${bekDikte.toplam > 0 ? `<button class="btn small primary-soft" id="dikte-oturum" type="button">Bekleyen dikteleri çalış (${bekDikte.toplam})</button>` : ''}
      <button class="btn small" id="sessiz-kapat" type="button">Sesli moda geç</button>
    </div>
  </div>` : '';
  const pm = globalThis.planlayiciMotor;
  const bm = globalThis.beceriMotoru;
  const kisiselAcik = D.ayar.kisiselProgram !== false && Boolean(pm?.gunlukPlanOlustur);
  const yerelDepo = typeof localStorage !== 'undefined' ? localStorage : null;
  const yerelDurum = kisiselAcik ? (bm?.yerelDurumOku?.(yerelDepo) || {}) : null;
  const secilenSure = [10, 20, 30, 60].includes(yerelDurum?.secilenSureDk) ? yerelDurum.secilenSureDk : 10;
  const plan = kisiselAcik
    ? pm.gunlukPlanOlustur({
        sureDk: secilenSure,
        D,
        profil: kisiselProfilAl(),
        simdi: Date.now(),
        yerelDurum,
        depo: yerelDepo,
        vadeListe: vadesiGelenler(),
        yeniListe: yeniler(yeni),
      })
    : null;
  const yarim = (kisiselAcik && yerelDurum?.yarimOturum?.gun === plan?.gun && (yerelDurum.yarimOturum.kalanAdimlar?.length || 0) > 0)
    ? yerelDurum.yarimOturum
    : null;
  const planKartVar = kisiselAcik ? (plan.ozet.toplamAdim > 0 || Boolean(yarim)) : kartVar;
  const sureSecHtml = kisiselAcik ? `<div class="sure-secici" id="kisisel-sure-sec" role="group" aria-label="Günlük çalışma süresi">
    ${pm.SURE_SECENEKLERI.map(dk => `<button class="sure-btn${dk === secilenSure ? ' on' : ''}" type="button" data-sure-dk="${dk}" aria-pressed="${dk === secilenSure ? 'true' : 'false'}">${dk} dk</button>`).join('')}
  </div>` : '';
  const planDokumHtml = kisiselAcik ? `<ul class="kisisel-ayrinti-liste">
      <li>Seçilen süre: <b>${plan.sureButcesiDk} dk</b> (tahmini ~${plan.oturumTahminiDk} dk)</li>
      <li>Tüm vadesi gelenler: <b>${plan.ozet.toplamVade} tekrar</b> (~${plan.tahminiBitisDk} dk${plan.ozet.kalanTekrar ? `, ${plan.ozet.kalanTekrar} kalıyor` : ''})</li>
      <li>Oturum adımları: ${plan.ozet.tekrarSayisi} tekrar · ${plan.ozet.yeniSayisi} yeni · ${plan.ozet.destekSayisi} kısa destek${plan.ozet.kalicilikSayisi ? ` · ${plan.ozet.kalicilikSayisi} kalıcılık` : ''} · ${plan.ozet.aktarimSayisi} aktarım${plan.ozet.studyoSayisi ? ` · ${plan.ozet.studyoSayisi} Stüdyo` : ''}</li>
      <li>Alıştırma: ${plan.ozet.ekPratikSayisi} adım · Dinleme: ${plan.ozet.dinlemeSayisi}</li>
      ${yontemOzetHtml(plan.ozet)}
      ${plan.kisaPlanNedeni ? `<li>${esc(plan.kisaPlanNedeni)}</li>` : ''}
      ${plan.aktarimNotu ? `<li>${esc(plan.aktarimNotu)}</li>` : ''}
    </ul>` : '';
  const ayarOneriKutu = ayarOneriGoster ? `<div class="oneri-ayar-kutu" role="region" aria-label="Önerilen B2 ayarları">
      <div class="row spread"><p><b>Gramer ve üretim odağı:</b> Mevcut ayarların (${D.ayar.yeniLimit} yeni kart/gün · %${Math.round(D.ayar.hedef * 100)} hatırlama · ${D.ayar.yeniSira === 'sirali' ? 'ünite sırasıyla' : D.ayar.yeniSira === 'kural-once' ? 'önce kural' : D.ayar.yeniSira} · ${D.ayar.sesOto ? 'otomatik ses açık' : 'otomatik ses kapalı'}) B2 verimini düşürebilir.</p><button class="serit-kapat" id="oneri-ayar-kapat" type="button" aria-label="Önerilen ayar bildirimini bugün için kapat" title="Bugün için kapat">×</button></div>
      <div class="row"><button class="btn primary-soft" id="oneri-ayar" type="button">B2 Gramer Önerilen Ayarlarını Uygula: 35 yeni/gün · %90 hatırlama · Önce kural · Otomatik ses</button></div>
    </div>` : '';
  const ozetParcalar = [];
  if (kisiselAcik) {
    const alistirmaSayi = Math.max(0, plan.ozet.toplamAdim - plan.ozet.tekrarSayisi - plan.ozet.yeniSayisi);
    if (plan.ozet.tekrarSayisi) ozetParcalar.push(`${plan.ozet.tekrarSayisi} tekrar`);
    if (plan.ozet.yeniSayisi) ozetParcalar.push(`${plan.ozet.yeniSayisi} yeni kart`);
    if (alistirmaSayi) ozetParcalar.push(`${alistirmaSayi} alıştırma`);
  } else {
    if (vade) ozetParcalar.push(`${vade} tekrar`);
    if (yeni) ozetParcalar.push(`${yeni} yeni kart`);
  }
  const ozetCumle = kisiselAcik
    ? (plan.ozet.toplamAdim ? `Yaklaşık ${plan.oturumTahminiDk} dk: ${ozetParcalar.join(', ')}.` : (yeniKartVar ? 'Bugünkü çalışma sıran bitti.' : 'Şu anda çalışılacak kart yok.'))
    : (kartVar ? `Yaklaşık ${tahminiDakika(vade + yeni, D.kayitlar)} dk: ${ozetParcalar.join(', ')}.` : (yeniKartVar ? 'Bugünkü çalışma sıran bitti.' : 'Şu anda çalışılacak kart yok.'));
  const planYeniKartlar = kisiselAcik ? (plan.adimlar || []).filter(a => a.adimTuru === 'yeni' && a.kart).map(a => a.kart) : [];
  const odak = uniteOdagi(kisiselAcik ? planYeniKartlar : yeniler(yeni));
  const odakMetin = odak.kelime !== null && odak.kural !== null
    ? (odak.kelime === odak.kural ? `Ünite ${odak.kelime}` : `Kelime: Ünite ${odak.kelime} · Kural: Ünite ${odak.kural}`)
    : odak.kelime !== null ? `Kelime: Ünite ${odak.kelime}`
    : odak.kural !== null ? `Kural: Ünite ${odak.kural}`
    : '';
  const baslaEtiket = kisiselAcik
    ? (plan.ozet.toplamAdim ? 'Başla' : 'Bugün için hazır')
    : (yapilan ? 'Devam et' : 'Başla');
  const anaEylemHtml = yarim
    ? `<button class="btn primary big" id="kisisel-yarim-devam" type="button">Kaldığın yerden devam et <kbd>Enter</kbd></button>`
    : `<button class="btn primary big" id="basla">${baslaEtiket} <kbd>Enter</kbd></button>`;
  const ikincilBaslaHtml = (yarim && (!kisiselAcik || plan.ozet.toplamAdim > 0))
    ? `<button class="btn" id="basla" type="button">Yeni oturum</button>`
    : '';
  const ikincilDugmelerHtml = `<div class="row">${ikincilBaslaHtml}${(vade + yeni) > 0 ? `<button class="btn" id="isinma-basla" type="button">Hızlı Isınma (${Math.min(10, vade + yeni)} kart)</button><button class="btn" id="tam-oturum">Tüm bugünkü kartlar</button>` : ''}${!sessiz && bekDikte.vade.length > 0 && (vade + yeni) > bekDikte.vade.length ? `<button class="btn" id="dikte-oturum" type="button">Sadece dikteler (${bekDikte.vade.length})</button>` : ''}</div>`;
  const onerilerListesi = [ayarOneriKutu, donusHtml, sniperHtml].filter(Boolean);
  const gerekceBlok = kisiselAcik
    ? `<div class="row" style="align-items:center;gap:8px"><p class="small kisisel-gerekce" id="kisisel-gerekce">${esc(plan.gerekce)}</p>${plan.oneriAnahtar ? '<button class="btn small" id="kisisel-oneri-atla" type="button">Öneriyi atla</button>' : ''}</div>`
    : (yukAzaldi ? `<p class="small yuk-uyari">${yukMesaji}</p>` : '');
  const detaySayi = onerilerListesi.length;
  const detayIcerik = [planDokumHtml, gerekceBlok, ...onerilerListesi, planKartVar ? ikincilDugmelerHtml : ''].filter(Boolean).join('');
  const detayHtml = detayIcerik
    ? `<details class="bugun-oneriler" id="bugun-oneriler"><summary>Ayrıntılar ve öneriler${detaySayi ? ` (${detaySayi})` : ''}</summary><div class="bugun-oneriler-ic">${detayIcerik}</div></details>`
    : '';

  $('#app').innerHTML = `
  <section class="panel bugun-panel" aria-labelledby="bugun-baslik">
    <div class="row spread"><h1 class="ekran-baslik" id="bugun-baslik">Bugün</h1>${sr ? `<span class="seri-rozet">${sr} günlük seri</span>` : ''}</div>
    ${sessizSeritHtml}
    ${globalThis.kocIcerik?.oneriHtml() || ''}
    <div class="bugun-hedef">
      <div class="halka" style="--p:${oran.toFixed(3)}" role="img" aria-label="Bugünkü hedefin yüzde ${yuzde} kadarı tamam"><span>%${yuzde}</span></div>
      <div class="bugun-bilgi">
        <p class="bugun-sayac" style="margin:0;font-weight:650">Bugün ${yapilan} / ${toplam} kart</p>
        ${son7.some(Boolean) ? `<div class="seri-gun" role="img" aria-label="Son 7 günde ${son7.filter(Boolean).length} gün çalıştın">${son7.map((v, i) => `<i${v ? ' class="v"' : ''} title="${gunEtiketi(bugun() - 6 + i)}: ${v ? 'çalışıldı' : 'çalışılmadı'}"></i>`).join('')}</div>` : ''}
      </div>
    </div>
    ${sureSecHtml}
    <div class="bugun-ozet-blok">
      <p style="margin:0">${esc(ozetCumle)}</p>
      ${odakMetin && planKartVar ? `<p class="small muted" style="margin:4px 0 0">${esc(odakMetin)}</p>` : ''}
    </div>
    ${planKartVar ? `<div class="bugun-dugmeler">
      ${anaEylemHtml}
      ${!kartVar && yeniKartVar ? '<div class="row"><button class="btn" id="ekyeni">10 yeni kart daha ekle</button></div>' : ''}
    </div>` : `${yeniKartVar ? '<div class="row"><button class="btn" id="ekyeni">10 yeni kart daha ekle</button></div>' : ''}`}
    ${detayHtml}
  </section>
  <a href="./gunluk/ders.html" class="hikaye-giris"><strong>Hikâyeyle çalış</strong><span>8 günlük yaşam senaryosu →</span></a>
  ${st ? `<details class="bugun-ek-panel" id="bugun-daha-fazla"${bugunEkAcikMi() ? ' open' : ''}>
    <summary>Antrenman Stüdyosu araçları</summary>
    <section class="studyo-hizli-izgara" aria-label="Antrenman Stüdyosu Hızlı Erişim">
      ${sessiz ? '' : `<button type="button" class="studyo-hizli-kart" data-hizli-studyo="konusma">
        <span class="sh-ust">${IKON.mikrofon}<span class="chip">4/3/2 &amp; 5 dk</span></span>
        <b>Konuşma &amp; Gölgeleme</b>
        <span class="small muted">Gölgeleme, konuşarak kur veya kolay 4/3/2 akıcılık turu</span>
      </button>`}
      <button type="button" class="studyo-hizli-kart" data-hizli-studyo="okuma">
        <span class="sh-ust">${IKON.okuma}<span class="chip">A1→B2</span></span>
        <b>Okuma &amp; Dinleme</b>
        <span class="small muted">12 Goethe metni, sesli oynatma ve 3 sınav sorusu</span>
      </button>
      <button type="button" class="studyo-hizli-kart" data-hizli-studyo="sprint">
        <span class="sh-ust">${IKON.sprint}<span class="chip">3 dk</span></span>
        <b>Refleks Hız Turu</b>
        <span class="small muted">3 saniye altı otomatik üretim refleksi + skor tablosu</span>
      </button>
      <button type="button" class="studyo-hizli-kart" data-hizli-studyo="yazma">
        <span class="sh-ust">${IKON.kalem}<span class="chip">B2</span></span>
        <b>B2 Yazma Stüdyosu</b>
        <span class="small muted">30 dk sayaç, 150+ kelime hedefi ve canlı Redemittel</span>
      </button>
      <button type="button" class="studyo-hizli-kart" data-hizli-studyo="b2sinav">
        <span class="sh-ust">${IKON.kitap}<span class="chip">Mayıs 2027</span></span>
        <b>Goethe B2 Sınav Merkezi</b>
        <span class="small muted">Lesen 5 Teil, Hören 4 Teil (1×/2×), Sprechen ve puan takibi</span>
      </button>
      <button type="button" class="studyo-hizli-kart" data-hizli-studyo="dna">
        <span class="sh-ust">${IKON.hedef}<span class="chip">Analiz</span></span>
        <b>Hatalarım ve öneriler</b>
        <span class="small muted">Son 30 gün hata analizi, hata çalışması ve FSRS kalibrasyonu</span>
      </button>
    </section>
  </details>` : ''}
  <div class="bugun-alt-izgara${dun ? ' ikili' : ''}">
    ${dun ? `<section class="panel" aria-labelledby="dun-baslik">
      <h2 id="dun-baslik">Dün</h2>
      <div class="dun-ozet">
        <div><b>${dun.ilkDogruOrani === null ? '—' : '%' + Math.round(100 * dun.ilkDogruOrani)}</b><span class="small muted">ilk cevapta doğru</span></div>
        <div><b>${dun.takilan}</b><span class="small muted">takılan kart</span></div>
        <div><b>${siradaki ? esc(uniteEtiketi(siradaki.u)) : '—'}</b><span class="small muted">sıradaki ünite</span></div>
      </div>
      ${dun.zorKonu ? `<p class="small">En çok zorlandığın: <b>${esc(dun.zorKonu.ad)}</b></p>` : ''}
      ${zorSorular.length ? `<div class="row"><button class="btn primary-soft" id="dun-pratik">Bu konudan ${zorSorular.length} soru</button></div>` : ''}
    </section>` : ''}
    <section class="panel" aria-labelledby="pratik-baslik">
      <h2 id="pratik-baslik">Kısa pratik</h2>
      <div class="pratik-dugmeler">
        ${pratikDugmeleri}
      </div>
      <p class="small muted" id="pratik-durum" role="status" hidden></p>
    </section>
  </div>
  ${D.uyarilar.length ? `<div class="panel" style="margin-top:16px"><h2>İçerik uyarısı</h2><p class="small muted">${D.uyarilar.length} satır okunamadı. Ayrıntılar Ayarlar'da.</p></div>` : ''}`;
  document.querySelectorAll('[data-sure-dk]').forEach(btn => {
    btn.onclick = () => {
      if (!bm?.yerelDurumOku || !bm?.yerelDurumYaz) return;
      const d = bm.yerelDurumOku();
      d.secilenSureDk = Number(btn.dataset.sureDk);
      bm.yerelDurumYaz(d);
      anaEkran();
    };
  });
  $('#kisisel-oneri-atla')?.addEventListener('click', () => {
    if (plan?.oneriAnahtar && bm?.oneriAtla) {
      bm.oneriAtla(plan.oneriAnahtar, plan.gun);
      toast('Öneri bugün için atlandı');
      anaEkran();
    }
  });
  $('#kisisel-yarim-devam')?.addEventListener('click', () => {
    if (yarim && typeof yarimOturumuSurdur === 'function') yarimOturumuSurdur(yarim);
  });
  $('#basla')?.addEventListener('click', () => {
    if (kisiselAcik && plan?.ozet?.toplamAdim > 0) return planliOturumBaslat(plan);
    if (kisiselAcik && yarim) return yarimOturumuSurdur(yarim);
    oturumBaslat(true);
  });
  $('#isinma-basla')?.addEventListener('click', () => hizliIsinmaBaslat(10));
  $('#donus-basla')?.addEventListener('click', donusOturumuBaslat);
  $('#donus-kapat')?.addEventListener('click', () => { bugunSeritKapat('donus'); anaEkran(); });
  $('#bugun-daha-fazla')?.addEventListener('toggle', e => bugunEkAcikYaz(Boolean(e.currentTarget?.open)));
  $('#tam-oturum')?.addEventListener('click', () => oturumBaslat());
  $('#dikte-oturum')?.addEventListener('click', dikteOturumuBaslat);
  $('#sessiz-kapat')?.addEventListener('click', () => sessizModAyarla(false));
  $('#oneri-ayar')?.addEventListener('click', () => {
    Object.assign(D.ayar, { yeniLimit: 35, hedef: 0.9, yeniSira: 'kural-once', sesOto: true });
    ayarKaydet();
    durumuKur();
    anaEkran();
  });
  $('#oneri-ayar-kapat')?.addEventListener('click', () => { bugunSeritKapat('ayar'); anaEkran(); });
  $('#bugun-yokla')?.addEventListener('click', () => globalThis.kelimeYoklama?.baslat?.(yoklamaUnite.id));
  $('#bugun-sniper')?.addEventListener('click', () => st?.sniperDrillBaslat?.(dna.enBuyukKacak.id, 'ana'));
  $('#bugun-sniper-kapat')?.addEventListener('click', () => { bugunSeritKapat('sniper'); anaEkran(); });
  globalThis.kocIcerik?.oneriBagla($('#app'), () => anaEkran());
  document.querySelectorAll('[data-hizli-studyo]').forEach(btn => {
    btn.onclick = () => ekranGoster('studyo', { sekme: btn.dataset.hizliStudyo });
  });
  $('#dun-pratik')?.addEventListener('click', () => pratikBaslat(zorSorular, dun.zorKonu.ad, 'ana'));
  $('#odak-sec').onclick = () => ekranGoster('odak');
  $('#zorlandiklarim').onclick = zorlandiklarimiCalis;
  $('#artikel-pratik').onclick = () => artikelPratikBaslat('ana');
  $('#ekyeni')?.addEventListener('click', () => {
    D.ayar.ekYeni = { [bugun()]: (D.ayar.ekYeni?.[bugun()] || 0) + 10 };
    ayarKaydet(); anaEkran();
  });
}

const PRATIK_LIMIT = 10;
let odakUnite, odakKonu = 'tumu';
let uniteFiltreSeviye = 'tumu', uniteAramaMetni = '';

function artikelSorulariSec(adet = 15) {
  const havuz = [];
  for (const kart of D.sira) {
    if (pasifMi(kart) || (kart.tur !== 'kelime' && kart.tur !== 'tanima')) continue;
    const oge = kart.ogeler[0];
    if (!oge || /çoğul biçim|yalnız çoğul/i.test(oge.not || '')) continue;
    const de = kart.tur === 'tanima' ? oge.soru : oge.cevap;
    const anlam = kart.tur === 'tanima' ? oge.cevap : oge.soru;
    const ilk = alternatifler(de)[0].trim();
    const m = ilk.match(/^(der|die|das)\s+([A-ZÄÖÜ][\p{L}-]+)$/u);
    if (!m) continue;
    havuz.push({ kart, oge, artikel: m[1], isim: m[2], anlam, tam: ilk });
  }
  for (let i = havuz.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [havuz[i], havuz[j]] = [havuz[j], havuz[i]];
  }
  havuz.sort((a, b) => (kartDurumu(a.kart) === 'olgun' ? 1 : 0) - (kartDurumu(b.kart) === 'olgun' ? 1 : 0));
  return havuz.slice(0, adet);
}

const B2_ODAK_DESEN = {
  edat: /präposition|edat|wechselpräposition|rektion|da\(r\)-|wo\(r\)-|\+\s*(dat|akk)/i,
  kalip_fiil: /nomen-verb|kalıp fiil|funktionsverb|deyim|redewendung|isim ve fiil|isim-fiil|birliktelik|eşdizimlilik/i,
  baglac: /bağlaç|konnektor|nebensatz|obwohl|trotzdem|während|nachdem|sodass|indem|falls|je\s*…?\s*desto|zwar\s*…?\s*aber|um\s*…?\s*zu|damit|statt|als\s+ob/i,
  konjunktiv_passiv: /passiv|edilgen|konjunktiv|dolaylı anlatım|indirekte rede|irreal/i,
};

function b2OdakSorulari(kategori, adet = 15) {
  const rx = B2_ODAK_DESEN[kategori];
  if (!rx) return [];
  const sorular = [];
  for (const kart of D.sira) {
    if (pasifMi(kart) || kart.tur === 'dikte' || kart.tur === 'kelime' || kart.tur === 'tanima') continue;
    const baslikEs = kart.tur === 'kural' && (rx.test(kart.baslik || '') || rx.test(kart.unite?.baslik || '') || (kategori === 'kalip_fiil' && kart.unite?.id === 'unite-43'));
    for (const oge of kart.ogeler) {
      const ogeMetin = `${oge.soru || ''} ${oge.cevap || ''} ${oge.not || ''}`;
      if (baslikEs || rx.test(ogeMetin) || (kategori === 'kalip_fiil' && kart.tur === 'kalip' && (kart.unite?.no || 0) >= 35)) {
        sorular.push({ kart, oge });
      }
    }
  }
  for (let i = sorular.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [sorular[i], sorular[j]] = [sorular[j], sorular[i]];
  }
  return sorular.slice(0, adet);
}

function artikelPratikBaslat(donus = 'ana') {
  const sorular = artikelSorulariSec(15);
  if (!sorular.length) return toast('Aktif ünitelerde artikel sorusu bulunamadı.');
  sonBitenOturum = null;
  D.oturum = {
    kuyruk: sorular, toplam: sorular.length, yapilan: 0, dogru: 0, basla: Date.now(),
    artikelModu: true, pratik: { baslik: 'Artikel pratiği (der / die / das)', donus, hatalar: new Map() },
  };
  ekranGoster('calis');
}

function odakEkran() {
  const uniteler = D.uniteler.filter(u => u.kartlar.length);
  $('#app').innerHTML = `<div class="panel">
    <h1 class="ekran-baslik" style="margin-bottom:6px">Konu seç</h1>
    <p class="small muted">Seçtiğin havuzdan en fazla ${PRATIK_LIMIT} farklı soru çöz. Bu oturum tekrar takvimine yazılmaz.</p>
    <div class="pratik-secim">
      <label>Ünite <select id="odak-unite">${uniteler.map(u => `<option value="${esc(u.id)}">${esc(u.baslik)}</option>`).join('')}</select></label>
      <label>Konu <select id="odak-konu"></select></label>
    </div>
    <div class="row"><button class="btn primary" id="odak-basla">Pratiğe başla</button><button class="btn" id="odak-geri">Geri</button></div>
    <p class="small muted" id="odak-adet"></p>
  </div>
  <div class="panel">
    <h2>Goethe B2 Kritik Yapılar &amp; Artikel</h2>
    <p class="small muted">Tüm aktif ünitelerden seçilen 15 soruluk hızlı odak oturumları (tekrar takvimini etkilemez).</p>
    <div class="b2-odak-izgara">
      <button class="btn" data-b2="edat">Edatlı Fiil / Sıfat / İsimler</button>
      <button class="btn" data-b2="kalip_fiil">Nomen-Verb &amp; Kalıplar</button>
      <button class="btn" data-b2="baglac">B1–B2 Bağlaçlar (Konnektoren)</button>
      <button class="btn" data-b2="konjunktiv_passiv">Passiv &amp; Konjunktiv I/II</button>
      <button class="btn" id="odak-artikel">Artikel Pratiği (der/die/das)</button>
    </div>
  </div>`;
  const unite = $('#odak-unite'), konu = $('#odak-konu'), basla = $('#odak-basla');
  const siradakiId = globalThis.ilerlemeEkran?.yardimci?.siradakiUnite?.()?.u?.id || null;
  if (uniteler.some(u => u.id === odakUnite)) unite.value = odakUnite;
  else if (siradakiId && uniteler.some(u => u.id === siradakiId)) unite.value = siradakiId;
  else if (uniteler[0]) unite.value = uniteler[0].id;
  const seciliKartlar = () => {
    const u = uniteler.find(x => x.id === unite.value);
    return (u?.kartlar || []).filter(k => konu.value === 'tumu' || konu.value === k.tur || konu.value === k.id);
  };
  const adetGoster = () => {
    const n = seciliKartlar().reduce((sum, k) => sum + k.ogeler.length, 0);
    $('#odak-adet').textContent = n ? `Bu oturumda ${Math.min(n, PRATIK_LIMIT)} soru · Havuzda ${n} soru` : 'Bu ünitede pratik sorusu yok.';
    basla.disabled = !n;
  };
  const konulariGoster = () => {
    const kartlar = uniteler.find(u => u.id === unite.value)?.kartlar || [];
    const turler = ['kelime', 'kalip', 'tanima', 'dikte'].filter(tur => kartlar.some(k => k.tur === tur));
    konu.innerHTML = '<option value="tumu">Tüm konular</option>' +
      turler.map(t => `<option value="${t}">${TUR_AD[t]}</option>`).join('') +
      kartlar.filter(k => k.tur === 'kural').map(k => `<option value="${esc(k.id)}">${esc(k.baslik)}</option>`).join('');
    konu.value = [...konu.options].some(o => o.value === odakKonu) ? odakKonu : 'tumu';
    adetGoster();
  };
  unite.onchange = () => { odakUnite = unite.value; odakKonu = 'tumu'; konulariGoster(); };
  konu.onchange = () => { odakKonu = konu.value; adetGoster(); };
  basla.onclick = () => {
    odakUnite = unite.value;
    const sorular = seciliKartlar().flatMap(kart => kart.ogeler.map(oge => ({ kart, oge })));
    for (let i = sorular.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [sorular[i], sorular[j]] = [sorular[j], sorular[i]];
    }
    pratikBaslat(sorular.slice(0, PRATIK_LIMIT), konu.selectedOptions[0].textContent, 'odak');
  };
  $('#odak-geri').onclick = () => ekranGoster('ana');
  $('#odak-artikel').onclick = () => artikelPratikBaslat('odak');
  document.querySelectorAll('[data-b2]').forEach(btn => {
    btn.onclick = () => {
      const kat = btn.dataset.b2;
      const sorular = b2OdakSorulari(kat, 15);
      if (!sorular.length) return toast('Bu kategoride aktif soru bulunamadı.');
      pratikBaslat(sorular, btn.textContent, 'odak');
    };
  });
  konulariGoster();
}

function zorlandiklarimiCalis() {
  const sorular = [], gorulen = new Set();
  // Önce "Zor listeme ekle" ile işaretlenenler (en uzun süredir çalışılmayan önce), sonra son puanı Tekrar/Zor olanlar.
  const sp = id => Number(D.zorSonPratik?.[id]) || 0;
  const yildizli = (Array.isArray(D.ayar.yildizKelime) ? D.ayar.yildizKelime : [])
    .map(id => D.kartlar.get(id))
    .filter(kart => kart && !pasifMi(kart) && kart.ogeler?.length && !D.durum.get(kart.id)?.kapali
      && !(kart.tur === 'dikte' && (sessizModMu() || D.ayar.dikte !== true || !sesVar())))
    .sort((x, y) => sp(x.id) - sp(y.id));
  for (const kart of yildizli) {
    if (sorular.length >= PRATIK_LIMIT) break;
    const ym = globalThis.yontemMotoru;
    const oge = ym?.zorOgeSec ? ym.zorOgeSec({ D, kart, gun: gunNo(Date.now()), yildizOge: D.yildizOge }) : kart.ogeler[0];
    if (!oge) continue; // havuzdaki tüm egzersizler "biliyorum" ile çıkarılmış
    gorulen.add(kart.id);
    sorular.push({ kart, oge });
  }
  for (let i = D.kayitlar.length - 1; i >= 0 && sorular.length < PRATIK_LIMIT; i--) {
    const l = D.kayitlar[i];
    if (gorulen.has(l.c)) continue;
    gorulen.add(l.c);
    const kart = D.kartlar.get(l.c);
    if (!kart || pasifMi(kart) || l.r > 2) continue;
    const oge = kart.ogeler.find(o => o.id === l.i) || kart.ogeler[0];
    sorular.push({ kart, oge });
  }
  if (sorular.length) return pratikBaslat(sorular, 'Zorlandıklarım', 'ana');
  const el = $('#pratik-durum');
  el.textContent = 'Aktif ünitelerde zor listende kart ya da son puanı Tekrar veya Zor olan kart yok.';
  el.hidden = false;
}

function uniteSeviyesi(u) {
  if (!u.no) return 'kisisel';
  if (u.no <= 12) return 'A1';
  if (u.no <= 24) return 'A2';
  if (u.no <= 36) return 'B1';
  return 'B2';
}

function uniteEkran() {
  const siradaki = globalThis.ilerlemeEkran?.yardimci?.siradakiUnite?.() || null;
  const hedefId = siradaki?.u?.id || null;
  const hedefSev = siradaki?.sv || 'A1';
  const gorunurUniteler = D.uniteler.filter(u => !(u.no === null && u.kartlar.length === 0));
  const sevSay = { tumu: gorunurUniteler.length, A1: 0, A2: 0, B1: 0, B2: 0, kisisel: 0 };
  for (const u of gorunurUniteler) { const s = uniteSeviyesi(u); if (s in sevSay) sevSay[s]++; }
  const grupSirasi = [['A1', 'A1'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['kisisel', 'Kişisel']];
  const satirHtml = u => {
    const kartlar = u.kartlar, n = kartlar.length;
    const gorulen = kartlar.filter(k => D.durum.has(k.id)).length;
    const olgun = kartlar.filter(k => kartDurumu(k) === 'olgun').length;
    const vade = kartlar.filter(k => D.durum.has(k.id) && D.durum.get(k.id).vade <= Date.now()).length;
    const tur = t => kartlar.filter(k => k.tur === t).length;
    const kelimeSay = tur('kelime') + tur('tanima');
    const yoklanacak = kartlar.filter(k => k.tur === 'kelime' && !D.durum.has(k.id)).length;
    const satir = kartlar.filter(k => k.tur === 'kural').reduce((a, k) => a + k.ogeler.length, 0);
    const aktif = !D.ayar.pasif.includes(u.id);
    const sev = uniteSeviyesi(u);
    const sevAd = sev === 'kisisel' ? 'Kişisel' : sev;
    const gosterBaslik = ['A1', 'A2', 'B1', 'B2'].includes(sev)
      ? String(u.baslik || '').replace(new RegExp(`\\s*\\(${sev}\\)\\s*$`, 'i'), '')
      : u.baslik;
    const okumaVar = u.no !== null && u.no !== undefined && Boolean(globalThis.okumaKutuphanesi);
    const digerDugmeler = [
      n >= 3 ? `<button class="btn small" data-kontrol="${esc(u.id)}">İpucusuz kontrol (5 soru)</button>` : '',
      kelimeSay ? `<button class="btn small" data-kelimeler="${esc(u.id)}">Kelimeler (${kelimeSay})</button>` : '',
      okumaVar ? `<button class="btn small" data-okuma="${u.no}">Okuma</button>` : '',
      yoklanacak >= 10 ? `<button class="btn small" data-yokla="${esc(u.id)}">Kelimeleri yokla</button>` : '',
    ].filter(Boolean).join('');
    return `<div class="unite" data-unite-satir="${esc(u.id)}">
      <label class="unite-sec-kutu"><input type="checkbox" data-u="${esc(u.id)}" ${aktif ? 'checked' : ''} aria-label="${esc(gosterBaslik)} aktif"></label>
      <div class="unite-ana">
        <div class="unite-baslik-satir"><span class="sev-rozet sev-${esc(sev)}">${esc(sevAd)}</span><span class="ad">${esc(gosterBaslik)}</span>${vade ? `<span class="vade-rozet">vade ${vade}</span>` : ''}</div>
        ${u.ilkAdim ? `<div class="alt">${esc(u.ilkAdim.hedef)}</div>
        <details class="unite-sayilar"><summary>${gorulen} / ${n} kart görüldü</summary>` : ''}
        <div class="alt">kelime ${tur('kelime')}${tur('tanima') ? ` · tanıma ${tur('tanima')}` : ''} · kalıp ${tur('kalip')}${tur('dikte') ? ` · dikte ${tur('dikte')}` : ''} · kural ${tur('kural')} (${satir} egzersiz)${u.ilkAdim ? '' : ` · görüldü ${gorulen}/${n}`}</div>${u.ilkAdim ? '</details>' : ''}
        <div class="prog mini"><i style="width:${(100 * olgun / (n || 1)).toFixed(1)}%;background:var(--ok)"></i><i style="width:${(100 * (gorulen - olgun) / (n || 1)).toFixed(1)}%;background:var(--acc);opacity:.5"></i></div>
      </div>
      <span class="row unite-eylemler">
        <button class="btn ${u.id === hedefId ? 'primary' : 'primary-soft'} small" data-konu="${esc(u.id)}">${IKON.kitap} Konu${globalThis.animasyonOynatici?.uniteIcinVar?.(u.id) ? ' <span class="anim-chip-mini" aria-hidden="true">▶</span>' : ''}</button>
        ${digerDugmeler ? `<details class="unite-diger"><summary>Diğer</summary><div class="unite-diger-ic">${digerDugmeler}</div></details>` : ''}
      </span>
    </div>`;
  };
  const listeHtml = () => {
    const ham = uniteAramaMetni.trim();
    const arananTr = ham.toLocaleLowerCase('tr-TR');
    const arananStd = ham.toLowerCase();
    const suzulen = gorunurUniteler.filter(u => {
      if (uniteFiltreSeviye !== 'tumu' && uniteSeviyesi(u) !== uniteFiltreSeviye) return false;
      if (ham) {
        const metin = [u.baslik, u.ilkAdim?.hedef, u.ilkAdim?.ornek].join(' ').replaceAll('**','');
        const bTr = metin.toLocaleLowerCase('tr-TR'), bStd = metin.toLowerCase();
        const idK = u.id.toLowerCase();
        if (!bTr.includes(arananTr) && !bStd.includes(arananStd) && !idK.includes(arananStd)) return false;
      }
      return true;
    });
    if (!suzulen.length) return '<p class="small muted">Eşleşen ünite bulunamadı.</p>';
    return grupSirasi.map(([kod, ad]) => {
      const grup = suzulen.filter(u => uniteSeviyesi(u) === kod);
      if (!grup.length) return '';
      const acik = Boolean(ham) || (uniteFiltreSeviye !== 'tumu' ? uniteFiltreSeviye === kod : kod === hedefSev);
      return `<details class="unite-sev-grup" data-sev-grup="${kod}"${acik ? ' open' : ''}>
        <summary>${ad} <span class="small muted">(${grup.length} ünite)</span></summary>
        ${grup.map(satirHtml).join('')}
      </details>`;
    }).join('');
  };
  const sekmeler = [
    ['tumu', 'Tümü'], ['A1', 'A1'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['kisisel', 'Kişisel']
  ];
  $('#app').innerHTML = `<div class="panel">
    <div class="row spread" style="margin-bottom:6px"><h1 class="ekran-baslik">Üniteler</h1>
      <span class="row"><button class="btn small" id="hepsi">Hepsini aç</button><button class="btn small" id="hicbiri">Hepsini kapat</button></span></div>
    <p class="small muted" style="margin-top:0">İşaretsiz ünitelerden yeni kart gelmez ve tekrarları gösterilmez (geçmişleri silinmez).</p>
    <div class="unite-filtre">
      <div class="unite-sekmeler">${sekmeler.map(([kod, ad]) => `<button type="button" data-sev="${kod}" class="${uniteFiltreSeviye === kod ? 'on' : ''}">${ad}<span class="say">${sevSay[kod]}</span></button>`).join('')}</div>
      <div class="unite-ara-kapsam">${IKON.ara}<input class="unite-ara" id="unite-ara" type="search" placeholder="Ünite veya konu ara…" value="${esc(uniteAramaMetni)}" aria-label="Ünite ara"></div>
    </div>
    <div id="unite-liste">${listeHtml()}</div></div>`;
  const panel = $('#app .panel');
  panel.addEventListener('change', e => {
    const id = e.target.dataset.u; if (!id) return;
    D.ayar.pasif = e.target.checked ? D.ayar.pasif.filter(x => x !== id) : [...new Set([...D.ayar.pasif, id])];
    ayarKaydet();
  });
  panel.addEventListener('click', e => {
    const btn = e.target.closest?.('button') || e.target;
    const kontrolId = btn.dataset?.kontrol;
    if (kontrolId) {
      const u = D.uniteler.find(x => x.id === kontrolId);
      if (u) globalThis.uniteKontrolBaslat?.(u);
      return;
    }
    const yokla = btn.dataset?.yokla;
    if (yokla) { globalThis.kelimeYoklama?.baslat?.(yokla); return; }
    const kel = btn.dataset?.kelimeler;
    if (kel) { kelimeListesiAc(kel); return; }
    const okumaNo = btn.dataset?.okuma;
    if (okumaNo && globalThis.okumaKutuphanesi) {
      const parca = globalThis.okumaKutuphanesi.uniteIcinParca(Number(okumaNo));
      ekranGoster('studyo', { sekme: 'okuma', parcaId: parca?.id });
      return;
    }
    const sev = btn.dataset?.sev;
    if (sev) { uniteFiltreSeviye = sev; uniteEkran(); return; }
    const id = btn.dataset?.konu; if (id) konuAc(D.uniteler.find(u => u.id === id));
  });
  const ara = $('#unite-ara');
  ara.oninput = () => {
    uniteAramaMetni = ara.value;
    const listeEl = $('#unite-liste');
    if (listeEl) listeEl.innerHTML = listeHtml();
  };
  $('#hepsi').onclick = () => { D.ayar.pasif = []; ayarKaydet(); uniteEkran(); };
  $('#hicbiri').onclick = () => { D.ayar.pasif = D.uniteler.map(u => u.id); ayarKaydet(); uniteEkran(); };
  if (!uniteAramaMetni.trim() && hedefId) {
    try { document.querySelector(`[data-unite-satir="${hedefId}"]`)?.scrollIntoView?.({ block: 'center' }); } catch {}
  }
}

function ayarEkran() {
  const a = D.ayar;
  let temaSecim = '';
  try {
    const kayitli = localStorage.getItem(TEMA_ANAHTAR);
    if (kayitli === 'light' || kayitli === 'dark') temaSecim = kayitli;
  } catch {}
  $('#app').innerHTML = `<div class="panel">
    <h1 class="ekran-baslik" style="margin-bottom:14px">Ayarlar</h1>
    <label class="ayar"><span>Günlük yeni kart<br><span class="small muted">Kural kartı da 1 yeni sayılır.</span></span>
      <span><input type="number" min="0" max="500" id="yl" value="${a.yeniLimit}"><br>
      <span class="small muted" id="yl-uyari"${a.yeniLimit > 40 ? '' : ' hidden'}>40 üstü yeni kart tekrar yükünü hızla artırabilir.</span></span></label>
    <label class="ayar"><span>Cevabı otomatik seslendir<br><span class="small muted" id="ses-durum-yazi">Ses: ${esc(globalThis.sesMotoru ? globalThis.sesMotoru.sesDurumu() : (almancaSes?.name || 'Almanca ses bulunamadı'))}</span></span>
      <input type="checkbox" id="so" ${a.sesOto ? 'checked' : ''}></label>
    ${globalThis.calismaYardim ? `<label class="ayar"><span>Cevap giriş modu<br><span class="small muted">Varsayılan olarak Akıllı Mezuniyet kullanılır; kart ilerledikçe kelime taşları kapanır.</span></span>
      <select id="gm">${[
        ['mezuniyet', 'Akıllı Mezuniyet (varsayılan: taş → zorlu → klavye)'],
        ['tas', 'Kelime taşları (her zaman açık)'],
        ['kademeli', 'Yeni kartlarda kelime taşları (kademeli)'],
        ['klavye', 'Klavye'],
      ].map(([v, ad]) => `<option value="${v}" ${globalThis.calismaYardim.girisModuOku() === v ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>` : ''}
    <label class="ayar"><span>Konuşma görevleri<br><span class="small muted">Kapalıyken günlük planda konuşma yerine dinleme verilir.</span></span>
      <input type="checkbox" id="kg" ${a.konusmaGorevi !== false ? 'checked' : ''}></label>
    <label class="ayar"><span>Tema</span>
      <select id="ayar-tema">
        <option value="" ${temaSecim === '' ? 'selected' : ''}>Sistem</option>
        <option value="light" ${temaSecim === 'light' ? 'selected' : ''}>Açık</option>
        <option value="dark" ${temaSecim === 'dark' ? 'selected' : ''}>Koyu</option>
      </select></label>
  </div>
  ${globalThis.kocMotoru?.ayarPaneliHtml() || ''}
  ${globalThis.senkron ? globalThis.senkron.ayarPaneliHtml() : ''}
  <div class="panel">
    <h2>Yedek indir / geri yükle</h2>
    <p class="small">İçerik: ${D.uniteler.length} ünite · ${D.sira.length} kart · ${D.kayitlar.length} tekrar.</p>
    <p class="small muted">${globalThis.senkron?.pwaModu?.()
      ? 'Kayıtlar bu cihazın IndexedDB deposunda tutulur.'
      : 'İlerleme <code>ilerleme/</code> klasöründe cihaz başına ayrı dosyaya yazılır.'}</p>
    <div class="row">
      <button class="btn" id="yedek-indir">Yedek indir</button>
      <button class="btn" id="yedek-sec">Yedekten geri yükle</button>
      <input id="yedek-dosya" type="file" accept=".json,application/json" hidden>
    </div>
    <div id="yedek-onizleme" hidden>
      <p id="yedek-ozet" class="small"></p>
      <p class="small"><label><input id="yedek-ayarlar" type="checkbox"> Yedekteki ayarları da uygula</label></p>
      <button class="btn primary" id="yedek-yukle">Kayıtları birleştir</button>
    </div>
    <p id="yedek-durum" class="small muted" role="status"></p>
  </div>
  <details class="panel" id="ayar-gelismis"${D.uyarilar.length ? ' open' : ''}>
    <summary style="cursor:pointer;font-weight:650;font-size:1.05rem;padding:4px 0">Gelişmiş ayarlar${D.uyarilar.length ? ` (${D.uyarilar.length} uyarı)` : ''}</summary>
    <div style="margin-top:12px">
      <h2>Tempo ve sıralama</h2>
      <label class="ayar"><span>Hedef hatırlama oranı<br><span class="small muted">Önerilen değer %90’dır.</span></span>
        <select id="hd">${[0.85, 0.88, 0.9, 0.92, 0.95].map(x => `<option value="${x}" ${x === a.hedef ? 'selected' : ''}>%${Math.round(x * 100)}</option>`).join('')}</select></label>
      <div class="ayar"><span>Kişisel FSRS ağırlıkları<br><span class="small muted" id="fsrs-kisisel-yazi">${a.fsrsW ? 'Kendi kayıtlarından hesaplanan ağırlıklar kullanılıyor.' : '1.000 çok günlü tekrardan sonra kişisel ayar yapılabilir.'}</span></span>
        <span class="row"><button class="btn small" id="fsrs-hesapla" type="button">Kayıtlarıma göre hesapla</button>${a.fsrsW ? '<button class="btn small" id="fsrs-sifirla" type="button">Varsayılana dön</button>' : ''}</span></div>
      <label class="ayar"><span>Yeni kart sırası<br><span class="small muted">Aktif ünitelerden hangi sırayla kart seçileceğini belirler.</span></span>
        <select id="ys"><option value="kural-once" ${a.yeniSira === 'kural-once' ? 'selected' : ''}>Önce kural, sonra kalıp ve kelime</option><option value="sirali" ${a.yeniSira === 'sirali' ? 'selected' : ''}>Ünite sırasıyla</option><option value="karisik" ${a.yeniSira === 'karisik' ? 'selected' : ''}>Karışık</option></select></label>
      <h2 style="margin-top:16px">Çalışma davranışı</h2>
      <label class="ayar"><span>Dikte kartları<br><span class="small muted">Kalıp cümlelerini dinleyip yazma kartlarını açar ve sayfayı yeniler.</span></span>
        <input type="checkbox" id="dk" ${a.dikte === true ? 'checked' : ''}></label>
      <label class="ayar"><span>Anlam kartlarında önce dinle<br><span class="small muted">Almanca anlam kartlarında yazı gizli başlar ve cümle seslendirilir.</span></span>
        <input type="checkbox" id="od" ${a.onceDinle !== false ? 'checked' : ''}></label>
      <label class="ayar"><span>Yeni kelimeyi önce göster<br><span class="small muted">Yeni kelime ve kalıp önce tanıtılıp bir kez yazılır.</span></span>
        <input type="checkbox" id="og" ${a.onceGoster !== false ? 'checked' : ''}></label>
      <label class="ayar"><span>Kelimelerde çift aşamalı yol<br><span class="small muted">Yeni kelimeler önce anlama, sonra üretim olarak gelir.</span></span>
        <input type="checkbox" id="ca" ${a.ciftAsama ? 'checked' : ''}></label>
      <label class="ayar"><span>Kuralda pekiştirme turu</span>
        <input type="checkbox" id="kt" ${a.kuralTur !== false ? 'checked' : ''}></label>
      <label class="ayar"><span>Kişisel günlük program<br><span class="small muted">Süre seçimi ve haftalık raporu etkinleştirir.</span></span>
        <input type="checkbox" id="kp" ${a.kisiselProgram !== false ? 'checked' : ''}></label>
      <label class="ayar"><span>Tekrar birikince yeni kartı azalt</span>
        <input type="checkbox" id="yk" ${a.yukKoruma !== false ? 'checked' : ''}></label>
      <label class="ayar"><span>Ek alıştırma adımları<br><span class="small muted">Bugün planına kısa bağlam ve ayırt etme alıştırmaları ekler.</span></span>
        <input type="checkbox" id="ya" ${a.yontemAdimlari !== false ? 'checked' : ''}></label>
      <label class="ayar"><span>Hıza göre puan önerisi<br><span class="small muted">Doğru ve yardımsız cevapta hıza göre puan önerir.</span></span>
        <input type="checkbox" id="ho" ${a.hizOnerisi !== false ? 'checked' : ''}></label>
      ${globalThis.yzMotoru ? `<label class="ayar"><span>İsteğe bağlı yapay zekâ<br><span class="small muted" id="yz-durum-yazi">Yapay zekâ kapalı; tüm özellikler yerel çalışır.</span></span>
        <input type="checkbox" id="yz-etkin" ${globalThis.yzMotoru.etkinMi?.() ? 'checked' : ''}></label>` : ''}
      ${globalThis.sesMotoru ? globalThis.sesMotoru.ayarPaneliHtml() : ''}
      <h2 style="margin-top:16px">İçerik kontrolü</h2>
      ${D.uyarilar.length ? `<div class="uyari">${D.uyarilar.map(esc).join('\n')}</div>` : '<p class="small muted">Sorun yok.</p>'}
    </div>
  </details>`;
  $('#yl').onchange = e => { a.yeniLimit = Math.max(0, parseInt(e.target.value, 10) || 0); ayarKaydet(); };
  $('#yl').oninput = e => { $('#yl-uyari').hidden = !(Number(e.target.value) > 40); };
  $('#hd').onchange = e => { a.hedef = parseFloat(e.target.value); ayarKaydet(); durumuKur(); };
  $('#ys').onchange = e => { a.yeniSira = e.target.value; ayarKaydet(); };
  $('#so').onchange = e => { a.sesOto = e.target.checked; ayarKaydet(); };
  $('#od').onchange = e => { a.onceDinle = e.target.checked; ayarKaydet(); };
  $('#kg').onchange = e => { a.konusmaGorevi = e.target.checked; ayarKaydet(); };
  $('#og').onchange = e => { a.onceGoster = e.target.checked; ayarKaydet(); };
  $('#ca').onchange = e => { a.ciftAsama = e.target.checked; ayarKaydet(); };
  $('#kt').onchange = e => { a.kuralTur = e.target.checked; ayarKaydet(); };
  $('#kp').onchange = e => { a.kisiselProgram = e.target.checked; ayarKaydet(); };
  $('#yk').onchange = e => { a.yukKoruma = e.target.checked; ayarKaydet(); };
  $('#ya').onchange = e => { a.yontemAdimlari = e.target.checked; ayarKaydet(); };
  $('#ho').onchange = e => { a.hizOnerisi = e.target.checked; ayarKaydet(); };
  $('#fsrs-hesapla')?.addEventListener('click', () => {
    const yazi = $('#fsrs-kisisel-yazi');
    const YMf = globalThis.yontemMotoru;
    if (!YMf?.fsrsOptimizeEtAsenkron) return;
    const dugme = $('#fsrs-hesapla');
    if (dugme.disabled) return;
    dugme.disabled = true;
    yazi.textContent = 'Hesaplanıyor…';
    YMf.fsrsOptimizeEtAsenkron(
      { kayitlar: D.kayitlar, w: VARSAYILAN_W, gunNoFn: t => gunNo(t), kartVarMi: id => D.kartlar.has(id) },
      ({ adim, toplam }) => { yazi.textContent = `Hesaplanıyor… (${adim}/${toplam})`; },
    ).then(r => {
      dugme.disabled = false;
      if (!r.ok) { yazi.textContent = r.neden; return; }
      const fark = r.testOnce !== null ? ` (görülmemiş kayıtlarda kayıp ${r.testOnce.toFixed(3)} → ${r.testSonra.toFixed(3)}, ${r.gozlem} gözlem)` : '';
      if (!r.iyilesti) { yazi.textContent = r.neden + fark; return; }
      if (typeof window.confirm === 'function' && !window.confirm(`${r.neden}${fark}\n\nKişisel ağırlıklar uygulansın mı? Tüm aralıklar yeniden hesaplanır.`)) {
        yazi.textContent = 'Kişisel ağırlıklar uygulanmadı.' + fark;
        return;
      }
      a.fsrsW = r.w;
      ayarKaydet();
      durumuKur();
      toast('Kişisel FSRS ağırlıkları uygulandı');
      ayarEkran();
    }).catch(() => { dugme.disabled = false; yazi.textContent = 'Hesaplama tamamlanamadı.'; });
  });
  $('#fsrs-sifirla')?.addEventListener('click', () => {
    // Silmek yerine açık null yazılır: senkron birleştirme null'ı daha yeni değer olarak taşır,
    // böylece başka cihazdaki eski kişisel ağırlıklar sıfırlamayı geri getirmez.
    a.fsrsW = null;
    ayarKaydet();
    durumuKur();
    toast('Varsayılan FSRS ağırlıklarına dönüldü');
    ayarEkran();
  });
  const yzDurumGuncelle = async zorla => {
    const el = $('#yz-durum-yazi');
    if (!el || !globalThis.yzMotoru) return;
    if (!globalThis.yzMotoru.etkinMi()) {
      el.textContent = 'Yapay zekâ kapalı (varsayılan); tüm pratik ve raporlar yerel çalışır.';
      return;
    }
    el.textContent = 'Sunucu yapay zekâ durumu kontrol ediliyor…';
    const d = await globalThis.yzMotoru.durumGetir({ zorla: !!zorla });
    el.textContent = d.yapilandirildi
      ? `Hazır (${d.saglayici} · ${d.model}). Otomatik FSRS puanı veya kalıcı kart üretmez.`
      : (d.neden || 'Sunucuda yapılandırılmadı; yerel mod kullanılır.');
  };
  if ($('#yz-etkin') && globalThis.yzMotoru) {
    yzDurumGuncelle(false);
    $('#yz-etkin').onchange = e => {
      globalThis.yzMotoru.etkinAyarla(e.target.checked);
      yzDurumGuncelle(e.target.checked);
    };
  }
  if ($('#gm') && globalThis.calismaYardim) $('#gm').onchange = e => globalThis.calismaYardim.girisModuYaz(e.target.value);
  if ($('#ayar-tema')) $('#ayar-tema').onchange = e => {
    const v = e.target.value;
    try {
      if (v === 'light' || v === 'dark') localStorage.setItem(TEMA_ANAHTAR, v);
      else localStorage.removeItem(TEMA_ANAHTAR);
    } catch {}
    temaUygula(v === 'light' || v === 'dark' ? v : null);
  };
  $('#dk').onchange = async e => { a.dikte = e.target.checked; ayarKaydet(); if (await ayarYazimi) location.reload(); };
  yedekIslemleriniBagla();
  globalThis.sesMotoru?.ayarPaneliBagla?.(ayarEkran);
  globalThis.senkron?.ayarPaneliBagla?.(ayarEkran);
  globalThis.kocMotoru?.ayarPaneliBagla(ayarEkran);
}

function yedekIslemleriniBagla() {
  const durum = $('#yedek-durum'), sec = $('#yedek-sec'), indir = $('#yedek-indir');
  const dosya = $('#yedek-dosya'), onizleme = $('#yedek-onizleme'), yukle = $('#yedek-yukle');
  let yedek;
  const mesgul = durum => { sec.disabled = indir.disabled = yukle.disabled = durum; };
  const gonderimleriBekle = async () => {
    await kaydet();
    if (bekleyen.size || iptaller.size) throw new Error('Bekleyen kayıtlar veya geri almalar var. Sunucuyu kontrol edip yeniden dene.');
  };
  sec.onclick = () => dosya.click();
  indir.onclick = async () => {
    mesgul(true);
    durum.textContent = 'Yedek hazırlanıyor…';
    try {
      await gonderimleriBekle();
      if (!await ayarYazimi) throw new Error('Son ayarlar kaydedilemedi. Ayarları tekrar kaydedip yeniden dene.');
      const veri = await api('/api/yedek');
      const yerelDepo = typeof localStorage !== 'undefined' ? localStorage : null;
      const yerelDurum = globalThis.beceriMotoru?.yerelDurumOku?.(yerelDepo) || null;
      const b2Veri = globalThis.b2Performans?.yedekVerisiAl?.(yerelDepo) || null;
      let hikayeDefteri = null;
      try {
        const hamHik = yerelDepo?.getItem?.('hikaye-defteri-v1');
        if (hamHik) {
          const parsedHik = JSON.parse(hamHik);
          if (parsedHik && typeof parsedHik === 'object') hikayeDefteri = parsedHik;
        }
      } catch {}
      if (yerelDurum || b2Veri?.kayitlar?.length || hikayeDefteri) {
        veri.yerelEkler = { surum: 1, yerelDurum, b2Performans: b2Veri, ...(hikayeDefteri ? { hikayeDefteri } : {}) };
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'almanca-yedek-' + new Date().toISOString().slice(0, 10) + '.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const b2Notu = b2Veri?.kayitlar?.length ? ` · ${b2Veri.kayitlar.length} B2 denemesi` : '';
      const hikNotu = hikayeDefteri ? ' · hikâye defteri' : '';
      durum.textContent = `Yedek hazır: ${veri.tekrarlar.length} tekrar ve ayarlar${b2Notu}${hikNotu}.`;
    } catch (e) {
      durum.textContent = `Yedek alınamadı. ${e.message}`;
    } finally { mesgul(false); }
  };
  dosya.onchange = async () => {
    const secilen = dosya.files[0];
    dosya.value = '';
    if (!secilen) return;
    yedek = undefined;
    onizleme.hidden = true;
    mesgul(true);
    durum.textContent = 'Yedek kontrol ediliyor…';
    try {
      let veri;
      try { veri = JSON.parse((await secilen.text()).replace(/^\uFEFF/, '')); }
      catch { throw new Error('Almanca FSRS yedek dosyasını seç.'); }
      await gonderimleriBekle();
      const { toplam, yeni } = await api('/api/yedek', { yedek: veri, onizleme: true });
      const b2Adet = veri?.yerelEkler?.b2Performans?.kayitlar?.length || 0;
      const b2Ozet = b2Adet ? ` Ayrıca ${b2Adet} B2 deneme kaydı birleştirilecek.` : '';
      const hikOzet = veri?.yerelEkler?.hikayeDefteri ? ' Hikâye defteri de birleştirilecek.' : '';
      $('#yedek-ozet', onizleme).textContent = `Yedekte ${toplam} tekrar var. ${yeni} yeni kayıt eklenecek.${b2Ozet}${hikOzet} Mevcut kayıtların korunur.`;
      $('#yedek-ayarlar', onizleme).checked = false;
      yedek = veri;
      onizleme.hidden = false;
      durum.textContent = '';
    } catch (e) {
      durum.textContent = `Yedek açılamadı. ${e.message}`;
    } finally { mesgul(false); }
  };
  yukle.onclick = async () => {
    if (!yedek) return;
    const ayarlariAl = $('#yedek-ayarlar', onizleme).checked;
    mesgul(true);
    durum.textContent = 'Kayıtlar birleştiriliyor…';
    try {
      await gonderimleriBekle();
      await ayarYazimi;
      const sonuc = await api('/api/yedek', { yedek, ayarlariAl });
      const yerelDepo = typeof localStorage !== 'undefined' ? localStorage : null;
      let ekMesaj = '';
      if (yedek.yerelEkler?.yerelDurum && globalThis.beceriMotoru?.yerelDurumGeriYukle) {
        globalThis.beceriMotoru.yerelDurumGeriYukle(yedek.yerelEkler.yerelDurum, yerelDepo);
      }
      if (yedek.yerelEkler?.b2Performans && globalThis.b2Performans?.yedekBirlestir) {
        const b2Sonuc = globalThis.b2Performans.yedekBirlestir(yedek.yerelEkler.b2Performans, yerelDepo);
        if (b2Sonuc.eklenen > 0) ekMesaj = ` ${b2Sonuc.eklenen} B2 deneme kaydı eklendi.`;
      }
      if (yedek.yerelEkler?.hikayeDefteri && yerelDepo) {
        try {
          const gelen = yedek.yerelEkler.hikayeDefteri;
          const mevcutHam = yerelDepo.getItem('hikaye-defteri-v1');
          const mevcut = mevcutHam ? JSON.parse(mevcutHam) : null;
          let birlesik = gelen;
          if (Array.isArray(mevcut) && Array.isArray(gelen)) {
            const seen = new Set(mevcut.map(x => JSON.stringify(x)));
            birlesik = [...mevcut, ...gelen.filter(x => !seen.has(JSON.stringify(x)))];
          } else if (mevcut && typeof mevcut === 'object' && !Array.isArray(mevcut) && typeof gelen === 'object' && !Array.isArray(gelen)) {
            birlesik = { ...gelen, ...mevcut };
            if (Array.isArray(mevcut.kayitlar) && Array.isArray(gelen.kayitlar)) {
              const seen = new Set(mevcut.kayitlar.map(x => JSON.stringify(x)));
              birlesik.kayitlar = [...mevcut.kayitlar, ...gelen.kayitlar.filter(x => !seen.has(JSON.stringify(x)))];
            }
          }
          yerelDepo.setItem('hikaye-defteri-v1', JSON.stringify(birlesik));
          ekMesaj += ' Hikâye defteri birleştirildi.';
        } catch {}
      }
      yedek = undefined;
      onizleme.hidden = true;
      const mesaj = `${sonuc.yeni} yeni tekrar eklendi.${ekMesaj}${ayarlariAl ? ' Yedekteki ayarlar uygulandı.' : ''}`;
      try {
        const [kayitlar, ayarlar] = await Promise.all([api('/api/tekrarlar'), api('/api/ayarlar')]);
        if (ayarlariAl) D.ayar = { ...VARSAYILAN_AYAR, ...ayarlar, yildizKelime: Array.isArray(ayarlar?.yildizKelime) ? [...ayarlar.yildizKelime] : [] };
        kayitlariYukle(kayitlar);
        if ($('#yedek-durum') === durum) {
          ayarEkran();
          $('#yedek-durum').textContent = mesaj;
        } else if (D.ekran === 'ana') anaEkran();
      } catch {
        durum.textContent = mesaj + ' Güncel durumu görmek için sayfayı yenile.';
        if (!durum.isConnected) toast(durum.textContent);
      }
    } catch (e) {
      durum.textContent = `Yedek birleştirilemedi. ${e.message}`;
    } finally { mesgul(false); }
  };
}

