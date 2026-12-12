// Ünite 22 — Wo oder wohin?  Sahne ve oynatıcı sadece ders açıkken yaşar.
(() => {
  'use strict';
  const ornekler = [
    { cumle: 'Das Buch liegt auf dem Tisch.', tr: 'Kitap masada.', kural: 'Konum　·　Dativ' },
    { cumle: 'Ich lege das Buch auf den Tisch.', tr: 'Kitabı masaya koyuyorum.', kural: 'Yön　·　Akkusativ' },
  ];
  const sure = 6;
  function yukseklik(yon, an) {
    const t = Math.min(1, an / 0.77);
    return yon ? 1 - t * t * (3 - 2 * t) : 0;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ornekler, yukseklik };
    return;
  }

  // Kitap bezinin dokuma deseni, kâğıt katmanları ve temas gölgesi.
  function doku(T, genislik, boy, boya) {
    const c = document.createElement('canvas');
    c.width = genislik;
    c.height = boy;
    boya(c.getContext('2d'), genislik, boy);
    const harita = new T.CanvasTexture(c);
    harita.colorSpace = T.SRGBColorSpace;
    harita.anisotropy = 4;
    return harita;
  }

  function kitapKur(T, tuval) {
    const renderer = new T.WebGLRenderer({ canvas: tuval, alpha: true, antialias: true });
    const sahne = new T.Scene(), kitap = new T.Group();
    const kamera = new T.OrthographicCamera(-3.65, 3.65, 4, -1.48, 1, 50);
    kamera.position.set(0, 4.6, 21);
    kamera.lookAt(0, 0, 0);
    const lamba = new T.DirectionalLight(0xffd898, 3.8);
    lamba.position.set(4, 4, 2);
    const kenar = new T.DirectionalLight(0xb5d9ff, 1.2);
    kenar.position.set(-4, 2, -6);
    sahne.add(kitap, lamba, kenar, new T.HemisphereLight(0xffefde, 0x784632, 1.05));

    const yansima = new T.PointLight(0xffdf99, 13);
    yansima.position.set(3.2, 3.7, -1);
    sahne.add(yansima);

    const bez = doku(T, 768, 1024, (c, w, h) => {
      const p = c.createImageData(w, h);
      for (let y = 0; y < h; ++y) for (let x = 0; x < w; ++x) {
        const i = (y * w + x) * 4;
        const isik = 0.19 + Math.random() * 0.78 + (x % 4 + y % 4) * 0.135;
        p.data[i] = 39 * isik;
        p.data[i + 1] = 60 * isik;
        p.data[i + 2] = 48 * isik;
        p.data[i + 3] = 255;
      }
      c.putImageData(p, 0, 0);
      c.strokeStyle = '#111c17';
      c.lineWidth = 6;
      c.strokeRect(44, -8, 2, h + 16);
      c.strokeStyle = '#829072';
      c.lineWidth = 2;
      c.strokeRect(49, -8, 1, h + 16);
      c.strokeStyle = '#b49a5b';
      c.strokeRect(86, 38, w - 122, h - 76);
      c.strokeRect(94, 46, w - 138, h - 92);
    });
    const kagit = doku(T, 512, 256, (c, w, h) => {
      for (let y = 0; y < h; ++y) {
        const a = 0.52 + 0.53 * Math.random() - 0.27 * Math.pow(Math.abs(y / 128 - 1), 4);
        c.fillStyle = 'rgb(' + [236*a, 185*a, 133*a].join(',') + ')';
        c.fillRect(0, y, w, 1);
      }
      const kenarGolge = c.createLinearGradient(0, 0, w, 0);
      kenarGolge.addColorStop(0, '#2b1005ba');
      kenarGolge.addColorStop(0.24, '#1a090132');
      kenarGolge.addColorStop(1, '#f798420c');
      c.fillStyle = kenarGolge;
      c.fillRect(0, 0, w, h);
    });
    const kumas = new T.MeshStandardMaterial({ map: bez, bumpMap: bez, bumpScale: 0.34, roughness: 0.51 });
    const sirt = new T.MeshStandardMaterial({ color: 0x1b3026, roughness: 0.69, bumpMap: bez, bumpScale: 0.26 });
    const sayfa = new T.MeshStandardMaterial({ map: kagit, roughness: 0.98 });
    const altin = new T.MeshStandardMaterial({ color: 0xe29833, bumpMap: bez, bumpScale: 0.23, metalness: 0.28, roughness: 0.45, side: T.DoubleSide });
    function parca(geometri, malzeme, x, y, z) {
      const nesne = new T.Mesh(geometri, malzeme);
      nesne.position.set(x, y, z);
      kitap.add(nesne);
      return nesne;
    }

    // Cilt kapaklarının yuvarlatılmış kenarları ve dokunun yönü.
    const cerceve = new T.Shape();
    cerceve.moveTo(-1.86, -2.56);
    cerceve.lineTo(1.86, -2.56);
    cerceve.lineTo(1.86, 2.56);
    cerceve.lineTo(-1.86, 2.56);
    cerceve.closePath();
    const kapak = new T.ExtrudeGeometry(cerceve, { depth: 0.035, bevelSize: 0.038, bevelThickness: 0.032, bevelSegments: 4 });
    const { position, uv } = kapak.attributes;
    for (let i = 0; i < position.count; ++i) {
      uv.setXY(i, position.getX(i)/3.8 + 0.5, position.getY(i)/5.2 + 0.5);
    }
    for (const y of [0.033, 0.667]) parca(kapak, [kumas, sirt], 0, y, 0).rotation.x = -Math.PI/2;
    parca(new T.BoxGeometry(3.64, 0.55, 5.02), sayfa, -0.02, 0.367, 0);
    const omurga = parca(new T.CylinderGeometry(0.36, 0.36, 5.16, 40), sirt, -1.78, 0.367, 0);
    omurga.rotation.x = Math.PI/2;
    omurga.scale.x = 0.66;
    for (const z of [-2.22, -2.13, 2.13, 2.22]) {
      const bant = parca(new T.CylinderGeometry(0.365, 0.365, 0.026, 40), altin, -1.78, 0.367, z);
      bant.rotation.x = Math.PI/2;
      bant.scale.x = 0.66;
    }

    // Kurdele, sayfaların arasından masaya yumuşak bir yay çizerek iner.
    const kurdele = new T.PlaneGeometry(0.27, 1, 4, 24);
    const dugum = kurdele.attributes.position;
    for (let i = 0; i < dugum.count; ++i) {
      const t = 0.5 - dugum.getY(i), x = dugum.getX(i);
      const y = 0.38 / (1 + Math.exp(13 * (t - 0.43)));
      dugum.setXYZ(i, x - 1.27 + 0.19*t*t, 0.014 + y + 0.012*Math.cos(x*22), 2.46 + 0.78*t + (t === 1 ? Math.abs(x) * 0.6 : 0));
    }
    kurdele.computeVertexNormals();
    parca(kurdele, altin, 0, 0, 0);

    const golgeDoku = doku(T, 512, 512, c => {
      c.fillStyle = '#100703';
      c.shadowColor = '#100703';
      c.shadowBlur = 38;
      c.fillRect(82, 75, 348, 362);
      c.shadowBlur = 10;
      c.fillRect(82, 75, 348, 362);
    });
    const golge = new T.Mesh(new T.PlaneGeometry(5.64, 7.33),
      new T.MeshBasicMaterial({ map: golgeDoku, transparent: true, depthWrite: false }));
    golge.geometry.rotateX(-Math.PI/2);
    sahne.add(golge);
    let w, h;
    function ciz(aci, havada, vurgu) {
      if (w !== tuval.clientWidth || h !== tuval.clientHeight) {
        w = tuval.clientWidth;
        h = tuval.clientHeight;
        if (!w || !h) return;
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 1600/w));
        renderer.setSize(w, h, false);
        kamera.top = 7.3 * h/w + kamera.bottom;
        kamera.updateProjectionMatrix();
      }
      // Yüksekteyken masanın arka ucuna doğru uzaklaşır.
      const kuculme = havada * 0.17;
      kitap.scale.setScalar(1 - kuculme);
      kitap.position.set(0.52 * havada, havada * Math.max(0.35, kamera.top - 1.76), 0);
      kitap.rotation.y = golge.rotation.y = aci - havada * 0.28;
      kitap.rotation.z = -havada * 0.085;
      golge.position.x = -0.13 + havada * 0.23;
      golge.material.opacity = 0.86 - havada * 0.5;
      lamba.intensity = 3 + vurgu;
      yansima.position.x = 3.2 - vurgu * 1.5;
      renderer.render(sahne, kamera);
    }
    function temizle() {
      const malzemeler = new Set();
      sahne.traverse(n => {
        n.geometry?.dispose();
        if (n.material) [n.material].flat().forEach(m => malzemeler.add(m));
      });
      malzemeler.forEach(m => { m.map?.dispose(); m.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
    }
    return { ciz, temizle };
  }

  const ikon = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  const eylemler = {
    'Yeniden oynat': ikon('M21 4v6h-6 M21 10a9 9 0 1 0 -1 7'),
    'Duraklat': ikon('M8 5v14 M16 5v14'),
    'Oynat': ikon('M6 4v16l14-8z'),
  };
  globalThis.gramerAc = function () {
    if (document.querySelector('.gramer[open]')) return;
    const pencere = document.createElement('dialog');
    pencere.className = 'gramer';
    pencere.setAttribute('aria-labelledby', 'gramer-baslik');
    pencere.innerHTML = `
      <div class="gr-sahne">
        <button class="gr-kapat" aria-label="Dersi kapat" title="Dersi kapat (Esc)">${ikon('M5 5l14 14 M19 5L5 19')}</button>
        <div class="gr-kitap" tabindex="0" role="slider" aria-label="Kitabı döndür" aria-valuemin="0" aria-valuemax="360" title="Sürükleyerek veya yön tuşlarıyla döndür">
          <canvas aria-hidden="true"></canvas>
          <svg class="gr-ok" viewBox="0 0 110 38" fill="none" stroke="currentColor" aria-hidden="true"><path d="M63 5C-32 1 -6 31 60 33S114 10 80 9 M58 1l7 4-8 4"/></svg>
        </div>
        <div class="gr-metin">
          <strong>Ünite 22</strong>
          <h2 id="gramer-baslik" lang="de">Wo oder wohin?</h2>
          <div class="gr-sec" role="group" aria-label="Soru" lang="de">
            <button autofocus>Wo?</button><button>Wohin?</button>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div class="gr-ornek" lang="de"></div>
            <div class="gr-tr"></div><div class="gr-kural"></div>
          </div>
        </div>
        <span class="gr-durum" role="status"></span>
      </div>
      <div class="gr-cubuk">
        <button class="gr-oynat"></button>
        <input type="range" min="0" max="6" value="6" step="0.1" aria-label="Ders süresi (saniye)">
        <span class="gr-sure"></span>
        <button class="gr-ses" aria-label="Almanca cümleyi dinle" title="Almanca cümleyi dinle">${ikon('M3 9h4l6-5v16l-6-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14')}</button>
      </div>`;
    const bul = s => pencere.querySelector(s);
    const kitap = bul('.gr-kitap'), zaman = bul('input'), oynat = bul('.gr-oynat');
    const secimler = [...pencere.querySelectorAll('.gr-sec button')];
    const azalt = matchMedia('(prefers-reduced-motion: reduce)');
    const denetim = new AbortController(), signal = denetim.signal;
    let yon = 0, derece = 46, gecen = sure, son, raf, model, konusma;
    function ciz() {
      const an = gecen / sure;
      const yukari = yukseklik(yon, an);
      model?.ciz(derece * Math.PI/180, yukari, 2 * Math.sin(Math.PI*an));
      kitap.style.setProperty('--aci', derece + 'deg');
      bul('.gr-ok').style.opacity = yukari > 0.01 ? '0' : '1';
      kitap.style.setProperty('--yukari', -yukari * 38 + '%');
      kitap.setAttribute('aria-valuenow', Math.round(derece));
      zaman.value = gecen;
      bul('.gr-sure').textContent = '0:0' + Math.floor(gecen) + ' / 0:06';
    }
    function durum(metin) {
      oynat.innerHTML = eylemler[metin] + '<span>' + metin + '</span>';
      oynat.setAttribute('aria-label', metin);
    }
    function dur() {
      cancelAnimationFrame(raf);
      raf = null;
      durum(gecen >= sure ? 'Yeniden oynat' : 'Oynat');
    }
    function kare(simdi) {
      gecen = Math.min(sure, gecen + Math.max(0, simdi - son)/1000);
      son = simdi;
      ciz();
      if (gecen >= sure) dur();
      else raf = requestAnimationFrame(kare);
    }
    function basla() {
      if (gecen >= sure) gecen = 0;
      durum('Duraklat');
      son = performance.now();
      raf = requestAnimationFrame(kare);
    }
    function sustur() {
      if (!konusma) return;
      konusma = null;
      if (globalThis.sesMotoru) globalThis.sesMotoru.durdur();
      else globalThis.speechSynthesis?.cancel();
    }
    function sec(i) {
      sustur();
      yon = i;
      secimler.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
      const ornek = ornekler[i];
      bul('.gr-ornek').innerHTML = ornek.cumle.replace(/ auf (dem|den)/, ' <br>auf <em>$1</em>');
      bul('.gr-tr').textContent = ornek.tr;
      bul('.gr-kural').textContent = ornek.kural;
      bul('.gr-durum').textContent = '';
      gecen = sure;
      dur();
      if (!azalt.matches && (model || kitap.classList.contains('gr-yedek'))) basla();
      ciz();
    }
    secimler.forEach((b, i) => b.onclick = () => sec(i));
    oynat.onclick = () => raf ? dur() : basla();
    zaman.oninput = () => { gecen = +zaman.value; dur(); ciz(); };
    bul('.gr-ses').onclick = () => {
      const ornek = konusma = ornekler[yon];
      bul('.gr-durum').textContent = '';
      globalThis.seslendir(ornek.cumle, 0.95, { onBitti: ({ ok, kaynak }) => {
        if (konusma !== ornek) return;
        konusma = null;
        if (!ok) bul('.gr-durum').textContent = kaynak === 'sessiz' ? 'Sessiz mod açık.' : 'Almanca ses kullanılamıyor.';
      }});
    };

    let tut;
    kitap.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      tut = e.clientX;
      kitap.setPointerCapture(e.pointerId);
    };
    kitap.onpointermove = e => {
      if (!kitap.hasPointerCapture(e.pointerId)) return;
      derece = (derece + (e.clientX - tut)*300/kitap.clientWidth + 360) % 360;
      tut = e.clientX;
      ciz();
    };
    kitap.onkeydown = e => {
      const acilar = { ArrowLeft: -12, ArrowRight: 12, ArrowUp: 12, ArrowDown: -12 };
      if (e.key === 'Home') derece = 0;
      else if (e.key === 'End') derece = 360;
      else if (acilar[e.key]) derece = (derece + acilar[e.key] + 360) % 360;
      else return;
      e.preventDefault();
      ciz();
    };
    // Konu anlatımındaki Esc ve oynatıcı kısayolları arka planda çalışmamalı.
    pencere.onkeydown = e => e.stopPropagation();
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        pencere.close();
      }
    }, { capture: true, signal });
    bul('.gr-kapat').onclick = () => pencere.close();
    document.addEventListener('visibilitychange', () => { if (document.hidden) dur(); }, { signal });
    azalt.addEventListener('change', () => { if (azalt.matches) dur(); }, { signal });
    const boyut = new ResizeObserver(ciz);
    pencere.onclose = () => {
      denetim.abort();
      dur();
      sustur();
      boyut.disconnect();
      model?.temizle();
      pencere.remove();
    };
    document.body.appendChild(pencere);
    pencere.showModal();
    boyut.observe(kitap);
    sec(0);
    import('./three.module.js').then(T => {
      if (!pencere.open) return;
      model = kitapKur(T, bul('canvas'));
      if (yon && !azalt.matches && gecen === sure && !raf) basla();
      ciz();
    }).catch(() => {
      // WebGL kapalıyken de yön ve konum örnekleri oynatılabilir.
      kitap.classList.add('gr-yedek');
    });
  };
})();
