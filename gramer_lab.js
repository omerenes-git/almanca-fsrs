'use strict';
/* İnteraktif B1–B2 ve karşılaştırmalı A1–A2 Gramer Laboratuvarları.
   animasyon.js boyut sınırından bağımsız tutulur; lazy JSON yükler. */
globalThis.gramerLab = (() => {
  let katalog = null;
  let yuklemePromise = null;

  function kacis(s) {
    if (typeof globalThis.esc === 'function') return globalThis.esc(s);
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function veriYukle(veri) {
    const kaynak = veri?.laboratuvarlar && typeof veri.laboratuvarlar === 'object' ? veri.laboratuvarlar : {};
    katalog = kaynak;
    return Object.keys(katalog).length;
  }

  async function hazirla() {
    if (katalog) return Object.keys(katalog).length;
    if (yuklemePromise) return yuklemePromise;
    if (typeof fetch !== 'function') return 0;
    yuklemePromise = (async () => {
      try {
        const r = await fetch('./gramer-lab.json', { cache: 'no-store' });
        if (!r?.ok) return 0;
        const j = await r.json();
        return veriYukle(j);
      } catch {
        return 0;
      } finally {
        yuklemePromise = null;
      }
    })();
    return yuklemePromise;
  }

  function uniteIcinVar(uniteId) {
    return Boolean(katalog && uniteId && katalog[uniteId]);
  }

  function uniteIcinAl(uniteId) {
    return (katalog && uniteId && katalog[uniteId]) || null;
  }

  function tumIdler() {
    return katalog ? Object.keys(katalog) : [];
  }

  function sesSvg() {
    return globalThis.SES_SVG || '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>';
  }

  function svgSemaHtml(sema) {
    if (!sema?.kutular?.length) return '';
    const renkHarita = { der: 'var(--art-der, #2563eb)', die: 'var(--art-die, #dc2626)', das: 'var(--art-das, #059669)' };
    return `<div class="gl-sema-baslik small muted">${kacis(sema.baslik || '')}</div>
      <div class="gl-sema-izgara" role="list">
        ${sema.kutular.map(k => `<div class="gl-sema-kutu" role="listitem" style="--gl-renk:${renkHarita[k.renk] || 'var(--acc)'}">
          <div class="gl-sema-etiket">${kacis(k.etiket)}</div>
          <div class="small muted">${kacis(k.kural)}</div>
          <div class="gl-sema-ornek" lang="de">${kacis(k.ornek)}</div>
        </div>`).join('')}
      </div>`;
  }

  function html(uniteId) {
    const lab = uniteIcinAl(uniteId);
    if (!lab) return '';
    const secenekler = lab.donusturucu?.secenekler || [];
    const ilk = secenekler[0] || { cumle: '', not: '' };
    const tuzaklar = lab.tuzaklar || [];
    return `<section class="gl-panel" id="gramer-lab-${kacis(uniteId)}" data-gl-unite="${kacis(uniteId)}">
      <div class="row spread" style="margin-bottom:8px">
        <div>
          <span class="chip">${kacis(lab.seviye)} İnteraktif Laboratuvar</span>
          <h3 style="margin:4px 0 2px">${kacis(lab.baslik)}</h3>
          <p class="small muted" style="margin:0">${kacis(lab.ozet)}</p>
        </div>
      </div>
      <div class="gl-sekmeler" role="tablist" aria-label="Gramer laboratuvarı sekmeleri">
        <button type="button" class="btn small gl-sekme on" role="tab" aria-selected="true" data-gl-sekme="sema">Görsel Şema</button>
        <button type="button" class="btn small gl-sekme" role="tab" aria-selected="false" data-gl-sekme="donus">Canlı Dönüştürücü</button>
        <button type="button" class="btn small gl-sekme" role="tab" aria-selected="false" data-gl-sekme="tuzak">Tuzak Testi (${tuzaklar.length})</button>
      </div>
      <div class="gl-icerik" data-gl-panel="sema" role="tabpanel">
        ${svgSemaHtml(lab.sema)}
      </div>
      <div class="gl-icerik" data-gl-panel="donus" role="tabpanel" hidden>
        <p class="small muted" style="margin:0 0 8px">${kacis(lab.donusturucu?.baslik || 'Bir seçenek seç ve cümledeki değişimi incele:')}</p>
        <div class="gl-secenekler">
          ${secenekler.map((s, i) => `<button type="button" class="btn small${i === 0 ? ' primary' : ''}" data-gl-sec="${i}">${kacis(s.etiket)}</button>`).join('')}
        </div>
        <div class="gl-cikti">
          <div class="row spread">
            <b class="gl-cumle" lang="de" data-gl-cumle>${kacis(ilk.cumle)}</b>
            <button type="button" class="ses simge" data-gl-ses aria-label="Örneği dinle" title="Dinle">${sesSvg()}</button>
          </div>
          <p class="small muted" style="margin:6px 0 0" data-gl-not>${kacis(ilk.not)}</p>
        </div>
      </div>
      <div class="gl-icerik" data-gl-panel="tuzak" role="tabpanel" hidden>
        <div class="gl-tuzaklar">
          ${tuzaklar.map((t, ti) => `<div class="gl-tuzak-kart" data-gl-tuzak="${ti}">
            <div class="gl-tuzak-soru" lang="de">${ti + 1}. ${kacis(t.soru)}</div>
            <div class="row" style="margin-top:6px">
              ${(t.secenekler || []).map((s, si) => `<button type="button" class="btn small" data-gl-cevap="${ti}:${si}" lang="de">${kacis(s)}</button>`).join('')}
            </div>
            <p class="small gl-tuzak-don" data-gl-don="${ti}" role="status" hidden></p>
          </div>`).join('')}
        </div>
      </div>
    </section>`;
  }

  function bagla(kokEl) {
    if (!kokEl) return;
    const panel = kokEl.querySelector?.('[data-gl-unite]') || (kokEl.dataset?.glUnite ? kokEl : null);
    if (!panel) return;
    const lab = uniteIcinAl(panel.dataset.glUnite);
    if (!lab) return;

    const sekmeler = panel.querySelectorAll('[data-gl-sekme]');
    const paneller = panel.querySelectorAll('[data-gl-panel]');
    sekmeler.forEach(btn => {
      btn.addEventListener('click', () => {
        const hedef = btn.dataset.glSekme;
        sekmeler.forEach(b => {
          const aktif = b.dataset.glSekme === hedef;
          b.classList.toggle('on', aktif);
          b.setAttribute('aria-selected', aktif ? 'true' : 'false');
        });
        paneller.forEach(p => { p.hidden = p.dataset.glPanel !== hedef; });
      });
    });

    const secBtns = panel.querySelectorAll('[data-gl-sec]');
    const cumleEl = panel.querySelector('[data-gl-cumle]');
    const notEl = panel.querySelector('[data-gl-not]');
    let aktifCumle = lab.donusturucu?.secenekler?.[0]?.cumle || '';
    secBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.glSec);
        const sec = lab.donusturucu?.secenekler?.[idx];
        if (!sec) return;
        aktifCumle = sec.cumle;
        secBtns.forEach(b => b.classList.toggle('primary', b === btn));
        if (cumleEl) cumleEl.textContent = sec.cumle;
        if (notEl) notEl.textContent = sec.not;
        if (typeof globalThis.seslendir === 'function' && !globalThis.sessizModMu?.()) {
          globalThis.seslendir(sec.cumle, 0.95);
        }
      });
    });

    panel.querySelector('[data-gl-ses]')?.addEventListener('click', () => {
      if (aktifCumle && typeof globalThis.seslendir === 'function') globalThis.seslendir(aktifCumle, 0.95);
    });

    panel.querySelectorAll('[data-gl-cevap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const [ti, si] = btn.dataset.glCevap.split(':').map(Number);
        const tuzak = lab.tuzaklar?.[ti];
        if (!tuzak) return;
        const dogruMu = si === tuzak.dogru;
        const donEl = panel.querySelector(`[data-gl-don="${ti}"]`);
        panel.querySelectorAll(`[data-gl-cevap^="${ti}:"]`).forEach(b => {
          const idx = Number(b.dataset.glCevap.split(':')[1]);
          b.classList.remove('gl-dogru', 'gl-yanlis');
          if (idx === tuzak.dogru) b.classList.add('gl-dogru');
          else if (idx === si && !dogruMu) b.classList.add('gl-yanlis');
        });
        if (donEl) {
          donEl.hidden = false;
          donEl.textContent = (dogruMu ? 'Doğru! ' : 'Yanlış — ') + (tuzak.aciklama || '');
          donEl.className = `small gl-tuzak-don ${dogruMu ? 'ok' : 'bad'}`;
        }
      });
    });
  }

  return { veriYukle, hazirla, uniteIcinVar, uniteIcinAl, tumIdler, html, bagla };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.gramerLab;
}
