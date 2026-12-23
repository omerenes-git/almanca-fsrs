'use strict';

/* Çevrimdışı Türkçe → Almanca kelime ipucu motoru.
   Açılışta icerik/*.md içindeki tüm ## kelime ve ## tanima kayıtlarından ve
   çekirdek temel sözlükten dizin kurar; YALNIZ kartın kendi Almanca çözümünde
   (oge.cevaplar) doğrulanan karşılıkları tıklanabilir yapar. */
globalThis.kelimeIpucu = (() => {
  const ORTAK = globalThis.ortak || (typeof require === 'function' ? require('./ortak.js') : null);
  const trKucuk = s => String(s || '').normalize('NFC')
    .replace(/I/g, 'ı').replace(/İ/g, 'i').replace(/i\u0307/g, 'i')
    .replace(/[âÂ]/g, 'a').replace(/[îÎ]/g, 'i').replace(/[ûÛ]/g, 'u')
    .toLowerCase();

  const deNorm = s => String(s || '').normalize('NFC').toLowerCase()
    .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');

  const TR_HARF_RX = /[A-Za-zçğıöşüÇĞİÖŞÜâîûÂÎÛ]/;
  const TR_KELIME_RX = /[A-Za-zÄÖÜäöüßçğıöşüÇĞİÖŞÜâîûÂÎÛ]+/g;
  const KELIME_PARCA_RX = /([A-Za-zçğıöşüÇĞİÖŞÜâîûÂÎÛ]+(?:[’'][A-Za-zçğıöşüÇĞİÖŞÜâîûÂÎÛ]+)?)/g;

  const IKI_HARF_KOK = new Set([
    'ev', 'iş', 'al', 'ol', 'et', 'ed', 'ye', 'yi', 'de', 'di', 'ad', 'su', 'el',
    'az', 'en', 'ay', 'ön', 'iç', 'üç', 'on', 'bu', 'şu', 've', 'ne', 'ki', 'ya',
    'da', 'an', 'ek', 'ot', 'aç', 'at', 'as', 'aş', 'ak', 'ok', 'un', 'iz', 'öz', 'oy',
    'il', 'is', 'eş', 'es', 'in', 'ün',
  ]);

  const DE_EK_RX = /^(?:e|en|er|es|em|st|t|te|ten|tet|test|et|est|ete|eten|etet|etest|s|n|nd|nde|nden|nder|ndes|ste|stem|sten|ster|stes)?$/;

  const DE_IRREG = {
    sein: ['bin', 'bist', 'ist', 'sind', 'seid', 'war', 'waren', 'warst', 'wart', 'ware', 'gewesen', 'sei'],
    haben: ['habe', 'hast', 'hat', 'habt', 'hatte', 'hatten', 'hattest', 'hattet', 'gehabt'],
    werden: ['werde', 'wirst', 'wird', 'wurde', 'wurden', 'wurdest', 'wurdet', 'geworden', 'worden'],
    konnen: ['kann', 'kannst', 'konnt', 'konnte', 'konnten', 'gekonnt'],
    mussen: ['muss', 'musst', 'musste', 'mussten', 'gemusst'],
    wollen: ['will', 'willst', 'wollte', 'wollten', 'gewollt'],
    durfen: ['darf', 'darfst', 'durft', 'durfte', 'durften', 'gedurft'],
    sollen: ['soll', 'sollst', 'sollte', 'sollten', 'gesollt'],
    mogen: ['mag', 'magst', 'mochte', 'mochten', 'mochtest', 'mochtet', 'gemocht'],
    wissen: ['weiss', 'weisst', 'wusste', 'wussten', 'gewusst'],
    heissen: ['heisst', 'hiess'],
    gehen: ['ging', 'gingen', 'gegangen'],
    fahren: ['fahrt', 'fahrst', 'fuhr', 'fuhren', 'gefahren'],
    kommen: ['kam', 'kamen', 'gekommen'],
    nehmen: ['nimm', 'nimmst', 'nimmt', 'nahm', 'nahmen', 'genommen'],
    geben: ['gib', 'gibst', 'gibt', 'gab', 'gaben', 'gegeben'],
    sehen: ['sieh', 'siehst', 'sieht', 'sah', 'sahen', 'gesehen'],
    sprechen: ['sprich', 'sprichst', 'spricht', 'sprach', 'sprachen', 'gesprochen'],
    essen: ['iss', 'isst', 'ass', 'assen', 'gegessen'],
    trinken: ['trank', 'tranken', 'getrunken'],
    lesen: ['lies', 'liest', 'las', 'lasen', 'gelesen'],
    schreiben: ['schrieb', 'schrieben', 'geschrieben'],
    schlafen: ['schlaft', 'schlafst', 'schlief', 'schliefen', 'geschlafen'],
    laufen: ['lauft', 'laufst', 'lief', 'liefen', 'gelaufen'],
    helfen: ['hilf', 'hilfst', 'hilft', 'half', 'halfen', 'geholfen'],
    treffen: ['triff', 'triffst', 'trifft', 'traf', 'trafen', 'getroffen'],
    finden: ['fand', 'fanden', 'gefunden'],
    bleiben: ['blieb', 'blieben', 'geblieben'],
    bringen: ['brachte', 'brachten', 'gebracht'],
    denken: ['dachte', 'dachten', 'gedacht'],
    kennen: ['kannte', 'kannten', 'gekannt'],
    nennen: ['nannte', 'nannten', 'genannt'],
    stehen: ['stand', 'standen', 'gestanden'],
    verstehen: ['verstand', 'verstanden'],
    liegen: ['lag', 'lagen', 'gelegen'],
    sitzen: ['sass', 'sassen', 'gesessen'],
    fliegen: ['flog', 'flogen', 'geflogen'],
    ziehen: ['zog', 'zogen', 'gezogen'],
    verlieren: ['verlor', 'verloren'],
    gewinnen: ['gewann', 'gewonnen'],
    beginnen: ['begann', 'begonnen'],
    vergessen: ['vergiss', 'vergisst', 'vergass'],
    bekommen: ['bekam', 'bekamen'],
    tragen: ['tragt', 'tragst', 'trug', 'trugen', 'getragen'],
    waschen: ['wascht', 'wusch', 'gewaschen'],
    halten: ['halt', 'haltst', 'hielt', 'hielten', 'gehalten'],
    lassen: ['lass', 'lasst', 'liess', 'liessen', 'gelassen'],
    fallen: ['fallt', 'fiel', 'fielen', 'gefallen'],
    rufen: ['rief', 'riefen', 'gerufen'],
    tun: ['tu', 'tust', 'tut', 'tat', 'taten', 'getan'],
    bitten: ['bat', 'baten', 'gebeten'],
    bieten: ['bot', 'boten', 'geboten'],
    schliessen: ['schloss', 'geschlossen'],
    entscheiden: ['entschied', 'entschieden'],
    empfehlen: ['empfiehlt', 'empfahl', 'empfohlen'],
    scheinen: ['schien', 'geschienen'],
    steigen: ['stieg', 'gestiegen'],
    sterben: ['stirbt', 'starb', 'gestorben'],
    werfen: ['wirft', 'warf', 'geworfen'],
    brechen: ['bricht', 'brach', 'gebrochen'],
    geschehen: ['geschieht', 'geschah'],
    leihen: ['lieh', 'geliehen'],
    vermeiden: ['vermied', 'vermieden'],
    vergleichen: ['verglich', 'verglichen'],
    schneiden: ['schnitt', 'geschnitten'],
    streiten: ['stritt', 'gestritten'],
    riechen: ['roch', 'gerochen'],
    singen: ['sang', 'gesungen'],
    schwimmen: ['schwamm', 'geschwommen'],
    springen: ['sprang', 'gesprungen'],
    sinken: ['sank', 'gesunken'],
    wachsen: ['wachst', 'wuchs', 'gewachsen'],
    ein: ['eine', 'einen', 'einem', 'einer', 'eines'],
    kein: ['keine', 'keinen', 'keinem', 'keiner', 'keines'],
    mein: ['meine', 'meinen', 'meinem', 'meiner', 'meines'],
    dein: ['deine', 'deinen', 'deinem', 'deiner', 'deines'],
    unser: ['unsere', 'unseren', 'unserem', 'unserer', 'unseres'],
    dieser: ['diese', 'dieses', 'diesen', 'diesem'],
    jeder: ['jede', 'jedes', 'jeden', 'jedem'],
    welcher: ['welche', 'welches', 'welchen', 'welchem'],
    andere: ['anders', 'anderer', 'anderes', 'anderen', 'anderem'],
    alle: ['aller', 'alles', 'allen', 'allem'],
    beide: ['beiden', 'beider', 'beides'],
    viel: ['viele', 'vielen', 'vielem', 'vieler', 'vieles', 'mehr', 'meisten'],
    gut: ['gute', 'guten', 'gutem', 'guter', 'gutes', 'besser', 'besten'],
    gross: ['grosse', 'grossen', 'grosser', 'grosses', 'grossten'],
    hoch: ['hohe', 'hohen', 'hoher', 'hohes', 'hochsten'],
    nah: ['nahe', 'naher', 'nachste', 'nachsten', 'nachstes', 'nachster'],
    ich: ['mich', 'mir'],
    du: ['dich', 'dir'],
    er: ['ihn', 'ihm'],
    sie: ['ihr', 'ihnen'],
    wir: ['uns'],
    ihr: ['ihre', 'ihren', 'ihrem', 'ihrer', 'ihres', 'euch'],
    das: ['dem', 'den', 'des'],
    der: ['den', 'dem', 'des'],
    die: ['der', 'den'],
    von: ['vom', 'davon'],
    in: ['im', 'ins', 'darin'],
    an: ['am', 'ans', 'daran'],
    zu: ['zum', 'zur', 'dazu'],
    bei: ['beim'],
    auf: ['aufs', 'darauf'],
    fur: ['furs', 'dafur'],
    durch: ['durchs', 'dadurch'],
    uber: ['ubers', 'daruber'],
    unter: ['unters', 'darunter'],
    vor: ['vors', 'davor'],
    mit: ['damit'],
    gegen: ['dagegen'],
    nach: ['danach'],
  };

  const SEP_PREF = [
    'ab', 'an', 'auf', 'aus', 'bei', 'ein', 'fest', 'her', 'hin', 'los', 'mit',
    'nach', 'teil', 'um', 'vor', 'weg', 'weiter', 'zu', 'zuruck', 'zusammen',
  ];

  const DE_SKIP = new Set([
    'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer', 'eines',
    'sich', 'etw', 'jdn', 'jdm', 'jds', 'etwas', 'jemanden', 'jemandem', 'zu', 'und', 'oder',
    'dat', 'akk', 'gen', 'nom',
  ]);

  const DE_STOP = new Set((
    'ich du er sie es wir ihr der die das den dem des ein eine einen einem einer eines '
    + 'nicht kein keine keinen keinem ist sind bist bin seid war waren hat hast haben habt hatte '
    + 'wird wirst werden wurde mit für von auf nach zu aus bei über unter vor hinter neben '
    + 'zwischen durch gegen ohne um und oder aber sondern weil dass wenn obwohl als wie wo '
    + 'woher wohin wer was wann warum mein meine meinen dein deine sein seine ihr ihre unser '
    + 'unsere dieser diese dieses diesen diesem jeder jede jedes man es sich hier dort heute '
    + 'morgen gestern schon noch sehr viel bitte danke hallo tschüss guten kann muss will darf '
    + 'soll möchte habe werde mache gehe komme fahre arbeite lerne spreche schreibe lese wohne '
    + 'heiße esse trinke schlafe sagt fragt erklärt meint behauptet'
  ).split(' '));

  const SORU_EKLERI = new Set((
    'mı mi mu mü mısın misin musun müsün mısınız misiniz musunuz müsünüz '
    + 'mıyım miyim muyum müyüm mıyız miyiz muyuz müyüz mıydı miydi muydu müydü miydiniz'
  ).split(' '));

  const TEMEL_SOZLUK = [
    // Artikeller, zamirler, soru sözcükleri
    ['ein / eine / einmal', 'bir'],
    ['der / die / das', 'bu, şu, o'],
    ['dieser / diese / dieses', 'bu, bunu, bundan'],
    ['das / dies / damit / dazu / davon / dafür / daran / darüber / dagegen / darauf', 'bu, bunu, buna, bundan'],
    ['es / ihn / sie / den', 'onu'],
    ['jeder / jede / jedes', 'her'],
    ['welcher / welche / welches', 'hangi'],
    ['andere', 'başka, diğer'],
    ['eigen / selbst', 'kendi'],
    ['kein', 'hiç, yok, hiçbir'],
    ['beide', 'her iki'],
    ['ich', 'ben, benim, bana, beni'],
    ['du', 'sen, senin, sana, seni'],
    ['er', 'o, onun, ona, onu'],
    ['sie', 'o, onun, ona, onlar'],
    ['wir', 'biz, bizim, bize, bizi'],
    ['ihr', 'siz, sizin, size'],
    ['Sie', 'siz, sizin, size, sizi'],
    ['mein', 'benim'],
    ['dein', 'senin'],
    ['sein', 'onun'],
    ['ihr', 'onun, onların'],
    ['unser', 'bizim'],
    ['Ihr', 'sizin'],
    ['sich / euch / mich', 'kendini, kendinizi, kendimi'],
    ['was', 'ne'],
    ['wie', 'nasıl, kaç, gibi'],
    ['wie / wie viel', 'ne kadar'],
    ['wie oft', 'kaç kez'],
    ['wie heißen', 'adın ne, adınız ne'],
    ['wo', 'nerede'],
    ['wohin', 'nereye'],
    ['woher', 'nereden, nereli'],
    ['wann', 'ne zaman'],
    ['warum', 'neden, niçin'],
    ['wer', 'kim'],
    ['niemand', 'kimse'],
    ['etwas / nichts', 'şey, bir şey, hiçbir şey'],
    ['die Sache / das Ding', 'şey'],

    // Günler ve aylar
    ['der Montag', 'pazartesi'],
    ['der Dienstag', 'salı'],
    ['der Mittwoch', 'çarşamba'],
    ['der Donnerstag', 'perşembe'],
    ['der Freitag', 'cuma'],
    ['der Samstag', 'cumartesi'],
    ['der Sonntag', 'pazar'],
    ['der Januar', 'ocak'],
    ['der Februar', 'şubat'],
    ['der März', 'mart'],
    ['der April', 'nisan'],
    ['der Mai', 'mayıs'],
    ['der Juni', 'haziran'],
    ['der Juli', 'temmuz'],
    ['der August', 'ağustos'],
    ['der September', 'eylül'],
    ['der Oktober', 'ekim'],
    ['der November', 'kasım'],
    ['der Dezember', 'aralık'],

    // Diller, ülkeler, şehirler
    ['Deutsch / das Deutsch', 'almanca'],
    ['Englisch', 'ingilizce'],
    ['Türkisch', 'türkçe'],
    ['Französisch', 'fransızca'],
    ['Italienisch', 'italyanca'],
    ['Spanisch', 'ispanyolca'],
    ['Deutschland', 'almanya'],
    ['die Türkei', 'türkiye'],
    ['Österreich', 'avusturya'],
    ['die Schweiz', 'isviçre'],
    ['Italien', 'italya'],
    ['Spanien', 'ispanya'],
    ['Europa', 'avrupa'],
    ['Berlin', 'berlin'],
    ['Hamburg', 'hamburg'],
    ['München', 'münih'],
    ['Köln', 'köln'],
    ['Istanbul', 'istanbul'],
    ['Izmir', 'izmir'],
    ['der Hauptbahnhof', 'hauptbahnhof'],

    // Renkler
    ['blau', 'mavi'],
    ['schwarz', 'siyah'],
    ['weiß', 'beyaz'],
    ['rot', 'kırmızı'],
    ['gelb', 'sarı'],
    ['grün', 'yeşil'],
    ['grau', 'gri'],
    ['braun', 'kahverengi'],

    // Bağlaçlar, edatlar, zarflar, sıfatlar
    ['und', 've'],
    ['aber / jedoch', 'ama, fakat, ancak'],
    ['allerdings', 'ancak'],
    ['oder', 'veya, ya da'],
    ['sowohl … als auch', 'hem'],
    ['entweder', 'ya'],
    ['weder', 'ne'],
    ['sondern auch', 'aynı zamanda'],
    ['auch', 'da, de'],
    ['denn / doch / dass', 'ki, ya, olduğunu'],
    ['nicht / kein', 'değil, yok'],
    ['nicht mehr', 'artık'],
    ['auf keinen Fall / niemals / nie', 'kesinlikle hayır, asla, hiç'],
    ['für / weil / um / damit / wegen / da / vorhaben', 'için'],
    ['damit / dass / weil', 'diye'],
    ['mit', 'ile'],
    ['in', 'içinde, içine'],
    ['bei', 'yanında'],
    ['am / um', 'tarihinde, günü, da, de'],
    ['um / spät', 'saat'],
    ['nach', 'sonra, göre'],
    ['später / danach / dann / nachdem', 'sonra'],
    ['vor', 'önce, önünde'],
    ['bevor / vorher / früher / zuerst', 'önce'],
    ['bis', 'kadar'],
    ['seit', 'beri'],
    ['wegen / aufgrund', 'nedeniyle, yüzünden'],
    ['trotz', 'rağmen'],
    ['über', 'hakkında, üzerinde, üzerine, dair'],
    ['auf / über', 'üstüne, üstünde, üzerinde, üzerine'],
    ['neben', 'yanında'],
    ['hinter', 'arkasında'],
    ['unter', 'altında'],
    ['zwischen', 'arasında'],
    ['gegen / gegenüber / dagegen', 'karşı'],
    ['ohne', 'olmadan'],
    ['statt / anstatt', 'yerine'],
    ['an … Stelle', 'yerinde'],
    ['von / durch', 'tarafından'],
    ['laut / zufolge', 'göre'],
    ['weil / denn', 'çünkü'],
    ['obwohl', 'rağmen'],
    ['zwar', 'gerçi'],
    ['wenn', 'eğer, zaman'],
    ['als', 'iken, zaman, olarak'],
    ['hingegen / wenn', 'ise'],
    ['sondern', 'aksine'],
    ['deshalb / daher / deswegen', 'bu yüzden, bu nedenle'],
    ['somit / dadurch', 'böylece'],
    ['außerdem', 'ayrıca'],
    ['trotzdem', 'buna rağmen'],
    ['einerseits', 'bir yandan'],
    ['andererseits', 'diğer yandan'],
    ['gleichzeitig', 'aynı zamanda'],
    ['mehr', 'daha, fazla'],
    ['noch / immer noch', 'daha, henüz, hâlâ'],
    ['früher', 'daha önce'],
    ['je', 'ne kadar'],
    ['desto', 'o kadar'],
    ['sehr / zu / am liebsten', 'çok'],
    ['zu viel', 'çok fazla, aşırı'],
    ['viel', 'çok, birçok, pek'],
    ['wenig / kurz', 'az'],
    ['etwas / ein bisschen', 'biraz'],
    ['ganz / alle / alles', 'bütün, tüm, her şey, her'],
    ['hier', 'burada, buraya, burası, işte'],
    ['dort', 'orada'],
    ['draußen', 'dışarı, dışarısı'],
    ['herein', 'içeri'],
    ['zurück', 'geri'],
    ['jetzt', 'şimdi'],
    ['sofort', 'hemen'],
    ['schon / bereits', 'zaten, bile, çoktan'],
    ['immer', 'hep, her zaman, giderek'],
    ['wieder', 'tekrar'],
    ['ständig', 'sürekli'],
    ['auf Dauer', 'uzun vadede'],
    ['nur', 'sadece, yalnızca, ancak'],
    ['erst', 'ancak'],
    ['kaum', 'pek'],
    ['ziemlich', 'epey'],
    ['wahrscheinlich / wohl / dürfte', 'muhtemelen'],
    ['vielleicht', 'belki'],
    ['leider', 'maalesef, üzülerek, ne yazık ki'],
    ['natürlich', 'tabii'],
    ['gerade', 'şu an'],
    ['kurz davor', 'üzere'],
    ['zusammen', 'birlikte'],
    ['allein', 'yalnız'],
    ['so', 'böyle'],
    ['wenn … doch', 'keşke'],
    ['vor allem / besonders', 'özellikle'],
    ['vor Ort', 'yüz yüze'],
    ['online', 'çevrim içi'],
    ['letzte', 'geçen'],
    ['nächste', 'gelecek, önümüzdeki, ertesi'],
    ['erste', 'ilk'],
    ['einzig', 'tek'],
    ['gleich', 'aynı, hemen'],
    ['bestimmt', 'kesin'],
    ['plötzlich', 'birden'],
    ['unterschiedlich / anders / verschieden', 'farklı'],
    ['genau / völlig / komplett / vollständig / Punkt', 'tam, tamamen'],
    ['wörtlich', 'tam olarak'],
    ['dann', 'o zaman'],
    ['früh', 'erken'],
    ['spät', 'geç'],
    ['gut / schön / sollte', 'iyi, iyi olur'],
    ['schön', 'güzel'],
    ['recht', 'haklı'],
    ['schlecht', 'kötü'],
    ['richtig / wahr', 'doğru'],
    ['alt', 'yaşlı, eski'],
    ['neu', 'yeni'],
    ['groß', 'büyük, uzun'],
    ['klein', 'küçük'],
    ['weit', 'uzak'],
    ['nah', 'yakın'],
    ['schnell', 'hızlı'],
    ['langsam', 'yavaş'],
    ['teuer', 'pahalı'],
    ['billig / günstig', 'ucuz, uygun'],
    ['passend / einverstanden / geeignet / bezahlbar', 'uygun'],
    ['wichtig', 'önemli'],
    ['interessant', 'ilginç'],
    ['fertig', 'hazır, bitmiş'],
    ['voll', 'dolu'],
    ['leer', 'boş'],
    ['offen / klar', 'açık, net'],
    ['geschlossen / zu', 'kapalı'],
    ['lecker', 'lezzetli'],
    ['pünktlich', 'dakik, zamanında'],
    ['zufrieden', 'memnun'],
    ['müde', 'yorgun'],
    ['glücklich', 'mutlu'],
    ['froh', 'kutlu'],
    ['dankbar', 'minnettar'],
    ['reich', 'zengin'],
    ['flexibel', 'esnek'],
    ['ehrlich', 'dürüst'],
    ['sensibel', 'hassas'],
    ['angenehm', 'hoş'],
    ['stark / hart', 'sert'],
    ['reichlich', 'bol'],
    ['knapp', 'kıt'],
    ['hungrig', 'aç'],
    ['schüchtern', 'utangaç'],
    ['fit', 'fit'],
    ['von hier', 'buralı'],
    ['grundlegend', 'kökten'],
    ['abhängig', 'bağlı'],
    ['möglich', 'mümkün'],
    ['erfolgreich', 'başarılı'],
    ['regelmäßig', 'düzenli'],
    ['kostenlos', 'ücretsiz'],
    ['verloren', 'kayıp'],
    ['erheblich / deutlich', 'önemli ölçüde, belirgin biçimde'],
    ['mehrmalig / mehrfach', 'birkaç kez'],
    ['weitere', 'ek'],
    ['sinnvoll / logisch', 'mantıklı'],
    ['einfach', 'kolay, basit'],
    ['schwer / schwierig', 'zor'],
    ['nötig / müssen', 'lazım'],
    ['bar', 'nakit'],

    // Sayılar
    ['eins', 'bir'],
    ['zwei', 'iki'],
    ['drei', 'üç'],
    ['vier', 'dört'],
    ['fünf', 'beş'],
    ['sechs', 'altı'],
    ['sieben', 'yedi'],
    ['acht', 'sekiz'],
    ['neun', 'dokuz'],
    ['zehn', 'on'],
    ['hundert', 'yüz'],
    ['das Prozent', 'yüzde'],

    // Temel fiiller ve kalıplar
    ['sein', 'olmak, var'],
    ['haben', 'var, sahip olmak'],
    ['es gibt', 'var'],
    ['fehlen', 'var'],
    ['werden', 'olmak'],
    ['wollen', 'istemek'],
    ['möchten', 'istemek'],
    ['müssen', 'gerekmek, zorunda olmak'],
    ['brauchen / benötigen', 'gerekmek, ihtiyaç duymak, ihtiyacı olmak, lazım'],
    ['sollen', 'gerekmek'],
    ['können', 'ebilmek'],
    ['dürfen', 'izinli olmak, izin'],
    ['machen / tun / treiben', 'yapmak, etmek'],
    ['stellen / legen / setzen', 'koymak'],
    ['nehmen', 'almak'],
    ['bekommen', 'almak'],
    ['kaufen', 'satın almak'],
    ['geben', 'vermek'],
    ['kommen', 'gelmek'],
    ['gehen', 'gitmek'],
    ['fahren / funktionieren', 'gitmek, sürmek, çalışmak'],
    ['fliegen', 'uçmak'],
    ['ausgehen / hinausgehen / rausgehen', 'çıkmak, dışarı çıkmak'],
    ['eintreten / hineingehen', 'girmek'],
    ['sagen', 'söylemek, demek'],
    ['wissen', 'bilmek'],
    ['kennen', 'tanımak, bilmek'],
    ['kennenlernen', 'tanışmak'],
    ['sehen', 'görmek'],
    ['finden', 'bulmak'],
    ['suchen', 'aramak'],
    ['bleiben', 'kalmak'],
    ['dran', 'kalmak, varmak'],
    ['zu spät kommen', 'geç kalmak'],
    ['stehen', 'durmak'],
    ['liegen', 'durmak, yatmak'],
    ['sitzen', 'oturmak'],
    ['warten', 'beklemek'],
    ['schicken / senden', 'göndermek'],
    ['sich melden', 'dönmek, haber vermek'],
    ['zurückkommen', 'dönmek'],
    ['helfen', 'yardım etmek'],
    ['bitten', 'rica etmek'],
    ['danken', 'teşekkür etmek'],
    ['grüßen', 'selam söylemek, selam'],
    ['besuchen', 'ziyaret etmek'],
    ['sich treffen', 'görüşmek, buluşmak'],
    ['bis bald', 'görüşürüz'],
    ['gefallen', 'hoşuna gitmek, hoşuma, hoş'],
    ['schmecken', 'lezzetli gelmek'],
    ['mögen / lieben', 'sevmek'],
    ['aufstehen', 'kalkmak'],
    ['aussteigen', 'inmek'],
    ['einsteigen', 'binmek'],
    ['umsteigen', 'aktarma yapmak'],
    ['anprobieren', 'denemek'],
    ['umtauschen', 'değiştirmek'],
    ['zurückgeben', 'iade etmek'],
    ['bezahlen / zahlen', 'ödemek'],
    ['zeigen', 'göstermek'],
    ['bringen', 'getirmek'],
    ['mitbringen', 'beraberinde getirmek'],
    ['vergessen', 'unutmak'],
    ['verlieren', 'kaybetmek'],
    ['essen', 'yemek'],
    ['trinken', 'içmek'],
    ['kochen', 'pişirmek, yemek yapmak'],
    ['rauchen', 'sigara içmek, sigara'],
    ['schlafen', 'uyumak'],
    ['lesen', 'okumak'],
    ['schreiben / stehen', 'yazmak'],
    ['sprechen / reden', 'konuşmak'],
    ['erzählen', 'anlatmak'],
    ['mitteilen', 'bildirmek'],
    ['hören', 'dinlemek, duymak'],
    ['zuhören', 'dinlemek'],
    ['arbeiten', 'çalışmak'],
    ['lernen', 'öğrenmek'],
    ['wohnen', 'oturmak, yaşamak'],
    ['leben', 'yaşamak'],
    ['heißen', 'adı olmak'],
    ['beginnen / anfangen', 'başlamak'],
    ['aufhören', 'bırakmak, durmak'],
    ['öffnen / aufmachen', 'açmak'],
    ['schließen / zumachen', 'kapatmak'],
    ['verschieben', 'ertelemek, almak, kaydırmak'],
    ['absagen', 'iptal etmek'],
    ['weh tun / schmerzen', 'ağrımak'],
    ['abhängen', 'bağlı olmak'],
    ['erklären', 'açıklamak'],
    ['verstehen', 'anlamak'],
    ['feststellen', 'fark etmek'],
    ['wiederholen', 'tekrarlamak, tekrar etmek'],
    ['vergehen / laufen / aussehen / vorbeigehen / bestehen', 'geçmek'],
    ['glauben / denken / überlegen', 'sanmak, düşünmek'],
    ['hoffen', 'ummak'],
    ['wünschen', 'dilemek, arzu etmek'],
    ['sich freuen / angenehm / erwarten', 'memnun olmak, beklemek, sabırsızlıkla beklemek'],
    ['gern', 'memnuniyetle'],
    ['regnen', 'yağmur yağmak, yağmur, yağmak'],
    ['annehmen', 'kabul etmek, kabul'],
    ['untersuchen', 'muayene etmek'],
    ['warnen', 'uyarmak, karşı'],
    ['fernsehen', 'televizyon izlemek, televizyon'],
    ['sich interessieren', 'ilgisini çekmek, ilgimi, çekiyor'],
    ['umsetzen', 'uygulamak'],
    ['wäre / würde', 'olsaydım, olsaydı, olursa, olsa'],
    ['bereuen', 'pişman olmak'],
    ['leiden', 'muzdarip olmak'],
    ['vorschlagen', 'önermek'],
    ['bestellen', 'sipariş vermek'],
    ['reservieren', 'rezervasyon yapmak'],
    ['passen', 'uymak, uygun olmak'],
    ['stimmen', 'doğru'],
    ['ermöglichen', 'sağlamak'],
    ['gehören', 'ait olmak'],
    ['kosten', 'tutmak, fiyatı olmak'],
    ['passieren / geschehen / klappen / stattfinden', 'olmak'],
    ['sich fühlen', 'hissetmek'],
    ['sich erkälten', 'üşütmek, soğuk almak'],
    ['aufpassen', 'kendine iyi bak, dikkat etmek'],
    ['sich beeilen', 'acele etmek'],
    ['steigen', 'artmak'],
    ['sinken / fallen', 'düşmek'],
    ['sich halbieren', 'yarı yarıya düşmek, yarı'],
    ['steigern', 'artırmak'],
    ['ziehen / anziehen', 'çekmek'],
    ['machen lassen', 'çektirmek'],
    ['schneiden lassen', 'kestirmek'],
    ['hängen', 'asmak'],
    ['bedecken', 'örtmek'],
    ['wecken', 'uyandırmak'],
    ['vorbeikommen', 'uğramak'],
    ['reichen / verlängern', 'uzatmak'],
    ['ausfüllen', 'doldurmak'],
    ['stehlen / spielen', 'çalmak'],
    ['übersetzen', 'çevirmek'],
    ['sich anmelden', 'kaydolmak'],
    ['sich verhalten', 'davranmak'],
    ['verkleinern', 'küçültmek'],
    ['messen', 'ölçmek'],
    ['sich einigen', 'uzlaşmak'],
    ['anpassen', 'uyarlamak'],
    ['wehen', 'esmek'],
    ['schwitzen', 'terlemek'],
    ['sich konzentrieren', 'konsantre olmak'],
    ['bestätigen', 'teyit etmek'],
    ['sich Sorgen machen', 'merak etmek'],
    ['einen Antrag stellen', 'başvuruda bulunmak'],
    ['sich beziehen', 'istinaden'],
    ['sich beschweren', 'şikâyette bulunmak'],
    ['Alles Gute', 'kutlu olsun'],
    ['Wie bitte', 'anlamadım, tekrar eder misiniz'],
    ['Ganz meinerseits', 'ben de memnun oldum, memnun oldum'],
    ['zu dritt', 'üç kişi'],
    ['zu viert', 'dört kişi'],
    ['zu fünft', 'beş kişi'],
    ['es heißt', 'söylenenlere göre'],
    ['Mach’s gut', 'kendine iyi bak'],
    ['in Frage / infrage', 'söz konusu'],

    // Sık geçen temel isimler
    ['der Schlüssel', 'anahtar'],
    ['die Zeit', 'zaman, vakit'],
    ['das Mal', 'kez'],
    ['der Moment', 'an'],
    ['das Ende', 'son'],
    ['der Feierabend', 'mesai sonu'],
    ['das Wetter', 'hava'],
    ['das Wochenende', 'hafta sonu'],
    ['der Abend', 'akşam'],
    ['der Morgen', 'sabah'],
    ['der Tag', 'gün'],
    ['der Arbeitstag', 'iş günü'],
    ['die Öffnungszeiten / die Arbeitszeiten', 'çalışma saatleri'],
    ['die Woche', 'hafta'],
    ['der Monat', 'ay'],
    ['das Jahr', 'yıl'],
    ['die Stunde', 'saat'],
    ['die Minute', 'dakika'],
    ['der Arzt / die Ärztin', 'doktor'],
    ['der Zahn', 'diş'],
    ['der Sport', 'spor'],
    ['der Fußball', 'futbol'],
    ['der Fußballspieler', 'futbolcu'],
    ['der Basketball', 'basketbol'],
    ['das Spiel', 'maç'],
    ['die Frau', 'kadın'],
    ['der Mann', 'erkek'],
    ['das Kind', 'çocuk'],
    ['das Einzelkind', 'tek çocuk'],
    ['das Baby', 'bebek'],
    ['der Lehrer / die Lehrerin', 'öğretmen'],
    ['der Ingenieur', 'mühendis'],
    ['der Freund / die Freundin', 'arkadaş'],
    ['der Gast', 'misafir'],
    ['die Eltern', 'veli, anne-baba'],
    ['die Polizei', 'polis'],
    ['der Bus', 'otobüs'],
    ['der Zug', 'tren'],
    ['das Auto', 'araba'],
    ['das Fahrrad', 'bisiklet'],
    ['das Flugzeug', 'uçak'],
    ['der Bahnhof', 'istasyon, gar'],
    ['die Haltestelle', 'durak'],
    ['die Fahrkarte / das Ticket', 'bilet'],
    ['die Karte / der Stadtplan', 'harita'],
    ['die Karte', 'kart'],
    ['der Schalter', 'gişe'],
    ['die Ampel / das Licht', 'ışık'],
    ['die Ecke', 'köşe'],
    ['der Platz', 'meydan, yer'],
    ['der Baum', 'ağaç'],
    ['das Dach', 'çatı'],
    ['der Tunnel', 'tünel'],
    ['das Wasser', 'su'],
    ['das Glas', 'bardak'],
    ['die Flasche', 'şişe'],
    ['die Vase', 'vazo'],
    ['der Weg', 'yol'],
    ['die Straße', 'yol'],
    ['das Geschenk', 'hediye'],
    ['der Koffer', 'bavul'],
    ['die Tasche', 'çanta'],
    ['die Tüte', 'poşet'],
    ['das Hotel', 'otel'],
    ['das Restaurant', 'restoran'],
    ['das Museum', 'müze'],
    ['das Theater', 'tiyatro'],
    ['das Konzert', 'konser'],
    ['die Bibliothek', 'kütüphane'],
    ['die Stadt', 'şehir'],
    ['die Innenstadt / das Stadtzentrum', 'şehir merkezi'],
    ['der Tisch', 'masa'],
    ['die Wand / die Mauer', 'duvar'],
    ['die Küche', 'mutfak'],
    ['die Milch', 'süt'],
    ['die Nudeln', 'makarna'],
    ['die Suppe', 'çorba'],
    ['die Pizza', 'pizza'],
    ['der Salat', 'salata'],
    ['das Salz', 'tuz'],
    ['ohne Zucker', 'şekersiz'],
    ['das Kraut', 'ot'],
    ['die Hose', 'pantolon'],
    ['das Kleid', 'elbise'],
    ['die Jacke', 'ceket'],
    ['das T-Shirt', 'tişört'],
    ['der Schuh', 'ayakkabı'],
    ['die Größe', 'beden'],
    ['die Farbe', 'renk'],
    ['der Termin', 'randevu'],
    ['der Kassenbon', 'fiş'],
    ['das Geld', 'para'],
    ['das Haus / zu Hause', 'ev'],
    ['die Arbeit / der Job', 'iş, çalışma'],
    ['die Schule', 'okul'],
    ['der Kurs', 'kurs'],
    ['die Prüfung', 'sınav'],
    ['das Buch', 'kitap'],
    ['das Formular', 'form'],
    ['der Satz', 'cümle'],
    ['das Wort', 'kelime'],
    ['der Text', 'metin'],
    ['die Grafik', 'grafik'],
    ['das Thema', 'konu'],
    ['das Beispiel', 'örnek'],
    ['der Punkt', 'puan'],
    ['die Nummer', 'numara'],
    ['das Zimmer', 'oda'],
    ['das Fenster', 'pencere'],
    ['die Tür', 'kapı'],
    ['die Bauarbeiten', 'inşaat çalışmaları'],
    ['die Wohnung', 'daire'],
    ['das Kino', 'sinema'],
    ['der Apfel', 'elma'],
    ['das Foto / das Bild', 'fotoğraf, resim'],
    ['das Deutsch', 'almanca'],
    ['die Sprache', 'dil'],
    ['die Frage', 'soru'],
    ['die Antwort', 'cevap'],
    ['das Problem', 'sorun, problem'],
    ['die Hilfe', 'yardım'],
    ['die Erlaubnis', 'izin'],
    ['das Interesse', 'ilgi'],
    ['der Preis', 'fiyat'],
    ['die Kosten', 'maliyet'],
    ['das Budget', 'bütçe'],
    ['das Schnäppchen', 'kelepir'],
    ['der Urlaub', 'tatil'],
    ['der Name', 'ad, isim'],
    ['die Zigarette', 'sigara'],
    ['der Hund', 'köpek'],
    ['die Katze', 'kedi'],
    ['das Gerät', 'cihaz'],
    ['das Team', 'ekip'],
    ['das Projekt', 'proje'],
    ['das Modell', 'model'],
    ['die Seite', 'taraf'],
    ['die Weise', 'biçim'],
    ['das Maß', 'ölçü'],
    ['die Frist', 'vade'],
    ['der Schaden', 'hasar'],
    ['der Streik', 'grev'],
    ['der Stress', 'stres'],
    ['der Kontakt', 'temas'],
    ['der Aspekt', 'husus'],
    ['die Sicht / die Ansicht / die Meinung / meines Erachtens', 'açı, bakış açısı, bana göre, konuda'],
    ['die Medaille', 'madalyon'],
    ['die Mentalität', 'zihniyet'],
    ['die Politik', 'siyaset'],
    ['der Staat', 'devlet'],
    ['der Rahmen', 'çerçeve'],
    ['die Lizenz', 'lisans'],
    ['das Vorstellungsgespräch', 'mülakat'],
    ['die Ader', 'damar'],
    ['der Ausstoß', 'salım'],
    ['das Portal', 'portal'],
    ['der Leitfaden', 'kılavuz'],
    ['der Anhang', 'ek'],
    ['der Verstoß', 'ihlal'],
    ['die Möglichkeit', 'ihtimal'],
    ['das Risiko', 'risk'],
    ['die Finanzierung', 'finansman'],
    ['die Praxis', 'pratik'],
    ['die Flexibilität', 'esneklik'],
    ['der Horizont', 'ufuk'],
    ['die Medizin', 'tıp'],
    ['alt / das Alter', 'yaş'],
    ['die Geschwister / der Bruder / die Schwester', 'kardeş'],
    ['jeder / alle', 'herkes'],
    ['die Lieferung', 'teslimat'],
    ['die Energie', 'enerji'],
    ['konkret', 'somut'],
    ['die Alternative', 'alternatif'],
    ['unnötig', 'gereksiz'],
    ['entscheidend', 'belirleyici'],
    ['der Brief', 'mektup'],
    ['die Reise', 'seyahat'],
    ['der Vorschlag', 'öneri'],
    ['der Pullover', 'kazak'],
    ['das Teil / das Stück', 'parça'],
    ['der Wert', 'değer'],
    ['digital', 'dijital'],
    ['der Service / die Leistung', 'hizmet'],
    ['der Umweltschutz', 'çevre koruması'],
    ['die Umwelt', 'çevre'],
    ['der Nahverkehr / der Verkehr', 'toplu taşıma'],
    ['der Alltag', 'günlük yaşam'],
    ['die Erstattung', 'geri ödeme'],
    ['die Ursache', 'neden'],
    ['der Vorteil', 'avantaj'],
  ];

  let tekDizin = new Map();
  let obekDizin = new Map();

  function deKokleri(w) {
    const tam = new Set([w]);
    const govde = new Set([w]);
    if (DE_IRREG[w]) for (const x of DE_IRREG[w]) tam.add(x);
    for (const p of SEP_PREF) {
      if (w.startsWith(p) && w.length >= p.length + 4 && (w.endsWith('en') || w.endsWith('n'))) {
        const base = w.slice(p.length);
        govde.add(base);
        if (DE_IRREG[base]) {
          for (const x of DE_IRREG[base]) {
            tam.add(x);
            if (!x.startsWith('ge')) tam.add(p + x);
            else tam.add(p + x);
          }
        }
        if (base.endsWith('en') && base.length >= 5) govde.add(base.slice(0, -2));
      }
    }
    if (w.endsWith('en') && w.length >= 4) govde.add(w.slice(0, -2));
    else if ((w.endsWith('n') || w.endsWith('e')) && w.length >= 4) govde.add(w.slice(0, -1));
    for (const pref of ['be', 'ver', 'er', 'ent', 'zer', 'miss', 'ge']) {
      if (w.startsWith(pref) && DE_IRREG[w.slice(pref.length)]) {
        for (const irr of DE_IRREG[w.slice(pref.length)]) {
          if (!irr.startsWith('ge')) tam.add(pref + irr);
        }
      }
    }
    return { tam, govde };
  }

  function deAlternatifGruplari(deMetin) {
    const out = [];
    const parcalar = String(deMetin || '').split(/\s+\|\s+|\s+\/\s+/);
    for (const ham of parcalar) {
      const goster = ham.trim();
      if (!goster) continue;
      const govde = goster.replace(/\([^()]*\)/g, ' ');
      const hamKelimeler = (govde.match(/[A-Za-zÄÖÜäöüß]+/g) || []).map(deNorm);
      const icerik = hamKelimeler.filter(w => !DE_SKIP.has(w));
      const secilen = icerik.length ? icerik : hamKelimeler;
      if (!secilen.length) continue;
      out.push({ goster, gruplar: secilen.map(deKokleri) });
    }
    return out;
  }

  function deTekCiftVurus(kokBilgi, cevapToklar) {
    const { tam, govde } = kokBilgi;
    let en = 0;
    for (const at of cevapToklar) {
      if (tam.has(at) || govde.has(at)) return 3;
      const zuIdx = at.indexOf('zu');
      if (zuIdx > 1) {
        const zusuz = at.slice(0, zuIdx) + at.slice(zuIdx + 2);
        if (tam.has(zusuz) || govde.has(zusuz)) return 3;
      }
    }
    for (const st of govde) {
      if (st.length < 3) continue;
      for (const at of cevapToklar) {
        if (at.startsWith(st) && DE_EK_RX.test(at.slice(st.length))) {
          en = Math.max(en, 2);
        } else if (at.startsWith('ge') && at.slice(2).startsWith(st) && DE_EK_RX.test(at.slice(2 + st.length))) {
          en = Math.max(en, 2);
        } else if (st.length >= 4) {
          for (const bag of ['ge', 'zu']) {
            const idx = at.indexOf(bag);
            if (idx > 0 && at.slice(idx + 2).startsWith(st) && DE_EK_RX.test(at.slice(idx + 2 + st.length))) {
              en = Math.max(en, 2);
            }
          }
          if (en < 1 && at.length >= st.length + 3 && (
            at.startsWith(st) || at.endsWith(st)
            || (at.endsWith('en') && at.slice(0, -2).endsWith(st))
            || (at.endsWith('n') && at.slice(0, -1).endsWith(st))
            || (at.endsWith('e') && at.slice(0, -1).endsWith(st))
          )) {
            en = Math.max(en, 1);
          }
        }
      }
    }
    return en;
  }

  function cevapPuani(gruplar, cevapToklar) {
    if (!gruplar?.length) return 0;
    let toplam = 0;
    for (const kokBilgi of gruplar) {
      const vurus = deTekCiftVurus(kokBilgi, cevapToklar);
      if (!vurus) return 0;
      toplam += vurus;
    }
    return 100 + toplam * 6 + (gruplar.length === 1 ? 10 : 18);
  }

  const YUMUSAMA = { t: 'd', p: 'b', 'ç': 'c', k: 'ğ' };

  function trFiilKokleri(p) {
    const out = [{ kok: p, yumusama: false, daralma: false }];
    if ((p.endsWith('mak') || p.endsWith('mek')) && p.length > 4) {
      const st = p.slice(0, -3);
      out.push({ kok: st, yumusama: false, daralma: false });
      const son = st[st.length - 1];
      if (YUMUSAMA[son]) out.push({ kok: st.slice(0, -1) + YUMUSAMA[son], yumusama: true, daralma: false });
      if (st.endsWith('e') && st.length >= 3) {
        out.push({ kok: st.slice(0, -1) + 'i', yumusama: false, daralma: true });
        out.push({ kok: st.slice(0, -1) + 'ü', yumusama: false, daralma: true });
      }
      if (st.endsWith('a') && st.length >= 3) {
        out.push({ kok: st.slice(0, -1) + 'ı', yumusama: false, daralma: true });
        out.push({ kok: st.slice(0, -1) + 'u', yumusama: false, daralma: true });
      }
      if (st === 'de') out.push({ kok: 'di', yumusama: false, daralma: true });
      if (st === 'ye') out.push({ kok: 'yi', yumusama: false, daralma: true });
    }
    return out;
  }

  const TR_UNLU = new Set(['a', 'e', 'ı', 'i', 'o', 'ö', 'u', 'ü']);
  const TR_DAR = new Set(['ı', 'i', 'u', 'ü']);

  function trIsimKokleri(p) {
    const out = [{ kok: p, yumusama: false }];
    if (p.length >= 3) {
      const son = p[p.length - 1];
      if (YUMUSAMA[son]) out.push({ kok: p.slice(0, -1) + YUMUSAMA[son], yumusama: true });
    }
    if (p.length >= 4) {
      const a = p[p.length - 3], b = p[p.length - 2], c = p[p.length - 1];
      if (!TR_UNLU.has(a) && TR_DAR.has(b) && !TR_UNLU.has(c)) {
        out.push({ kok: p.slice(0, -2) + c, yumusama: false });
      }
    }
    return out;
  }

  function iyelikSoy(w) {
    const out = trIsimKokleri(w).map(x => x.kok);
    if (w.length >= 4 && /(?:sonu|günü|kodu|zamanı|yüzü|başı|yeri|adı|içi|dışı|altı|üstü|önü|yanı|arkası|karşısı|ortası|yarısı|çalışmaları)$/.test(w)) {
      if (w.endsWith('çalışmaları')) out.push(w.slice(0, -4));
      else if (w.endsWith('sı') || w.endsWith('si') || w.endsWith('su') || w.endsWith('sü')) out.push(w.slice(0, -2));
      else out.push(w.slice(0, -1));
    }
    return [...new Set(out)];
  }

  function dizineEkle(harita, anahtar, kayit) {
    if (!anahtar) return;
    let liste = harita.get(anahtar);
    if (!liste) { liste = []; harita.set(anahtar, liste); }
    liste.push(kayit);
  }

  const YARDIMCI_FIIL = new Set(['etmek', 'olmak', 'yapmak', 'vermek', 'almak']);

  function ekleTekEslesme(deAltlar, trMetin, temelMi) {
    const trTemiz = String(trMetin || '').replace(/\([^()]*\)/g, ' ');
    const parcalar = trTemiz.split(/[,;/]/).map(x => trKucuk(x).replace(/\s+/g, ' ').trim()).filter(Boolean);
    for (const alt of deAltlar) {
      for (const p of parcalar) {
        const toklar = p.split(' ').filter(Boolean);
        const son = toklar[toklar.length - 1] || '';
        const fiilMi = son.endsWith('mak') || son.endsWith('mek');
        const baz = { goster: alt.goster, gruplar: alt.gruplar, temel: temelMi };
        dizineEkle(obekDizin, p, { ...baz, yumusama: false, daralma: false });
        if (toklar.length === 1) {
          const w = toklar[0];
          const kokBilgileri = fiilMi ? trFiilKokleri(w) : trIsimKokleri(w);
          for (const { kok, yumusama, daralma } of kokBilgileri) {
            dizineEkle(tekDizin, kok, { ...baz, yumusama, daralma: Boolean(daralma) });
          }
        } else if (toklar.length === 2) {
          const w1s = trIsimKokleri(toklar[0]).map(x => x.kok);
          const w2s = fiilMi ? trFiilKokleri(toklar[1]) : iyelikSoy(toklar[1]).map(k => ({ kok: k, yumusama: false, daralma: false }));
          for (const a of w1s) {
            for (const { kok: b, yumusama, daralma } of w2s) {
              dizineEkle(obekDizin, a + ' ' + b, { ...baz, yumusama, daralma: Boolean(daralma) });
            }
          }
          if (YARDIMCI_FIIL.has(toklar[1])) {
            dizineEkle(tekDizin, toklar[0], { ...baz, yumusama: false, daralma: false });
          }
        } else if (toklar.length === 3) {
          const w3s = fiilMi ? trFiilKokleri(toklar[2]) : trIsimKokleri(toklar[2]);
          for (const { kok: c, yumusama, daralma } of w3s) {
            dizineEkle(obekDizin, toklar[0] + ' ' + toklar[1] + ' ' + c, { ...baz, yumusama, daralma: Boolean(daralma) });
          }
        }
      }
    }
  }

  function ekleKayit(deMetin, trMetin, temelMi = false) {
    const deParca = String(deMetin || '').split(/\s+\/\s+/);
    const trParca = String(trMetin || '').split(/\s+\/\s+/);
    if (deParca.length > 1 && deParca.length === trParca.length && !String(deMetin).includes('|')) {
      for (let i = 0; i < deParca.length; i++) {
        const altlar = deAlternatifGruplari(deParca[i]);
        if (altlar.length) ekleTekEslesme(altlar, trParca[i], temelMi);
      }
      return;
    }
    const altlar = deAlternatifGruplari(deMetin);
    if (altlar.length) ekleTekEslesme(altlar, trMetin, temelMi);
  }

  function kur(uniteler) {
    tekDizin = new Map();
    obekDizin = new Map();
    for (const u of uniteler || []) {
      for (const k of u.kartlar || []) {
        if (k.tur !== 'kelime' && k.tur !== 'tanima') continue;
        const oge = k.ogeler?.[0];
        if (!oge) continue;
        if (k.tur === 'kelime') ekleKayit(oge.cevap, oge.soru, false);
        else ekleKayit(oge.soru, oge.cevap, false);
      }
    }
    for (const [de, tr] of TEMEL_SOZLUK) ekleKayit(de, tr, true);
  }

  function turkceBolumMu(bolum, cevapMetni) {
    if (!bolum || /[äÄß]/.test(bolum)) return false;
    const toklar = bolum.match(TR_KELIME_RX) || [];
    if (toklar.length < 2) return false;
    const kucukler = toklar.map(w => w.toLowerCase());
    const deVurus = kucukler.filter(w => DE_STOP.has(w)).length;
    if (deVurus >= 2) return false;
    if (deVurus === 1 && !/[çğışÇĞİŞâîûÂÎÛ]/.test(bolum)) return false;
    const cevapKume = new Set((String(cevapMetni || '').match(/[A-Za-zÄÖÜäöüß]+/g) || []).map(w => w.toLowerCase()));
    const ortusme = kucukler.filter(w => w.length >= 2 && cevapKume.has(w)).length;
    if (ortusme / toklar.length >= 0.5) return false;
    return true;
  }

  function enIyiAday(liste, cevapToklar, bazPuan, ek = '', kok = '') {
    let en = null;
    for (const k of liste) {
      if (ek) {
        if (kok.length < 3 && !IKI_HARF_KOK.has(kok)) continue;
        if (k.daralma && !ek.startsWith('yor')) continue;
        if (k.yumusama && !/^[aeıioöuü]/.test(ek)) continue;
      }
      const cp = cevapPuani(k.gruplar, cevapToklar);
      if (!cp) continue;
      const puan = cp + bazPuan + (k.temel ? 0 : 2);
      if (!en || puan > en.puan) en = { puan, goster: k.goster };
    }
    return en;
  }

  function gramerIpucuKontrol(kucuk, cevapMetni, cevapToklar) {
    if (SORU_EKLERI.has(kucuk) && /\?/.test(cevapMetni)) {
      return 'Soru (fiil başa)';
    }
    if (kucuk === 'daha' && cevapToklar.some(t => t === 'besser' || t === 'lieber' || t === 'eher'
      || (t.length >= 5 && /(?:er|ere|eren|eres|erem)$/.test(t)))) {
      return 'Komparativ (-er)';
    }
    if (kucuk === 'en' && cevapToklar.some((t, idx) => (idx > 0 && cevapToklar[idx - 1] === 'am' && t.endsWith('sten'))
      || (t.length >= 6 && /(?:sten|ste|ster|stes|stem)$/.test(t)))) {
      return 'Superlativ (am …sten)';
    }
    return null;
  }

  function duzBolumuIsle(bolum, cevapMetni, cevapToklar) {
    const ham = bolum.split(KELIME_PARCA_RX);
    const tokenler = [];
    for (let i = 0; i < ham.length; i++) {
      if (!ham[i]) continue;
      if (i % 2 === 1) {
        const kok = trKucuk(ham[i].split(/[’']/)[0]);
        tokenler.push({ tip: 'kelime', metin: ham[i], kucuk: kok });
      } else {
        tokenler.push({ tip: 'ayir', metin: ham[i] });
      }
    }

    const parcalar = [];
    let ipucuVar = false;
    let i = 0;
    while (i < tokenler.length) {
      const t = tokenler[i];
      if (t.tip !== 'kelime') {
        parcalar.push({ metin: t.metin });
        i++;
        continue;
      }

      const ara1 = tokenler[i + 1], t2 = tokenler[i + 2];
      const ara2 = tokenler[i + 3], t3 = tokenler[i + 4];
      const ciftVar = ara1?.tip === 'ayir' && /^\s+$/.test(ara1.metin) && t2?.tip === 'kelime';
      const ucluVar = ciftVar && ara2?.tip === 'ayir' && /^\s+$/.test(ara2.metin) && t3?.tip === 'kelime';

      let esl = null;
      if (ucluVar) {
        const w1 = t.kucuk, w2 = t2.kucuk, w3 = t3.kucuk;
        for (let l3 = w3.length; l3 >= 2; l3--) {
          const kok3 = w3.slice(0, l3);
          const liste = obekDizin.get(`${w1} ${w2} ${kok3}`);
          if (!liste) continue;
          const aday = enIyiAday(liste, cevapToklar, 140 + l3, w3.slice(l3), kok3);
          if (aday && (!esl || aday.puan > esl.puan)) esl = { ...aday, uzunluk: 5 };
        }
      }
      if (!esl && ciftVar) {
        const w1 = t.kucuk, w2 = t2.kucuk;
        for (let l1 = w1.length; l1 >= 2; l1--) {
          const p1 = w1.slice(0, l1);
          for (let l2 = w2.length; l2 >= 2; l2--) {
            const kok2 = w2.slice(0, l2);
            const liste = obekDizin.get(`${p1} ${kok2}`);
            if (!liste) continue;
            const aday = enIyiAday(liste, cevapToklar, 90 + l1 + l2, w2.slice(l2), kok2);
            if (aday && (!esl || aday.puan > esl.puan)) esl = { ...aday, uzunluk: 3 };
          }
        }
      }
      if (!esl) {
        const w = t.kucuk;
        const tamListe = obekDizin.get(w);
        if (tamListe) {
          const aday = enIyiAday(tamListe, cevapToklar, 50 + w.length * 2, '', w);
          if (aday) esl = { ...aday, uzunluk: 1 };
        }
        for (let l = w.length; l >= 2; l--) {
          const kok = w.slice(0, l);
          if (l === 2 && !IKI_HARF_KOK.has(kok)) continue;
          const liste = tekDizin.get(kok);
          if (!liste) continue;
          const aday = enIyiAday(liste, cevapToklar, l * 3 - (w.length - l), w.slice(l), kok);
          if (aday && (!esl || aday.puan > esl.puan)) esl = { ...aday, uzunluk: 1 };
        }
      }
      if (!esl) {
        const gramer = gramerIpucuKontrol(t.kucuk, cevapMetni, cevapToklar);
        if (gramer) esl = { goster: gramer, uzunluk: 1 };
      }

      if (esl) {
        const metin = tokenler.slice(i, i + esl.uzunluk).map(x => x.metin).join('');
        parcalar.push({ metin, ipucu: esl.goster });
        ipucuVar = true;
        i += esl.uzunluk;
      } else {
        parcalar.push({ metin: t.metin });
        i++;
      }
    }
    return { parcalar, ipucuVar };
  }

  function bolumuIsle(bolum, cevapMetni, cevapToklar) {
    const parcalar = [];
    let ipucuVar = false;
    const onEk = bolum.match(/^(\s*Cümle:\s+)(.+)$/i);
    let kalan = bolum;
    if (onEk) {
      parcalar.push({ metin: onEk[1] });
      kalan = onEk[2];
    }
    for (const parca of kalan.split(/(\([^()]*\))/g)) {
      if (!parca) continue;
      if (parca.startsWith('(') && parca.endsWith(')')) {
        parcalar.push({ metin: parca });
      } else {
        const res = duzBolumuIsle(parca, cevapMetni, cevapToklar);
        parcalar.push(...res.parcalar);
        if (res.ipucuVar) ipucuVar = true;
      }
    }
    return { parcalar, ipucuVar };
  }

  function ipucuAyir(s) {
    const m = String(s || '').match(/^(.*\S)\s*\(([^()]*)\)\s*$/);
    return m ? { govde: m[1], ipucu: m[2] } : { govde: String(s || ''), ipucu: '' };
  }

  function parcalaraAyir(kart, oge) {
    if (!oge || oge.tip !== 'cift' || (kart?.tur !== 'kalip' && kart?.tur !== 'kural')) return null;
    const { govde: hamGovde, ipucu } = ipucuAyir(oge.soru);
    const govde = ORTAK.soruMetniTemizle(hamGovde);
    if (govde.includes('→')) return null;
    const toplamKelime = (govde.match(TR_KELIME_RX) || []).length;
    if (toplamKelime < 2) return null;

    const cevapMetni = (oge.cevaplar || [oge.cevap || '']).join(' ');
    const cevapToklar = deNorm(cevapMetni).match(/[a-z]+/g) || [];
    if (!cevapToklar.length) return null;

    const parcalar = [];
    let ipucuVar = false;

    if (kart.tur === 'kalip') {
      const res = bolumuIsle(govde, cevapMetni, cevapToklar);
      parcalar.push(...res.parcalar);
      ipucuVar = res.ipucuVar;
    } else {
      const turlar = govde.split(/(?=\b[A-Z]:\s)/);
      for (const tur of turlar) {
        if (!tur) continue;
        if (turkceBolumMu(tur, cevapMetni)) {
          const res = bolumuIsle(tur, cevapMetni, cevapToklar);
          parcalar.push(...res.parcalar);
          if (res.ipucuVar) ipucuVar = true;
        } else if (/\s—\s/.test(tur)) {
          for (const alt of tur.split(/(?=\s—\s)/)) {
            if (!alt) continue;
            if (turkceBolumMu(alt, cevapMetni)) {
              const res = bolumuIsle(alt, cevapMetni, cevapToklar);
              parcalar.push(...res.parcalar);
              if (res.ipucuVar) ipucuVar = true;
            } else {
              parcalar.push({ metin: alt });
            }
          }
        } else {
          parcalar.push({ metin: tur });
        }
      }
    }

    return { parcalar, ipucuMetni: ipucu, ipucuVar };
  }

  function soruHtml(kart, oge, escFn) {
    const sonuc = parcalaraAyir(kart, oge);
    if (!sonuc) return null;
    const kacis = typeof escFn === 'function' ? escFn : s => String(s ?? '');
    const govdeHtml = sonuc.parcalar.map(p => (p.ipucu
      ? `<button type="button" class="kelime-ipucu" data-ipucu="${kacis(p.ipucu)}" data-kelime="${kacis(p.metin)}" aria-expanded="false">${kacis(p.metin)}</button>`
      : kacis(p.metin))).join('');
    const ipucuHtml = sonuc.ipucuMetni ? ` <span class="ipucu">(${kacis(sonuc.ipucuMetni)})</span>` : '';
    return { html: govdeHtml + ipucuHtml, ipucuVar: sonuc.ipucuVar };
  }

  return {
    kur,
    parcalaraAyir,
    soruHtml,
    _ic: {
      trKucuk,
      deNorm,
      deKokleri,
      deAlternatifGruplari,
      cevapPuani,
      trFiilKokleri,
      trIsimKokleri,
      turkceBolumMu,
      TR_HARF_RX,
      TEMEL_SOZLUK,
    },
  };
})();
