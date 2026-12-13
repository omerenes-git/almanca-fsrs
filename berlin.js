'use strict';

// Bu cihazın oda tercihleri tekrar kaydına veya eşitlenen ayarlara girmez.
globalThis.berlinOda = (() => {
  const id = s => document.getElementById(s);
  const oku = (k, varsayilan) => {
    try { return localStorage.getItem(k) || varsayilan; } catch { return varsayilan; }
  };
  const hareket = matchMedia('(prefers-reduced-motion: reduce)');
  const ayarlar = `<section id="oda-ayarlar">
    <h2>Berlin’deki çalışma odan</h2>
    <label class="ayar">Karşılama adı<input id="oda-ad" maxlength="22" autocomplete="given-name" placeholder="Enes"></label>
    <label class="ayar">Tema<select id="oda-zaman"><option value="auto">Saate göre</option><option value="light">Gündüz</option><option value="dark">Gece</option></select></label>
    <label class="ayar">Pencere<select id="oda-pencere"><option value="auto">Saate göre</option><option value="kar">Kar</option><option value="yagmur">Yağmur</option><option value="sabit">Hareketsiz</option></select></label>
    <label class="ayar">Oda ayrıntısı<select id="oda-kalite"><option value="auto">Otomatik</option><option value="dusuk">Düşük</option><option value="yuksek">Yüksek</option><option value="sade">Sade</option></select></label>
    <label class="ayar">Yağmur sesi<select id="oda-ses"><option value="auto">Hafif</option><option value="orta">Orta</option><option value="yuksek">Yüksek</option></select></label>
    <small class="muted">Oda tercihleri bu cihazda saklanır. Otomatik görünüm sabah 06.00 ve akşam 18.00’de değişir.</small>
  </section>`;
  const alanlar = {ad:'berlin-ad', zaman:'almanca-tema', pencere:'berlin-hava', kalite:'berlin-kalite', ses:'berlin-ses'};
  function ayarBagla() {
    for (const [ad, anahtar] of Object.entries(alanlar)) {
      const el = id('oda-' + ad);
      el.value = oku(anahtar, ad === 'ad' ? 'Enes' : 'auto');
      el.addEventListener('change', () => {
        try { localStorage.setItem(anahtar, el.value.trim()); }
        catch { toast('Tercih bu cihazda saklanamadı.'); }
        guncelle();
      });
    }
  }

  // Masa lambası bir dönel yüzey, kavisli boru ve ağırlıklı tabandan oluşur.
  // Işık ve bakış açısı değişmediğinde GPU boşta kalır.
  function lamba(T, dugme, kalite) {
    const canvas = dugme.querySelector('canvas');
    const gl = canvas.getContext('webgl2', {alpha:true, antialias:true});
    if (!gl) throw new Error('WebGL2');
    const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(25,.8,.1,60);
    camera.position.set(0,2.25,10.6);
    camera.lookAt(0,2,0);
    const grup = new T.Group();
    scene.add(grup);
    const metal = new T.MeshStandardMaterial({color:0xe4ae68,roughness:.29,metalness:.83});
    const kenar = new T.MeshStandardMaterial({color:0xffce84,roughness:.17,metalness:.72});
    const ampul = new T.MeshBasicMaterial();
    // Yansıma için sabit bir stüdyo ışığı kuşağı.
    const bant = document.createElement('canvas');
    bant.width = 512; bant.height = 128;
    const ctx = bant.getContext('2d');
    const g = ctx.createLinearGradient(0,0,512,0);
    ['#211a18','#af835c','#201b16','#fff4d9','#453622','#201e21','#92aec8','#1d1717','#efe7d0','#7f5331','#211a18'].forEach((c,i) => g.addColorStop(i/10,c));
    ctx.fillStyle = g; ctx.fillRect(0,0,512,128);
    const env = new T.CanvasTexture(bant);
    env.mapping = T.EquirectangularReflectionMapping;
    env.colorSpace = T.SRGBColorSpace;
    scene.environment = env;

    function ekle(geo,mat,x,y,z=0) {
      const nesne = new T.Mesh(geo, mat);
      nesne.position.set(x,y,z);
      grup.add(nesne);
      return nesne;
    }
    const silindir = (r,h,x,y,m=metal) => ekle(new T.CylinderGeometry(r,r,h,64),m,x,y);
    silindir(.52,.135,1.05,.1);
    silindir(.51,.032,1.05,.18,kenar);
    silindir(.137,.16,1.05,.27);
    const yol = new T.CurvePath();
    const v = (x,y)=>new T.Vector3(x,y,0);
    yol.add(new T.LineCurve3(v(1.05,.3),v(1.05,3.28)));
    yol.add(new T.QuadraticBezierCurve3(v(1.05,3.28),v(1.05,3.9),v(.43,3.9)));
    yol.add(new T.LineCurve3(v(.43,3.9),v(-.49,3.9)));
    ekle(new T.TubeGeometry(yol,90,.045,16,false),metal,0,0);
    silindir(.128,.28,-.49,3.88);
    silindir(.18,.07,-.49,3.77,kenar);
    const kesit = [v(1.03,0),v(1.035,.046)];
    for(let i=0;i<=32;i++) {
      const a = i/32*Math.PI/2;
      kesit.push(v(1.035*Math.cos(a),.046+.56*Math.sin(a)));
    }
    ekle(new T.LatheGeometry(kesit,96),metal,-.49,3.14);
    silindir(1.037,.026,-.49,3.14,kenar);
    silindir(1.02,.02,-.49,3.122,ampul);
    scene.add(new T.HemisphereLight(0xfffaf2,0xa37754,1));
    const isik = new T.DirectionalLight(0xffecdb,3);
    isik.position.set(-3,6,4);
    scene.add(isik);
    const sicak = new T.PointLight(0xffae4a,7,6);
    sicak.position.set(-.49,2.86,.3);
    scene.add(sicak);
    let aci = 0, kare = 0;
    const ciz = () => {
      kare = 0;
      const acik = dugme.getAttribute('aria-pressed') === 'true';
      ampul.color.setHex(acik ? 0xfff4cb : 0x967550);
      sicak.intensity = acik ? 9 : 0;
      grup.rotation.y = -.09 + aci;
      renderer.render(scene,camera);
    };
    const yenile = () => { if (!kare) kare = requestAnimationFrame(ciz); };
    const boyut = new ResizeObserver(() => {
      renderer.setPixelRatio(Math.min(devicePixelRatio, kalite === 'dusuk' ? 1 : kalite === 'yuksek' ? 2.5 : 1.65));
      renderer.setSize(dugme.clientWidth, dugme.clientHeight,false);
      yenile();
    });
    boyut.observe(dugme);
    return {
      yenile,
      bak(x) { aci = x*.24; yenile(); },
      kapat() {
        cancelAnimationFrame(kare);
        boyut.disconnect();
        grup.children.forEach(x=>x.geometry.dispose());
        for(const m of [metal,kenar,ampul,env,renderer]) m.dispose();
        renderer.forceContextLoss();
      }
    };
  }

  function pencere(oda, kalite) {
    const canvas = id('oda-hava'), ctx = canvas.getContext('2d');
    const parcaciklar = Array.from({length:kalite === 'dusuk' ? 48 : 138}, () =>
      ({x:.44+Math.random()*.48, y:Math.random()*.6, hiz:.03+.14*Math.random(), r:.5+Math.random()}));
    let w,h,dx,dy,olcek,kare,once=0,gorunur=false,gecen=0;
    function olc() {
      w = canvas.width = canvas.clientWidth;
      h = canvas.height = canvas.clientHeight;
      const dar = w<=700;
      olcek = dar ? h*.68/1086 : Math.max(w/1448,h/1086);
      dx = (w-1448*olcek)*(dar?.91:w/h<=1.1?.78:.5);
      dy = dar ? 0 : (h-1086*olcek)*(w/h<=1.1?.5:.57);
      ctx.setTransform(olcek,0,0,olcek,dx,dy);
    }
    const hava = oku('berlin-hava','auto');
    function ciz(t) {
      kare = requestAnimationFrame(ciz);
      if(t-once<40) return;
      const dt = Math.min(t-once,100)/1000;
      once=t; gecen+=dt;
      ctx.clearRect(0,0,1448,1086);
      const kar = hava==='kar';
      if(kar || hava==='yagmur' || document.documentElement.dataset.theme==='dark'){
        for (const p of parcaciklar) {
          p.y=(p.y+p.hiz*dt*(kar?.42:1))%.6;
          const x=p.x*1448 + (kar ? Math.sin(gecen+p.x*300)*10 : 0);
          const y=p.y*1086;
          const gunduz = document.documentElement.dataset.theme==='light';
          if (gunduz ? x < 765 || (x>971 && x<1035) : x<637 || (x>748&&x<791) || (x>971&&x<1035)) continue;
          ctx.fillStyle=kar?'#fffcf4bb':'#e0f2ff66';
          ctx.beginPath();ctx.ellipse(x,y,p.r,p.r*(kar?1:2.7),.02,0,Math.PI*2);ctx.fill();
        }
      }
      // Kahve buharı, fincanın üzerindeki küçük alanda yükselir.
      for(let i=0;i<3;i++) {
        ctx.beginPath();
        for(let j=0;j<60;j++)ctx.lineTo(1142+7*i+Math.sin(j*.12-gecen*1.6+i)*j*.14,705-j);
        ctx.lineWidth=2+i;ctx.strokeStyle='rgba(255,244,217,.08)';ctx.stroke();
      }
    }
    function durum() {
      cancelAnimationFrame(kare);
      ctx.clearRect(0,0,1448,1086);
      if (gorunur && !document.hidden && !hareket.matches && hava!=='sabit' && kalite!=='sade') kare=requestAnimationFrame(ciz);
    }
    const izleyici = new IntersectionObserver(([e])=>{gorunur=e.isIntersecting;durum()});
    const boyut = new ResizeObserver(olc);
    boyut.observe(oda);izleyici.observe(oda);
    hareket.addEventListener('change',durum);
    document.addEventListener('visibilitychange',durum);
    return () => {
      izleyici.disconnect();boyut.disconnect();cancelAnimationFrame(kare);
      hareket.removeEventListener('change',durum);
      document.removeEventListener('visibilitychange',durum);
    };
  }

  // Ses yalnızca kullanıcı düğmeye dokununca başlar. Dosya veya mikrofon gerekmez.
  let ses;
  function sesiKes() {
    if (ses) ses.close().catch(()=>{});
    ses = null;
    const btn = id('oda-yagmur');
    if (btn) {
      btn.textContent = 'Yağmur sesini aç';
      btn.setAttribute('aria-pressed','false');
    }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) sesiKes(); });
  function yagmurSesi() {
    if (ses) return sesiKes();
    if (sessizModMu()) return toast('Önce sessiz modu kapat.');
    try {
      const ctx = ses = new (window.AudioContext || window.webkitAudioContext)();
      const kaynak = ctx.createBufferSource();
      const veri = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate);
      for (let kanal = 0; kanal < 2; kanal++) {
        const dizi = veri.getChannelData(kanal);
        let deger = 0;
        for (let i = 0; i < dizi.length; i++) {
          const rastgele = Math.random() * 2 - 1;
          deger = deger * .965 + rastgele * .18;
          dizi[i] = deger + rastgele * .1;
        }
      }
      kaynak.buffer = veri;
      kaynak.loop = true;
      const seviye = ctx.createGain();
      seviye.gain.value = 0;
      const miktar = {orta:.13, yuksek:.21}[oku('berlin-ses','auto')] || .065;
      seviye.gain.linearRampToValueAtTime(miktar,ctx.currentTime+.7);
      kaynak.connect(seviye).connect(ctx.destination);
      kaynak.start();
      const btn = id('oda-yagmur');
      btn.textContent = 'Yağmur sesini kapat';
      btn.setAttribute('aria-pressed','true');
    } catch { sesiKes(); toast('Bu cihazda yağmur sesi açılamadı.'); }
  }
  let aktif;
  function kapat(){sesiKes();aktif?.kapat();aktif=null}
  function guncelle() {
    const saat = new Date().getHours();
    const secim = oku('almanca-tema','auto');
    const koyu = secim==='dark' || (secim!=='light' && (saat<6 || saat>=18));
    const tema = koyu ? 'dark' : 'light';
    if (document.documentElement.dataset.theme !== tema) temaUygula(tema);
    if (id('oda-zaman')) id('oda-zaman').value = secim;
    if(aktif) aktif.isik(koyu);
    const selam = id('oda-selam');
    if(selam) selam.textContent=koyu?'Guten Abend,':saat<12||secim==='light'?'Guten Morgen,':'Guten Tag,';
  }
  function kur() {
    kapat();
    const dugme = id('oda-lamba'), oda=dugme.closest('.oda');
    const kalite = oku('berlin-kalite','auto');
    id('oda-isim').textContent = oku('berlin-ad','Enes').slice(0,22);
    id('oda-yagmur').onclick = yagmurSesi;
    const bitir = pencere(oda,kalite);
    let model,sonTema;
    function lambaAc(acik) {
      dugme.setAttribute('aria-pressed',String(acik));
      dugme.title=acik?'Lambayı kapat':'Lambayı aç';
      oda.classList.toggle('uyku',!acik && sonTema);
      model?.yenile();
    }
    const oturum = {
      isik(koyu) {
        if(sonTema===koyu)return;
        sonTema=koyu; lambaAc(koyu);
      },
      kapat(){bitir();model?.kapat()}
    };
    aktif = oturum;
    guncelle();
    dugme.onclick=()=>lambaAc(dugme.getAttribute('aria-pressed')!=='true');
    const sade=()=>{dugme.classList.add('sade');dugme.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10l4 10H3L7 3ZM12 13v8M6 21h12M17 13v4"/></svg>'};
    if(kalite==='sade') return sade();
    import('./three.module.js').then(T=>{
      if(aktif!==oturum)return;
      model=lamba(T,dugme,kalite);
      oda.onpointermove=e=>{
        if(!hareket.matches && e.pointerType==='mouse' && kalite!=='dusuk') model.bak(e.clientX/innerWidth-.5);
      };
      oda.onpointerleave=()=>model.bak(0);
    }).catch(sade);
  }
  guncelle();
  setInterval(guncelle,60000);
  return {kur,kapat,sesiKes,ayarlar,ayarBagla,guncelle};
})();
