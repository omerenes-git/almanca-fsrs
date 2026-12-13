'use strict';
// Her dersin sırası, yerel defterin kalıcı kimliğidir. Yeni dersleri sona ekle.
const dersler = [
  {
    hedef:'Anna’ya anneni ne zaman arayacağını söyle.', ad:'Sabah telefonu', seviye:'A1', kisi:'Anna', konu:'Ayrılabilen fiiller', yer:'Prenzlauer Berg',
    dinle:['Guten Morgen! Wann rufst du deine Mutter an?', 'Anna neyi soruyor?', 'Annemi ne zaman arayacağımı', 'Annemin nerede olduğunu', 'Kimin aradığını'],
    oku:['Deine Mutter arbeitet bis sechs. Ruf sie bitte erst danach an.', 'Ne zaman aramalısın?', 'Altıdan sonra', 'Altıdan önce', 'Tam altıda'],
    adlik:'die Mutter', soyle:'Anna’ya anneni akşam arayacağını söyle.', yaz:'Akşamları annemi ararım. (anrufen, abends)',
    konusma:'Ich rufe sie heute Abend an.', ek:'Öğlen babamı ararım. (mittags)|Mittags rufe ich meinen Vater an.|Ich rufe mittags meinen Vater an.|Ich rufe meinen Vater mittags an.',
    yanit:['Ich rufe meine Mutter abends an.|Abends rufe ich meine Mutter an.|Ich rufe abends meine Mutter an.',
      'Yarın sabah Paul’ü arayacağım. (morgen früh, Präsens)|Morgen früh rufe ich Paul an.|Ich rufe Paul morgen früh an.|Ich rufe morgen früh Paul an.',
      'Bugün kız kardeşimi arıyorum. (heute)|Heute rufe ich meine Schwester an.|Ich rufe heute meine Schwester an.|Ich rufe meine Schwester heute an.'],
    kural:'anrufen ikiye ayrılır. Çekimli rufe ikinci ögede, an ise en sonda kalır.',
    ornek:[['ich','rufe','abends','meine Mutter','an'],['abends','rufe','ich','meine Mutter','an']], vurgu:[1,4]
  },
  {
    hedef:'Berlin’e nasıl geldiğini anlat.', ad:'Berlin yolculuğu', seviye:'A2', kisi:'Jonas', konu:'Perfekt · sein', yer:'Hauptbahnhof',
    dinle:['Ich bin gestern mit dem Zug nach Berlin gefahren.', 'Jonas nasıl geldi?', 'Trenle','Otobüsle','Uçakla'],
    oku:['Am Bahnhof hat mich meine Schwester abgeholt.', 'Jonas’ı kim karşıladı?', 'Kız kardeşi','Erkek kardeşi','Arkadaşı'],
    adlik:'der Bahnhof', soyle:'Dün Berlin’e gittiğini anlat. fahren kullan.', yaz:'Dün Berlin’e gittim. (fahren, Perfekt)',
    konusma:'Ich bin gestern mit dem Zug nach Berlin gefahren.', ek:'Sabah erken kalktım. (heute früh, aufstehen, Perfekt)|Ich bin heute früh aufgestanden.|Heute früh bin ich aufgestanden.',
    yanit:['Ich bin gestern nach Berlin gefahren.|Gestern bin ich nach Berlin gefahren.',
      'Dün eve yürüdük. (gehen, Perfekt)|Wir sind gestern nach Hause gegangen.|Gestern sind wir nach Hause gegangen.',
      'Dün Hamburg’a uçtu. (er, Perfekt)|Er ist gestern nach Hamburg geflogen.|Gestern ist er nach Hamburg geflogen.'],
    kural:'Burada fahren bir yerden başka bir yere gitmeyi anlatıyor. Perfekt için sein kullan. Partizip II sona gelir.',
    ornek:[['ich','bin','gestern','nach Berlin','gefahren'],['gestern','bin','ich','nach Berlin','gefahren']], vurgu:[1,4]
  },
  {
    hedef:'Muayenehaneden uygun bir güne randevu iste.', ad:'Doktor randevusu', seviye:'B1', kisi:'Frau Koch', konu:'Kibar rica', yer:'Mitte',
    dinle:['Praxis Dr. Roth. Am Donnerstag ist noch ein Termin frei.', 'Hangi gün boş?', 'Perşembe','Salı','Cuma'],
    oku:['Bringen Sie bitte Ihre Versichertenkarte mit.', 'Yanına ne almalısın?', 'Sigorta kartımı','Pasaportumu','Reçetemi'],
    adlik:'der Termin', soyle:'Muayenehaneden kibarca perşembe için randevu iste.', yaz:'Perşembe için bir randevu rica ediyorum. (ich hätte gern, für)',
    konusma:'Könnte ich bitte am Donnerstag kommen?', ek:'Pazartesi için bir randevu rica ediyorum. (für)|Ich hätte gern einen Termin für Montag.|Für Montag hätte ich gern einen Termin.|Ich hätte für Montag gern einen Termin.',
    yanit:['Ich hätte gern einen Termin für Donnerstag.|Für Donnerstag hätte ich gern einen Termin.|Ich hätte für Donnerstag gern einen Termin.',
      'Yarın için bir randevu rica ediyorum. (für)|Ich hätte gern einen Termin für morgen.|Für morgen hätte ich gern einen Termin.|Ich hätte gerne einen Termin für morgen.',
      'Bugün için bir randevu rica ediyorum. (für)|Für heute hätte ich gern einen Termin.|Ich hätte gern einen Termin für heute.|Ich hätte gerne einen Termin für heute.'],
    kural:'hätte gern isteği yumuşatır. der Termin nesne olduğunda einen Termin olur.',
    ornek:[['ich','hätte','gern','einen Termin','für Donnerstag'],['für Donnerstag','hätte','ich','gern','einen Termin']], vurgu:[1]
  },
  {
    hedef:'Ev sahibine daireyi ne zaman görmek istediğini söyle.', ad:'Kiralık daire', seviye:'B1', kisi:'Herr Wolf', konu:'Konjunktiv II · würde', yer:'Kreuzberg',
    dinle:['Die Wohnung kostet inklusive Heizung neunhundert Euro.', 'Isınma dahil kira ne kadar?', '900 avro','90 avro','990 avro'],
    oku:['Besichtigungen sind nur am Wochenende möglich.', 'Daire ne zaman görülebilir?', 'Hafta sonu','Hafta içi','Her akşam'],
    adlik:'die Wohnung', soyle:'Ev sahibine daireyi cumartesi görmek istediğini söyle.', yaz:'Cumartesi daireyi görmek isterim. (würde gern, besichtigen)',
    konusma:'Könnte ich mir die Wohnung am Samstag ansehen?', ek:'Cuma daireyi görmek isterim. (besichtigen)|Am Freitag würde ich die Wohnung gern besichtigen.|Ich würde gern am Freitag die Wohnung besichtigen.|Ich würde die Wohnung gern am Freitag besichtigen.',
    yanit:['Ich würde die Wohnung am Samstag gern besichtigen.|Am Samstag würde ich die Wohnung gern besichtigen.|Ich würde gern am Samstag die Wohnung besichtigen.|Ich würde die Wohnung gern am Samstag besichtigen.',
      'Yarın evi görmek isterim. (das Haus, besichtigen)|Morgen würde ich das Haus gern besichtigen.|Ich würde das Haus morgen gern besichtigen.|Ich würde gern morgen das Haus besichtigen.',
      'Bugün odayı görmek isterim. (besichtigen)|Heute würde ich das Zimmer gern besichtigen.|Ich würde das Zimmer heute gern besichtigen.|Ich würde gern heute das Zimmer besichtigen.'],
    kural:'würde gern ile kibar bir istek kur. Çekimli würde ikinci ögede, mastar besichtigen sonda.',
    ornek:[['ich','würde','die Wohnung','am Samstag','gern','besichtigen'],['am Samstag','würde','ich','die Wohnung','gern','besichtigen']], vurgu:[1,5]
  },
  {
    hedef:'İş görüşmesinde deneyiminden bahset.', ad:'İş görüşmesi', seviye:'B2', kisi:'Frau Hahn', konu:'seit ile süre', yer:'Potsdamer Platz',
    dinle:['Wie lange arbeiten Sie schon im Vertrieb?', 'Hangi alandaki deneyimin soruluyor?', 'Satış','Üretim','Muhasebe'],
    oku:['Für die Stelle setzen wir mindestens zwei Jahre Berufserfahrung voraus.', 'En az kaç yıl deneyim gerekli?', 'İki','Üç','Beş'],
    adlik:'die Stelle', soyle:'Satış alanındaki üç yıllık deneyiminden bahset.', yaz:'Üç yıldır satış alanında çalışıyorum. (seit, im Vertrieb)',
    konusma:'Ich bin seit drei Jahren im Vertrieb tätig.', ek:'Dört yıldır burada yaşıyorum. (wohnen)|Seit vier Jahren wohne ich hier.|Ich wohne hier seit vier Jahren.|Ich wohne seit vier Jahren hier.',
    yanit:['Ich arbeite seit drei Jahren im Vertrieb.|Seit drei Jahren arbeite ich im Vertrieb.|Im Vertrieb arbeite ich seit drei Jahren.',
      'İki yıldır Berlin’de yaşıyorum. (leben)|Seit zwei Jahren lebe ich in Berlin.|Ich lebe seit zwei Jahren in Berlin.|In Berlin lebe ich seit zwei Jahren.',
      'Bir yıldır burada çalışıyorum.|Seit einem Jahr arbeite ich hier.|Ich arbeite seit einem Jahr hier.|Ich arbeite hier seit einem Jahr.'],
    kural:'Hâlâ süren bir işi seit ve Präsens ile anlat. seit sonrasında Dativ gelir.',
    ornek:[['ich','arbeite','seit drei Jahren','im Vertrieb'],['seit drei Jahren','arbeite','ich','im Vertrieb']], vurgu:[1]
  },
  {
    hedef:'Gişede biletini değiştirmek istediğini söyle.', ad:'Bilet değişikliği', seviye:'B1', kisi:'Leon', konu:'Modal fiil · müssen', yer:'Ostbahnhof',
    dinle:['Der letzte Zug nach Dresden fällt leider aus.', 'Trene ne oldu?', 'İptal edildi','Erken kalktı','Yol değiştirdi'],
    oku:['Sie können Ihre Fahrkarte am Schalter umbuchen.', 'Bilet nerede değiştirilebilir?', 'Gişede','Trende','Kafede'],
    adlik:'die Fahrkarte', soyle:'Gişede biletini bugün değiştirmen gerektiğini anlat.', yaz:'Bugün biletimi değiştirmeliyim. (meine Fahrkarte, umbuchen)',
    konusma:'Ich muss meine Fahrkarte noch heute ändern.', ek:'Bugün rezervasyonumu değiştirmeliyim. (umbuchen)|Heute muss ich meine Reservierung umbuchen.|Ich muss heute meine Reservierung umbuchen.|Ich muss meine Reservierung heute umbuchen.',
    yanit:['Ich muss heute meine Fahrkarte umbuchen.|Heute muss ich meine Fahrkarte umbuchen.|Ich muss meine Fahrkarte heute umbuchen.',
      'Yarın uçuşumu değiştirmeliyim. (umbuchen)|Morgen muss ich meinen Flug umbuchen.|Ich muss morgen meinen Flug umbuchen.|Ich muss meinen Flug morgen umbuchen.',
      'Şimdi treni değiştirmeliyim. (umsteigen)|Jetzt muss ich umsteigen.|Ich muss jetzt umsteigen.'],
    kural:'muss çekimlenir. Ayrılabilen ikinci fiil mastar olarak sonda bütün kalır.',
    ornek:[['ich','muss','heute','meine Fahrkarte','umbuchen'],['heute','muss','ich','meine Fahrkarte','umbuchen']], vurgu:[1,4]
  },
  {
    hedef:'Bir randevuya katılamayacağını gerekçesiyle yaz.', ad:'Resmî e-posta', seviye:'B2', kisi:'Herr Braun', konu:'weil ile gerekçe', yer:'Rathaus',
    dinle:['Bitte schicken Sie uns die fehlenden Unterlagen per E-Mail.', 'Belgeler nasıl gönderilmeli?', 'E-postayla','Postayla','Elden'],
    oku:['Die Frist endet am Freitag um zwölf Uhr.', 'Son teslim ne zaman?', 'Cuma öğlen','Cuma akşam','Perşembe öğlen'],
    adlik:'die Frist', soyle:'Hastalandığın için bugün gelemeyeceğini açıkla.', yaz:'Hasta olduğum için bugün gelemem. (weil, krank)',
    konusma:'Leider kann ich heute aus gesundheitlichen Gründen nicht kommen.', ek:'Yorgun olduğum için evde kalıyorum. (weil)|Ich bleibe zu Hause, weil ich müde bin.|Weil ich müde bin, bleibe ich zu Hause.',
    yanit:['Ich kann heute nicht kommen, weil ich krank bin.|Weil ich krank bin, kann ich heute nicht kommen.|Heute kann ich nicht kommen, weil ich krank bin.',
      'Çalıştığım için yarın gelemem. (weil)|Ich kann morgen nicht kommen, weil ich arbeite.|Weil ich arbeite, kann ich morgen nicht kommen.|Morgen kann ich nicht kommen, weil ich arbeite.',
      'Zamanım olmadığı için gelemem. (weil)|Ich kann nicht kommen, weil ich keine Zeit habe.|Weil ich keine Zeit habe, kann ich nicht kommen.'],
    kural:'weil ile başlayan yan cümlede çekimli fiil en sona gelir. Ana cümlede ise ikinci ögededir.',
    ornek:[['ich','kann','heute','nicht kommen,','weil ich krank','bin'],['heute','kann','ich','nicht kommen,','weil ich krank','bin']], vurgu:[1,5]
  },
  {
    hedef:'Telefonda bağlantıyı kontrol ettiğini söyle.', ad:'Destek hattı', seviye:'B2', kisi:'Mira', konu:'ob ile dolaylı soru', yer:'Charlottenburg',
    dinle:['Kundenservice, guten Tag. Ist Ihr Internet immer noch langsam?', 'Hangi problem soruluyor?', 'İnternetin yavaşlığı','Fatura hatası','Şifre kaybı'],
    oku:['Starten Sie bitte zuerst den Router neu.', 'İlk adım ne?', 'Modemi yeniden başlatmak','Kabloyu değiştirmek','Teknisyeni aramak'],
    adlik:'der Router', soyle:'Bağlantının çalışıp çalışmadığını kontrol ettiğini söyle.', yaz:'Şimdi internetin çalışıp çalışmadığını kontrol ediyorum. (prüfen, ob)',
    konusma:'Ich schaue nach, ob die Verbindung funktioniert.', ek:'Kablonun bağlı olup olmadığını kontrol ediyorum. (prüfen, ob, angeschlossen)|Ich prüfe, ob das Kabel angeschlossen ist.',
    yanit:['Ich prüfe jetzt, ob das Internet funktioniert.|Jetzt prüfe ich, ob das Internet funktioniert.',
      'Modemin çalışıp çalışmadığını kontrol ediyorum. (prüfen, ob)|Ich prüfe, ob der Router funktioniert.',
      'Bağlantının kararlı olup olmadığını kontrol ediyorum. (prüfen, ob, stabil)|Ich prüfe, ob die Verbindung stabil ist.'],
    kural:'Evet veya hayır ile cevaplanan dolaylı soruyu ob ile başlat. Çekimli fiil yan cümlenin sonunda kalır.',
    ornek:[['ich','prüfe','jetzt','ob das Internet','funktioniert'],['jetzt','prüfe','ich','ob das Internet','funktioniert']], vurgu:[1,4]
  }
];
function kartlar(d) {
  const [artikel, isim] = d.adlik.split(' ');
  const secim = (tur,[metin,soru,...sec]) => ({tur,metin,soru,sec,cevap:[sec[0]]});
  return [
    secim('Dinleme',d.dinle), secim('Okuma',d.oku),
    {tur:'Artikel',metin:'___ '+isim,soru:'Hangi artikel doğru?',sec:['der','die','das'],cevap:[artikel]},
    {tur:'Konuşma',soru:d.soyle,cevap:[d.konusma]},
    ...d.yanit.map((y,i)=>{
      const cevap=y.split('|');
      const soru=i ? cevap.shift() : d.yaz;
      return {tur:['Yazma','Ertesi gün','30 gün sonra'][i],soru,cevap};
    })
  ];
}
function dogru(k,s) {
  const temizle=x=>x.normalize('NFC').trim().replace(/[.!?]+$/,'').replace(/,/g,'').replace(/\s+/g,' ').toLowerCase().replace(/\bgerne\b/g,'gern');
  return k.cevap.some(a=>temizle(a)===temizle(s));
}
function gun(t=new Date()) {
  return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate()-(t.getHours()<4?1:0))/86400000;
}
function sira(kayit,g) {
  const ilk=kayit.find(x=>x.i===4 && x.ok);
  if(!ilk) return null;
  for(const [i,gecikme] of [[6,30],[5,1]]) {
    if(g-ilk.g>=gecikme && !kayit.some(x=>x.i===i && (x.ok || x.g===g))) return i;
  }
  return null;
}
function oran(kayit,i) {
  const ilk=new Map();
  for(const x of kayit) {
    const id=x.d+'-'+x.g;
    if(x.i===i && !ilk.has(id)) ilk.set(id,x);
  }
  const sayilan=[...ilk.values()].filter(x=>!x.ipucu);
  return [sayilan.filter(x=>x.ok).length,sayilan.length];
}
function ekKart(d) {
  const [soru,...cevap]=d.ek.split('|');
  return {tur:'Ek pratik',soru,cevap};
}
if(typeof module!=='undefined') module.exports={ekKart,dersler,kartlar,dogru,gun,sira,oran};
