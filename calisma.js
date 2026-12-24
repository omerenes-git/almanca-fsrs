'use strict';

/* Çalışma yardımcıları (cihaz-yerel giriş modu):
   1. Kelime taşları (Word Bank) + akıllı dil bilgisi çeldiricileri + FSRS Akıllı Mezuniyet
   2. İsimlerde hızlı [der]/[die]/[das] tuşları ve artikel-özel hata tespiti
   3. Kademeli ipucu (1. harf/kelime → yarısı)
   4. Kelime kartlarında mevcut korpustan otomatik örnek cümle
   5. Tarayıcı Web Speech API ile mikrofon desteği kontrolü */
globalThis.calismaYardim = (() => {
  const ORTAK = globalThis.ortak || (typeof require === 'function' ? require('./ortak.js') : null);
  const GIRIS_MODU_ANAHTAR = 'almanca-giris-modu';
  const GECERLI_MODLAR = new Set(['klavye', 'kademeli', 'tas', 'mezuniyet']);

  const CELDIRICI_GRUPLAR = [
    ['der', 'die', 'das', 'den', 'dem', 'des'],
    ['ein', 'eine', 'einen', 'einem', 'einer', 'eines'],
    ['kein', 'keine', 'keinen', 'keinem', 'keiner'],
    ['mein', 'meine', 'meinen', 'meinem', 'meiner'],
    ['dein', 'deine', 'deinen', 'deinem', 'deiner'],
    ['sein', 'seine', 'seinen', 'seinem', 'seiner'],
    ['ihr', 'ihre', 'ihren', 'ihrem', 'ihrer'],
    ['bin', 'bist', 'ist', 'sind', 'seid', 'war', 'waren', 'wäre', 'wären', 'sei', 'seien'],
    ['habe', 'hast', 'hat', 'haben', 'habt', 'hatte', 'hatten', 'hätte', 'hätten'],
    ['werde', 'wirst', 'wird', 'werden', 'wurde', 'wurden', 'würde', 'würden', 'worden'],
    ['kann', 'kannst', 'können', 'konnte', 'könnte', 'muss', 'musst', 'müssen', 'musste', 'müsste', 'will', 'willst', 'wollen', 'wollte', 'soll', 'sollen', 'sollte', 'darf', 'dürfen', 'dürfte'],
    ['weil', 'denn', 'dass', 'ob', 'wenn', 'als', 'obwohl', 'trotzdem', 'deshalb', 'daher', 'damit', 'während', 'seitdem', 'sofern', 'falls', 'indem', 'sodass'],
    ['in', 'an', 'auf', 'mit', 'zu', 'von', 'für', 'bei', 'nach', 'aus', 'über', 'unter', 'vor', 'seit', 'durch', 'gegen', 'ohne', 'wegen', 'trotz', 'während'],
    ['mich', 'mir', 'dich', 'dir', 'ihn', 'ihm', 'ihr', 'uns', 'euch', 'ihnen', 'sich'],
    ['nicht', 'kein', 'keine', 'keinen', 'keinem'],
    ['aber', 'sondern', 'oder', 'und', 'jedoch', 'allerdings', 'dennoch'],
    ['viel', 'viele', 'sehr', 'mehr', 'wenig', 'wenige'],
    ['zum', 'zur', 'im', 'ins', 'am', 'ans', 'beim', 'vom', 'aufs', 'fürs'],
    ['dieser', 'diese', 'dieses', 'diesen', 'diesem'],
    ['welcher', 'welche', 'welches', 'welchen', 'welchem'],
    ['darauf', 'dafür', 'dagegen', 'damit', 'daran', 'darüber', 'davon', 'dazu', 'worauf', 'wofür', 'womit', 'wovon'],
  ];

  const ARTIKEL_UCLU = ['der', 'die', 'das'];
  const CELDIRICI_HARITA = new Map();
  for (const grup of CELDIRICI_GRUPLAR) {
    for (const k of grup) {
      if (!CELDIRICI_HARITA.has(k)) CELDIRICI_HARITA.set(k, []);
      for (const diger of grup) {
        if (diger !== k && !CELDIRICI_HARITA.get(k).includes(diger)) {
          CELDIRICI_HARITA.get(k).push(diger);
        }
      }
    }
  }

  /* Biçim aileleri: taş seçenekleri sorunun ölçtüğü kuraldan (artikel, hâl, kişi, zaman, sıfat eki) gelsin diye.
     Satır başı işareti türü belirler:
       s kökler        sıfat (klein → kleine kleinen kleiner kleines kleinem); isimleşmiş sıfatlar da buradadır
       v kökler        düzenli fiil (mach → mache machst macht machen; gemacht → machen macht mache)
       = a b c         karşılıklı aile
       f a b c         karşılıklı aile; çekimli fiil (sıra notu fiilin yerini bununla bulur)
       ~ a: b c d      yalnız boşlukta, a için bu seçenekler (öteki ailelerin yerine geçer)
       > a: b c d      her yerde a için bu seçenekler; ailede başka doğru cevap olabilecek kelimeler için
                       („über/auf den Besuch freuen" gibi ikisi de doğru olan karşılıklar listeye konmaz) */
  const BICIM_AILELERI = `
s klein alt groß neu nett jung rot gut süß schön schwarz blau braun fleißig weiß warm hell grün ruhig lang kalt stark besser wichtig billig heiß spannend interessant italienisch lieb befreundet frisch sauber günstig schlecht rein bequem best nächst größer größt billiger höchst jünger jüngst älter ältest schöner schönst kleiner kleinst teuer teurer teuerst schneller schnellst interessanter günstiger letzt erst zweit dritt viel wenig ander eigen gelb grau rund kurz breit hoh dick dünn schnell langsam leicht schwer voll leer deutsch türkisch englisch müde krank gesund arm reich bekannt fremd verwandt angestellt verletzt erwachsen reisend studierend vorgesetzt auszubildend beschäftigt arbeitslos interessiert leck lustig besonder geehrt wartend arbeitend mitarbeitend sprechend teilnehmend verschickt genehmigt eingereicht angekommen gesammelt steigend passend schlafend fallend kommend repariert geplant verloren getroffen eingeführt gespart nachhaltig langfristig täglich importiert bezahlbar sozial spät früh modern berühmt freundlich glücklich traurig faul klug toll wunderbar gemütlich praktisch
v mach lern wohn arbeit kauf spiel koch hör frag antwort sag zeig such brauch glaub bezahl zahl öffn rechn red bad dusch wander kost regn schnei wart leg stell setz häng steck pack putz räum hol bring denk kenn nenn besuch erklär verkauf erzähl bestell reparier studier telefonier fotografier passier funktionier diskutier versuch benutz miet mein freu ärger interessier treib schreib bleib steig lieb träum lach wein tanz reis plan spar füll schick schmeck dank wünsch gratulier hoff rauch buch üb wiederhol verdien gehör heirat entschuldig bemerk erreich verlänger beantwort erinner beschwer kümmer bewerb schließ trink sing find komm geh steh lieg sitz ruf zieh flieg bieg schwimm beginn gewinn genieß unterschreib einig sorg teil kontrollier
= der die das den dem des
= ein eine einen einem einer eines
= kein keine keinen keinem keiner
= mein meine meinen meinem meiner meines
= dein deine deinen deinem deiner deines
= sein seine seinen seinem seiner seines
= ihr ihre ihren ihrem ihrer ihres
= unser unsere unseren unserem unserer unseres
= euer eure euren eurem eurer
= dieser diese dieses diesen diesem
= jeder jede jedes jeden jedem
= welcher welche welches welchen welchem
f bin bist ist sind seid
f war warst waren wart
f wäre wärst wären wärt
f habe hast hat haben habt
f hatte hattest hatten hattet
f hätte hättest hätten hättet
f werde wirst wird werden werdet
f wurde wurdest wurden wurdet
f würde würdest würden würdet
f kann kannst können könnt
f muss musst müssen müsst
f will willst wollen wollt
f soll sollst sollen sollt
f darf darfst dürfen dürft
f mag magst mögen mögt
f möchte möchtest möchten möchtet
f konnte konntest konnten konntet
f könnte könntest könnten könntet
f musste musstest mussten musstet
f müsste müsstest müssten
f durfte durftest durften durftet
f dürfte dürftest dürften
f wollte wolltest wollten wolltet
f sollte solltest sollten solltet
f mochte mochtest mochten mochtet
f heiße heißt heißen
f weiß weißt wissen wisst
f gebe gibst gibt geben gebt
f nehme nimmst nimmt nehmen nehmt
f esse isst essen esst
f sehe siehst sieht sehen seht
f lese liest lesen lest
f spreche sprichst spricht sprechen sprecht
f treffe triffst trifft treffen trefft
f helfe hilfst hilft helfen helft
f vergesse vergisst vergessen vergesst
f fahre fährst fährt fahren fahrt
f schlafe schläfst schläft schlafen schlaft
f trage trägst trägt tragen tragt
f wasche wäschst wäscht waschen wascht
f laufe läufst läuft laufen lauft
f lasse lässt lassen lasst lass
f fange fängst fängt fangen fangt
f halte hältst hält halten haltet
f falle fällst fällt fallen fallt
f gefalle gefällst gefällt gefallen
f empfehle empfiehlst empfiehlt empfehlen
f verspreche versprichst verspricht versprechen
f verstehe verstehst versteht verstehen
f bekomme bekommst bekommt bekommen
f lade lädst lädt laden ladet
f rufe rufst ruft rufen
f tue tust tut tun
f trete trittst tritt treten
f übernehme übernimmst übernimmt übernehmen
f berge birgst birgt bergen
f biete bietest bietet bieten
f finde findest findet finden
f wette wettest wettet wetten
= herr herrn herren
= kollege kollegen kollegin
= name namen namens
= junge jungen junges
= nachbar nachbarn nachbars
= student studenten studentin
= tourist touristen touristin
= mensch menschen menschlich
= kunde kunden kundin
= polizist polizisten polizistin
= experte experten expertin
= pilot piloten pilotin
= präsident präsidenten präsidentin
= architekt architekten architektin
= patient patienten patientin
= löwe löwen löwin
= praktikant praktikanten praktikantin
= jahr jahre jahren jahres
= tag tage tagen tages
= monat monate monaten monats
= woche wochen wöchentlich
= kind kinder kindern kindes
= groß größer größten größte
= klein kleiner kleinsten kleinste
= alt älter ältesten älteste
= jung jünger jüngsten jüngste
= kalt kälter kältesten kälteste
= warm wärmer wärmsten wärmste
= lang länger längsten längste
= kurz kürzer kürzesten kürzeste
= hoch höher höchsten höchste
= teuer teurer teuersten teuerste
= schön schöner schönsten schönste
= schnell schneller schnellsten schnellste
= billig billiger billigsten billigste
= gut besser besten beste
= viel mehr meisten viele
= gern lieber liebsten gerne
= nah näher nächsten nächste
> meinen: mein meine meinem meiner meines
> mich: mir sich mein
> mir: mich mein sich
> dich: dir sich dein
> dir: dich dein sich
> uns: unser wir sich
> euch: euer sich ihr
> ihn: ihm sein er
> ihm: ihn sein er
> ihnen: sie ihren ihre
> sich: ihn ihm sein
> sie: ihnen ihre ihrem
> es: ihm sein ihn
> dessen: deren denen dem
> deren: dessen denen die
> denen: deren dessen den
> nicht: kein keine keinen
> kein: nicht keine keinen
> keine: nicht kein keinen
> keinen: nicht kein keine
> weiß: kenne kennt weißt
> weißt: kennst weiß wisst
> kenne: weiß kennt weißt
> kennst: weißt kenne wissen
> kennt: weiß kennen weißt
> als: wenn wann ob
> wenn: als wann falls
> wann: wenn als wo
> liegen: legen liegt legt
> legen: liegen legt liegt
> liegt: legt lag legte
> legt: liegt legte lag
> lag: legte liegt legt
> legte: lag legt liegt
> gelegen: gelegt gestanden gestellt
> gelegt: gelegen gestellt gestanden
> stehen: stellen steht stellt
> stellen: stehen stellt steht
> stellt: steht stellte stand
> gestanden: gestellt gelegen gelegt
> gestellt: gestanden gelegt gelegen
> gehangen: gehängt hing hängte
> gehängt: gehangen hängte hing
> wo: wohin woher wem
> wohin: wo woher wen
> woher: wo wohin wer
> wer: wen wem wessen
> wen: wer wem wessen
> wem: wer wen wessen
> was: wer das wen
> wie: wer wo als
> zum: zur im am
> zur: zum im am
> im: ins am um
> ins: im am beim
> am: im um ins
> beim: ins zur um
> vom: zur ins im
> in: um für nach
> an: um für von
> auf: um für von
> über: an für von
> für: an von zu
> von: an für in
> aus: in nach um
> mit: für um an
> nach: für um in
> zu: um für in
> bei: für um nach
> vor: um für gegen
> seit: für um gegen
> um: an in zu
> bis: seit ob als
> ab: um in aus
> neben: um für durch
> gegenüber: um durch für
> zwischen: um für durch
> unter: um für durch
> hinter: um für durch
> durch: mit aus bei
> gegen: mit von zu
> ohne: nicht aus bei
> wegen: weil denn deshalb
> trotz: trotzdem obwohl weil
> während: dann wegen bei
> statt: stattdessen sondern nicht
> aufgrund: weil deshalb denn
> weil: denn deshalb trotzdem
> denn: weil deshalb dass
> da: denn deshalb dass
> dass: das als denn
> ob: dass als denn
> obwohl: trotzdem deshalb denn
> trotzdem: obwohl weil denn
> dennoch: obwohl weil denn
> deshalb: weil denn trotzdem
> daher: weil denn trotzdem
> deswegen: weil denn trotzdem
> wenn: wann dass als
> wann: wenn als dass
> als: wie wenn dass
> falls: dass als denn
> aber: sondern weil dass
> sondern: aber denn weil
> doch: ja nein nicht
> bevor: vor vorher seit
> nachdem: nach danach dann
> sobald: bald dann ob
> solange: lange dann ob
> damit: um dass deshalb
> zwar: aber weil denn
> darauf: daran dafür darin
> daran: darauf dafür darin
> dafür: darauf daran darin
> davon: darauf dafür daran
> dazu: darauf davon daran
> davor: darauf dafür daran
> darin: darauf dafür davon
> darüber: daran dafür darin
> worauf: woran wofür womit
> woran: worauf wofür womit
> wofür: worauf woran wovon
> wovon: worauf wofür woran
> womit: worauf wofür woran
> worüber: woran wofür womit
> wovor: worauf wofür woran
> worum: worauf wofür woran
> woraus: worauf wofür woran
> nicht: kein keine nichts
> nichts: nicht kein niemand
> jemand: niemanden jemanden etwas
> niemanden: niemand jemand nichts
> man: mann wir jemand
> sehr: viel viele mehr
> viel: viele sehr mehr
~ um: damit zu ohne
~ zu: um für nach
~ damit: um darauf weil
~ kein: nicht keine keinen
~ gesprochen: sprechen spricht sprach
~ gefahren: fahren fährt fuhr
~ verloren: verlieren verliert verlor
~ gefunden: finden findet fand
~ gegessen: essen isst aß
~ gegangen: gehen geht ging
~ gelesen: lesen liest las
~ aufgewacht: aufwachen wacht wachte
~ aufgestanden: aufstehen steht stand
~ eingeschlafen: einschlafen schläft schlief
~ verstanden: verstehen versteht verstand
~ gekommen: kommen kommt kam
~ angekommen: ankommen kommt kam
~ angefangen: anfangen fängt fing
~ getrunken: trinken trinkt trank
~ gesehen: sehen sieht sah
~ gebracht: bringen bringt brachte
~ geworden: werden wird wurde
~ worden: werden wurde geworden
~ geflogen: fliegen fliegt flog
~ besucht: besuchen besuchst besuchte
~ geblieben: bleiben bleibt blieb
~ vergessen: vergisst vergaß vergesse
~ gelaufen: laufen läuft lief
~ geschrieben: schreiben schreibt schrieb
~ studiert: studieren studierst studierte
~ eingeladen: einladen lädt lud
~ geholfen: helfen hilft half
~ genommen: nehmen nimmt nahm
~ übersetzt: übersetzen übersetze übersetzte
~ unterschrieben: unterschreiben unterschreibt unterschrieb
~ repariert: reparieren repariere reparierte
~ geschlossen: schließen schließt schloss
~ geöffnet: öffnen öffnet öffnete
~ beachtet: beachten beachte beachtete
~ bezahlt: bezahlen bezahle bezahlte
~ ausgefüllt: ausfüllen füllt füllte
~ aufgeräumt: aufräumen räumt räumte
~ serviert: servieren serviere servierte
~ gelöst: lösen löst löste
~ geparkt: parken parkt parkte
~ gelagert: lagern lagert lagerte
~ gab: gibt geben gegeben
~ bemerkten: bemerken bemerkte bemerkt
~ ergriffen: ergreifen ergreift ergriff
~ geübt: üben übt übte
~ aufgenommen: aufnehmen nimmt nahm
~ abgesagt: absagen sagt sagte
~ misslungen: misslingen misslingt misslang
~ zerstört: zerstören zerstöre zerstörte
~ umfahren: umgefahren umzufahren fahren
~ umgefahren: umfahren umzufahren fahren
~ anzurufen: anrufen ruft angerufen
~ aufzustehen: aufstehen steht aufgestanden
~ umzuziehen: umziehen zieht umgezogen
~ einzukaufen: einkaufen kauft eingekauft
~ auszuruhen: ausruhen ruht ausgeruht
~ abzubauen: abbauen baut abgebaut
~ anrufen: anzurufen angerufen ruft
~ umziehen: umzuziehen umgezogen zieht
~ abbauen: abzubauen abgebaut baut
~ regnen: regnet geregnet regnete
~ schneien: schneit geschneit schneite
~ regnet: regnen geregnet regne
~ schneit: schneien geschneit schneie
~ donnert: donnern gedonnert donner
~ kochen: gekocht kocht zu
~ auch: auf aus ob
~ englisch: england engländer englische
~ ledig: verheiratet ledige familie
~ pünktlich: pünktliche punkt spät
~ jetzt: gestern damals nie
~ mittwoch: montag mittag mittwochs
~ halb: viertel hälfte halbe
~ dreißig: dreizehn dreißigste drei
~ zwei: zwölf zweite zweimal
~ bitte: danke bitten bittet
~ geradeaus: links rechts gerade
~ links: rechts geradeaus linke
~ weit: nah weiter weite
~ scheint: scheinen scheine schien
~ wolkig: sonnig wolke wolken
~ windig: neblig wind windige
~ neblig: windig nebel neblige
~ heiß: kalt heiße hitze
~ heute: gestern morgen heutige
~ grad: grade graden stunden
~ leg: stell steh lieg
~ abholt: abzuholen holt abgeholt
~ leckeres: lecker leckere leckeren
~ außerdem: deshalb nämlich obwohl
~ nämlich: deshalb weil denn
~ schließlich: nämlich obwohl deshalb
~ jedoch: nämlich weil sondern
~ übrigens: deshalb nämlich trotzdem
~ mal: denn nicht eigentlich
~ eben: denn mal eigentlich
~ eigentlich: mal eben halt
~ schon: denn mal eigentlich
~ ja: doch denn eigentlich
~ nein: doch nicht kein
~ zusammenfassend: zusammengefasst zusammenfassung zusammenfassen
~ lesbar: lesend gelesen leserin
~ leserlich: gelesen leserin lesend
~ druckbar: gedruckt druckend drucker
~ verschiebbar: verschoben verschiebend verschiebung
~ reparierbar: repariert reparierend reparatur
~ nachvollziehbar: nachvollzogen nachvollziehend nachvollziehen
~ trinkbar: getrunken trinkend betrunken
~ überprüfbar: überprüft überprüfend überprüfung
~ lösbar: gelöst lösend lösung
~ vergleichbar: verglichen vergleichend vergleich
~ verständlich: verstanden verständnis verstehend
~ wiederverwendbar: wiederverwendet wiederverwendung wiederverwendend
~ umsetzbar: umgesetzt umsetzend umsetzung
~ unerträglich: ertragen erträglich ertragend
~ recycelbar: recycelt recycelnd recyceln
~ vorhersehbar: vorhergesehen vorhersage vorhersehend
~ vermeidbar: vermieden vermeidend vermeidung
~ unvermeidbar: vermieden vermeidbar vermeidung
~ austauschbar: ausgetauscht austauschend austausch
~ befahrbar: befahren befahrend fahrbahn
~ erreichbar: erreicht erreichend erreichen
~ entscheidung: entscheiden entscheidend entschieden
~ freundlichkeit: freundlich freundschaft freunde
~ gesundheit: gesund gesunde gesünder
~ freundschaft: freundlich freundlichkeit freunde
~ erfolglos: erfolg erfolgreich erfolge
~ unrealistisch: realistisch realität realist
~ möglichkeit: möglich möglichst unmöglich
~ bestätigen: bestätigung bestätigt bestätige
~ wissenschaft: wissen wissenschaftlich wissenschaftler
~ sicherheit: sicher sicherlich versicherung
~ gefährlich: gefahr gefahren gefährdet
~ arbeitslos: arbeit arbeiter arbeitslosigkeit
~ schwierigkeit: schwierig schwieriger schwierigen
~ nehmend: nehmen genommen nimmt
~ angeben: angibt angegeben anzugeben
~ hinterfragen: hinterfragt hinterfragte gefragt
~ meinung: meinungen meinen gemeint
~ ansicht: ansichten ansehen absicht
~ ausreden: ausredet ausgeredet auszureden
~ bewahren: bewahrt bewahrte bewahrung
~ fördern: fördert gefördert förderte
~ begeistern: begeistert begeisterte begeisterung
~ entlasten: entlastet entlastete entlastung
~ fernverkehr: fernverkehrs fernsehen verkehrsmittel
~ schienenverkehr: schienen schienenverkehrs verkehrsmittel
~ elektromobilität: elektroauto elektrisch mobil
~ verkehrswende: verkehrsmittel verkehrszeichen verkehrs
~ werbestrategien: werbestrategie werbung werben
~ rabattaktionen: rabatt rabattaktion aktion
~ anhand: hand handlich handeln
~ mittels: mitte mit mittel
~ gemäß: durch wegen obwohl
~ zumal: obwohl denn trotzdem
~ nichtsdestotrotz: obwohl weil deshalb
~ vielmehr: viel mehr obwohl
~ wodurch: wofür woran worüber
~ woraufhin: worauf wofür woran
`;
  const { AILE: BICIM_AILE, OZEL: BICIM_OZEL, BOSLUK: BICIM_BOSLUK, SIFAT: BICIM_SIFAT, FIIL: BICIM_FIIL } = (() => {
    const AILE = new Map(), OZEL = new Map(), BOSLUK = new Map(), SIFAT = new Set(), FIIL = new Set();
    const ekle = (liste, adaylar = liste) => {
      for (const k of liste) {
        const v = AILE.get(k) || AILE.set(k, []).get(k);
        for (const a of adaylar) if (a !== k && !v.includes(a)) v.push(a);
      }
    };
    for (const satir of BICIM_AILELERI.split('\n')) {
      const [tur, ...parca] = satir.trim().split(/\s+/);
      if (tur === 's') {
        for (const kok of parca) {
          const k = kok === 'teuer' ? 'teur' : kok;
          const bicimler = (k.endsWith('e') ? ['', 'n', 'r', 's', 'm'] : ['e', 'en', 'er', 'es', 'em']).map(e => k + e);
          ekle(bicimler);
          bicimler.forEach(b => SIFAT.add(b));
        }
      } else if (tur === 'v') {
        for (const p of parca) {
          const kok = p.split(':').pop();
          const ara = /(?:[td]|chn|ffn|gn)$/.test(kok) ? 'e' : '';
          const st = /(?:s|ß|z|x)$/.test(kok) ? 't' : `${ara}st`;
          const kisi = [`${kok}e`, kok + st, `${kok}${ara}t`, /(?:er|el)$/.test(kok) ? `${kok}n` : `${kok}en`];
          ekle([...new Set(kisi)]);
          kisi.forEach(b => FIIL.add(b));
          ekle([`ge${kok}${ara}t`], [kisi[3], kisi[2], kisi[0]]);
        }
      } else if (tur === '=' || tur === 'f') {
        ekle(parca);
        if (tur === 'f') parca.forEach(b => FIIL.add(b));
      } else if (tur === '>' || tur === '~') {
        (tur === '>' ? OZEL : BOSLUK).set(parca[0].slice(0, -1), parca.slice(1));
      }
    }
    return { AILE, OZEL, BOSLUK, SIFAT, FIIL };
  })();

  // Kelimenin aynı kuraldan öteki biçimleri (kleine → kleinen, kleiner; geht → gehe, gehst).
  function bicimAilesi(kelime, { bosluk = false } = {}) {
    const k = String(kelime || '').toLowerCase();
    return (bosluk && BICIM_BOSLUK.get(k)) || BICIM_OZEL.get(k) || BICIM_AILE.get(k) || [];
  }
  function sifatMi(kelime) {
    return BICIM_SIFAT.has(String(kelime || '').toLowerCase());
  }

  function fiilMi(kelime) {
    return BICIM_FIIL.has(String(kelime || '').toLowerCase());
  }

  let ornekDizini = new Map(); // küçük-harf kelime → [{ cumle, anlam, uniteNo }]
  let baglamHaritasi = new Map(); // kartId → { cumle, anlam, esdizim }

  function baglamYukle(veri) {
    const harita = new Map();
    const kaynak = veri?.kartlar && typeof veri.kartlar === 'object' ? veri.kartlar : veri;
    if (kaynak && typeof kaynak === 'object') {
      for (const [id, v] of Object.entries(kaynak)) {
        if (!v || typeof v !== 'object' || typeof v.c !== 'string' || !v.c.trim()) continue;
        harita.set(id, {
          cumle: v.c.trim(),
          anlam: typeof v.tr === 'string' ? v.tr.trim() : '',
          esdizim: typeof v.es === 'string' ? v.es.trim() : '',
        });
      }
    }
    baglamHaritasi = harita;
    return harita.size;
  }

  async function baglamHazirla() {
    if (typeof fetch !== 'function') return 0;
    try {
      const r = await fetch('./baglam.json', { cache: 'no-store' });
      if (!r?.ok) return 0;
      const veri = await r.json();
      return baglamYukle(veri);
    } catch {
      return 0;
    }
  }

  function fnvYerel(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function girisModuOku() {
    try {
      const d = globalThis.localStorage?.getItem(GIRIS_MODU_ANAHTAR);
      return GECERLI_MODLAR.has(d) ? d : 'mezuniyet';
    } catch {
      return 'mezuniyet';
    }
  }

  function girisModuYaz(deger) {
    const temiz = GECERLI_MODLAR.has(deger) ? deger : 'mezuniyet';
    try { globalThis.localStorage?.setItem(GIRIS_MODU_ANAHTAR, temiz); } catch {}
    return temiz;
  }

  function metinTemizle(ham) {
    let s = String(ham || '').trim();
    if (!s) return '';
    if (typeof globalThis.varyantlar === 'function' && (s.includes(' / ') || /\([^()]+\)/.test(s) || /…|\.\.\./.test(s))) {
      const liste = globalThis.varyantlar(s);
      const temiz = liste.find(x => !x.includes(' / ') && !/[()…]|\.\.\./.test(x) && x.trim());
      if (temiz) s = temiz;
    }
    return s
      .replace(/\s*(?:…|\.\.\.)\s*/g, ' ')
      .replace(/[()]/g, '')
      .replace(/([\p{L}'-]+)(?:\/[\p{L}'-]+)+/gu, '$1')
      .replace(/\s+\/\s+[^.!?]+([.!?])?$/u, '$1')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenlaraBol(metin) {
    return String(metin || '')
      .trim()
      .split(/\s+/)
      .map(t => t.replace(/^[.,!?;:„“”«»"()…[\]—–]+|[.,!?;:„“”«»"()…[\]—–]+$/g, '').replace(/^-+$/, ''))
      .filter(Boolean);
  }

  function kanonikCevap(oge) {
    if (!oge) return '';
    if (oge.tip === 'bosluk') return metinTemizle(oge.dolgular?.[0] || '');
    return metinTemizle(oge.cevaplar?.[0] || oge.cevap || '');
  }

  function tasUygunMu(kart, oge) {
    if (!kart || !oge) return false;
    if (kart.tur === 'tanima' || oge.tip === 'tanima' || oge.virgulDuyarli) return false;
    return tokenlaraBol(kanonikCevap(oge)).length > 0;
  }

  function zorlukKademesi(kart, durumHaritasi) {
    const st = durumHaritasi?.get?.(kart?.id);
    const S = Number.isFinite(st?.S) ? st.S : 0;
    const tekrar = st?.tekrar || 0;
    if (!st || S < 7) {
      return { kademe: 'temel', S, tekrar, etiket: 'Temel · Taşlar', sonrakiGun: 7 };
    }
    if (S < 21) {
      return { kademe: 'orta', S, tekrar, etiket: `Gelişiyor (S: ${Math.round(S)}g) · Zorlu taşlar`, sonrakiGun: 21 };
    }
    return { kademe: 'olgun', S, tekrar, etiket: `Mezun (S: ${Math.round(S)}g) · Sıfırdan üretim`, sonrakiGun: null };
  }

  function karttaTasAcikMi(kart, oge, durumHaritasi, secenek = {}) {
    if (!tasUygunMu(kart, oge)) return false;
    if (kart.tur === 'dikte' || oge.tip === 'dikte') return false;
    if (secenek?.tasYasak || ['kalicilik', 'aktarim', 'hiz', 'kontrol'].includes(secenek?.adimTuru)) return false;
    const mod = girisModuOku();
    if (mod === 'tas') return true;
    if (mod === 'mezuniyet') {
      const st = durumHaritasi?.get?.(kart?.id);
      const S = Number.isFinite(st?.S) ? st.S : 0;
      const tekrar = st?.tekrar || 0;
      if ((kart?.unite?.no || 0) >= 25 && (tekrar >= 1 || S >= 3)) return false;
      return zorlukKademesi(kart, durumHaritasi).kademe !== 'olgun';
    }
    if (mod === 'kademeli') return (durumHaritasi?.get?.(kart.id)?.tekrar || 0) < 2;
    return false;
  }

  function yasakliKumeKur(oge, tokenlar) {
    const yasak = new Set(tokenlar.map(t => t.toLowerCase()));
    const ekle = metin => {
      for (const tok of tokenlaraBol(metinTemizle(metin))) yasak.add(tok.toLowerCase());
    };
    if (oge?.tip === 'bosluk') {
      for (const b of oge.bosluklar || []) for (const alt of b) ekle(alt);
      for (const d of oge.dolgular || []) ekle(d);
    } else {
      for (const c of oge?.cevaplar || []) ekle(c);
    }
    return yasak;
  }

  function basHarfUydur(kelime, ornek) {
    if (!kelime || !ornek) return kelime;
    const ilkBuyuk = /^[A-ZÄÖÜ]/.test(ornek);
    if (ilkBuyuk) return kelime[0].toUpperCase() + kelime.slice(1);
    return kelime;
  }

  const CIPLAK_ARTIKEL = new Set(['der', 'die', 'das', 'ein', 'eine']);
  const YEDEK_ISIMLER = ['Zeit', 'Haus', 'Tag', 'Weg', 'Hand', 'Ort', 'Jahr', 'Welt'];
  const YEDEK_KELIMELER = ['nicht', 'sehr', 'immer', 'heute', 'auch', 'noch', 'schon', 'doch'];

  function taslariUret(kart, oge, tohum = 0, secenek = {}) {
    const zor = Boolean(secenek?.zor);
    const hedef = kanonikCevap(oge);
    const tokenlar = tokenlaraBol(hedef);
    const mod = tokenlar.length === 1 ? 'tek' : 'cumle';
    const yasak = yasakliKumeKur(oge, tokenlar);
    const tabanCeldirici = mod === 'tek' || oge?.tip === 'bosluk' ? 3 : Math.min(3, Math.max(2, Math.floor(tokenlar.length / 3) + 1));
    let hedefCeldirici = zor ? tabanCeldirici + 2 : tabanCeldirici;

    const celdiriciler = [];
    const eklenen = new Set();
    const dene = (aday, ornek, sinir = hedefCeldirici) => {
      if (celdiriciler.length >= sinir) return false;
      const temiz = tokenlaraBol(aday)[0];
      if (!temiz) return false;
      const kucuk = temiz.toLowerCase();
      if (yasak.has(kucuk) || eklenen.has(kucuk)) return false;
      eklenen.add(kucuk);
      celdiriciler.push(ornek ? basHarfUydur(temiz, ornek) : temiz);
      return true;
    };

    // Düzeltme ve dönüştürme sorusunda cümledeki eski biçim önce çeldirici olur;
    // yoksa cevap "cümlede görünmeyen tek taşı seç" oyununa döner ve kural ölçülmez.
    if (kart?.tur === 'kural' && ['duzelt', 'donustur'].includes(kuralOgeTuru(oge, kart))) {
      const soruGovde = String(oge.soru || '').replace(/^✗\s*/, '').replace(/\([^()]*\)/g, ' ');
      const soruTok = tokenlaraBol(soruGovde);
      const hatalilar = (soruTok.length < 3 || /[→+/]/.test(soruGovde) ? [] : soruTok).filter(t => !TURKCE_HARF.test(t) && !yasak.has(t.toLowerCase()));
      const hataSinir = hedefCeldirici + Math.min(2, hatalilar.length);
      for (const t of hatalilar) dene(t, null, hataSinir);
    }

    const isimArt = kart?.tur === 'kelime' ? isimArtikeli(oge) : null;
    const artikelliIsimMi = Boolean(
      isimArt && tokenlar.length === 2 && tokenlar[0].toLowerCase() === isimArt.artikel.toLowerCase()
    );

    if (artikelliIsimMi) {
      // 1. İsim kartlarında yalnızca diğer nominatif artikeller (der/die/das) + 3 (zor modda 4) ünite/yedek ismi
      const digerArtikeller = (zor ? ['der', 'die', 'das', 'den', 'dem'] : ['der', 'die', 'das'])
        .slice()
        .sort((a, b) => fnvYerel(`${tohum}:art:${a}`) - fnvYerel(`${tohum}:art:${b}`));
      for (const art of digerArtikeller) dene(art, tokenlar[0], zor ? 3 : 2);

      const isimHedef = celdiriciler.length + (zor ? 4 : 3);
      hedefCeldirici = isimHedef;
      const oncelikliIsimler = [];
      const buyukIsimTokenlar = [];
      for (const k of kart?.unite?.kartlar || []) {
        if (k === kart || k.tur !== 'kelime') continue;
        for (const x of k.ogeler || []) {
          const artX = isimArtikeli(x);
          if (artX?.isim) oncelikliIsimler.push(artX.isim);
          else {
            for (const w of tokenlaraBol(metinTemizle(x.cevaplar?.[0] || x.cevap || ''))) {
              if (/^[A-ZÄÖÜ]/.test(w)) buyukIsimTokenlar.push(w);
            }
          }
        }
      }
      const sirala = arr => arr.slice().sort((a, b) => fnvYerel(`${tohum}:isim:${a}`) - fnvYerel(`${tohum}:isim:${b}`));
      for (const w of sirala(oncelikliIsimler)) dene(w, tokenlar[1], isimHedef);
      for (const w of sirala(buyukIsimTokenlar)) dene(w, tokenlar[1], isimHedef);
      for (const w of sirala(YEDEK_ISIMLER)) dene(w, tokenlar[1], isimHedef);
    } else if (kart?.tur === 'kelime' && mod === 'tek') {
      // 2. Tek kelimelik kelime kartları: ünitedeki aynı harf durumlu tekil kelimeler → diğer kelime tokenları → grup → yedek
      const ilkBuyuk = /^[A-ZÄÖÜ]/.test(tokenlar[0] || '');
      const ayniDurumTekil = [];
      const digerKelimeToken = [];
      for (const k of kart?.unite?.kartlar || []) {
        if (k === kart || k.tur !== 'kelime') continue;
        for (const x of k.ogeler || []) {
          const toks = tokenlaraBol(metinTemizle(x.cevaplar?.[0] || x.cevap || ''));
          if (toks.length === 1 && !CIPLAK_ARTIKEL.has(toks[0].toLowerCase()) && /^[A-ZÄÖÜ]/.test(toks[0]) === ilkBuyuk) {
            ayniDurumTekil.push(toks[0]);
          } else {
            for (const w of toks) {
              if (!CIPLAK_ARTIKEL.has(w.toLowerCase())) digerKelimeToken.push(w);
            }
          }
        }
      }
      const sirala = arr => arr.slice().sort((a, b) => fnvYerel(`${tohum}:kel1:${a}`) - fnvYerel(`${tohum}:kel1:${b}`));
      for (const w of sirala(ayniDurumTekil)) dene(w, null);
      for (const w of sirala(digerKelimeToken)) dene(w, null);

      const grup = CELDIRICI_HARITA.get(tokenlar[0].toLowerCase());
      if (grup) {
        const sirali = grup.slice().sort((a, b) => fnvYerel(`${tohum}:g1:${a}`) - fnvYerel(`${tohum}:g1:${b}`));
        for (const aday of sirali) dene(aday, tokenlar[0]);
      }
      for (const w of YEDEK_KELIMELER) dene(w, null);
    } else if (kart?.tur === 'kelime') {
      // 3. Çok kelimelik artikelsiz kelime kartları: gruptan en fazla 1 (zor modda 2) çeldirici + ünite kelime/kalıp tokenları + yedek
      let grupSinir = celdiriciler.length + (zor ? 2 : 1);
      for (const tok of tokenlar) {
        if (celdiriciler.length >= grupSinir) break;
        const grup = CELDIRICI_HARITA.get(tok.toLowerCase());
        if (!grup) continue;
        const sirali = grup.slice().sort((a, b) => fnvYerel(`${tohum}:${tok}:${a}`) - fnvYerel(`${tohum}:${tok}:${b}`));
        for (const aday of sirali) {
          if (dene(aday, tok, Math.min(hedefCeldirici, grupSinir))) break;
        }
      }
      if (celdiriciler.length < hedefCeldirici) {
        const adaylar = [];
        for (const k of kart?.unite?.kartlar || []) {
          if (k === kart || (k.tur !== 'kelime' && k.tur !== 'kalip')) continue;
          for (const x of k.ogeler || []) {
            for (const w of tokenlaraBol(metinTemizle(x.cevaplar?.[0] || x.cevap || ''))) {
              if (!CIPLAK_ARTIKEL.has(w.toLowerCase())) adaylar.push(w);
            }
          }
        }
        adaylar.sort((a, b) => fnvYerel(`${tohum}:kc:${a}`) - fnvYerel(`${tohum}:kc:${b}`));
        for (const w of adaylar) dene(w, null);
      }
      for (const w of YEDEK_KELIMELER) dene(w, null);
    } else {
      // Önce ölçülen kuralın biçimleri: her kelimeden sırayla birer tane (kleine → kleinen, kleiner, kleines).
      const karisik = (liste, ad) => liste.slice().sort((a, b) => fnvYerel(`${tohum}:${ad}:${a}`) - fnvYerel(`${tohum}:${ad}:${b}`));
      const bosluk = oge?.tip === 'bosluk';
      const aileler = karisik([...new Set(tokenlar)], 'b')
        .map(tok => {
          const liste = karisik(bicimAilesi(tok, { bosluk }), tok);
          // Artikel boşluğunda der, die ve das her zaman birlikte seçenektir.
          const once = bosluk && ARTIKEL_UCLU.includes(tok.toLowerCase()) ? ARTIKEL_UCLU : [];
          return { tok, adaylar: [...liste.filter(a => once.includes(a)), ...liste.filter(a => !once.includes(a))] };
        })
        .filter(x => x.adaylar.length);
      while (celdiriciler.length < hedefCeldirici && aileler.some(x => x.adaylar.length)) {
        for (const x of aileler) while (x.adaylar.length && !dene(x.adaylar.shift(), x.tok));
      }
      // Kural, kalıp ve dikte: 2. dil bilgisi çeldirici grupları
      for (const tok of tokenlar) {
        const grup = CELDIRICI_HARITA.get(tok.toLowerCase());
        if (!grup) continue;
        const sirali = grup.slice().sort((a, b) =>
          fnvYerel(`${tohum}:${tok}:${a}`) - fnvYerel(`${tohum}:${tok}:${b}`)
        );
        for (const aday of sirali) dene(aday, tok);
      }

      // 2. Havuzdaki / ünitedeki diğer öğelerden gerçekçi çeldirici tamamla
      if (celdiriciler.length < hedefCeldirici) {
        const havuzOgeler = [];
        if (kart?.ogeler?.length > 1) {
          for (const x of kart.ogeler) if (x !== oge) havuzOgeler.push(x);
        } else if (kart?.unite?.kartlar) {
          for (const k of kart.unite.kartlar) {
            if (k !== kart && (k.tur === kart.tur || k.tur === 'kelime' || k.tur === 'kalip')) {
              for (const x of k.ogeler || []) havuzOgeler.push(x);
            }
          }
        }
        const adayKelimeler = [];
        for (const x of (bosluk ? havuzOgeler.filter(x => x.tip === 'bosluk') : havuzOgeler.slice(0, 25))) {
          const met = x.tip === 'bosluk' ? (x.dolgular?.[0] || '') : (x.cevap || '');
          for (const w of tokenlaraBol(metinTemizle(met))) adayKelimeler.push(w);
        }
        // Boşlukta isim yerine isim, fiil/sıfat yerine küçük harfli kelime önerilir; sıra soruya göre değişir.
        const buyuk = w => /^\p{Lu}/u.test(w);
        const tur = w => (bosluk && (buyuk(w) !== buyuk(tokenlar[0]) || /\d/.test(w)) ? 1 : 0);
        const sira = w => fnvYerel(`${tohum}:h:${bosluk ? oge.id : ''}:${w}`);
        adayKelimeler.sort((a, b) => tur(a) - tur(b) || sira(a) - sira(b));
        for (const w of adayKelimeler) dene(w, tokenlar[0]);
      }

      // 3. Yine eksikse genel Almanca işlev kelimelerinden tamamla
      if (celdiriciler.length < hedefCeldirici) {
        for (const w of YEDEK_KELIMELER) {
          dene(w, tokenlar[0]?.toLowerCase());
        }
      }
    }

    const tum = [
      ...tokenlar.map((metin, idx) => ({ id: `t${idx}`, metin, celdirici: false })),
      ...celdiriciler.map((metin, idx) => ({ id: `c${idx}`, metin, celdirici: true })),
    ];

    // Deterministik Fisher-Yates karıştırması
    let s = fnvYerel(`${kart?.id || ''}:${oge?.id || ''}:${tohum}:${tokenlar.join(' ')}`) || 1;
    for (let i = tum.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const j = s % (i + 1);
      [tum[i], tum[j]] = [tum[j], tum[i]];
    }
    return { mod, hedefSayisi: tokenlar.length, taslar: tum, zor };
  }

  function isimArtikeli(oge) {
    const liste = oge?.cevaplar || (oge?.cevap ? [oge.cevap] : []);
    for (const c of liste) {
      const m = String(c).trim().match(/^(der|die|das)\s+([A-ZÄÖÜ][\p{L}'-]*)(?:\s*\(.*\))?$/u);
      if (m) return { artikel: m[1], isim: m[2] };
    }
    return null;
  }

  function artikelEkleMetin(mevcut, artikel) {
    const s = String(mevcut || '').trimStart();
    if (!s) return `${artikel} `;
    if (/^(?:der|die|das)(?:\s+|$)/i.test(s)) {
      const kalan = s.replace(/^(?:der|die|das)\s*/i, '');
      return kalan ? `${artikel} ${kalan}` : `${artikel} `;
    }
    return `${artikel} ${s}`;
  }

  function artikelHatasiMi(girdi, hedef, karsilastirFn) {
    if (typeof karsilastirFn !== 'function') return null;
    const hm = String(hedef || '').trim().match(/^(der|die|das)\s+(.+)$/i);
    if (!hm) return null;
    const artH = hm[1].toLowerCase(), isimH = hm[2].trim();
    const gTrim = String(girdi || '').trim();
    if (!gTrim) return null;
    const gm = gTrim.match(/^(der|die|das)\s+(.+)$/i);
    const kabul = k => k === 'dogru' || k === 'harf' || k === 'umlaut' || k === 'yazim';
    if (gm) {
      const artG = gm[1].toLowerCase(), isimG = gm[2].trim();
      if (artG !== artH && kabul(karsilastirFn(isimG, isimH))) {
        return { tur: 'yanlis_artikel', beklenen: artH, yazilan: artG };
      }
      return null;
    }
    if (kabul(karsilastirFn(gTrim, isimH))) {
      return { tur: 'eksik_artikel', beklenen: artH, yazilan: '' };
    }
    return null;
  }

  function ipucuMetni(oge, seviye = 1) {
    const hedef = kanonikCevap(oge);
    if (!hedef) return '';
    const sev = seviye >= 2 ? 2 : 1;
    const art = hedef.match(/^(der|die|das)\s+([^\s]+)$/i);
    if (art) {
      const kelime = art[2];
      const adet = sev === 1 ? 1 : Math.max(2, Math.ceil(kelime.length / 2));
      return `${art[1]} ${kelime.slice(0, adet)}…`;
    }
    const kelimeler = hedef.split(/\s+/).filter(Boolean);
    if (kelimeler.length <= 1) {
      const w = kelimeler[0] || hedef;
      if (sev === 1) return w.slice(0, w.length <= 3 ? 1 : 2) + '…';
      return w.slice(0, Math.max(2, Math.ceil(w.length / 2))) + '…';
    }
    if (sev === 1) {
      const al = kelimeler.length >= 6 ? 2 : 1;
      return kelimeler.slice(0, al).join(' ') + ' …';
    }
    const al = Math.max(1, Math.min(kelimeler.length - 1, Math.ceil(kelimeler.length / 2)));
    return kelimeler.slice(0, al).join(' ') + ' …';
  }

  function ornekDizineEkle(dizin, gorulenCumle, hamCumle, anlam, uniteNo) {
    if (!hamCumle || hamCumle.includes(' / ') || /…|\.\.\./.test(hamCumle)) return;
    const cumle = metinTemizle(hamCumle);
    const tok = tokenlaraBol(cumle);
    if (tok.length < 3 || tok.length > 14) return;
    const anahtarCumle = cumle.toLowerCase();
    const onceki = gorulenCumle.get(anahtarCumle);
    if (onceki) { if (!onceki.anlam && anlam) onceki.anlam = anlam; return; }
    const kayit = { cumle, anlam: anlam || '', uniteNo: uniteNo || 0, uzunluk: tok.length };
    gorulenCumle.set(anahtarCumle, kayit);
    const eklenen = new Set();
    for (const w of tok) {
      const lw = w.toLowerCase();
      if (lw.length < 2 || eklenen.has(lw)) continue;
      eklenen.add(lw);
      if (!dizin.has(lw)) dizin.set(lw, []);
      dizin.get(lw).push(kayit);
    }
  }

  // Örnek cümlenin Türkçesi: düzeltme/dönüştürme sorusunun metni çeviri değildir, gösterilmez.
  function ornekAnlami(kart, oge) {
    if (oge.tip !== 'cift' || !oge.soru) return '';
    if (kart.tur === 'kalip') return oge.soru;
    if (kuralOgeTuru(oge, kart) !== 'cevir') return '';
    const metin = ORTAK.soruMetniTemizle(oge.soru);
    const diyalogCevabi = metin.match(/^—.*—\s*\((.+)\)$/);
    return diyalogCevabi ? diyalogCevabi[1] : metin.replace(/\s*\([^()]*\)$/, '');
  }

  function ornekCumleIndeksiKur(uniteler, okumaParcalari = null) {
    const dizin = new Map();
    const gorulenCumle = new Map();
    for (const u of uniteler || []) {
      const uniteNo = u.no || 0;
      for (const k of u.kartlar || []) {
        if (k.tur !== 'kalip' && k.tur !== 'kural') continue;
        for (const oge of k.ogeler || []) {
          const ham = oge.cevaplar?.[0] || oge.cevap || '';
          ornekDizineEkle(dizin, gorulenCumle, ham, ornekAnlami(k, oge), uniteNo);
        }
      }
      if (typeof u.konu === 'string' && u.konu) {
        for (const satir of u.konu.split(/\r?\n/)) {
          const s = satir.trim();
          if (!s.startsWith('>') || s.includes('✗')) continue;
          const trEs = s.match(/\[tr\](.*?)\[\/tr\]/i);
          if (!trEs) continue;
          const alm = s.slice(1).replace(/\[tr\].*?\[\/tr\]/gi, '').replace(/[*_`]/g, '').replace(/^[\s✓→—–-]+/, '').trim();
          const anlam = trEs[1].replace(/[*_`]/g, '').trim();
          if (alm && /^[A-ZÄÖÜ]/.test(alm)) {
            ornekDizineEkle(dizin, gorulenCumle, alm, anlam, uniteNo);
          }
        }
      }
    }
    const parcalar = Array.isArray(okumaParcalari)
      ? okumaParcalari
      : (globalThis.okumaKutuphanesi?.PARCALAR || []);
    for (const p of parcalar) {
      const uNo = p?.uniteAralik?.[1] || p?.uniteAralik?.[0] || 0;
      for (const c of p?.cumleler || []) {
        ornekDizineEkle(dizin, gorulenCumle, c, '', uNo);
      }
    }
    ornekDizini = dizin;
    return dizin;
  }

  function cekirdekKelimeCikar(oge) {
    const ham = oge?.cevaplar?.[0] || oge?.cevap || '';
    let s = metinTemizle(ham);
    s = s.replace(/^(?:der|die|das|ein|eine|sich)\s+/i, '');
    const parca = tokenlaraBol(s);
    if (!parca.length) return '';
    // Çok kelimeli kelime kartında ana isim/fiil yerine en belirgin uzun kelimeyi seç
    return parca.slice().sort((a, b) => b.length - a.length)[0];
  }

  const AYRILABILIR_ONEKLER = /^(ab|an|auf|aus|bei|ein|fern|her|hin|los|mit|nach|vor|weg|zu|zurück)([a-zäöüß]{3,})$/;

  const DUZENSIZ_FIIL_KOK = {
    gehen: ['gehe', 'gehst', 'geht', 'ging', 'gingen', 'gegangen'],
    fahren: ['fahre', 'fährst', 'fährt', 'fuhr', 'fuhren', 'gefahren'],
    kommen: ['komme', 'kommst', 'kommt', 'kam', 'kamen', 'gekommen'],
    sehen: ['sehe', 'siehst', 'sieht', 'sah', 'sahen', 'gesehen'],
    sprechen: ['spreche', 'sprichst', 'spricht', 'sprach', 'gesprochen'],
    lesen: ['lese', 'liest', 'las', 'lasen', 'gelesen'],
    schreiben: ['schreibe', 'schreibst', 'schreibt', 'schrieb', 'geschrieben'],
    nehmen: ['nehme', 'nimmst', 'nimmt', 'nahm', 'genommen'],
    geben: ['gebe', 'gibst', 'gibt', 'gab', 'gegeben'],
    essen: ['esse', 'isst', 'aß', 'aßen', 'gegessen'],
    trinken: ['trinke', 'trinkst', 'trinkt', 'trank', 'getrunken'],
    finden: ['finde', 'findest', 'findet', 'fand', 'gefunden'],
    bleiben: ['bleibe', 'bleibst', 'bleibt', 'blieb', 'geblieben'],
    treffen: ['treffe', 'triffst', 'trifft', 'traf', 'getroffen'],
    helfen: ['helfe', 'hilfst', 'hilft', 'half', 'geholfen'],
    wissen: ['weiß', 'weißt', 'wisst', 'wusste', 'gewusst'],
    denken: ['denke', 'denkst', 'denkt', 'dachte', 'gedacht'],
    bringen: ['bringe', 'bringst', 'bringt', 'brachte', 'gebracht'],
    liegen: ['liege', 'liegst', 'liegt', 'lag', 'gelegen'],
    stehen: ['stehe', 'stehst', 'steht', 'stand', 'gestanden'],
    sitzen: ['sitze', 'sitzt', 'saß', 'gesessen'],
    schlafen: ['schlafe', 'schläfst', 'schläft', 'schlief', 'geschlafen'],
    tragen: ['trage', 'trägst', 'trägt', 'trug', 'getragen'],
    laufen: ['laufe', 'läufst', 'läuft', 'lief', 'gelaufen'],
    vergessen: ['vergesse', 'vergisst', 'vergaß', 'vergessen'],
  };

  function cekimAdaylariBul(kelime) {
    const adaylar = [];
    const lw = String(kelime || '').toLowerCase();
    if (!lw || lw.length < 3) return adaylar;
    if (/^[A-ZÄÖÜ]/.test(kelime)) {
      for (const ek of ['e', 'en', 'n', 'er', 's', 'es']) {
        const xs = ornekDizini.get(lw + ek);
        if (xs?.length) adaylar.push(...xs);
      }
      return adaylar;
    }
    const duzensiz = globalThis.sozlukMotoru?.duzensizCekimler?.(lw) || DUZENSIZ_FIIL_KOK[lw];
    if (Array.isArray(duzensiz)) {
      for (const f of duzensiz) {
        const xs = ornekDizini.get(String(f).toLowerCase());
        if (xs?.length) adaylar.push(...xs);
      }
    }
    if (/(?:en|eln|ern)$/.test(lw) && lw.length >= 5) {
      const kok = lw.endsWith('eln') || lw.endsWith('ern') ? lw.slice(0, -1) : lw.slice(0, -2);
      if (kok.length >= 3) {
        for (const ek of ['e', 'st', 't', 'en', 'et', 'est', 'te', 'ten', 'tet']) {
          const xs = ornekDizini.get(kok + ek);
          if (xs?.length) adaylar.push(...xs);
        }
        for (const p of [`ge${kok}t`, `ge${kok}en`]) {
          const xs = ornekDizini.get(p);
          if (xs?.length) adaylar.push(...xs);
        }
      }
      const ayr = lw.match(AYRILABILIR_ONEKLER);
      if (ayr) {
        const [, onek, fiil] = ayr;
        const fiilKok = fiil.endsWith('eln') || fiil.endsWith('ern') ? fiil.slice(0, -1) : fiil.endsWith('en') ? fiil.slice(0, -2) : fiil;
        if (fiilKok.length >= 3) {
          const onekAdaylar = ornekDizini.get(onek) || [];
          for (const kayit of onekAdaylar) {
            const toks = tokenlaraBol(kayit.cumle).map(t => t.toLowerCase());
            if (toks.includes(onek) && toks.some(t => t !== onek && t.startsWith(fiilKok) && t.length <= fiilKok.length + 4)) {
              adaylar.push(kayit);
            }
          }
        }
      }
    }
    return adaylar;
  }

  function baglamVurgulaHtml(cumle, hedefKelime, escFn = s => String(s ?? '')) {
    const metin = String(cumle || '');
    const lw = String(hedefKelime || '').toLowerCase();
    if (!metin || !lw) return escFn(metin);
    const ayr = !/^[A-ZÄÖÜ]/.test(hedefKelime) ? lw.match(AYRILABILIR_ONEKLER) : null;
    const onek = ayr ? ayr[1] : null;
    const fiilKok = ayr ? (ayr[2].endsWith('en') ? ayr[2].slice(0, -2) : ayr[2]) : null;
    const govde = !/^[A-ZÄÖÜ]/.test(hedefKelime) && lw.endsWith('en') && lw.length >= 5
      ? lw.slice(0, -2)
      : (/^[A-ZÄÖÜ]/.test(hedefKelime) && lw.length >= 4 ? lw : null);
    const eslesir = parca => {
      const p = parca.toLowerCase();
      if (p === lw) return true;
      if (govde && govde.length >= 4 && (p.startsWith(govde) || p === `ge${govde}t` || p === `ge${govde}en`) && p.length <= govde.length + 5) return true;
      if (onek && fiilKok && fiilKok.length >= 3 && (p === onek || (p.startsWith(fiilKok) && p.length <= fiilKok.length + 4))) return true;
      return false;
    };
    return metin.split(/([\p{L}'-]+)/u).map((parca, idx) => (
      idx % 2 === 1 && eslesir(parca)
        ? `<mark class="baglam-hedef">${escFn(parca)}</mark>`
        : escFn(parca)
    )).join('');
  }

  function ornekCumleBul(kart, oge) {
    if (!kart || kart.tur !== 'kelime' || !oge) return null;
    const kelime = cekirdekKelimeCikar(oge);
    const kayitli = baglamHaritasi.get(kart.id);
    if (kayitli) {
      return { cumle: kayitli.cumle, anlam: kayitli.anlam, esdizim: kayitli.esdizim || '', kelime, kaynak: 'baglam' };
    }
    if (!ornekDizini.size || !kelime || kelime.length < 2) return null;
    let adaylar = ornekDizini.get(kelime.toLowerCase());
    if (!adaylar?.length) adaylar = cekimAdaylariBul(kelime);
    if (!adaylar?.length) return null;
    const hedefTemiz = metinTemizle(oge.cevap).toLowerCase();
    const uNo = kart.unite?.no || 0;
    const suz = adaylar.filter(a => a.cumle.toLowerCase() !== hedefTemiz);
    if (!suz.length) return null;
    const skor = a => {
      let s = 0;
      if (uNo && a.uniteNo === uNo) s -= 100;
      else if (uNo && a.uniteNo > 0 && a.uniteNo < uNo) s -= 40;
      if (!a.anlam) s += 15;
      s += Math.abs(a.uzunluk - 6);
      return s;
    };
    const enIyi = suz.slice().sort((a, b) => skor(a) - skor(b))[0];
    return enIyi ? { cumle: enIyi.cumle, anlam: enIyi.anlam, esdizim: '', kelime, kaynak: 'korpus' } : null;
  }

  function kelimeAsamasi(kart, durumHaritasi, ayar) {
    if (!ayar?.ciftAsama || kart?.tur !== 'kelime') return null;
    const st = durumHaritasi?.get?.(kart.id);
    const S = Number.isFinite(st?.S) ? st.S : 0;
    if (!st || S < 7) {
      return { asama: 1, tur: 'anlama', S, etiket: 'Aşama 1/2 · Anlama (DE → TR)', sonrakiGun: 7 };
    }
    return { asama: 2, tur: 'uretim', S, etiket: 'Aşama 2/2 · Üretim (TR → DE)', sonrakiGun: null };
  }

  // Anlam kartlarında (DE → anlam) Almanca yazı önce gizlenir, kart sesle açılır.
  function onceDinleAcikMi({ ozMod = false, ayar = {}, sessiz = false } = {}) {
    return Boolean(ozMod) && ayar?.onceDinle !== false && !sessiz;
  }

  // Kural sorusunun türü: boşluk, düzeltme, dönüştürme ya da Türkçeden çeviri.
  const TURKCE_HARF = /[ıİğĞşŞçÇ]/;
  // Türkçede ayrı sözcük olarak geçmeyen Almanca işlev sözcükleri (der, er, an, in, am bilerek yok).
  const ALMANCA_ISLEV = new Set(['ich', 'du', 'wir', 'sie', 'ihr', 'es', 'ist', 'sind', 'bin', 'bist', 'hat', 'habe', 'haben', 'das', 'die', 'den', 'dem', 'ein', 'eine', 'einen', 'einem', 'und', 'nicht', 'kein', 'keine', 'mit', 'auf', 'zu', 'von', 'mein', 'meine', 'wo', 'was', 'wie', 'wer', 'wenn', 'man', 'wird', 'werden', 'wurde', 'war', 'für', 'nach']);
  const sozcukler = metin => String(metin || '').toLowerCase().replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const almancaMi = metin => /[äß]/i.test(metin) || /^der \p{Lu}/u.test(metin) || sozcukler(metin).some(w => ALMANCA_ISLEV.has(w));
  function kuralOgeTuru(oge, kart = null) {
    if (!oge) return null;
    if (oge.tip === 'bosluk') return 'bosluk';
    const soru = String(oge.soru || '').trim();
    if (/^✗/.test(soru) || /hata düzelt/i.test(kart?.baslik || '')) return 'duzelt';
    const govde = ORTAK.soruMetniTemizle(soru).replace(/\([^()]*\)/g, ' ').trim();
    if (!/\p{L}/u.test(govde) || /[→+]|\s\/|\/\s/.test(govde) || almancaMi(govde)) return 'donustur';
    // Türkçe harf ya da özel ada kesme işaretiyle ek (Berlin'e) Türkçe cümle işaretidir.
    if (TURKCE_HARF.test(govde) || /\p{L}['’]\p{L}/u.test(govde)) return 'cevir';
    const cevapSoz = new Set((oge.cevaplar?.length ? oge.cevaplar : [oge.cevap]).flatMap(sozcukler));
    const soz = sozcukler(govde);
    return (soz.length > 1 || /[.!?]$/.test(govde)) && !soz.some(w => w.length > 2 && cevapSoz.has(w)) ? 'cevir' : 'donustur';
  }

  const OGE_YONERGESI = {
    duzelt: 'Bu Almanca cümlede bir hata var; doğrusunu yaz.',
    donustur: 'Verilen Almanca biçimi istenen yapıya dönüştür.',
    cevir: 'Türkçe cümleyi Almancaya çevir.',
    bosluk: 'Boşluğu doğru biçimle doldur.',
  };
  // Havuzun kendi yönergesi yeterliyse '' döner. Karma havuzda ("tamamla ya da çevir") bu sorunun kendi türü söylenir.
  function kuralOgeYonergesi(oge, kart = null, { gizli = false } = {}) {
    const tur = kuralOgeTuru(oge, kart);
    if (!gizli) {
      const turler = new Set((kart?.ogeler || []).map(o => kuralOgeTuru(o, kart)));
      // Düzeltme havuzunun yönergesi "bazı cümleler zaten doğru olabilir" der; o not korunur.
      if (kart?.talimat?.length && (turler.size < 2 || tur === 'duzelt')) return '';
      if (tur === 'donustur') return '';
    }
    if (tur === 'cevir' && /\([^()]+\)/.test(String(oge?.soru || ''))) return 'Türkçe cümleyi Almancaya çevir; parantezdeki ipucuna uy.';
    return OGE_YONERGESI[tur] || '';
  }

  function sesleYazmaDestegi() {
    return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function ogrenmeAsamasi(kart, oge, durumHaritasi, secenek = {}) {
    if (secenek?.tanitim) return { no: 1, kod: 'ornek', etiket: '1/8 · Örnek' };
    const adimTuru = secenek?.adimTuru || null;
    if (adimTuru === 'kalicilik' || adimTuru === 'kontrol') {
      return { no: 8, kod: 'gecikmeli_kontrol', etiket: '8/8 · Gecikmeli kontrol' };
    }
    if (adimTuru === 'durum' || adimTuru === 'konusma' || adimTuru === 'diyalog') {
      return { no: 7, kod: 'gercek_konusma', etiket: '7/8 · Gerçek konuşma' };
    }
    if (adimTuru === 'aktarim' || adimTuru === 'baglam' || adimTuru === 'ayirt') {
      return { no: 6, kod: 'yeni_baglam', etiket: '6/8 · Yeni bağlam' };
    }
    if (kart?.tur === 'tanima' || oge?.tip === 'tanima' || secenek?.anlamaAsamasi) {
      return { no: 2, kod: 'anlama', etiket: '2/8 · Anlama' };
    }
    if (adimTuru === 'eslestir' || adimTuru === 'dinle_anla' || secenek?.tasModu === true) {
      return { no: 3, kod: 'secenekli', etiket: '3/8 · Seçenekli' };
    }
    if (secenek?.tasModu === undefined && karttaTasAcikMi(kart, oge, durumHaritasi, secenek)) {
      return { no: 3, kod: 'secenekli', etiket: '3/8 · Seçenekli' };
    }
    if (oge?.tip === 'bosluk') {
      return { no: 4, kod: 'bosluk', etiket: '4/8 · Seçeneksiz boşluk' };
    }
    return { no: 5, kod: 'bagimsiz_uretim', etiket: '5/8 · Bağımsız üretim' };
  }

  function kelimeBilgisiAyristir(de, not = '') {
    const d = String(de || '').trim();
    const n = String(not || '').trim();
    const artM = d.match(/^(der|die|das)\s+/i);
    const cogulM = n.match(/(?:çoğul|Pl\.?)\s*[:：]?\s*([^·;,\n]+)/i);
    const telaffuzM = n.match(/telaffuz\s*[:：]\s*([^·;\n]+)/i);
    const cekimM = n.match(/((?:hat|ist|wird)\s+[a-zäöüß]+(?:\s+[a-zäöüß]+)?)/i)
      || n.match(/Partizip II\s*[:：]\s*([^·;\n]+)/i)
      || n.match(/([a-zäöüß]+t,\s*[a-zäöüß]+t(?:e|en)?,\s*(?:hat|ist)\s+[a-zäöüß]+)/i);
    const edatM = n.match(/((?:über|für|auf|an|in|mit|von|vor|nach|zu|bei|aus|um|gegen|unter|zwischen)\s*\+\s*(?:Akk|Dat|Gen)\.?|\+\s*(?:Dat|Akk|Gen)(?:\s*\+\s*(?:Dat|Akk))?)/i);
    const yardimci = /\bist\s+[a-zäöüß]*(?:ge)?[a-zäöüß]+(?:en|t)\b/i.test(n) || /\bsein\s+yardımcı/i.test(n)
      ? 'sein'
      : (/\bhat\s+[a-zäöüß]*(?:ge)?[a-zäöüß]+(?:en|t)\b/i.test(n) ? 'haben' : null);
    const ayrilabilir = /\bayrılabilir\b/i.test(n);
    const donuslu = /^sich\s+/i.test(d) || /\bdönüşlü\b/i.test(n);
    const nDekl = /N-Deklination/i.test(n);
    const etiketler = [];
    if (artM) etiketler.push(artM[1].toLowerCase());
    if (cogulM) etiketler.push(`çoğul: ${cogulM[1].trim()}`);
    if (nDekl) etiketler.push('N-Deklination');
    if (cekimM) etiketler.push(cekimM[1].trim());
    else if (yardimci) etiketler.push(`Perfekt: ${yardimci}`);
    if (ayrilabilir) etiketler.push('ayrılabilir');
    if (donuslu) etiketler.push('dönüşlü');
    if (edatM) etiketler.push(edatM[1].trim());
    if (telaffuzM) etiketler.push(`telaffuz: ${telaffuzM[1].trim()}`);
    return {
      artikel: artM ? artM[1].toLowerCase() : null,
      cogul: cogulM ? cogulM[1].trim() : null,
      nDeklination: nDekl,
      cekim: cekimM ? cekimM[1].trim() : null,
      yardimci,
      ayrilabilir,
      donuslu,
      edat: edatM ? edatM[1].trim() : null,
      telaffuz: telaffuzM ? telaffuzM[1].trim() : null,
      etiketler,
    };
  }

  return {
    GIRIS_MODU_ANAHTAR,
    girisModuOku,
    girisModuYaz,
    zorlukKademesi,
    tasUygunMu,
    karttaTasAcikMi,
    bicimAilesi,
    sifatMi,
    fiilMi,
    taslariUret,
    isimArtikeli,
    artikelEkleMetin,
    artikelHatasiMi,
    ipucuMetni,
    baglamYukle,
    baglamHazirla,
    baglamVurgulaHtml,
    ornekCumleIndeksiKur,
    ornekCumleBul,
    kelimeAsamasi,
    ogrenmeAsamasi,
    kelimeBilgisiAyristir,
    sesleYazmaDestegi,
    onceDinleAcikMi,
    kuralOgeTuru,
    kuralOgeYonergesi,
  };
})();
