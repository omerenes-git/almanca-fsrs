// İsteğe bağlı ve varsayılan kapalı yapay zekâ istemci katmanı (FSRS ve kalıcı kartlardan yalıtılı).
(() => {
  const ETKIN_ANAHTAR = 'almanca-yz-etkin';
  const SEVIYE_SIRA = { A1: 1, A2: 2, B1: 3, B2: 4 };
  const DURAK_SOZCUKLER = new Set(['ve', 'ile', 'icin', 'de', 'da', 'bir', 'en', 'mi', 'mu', 'mit', 'und', 'der', 'die', 'das', 'ein', 'eine', 'im', 'in', 'zu']);
  const KONTROL_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/;
  const TEHLIKELI_RE = /(?:<|>|javascript:|vbscript:|data:text\/html|onerror\s*=|onload\s*=|onclick\s*=)/i;

  function depoOku(anahtar) {
    try { return typeof localStorage !== 'undefined' ? localStorage.getItem(anahtar) : null; }
    catch { return null; }
  }

  function depoYaz(anahtar, deger) {
    try {
      if (typeof localStorage === 'undefined') return;
      if (deger === null || deger === undefined) localStorage.removeItem(anahtar);
      else localStorage.setItem(anahtar, String(deger));
    } catch {}
  }

  function etkinMi() {
    return depoOku(ETKIN_ANAHTAR) === '1';
  }

  function etkinAyarla(acik) {
    depoYaz(ETKIN_ANAHTAR, acik ? '1' : null);
    return etkinMi();
  }

  function guvenliMetinMi(s) {
    if (typeof s !== 'string') return false;
    if (KONTROL_RE.test(s.replace(/[\n\t]/g, ' '))) return false;
    return !TEHLIKELI_RE.test(s);
  }

  function tumMetinlerGuvenliMi(deger) {
    if (typeof deger === 'string') return guvenliMetinMi(deger);
    if (Array.isArray(deger)) return deger.every(tumMetinlerGuvenliMi);
    if (deger && typeof deger === 'object') {
      return Object.entries(deger).every(([k, v]) => guvenliMetinMi(k) && tumMetinlerGuvenliMi(v));
    }
    return typeof deger === 'number' || typeof deger === 'boolean' || deger === null;
  }

  function trNorm(metin) {
    return String(metin || '')
      .toLowerCase()
      .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 's')
      .replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c');
  }

  function yapiBelirtecleri(metin) {
    const eslesmeler = trNorm(metin).match(/[a-z0-9]+/g) || [];
    return new Set(eslesmeler.filter(p => p.length >= 3 && !DURAK_SOZCUKLER.has(p)));
  }

  function hedefYapiUyumluMu(istenen, gelen) {
    if (!istenen) return true;
    if (typeof gelen !== 'string' || !gelen.trim()) return false;
    const iset = yapiBelirtecleri(istenen);
    const gset = yapiBelirtecleri(gelen);
    if (!iset.size) return trNorm(gelen).includes(trNorm(istenen));
    for (const t of iset) if (gset.has(t)) return true;
    return false;
  }

  function ciktiDogrula(tur, ham, istekYuk) {
    if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return null;
    if (!tumMetinlerGuvenliMi(ham)) return null;
    const istenenSeviye = String(istekYuk?.seviye || 'A1').toUpperCase();
    const gelenSeviye = String(ham.seviye || '').trim().toUpperCase();
    if (!SEVIYE_SIRA[gelenSeviye] || !SEVIYE_SIRA[istenenSeviye]) return null;
    if (SEVIYE_SIRA[gelenSeviye] > SEVIYE_SIRA[istenenSeviye]) return null;
    const istenenYapi = String(istekYuk?.hedefYapi || '').trim();

    if (tur === 'hata_aciklama') {
      const hedefYapi = String(ham.hedefYapi || '').trim();
      const aciklama = String(ham.aciklama || '').trim();
      const ipucu = String(ham.ipucu || '').trim();
      if (!hedefYapi || hedefYapi.length > 120 || !hedefYapiUyumluMu(istenenYapi, hedefYapi)) return null;
      if (aciklama.length < 10 || aciklama.length > 500 || ipucu.length > 240) return null;
      return { seviye: gelenSeviye, hedefYapi, aciklama, ipucu, kesinTaniDegil: true, fsrsEtki: false };
    }

    if (tur === 'ek_alistirma') {
      const hedefYapi = String(ham.hedefYapi || '').trim();
      if (!hedefYapi || hedefYapi.length > 120 || !hedefYapiUyumluMu(istenenYapi, hedefYapi)) return null;
      if (!Array.isArray(ham.alistirmalar) || ham.alistirmalar.length < 1 || ham.alistirmalar.length > 3) return null;
      const alistirmalar = [];
      for (const m of ham.alistirmalar) {
        if (!m || typeof m !== 'object') return null;
        const soru = String(m.soru || '').trim();
        const beklenen = String(m.beklenen || '').trim();
        const ipucu = String(m.ipucu || '').trim();
        if (soru.length < 3 || soru.length > 240 || beklenen.length < 1 || beklenen.length > 240 || ipucu.length > 200) return null;
        alistirmalar.push({ soru, beklenen, ipucu });
      }
      return {
        seviye: gelenSeviye,
        hedefYapi,
        alistirmalar,
        geciciPratik: true,
        kaliciKartDegil: true,
        fsrsEtki: false,
      };
    }

    if (tur === 'haftalik_geri_bildirim') {
      const ozet = String(ham.ozet || '').trim();
      const odakOnerisi = String(ham.odakOnerisi || '').trim();
      if (ozet.length < 10 || ozet.length > 500 || odakOnerisi.length < 5 || odakOnerisi.length > 300) return null;
      return { seviye: gelenSeviye, ozet, odakOnerisi, fsrsEtki: false };
    }

    if (tur === 'durum_geri_bildirim') {
      const geriBildirim = String(ham.geriBildirim || '').trim();
      const duzeltilmis = String(ham.duzeltilmis || '').trim();
      const dahaDogal = String(ham.dahaDogal || '').trim();
      if (geriBildirim.length < 10 || geriBildirim.length > 500 || duzeltilmis.length > 600 || dahaDogal.length > 600) return null;
      return { seviye: gelenSeviye, geriBildirim, duzeltilmis, dahaDogal, kesinTaniDegil: true, fsrsEtki: false };
    }

    return null;
  }

  function asgariYukHazirla(tur, yuk) {
    const temel = {
      tur,
      seviye: SEVIYE_SIRA[String(yuk?.seviye || 'A1').toUpperCase()] ? String(yuk.seviye).toUpperCase() : 'A1',
      konuId: String(yuk?.konuId || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 64),
      konuAd: String(yuk?.konuAd || '').slice(0, 120),
      hedefYapi: String(yuk?.hedefYapi || '').slice(0, 120),
    };
    if (tur === 'haftalik_geri_bildirim') {
      const oz = yuk?.donemOzet && typeof yuk.donemOzet === 'object' ? yuk.donemOzet : {};
      temel.donemOzet = {
        son7Yuzde: typeof oz.son7Yuzde === 'number' ? oz.son7Yuzde : null,
        onceki7Yuzde: typeof oz.onceki7Yuzde === 'number' ? oz.onceki7Yuzde : null,
        son7Ornek: typeof oz.son7Ornek === 'number' ? oz.son7Ornek : 0,
        onceki7Ornek: typeof oz.onceki7Ornek === 'number' ? oz.onceki7Ornek : 0,
        gelisimDurum: String(oz.gelisimDurum || '').slice(0, 120),
        oncelikBaslik: String(oz.oncelikBaslik || '').slice(0, 120),
        oncelikKonuId: String(oz.oncelikKonuId || '').slice(0, 64),
      };
    } else if (tur === 'durum_geri_bildirim') {
      temel.senaryo = String(yuk?.senaryo || '').slice(0, 300);
      temel.metin = String(yuk?.metin || '').slice(0, 600);
    } else {
      temel.soru = String(yuk?.soru || '').slice(0, 240);
      temel.girdi = String(yuk?.girdi || '').slice(0, 200);
      temel.beklenen = String(yuk?.beklenen || '').slice(0, 240);
    }
    return temel;
  }

  async function durumGetir(secenek) {
    if (globalThis.senkron?.pwaModu?.()) {
      return {
        yapilandirildi: false,
        saglayici: 'yok',
        model: '',
        yerelYedek: true,
        neden: 'Statik PWA sürümünde güvenli yapay zekâ sunucusu yok; yerel mod kullanılır.',
      };
    }
    if (!etkinMi() && !secenek?.zorla) {
      return {
        yapilandirildi: false,
        saglayici: 'kapali',
        model: '',
        yerelYedek: true,
        neden: 'Yapay zekâ kapalı (varsayılan); yerel mod kullanılır.',
      };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return {
        yapilandirildi: false,
        saglayici: 'yok',
        model: '',
        yerelYedek: true,
        neden: 'Çevrimdışı durumda yerel mod kullanılır.',
      };
    }
    if (typeof fetch !== 'function') {
      return { yapilandirildi: false, saglayici: 'yok', model: '', yerelYedek: true, neden: 'Ağ istemcisi yok; yerel mod kullanılır.' };
    }
    const denetleyici = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const zamanlayici = denetleyici ? setTimeout(() => denetleyici.abort(), 5000) : null;
    try {
      const r = await fetch('./api/yz/durum', {
        cache: 'no-store',
        signal: denetleyici ? denetleyici.signal : undefined,
      });
      if (!r.ok) throw new Error('durum_hatasi');
      const d = await r.json();
      return {
        yapilandirildi: !!d.yapilandirildi,
        saglayici: String(d.saglayici || 'yok'),
        model: String(d.model || ''),
        yerelYedek: true,
        neden: String(d.neden || ''),
      };
    } catch {
      return {
        yapilandirildi: false,
        saglayici: 'yok',
        model: '',
        yerelYedek: true,
        neden: 'Sunucu yapay zekâ durumuna ulaşılamadı; yerel mod kullanılır.',
      };
    } finally {
      if (zamanlayici) clearTimeout(zamanlayici);
    }
  }

  async function istekYap(tur, yuk, yerelYedekFn, secenek) {
    const yerelDon = (kod, neden) => ({
      ok: true,
      kaynak: 'yerel',
      tur,
      kod,
      neden,
      veri: typeof yerelYedekFn === 'function' ? yerelYedekFn() : null,
      fsrsEtki: false,
      kaliciKartDegil: true,
      kesinTaniDegil: true,
    });

    if (!etkinMi()) return yerelDon('kapali', 'Yapay zekâ kapalı; yerel mod kullanıldı.');
    if (globalThis.senkron?.pwaModu?.()) return yerelDon('pwa_yerel', 'Statik PWA sürümünde yerel mod kullanılır.');
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return yerelDon('cevrimdisi', 'Çevrimdışı durumda yerel mod kullanıldı.');
    }
    if (typeof fetch !== 'function') return yerelDon('ag_yok', 'Ağ istemcisi yok; yerel mod kullanıldı.');

    const temizYuk = asgariYukHazirla(tur, yuk);
    const sureMs = Math.max(50, Math.min(12000, Number(secenek?.zamanAsimiMs) || 12000));
    const denetleyici = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const zamanlayici = denetleyici ? setTimeout(() => denetleyici.abort(), sureMs) : null;

    try {
      const r = await fetch('./api/yz/istek', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(temizYuk),
        signal: denetleyici ? denetleyici.signal : undefined,
      });
      if (!r.ok) return yerelDon('servis_hatasi', 'Sunucu yapay zekâ yanıtı vermedi; yerel mod kullanıldı.');
      const yanit = await r.json();
      if (!yanit || yanit.ok !== true) {
        return yerelDon(yanit?.kod || 'yerel', yanit?.neden || 'Yerel mod kullanıldı.');
      }
      const dogrulanmis = ciktiDogrula(tur, yanit.veri, temizYuk);
      if (!dogrulanmis) {
        return yerelDon('gecersiz_cikti', 'Yapay zekâ yanıtı istemci doğrulamasından geçemedi; yerel mod kullanıldı.');
      }
      return {
        ok: true,
        kaynak: 'yz',
        tur,
        veri: dogrulanmis,
        fsrsEtki: false,
        kaliciKartDegil: true,
        kesinTaniDegil: true,
      };
    } catch (err) {
      const zamanAsimi = err && err.name === 'AbortError';
      return yerelDon(
        zamanAsimi ? 'zaman_asimi' : 'ag_hatasi',
        zamanAsimi ? 'Yapay zekâ isteği zaman aşımına uğradı; yerel mod kullanıldı.' : 'Bağlantı kesildi; yerel mod kullanıldı.'
      );
    } finally {
      if (zamanlayici) clearTimeout(zamanlayici);
    }
  }

  globalThis.yzMotoru = {
    etkinMi,
    etkinAyarla,
    durumGetir,
    istekYap,
    ciktiDogrula,
    guvenliMetinMi,
  };
})();
