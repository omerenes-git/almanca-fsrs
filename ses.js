'use strict';

// Almanca FSRS — Çift Katmanlı Ses Motoru (Sağlam Tarayıcı TTS + Çevrimdışı Dahili Piper WASM)
(() => {
  const ORTAK = globalThis.ortak || (typeof require === 'function' ? require('./ortak.js') : null);
  const TERCIH_ANAHTAR = 'almanca-ses-tercih';
  const CACHE_ADI = 'almanca-ses-v1';
  const ORT_JS = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/+esm';
  const ORT_WASM_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
  const PIPER_JS = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js/+esm';
  const PIPER_WASM = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm';
  const PIPER_DATA = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data';

  const MODELLER = {
    eva: {
      ad: 'Hızlı · Eva (Kadın)',
      id: 'de_DE-eva_k-x_low',
      boyut: '~20 MB',
      toplamBoyut: '~48 MB',
      url: 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/de/de_DE/eva_k/x_low/de_DE-eva_k-x_low.onnx',
    },
    thorsten: {
      ad: 'Yüksek kalite · Thorsten (Erkek)',
      id: 'de_DE-thorsten-medium',
      boyut: '~60 MB',
      toplamBoyut: '~88 MB',
      url: 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx',
    },
  };

  const VARSAYILAN_TERCIH = { mod: 'otomatik', model: 'eva' };
  const SESSIZ_WAV_URI = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  const MAX_WAV_ONBELLEK = 64;

  const esc = ORTAK.esc;
  const clamp = ORTAK.clamp;
  const toastBildir = (msg, ms) => { try { globalThis.toast?.(msg, ms); } catch {} };

  let tumSesler = [];
  let almancaSes = null;
  let yerelAlmancaSes = null;
  let tarayiciBasarisiz = false;
  let dahiliHazir = false;
  let aktifKonusma = null;
  let konusmaZamanlayici = null;
  let bekciZamanlayici = null;
  let indiriliyor = false;
  let indirmeSozu = null;
  let yuklenenModel = null;
  let piperSession = null;
  let piperPhonemize = null;
  let ortRef = null;
  let blobUrller = [];
  let sentezKuyrugu = Promise.resolve();
  let wavLru = new Map();
  let oynatici = null;
  let kilitAcildi = false;
  let durumDegistiCb = null;
  let dahiliSentezOverride = null;
  let konusmaSira = 0;

  function wasmSimdDestekli() {
    try {
      if (typeof WebAssembly === 'undefined' || typeof WebAssembly.validate !== 'function') return false;
      return WebAssembly.validate(new Uint8Array([
        0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0,
        10, 30, 1, 28, 0, 65, 0, 253, 15, 253, 12, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 253, 186, 1, 26, 11,
      ]));
    } catch { return false; }
  }

  function ortWasmDosyaAdi() {
    return wasmSimdDestekli() ? 'ort-wasm-simd.wasm' : 'ort-wasm.wasm';
  }

  function modelBilgi(anahtar) {
    return MODELLER[anahtar] || MODELLER.eva;
  }

  function modelDosyalari(anahtar) {
    const m = modelBilgi(anahtar);
    const ortWasm = ortWasmDosyaAdi();
    return [
      { ad: 'ort.js', url: ORT_JS, mime: 'text/javascript' },
      { ad: ortWasm, url: ORT_WASM_BASE + ortWasm, mime: 'application/wasm' },
      { ad: 'piper.js', url: PIPER_JS, mime: 'text/javascript' },
      { ad: 'piper_phonemize.wasm', url: PIPER_WASM, mime: 'application/wasm' },
      { ad: 'piper_phonemize.data', url: PIPER_DATA, mime: 'application/octet-stream' },
      { ad: 'model.json', url: m.url + '.json', mime: 'application/json' },
      { ad: 'model.onnx', url: m.url, mime: 'application/octet-stream' },
    ];
  }

  function tercihOku() {
    try {
      const ham = globalThis.localStorage?.getItem(TERCIH_ANAHTAR);
      if (ham) {
        const p = JSON.parse(ham);
        if (p && typeof p === 'object') {
          return {
            mod: ['otomatik', 'tarayici', 'dahili'].includes(p.mod) ? p.mod : VARSAYILAN_TERCIH.mod,
            model: MODELLER[p.model] ? p.model : VARSAYILAN_TERCIH.model,
          };
        }
      }
    } catch {}
    return { ...VARSAYILAN_TERCIH };
  }

  function tercihYaz(kismi) {
    const guncel = { ...tercihOku(), ...(kismi || {}) };
    if (!['otomatik', 'tarayici', 'dahili'].includes(guncel.mod)) guncel.mod = VARSAYILAN_TERCIH.mod;
    if (!MODELLER[guncel.model]) guncel.model = VARSAYILAN_TERCIH.model;
    try { globalThis.localStorage?.setItem(TERCIH_ANAHTAR, JSON.stringify(guncel)); } catch {}
    void hazirMi(guncel.model).then(h => {
      dahiliHazir = h;
      durumBildir();
    });
    return guncel;
  }

  function durumBildir() {
    durumElGuncelle();
    try { durumDegistiCb?.(sesDurumu()); } catch {}
  }

  function durumElGuncelle() {
    const doc = globalThis.document;
    const el = doc?.getElementById?.('ses-durum-yazi');
    if (el) el.textContent = `Ses: ${sesDurumu()}`;
    const uyari = doc?.getElementById?.('dikte-ses-uyari');
    if (uyari) uyari.hidden = almancaSesHazirMi();
  }

  function sesSec() {
    const synth = globalThis.speechSynthesis;
    if (!synth || typeof synth.getVoices !== 'function') {
      tumSesler = [];
      almancaSes = null;
      yerelAlmancaSes = null;
      return null;
    }
    try { tumSesler = synth.getVoices() || []; } catch { tumSesler = []; }
    const vs = tumSesler.filter(v => /^de([-_]|$)/i.test(v?.lang || ''));
    const yerel = vs.filter(v => v.localService !== false);
    const cevrimdisi = globalThis.navigator?.onLine === false;
    yerelAlmancaSes = yerel.find(v => /de[-_]DE/i.test(v.lang)) || yerel[0] || null;
    if (cevrimdisi) {
      almancaSes = yerelAlmancaSes;
    } else {
      almancaSes = vs.find(v => /natural|online|neural/i.test(v.name || '') && /de[-_]DE/i.test(v.lang))
        || vs.find(v => /de[-_]DE/i.test(v.lang))
        || vs[0]
        || null;
    }
    if (almancaSes) tarayiciBasarisiz = false;
    durumElGuncelle();
    return almancaSes;
  }

  function pcm2wavBuffer(pcm, sampleRate = 22050) {
    const n = pcm?.length || 0;
    const buf = new ArrayBuffer(44 + n * 2);
    const v = new DataView(buf);
    const yaz = (off, str) => { for (let i = 0; i < str.length; i++) v.setUint8(off + i, str.charCodeAt(i)); };
    yaz(0, 'RIFF');
    v.setUint32(4, 36 + n * 2, true);
    yaz(8, 'WAVE');
    yaz(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, sampleRate, true);
    v.setUint32(28, sampleRate * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    yaz(36, 'data');
    v.setUint32(40, n * 2, true);
    let p = 44;
    for (let i = 0; i < n; i++) {
      const s = Math.max(-1, Math.min(1, pcm[i] || 0));
      v.setInt16(p, s < 0 ? Math.round(s * 0x8000) : Math.round(s * 0x7FFF), true);
      p += 2;
    }
    return buf;
  }

  function pcm2wav(pcm, sampleRate = 22050) {
    const buf = pcm2wavBuffer(pcm, sampleRate);
    if (typeof Blob !== 'undefined') return new Blob([buf], { type: 'audio/wav' });
    return new Uint8Array(buf);
  }

  async function cacheAc() {
    if (typeof caches === 'undefined') return null;
    try { return await caches.open(CACHE_ADI); } catch { return null; }
  }

  async function hazirMi(modelAnahtar) {
    const cache = await cacheAc();
    if (!cache) return false;
    const dosyalar = modelDosyalari(modelAnahtar || tercihOku().model);
    try {
      for (const d of dosyalar) {
        const es = await cache.match(d.url);
        if (!es) return false;
      }
      return true;
    } catch { return false; }
  }

  async function akisliIndir(url, mime, onIlerleme) {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const toplam = Number(res.headers?.get?.('content-length')) || 0;
    if (!res.body || typeof res.body.getReader !== 'function') {
      const buf = await res.arrayBuffer();
      onIlerleme?.(buf.byteLength, toplam || buf.byteLength);
      return new Response(buf, { status: 200, headers: { 'Content-Type': mime } });
    }
    const reader = res.body.getReader();
    const parcalar = [];
    let yuklenen = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      parcalar.push(value);
      yuklenen += value.byteLength;
      onIlerleme?.(yuklenen, toplam);
    }
    const blob = new Blob(parcalar, { type: mime });
    return new Response(blob, { status: 200, headers: { 'Content-Type': mime } });
  }

  async function dahiliIndir(modelAnahtar, ilerlemeCb) {
    if (indirmeSozu) return indirmeSozu;
    const hedefModel = MODELLER[modelAnahtar] ? modelAnahtar : tercihOku().model;
    const cache = await cacheAc();
    if (!cache) throw new Error('Çevrimdışı ses önbelleği yalnız HTTPS veya localhost üzerinde çalışır.');
    indiriliyor = true;
    durumBildir();
    indirmeSozu = (async () => {
      try {
        const dosyalar = modelDosyalari(hedefModel);
        const tahminler = {
          'ort.js': 570000,
          'ort-wasm-simd.wasm': 10600000,
          'ort-wasm.wasm': 9500000,
          'piper.js': 120000,
          'piper_phonemize.wasm': 640000,
          'piper_phonemize.data': 18100000,
          'model.json': 10000,
          'model.onnx': hedefModel === 'thorsten' ? 63200000 : 20700000,
        };
        const toplamTahmini = dosyalar.reduce((s, d) => s + (tahminler[d.ad] || 100000), 0);
        let tamamlananTaban = 0;
        for (const d of dosyalar) {
          const tahmini = tahminler[d.ad] || 100000;
          const mevcut = await cache.match(d.url);
          if (!mevcut) {
            const resp = await akisliIndir(d.url, d.mime, (yuklenen, gercekToplam) => {
              const dosyaToplam = gercekToplam || tahmini;
              const yuzde = Math.min(99, Math.round(100 * (tamamlananTaban + Math.min(yuklenen, dosyaToplam)) / toplamTahmini));
              try { ilerlemeCb?.({ dosya: d.ad, yuklenen, toplam: dosyaToplam, yuzde }); } catch {}
            });
            await cache.put(d.url, resp);
          }
          tamamlananTaban += tahmini;
          const yuzde = Math.min(100, Math.round(100 * tamamlananTaban / toplamTahmini));
          try { ilerlemeCb?.({ dosya: d.ad, yuklenen: tahmini, toplam: tahmini, yuzde }); } catch {}
        }
        oturumuSifirla();
        tercihYaz({ model: hedefModel });
        dahiliHazir = true;
        durumBildir();
        try { ilerlemeCb?.({ dosya: 'bitti', yuklenen: toplamTahmini, toplam: toplamTahmini, yuzde: 100 }); } catch {}
        return true;
      } finally {
        indiriliyor = false;
        indirmeSozu = null;
        durumBildir();
      }
    })();
    return indirmeSozu;
  }

  function wavOnbellegiTemizle() {
    for (const url of wavLru.values()) {
      try { globalThis.URL?.revokeObjectURL?.(url); } catch {}
    }
    wavLru.clear();
  }

  function oturumuSifirla() {
    yuklenenModel = null;
    piperSession = null;
    piperPhonemize = null;
    for (const url of blobUrller) {
      try { globalThis.URL?.revokeObjectURL?.(url); } catch {}
    }
    blobUrller = [];
    wavOnbellegiTemizle();
  }

  async function dahiliSil() {
    oturumuSifirla();
    if (typeof caches !== 'undefined') {
      try { await caches.delete(CACHE_ADI); } catch {}
    }
    dahiliHazir = false;
    const t = tercihOku();
    if (t.mod === 'dahili') tercihYaz({ mod: 'otomatik' });
    durumBildir();
  }

  function oynaticiAl() {
    if (!oynatici && typeof Audio !== 'undefined') {
      oynatici = new Audio();
      oynatici.preload = 'auto';
    }
    return oynatici;
  }

  function oynaticiKilitAc() {
    if (kilitAcildi) return;
    const a = oynaticiAl();
    if (!a) return;
    kilitAcildi = true;
    try {
      a.muted = true;
      a.src = SESSIZ_WAV_URI;
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => { a.pause(); a.muted = false; }).catch(() => { a.muted = false; });
      } else {
        a.muted = false;
      }
    } catch {
      try { a.muted = false; } catch {}
    }
  }

  async function onbellektenBlobUrl(cache, url, mime) {
    const resp = await cache.match(url);
    if (!resp) throw new Error(`Önbellekte eksik ses dosyası: ${url}`);
    const buf = await resp.arrayBuffer();
    const blobUrl = URL.createObjectURL(new Blob([buf], { type: mime }));
    blobUrller.push(blobUrl);
    return blobUrl;
  }

  async function piperOturumHazirla(modelAnahtar) {
    const hedef = MODELLER[modelAnahtar] ? modelAnahtar : 'eva';
    if (piperSession && yuklenenModel === hedef) return piperSession;
    const cache = await cacheAc();
    if (!cache || !(await hazirMi(hedef))) {
      throw new Error('Dahili Almanca ses dosyaları henüz indirilmedi.');
    }
    oturumuSifirla();
    const m = modelBilgi(hedef);
    const ortWasmAd = ortWasmDosyaAdi();
    const [ortJsUrl, ortWasmUrl, piperJsUrl, piperWasmUrl, piperDataUrl, cfgResp, onnxResp] = await Promise.all([
      onbellektenBlobUrl(cache, ORT_JS, 'text/javascript'),
      onbellektenBlobUrl(cache, ORT_WASM_BASE + ortWasmAd, 'application/wasm'),
      onbellektenBlobUrl(cache, PIPER_JS, 'text/javascript'),
      onbellektenBlobUrl(cache, PIPER_WASM, 'application/wasm'),
      onbellektenBlobUrl(cache, PIPER_DATA, 'application/octet-stream'),
      cache.match(m.url + '.json'),
      cache.match(m.url),
    ]);
    const modelConfig = await cfgResp.json();
    const modelBuf = await onnxResp.arrayBuffer();

    const [ortMod, piperMod] = await Promise.all([import(ortJsUrl), import(piperJsUrl)]);
    const ort = ortMod.default || ortMod;
    ortRef = ort;
    if (ort.env) {
      if ('allowLocalModels' in ort.env) ort.env.allowLocalModels = false;
      if (ort.env.wasm) {
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.simd = wasmSimdDestekli();
        ort.env.wasm.wasmPaths = { [ortWasmAd]: ortWasmUrl };
      }
    }
    piperPhonemize = piperMod.createPiperPhonemize;
    const ortSession = await ort.InferenceSession.create(modelBuf, { executionProviders: ['wasm'] });
    piperSession = { ort, ortSession, modelConfig, piperWasmUrl, piperDataUrl };
    yuklenenModel = hedef;
    return piperSession;
  }

  // Piper ç ve genizsi ünlüyü harf + birleşen işaret (kimlik 140/141) olarak üretir. Eva modelinde bu
  // işaretler yoktur; oldukları gibi verilirse çıkarım hata verir ve "ich" geçen her cümle susar.
  const SEDIL_KIMLIK = 140;
  function fonemUyarla(kimlikler, harita) {
    if (!harita) return kimlikler;
    const gecerli = new Set(Object.values(harita).flat());
    const bosluk = harita._?.[0] ?? 0;
    const cikti = [];
    for (let i = 0; i < kimlikler.length; i++) {
      const k = kimlikler[i];
      if (gecerli.has(k)) { cikti.push(k); continue; }
      const son = cikti.at(-1) === bosluk ? cikti.length - 2 : cikti.length - 1;
      if (k === SEDIL_KIMLIK && harita['ç'] && cikti[son] === harita.c?.[0]) cikti[son] = harita['ç'][0];
      if (kimlikler[i + 1] === bosluk) i++;
    }
    return cikti;
  }

  async function dahiliSentezle(metin, modelAnahtar, sira) {
    if (sira !== undefined && sira !== konusmaSira) return null;
    if (typeof dahiliSentezOverride === 'function') return dahiliSentezOverride(metin, modelAnahtar, sira);
    const lruAnahtar = `${modelAnahtar}|${metin}`;
    if (wavLru.has(lruAnahtar)) {
      const url = wavLru.get(lruAnahtar);
      wavLru.delete(lruAnahtar);
      wavLru.set(lruAnahtar, url);
      return url;
    }
    const job = sentezKuyrugu.then(async () => {
      if (sira !== undefined && sira !== konusmaSira) return null;
      if (wavLru.has(lruAnahtar)) return wavLru.get(lruAnahtar);
      const { ort, ortSession, modelConfig, piperWasmUrl, piperDataUrl } = await piperOturumHazirla(modelAnahtar);
      const giris = JSON.stringify([{ text: metin.trim() }]);
      const hamKimlikler = await new Promise((resolve, reject) => {
        Promise.resolve(piperPhonemize({
          print: out => {
            try { resolve(JSON.parse(out).phoneme_ids); }
            catch (e) { reject(e); }
          },
          printErr: err => reject(new Error(String(err))),
          locateFile: yol => yol.endsWith('.wasm') ? piperWasmUrl : yol.endsWith('.data') ? piperDataUrl : yol,
        })).then(mod => {
          mod.callMain(['-l', modelConfig.espeak?.voice || 'de', '--input', giris, '--espeak_data', '/espeak-ng-data']);
        }).catch(reject);
      });
      const phonemeIds = fonemUyarla(hamKimlikler, modelConfig.phoneme_id_map);
      const feeds = {
        input: new ort.Tensor('int64', BigInt64Array.from(phonemeIds, x => BigInt(x)), [1, phonemeIds.length]),
        input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(phonemeIds.length)]), [1]),
        scales: new ort.Tensor('float32', new Float32Array([
          modelConfig.inference?.noise_scale ?? 0.667,
          modelConfig.inference?.length_scale ?? 1,
          modelConfig.inference?.noise_w ?? 0.8,
        ]), [3]),
      };
      if (modelConfig.speaker_id_map && Object.keys(modelConfig.speaker_id_map).length) {
        feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
      }
      const out = await ortSession.run(feeds);
      const pcm = out.output?.data || new Float32Array(0);
      const wavBlob = pcm2wav(pcm, modelConfig.audio?.sample_rate || 16000);
      const wavUrl = URL.createObjectURL(wavBlob);
      if (wavLru.size >= MAX_WAV_ONBELLEK) {
        const ilk = wavLru.keys().next().value;
        try { URL.revokeObjectURL(wavLru.get(ilk)); } catch {}
        wavLru.delete(ilk);
      }
      wavLru.set(lruAnahtar, wavUrl);
      return wavUrl;
    });
    sentezKuyrugu = job.catch(() => {});
    return job;
  }

  function bitisBildir(secenek, sonuc) {
    if (typeof secenek?.onBitti !== 'function') return;
    if (secenek.sira !== undefined && secenek.sira !== konusmaSira) return;
    if (secenek._bittiBildirildi) return;
    secenek._bittiBildirildi = true;
    try { secenek.onBitti(sonuc); } catch {}
  }

  async function dahiliCal(metin, hiz, secenek = {}) {
    const modelAnahtar = tercihOku().model;
    const sira = secenek.sira ?? konusmaSira;
    konusmaSustur();
    try {
      const wavUrl = await dahiliSentezle(metin, modelAnahtar, sira);
      if (!wavUrl || sira !== konusmaSira) return;
      const a = oynaticiAl();
      if (!a) { bitisBildir(secenek, { ok: false, kaynak: 'dahili' }); return; }
      a.onended = null;
      a.onerror = null;
      a.pause();
      a.src = wavUrl;
      a.playbackRate = clamp(Number(hiz) || 0.95, 0.5, 2.0);
      if ('preservesPitch' in a) a.preservesPitch = true;
      a.onended = () => {
        a.onended = null;
        a.onerror = null;
        bitisBildir(secenek, { ok: true, kaynak: 'dahili' });
      };
      a.onerror = () => {
        a.onended = null;
        a.onerror = null;
        bitisBildir(secenek, { ok: false, kaynak: 'dahili' });
      };
      await a.play();
    } catch (e) {
      if (!secenek.oto && e?.name === 'NotAllowedError') {
        toastBildir('Ses oynatmak için ekrana dokun');
      } else if (!secenek.oto && e?.name !== 'AbortError') {
        toastBildir(`Dahili ses oynatılamadı: ${e?.message || 'hata'}`);
      }
      if (e?.name !== 'AbortError') bitisBildir(secenek, { ok: false, kaynak: 'dahili' });
    }
  }

  function zamanlayicilariTemizle() {
    if (konusmaZamanlayici) { clearTimeout(konusmaZamanlayici); konusmaZamanlayici = null; }
    if (bekciZamanlayici) { clearTimeout(bekciZamanlayici); bekciZamanlayici = null; }
  }

  // Yeni istek gelince çalan kaydı hemen sustur; tarayıcı konuşmasını tarayiciCal kendi sırasıyla iptal eder.
  function oynaticiSustur() {
    try {
      if (!oynatici) return;
      oynatici.onended = null;
      oynatici.onerror = null;
      if (!oynatici.paused) {
        oynatici.pause();
        oynatici.currentTime = 0;
      }
    } catch {}
  }

  function konusmaSustur() {
    zamanlayicilariTemizle();
    aktifKonusma = null;
    try {
      const synth = globalThis.speechSynthesis;
      if (synth && (synth.speaking || synth.pending)) synth.cancel();
    } catch {}
  }

  function durdur() {
    konusmaSira++;
    konusmaSustur();
    oynaticiSustur();
  }

  function tarayiciCal(metin, hiz, secenek = {}, dahiliYedekVar = false) {
    const synth = globalThis.speechSynthesis;
    const Utterance = globalThis.SpeechSynthesisUtterance;
    if (!synth || typeof Utterance !== 'function') {
      if (dahiliYedekVar) return void dahiliCal(metin, hiz, secenek);
      if (!secenek.oto) toastBildir('Tarayıcı seslendirmeyi desteklemiyor');
      bitisBildir(secenek, { ok: false, kaynak: 'tarayici' });
      return;
    }
    sesSec();
    zamanlayicilariTemizle();
    const seciliSes = secenek.ozelSes !== undefined ? secenek.ozelSes : almancaSes;
    const u = new Utterance(metin);
    u.lang = seciliSes?.lang || 'de-DE';
    if (seciliSes) u.voice = seciliSes;
    u.rate = clamp(Number(hiz) || 0.95, 0.5, 2.0);

    let basladi = false;
    let bitti = false;
    aktifKonusma = u;

    const bekciTemizle = () => {
      if (bekciZamanlayici) { clearTimeout(bekciZamanlayici); bekciZamanlayici = null; }
    };

    u.onstart = () => {
      if (aktifKonusma !== u) return;
      basladi = true;
      tarayiciBasarisiz = false;
      bekciTemizle();
      durumBildir();
    };

    u.onend = () => {
      bitti = true;
      bekciTemizle();
      if (aktifKonusma === u) aktifKonusma = null;
      bitisBildir(secenek, { ok: true, kaynak: 'tarayici' });
    };

    u.onerror = ev => {
      if (bitti) return;
      bitti = true;
      bekciTemizle();
      if (aktifKonusma === u) aktifKonusma = null;
      const err = ev?.error || '';
      if (err === 'canceled' || err === 'interrupted') return;
      if (secenek.sira !== undefined && secenek.sira !== konusmaSira) return;
      if (!secenek.yerelDenedi && yerelAlmancaSes && seciliSes !== yerelAlmancaSes) {
        tarayiciCal(metin, hiz, { ...secenek, ozelSes: yerelAlmancaSes, yerelDenedi: true }, dahiliYedekVar);
        return;
      }
      if (err === 'not-allowed') {
        if (!secenek.oto) toastBildir('Ses için ekrana dokun veya cihaz sesini aç');
        bitisBildir(secenek, { ok: false, kaynak: 'tarayici' });
        return;
      }
      tarayiciBasarisiz = true;
      durumBildir();
      if (dahiliYedekVar) {
        void dahiliCal(metin, hiz, secenek);
      } else {
        if (!secenek.oto) toastBildir('Tarayıcıda Almanca ses çalışmadı. Ayarlar → Seslendirme’den dahili sesi indirebilirsin.', 3600);
        bitisBildir(secenek, { ok: false, kaynak: 'tarayici' });
      }
    };

    const gonder = () => {
      if (aktifKonusma !== u || (secenek.sira !== undefined && secenek.sira !== konusmaSira)) return;
      try {
        if (synth.paused && typeof synth.resume === 'function') synth.resume();
        synth.speak(u);
      } catch {
        tarayiciBasarisiz = true;
        durumBildir();
        if (dahiliYedekVar) void dahiliCal(metin, hiz, secenek);
        else bitisBildir(secenek, { ok: false, kaynak: 'tarayici' });
        return;
      }
      const bekleMs = seciliSes ? 1800 : 1200;
      const t = setTimeout(() => {
        if (aktifKonusma !== u || basladi || bitti || (secenek.sira !== undefined && secenek.sira !== konusmaSira)) return;
        let caliyor = false;
        try { caliyor = Boolean(synth.speaking); } catch {}
        if (caliyor) return;
        bitti = true;
        aktifKonusma = null;
        tarayiciBasarisiz = true;
        try { synth.cancel(); } catch {}
        durumBildir();
        if (dahiliYedekVar) {
          void dahiliCal(metin, hiz, secenek);
        } else {
          if (!secenek.oto) toastBildir('Cihazda Almanca ses yanıt vermedi. Ayarlar → Seslendirme’den dahili çevrimdışı sesi indir.', 3800);
          bitisBildir(secenek, { ok: false, kaynak: 'tarayici' });
        }
      }, bekleMs);
      t?.unref?.();
      bekciZamanlayici = t;
    };

    const mesgul = Boolean(synth.speaking || synth.pending);
    if (mesgul) {
      try { synth.cancel(); } catch {}
      const kt = setTimeout(() => { konusmaZamanlayici = null; gonder(); }, 60);
      kt?.unref?.();
      konusmaZamanlayici = kt;
    } else {
      gonder();
    }
  }

  function seslendir(metin, hiz = 0.95, secenek = {}) {
    const s = String(metin ?? '').trim();
    if (!s) {
      if (typeof secenek?.onBitti === 'function') try { secenek.onBitti({ ok: false, kaynak: 'bos' }); } catch {}
      return;
    }
    if (globalThis.sessizModMu?.() && !secenek?.zorla) {
      if (!secenek?.oto) toastBildir('Sessiz mod açık — dinlemek için üstteki hoparlör simgesine tıkla.', 2800);
      if (typeof secenek?.onBitti === 'function') try { secenek.onBitti({ ok: false, kaynak: 'sessiz' }); } catch {}
      return;
    }
    const sira = ++konusmaSira;
    const sec = { ...secenek, sira, _bittiBildirildi: false };
    oynaticiSustur();
    if (!sec.oto) oynaticiKilitAc();
    const t = tercihOku();

    if (t.mod === 'dahili') {
      if (dahiliHazir) return void dahiliCal(s, hiz, sec);
      if ('speechSynthesis' in globalThis && !tarayiciBasarisiz) return void tarayiciCal(s, hiz, sec, false);
      if (!sec.oto) toastBildir('Dahili Almanca ses henüz indirilmedi. Ayarlar → Seslendirme’den indirebilirsin.', 3400);
      bitisBildir(sec, { ok: false, kaynak: 'yok' });
      return;
    }

    if (t.mod === 'tarayici') {
      if (!('speechSynthesis' in globalThis)) {
        if (!sec.oto) toastBildir('Tarayıcı seslendirmeyi desteklemiyor');
        bitisBildir(sec, { ok: false, kaynak: 'yok' });
        return;
      }
      return void tarayiciCal(s, hiz, sec, false);
    }

    // otomatik mod
    if (!('speechSynthesis' in globalThis)) {
      if (dahiliHazir) return void dahiliCal(s, hiz, sec);
      if (!sec.oto) toastBildir('Tarayıcı seslendirmeyi desteklemiyor — Ayarlar’dan dahili sesi indirebilirsin.', 3400);
      bitisBildir(sec, { ok: false, kaynak: 'yok' });
      return;
    }
    sesSec();
    if ((tarayiciBasarisiz || !almancaSes) && dahiliHazir) {
      return void dahiliCal(s, hiz, sec);
    }
    tarayiciCal(s, hiz, sec, dahiliHazir);
  }

  function sesVar() {
    return Boolean('speechSynthesis' in globalThis || typeof Audio !== 'undefined');
  }

  function almancaSesHazirMi() {
    const t = tercihOku();
    if (t.mod === 'dahili') return dahiliHazir;
    if (t.mod === 'tarayici') return Boolean(almancaSes && !tarayiciBasarisiz);
    return Boolean((almancaSes && !tarayiciBasarisiz) || dahiliHazir);
  }

  function sesDurumu() {
    const t = tercihOku();
    if (t.mod === 'dahili') {
      return dahiliHazir ? `Dahili (${modelBilgi(t.model).ad})` : 'Dahili ses indirilmedi';
    }
    if (t.mod === 'tarayici') {
      if (almancaSes && !tarayiciBasarisiz) return almancaSes.name || 'Tarayıcı Almanca';
      return tarayiciBasarisiz ? 'Tarayıcı sesi yanıt vermedi' : 'Almanca ses bulunamadı';
    }
    if (almancaSes && !tarayiciBasarisiz) return almancaSes.name || 'Tarayıcı Almanca';
    if (dahiliHazir) return `Dahili (${modelBilgi(t.model).ad})`;
    return tarayiciBasarisiz ? 'Cihazda Almanca ses yanıt vermedi (Dahili ses önerilir)' : 'Almanca ses bulunamadı';
  }

  function ayarPaneliHtml() {
    const t = tercihOku();
    const m = modelBilgi(t.model);
    const cacheDestek = typeof caches !== 'undefined';
    return `<div id="ses-ayar-bolum" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">
      <label class="ayar"><span>Ses motoru<br><span class="small muted">Tabletlerde sistem sesi yoksa <b>Dahili (çevrimdışı)</b> önerilir.</span></span>
        <select id="ses-mod">
          <option value="otomatik" ${t.mod === 'otomatik' ? 'selected' : ''}>Otomatik (tarayıcı → dahili)</option>
          <option value="tarayici" ${t.mod === 'tarayici' ? 'selected' : ''}>Yalnız tarayıcı sesi</option>
          <option value="dahili" ${t.mod === 'dahili' ? 'selected' : ''}>Dahili çevrimdışı ses (Piper)</option>
        </select></label>
      <label class="ayar"><span>Dahili ses modeli<br><span class="small muted">Bir kez indirilir (ilk kurulumda +28 MB motor), sonra internet olmadan çalışır.</span></span>
        <select id="ses-model">
          <option value="eva" ${t.model === 'eva' ? 'selected' : ''}>Hızlı · Eva (model ~20 MB · ilk ~48 MB)</option>
          <option value="thorsten" ${t.model === 'thorsten' ? 'selected' : ''}>Yüksek kalite · Thorsten (model ~60 MB · ilk ~88 MB)</option>
        </select></label>
      <div class="row" style="margin-top:8px">
        <button class="btn primary" id="ses-indir" type="button" ${indiriliyor || !cacheDestek ? 'disabled' : ''}>${dahiliHazir ? `${esc(m.id.includes('eva') ? 'Eva' : 'Thorsten')} hazır ✓ (Yenile)` : `Dahili sesi indir (${m.toplamBoyut})`}</button>
        <button class="btn" id="ses-test" type="button">Sesi test et</button>
        ${dahiliHazir ? '<button class="btn" id="ses-sil" type="button">Önbelleği sil</button>' : ''}
      </div>
      <p id="ses-indir-durum" class="small muted" role="status" style="margin-top:6px">${!cacheDestek
        ? 'Not: Dahili ses indirmek için uygulamayı https:// veya localhost üzerinden aç.'
        : (dahiliHazir ? `Çevrimdışı ses hazır (${esc(m.ad)}).` : 'Huawei / GMS’siz tabletlerde cihaz sesi yoksa dahili sesi indirebilirsin.')}</p>
    </div>`;
  }

  function ayarPaneliBagla(yenidenCiz) {
    const modEl = globalThis.document?.getElementById?.('ses-mod');
    const modelEl = globalThis.document?.getElementById?.('ses-model');
    const indirBtn = globalThis.document?.getElementById?.('ses-indir');
    const testBtn = globalThis.document?.getElementById?.('ses-test');
    const silBtn = globalThis.document?.getElementById?.('ses-sil');
    const durumEl = globalThis.document?.getElementById?.('ses-indir-durum');
    if (modEl) {
      modEl.onchange = () => {
        tercihYaz({ mod: modEl.value });
        durumElGuncelle();
        yenidenCiz?.();
      };
    }
    if (modelEl) {
      modelEl.onchange = async () => {
        tercihYaz({ model: modelEl.value });
        dahiliHazir = await hazirMi(modelEl.value);
        durumElGuncelle();
        yenidenCiz?.();
      };
    }
    if (indirBtn) {
      indirBtn.onclick = async () => {
        indirBtn.disabled = true;
        const secili = modelEl?.value || tercihOku().model;
        if (durumEl) durumEl.textContent = 'İndiriliyor… %0';
        try {
          await dahiliIndir(secili, p => {
            if (durumEl) durumEl.textContent = `İndiriliyor (${p.dosya})… %${p.yuzde}`;
          });
          tercihYaz({ model: secili, mod: (!almancaSes || tarayiciBasarisiz) ? 'dahili' : tercihOku().mod });
          toastBildir('Dahili Almanca ses hazır!');
          yenidenCiz?.();
        } catch (e) {
          if (durumEl) durumEl.textContent = `İndirilemedi: ${e?.message || 'bağlantı hatası'}`;
          indirBtn.disabled = false;
        }
      };
    }
    if (testBtn) testBtn.onclick = () => seslendir('Guten Tag! Wie geht es Ihnen?', 0.95, { oto: false });
    if (silBtn) {
      silBtn.onclick = async () => {
        await dahiliSil();
        toastBildir('Dahili ses önbelleği silindi');
        yenidenCiz?.();
      };
    }
  }

  let baslatildi = false;
  async function baslat(cb) {
    if (cb) durumDegistiCb = cb;
    sesSec();
    dahiliHazir = await hazirMi(tercihOku().model);
    durumBildir();
    if (baslatildi) return;
    baslatildi = true;
    const synth = globalThis.speechSynthesis;
    if (synth) {
      try {
        if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', () => { sesSec(); durumBildir(); });
        else synth.onvoiceschanged = () => { sesSec(); durumBildir(); };
      } catch {}
      for (const ms of [300, 1500]) {
        const t = setTimeout(() => {
          if (tumSesler.length === 0) { sesSec(); durumBildir(); }
        }, ms);
        t?.unref?.();
      }
    }
    const doc = globalThis.document;
    if (doc?.addEventListener) {
      doc.addEventListener('visibilitychange', () => {
        if (doc.hidden) durdur();
      });
      const ilkKilit = () => { oynaticiKilitAc(); };
      doc.addEventListener('pointerdown', ilkKilit, { once: true, capture: true, passive: true });
      doc.addEventListener('keydown', ilkKilit, { once: true, capture: true, passive: true });
    }
  }

  const sesMotoru = {
    MODELLER,
    baslat,
    sesVar,
    almancaSesHazirMi,
    tarayiciSesi: () => almancaSes,
    sesDurumu,
    seslendir,
    durdur,
    tercihOku,
    tercihYaz,
    hazirMi,
    dahiliIndir,
    dahiliSil,
    ayarPaneliHtml,
    ayarPaneliBagla,
    pcm2wav,
    pcm2wavBuffer,
    _ic: {
      sesSec,
      fonemUyarla,
      ortWasmDosyaAdi,
      modelDosyalari,
      durumSifirla: () => {
        tumSesler = []; almancaSes = null; yerelAlmancaSes = null;
        tarayiciBasarisiz = false; dahiliHazir = false; aktifKonusma = null;
        dahiliSentezOverride = null;
        zamanlayicilariTemizle();
      },
      tarayiciBasarisizAyarla: v => { tarayiciBasarisiz = Boolean(v); },
      dahiliHazirAyarla: v => { dahiliHazir = Boolean(v); },
      oynaticiAyarla: a => { oynatici = a; kilitAcildi = true; },
      dahiliSentezleAyarla: fn => { dahiliSentezOverride = fn; },
    },
  };

  globalThis.sesMotoru = sesMotoru;
  if (typeof module !== 'undefined' && module.exports) module.exports = sesMotoru;
})();
