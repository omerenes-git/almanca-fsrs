'use strict';

globalThis.almancaAtlas = (() => {
  // İşaretler, atlas.webp üzerindeki binaların tabanlarına göre normalize edildi.
  const duraklar = [
    { ad: 'Berlin', seviye: 'A1', dosya: 'berlin', x: .81, y: .36 },
    { ad: 'Hamburg', seviye: 'A2', dosya: 'hamburg', x: .41, y: .20 },
    { ad: 'München', seviye: 'B1', dosya: 'munih', x: .77, y: .72 },
    { ad: 'Frankfurt', seviye: 'B2', dosya: 'frankfurt', x: .19, y: .54 },
  ];
  function sehirler(veri) {
    return duraklar.map(s => ({
      ...s, uniteler: [...veri].filter(u => u.seviye === s.seviye).sort((a,b) => a.no - b.no),
    })).filter(s => s.uniteler.length);
  }
  function sec(grup, uid) {
    return grup.find(u => u.id === uid) || grup.find(u => !u.pasif && u.durum === 'devam')
      || grup.find(u => !u.pasif && u.durum === 'yeni') || grup.find(u => !u.pasif) || grup[0];
  }
  function kisaAd(u) {
    return u.baslik.replace(/^Ünite\s+\d+\s*[—–-]\s*/, '').replace(/\s*\([AB][12]\)$/, '');
  }
  const ikon = yol => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="' + yol + '"/></svg>';
  const ileri = ikon('M3 12h18m-7-7 7 7-7 7');
  const liste = ikon('M2 5h3m3 0h14M2 12h3m3 0h14M2 19h3m3 0h14') + 'Ünite listesi';
  const aralik = s => s.uniteler[0].no + '–' + s.uniteler.at(-1).no;

  function gorsel(ad, tema = document.documentElement.dataset.theme) {
    return './' + ad + (tema === 'dark' ? '-aksam' : '') + '.webp';
  }
  function temaGuncelle(tema) {
    const resim = document.querySelector('.atlas [data-gorsel]');
    if (resim) resim.src = gorsel(resim.dataset.gorsel, tema);
  }
  function goster(app, veri, uid, islem) {
    const {esc} = islem;
    const tum = sehirler(veri);
    const ilk = tum.find(s => s.uniteler.some(u => u.id === uid));
    const bul = s => app.querySelector(s);
    const bagla = () => {
      bul('.atlas-liste').onclick = islem.onListe;
      window.scrollTo(0,0);
    };
    function genel() {
      islem.onSec(null);
      app.innerHTML = `<section class="atlas">
        <div class="atlas-sol">
          <h1>Üniteler</h1>
          <p>${tum.length} şehir · ${tum.reduce((n,s) => n+s.uniteler.length, 0)} ünite</p>
          <div class="atlas-sehirler">${tum.map(s => {
            const gorulen = s.uniteler.reduce((n,u) => n+u.gorulen,0);
            const toplam = s.uniteler.reduce((n,u) => n+u.toplam,0);
            return `<button data-sehir="${s.seviye}">
              <b>${s.seviye}</b><span>${s.ad}<small>${aralik(s)}. üniteler</small></span>
              <span class="atlas-yuzde" title="${gorulen} / ${toplam} kart görüldü">%${Math.round(100*gorulen/(toplam||1))}</span>${ileri}
            </button>`;
          }).join('')}</div>
          <button class="atlas-liste">${liste}</button>
        </div>
        <div class="atlas-sag">
          <almanca-harita>
            <img data-gorsel="atlas" src="${gorsel('atlas')}" alt="" draggable="false">
            <canvas tabindex="0" aria-label="Almanya haritası. Sürükleyin veya yön tuşlarıyla döndürün."></canvas>
            ${tum.map(s => `<button class="atlas-pin" data-sehir="${s.seviye}" style="left:${s.x*100}%;top:${s.y*100}%"><span>${s.ad}</span></button>`).join('')}
            <div class="atlas-kamera" hidden>
              <button aria-label="Uzaklaştır" data-zoom="-1">−</button>
              <button aria-label="Yakınlaştır" data-zoom="1">+</button>
              <button aria-label="Görünümü sıfırla" data-zoom="0">${ikon('M3 4v6h6M3 10a9 9 0 1 1 1 7')}</button>
            </div>
          </almanca-harita>
        </div>
      </section>`;
      bagla();
      app.querySelectorAll('[data-sehir]').forEach(b => {
        b.onclick = () => {
          detay(tum.find(s => s.seviye === b.dataset.sehir));
          bul('.atlas-geri').focus({ preventScroll:true });
        };
      });
    }
    function detay(s, id) {
      let u = sec(s.uniteler, id);
      app.innerHTML = `<section class="atlas atlas-detay">
        <img class="atlas-foto" data-gorsel="${s.dosya}" src="${gorsel(s.dosya)}" alt="">
        <div class="atlas-sol">
          <button class="atlas-geri">${ikon('M16 2 6 12l10 10')}Tüm şehirler</button>
          <h1>${s.ad}</h1>
          <p>${s.seviye}　·　${aralik(s)}. üniteler</p>
          <div class="atlas-uniteler" role="group" aria-label="${s.ad} üniteleri">
            ${s.uniteler.map(k => `<button class="atlas-satir" title="${esc(k.baslik)}">
              <b>${k.no}</b><span>${esc(kisaAd(k))}</span>
              ${k.pasif ? '<small>Kapalı</small>' : k.durum === 'olgun' ? '<span aria-label="Pekişti">'+ikon('M2 12l7 7L22 5')+'</span>' : '<i></i>'}
            </button>`).join('')}
          </div>
          <div class="atlas-durum" aria-live="polite"></div>
          <button class="atlas-calis"></button>
          <div class="atlas-arac"><button class="atlas-konu">Konu anlatımı</button>
            <button class="atlas-kelime">Kelimeler</button>
            <button class="atlas-liste">${liste}</button></div>
        </div>
      </section>`;
      bagla();
      const satirlar = app.querySelectorAll('.atlas-satir');
      const kutu = bul('.atlas-uniteler');
      function guncelle(ilkAc) {
        islem.onSec(u.id);
        const i = s.uniteler.indexOf(u);
        satirlar.forEach((b,j) => b.setAttribute('aria-pressed', String(i === j)));
        const satir = satirlar[i];
        if (ilkAc) kutu.scrollTop = satir.offsetTop - (kutu.clientHeight-satir.offsetHeight)/2;
        bul('.atlas-durum').textContent = u.gorulen+'/'+u.toplam+' kart görüldü · '+u.vade+' tekrar · Pratik sonuçları kaydedilmez.';
        bul('.atlas-calis').innerHTML = 'Kısa pratik' + ileri;
        bul('.atlas-kelime').hidden = !u.kelimeSay;
      }
      satirlar.forEach((b,i) => b.onclick = () => { u = s.uniteler[i]; guncelle(false); });
      bul('.atlas-calis').onclick = () => islem.onCalis(u.id);
      bul('.atlas-konu').onclick = () => islem.onKonu(u.id);
      bul('.atlas-kelime').onclick = () => islem.onKelimeler(u.id);
      bul('.atlas-geri').onclick = () => {
        genel();
        bul('[data-sehir="'+s.seviye+'"]').focus({ preventScroll:true });
      };
      guncelle(true);
    }
    if (ilk) detay(ilk, uid);
    else genel();
  }

  // Kabartma yüksekliği temsili. Kıyı çizgisi, Alpler ve dört şehir aynı ağda.
  function yukseklik(x, y) {
    const tepe = (a,b,w,h) => Math.exp(-(((x-a)/w)**2 + ((y-b)/h)**2));
    const kara = tepe(.50,.46,.48,.55);
    return .12*kara + .09*tepe(.47,.79,.32,.065)*(1+.18*Math.sin(75*x))
      + .04*tepe(.25,.34,.14,.08) + .05*tepe(.85,.17,.13,.14)
      + .065*tepe(.24,.48,.12,.10) + .045*tepe(.69,.67,.11,.08)
      + .04*tepe(.46,.15,.11,.08) + .04*tepe(.80,.31,.13,.10);
  }

  async function model(el) {
    // Three.js dokuyu img.width ile ayırır. Sayfadaki CSS ölçüleri yerine
    // özgün piksel boyutunu kullanmak için görseli belge dışında çözüyoruz.
    const kaynak = el.querySelector('img'), canvas = el.querySelector('canvas');
    const img = new Image();
    img.src = kaynak.src;
    const [T] = await Promise.all([import('./three.module.js'), img.decode()]);
    if (!el.isConnected || !canvas.getContext('webgl2', { alpha:true, antialias:true })) return;
    const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
    const sahne = new T.Scene();
    const kamera = new T.OrthographicCamera(-.5,.5, .5,-.5,.1,10);
    kamera.position.z = 2;
    const doku = new T.Texture(img);
    doku.colorSpace = T.SRGBColorSpace;
    doku.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    doku.needsUpdate = true;
    const geometri = new T.PlaneGeometry(1,1,120,144);
    const p = geometri.attributes.position;
    for (let i=0;i<p.count;i++) p.setZ(i, yukseklik(p.getX(i)+.5, .5-p.getY(i)));
    const yuzey = new T.Mesh(geometri, new T.MeshBasicMaterial({map:doku}));
    sahne.add(yuzey);
    const isaretler = [...el.querySelectorAll('.atlas-pin')].map(b => {
      const {x,y} = duraklar.find(s => s.seviye === b.dataset.sehir);
      return { b, nokta:new T.Vector3(x-.5, .5-y, yukseklik(x,y)) };
    });
    const sinir = (x,min,max) => Math.max(min,Math.min(max,x));
    let yatay = 0, dikey = 0, zoom = 1;
    function ciz() {
      yatay = sinir(yatay, -.42, .42);
      dikey = sinir(dikey, -.38, .38);
      zoom = sinir(zoom, .85, 1.24);
      yuzey.rotation.set(dikey, yatay, yatay*.3);
      kamera.zoom = zoom;
      kamera.updateProjectionMatrix();
      renderer.render(sahne,kamera);
      for (const {b,nokta} of isaretler) {
        const {x,y} = yuzey.localToWorld(nokta.clone()).project(kamera);
        b.classList.toggle('kenarda', Math.abs(x) > .68 || y > .7);
        b.style.left = (1+x)*50+'%';
        b.style.top = (1-y)*50+'%';
      }
    }
    // Yeni doku yüklenince aynı kamera ve işaretlerle devam et.
    img.onload = () => { doku.needsUpdate = true; ciz(); };
    kaynak.onload = () => { if (img.src !== kaynak.src) img.src = kaynak.src; };
    kaynak.onload();
    const boyut = new ResizeObserver(() => {
      if (!el.isConnected) return;
      renderer.setSize(el.clientWidth,el.clientHeight,false);
      ciz();
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    boyut.observe(el);
    canvas.onpointerdown = e => {
      canvas.setPointerCapture(e.pointerId);
      const {clientX,clientY} = e, basX = yatay, basY = dikey;
      canvas.onpointermove = olay => {
        yatay = basX + 1.5*(olay.clientX-clientX)/el.clientWidth;
        dikey = basY + 1.5*(olay.clientY-clientY)/el.clientHeight;
        ciz();
      };
    };
    canvas.onlostpointercapture = () => { canvas.onpointermove = null; };
    canvas.onkeydown = e => {
      const adim = {ArrowLeft:[-.1,0], ArrowRight:[.1,0], ArrowUp:[0,-.1], ArrowDown:[0,.1]}[e.key];
      if (!adim) return;
      e.preventDefault();
      yatay += adim[0];
      dikey += adim[1];
      ciz();
    };
    el.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => {
      const adim = Number(b.dataset.zoom);
      if (adim) zoom += adim*.08;
      else { zoom=1; yatay=dikey=0; }
      ciz();
    });
    const kontrol = el.querySelector('.atlas-kamera');
    kontrol.hidden = false;
    el.classList.add('hazir');
    el.temizle = () => {
      kaynak.onload = img.onload = null;
      boyut.disconnect();
      geometri.dispose();
      doku.dispose();
      yuzey.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
    canvas.addEventListener('webglcontextlost', () => {
      if (!el.isConnected) return;
      el.classList.remove('hazir');
      kontrol.hidden = true;
      for (const {b,nokta} of isaretler) {
        b.classList.remove('kenarda');
        b.style.left = (nokta.x+.5)*100+'%';
        b.style.top = (.5-nokta.y)*100+'%';
      }
    });
  }
  if (globalThis.customElements) customElements.define('almanca-harita', class extends HTMLElement {
    connectedCallback() { model(this).catch(() => this.temizle?.()); }
    disconnectedCallback() { this.temizle?.(); }
  });
  return {goster, sehirler, sec, kisaAd, gorsel, temaGuncelle};
})();
