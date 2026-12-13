'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const no=n=>String(n+1).padStart(2,'0');
const saat=['08.00','09.00','11.00','12.00','22.00'];
const durak=['Sesli mesaj','Tramvay','Kelime molası','Sohbet','Akşam notu'];
let timer;
function bildir(s) {
  $('#notice').textContent=s;
  clearTimeout(timer);
  timer=setTimeout(()=>$('#notice').textContent='',4200);
}
function oku(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function yaz(k,s) {
  try { localStorage.setItem(k,s); } catch { bildir('Tarayıcı kayıt yapamadı. İlerleme bu sayfada kalacak.'); }
}
const key='hikaye-defteri-v1';
let log=[];
try { log=JSON.parse(oku(key)||'[]'); } catch { bildir('Defter okunamadı.'); }
const sessiz=()=>oku('almanca-sessiz-mod')==='1';
globalThis.sessizModMu=sessiz;
sesMotoru.baslat();
let d=Number(oku('hikaye-secim'))||0;
let ders, kart, i, ekran, hedef, sonuc, ipucu, dinlendi, tur=false;
let oturum=[], geriDon, gece=(oku('hikaye-tema')||oku('almanca-tema')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'))==='dark';
const benim=(n=d)=>log.filter(x=>x.d===n);
const vade=n=>sira(benim(n),gun());
const gunAdi=g=>new Date(g*86400000).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const btn=(id,text,cls='')=>`<button id="${id}" class="${cls}">${text}</button>`;
const ileri=(text)=>btn('next',text+' <span aria-hidden="true">→</span>','primary');
function tasarim(t) {
  document.body.dataset.style=t;
  for(const b of document.querySelectorAll('[data-style]')) if(b.tagName==='BUTTON') b.setAttribute('aria-pressed',b.dataset.style===t);
  yaz('hikaye-gorunum',t);
}
function isik() {
  document.body.classList.toggle('night',gece);
  $('#theme').innerHTML=`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6">${gece?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>':'<path d="M21 14a9 9 0 0 1-11-11A9 9 0 1 0 21 14Z"/>'}</svg>`;
}
let yagmur;
function ortam() {
  if(yagmur) { yagmur.close(); yagmur=null; }
  else {
    if(sessiz()) return bildir('Sessiz mod açık.');
    if(!window.AudioContext) return bildir('Ortam sesi desteklenmiyor.');
    yagmur=new AudioContext();
    const ses=yagmur.createBufferSource(), filtre=yagmur.createBiquadFilter();
    ses.buffer=yagmur.createBuffer(1,yagmur.sampleRate*5,yagmur.sampleRate);
    const veri=ses.buffer.getChannelData(0);
    for(let j=0;j<veri.length;j++) veri[j]=(Math.random()-.5)*.13;
    filtre.frequency.value=950;
    ses.connect(filtre).connect(yagmur.destination);
    ses.loop=true; ses.start();
  }
  document.body.classList.toggle('rain',!!yagmur);
  $('#weather').setAttribute('aria-pressed',!!yagmur);
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden && yagmur) ortam(); });
function sec(n) { d=n; ders=dersler[d]; kart=[...kartlar(ders),ekKart(ders)]; }
function goster(ad,html) {
  kaydiBirak();
  ekran=ad;
  sesMotoru.durdur();
  $('#app').innerHTML=html;
  $('#app').focus({preventScroll:true});
  window.scrollTo(0,0);
}
function ana() {
  const tekrar=tur?null:vade(d);
  const basla=tekrar===null?'Hikâyeye başla':kart[tekrar].tur+' · Hatırla';
  const bekleyen=dersler.filter((_,n)=>vade(n)!==null).length;
  goster('ana',`<section class="hero photo">
    <div class="intro">
      <div class="label"><b>${ders.seviye}</b> Hikâye ${no(d)} / 08</div>
      <h1>${ders.ad}</h1>
      <p class="amac">${ders.hedef}</p>
      <p class="konu">${ders.konu} · 5 kısa adım</p>
      ${ileri(basla)}
    </div>
    <div class="postal"><span>${ders.yer}</span></div>
    <div class="location">⌖ &nbsp; ${ders.yer} &nbsp; · &nbsp; Berlin</div>
    <ol class="line">${durak.map((a,n)=>`<li><time>${saat[n]}</time><span>${a}</span></li>`).join('')}</ol>
  </section>
  ${bekleyen && !tur?btn('due',bekleyen+' hikâyede hatırlama zamanı →','text'):''}`);
  $('#next').onclick=()=>{
    if(tur) return turGoster(1);
    hedef=vade(d);
    oturum=[];
    soru(hedef??0);
  };
  if($('#due')) $('#due').onclick=hikayeler;
}
function cerceve(etiket,html,ad) {
  const mevcut=Math.min(i,4);
  goster(ad,`<section class="work step${mevcut}">
    <aside class="photo"><div class="stamp"><span>${saat[mevcut]} · ${ders.yer}</span><strong>${ders.ad}</strong></div></aside>
    <article>
      <div class="top">${btn('back','← Hikâye')}<span>${hedef===null?no(mevcut)+' / 05':'Tekrar'}</span></div>
      <div class="label">${etiket}</div>${html}
    </article>
  </section>`);
  $('#back').onclick=()=>tur?turGoster(0):ana();
}
function ses(metin,bitis) {
  if(sessiz()) return bildir('Sessiz mod açık. Metni okuyarak devam edebilirsin.');
  sesMotoru.seslendir(metin,.92,{onBitti:r=>{
    if(r.ok) bitis?.();
    else if(!r.iptal) bildir('Ses oynatılamadı. Metni açabilir veya Ayarlar’dan Almanca ses seçebilirsin.');
  }});
}
let kayitci, sesAdresi, kayitSure;
function kayitDurdur() {
  clearTimeout(kayitSure);
  if(kayitci?.state==='recording') kayitci.stop();
  kayitci?.stream.getTracks().forEach(t=>t.stop());
  if($('#mic')) $('#mic').textContent='Kendi sesini kaydet';
}
function kaydiBirak() {
  kayitDurdur();
  kayitci=null;
  $('audio')?.pause();
  if(sesAdresi) URL.revokeObjectURL(sesAdresi);
  $('audio')?.setAttribute('hidden','');
}
async function mikrofon() {
  if(kayitci?.state==='recording') return kayitDurdur();
  const b=$('#mic'), oynat=$('audio');
  kaydiBirak();
  sesMotoru.durdur();
  if(yagmur) ortam();
  b.disabled=true;
  let stream;
  try {
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(!b.isConnected||document.hidden) return stream.getTracks().forEach(t=>t.stop());
    const rec=new MediaRecorder(stream), parcalar=[];
    kayitci=rec;
    rec.ondataavailable=e=>parcalar.push(e.data);
    rec.onstop=()=>{
      stream.getTracks().forEach(t=>t.stop());
      if(rec!==kayitci||!oynat.isConnected) return;
      sesAdresi=URL.createObjectURL(new Blob(parcalar,{type:rec.mimeType}));
      oynat.src=sesAdresi; oynat.hidden=false;
    };
    rec.start();
    b.textContent='Kaydı durdur';
    kayitSure=setTimeout(kayitDurdur,30000);
  } catch {
    stream?.getTracks().forEach(t=>t.stop());
    bildir('Mikrofon açılmadı. Kayıt yapmadan da devam edebilirsin.');
  } finally { b.disabled=false; }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) kayitDurdur();});
window.addEventListener('pagehide',kaydiBirak);
function soru(n,yeniden=false) {
  i=n;
  ipucu=yeniden;
  dinlendi=false;
  const k=kart[i];
  let alan='';
  if(i===0) alan=`${btn('listen','▶ &nbsp; Mesajı dinle','primary')} ${btn('transcript','Metni aç','text')}<blockquote hidden lang="de">${k.metin}</blockquote>`;
  if(i===1||i===2) alan=`<blockquote lang="de">${k.metin}</blockquote>`;
  if(k.sec) {
    const sec=[...k.sec];
    if(i!==2) for(let j=2;j>0;j--) {
      const h=Math.floor(Math.random()*(j+1));
      [sec[j],sec[h]]=[sec[h],sec[j]];
    }
    alan+=`<div class="answers">${sec.map(a=>`<button data-answer ${i===0?'disabled':''}>${a}</button>`).join('')}</div>`;
  } else if(i===3) {
    alan+=`<p>Önce yüksek sesle cevapla. Sessiz ortamdaysan cümleyi içinden kur.</p>
      ${!sessiz()&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder?'<button class="text" id="mic">Kendi sesini kaydet</button><audio controls hidden></audio><small>En fazla 30 saniye. Kayıt bu ekrandan çıkınca silinir.</small>':''}
      ${btn('model','Örneği gör','primary')}
      <div hidden id="self"><blockquote lang="de">${k.cevap[0]}</blockquote>
      ${btn('listen','▶ Örneği dinle','text')}<p>Konuşma · Öz değerlendirme</p>
      ${btn('yes','Söyleyebildim','primary')} ${btn('no','Zorlandım','text')}</div>${btn('skip','Atla','text')}`;
  } else {
    alan+=`<form><input aria-label="Almanca cevabın" lang="de" placeholder="Almanca yaz…" required maxlength="280" autocomplete="off" autocapitalize="sentences" spellcheck="false">
    <div class="keys">${[...'äöüß'].map(a=>`<button type="button" data-key>${a}</button>`).join('')}</div>
    ${btn('check','Kontrol et →','primary')}</form>${btn('hint','İpucu al','text')}<p hidden id="tip">${ders.kural}</p>`;
  }
  cerceve(k.tur+(i===0?' · '+ders.kisi:''),`<h2>${k.soru}</h2>${alan}`,'soru');
  const ac=()=>document.querySelectorAll('[data-answer]').forEach(b=>b.disabled=false);
  const listen=$('#listen');
  if(listen) listen.onclick=()=>ses(k.metin||k.cevap[0],()=>{if(listen.isConnected){dinlendi=true;ac();}});
  if(i===0) {
    $('#transcript').onclick=()=>{ipucu=true; $('blockquote').hidden=false; $('#transcript').hidden=true; ac();};
    if(sessiz()) $('#transcript').click();
  }
  for(const b of document.querySelectorAll('[data-answer]')) b.onclick=()=>cevap(b.textContent);
  if(i===3) {
    if($('#mic')) $('#mic').onclick=mikrofon;
    $('#model').onclick=()=>{kayitDurdur(); $('#model').hidden=true; $('#self').hidden=false; };
    $('#yes').onclick=()=>cevap('Söyleyebildim',true);
    $('#no').onclick=()=>cevap('Zorlandım',false);
    $('#skip').onclick=()=>soru(4);
  }
  if(i>=4) {
    const input=$('input');
    $('form').onsubmit=e=>{e.preventDefault();if(input.value.trim()) cevap(input.value.trim());};
    $('#hint').onclick=()=>{ ipucu=true; $('#tip').hidden=false; $('#hint').hidden=true; };
    for(const b of document.querySelectorAll('[data-key]')) b.onclick=()=>{
      input.setRangeText(b.textContent,input.selectionStart,input.selectionEnd,'end'); input.focus();
    };
  }
}
function cevap(a,ok=dogru(kart[i],a)) {
  if(ekran!=='soru') return;
  if(tur) return turGoster(2);
  sonuc={i,d,g:gun(),a,ok,ipucu:ipucu||i===0&&!dinlendi};
  log.push(sonuc);
  oturum.push(sonuc);
  yaz(key,JSON.stringify(log));
  duzelt();
}
function duzelt() {
  const {ok,a}=sonuc,k=kart[i];
  const aciklama=i<2?k.metin:i===2?ders.adlik:i===3?'Bu adımda puanını kendin verdin.':ders.kural;
  const yanit=ok && i>=4?esc(a):k.cevap[0];
  const kelimeler=a.toLowerCase().replace(/[.,!?]/g,'').split(/\s+/);
  const isaretli=!ok&&i>=4?yanit.split(' ').map(w=>
    kelimeler.includes(w.toLowerCase().replace(/[.,!?]/g,''))?w:'<mark>'+w+'</mark>'
  ).join(' '):yanit;
  const baslik=i===3?'Öz değerlendirme':ok?'Doğru cevap':i>=4?'Örnekle karşılaştır':'Bir daha bakalım';
  cerceve(k.tur,`<h2>${baslik}</h2>
    ${!ok?`<p class="wrong">Senin yanıtın · ${esc(a)}</p>`:''}
    <blockquote lang="de">${isaretli}</blockquote>
    <p>${aciklama}</p>
    ${ileri(i>=4?'Kuralı incele':'Devam et')}
    ${!ok?btn('retry','Tekrar dene','text'):''}
    ${i>=4&&i<7&&!ok&&!tur?btn('extra','Başka cümle dene','text'):''}
    ${i>=4&&!ok?'<small>Yalnızca kayıtlı kalıplar otomatik tanınır. Farklı bir cümle de doğru olabilir.</small>':''}`,'duzelt');
  $('#next').onclick=()=>tur?turGoster(3):i>=4?kural():soru(i+1);
  if($('#extra')) $('#extra').onclick=()=>soru(7);
  if($('#retry')) $('#retry').onclick=()=>tur?turGoster(1):soru(i,true);
}
function kural() {
  cerceve('Dil bilgisi',`<h2>${ders.konu}</h2>
    <div id="words" lang="de"></div>
    ${btn('swap','⇄ &nbsp; Sırayı değiştir','text')}<p>${ders.kural}</p>
    ${ileri('Günü tamamla')}`,'kural');
  const words=$('#words');
  let pos=0;
  function diz() {
    const once=[...words.children].map(el=>[el.textContent.toLowerCase(),el.getBoundingClientRect()]);
    words.replaceChildren();
    ders.ornek[pos].forEach((a,j)=>{
      const el=document.createElement('span');
      el.textContent=j===0?a[0].toUpperCase()+a.slice(1):a;
      if(ders.vurgu.includes(j)) el.className='accent';
      words.append(el);
    });
    if(!once.length||matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for(const el of words.children) {
      const r=el.getBoundingClientRect(), old=once.find(x=>x[0]===el.textContent.toLowerCase())[1];
      el.animate([{transform:`translate(${old.x-r.x}px,${old.y-r.y}px)`},{transform:'none'}],{duration:450,easing:'ease-in-out'});
    }
  }
  diz();
  $('#swap').onclick=()=>{pos=1-pos;diz();};
  $('#next').onclick=()=>tur?turGoster(4):ozet();
}
function ozet() {
  const yanitlar=tur?[{i:4,ok:false}]:oturum;
  const ilk=yanitlar.filter((x,j)=>x.i!==3&&!x.ipucu&&yanitlar.findIndex(y=>y.i===x.i)===j);
  const sonraki=benim().find(x=>x.i===4&&x.ok);
  const hedefMetni=tur?'Yarın yeni bir cümleyle tekrar dene.':!sonraki?'Yazma adımını tekrar deneyebilirsin.':vade(d)!==null?'Bir hatırlama daha hazır.':
    [5,6].filter(j=>!benim().some(x=>x.i===j&&x.ok)).map(j=>gunAdi(Math.max(gun()+1,sonraki.g+(j===5?1:30)))+' · '+kart[j].tur).join('<br>')||'Her iki hatırlama da tamamlandı.';
  cerceve(tur?'Örnek oturum':'Oturum özeti',`<h2>${ders.ad}</h2>
    <p>${ilk.length?ilk.filter(x=>x.ok).length+' / '+ilk.length+' ilk denemede doğru':'Yardımsız ölçüm yok'}</p>
    <blockquote lang="de">${esc(sonuc.ok?sonuc.a:kart[i].cevap[0])}</blockquote>
    ${!tur && !sonuc.ok?'<small>Örnek yanıt</small>':''}
    <p>${hedefMetni}</p>${ileri('Hikâyelere dön')}${tur?'':btn('details','Defterim','text')}`,'ozet');
  $('#next').onclick=()=>tur?turGoster(0):ana();
  if($('#details')) $('#details').onclick=defter;
}
function panel(ad,html) {
  kayitDurdur();
  $('#dialogContent').innerHTML=`<h2 id="title">${ad}</h2>${html}`;
  $('dialog').showModal();
}
function hikayeler() {
  panel('Hikâyeler',dersler.map((a,n)=>`<button class="story" data-n="${n}"><b>${a.seviye}</b>
    <span>${a.ad}<small>${a.konu}</small></span><em>${vade(n)!==null?'Tekrar':benim(n).length?'Çalışıldı':''} →</em></button>`).join(''));
  for(const b of document.querySelectorAll('[data-n]')) b.onclick=()=>{
    $('dialog').close(); sec(+b.dataset.n); yaz('hikaye-secim',d); ana();
  };
}
function defter() {
  const hatalar=log.filter(x=>!x.ok);
  const satir=x=>`<div class="entry"><small>${gunAdi(x.g)} · ${dersler[x.d].ad} · ${kart[x.i].tur}${x.ipucu?' · destekli':''}</small>
    <span class="${x.ok?'':'wrong'}">${esc(x.a)}</span>
    ${!x.ok?`<p>${(x.i===7?ekKart(dersler[x.d]):kartlar(dersler[x.d])[x.i]).cevap[0]}</p><button class="text" data-review="${x.d}-${x.i}">Tekrar çalış →</button>`:''}</div>`;
  panel('Defterim',`<p>Yalnız bu tarayıcıdaki hikâyeler. Her gün ve soru için ilk deneme sayılır. İpuçları ve açılan ses metinleri hariç.</p>
    ${kart.map((k,j)=>{
      const [dogru,adet]=oran(log,j);
      return `<div class="metric"><span>${k.tur}${j===3?' · öz değerlendirme':''}</span><b>${adet?'%'+Math.round(dogru/adet*100)+' · '+dogru+'/'+adet:'—'}</b></div>`;
    }).join('')}
    <p>Yazma ve hatırlama puanı, örnek yanıtlarla eşleşmeyi gösterir.</p>
    <details><summary>Hatırlama takvimi</summary>
      ${dersler.map((ders,n)=>{
        const gecmis=benim(n);
        const ilk=gecmis.find(x=>x.i===4&&x.ok);
        if(!ilk) return '';
        return [5,6].map(j=>{
          const tarih=ilk.g+(j===5?1:30);
          const durum=gecmis.some(x=>x.i===j&&x.ok)?'Tamamlandı':
            gecmis.some(x=>x.i===j&&x.g===gun())?'Yarın tekrar':gun()>=tarih?'Hazır':gunAdi(tarih);
          return `<div class="metric"><span>${ders.ad}<small>${kart[j].tur}</small></span>${durum}</div>`;
        }).join('');
      }).join('')||'<p>Yazma adımında ilk doğru cevabından sonra tarihler burada görünür.</p>'}
    </details>
    <details><summary>Hatalarım ve zorlandıklarım (${hatalar.length})</summary>${hatalar.reverse().map(satir).join('')}</details>
    <details open><summary>Günlük (${log.length})</summary>${[...log].reverse().map(satir).join('')}</details>`);
  for(const b of document.querySelectorAll('[data-review]')) b.onclick=()=>{
    const [n,j]=b.dataset.review.split('-').map(Number);
    $('dialog').close(); sec(n); oturum=[]; hedef=j>=5?j:null; soru(j,true);
  };
}
const sayfalar=['Başlangıç','Soru','Düzeltme','Kural','Özet'];
function turGoster(j) {

  $('#tour').innerHTML='<small>Örnek · Kaydedilmez</small>'+sayfalar.map((a,n)=>`<button aria-pressed="${j===n}">${a}</button>`).join('');
  $('#tour').querySelectorAll('button').forEach((b,n)=>b.onclick=()=>turGoster(n));
  i=4; hedef=null;
  sonuc={ok:false,a:'Ich anrufe meine Mutter abends.'};
  [ana,()=>soru(4),duzelt,kural,ozet][j]();
}
function onizle() {
  kaydiBirak();
  tur=!tur;
  $('#tour').hidden=!tur;
  $('#appearance').open=tur;
  $('#preview').textContent=tur?'Turdan çık':'Tasarım turu';
  $('#stories').disabled=$('#book').disabled=tur;
  if(tur) {
    const eski={d,i,hedef,sonuc,ipucu,dinlendi,ekran};
    const parca=document.createDocumentFragment();
    while($('#app').firstChild) parca.append($('#app').firstChild);
    geriDon=()=>{
      sec(eski.d);
      ({i,hedef,sonuc,ipucu,dinlendi,ekran}=eski);
      $('#app').replaceChildren(parca);
      sesMotoru.durdur();
    };
    sec(0); turGoster(0);
  } else geriDon();
}
$('#close').onclick=()=>$('dialog').close();
$('#stories').onclick=hikayeler;
$('#book').onclick=defter;
$('#preview').onclick=onizle;
$('#weather').onclick=ortam;
$('#theme').onclick=()=>{gece=!gece; yaz('hikaye-tema',gece?'dark':'light'); isik();};
$('#styles').onclick=e=>{if(e.target.dataset.style) tasarim(e.target.dataset.style);};
tasarim(oku('hikaye-gorunum')||'sade');
isik(); sec(d); ana();
if(location.hash==='#tur') onizle();
