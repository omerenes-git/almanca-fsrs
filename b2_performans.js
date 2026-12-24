/* Goethe B2 Dört Modüllü Deneme Defteri ve Performans Takibi (çevrimdışı, cihaz yerel) */
globalThis.b2Performans = (() => {
  const ANAHTAR = 'almanca-b2-performans-v1';
  const OKUMA_SKOR_ANAHTAR = 'almanca-okuma-skor';
  const SURUM = 1;
  const HEDEF_TARIH = 'Mayıs 2027';

  const RESMI_KAYNAK = {
    ad: 'Goethe-Institut Durchführungsbestimmungen Goethe-Zertifikat B2',
    tarih: 'Stand 1.9.2025',
    esikYuzde: 60,
    not: 'Dört modül (Lesen, Hören, Schreiben, Sprechen) ayrı değerlendirilir; her modülde resmî geçme sınırı en az 60 puan / %60’tır. Kelime sayısı, konuşma süresi veya kart FSRS ilerlemesinden sınav puanı türetilmez.',
    baglantilar: [
      {
        ad: 'Durchführungsbestimmungen Goethe-Zertifikat B2 (Stand 1.9.2025)',
        url: 'https://www.goethe.de/pro/relaunch/prf/de/Durchfuehrungsbestimmungen_B2.pdf',
      },
      {
        ad: 'Prüfungsziele & Testbeschreibung Goethe-Zertifikat B2',
        url: 'https://www.goethe.de/de/spr/prf/pes/pab2.html',
      },
    ],
  };

  const MODULLER = {
    lesen: {
      id: 'lesen',
      ad: 'Lesen',
      altBaslik: 'Okuduğunu anlama (5 bölüm · resmî 30 ham puan · %60 eşik)',
      varsayilanMumkun: 30,
      varsayilanKaynak: 'cevap_anahtari',
      olcumTipi: 'cevap_anahtari',
      studyoSekme: 'okuma',
      onerilenAciklama: 'Zamanlı B2 okuma metinlerinde cevap anahtarına göre tam veya kısa alıştırma sonucu kaydet.',
      olcutler: [],
    },
    horen: {
      id: 'horen',
      ad: 'Hören',
      altBaslik: 'Dinlediğini anlama (4 bölüm · resmî 30 ham puan · %60 eşik)',
      varsayilanMumkun: 30,
      varsayilanKaynak: 'cevap_anahtari',
      olcumTipi: 'cevap_anahtari',
      studyoSekme: 'okuma',
      onerilenAciklama: 'Okuma & Dinleme ekranında “Metni Gizle (Hören Modu)” veya dış B2 dinleme denemesi sonucunu gir.',
      olcutler: [],
    },
    schreiben: {
      id: 'schreiben',
      ad: 'Schreiben',
      altBaslik: 'Yazılı anlatım (2 görev · resmî 100 puan · ölçüt bazlı · %60 eşik)',
      varsayilanMumkun: 100,
      varsayilanKaynak: 'oz_degerlendirme',
      olcumTipi: 'olcut_bazli',
      studyoSekme: 'yazma',
      onerilenAciklama: 'Kelime sayısı puan yerine geçmez; görev, metin bütünlüğü, kelime ve yapı ölçütleriyle öz veya öğretmen puanı gir.',
      olcutler: [
        'İçerik ve görevin yerine getirilmesi (Erfüllung)',
        'Metin bütünlüğü ve bağlaçlar (Kohärenz)',
        'Kelime dağarcığı (Wortschatz)',
        'Dilbilgisi ve yapılar (Strukturen)',
      ],
    },
    sprechen: {
      id: 'sprechen',
      ad: 'Sprechen',
      altBaslik: 'Sözlü anlatım (2 bölüm · resmî 100 puan · ölçüt bazlı · %60 eşik)',
      varsayilanMumkun: 100,
      varsayilanKaynak: 'oz_degerlendirme',
      olcumTipi: 'olcut_bazli',
      studyoSekme: 'konusma',
      onerilenAciklama: 'Konuşma süresi puan yerine geçmez; sunum/tartışma, akıcılık, telaffuz ve yapı ölçütlerine göre kaydet.',
      olcutler: [
        'Görev ve etkileşim (Aufgabenerfüllung / Interaktion)',
        'Akıcılık (Flüssigkeit)',
        'Telaffuz ve vurgu (Aussprache)',
        'Kelime ve yapılar (Wortschatz / Strukturen)',
      ],
    },
  };

  const TURLER = {
    tam_deneme: 'Tam deneme',
    kisa_pratik: 'Kısa pratik',
  };

  const KAYNAKLAR = {
    cevap_anahtari: 'Cevap anahtarı',
    ogretmen: 'Öğretmen değerlendirmesi',
    oz_degerlendirme: 'Öz değerlendirme (ölçüt bazlı)',
  };

  function depoAl(depo) {
    if (depo && typeof depo.getItem === 'function') return depo;
    try { return globalThis.localStorage || null; } catch { return null; }
  }

  function kimlikUret(onEk = 'b2') {
    const r = Math.random().toString(36).slice(2, 8);
    return `${onEk}_${Date.now().toString(36)}_${r}`;
  }

  // Eşik kararı yuvarlanmamış puanla verilir: 59,5/100 ekranda %60'a yuvarlanıp geçmiş sayılmasın.
  function esikAltiMi(k) {
    return k.alinanPuan * 100 < RESMI_KAYNAK.esikYuzde * k.mumkunPuan;
  }

  function ondalikYaz(n) {
    return String(Math.round(n * 10) / 10).replace('.', ',');
  }

  function yuzdeYaz(k) {
    if (k.yuzde < RESMI_KAYNAK.esikYuzde || !esikAltiMi(k)) return String(k.yuzde);
    return ondalikYaz(Math.floor(k.alinanPuan * 1000 / k.mumkunPuan) / 10);
  }

  function sayiOku(v) {
    if (v === '' || v === null || v === undefined || typeof v === 'boolean') return Number.NaN;
    return Number(v);
  }

  function kayitTemizle(ham) {
    if (!ham || typeof ham !== 'object' || Array.isArray(ham)) return null;
    const modul = String(ham.modul || '').trim();
    if (!MODULLER[modul]) return null;
    const tarih = String(ham.tarih || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tarih)) return null;
    const ad = String(ham.ad || '').trim().slice(0, 120);
    if (!ad) return null;
    const tur = TURLER[ham.tur] ? ham.tur : null;
    const kaynak = KAYNAKLAR[ham.kaynak] ? ham.kaynak : null;
    if (!tur || !kaynak) return null;
    const alinanPuan = sayiOku(ham.alinanPuan);
    const mumkunPuan = sayiOku(ham.mumkunPuan);
    if (!Number.isFinite(alinanPuan) || !Number.isFinite(mumkunPuan)) return null;
    if (mumkunPuan <= 0 || alinanPuan < 0 || alinanPuan > mumkunPuan) return null;
    const yuzde = Math.round((alinanPuan / mumkunPuan) * 100);
    let olcutler = null;
    if (ham.olcutler && typeof ham.olcutler === 'object' && !Array.isArray(ham.olcutler)) {
      olcutler = {};
      for (const [k, v] of Object.entries(ham.olcutler)) {
        const s = Number(v);
        if (k && Number.isFinite(s) && s >= 0) olcutler[String(k).slice(0, 60)] = s;
      }
      if (!Object.keys(olcutler).length) olcutler = null;
    }
    return {
      id: typeof ham.id === 'string' && ham.id.trim() ? ham.id.trim() : kimlikUret(),
      modul,
      tarih,
      ad,
      tur,
      kaynak,
      alinanPuan: Math.round(alinanPuan * 100) / 100,
      mumkunPuan: Math.round(mumkunPuan * 100) / 100,
      yuzde,
      not: typeof ham.not === 'string' ? ham.not.trim().slice(0, 400) : '',
      olcutler,
      hariciAnahtar: typeof ham.hariciAnahtar === 'string' && ham.hariciAnahtar ? ham.hariciAnahtar : null,
      eklendi: Number.isFinite(Number(ham.eklendi)) ? Number(ham.eklendi) : Date.now(),
      guncellendi: Number.isFinite(Number(ham.guncellendi)) ? Number(ham.guncellendi) : null,
    };
  }

  function icerikAnahtari(k) {
    return `${k.modul}|${k.tarih}|${k.ad.toLowerCase()}|${k.tur}|${k.kaynak}|${k.alinanPuan}|${k.mumkunPuan}`;
  }

  function defterOku(depo = null) {
    const d = depoAl(depo);
    if (!d) return { surum: SURUM, hedefTarih: HEDEF_TARIH, kayitlar: [] };
    try {
      const ham = d.getItem(ANAHTAR);
      if (!ham) return { surum: SURUM, hedefTarih: HEDEF_TARIH, kayitlar: [] };
      const p = JSON.parse(ham);
      const liste = Array.isArray(p?.kayitlar) ? p.kayitlar : [];
      const gorulenId = new Set();
      const kayitlar = [];
      for (const item of liste) {
        const t = kayitTemizle(item);
        if (!t || gorulenId.has(t.id)) continue;
        gorulenId.add(t.id);
        kayitlar.push(t);
      }
      return { surum: SURUM, hedefTarih: HEDEF_TARIH, kayitlar };
    } catch {
      return { surum: SURUM, hedefTarih: HEDEF_TARIH, kayitlar: [] };
    }
  }

  function defterYaz(defter, depo = null) {
    const d = depoAl(depo);
    const liste = Array.isArray(defter?.kayitlar) ? defter.kayitlar.map(kayitTemizle).filter(Boolean) : [];
    const cikti = { surum: SURUM, hedefTarih: HEDEF_TARIH, kayitlar: liste };
    if (d && typeof d.setItem === 'function') {
      d.setItem(ANAHTAR, JSON.stringify(cikti));
    }
    return cikti;
  }

  function kayitDogrula(ham) {
    if (!ham || typeof ham !== 'object') return { ok: false, hata: 'Geçersiz kayıt verisi.' };
    if (!MODULLER[ham.modul]) return { ok: false, hata: 'Geçerli bir Goethe B2 modülü seçin (Lesen, Hören, Schreiben, Sprechen).' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ham.tarih || '').trim())) return { ok: false, hata: 'Tarihi YYYY-AA-GG biçiminde girin.' };
    if (!String(ham.ad || '').trim()) return { ok: false, hata: 'Deneme veya pratik adını/kaynağını yazın.' };
    if (!TURLER[ham.tur]) return { ok: false, hata: 'Tür tam deneme ya da kısa pratik olmalıdır.' };
    if (!KAYNAKLAR[ham.kaynak]) return { ok: false, hata: 'Değerlendirme kaynağını seçin.' };
    const alinan = sayiOku(ham.alinanPuan);
    const mumkun = sayiOku(ham.mumkunPuan);
    if (!Number.isFinite(alinan) || !Number.isFinite(mumkun)) return { ok: false, hata: 'Alınan ve mümkün puan sayı olmalıdır.' };
    if (mumkun <= 0) return { ok: false, hata: 'Mümkün puan sıfırdan büyük olmalıdır.' };
    if (alinan < 0 || alinan > mumkun) return { ok: false, hata: `Alınan puan 0 ile ${mumkun} arasında olmalıdır.` };
    const temiz = kayitTemizle(ham);
    if (!temiz) return { ok: false, hata: 'Kayıt doğrulanamadı.' };
    return { ok: true, kayit: temiz };
  }

  function kayitEkle(ham, { depo = null } = {}) {
    const d = kayitDogrula(ham);
    if (!d.ok) return d;
    const defter = defterOku(depo);
    const yeniAnahtar = icerikAnahtari(d.kayit);
    const mukerrer = defter.kayitlar.some(x =>
      (d.kayit.hariciAnahtar && x.hariciAnahtar === d.kayit.hariciAnahtar) ||
      icerikAnahtari(x) === yeniAnahtar
    );
    if (mukerrer) {
      return { ok: false, mukerrer: true, hata: 'Aynı deneme veya kısa pratik kaydı zaten defterde var.' };
    }
    defter.kayitlar.push(d.kayit);
    defterYaz(defter, depo);
    return { ok: true, kayit: d.kayit };
  }

  function kayitGuncelle(id, degisiklikler = {}, { depo = null } = {}) {
    if (!id) return { ok: false, hata: 'Düzenlenecek kayıt bulunamadı.' };
    const defter = defterOku(depo);
    const idx = defter.kayitlar.findIndex(x => x.id === id);
    if (idx < 0) return { ok: false, hata: 'Kayıt bulunamadı.' };
    const birlesik = {
      ...defter.kayitlar[idx],
      ...degisiklikler,
      id,
      eklendi: defter.kayitlar[idx].eklendi,
      guncellendi: Date.now(),
    };
    const d = kayitDogrula(birlesik);
    if (!d.ok) return d;
    const yeniAnahtar = icerikAnahtari(d.kayit);
    const cakisiyor = defter.kayitlar.some((x, i) => i !== idx && icerikAnahtari(x) === yeniAnahtar);
    if (cakisiyor) return { ok: false, mukerrer: true, hata: 'Bu değerlerle zaten başka bir kayıt var.' };
    defter.kayitlar[idx] = d.kayit;
    defterYaz(defter, depo);
    return { ok: true, kayit: d.kayit };
  }

  function kayitSil(id, secenek = {}, ekstra = null) {
    const onayli = secenek?.onayli === true;
    const depo = secenek?.depo || ekstra?.depo || null;
    if (!onayli) return { ok: false, hata: 'Silme işlemi için açık onay gerekir.' };
    if (!id) return { ok: false, hata: 'Silinecek kayıt seçilmedi.' };
    const defter = defterOku(depo);
    const once = defter.kayitlar.length;
    defter.kayitlar = defter.kayitlar.filter(x => x.id !== id);
    if (defter.kayitlar.length === once) return { ok: false, hata: 'Kayıt bulunamadı.' };
    defterYaz(defter, depo);
    return { ok: true };
  }

  function okumaSkorlariniAktar({ depo = null, okumaKutuphanesi = null } = {}) {
    const d = depoAl(depo);
    if (!d) return { eklenen: 0, atlanan: 0 };
    const lib = okumaKutuphanesi || globalThis.okumaKutuphanesi || null;
    let skorlar = {};
    try {
      const ham = d.getItem(OKUMA_SKOR_ANAHTAR);
      skorlar = ham ? JSON.parse(ham) : {};
    } catch {
      skorlar = {};
    }
    if (!skorlar || typeof skorlar !== 'object') return { eklenen: 0, atlanan: 0 };

    const bugunStr = new Date().toISOString().slice(0, 10);
    let eklenen = 0;
    let atlanan = 0;
    for (const [parcaId, sk] of Object.entries(skorlar)) {
      if (!sk || typeof sk !== 'object') continue;
      const mumkun = sayiOku(sk.toplam);
      const alinan = sayiOku(sk.dogru ?? sk.son ?? sk.enIyi);
      if (!Number.isFinite(mumkun) || mumkun <= 0 || !Number.isFinite(alinan) || alinan < 0) continue;
      const parca = Array.isArray(lib?.PARCALAR) ? lib.PARCALAR.find(p => p.id === parcaId) : null;
      const tarihOn = String(sk.tarih || '').slice(0, 10);
      const tarih = /^\d{4}-\d{2}-\d{2}$/.test(tarihOn) ? tarihOn : bugunStr;
      const modul = sk.mod === 'horen' ? 'horen' : 'lesen';
      const turEtiket = modul === 'horen' ? 'Stüdyo Dinleme' : 'Stüdyo Okuma';
      const ad = parca ? `${turEtiket} (${parca.seviye}): ${parca.baslik}` : `${turEtiket}: ${parcaId}`;
      const hariciAnahtar = modul === 'horen'
        ? `okuma:horen:${parcaId}:${tarih}:${Math.min(alinan, mumkun)}:${mumkun}`
        : `okuma:${parcaId}:${tarih}:${Math.min(alinan, mumkun)}:${mumkun}`;
      const r = kayitEkle({
        modul,
        tarih,
        ad,
        tur: 'kisa_pratik',
        alinanPuan: Math.min(alinan, mumkun),
        mumkunPuan: mumkun,
        kaynak: 'cevap_anahtari',
        not: modul === 'horen'
          ? 'Uygulama içi metinsiz dinleme (Hören) parçasından aktarıldı (tam sınav denemesi değildir).'
          : 'Uygulama içi okuma parçasından aktarıldı (tam sınav denemesi değildir).',
        hariciAnahtar,
      }, { depo: d });
      if (r.ok) eklenen++;
      else atlanan++;
    }
    return { eklenen, atlanan };
  }

  function kronolojikSirala(liste) {
    return [...liste].sort((a, b) => a.tarih.localeCompare(b.tarih) || (a.eklendi || 0) - (b.eklendi || 0));
  }

  function modulOzeti(modulId, { depo = null } = {}) {
    const modul = MODULLER[modulId];
    if (!modul) return null;
    const defter = defterOku(depo);
    const kayitlar = kronolojikSirala(defter.kayitlar.filter(x => x.modul === modulId));
    const tamDenemeler = kayitlar.filter(x => x.tur === 'tam_deneme');
    const kisaPratikler = kayitlar.filter(x => x.tur === 'kisa_pratik');
    const kaynakSayilari = { cevap_anahtari: 0, ogretmen: 0, oz_degerlendirme: 0 };
    for (const k of kayitlar) {
      if (kaynakSayilari[k.kaynak] !== undefined) kaynakSayilari[k.kaynak]++;
    }

    if (!kayitlar.length) {
      return {
        modulId,
        modul,
        olculdu: false,
        kayitSayisi: 0,
        tamDenemeSayisi: 0,
        kisaPratikSayisi: 0,
        kaynakSayilari,
        sonKayit: null,
        sonTamDeneme: null,
        sonKisaPratik: null,
        karsilastirilabilir: false,
        degisimPuan: null,
        degisimAciklama: 'Karşılaştırma için aynı tür ve aynı değerlendirme kaynağından en az 2 kayıt gerekir.',
        durumEtiketi: 'Henüz ölçülmedi',
        oneri: modul.onerilenAciklama,
      };
    }

    const sonTamDeneme = tamDenemeler[tamDenemeler.length - 1] || null;
    const sonKisaPratik = kisaPratikler[kisaPratikler.length - 1] || null;
    const sonKayit = sonTamDeneme || sonKisaPratik;

    // Karşılaştırma yalnızca aynı (tur + kaynak) çifti içindeki son iki ölçümde yapılır
    const gruplar = new Map();
    for (const k of kayitlar) {
      const gKey = `${k.tur}|${k.kaynak}`;
      if (!gruplar.has(gKey)) gruplar.set(gKey, []);
      gruplar.get(gKey).push(k);
    }
    const secilenGrup = [...gruplar.entries()]
      .filter(([, arr]) => arr.length >= 2)
      .sort((a, b) => {
        const aTam = a[0].startsWith('tam_deneme|') ? 1 : 0;
        const bTam = b[0].startsWith('tam_deneme|') ? 1 : 0;
        if (bTam !== aTam) return bTam - aTam;
        return b[1][b[1].length - 1].tarih.localeCompare(a[1][a[1].length - 1].tarih);
      })[0] || null;

    let karsilastirilabilir = false;
    let degisimPuan = null;
    let degisimAciklama = 'Karşılaştırılabilir iki ölçüm yok (kısa pratik/tam deneme ve öz/öğretmen kaynakları ayrı tutulur).';
    if (secilenGrup) {
      const arr = secilenGrup[1];
      const onceki = arr[arr.length - 2];
      const son = arr[arr.length - 1];
      karsilastirilabilir = true;
      degisimPuan = son.yuzde - onceki.yuzde;
      const isaret = degisimPuan > 0 ? `+${degisimPuan}` : String(degisimPuan);
      degisimAciklama = `${TURLER[son.tur]} (${KAYNAKLAR[son.kaynak]}): %${onceki.yuzde} → %${son.yuzde} (${isaret} puan).`;
    }

    let durumEtiketi = '';
    if (sonKayit.tur === 'kisa_pratik') {
      durumEtiketi = `Yalnızca kısa pratik: %${sonKayit.yuzde} (${sonKayit.alinanPuan}/${sonKayit.mumkunPuan})`;
    } else if (!esikAltiMi(sonKayit)) {
      durumEtiketi = `%${sonKayit.yuzde} (${sonKayit.alinanPuan}/${sonKayit.mumkunPuan} · resmî %60 eşiği üstünde)`;
    } else {
      durumEtiketi = `%${yuzdeYaz(sonKayit)} (${sonKayit.alinanPuan}/${sonKayit.mumkunPuan} · resmî %60 eşiği altı)`;
    }

    let oneri = modul.onerilenAciklama;
    if (!sonTamDeneme) {
      oneri = `${modul.ad} için henüz tam deneme kaydı yok; sadece kısa pratikler mevcut.`;
    } else if (esikAltiMi(sonTamDeneme)) {
      const yazi = yuzdeYaz(sonTamDeneme);
      oneri = `Son tam deneme %${yazi} (%60 eşiğinin ${ondalikYaz(RESMI_KAYNAK.esikYuzde - Number(yazi.replace(',', '.')))} puan altında); Stüdyo’da ${modul.ad} odaklı çalışma önerilir.`;
    } else if (degisimPuan !== null && degisimPuan < 0) {
      oneri = `Son tam denemede ${Math.abs(degisimPuan)} puan düşüş var; yanlış yapılan soruların nedenini inceleyip tekrar dene.`;
    } else {
      oneri = `Hedef Mayıs 2027’ye kadar ${modul.ad} modülünde düzenli ölçüm ve Stüdyo pratiğini sürdür.`;
    }

    return {
      modulId,
      modul,
      olculdu: true,
      kayitSayisi: kayitlar.length,
      tamDenemeSayisi: tamDenemeler.length,
      kisaPratikSayisi: kisaPratikler.length,
      kaynakSayilari,
      sonKayit,
      sonTamDeneme,
      sonKisaPratik,
      karsilastirilabilir,
      degisimPuan,
      degisimAciklama,
      durumEtiketi,
      oneri,
    };
  }

  function genelOzet({ depo = null } = {}) {
    const defter = defterOku(depo);
    const moduller = {};
    for (const id of Object.keys(MODULLER)) {
      moduller[id] = modulOzeti(id, { depo });
    }
    return {
      surum: SURUM,
      hedefTarih: HEDEF_TARIH,
      resmiKaynak: RESMI_KAYNAK,
      cihazYerelNotu: 'Goethe B2 deneme defteri yalnızca bu cihazda saklanır; yedek alma/geri yükleme ile aktarılabilir.',
      kayitlar: kronolojikSirala(defter.kayitlar).reverse(),
      moduller,
    };
  }

  function yedekVerisiAl(depo = null) {
    return defterOku(depo);
  }

  function yedekBirlestir(gelen, depo = null) {
    if (!gelen || typeof gelen !== 'object' || !Array.isArray(gelen.kayitlar)) {
      return { eklenen: 0, toplam: defterOku(depo).kayitlar.length };
    }
    const defter = defterOku(depo);
    const idSet = new Set(defter.kayitlar.map(x => x.id));
    const anahtarSet = new Set(defter.kayitlar.map(icerikAnahtari));
    const hariciSet = new Set(defter.kayitlar.map(x => x.hariciAnahtar).filter(Boolean));
    let eklenen = 0;
    for (const item of gelen.kayitlar) {
      const t = kayitTemizle(item);
      if (!t) continue;
      const icKey = icerikAnahtari(t);
      if (idSet.has(t.id) || anahtarSet.has(icKey) || (t.hariciAnahtar && hariciSet.has(t.hariciAnahtar))) continue;
      idSet.add(t.id);
      anahtarSet.add(icKey);
      if (t.hariciAnahtar) hariciSet.add(t.hariciAnahtar);
      defter.kayitlar.push(t);
      eklenen++;
    }
    if (eklenen > 0) defterYaz(defter, depo);
    return { eklenen, toplam: defter.kayitlar.length };
  }

  function mayis2027Ozeti(simdi = Date.now(), { depo = null } = {}) {
    const hedefMs = Date.UTC(2027, 4, 15, 0, 0, 0);
    const simdiMs = Number.isFinite(Number(simdi)) ? Number(simdi) : Date.now();
    const kalanGun = Math.max(0, Math.ceil((hedefMs - simdiMs) / 86400000));
    const kalanHafta = Math.max(0, Math.ceil(kalanGun / 7));
    const ozet = genelOzet({ depo });
    const modList = Object.values(ozet.moduller || {});
    let olculenModulSayisi = 0;
    let gecenModulSayisi = 0;
    for (const m of modList) {
      if (m?.sonTamDeneme) {
        olculenModulSayisi++;
        if (!esikAltiMi(m.sonTamDeneme)) gecenModulSayisi++;
      }
    }
    return {
      hedefTarih: '2027-05-15',
      hedefEtiket: HEDEF_TARIH,
      kalanGun,
      kalanHafta,
      gecenModulSayisi,
      olculenModulSayisi,
      toplamModul: modList.length || 4,
      esikYuzde: RESMI_KAYNAK.esikYuzde,
      uyariNotu: 'FSRS kart başarısı gerçek Goethe B2 sınav puanı yerine geçmez; yalnız tam denemeler modül eşiğini (%60) belirler.',
    };
  }

  return {
    ANAHTAR,
    SURUM,
    HEDEF_TARIH,
    RESMI_KAYNAK,
    MODULLER,
    TURLER,
    KAYNAKLAR,
    defterOku,
    defterYaz,
    kayitDogrula,
    kayitEkle,
    kayitGuncelle,
    kayitSil,
    okumaSkorlariniAktar,
    modulOzeti,
    genelOzet,
    mayis2027Ozeti,
    yedekVerisiAl,
    yedekBirlestir,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = globalThis.b2Performans;
}
