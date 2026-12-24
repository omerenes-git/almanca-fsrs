'use strict';

// Almanca FSRS — Konu Anlatımı Animasyon Motoru v3 (Lazy JSON + FLIP Kinetik + Duraklat-Bekle + Kendin Dene)
(() => {
  const MEDYA_CACHE = 'almanca-medya-v1';
  const EFEKT_ANAHTAR = 'almanca-anim-efekt';
  const GITHUB_PAGES_SINIR_MB = 1000;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const ANIMASYONLAR = {
    'unite-01': [{
      id: 'u01-tanisma',
      unite: 'unite-01',
      baslik: 'Tanışma ve Selamlama: sein, Fiil Çekimi ve Fiil 2. Konum',
      altBaslik: 'sein çekimi · düzenli fiil · du/Sie & meslek tahmini · V2 kuralı',
      sureMs: 112165,
      mp3: './medya/u01-tanisma.mp3',
      timelineUrl: './medya/u01-tanisma-timeline.json',
      veriUrl: './medya/u01-tanisma-sahne.json',
      mp3Bayt: 897837,
      bolumler: [
        { id: 'sein_matris', baslik: '1. sein', startMs: 220, endMs: 21398, ornekDe: 'Ich bin Lehrer.' },
        { id: 'duzenli_fiiller', baslik: '2. Çekim', startMs: 21398, endMs: 45714, ornekDe: 'Ich wohne in Berlin.' },
        { id: 'du_sie_tahmin', baslik: '3. Tahmin', startMs: 45714, endMs: 73186, ornekDe: 'Ich bin Lehrer.' },
        { id: 'fiil_iki_kopru', baslik: '4. Fiil 2.', startMs: 73186, endMs: 89679, ornekDe: 'Heute bin ich müde.' },
        { id: 'w_soru_ozet', baslik: '5. Sorular', startMs: 89679, endMs: 112165, ornekDe: 'Woher kommst du?' },
      ],
    }],
    'unite-02': [{
      id: 'u02-aile',
      unite: 'unite-02',
      baslik: 'Aile ve Yakın Çevre: haben, İyelik Zamirleri ve Artikel',
      altBaslik: 'haben (hast/hat) · der/die/das & ein/kein · iyelik uyumu · çoğul',
      sureMs: 129162,
      mp3: './medya/u02-aile.mp3',
      timelineUrl: './medya/u02-aile-timeline.json',
      veriUrl: './medya/u02-aile-sahne.json',
      mp3Bayt: 1033773,
      bolumler: [
        { id: 'haben_matris', baslik: '1. haben', startMs: 220, endMs: 24130, ornekDe: 'Ich habe zwei Brüder.' },
        { id: 'artikel_matris', baslik: '2. Artikel', startMs: 24130, endMs: 49199, ornekDe: 'Ich habe keine Kinder.' },
        { id: 'iyelik_tahmin', baslik: '3. Tahmin', startMs: 49199, endMs: 81548, ornekDe: 'Das ist meine Mutter.' },
        { id: 'iyelik_tablo', baslik: '4. İyelikler', startMs: 81548, endMs: 105688, ornekDe: 'Unsere Eltern sind nett.' },
        { id: 'cogul_ozet', baslik: '5. Çoğul & Özet', startMs: 105688, endMs: 129162, ornekDe: 'Die Kinder sind zehn Jahre alt.' },
      ],
    }],
    'unite-03': [{
      id: 'u03-sayilar-saat',
      unite: 'unite-03',
      baslik: 'Sayılar, Tarihler ve Saatler: halb Tuzağı ve um / am / im',
      altBaslik: 'tersten sayılar · günlük vs resmî saat · halb tahmini · um/am/im',
      sureMs: 128411,
      mp3: './medya/u03-sayilar-saat.mp3',
      timelineUrl: './medya/u03-sayilar-saat-timeline.json',
      veriUrl: './medya/u03-sayilar-saat-sahne.json',
      mp3Bayt: 1027821,
      bolumler: [
        { id: 'sayi_sandvic', baslik: '1. Sayılar', startMs: 220, endMs: 24325, ornekDe: 'Ich bin vierundzwanzig Jahre alt.' },
        { id: 'saat_matris', baslik: '2. Saatler', startMs: 24325, endMs: 50278, ornekDe: 'Es ist Viertel nach acht.' },
        { id: 'halb_tahmin', baslik: '3. Tahmin', startMs: 50278, endMs: 78663, ornekDe: 'Es ist halb neun.' },
        { id: 'zaman_edatlari', baslik: '4. am / um / im', startMs: 78663, endMs: 104490, ornekDe: 'Der Kurs beginnt am Montag um acht Uhr.' },
        { id: 'tarih_ozet', baslik: '5. Tarih & Özet', startMs: 104490, endMs: 128411, ornekDe: 'Heute ist der dritte Mai.' },
      ],
    }],
    'unite-04': [{
      id: 'u04-gunluk-rutin',
      unite: 'unite-04',
      baslik: 'Günlük Rutin: Ayrılabilir Fiiller, Sıklık ve Zaman Sırası',
      altBaslik: 'ayrılabilir önek · vurgu testi · sıklık & zaman sırası · -et',
      sureMs: 126643,
      mp3: './medya/u04-gunluk-rutin.mp3',
      timelineUrl: './medya/u04-gunluk-rutin-timeline.json',
      veriUrl: './medya/u04-gunluk-rutin-sahne.json',
      mp3Bayt: 1013613,
      bolumler: [
        { id: 'ayrilabilir_kopru', baslik: '1. Ayrılabilir', startMs: 220, endMs: 19850, ornekDe: 'Ich stehe um 7 Uhr auf.' },
        { id: 'ayrilabilir_matris', baslik: '2. Örnekler', startMs: 19850, endMs: 44783, ornekDe: 'Er sieht abends fern.' },
        { id: 'ayrilma_tahmin', baslik: '3. Tahmin', startMs: 44783, endMs: 77508, ornekDe: 'Die Schule fängt um 8 Uhr an.' },
        { id: 'siklik_matris', baslik: '4. Sıklık', startMs: 77508, endMs: 103231, ornekDe: 'Am Montag stehe ich um 6 Uhr auf.' },
        { id: 'arbeiten_ozet', baslik: '5. -et & Özet', startMs: 103231, endMs: 126643, ornekDe: 'Du arbeitest jeden Tag.' },
      ],
    }],
    'unite-05': [{
      id: 'u05-ev-yasam',
      unite: 'unite-05',
      baslik: 'Ev ve Yaşam Alanı: es gibt, Akkusativ ve Konum + Dativ',
      altBaslik: 'eril Akkusativ · es gibt · Wo? + Dativ · yüklem sıfatları',
      sureMs: 115538,
      mp3: './medya/u05-ev-yasam.mp3',
      timelineUrl: './medya/u05-ev-yasam-timeline.json',
      veriUrl: './medya/u05-ev-yasam-sahne.json',
      mp3Bayt: 924909,
      bolumler: [
        { id: 'akkusativ_matris', baslik: '1. Akkusativ', startMs: 220, endMs: 20797, ornekDe: 'Ich habe einen Tisch.' },
        { id: 'es_gibt_sandvic', baslik: '2. es gibt', startMs: 20797, endMs: 40905, ornekDe: 'Es gibt einen Balkon.' },
        { id: 'akk_tahmin', baslik: '3. Tahmin', startMs: 40905, endMs: 69892, ornekDe: 'Es gibt einen Balkon.' },
        { id: 'konum_dativ', baslik: '4. Wo? Dativ', startMs: 69892, endMs: 93787, ornekDe: 'Das Buch liegt auf dem Tisch.' },
        { id: 'ev_sifat_ozet', baslik: '5. Sıfat & Özet', startMs: 93787, endMs: 115538, ornekDe: 'Die Wohnung ist hell und ruhig.' },
      ],
    }],
    'unite-06': [{
      id: 'u06-tekrar-1-5',
      unite: 'unite-06',
      baslik: 'Tekrar Ünitesi (1–5): Lego Cümle Mantığı ve Büyük Özet',
      altBaslik: 'Lego cümle sırası · sein/haben · Akkusativ · saat & önek kontrolü',
      sureMs: 130501,
      mp3: './medya/u06-tekrar-1-5.mp3',
      timelineUrl: './medya/u06-tekrar-1-5-timeline.json',
      veriUrl: './medya/u06-tekrar-1-5-sahne.json',
      mp3Bayt: 1044525,
      bolumler: [
        { id: 'lego_kopru', baslik: '1. Lego V2', startMs: 220, endMs: 23787, ornekDe: 'Heute arbeite ich zu Hause.' },
        { id: 'sein_haben_matris', baslik: '2. sein/haben', startMs: 23787, endMs: 49236, ornekDe: 'Ich habe einen Tisch.' },
        { id: 'tekrar_tahmin', baslik: '3. Tahmin', startMs: 49236, endMs: 79072, ornekDe: 'Ich habe keine Zeit.' },
        { id: 'hizli_kontrol', baslik: '4. Kontrol', startMs: 79072, endMs: 106818, ornekDe: 'Es ist halb neun.' },
        { id: 'tanitim_ozet', baslik: '5. Özet', startMs: 106818, endMs: 130501, ornekDe: 'Ich stehe um sieben Uhr auf.' },
      ],
    }],
    'unite-07': [{
      id: 'u07-yiyecek-icecek',
      unite: 'unite-07',
      baslik: 'Yiyecek ve İçecek: möchte, mögen, kein/nicht ve schmecken',
      altBaslik: 'möchte çerçevesi · mögen & miktar · kein/nicht · schmecken + Dativ',
      sureMs: 130654,
      mp3: './medya/u07-yiyecek-icecek.mp3',
      timelineUrl: './medya/u07-yiyecek-icecek-timeline.json',
      veriUrl: './medya/u07-yiyecek-icecek-sahne.json',
      mp3Bayt: 1045677,
      bolumler: [
        { id: 'mochte_kopru', baslik: '1. möchte', startMs: 220, endMs: 26391, ornekDe: 'Ich möchte einen Kaffee trinken.' },
        { id: 'mogen_miktar', baslik: '2. Miktar', startMs: 26391, endMs: 53924, ornekDe: 'Ich trinke gern Tee.' },
        { id: 'kein_nicht_tahmin', baslik: '3. Tahmin', startMs: 53924, endMs: 83749, ornekDe: 'Ich möchte keinen Zucker.' },
        { id: 'schmecken_cogul', baslik: '4. schmecken', startMs: 83749, endMs: 105486, ornekDe: 'Die Suppe schmeckt mir sehr gut.' },
        { id: 'siparis_ozet', baslik: '5. Sipariş', startMs: 105486, endMs: 130654, ornekDe: 'Die Rechnung, bitte!' },
      ],
    }],
    'unite-08': [{
      id: 'u08-alisveris',
      unite: 'unite-08',
      baslik: 'Alışveriş: Dativ Zamirleri, dieser ve können',
      altBaslik: 'Dativ zamirleri · dieser/diese/dieses · Akk/Dat tahmini · können',
      sureMs: 115147,
      mp3: './medya/u08-alisveris.mp3',
      timelineUrl: './medya/u08-alisveris-timeline.json',
      veriUrl: './medya/u08-alisveris-sahne.json',
      mp3Bayt: 921645,
      bolumler: [
        { id: 'dativ_zamirler', baslik: '1. Dativ Zamir', startMs: 220, endMs: 27772, ornekDe: 'Die Jacke gefällt mir sehr.' },
        { id: 'dieser_matris', baslik: '2. dieser', startMs: 27772, endMs: 49904, ornekDe: 'Dieser Mantel steht dir gut.' },
        { id: 'dat_akk_tahmin', baslik: '3. Tahmin', startMs: 49904, endMs: 78505, ornekDe: 'Dieses Hemd passt mir nicht.' },
        { id: 'konnen_kopru', baslik: '4. können', startMs: 78505, endMs: 96945, ornekDe: 'Ich kann diese Schuhe anprobieren.' },
        { id: 'magaza_soru_ozet', baslik: '5. Sorular & Özet', startMs: 96945, endMs: 115147, ornekDe: 'Wie viel kostet dieser Pullover?' },
      ],
    }],
    'unite-09': [{
      id: 'u09-ulasim-yon',
      unite: 'unite-09',
      baslik: 'Ulaşım ve Yön Tarifi: Wo/Wohin, zu/nach/in, mit ve müssen',
      altBaslik: 'Wo/Wohin · mit+Dativ · zu/nach/in tahmini · müssen · tarif',
      sureMs: 123692,
      mp3: './medya/u09-ulasim-yon.mp3',
      timelineUrl: './medya/u09-ulasim-yon-timeline.json',
      veriUrl: './medya/u09-ulasim-yon-sahne.json',
      mp3Bayt: 989997,
      bolumler: [
        { id: 'wo_wohin', baslik: '1. Wo / Wohin', startMs: 220, endMs: 24722, ornekDe: 'Ich gehe in die Schule.' },
        { id: 'mit_dativ', baslik: '2. mit + Dativ', startMs: 24722, endMs: 45418, ornekDe: 'Ich fahre mit dem Bus.' },
        { id: 'yon_edat_tahmin', baslik: '3. Tahmin', startMs: 45418, endMs: 75397, ornekDe: 'Ich gehe zum Bahnhof.' },
        { id: 'mussen_kopru', baslik: '4. müssen', startMs: 75397, endMs: 98377, ornekDe: 'Sie müssen hier links abbiegen.' },
        { id: 'tarif_ozet', baslik: '5. Tarif & Özet', startMs: 98377, endMs: 123692, ornekDe: 'Der Zug fährt um 9 Uhr ab.' },
      ],
    }],
    'unite-10': [{
      id: 'u10-saglik-beden',
      unite: 'unite-10',
      baslik: 'Sağlık ve Beden: weh tun, Imperativ, dürfen ve sich',
      altBaslik: 'weh tun+Dativ · Imperativ · dürfen yasağı · sich zamiri',
      sureMs: 115725,
      mp3: './medya/u10-saglik-beden.mp3',
      timelineUrl: './medya/u10-saglik-beden-timeline.json',
      veriUrl: './medya/u10-saglik-beden-sahne.json',
      mp3Bayt: 926253,
      bolumler: [
        { id: 'weh_tun_kopru', baslik: '1. weh tun', startMs: 220, endMs: 23080, ornekDe: 'Mein Kopf tut mir weh.' },
        { id: 'imperativ_matris', baslik: '2. Imperativ', startMs: 23080, endMs: 46179, ornekDe: 'Nehmen Sie diese Tabletten!' },
        { id: 'durfen_tahmin', baslik: '3. Tahmin', startMs: 46179, endMs: 75902, ornekDe: 'Du darfst heute nicht rausgehen.' },
        { id: 'refleksif_matris', baslik: '4. sich', startMs: 75902, endMs: 96566, ornekDe: 'Ich fühle mich heute besser.' },
        { id: 'saglik_ozet', baslik: '5. Özet', startMs: 96566, endMs: 115725, ornekDe: 'Gute Besserung!' },
      ],
    }],
    'unite-11': [{
      id: 'u11-hava-mevsim',
      unite: 'unite-11',
      baslik: 'Hava ve Mevsimler: Es, Karşılaştırma (-er/als · so…wie) ve weil',
      altBaslik: 'hava kalıpları · -er/am …sten · als/wie tahmini · weil (fiil sonda)',
      sureMs: 142811,
      mp3: './medya/u11-hava-mevsim.mp3',
      timelineUrl: './medya/u11-hava-mevsim-timeline.json',
      veriUrl: './medya/u11-hava-mevsim-sahne.json',
      mp3Bayt: 1143021,
      bolumler: [
        { id: 'hava_matris', baslik: '1. es Hava', startMs: 220, endMs: 27999, ornekDe: 'Heute regnet es den ganzen Tag.' },
        { id: 'karsilastirma_matris', baslik: '2. -er / als', startMs: 27999, endMs: 60873, ornekDe: 'Berlin ist größer als München.' },
        { id: 'als_wie_tahmin', baslik: '3. Tahmin', startMs: 60873, endMs: 92779, ornekDe: 'Im Sommer ist es wärmer als im Frühling.' },
        { id: 'weil_kopru', baslik: '4. weil Sonda', startMs: 92779, endMs: 119358, ornekDe: 'Ich bleibe zu Hause, weil es regnet.' },
        { id: 'hava_ozet', baslik: '5. am …sten & Özet', startMs: 119358, endMs: 142811, ornekDe: 'Im Januar ist es am kältesten.' },
      ],
    }],
    'unite-12': [{
      id: 'u12-modal-fiiller',
      unite: 'unite-12',
      baslik: 'Modal Fiiller: Cümle Çerçevesi ve Çekim',
      altBaslik: 'Türkçe köprü · hata düzeltme · anlam tuzağı · Ayakkabı Kuralı',
      sureMs: 108134,
      mp4: './medya/u12-modal-fiiller.mp4',
      poster: './medya/u12-modal-fiiller.png',
      vtt: './medya/u12-modal-fiiller.vtt',
      mp3: './medya/u12-modal-fiiller.mp3',
      timelineUrl: './medya/u12-modal-timeline.json',
      veriUrl: './medya/u12-modal-fiiller-sahne.json',
      mp4Bayt: 1472092,
      mp3Bayt: 865581,
      vttBayt: 1731,
      bolumler: [
        { id: 'kopru', baslik: '1. Köprü', startMs: 220, endMs: 17485, ornekDe: 'Ich kann Deutsch sprechen.' },
        { id: 'hata_ucus', baslik: '2. Uçuş', startMs: 17485, endMs: 34009, ornekDe: 'Ich kann Deutsch sprechen.' },
        { id: 'tuzak_tahmin', baslik: '3. Tuzak', startMs: 34009, endMs: 67244, ornekDe: 'Sie dürfen nicht rauchen.' },
        { id: 'ayakkabi', baslik: '4. Çekim', startMs: 67244, endMs: 89610, ornekDe: 'Ich will Deutsch lernen.' },
        { id: 'soru_birlesme', baslik: '5. Soru', startMs: 89610, endMs: 108134, ornekDe: 'Willst du mitkommen?' },
      ],
    }],
    'unite-13': [{
      id: 'u13-perfekt-haben',
      unite: 'unite-13',
      baslik: 'Perfekt I: haben ve Düzenli Fiiller',
      altBaslik: 'Türkçe köprü · ge-…-t sandviçi · istisnalar · ayrılabilir fiiller',
      sureMs: 146292,
      mp3: './medya/u13-perfekt-haben.mp3',
      timelineUrl: './medya/u13-perfekt-haben-timeline.json',
      veriUrl: './medya/u13-perfekt-haben-sahne.json',
      mp3Bayt: 1170861,
      bolumler: [
        { id: 'kopru', baslik: '1. Köprü', startMs: 220, endMs: 22173, ornekDe: 'Ich habe gestern einen Kaffee gekauft.' },
        { id: 'sandvic', baslik: '2. Sandviç', startMs: 22173, endMs: 53477, ornekDe: 'Er hat im Büro gearbeitet.' },
        { id: 'ge_yok_tahmin', baslik: '3. ge- Yok!', startMs: 53477, endMs: 96656, ornekDe: 'Wir haben Berlin besucht.' },
        { id: 'ayrilabilir', baslik: '4. Ayrılabilir', startMs: 96656, endMs: 122573, ornekDe: 'Ich habe gestern eingekauft.' },
        { id: 'soru_olumsuz', baslik: '5. Soru & Özet', startMs: 122573, endMs: 146292, ornekDe: 'Hast du gestern gearbeitet?' },
      ],
    }],
    'unite-14': [{
      id: 'u14-perfekt-sein',
      unite: 'unite-14',
      baslik: 'Perfekt II: sein ve Düzensiz Fiiller',
      altBaslik: 'haben → sein FLIP · -en & Ablaut · bleiben/sein istisnası · ayrılabilir/ayrılmaz',
      sureMs: 159788,
      mp3: './medya/u14-perfekt-sein.mp3',
      timelineUrl: './medya/u14-perfekt-sein-timeline.json',
      veriUrl: './medya/u14-perfekt-sein-sahne.json',
      mp3Bayt: 1278765,
      bolumler: [
        { id: 'sein_donusum', baslik: '1. sein vs haben', startMs: 220, endMs: 21848, ornekDe: 'Ich bin in die Schule gegangen.' },
        { id: 'duzensiz_desenler', baslik: '2. -en & Ablaut', startMs: 21848, endMs: 56351, ornekDe: 'Er hat viel Wasser getrunken.' },
        { id: 'sein_tuzak_tahmin', baslik: '3. sein Tuzağı', startMs: 56351, endMs: 100129, ornekDe: 'Ich bin zu Hause geblieben.' },
        { id: 'ayrilabilir_duzensiz', baslik: '4. Ayrılabilir', startMs: 100129, endMs: 127479, ornekDe: 'Ich bin heute spät aufgestanden.' },
        { id: 'ayrilmaz_ozet', baslik: '5. ge- Yok & Özet', startMs: 127479, endMs: 159788, ornekDe: 'Ich habe meinen Schlüssel vergessen.' },
      ],
    }],
    'unite-15': [{
      id: 'u15-gelecek-planlar',
      unite: 'unite-15',
      baslik: 'Gelecek Planları: werden, vorhaben ve Zaman Bağlaçları',
      altBaslik: 'Präsens ↔ werden FLIP · vorhaben + zu · als vs wenn tuzağı · um … zu',
      sureMs: 138281,
      mp3: './medya/u15-gelecek-planlar.mp3',
      timelineUrl: './medya/u15-gelecek-planlar-timeline.json',
      veriUrl: './medya/u15-gelecek-planlar-sahne.json',
      mp3Bayt: 1106733,
      bolumler: [
        { id: 'werden_donusum', baslik: '1. Präsens & werden', startMs: 220, endMs: 24500, ornekDe: 'Ich werde morgen nach Berlin fahren.' },
        { id: 'vorhaben_sikis', baslik: '2. vorhaben + zu', startMs: 24500, endMs: 45712, ornekDe: 'Ich habe vor, bald umzuziehen.' },
        { id: 'als_wenn_tahmin', baslik: '3. als vs wenn', startMs: 45712, endMs: 87680, ornekDe: 'Als ich klein war, wohnte ich in Izmir.' },
        { id: 'baglac_kopru', baslik: '4. Zaman Bağlaçları', startMs: 87680, endMs: 111697, ornekDe: 'Nachdem ich gegessen habe, gehe ich spazieren.' },
        { id: 'plan_ozet', baslik: '5. um … zu & Özet', startMs: 111697, endMs: 138281, ornekDe: 'Ich lerne Deutsch, um in Deutschland zu arbeiten.' },
      ],
    }],
    'unite-16': [{
      id: 'u16-prateritum',
      unite: 'unite-16',
      baslik: 'Präteritum: Geçmiş Zaman ve Modal Fiiller',
      altBaslik: 'Perfekt vs Präteritum · war/hatte/modal · -te/-ete · sık düzensizler',
      sureMs: 159859,
      mp3: './medya/u16-prateritum.mp3',
      timelineUrl: './medya/u16-prateritum-timeline.json',
      veriUrl: './medya/u16-prateritum-sahne.json',
      mp3Bayt: 1279341,
      bolumler: [
        { id: 'zaman_haritasi', baslik: '1. Zaman Haritası', startMs: 220, endMs: 17200, ornekDe: 'Gestern war ich müde, aber ich habe viel gelernt.' },
        { id: 'konusma_uc', baslik: '2. war, hatte, modal', startMs: 17200, endMs: 47614, ornekDe: 'Ich hatte gestern keine Zeit.' },
        { id: 'modal_tuzak_tahmin', baslik: '3. Modal Tuzağı', startMs: 47614, endMs: 91392, ornekDe: 'Ich konnte gestern nicht kommen.' },
        { id: 'duzenli_sandvic', baslik: '4. -te / -ete', startMs: 91392, endMs: 118611, ornekDe: 'Er arbeitete den ganzen Tag.' },
        { id: 'duzensiz_ozet', baslik: '5. Düzensiz & Özet', startMs: 118611, endMs: 159859, ornekDe: 'Er ging nach Hause und las ein Buch.' },
      ],
    }],
    'unite-17': [{
      id: 'u17-is-konjunktiv2',
      unite: 'unite-17',
      baslik: 'İş Hayatı & Konjunktiv II: Kibar Rica ve Hayaller',
      altBaslik: 'Kibar rica FLIP · 6 kritik form · würde tuzağı · Wenn-şart · e-posta',
      sureMs: 154340,
      mp3: './medya/u17-is-konjunktiv2.mp3',
      timelineUrl: './medya/u17-is-konjunktiv2-timeline.json',
      veriUrl: './medya/u17-is-konjunktiv2-sahne.json',
      mp3Bayt: 1235181,
      bolumler: [
        { id: 'kibar_donusum', baslik: '1. Kibar Rica', startMs: 220, endMs: 25024, ornekDe: 'Könnten Sie mir bitte helfen?' },
        { id: 'kritik_altili', baslik: '2. 6 Kritik Form', startMs: 25024, endMs: 52535, ornekDe: 'Ich würde gern in Berlin arbeiten.' },
        { id: 'wurde_tuzak_tahmin', baslik: '3. würde Tuzağı', startMs: 52535, endMs: 98614, ornekDe: 'Wenn ich mehr Zeit hätte, würde ich reisen.' },
        { id: 'irreal_kopru', baslik: '4. Wenn & Öneri', startMs: 98614, endMs: 121307, ornekDe: 'Wenn ich du wäre, würde ich den Job nehmen.' },
        { id: 'eposta_ozet', baslik: '5. E-posta & Özet', startMs: 121307, endMs: 154340, ornekDe: 'Könnten wir den Termin auf Freitag verschieben?' },
      ],
    }],
    'unite-18': [{
      id: 'u18-tekrar-13-17',
      unite: 'unite-18',
      baslik: '3. Tekrar (Ünite 13–17): A2 Zaman ve Kip Haritası',
      altBaslik: 'Perfekt · Präteritum · werden & bağlaçlar · Konjunktiv II',
      sureMs: 136979,
      mp3: './medya/u18-tekrar-13-17.mp3',
      timelineUrl: './medya/u18-tekrar-13-17-timeline.json',
      veriUrl: './medya/u18-tekrar-13-17-sahne.json',
      mp3Bayt: 1096365,
      bolumler: [
        { id: 'a2_zaman_cizgisi', baslik: '1. Zaman Haritası', startMs: 220, endMs: 24575, ornekDe: 'Gestern habe ich gelernt, morgen werde ich reisen.' },
        { id: 'gecmis_tablo', baslik: '2. Geçmiş Özeti', startMs: 24575, endMs: 51941, ornekDe: 'Ich bin nach Berlin gefahren, weil ich dort einen Termin hatte.' },
        { id: 'tekrar_tuzak_tahmin', baslik: '3. Karma Tuzak', startMs: 51941, endMs: 90052, ornekDe: 'Als ich Kind war, bin ich in Istanbul geblieben.' },
        { id: 'kip_donusum', baslik: '4. Kip Dönüşümü', startMs: 90052, endMs: 109875, ornekDe: 'Ich würde gern nach Berlin reisen.' },
        { id: 'tekrar_ozet', baslik: '5. Büyük Kontrol', startMs: 109875, endMs: 136979, ornekDe: 'Wenn ich Zeit hätte, würde ich dich besuchen.' },
      ],
    }],
    'unite-19': [{
      id: 'u19-sifat-cekimi-1',
      unite: 'unite-19',
      baslik: 'Sıfat Çekimi I: der / die / das (Zayıf Çekim)',
      altBaslik: 'Yüklem vs isim önü · 4 tane -e, 12 tane -en · eril Akk · çoklu sıfat',
      sureMs: 136092,
      mp3: './medya/u19-sifat-cekimi-1.mp3',
      timelineUrl: './medya/u19-sifat-cekimi-1-timeline.json',
      veriUrl: './medya/u19-sifat-cekimi-1-sahne.json',
      mp3Bayt: 1089261,
      bolumler: [
        { id: 'yuklem_isim_kopru', baslik: '1. İki Konum', startMs: 220, endMs: 24579, ornekDe: 'Der große Tisch ist neu.' },
        { id: 'dort_e_tablo', baslik: '2. 4 -e / 12 -en', startMs: 24579, endMs: 53435, ornekDe: 'Die kleinen Kinder spielen im großen Garten.' },
        { id: 'eril_akk_tahmin', baslik: '3. Eril Akk Tuzağı', startMs: 53435, endMs: 89608, ornekDe: 'Ich kaufe den großen Tisch.' },
        { id: 'coklu_sifat_sandvic', baslik: '4. Çoklu Sıfat', startMs: 89608, endMs: 111615, ornekDe: 'Ich nehme das neue, blaue Hemd.' },
        { id: 'sifat1_ozet', baslik: '5. Altın Test', startMs: 111615, endMs: 136092, ornekDe: 'In der schönen alten Stadt wohnen viele Menschen.' },
      ],
    }],
    'unite-20': [{
      id: 'u20-sifat-cekimi-2',
      unite: 'unite-20',
      baslik: 'Sıfat Çekimi II: ein / kein / mein ve Artikelsiz',
      altBaslik: '3 yıldızlı nokta (-er/-es/-es) · artikelsiz güçlü · welcher · Komparativ',
      sureMs: 147069,
      mp3: './medya/u20-sifat-cekimi-2.mp3',
      timelineUrl: './medya/u20-sifat-cekimi-2-timeline.json',
      veriUrl: './medya/u20-sifat-cekimi-2-sahne.json',
      mp3Bayt: 1177005,
      bolumler: [
        { id: 'uc_yildiz_kopru', baslik: '1. 3 Yıldızlı Nokta', startMs: 220, endMs: 25859, ornekDe: 'Ein netter Mann hilft uns.' },
        { id: 'ein_tablo', baslik: '2. ein / kein Tablosu', startMs: 25859, endMs: 58104, ornekDe: 'Ich habe einen netten Kollegen.' },
        { id: 'ein_tuzak_tahmin', baslik: '3. Nötr Akk Tuzağı', startMs: 58104, endMs: 93790, ornekDe: 'Ich sehe ein kleines Kind.' },
        { id: 'komparativ_sandvic', baslik: '4. Komparativ Önü', startMs: 93790, endMs: 118207, ornekDe: 'Das ist der beste Weg zum Bahnhof.' },
        { id: 'sifat2_ozet', baslik: '5. Artikelsiz & Özet', startMs: 118207, endMs: 147069, ornekDe: 'Ich esse Suppe mit frischem Brot.' },
      ],
    }],
    'unite-21': [{
      id: 'u21-reflexive-verben',
      unite: 'unite-21',
      baslik: 'Dönüşlü Fiiller (Reflexive Verben): mich vs mir',
      altBaslik: 'ich/du farkı · başka nesne → Dativ FLIP · freuen auf/über · konum',
      sureMs: 143168,
      mp3: './medya/u21-reflexive-verben.mp3',
      timelineUrl: './medya/u21-reflexive-verben-timeline.json',
      veriUrl: './medya/u21-reflexive-verben-sahne.json',
      mp3Bayt: 1145901,
      bolumler: [
        { id: 'refleksif_donusum', baslik: '1. mich → mir', startMs: 220, endMs: 21014, ornekDe: 'Ich wasche mir die Hände.' },
        { id: 'refleksif_tablo', baslik: '2. Zamir Tablosu', startMs: 21014, endMs: 49430, ornekDe: 'Du beeilst dich jeden Morgen.' },
        { id: 'freuen_tuzak_tahmin', baslik: '3. freuen auf/über', startMs: 49430, endMs: 88861, ornekDe: 'Ich freue mich auf den Urlaub.' },
        { id: 'konum_kopru', baslik: '4. Konum & vorstellen', startMs: 88861, endMs: 115370, ornekDe: 'Ich stelle mir das Haus vor.' },
        { id: 'edatli_ozet', baslik: '5. Edatlı Özet', startMs: 115370, endMs: 143168, ornekDe: 'Sie interessiert sich für Kunst.' },
      ],
    }],
    'unite-22': [{
      id: 'u22-ikili-nesne-wechsel',
      unite: 'unite-22',
      baslik: 'İkili Nesne Sırası & Wechselpräposition',
      altBaslik: 'Dat/Akk 3 sıra FLIP · 9 edat Wo?/Wohin? · stellen/stehen · 7 Dativ edatı',
      sureMs: 135496,
      mp3: './medya/u22-ikili-nesne-wechsel.mp3',
      timelineUrl: './medya/u22-ikili-nesne-wechsel-timeline.json',
      veriUrl: './medya/u22-ikili-nesne-wechsel-sahne.json',
      mp3Bayt: 1084461,
      bolumler: [
        { id: 'ikili_nesne_donusum', baslik: '1. İkili Nesne FLIP', startMs: 220, endMs: 21409, ornekDe: 'Ich gebe dem Mann das Buch.' },
        { id: 'wechsel_tablo', baslik: '2. 9 Edat Tablosu', startMs: 21409, endMs: 46791, ornekDe: 'Das Bild hängt an der Wand.' },
        { id: 'wechsel_tuzak_tahmin', baslik: '3. Wo / Wohin Tuzağı', startMs: 46791, endMs: 80931, ornekDe: 'Ich lege das Buch auf den Tisch.' },
        { id: 'fiil_cift_kopru', baslik: '4. 4 Fiil Çifti', startMs: 80931, endMs: 108765, ornekDe: 'Ich stelle die Vase auf den Tisch.' },
        { id: 'dativ_edat_ozet', baslik: '5. 7 Dativ & seit', startMs: 108765, endMs: 135496, ornekDe: 'Ich lerne seit einem Jahr Deutsch.' },
      ],
    }],
    'unite-23': [{
      id: 'u23-genitiv-dass-ob',
      unite: 'unite-23',
      baslik: 'Genitiv, dass / ob ve Dolaylı Sorular',
      altBaslik: 'denn / deshalb / dass FLIP · Genitiv -s/-es · dass vs ob · W-sorular',
      sureMs: 127266,
      mp3: './medya/u23-genitiv-dass-ob.mp3',
      timelineUrl: './medya/u23-genitiv-dass-ob-timeline.json',
      veriUrl: './medya/u23-genitiv-dass-ob-sahne.json',
      mp3Bayt: 1018605,
      bolumler: [
        { id: 'baglac_donusum', baslik: '1. denn / deshalb / dass', startMs: 220, endMs: 20230, ornekDe: 'Ich bin müde, deshalb bleibe ich hier.' },
        { id: 'genitiv_tablo', baslik: '2. Genitiv & Edatlar', startMs: 20230, endMs: 49169, ornekDe: 'Wegen des Regens bleiben wir zu Hause.' },
        { id: 'dass_ob_tahmin', baslik: '3. dass vs ob Tuzağı', startMs: 49169, endMs: 83124, ornekDe: 'Ich weiß nicht, ob er kommt.' },
        { id: 'dolayli_kopru', baslik: '4. Dolaylı W-Soruları', startMs: 83124, endMs: 105666, ornekDe: 'Weißt du, wann der Zug kommt?' },
        { id: 'genitiv_ozet', baslik: '5. Altın Özet', startMs: 105666, endMs: 127266, ornekDe: 'Ich denke, dass alles gut geht.' },
      ],
    }],
    'unite-24': [{
      id: 'u24-a2-finali',
      unite: 'unite-24',
      baslik: 'A2 Finali (Ünite 19–23): Büyük Tekrar',
      altBaslik: 'Sıfat çekimi · Refleksif · İkili nesne · Wechselpräposition · Genitiv & dass/ob',
      sureMs: 129969,
      mp3: './medya/u24-a2-finali.mp3',
      timelineUrl: './medya/u24-a2-finali-timeline.json',
      veriUrl: './medya/u24-a2-finali-sahne.json',
      mp3Bayt: 1040301,
      bolumler: [
        { id: 'sifat_tek_tablo', baslik: '1. Sıfat Tek Tablo', startMs: 220, endMs: 25042, ornekDe: 'Ich suche eine ruhige Wohnung in der schönen Stadt.' },
        { id: 'final_donusum', baslik: '2. Nesne + ob FLIP', startMs: 25042, endMs: 46743, ornekDe: 'Weißt du, ob er es ihm gibt?' },
        { id: 'a2_final_tahmin', baslik: '3. A2 Final Tuzağı', startMs: 46743, endMs: 83773, ornekDe: 'Ich stelle die Flasche auf den Tisch.' },
        { id: 'a2_kopru', baslik: '4. Refleksif & Genitiv', startMs: 83773, endMs: 107441, ornekDe: 'Ich freue mich trotz des Regens auf den Kurs.' },
        { id: 'a2_final_ozet', baslik: '5. B1\'e Hazırsın!', startMs: 107441, endMs: 129969, ornekDe: 'Ich weiß, dass ich jetzt bereit für B1 bin.' },
      ],
    }],
  };

  const ALT_KATALOG_URL = './alt-konular.json';
  const VERI_ONBELLEK = new Map();
  const AKTIF_OTURUMLAR = new WeakMap();
  let altKatalog = null;
  let altKatalogIstek = null;
  let sesCtx = null;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normTr = s => String(s || '').toLocaleLowerCase('tr-TR').replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp01 = (t, t0, t1) => (t1 <= t0 ? (t >= t1 ? 1 : 0) : clamp((t - t0) / (t1 - t0), 0, 1));
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeInOutCubic = t => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const easeOutBack = t => {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };
  const cubicBezierPoint = (p0, p1, p2, p3, t) => {
    const u = 1 - t;
    return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
  };
  const sureBicimle = ms => {
    const sn = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(sn / 60)}:${sn % 60 < 10 ? '0' : ''}${sn % 60}`;
  };
  const boyutBicimle = bayt => {
    if (!Number.isFinite(bayt) || bayt <= 0) return '—';
    if (bayt < 1024 * 1024) return `${Math.round(bayt / 1024)} KB`;
    return `${(bayt / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  };
  const azaltilmisHareket = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  // ------------------------------------------------------------ 0 KB Web Audio API mikro-SFX
  function efektAcikMi() {
    if (globalThis.sessizModMu?.()) return false;
    try { return globalThis.localStorage?.getItem(EFEKT_ANAHTAR) !== '0'; } catch { return true; }
  }
  function efektAyarla(acik) {
    try { globalThis.localStorage?.setItem(EFEKT_ANAHTAR, acik ? '1' : '0'); } catch {}
  }
  function sesEfekti(tip) {
    if (!efektAcikMi()) return;
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (typeof AC !== 'function') return;
    try {
      if (!sesCtx) sesCtx = new AC();
      if (sesCtx.state === 'suspended') sesCtx.resume?.().catch?.(() => {});
      const simdi = sesCtx.currentTime;
      const nota = (frek, bas, sure, kazanc = 0.045, tur = 'sine') => {
        const osc = sesCtx.createOscillator();
        const g = sesCtx.createGain();
        osc.type = tur;
        osc.frequency.setValueAtTime(frek, bas);
        g.gain.setValueAtTime(0.0001, bas);
        g.gain.exponentialRampToValueAtTime(kazanc, bas + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, bas + sure);
        osc.connect(g);
        g.connect(sesCtx.destination);
        osc.start(bas);
        osc.stop(bas + sure + 0.02);
      };
      if (tip === 'tik') nota(680, simdi, 0.035, 0.03);
      else if (tip === 'degis') nota(520, simdi, 0.055, 0.035, 'triangle');
      else if (tip === 'dogru') {
        nota(523.25, simdi, 0.11, 0.05);
        nota(659.25, simdi + 0.075, 0.16, 0.05);
      } else if (tip === 'yanlis') {
        nota(210, simdi, 0.14, 0.045, 'triangle');
      }
    } catch {}
  }

  function almancaOku(metin) {
    const temiz = String(metin || '').trim();
    if (!temiz) return;
    if (typeof globalThis.sesMotoru?.seslendir === 'function') globalThis.sesMotoru.seslendir(temiz);
    else if (typeof globalThis.seslendir === 'function') globalThis.seslendir(temiz);
  }

  function seslenebilirYap(el, deMetin, etiket) {
    if (!el || !deMetin) return el;
    const temiz = String(deMetin).replace(/^[✓✗\s]+/, '').trim();
    if (!temiz || temiz === '—') return el;
    el.dataset.de = temiz;
    el.classList?.add('an-seslenebilir');
    if (el.tagName !== 'BUTTON') {
      el.setAttribute?.('role', 'button');
      el.setAttribute?.('tabindex', '0');
    }
    el.setAttribute?.('title', etiket || `Almanca dinle: ${temiz}`);
    return el;
  }

  // ------------------------------------------------------------ FLIP fiziksel yer değişim motoru
  function flipUygula(elemanlar, mutasyonFn, sureMs = 440) {
    const liste = Array.from(elemanlar || []).filter(el => el && typeof el.getBoundingClientRect === 'function');
    if (azaltilmisHareket() || !liste.length) {
      mutasyonFn();
      return;
    }
    const ilk = new Map();
    for (const el of liste) {
      const r = el.getBoundingClientRect();
      if (r.width || r.height) ilk.set(el, r);
    }
    mutasyonFn();
    const oynayan = [];
    for (const el of liste) {
      const a = ilk.get(el);
      if (!a) continue;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        el.style.transition = 'none';
        el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        oynayan.push(el);
      }
    }
    if (!oynayan.length) return;
    const raf = globalThis.requestAnimationFrame || (fn => setTimeout(fn, 16));
    raf(() => {
      for (const el of oynayan) {
        void el.offsetWidth;
        el.style.transition = `transform ${sureMs}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        el.style.transform = 'translate3d(0, 0, 0)';
      }
    });
  }

  // ------------------------------------------------------------ Katalog ve Lazy JSON yükleyici
  async function altKatalogHazirla() {
    if (altKatalog) return altKatalog;
    if (typeof globalThis.fetch !== 'function') return null;
    if (!altKatalogIstek) {
      const url = new URL(ALT_KATALOG_URL, globalThis.location?.href || 'http://localhost/').href;
      altKatalogIstek = globalThis.fetch(url)
        .then(res => {
          if (!res || !res.ok) throw new Error(`HTTP ${res?.status || '?'}`);
          return res.json();
        })
        .then(json => {
          altKatalog = json && typeof json === 'object' ? json : null;
          return altKatalog;
        })
        .catch(() => {
          altKatalogIstek = null;
          return null;
        });
    }
    return altKatalogIstek;
  }
  function altKatalogEnjekteEt(veri) {
    altKatalog = veri || null;
    altKatalogIstek = null;
  }
  function altKonular(uniteId) {
    const liste = altKatalog?.uniteler?.[uniteId];
    return Array.isArray(liste) ? liste.slice().sort((a, b) => (a.sira || 0) - (b.sira || 0)) : [];
  }
  function uniteIcinKayitlar(uniteId) {
    return ANIMASYONLAR[uniteId] || [];
  }
  function tumDersler(uniteId) {
    const ozet = uniteIcinKayitlar(uniteId)[0];
    const sonuc = [];
    if (ozet) sonuc.push({ ...ozet, tur: 'ozet' });
    for (const a of altKonular(uniteId)) sonuc.push({ ...a, tur: 'alt' });
    return sonuc;
  }
  function kayitBul(idVeyaUnite) {
    if (!idVeyaUnite) return null;
    if (ANIMASYONLAR[idVeyaUnite]?.[0]) return { ...ANIMASYONLAR[idVeyaUnite][0], tur: 'ozet' };
    for (const liste of Object.values(ANIMASYONLAR)) {
      const hit = liste.find(k => k.id === idVeyaUnite);
      if (hit) return { ...hit, tur: 'ozet' };
    }
    for (const liste of Object.values(altKatalog?.uniteler || {})) {
      if (!Array.isArray(liste)) continue;
      const hit = liste.find(k => k.id === idVeyaUnite);
      if (hit) return { ...hit, tur: 'alt' };
    }
    return null;
  }
  function ogeDesenEslesir(kayit, ogeMetin) {
    if (!kayit?.ogeDesen || !ogeMetin) return false;
    try { return new RegExp(kayit.ogeDesen, 'iu').test(ogeMetin); } catch { return false; }
  }
  function altKonuBul(uniteId, secenek = {}) {
    const liste = altKonular(uniteId);
    if (!liste.length) return null;
    if (secenek?.altKonuId) {
      const dogrudan = liste.find(a => a.id === secenek.altKonuId);
      if (dogrudan) return dogrudan;
    }
    const oge = secenek?.oge;
    const ogeMetin = oge ? [oge.soru, oge.cevap, oge.not].filter(Boolean).join(' ') : '';
    const normKural = secenek?.kuralBaslik ? normTr(secenek.kuralBaslik) : '';
    if (normKural) {
      const kuralEslesen = liste.filter(a => Array.isArray(a.kuralEs) && a.kuralEs.some(k => normKural.includes(normTr(k))));
      if (kuralEslesen.length) {
        if (kuralEslesen.length > 1 && ogeMetin) {
          const ogeIle = kuralEslesen.find(a => ogeDesenEslesir(a, ogeMetin));
          if (ogeIle) return ogeIle;
        }
        return kuralEslesen[0];
      }
    }
    if (ogeMetin) {
      const sirali = liste.slice().sort((a, b) => (b.ogeOncelik || 0) - (a.ogeOncelik || 0) || (a.sira || 0) - (b.sira || 0));
      const ogeUyan = sirali.find(a => ogeDesenEslesir(a, ogeMetin));
      if (ogeUyan) return ogeUyan;
    }
    if (normKural) {
      const yedek = liste.find(a => Array.isArray(a.kuralYedekEs) && a.kuralYedekEs.some(k => normKural.includes(normTr(k))));
      if (yedek) return yedek;
    }
    return null;
  }
  function konuBaslikEslesmesi(uniteId, baslikMetni) {
    const normBaslik = normTr(baslikMetni);
    if (!normBaslik) return null;
    return altKonular(uniteId).find(a => Array.isArray(a.konuBaslikEs) && a.konuBaslikEs.some(k => normBaslik.includes(normTr(k)))) || null;
  }
  function uniteIcinVar(uniteId) {
    return uniteIcinKayitlar(uniteId).length > 0 || altKonular(uniteId).length > 0;
  }
  function veriOnbellekten(idVeyaUnite) {
    if (VERI_ONBELLEK.has(idVeyaUnite)) return VERI_ONBELLEK.get(idVeyaUnite);
    const kayit = kayitBul(idVeyaUnite);
    return kayit ? (VERI_ONBELLEK.get(kayit.id) || null) : null;
  }
  function veriEnjekteEt(idVeyaUnite, veri) {
    if (!veri) return;
    const kayit = kayitBul(idVeyaUnite);
    const anahtar = kayit ? kayit.id : idVeyaUnite;
    VERI_ONBELLEK.set(anahtar, veri);
  }
  async function veriGetir(kayit) {
    if (!kayit) return null;
    if (VERI_ONBELLEK.has(kayit.id)) return VERI_ONBELLEK.get(kayit.id);
    if (kayit.sahneler && kayit.segmentler) {
      VERI_ONBELLEK.set(kayit.id, kayit);
      return kayit;
    }
    if (!kayit.veriUrl || typeof globalThis.fetch !== 'function') return null;
    const url = new URL(kayit.veriUrl, globalThis.location?.href || 'http://localhost/').href;
    const res = await globalThis.fetch(url);
    if (!res || !res.ok) throw new Error(`HTTP ${res?.status || '?'}`);
    const json = await res.json();
    VERI_ONBELLEK.set(kayit.id, json);
    return json;
  }

  function sahneBul(zamanMs, sahneler) {
    if (!Array.isArray(sahneler) || !sahneler.length) return null;
    const t = Math.max(0, Number(zamanMs) || 0);
    for (let i = 0; i < sahneler.length; i++) {
      if (t < sahneler[i].endMs) return { sahne: sahneler[i], indeks: i };
    }
    return { sahne: sahneler[sahneler.length - 1], indeks: sahneler.length - 1 };
  }
  function altyaziBul(zamanMs, segmentler) {
    if (!Array.isArray(segmentler) || !segmentler.length) return null;
    const t = Number(zamanMs) || 0;
    for (let i = 0; i < segmentler.length; i++) {
      if (t >= segmentler[i].startMs && t <= segmentler[i].endMs) return segmentler[i];
    }
    return null;
  }
  function boyutProjeksiyonu(mp4Bayt, mp3Bayt, adet = 120) {
    const n = Math.max(1, Number(adet) || 120);
    const mp4Mb = ((Number(mp4Bayt) || 0) * n) / (1024 * 1024);
    const mp3Mb = ((Number(mp3Bayt) || 0) * n) / (1024 * 1024);
    return {
      adet: n,
      sinirMb: GITHUB_PAGES_SINIR_MB,
      mp4ToplamMb: Number(mp4Mb.toFixed(1)),
      mp3ToplamMb: Number(mp3Mb.toFixed(1)),
      mp4Yuzde: Number(((mp4Mb / GITHUB_PAGES_SINIR_MB) * 100).toFixed(1)),
      mp3Yuzde: Number(((mp3Mb / GITHUB_PAGES_SINIR_MB) * 100).toFixed(1)),
      mp4SinirIci: mp4Mb < GITHUB_PAGES_SINIR_MB,
      mp3SinirIci: mp3Mb < GITHUB_PAGES_SINIR_MB,
    };
  }

  // Her sahnenin kritik zaman noktalarından sessiz "Adım Adım" listesi çıkarır
  function adimlariCikar(sahneler) {
    if (!Array.isArray(sahneler) || !sahneler.length) return [];
    const ham = [];
    const ekle = (ms, sahneIdx, sahneBaslik) => {
      if (typeof ms === 'number' && Number.isFinite(ms)) ham.push({ ms: Math.max(0, Math.round(ms)), sahneIdx, sahneBaslik });
    };
    sahneler.forEach((s, idx) => {
      const bas = s.startMs ?? 0;
      ekle(bas + 300, idx, s.baslik);
      const v = s.veri || {};
      (v.slotlar || []).forEach(sl => ekle(sl.gosterMs, idx, s.baslik));
      if (v.parantezBasMs) ekle(v.parantezBasMs + 400, idx, s.baslik);
      (v.parcalar || []).forEach(p => ekle(p.gosterMs, idx, s.baslik));
      if (v.sonuc?.gosterMs) ekle(v.sonuc.gosterMs, idx, s.baslik);
      if (v.istisna?.gosterMs) ekle(v.istisna.gosterMs, idx, s.baslik);
      (v.kartlar || []).forEach(k => ekle(k.gosterMs, idx, s.baslik));
      if (v.soru?.soruBasMs) ekle(v.soru.soruBasMs, idx, s.baslik);
      if (v.soru?.cevapBasMs) ekle(v.soru.cevapBasMs, idx, s.baslik);
      if (v.ayrilmaMs) ekle(v.ayrilmaMs + 150, idx, s.baslik);
      if (v.ornekGosterMs) ekle(v.ornekGosterMs, idx, s.baslik);
      if (v.cumleGosterMs) ekle(v.cumleGosterMs, idx, s.baslik);
      if (v.ozetGosterMs) ekle(v.ozetGosterMs, idx, s.baslik);
      (v.satirlar || []).forEach(sat => ekle(sat.gosterMs, idx, s.baslik));
      if (v.altNot?.gosterMs) ekle(v.altNot.gosterMs, idx, s.baslik);
      (v.durumlar || []).forEach(d => ekle(d.ms, idx, s.baslik));
      (v.noktalar || []).forEach(n => ekle(n.gosterMs, idx, s.baslik));
      // Ünite 12 SVG sahneleri için anlamlı duraklar
      if (!s.sablon) {
        if (s.id === 'kopru') { ekle(8500, idx, s.baslik); ekle(14800, idx, s.baslik); }
        if (s.id === 'hata_ucus') { ekle(27400, idx, s.baslik); ekle(31200, idx, s.baslik); }
        if (s.id === 'tuzak_tahmin') { ekle(46600, idx, s.baslik); ekle(55156, idx, s.baslik); }
        if (s.id === 'ayakkabi') { ekle(71800, idx, s.baslik); ekle(83200, idx, s.baslik); }
        if (s.id === 'soru_birlesme') { ekle(95500, idx, s.baslik); ekle(101800, idx, s.baslik); }
      }
    });
    ham.sort((a, b) => a.ms - b.ms);
    const sonuc = [];
    for (const adim of ham) {
      const son = sonuc[sonuc.length - 1];
      if (!son || adim.sahneIdx !== son.sahneIdx || adim.ms - son.ms >= 700) sonuc.push(adim);
    }
    return sonuc;
  }

  // ------------------------------------------------------------ SVG yardımcıları & Ünite 12 Pilot Sahneleri (korundu)
  function svgEl(tag, attrs = {}, metin) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (metin !== undefined) el.textContent = metin;
    return el;
  }
  function kelimeKutuYap(id, genislik, yazi, altEtiket, tip = 'notr') {
    const g = svgEl('g', { 'data-id': id });
    const rect = svgEl('rect', { x: -genislik / 2, y: -36, width: genislik, height: 72, rx: 14, class: `sv-kutu sv-${tip}` });
    const txt = svgEl('text', { x: 0, y: 10, 'text-anchor': 'middle', class: 'sv-kelime' }, yazi);
    const lbl = svgEl('text', { x: 0, y: 56, 'text-anchor': 'middle', class: `sv-etiket sv-etiket-${tip}` }, altEtiket);
    g.append(rect, txt, lbl);
    return { g, rect, txt, lbl };
  }
  function yuvaYap(x, y, w, etiket) {
    const g = svgEl('g', { transform: `translate(${x} ${y})` });
    g.append(
      svgEl('rect', { x: -w / 2, y: -36, width: w, height: 72, rx: 14, class: 'sv-yuva' }),
      svgEl('text', { x: 0, y: 56, 'text-anchor': 'middle', class: 'sv-yuva-lbl' }, etiket),
    );
    return g;
  }
  function kutuTipAyarla(k, tip) {
    k.rect.setAttribute('class', `sv-kutu sv-${tip}`);
    k.lbl.setAttribute('class', `sv-etiket sv-etiket-${tip}`);
  }

  function svgSahneKur(sahneId, onSecim) {
    const svg = svgEl('svg', { viewBox: '0 0 800 450', class: 'anim-svg', role: 'img', 'aria-label': 'Almanca gramer animasyonu' });
    const refs = { svg, sahneId, kullaniciSecim: null, tahminDuraklatildi: false, tahminGecildi: false };

    if (sahneId === 'kopru') {
      refs.baslik = svgEl('text', { x: 400, y: 46, 'text-anchor': 'middle', class: 'sv-baslik' }, 'Türkçede tek kelime, Almancada İKİYE BÖLÜNÜR');
      refs.trKutu1 = kelimeKutuYap('tr-alm', 150, 'Almanca', 'Nesne', 'notr');
      refs.trKutu1.g.setAttribute('transform', 'translate(225 128)');
      refs.birlesikG = svgEl('g', { transform: 'translate(485 128)' });
      refs.birlesikRect = svgEl('rect', { x: -165, y: -34, width: 330, height: 68, rx: 14, class: 'sv-kutu sv-acc' });
      refs.birlesikTxt = svgEl('text', { x: 0, y: 9, 'text-anchor': 'middle', class: 'sv-kelime' }, 'konuşabiliyorum');
      refs.birlesikLbl = svgEl('text', { x: 0, y: 54, 'text-anchor': 'middle', class: 'sv-etiket sv-etiket-acc' }, 'TÜRKÇE · TEK FİİL BLOĞU');
      refs.bolmeCizgi = svgEl('line', { x1: -22, y1: -44, x2: -22, y2: 44, class: 'sv-makas-cizgi', 'stroke-dasharray': '96', 'stroke-dashoffset': '96' });
      refs.birlesikG.append(refs.birlesikRect, refs.birlesikTxt, refs.birlesikLbl, refs.bolmeCizgi);
      refs.parcaSol = kelimeKutuYap('tr-kok', 150, 'konuş', 'Asıl eylem', 'ok');
      refs.parcaSag = kelimeKutuYap('tr-abil', 196, '-abiliyorum', 'Yetenek eki', 'warn');
      refs.yuvG = svgEl('g', { opacity: 0 });
      refs.yuvG.append(yuvaYap(115, 294, 106, '1 · ÖZNE'), yuvaYap(268, 294, 146, ''), yuvaYap(446, 294, 166, 'ORTA ALAN'), yuvaYap(646, 294, 190, ''));
      refs.deIch = kelimeKutuYap('de-ich', 106, 'Ich', '1 · Özne', 'notr');
      refs.deDeutsch = kelimeKutuYap('de-deu', 166, 'Deutsch', 'Orta alan', 'notr');
      refs.deModal = kelimeKutuYap('de-modal', 146, 'kann', '2 · MODAL', 'warn');
      refs.deMastar = kelimeKutuYap('de-mastar', 190, 'sprechen.', 'SON · MASTAR', 'ok');
      [refs.deIch.g, refs.deDeutsch.g, refs.deModal.g, refs.deMastar.g].forEach((g, idx) => {
        seslenebilirYap(g, ['Ich', 'Deutsch', 'kann', 'sprechen'][idx]);
      });
      refs.altNot = svgEl('g', { transform: 'translate(400 398)', opacity: 0 });
      refs.altNot.append(
        svgEl('rect', { x: -310, y: -22, width: 620, height: 44, rx: 12, class: 'sv-banner sv-acc' }),
        svgEl('text', { x: 0, y: 6, 'text-anchor': 'middle', class: 'sv-banner-txt sv-txt-acc' }, 'Yetenek (kann) 2. sıraya · Asıl eylem (sprechen) EN SONA gider!'),
      );
      svg.append(refs.baslik, refs.trKutu1.g, refs.birlesikG, refs.parcaSol.g, refs.parcaSag.g, refs.yuvG, refs.deIch.g, refs.deDeutsch.g, refs.deModal.g, refs.deMastar.g, refs.altNot);
      return refs;
    }

    if (sahneId === 'hata_ucus') {
      refs.baslik = svgEl('text', { x: 400, y: 46, 'text-anchor': 'middle', class: 'sv-baslik' }, 'Türkçeden Birebir Çeviri Tuzağı → Gerçek Uçuş');
      refs.durumRozetG = svgEl('g', { transform: 'translate(400 80)' });
      refs.durumRect = svgEl('rect', { x: -205, y: -18, width: 410, height: 36, rx: 18, class: 'sv-banner sv-bad' });
      refs.durumTxt = svgEl('text', { x: 0, y: 5, 'text-anchor': 'middle', class: 'sv-banner-txt sv-txt-bad' }, '✗ YANLIŞ: Ich kann sprechen Deutsch.');
      refs.durumRozetG.append(refs.durumRect, refs.durumTxt);
      refs.yuvG = svgEl('g');
      refs.yuvG.append(yuvaYap(115, 232, 108, '1 · ÖZNE'), yuvaYap(268, 232, 144, '2 · MODAL'), yuvaYap(454, 232, 168, ''), yuvaYap(646, 232, 190, ''));
      refs.ucusYolu = svgEl('path', { d: 'M 454 194 C 500 112, 600 112, 646 194', fill: 'none', class: 'sv-ucus-iz', 'stroke-dasharray': '360', 'stroke-dashoffset': '360' });
      refs.ucusOk = svgEl('polygon', { points: '-8,-6 10,0 -8,6', class: 'sv-ucus-ok', opacity: 0 });
      refs.k1 = kelimeKutuYap('ich', 108, 'Ich', '1 · Özne', 'notr');
      refs.kModal = kelimeKutuYap('kann', 144, 'kann', '2 · Modal', 'warn');
      refs.kDeutsch = kelimeKutuYap('deutsch', 168, 'Deutsch.', 'Orta alan', 'notr');
      refs.kAsil = kelimeKutuYap('asil', 190, 'sprechen', '✗ Burada kalamaz!', 'bad');
      refs.parantezG = svgEl('g', { opacity: 0 });
      refs.parantezYol = svgEl('path', { d: 'M 268 308 L 268 338 Q 268 348 278 348 L 636 348 Q 646 348 646 338 L 646 308', fill: 'none', class: 'sv-cerceve-yol', 'stroke-dasharray': '460', 'stroke-dashoffset': '460' });
      refs.parantezEtiket = svgEl('g', { transform: 'translate(457 382)', opacity: 0 });
      refs.parantezEtiket.append(
        svgEl('rect', { x: -180, y: -17, width: 360, height: 34, rx: 17, class: 'sv-banner sv-acc' }),
        svgEl('text', { x: 0, y: 5, 'text-anchor': 'middle', class: 'sv-banner-txt sv-txt-acc' }, 'SATZKLAMMER: 2. Modal ↔ Son Mastar'),
      );
      refs.parantezG.append(refs.parantezYol, refs.parantezEtiket);
      svg.append(refs.baslik, refs.durumRozetG, refs.yuvG, refs.ucusYolu, refs.ucusOk, refs.k1.g, refs.kModal.g, refs.kDeutsch.g, refs.kAsil.g, refs.parantezG);
      return refs;
    }

    if (sahneId === 'tuzak_tahmin') {
      refs.baslik = svgEl('text', { x: 400, y: 40, 'text-anchor': 'middle', class: 'sv-baslik' }, 'Anlam Tuzağı: müssen ≠ dürfen (Özellikle Olumsuzda!)');
      refs.kartSol = svgEl('g', { transform: 'translate(215 112)' });
      refs.kartSolRect = svgEl('rect', { x: -173, y: -50, width: 346, height: 100, rx: 14, class: 'sv-kart-rect sv-kart-warn' });
      refs.kartSol.append(
        refs.kartSolRect,
        svgEl('text', { x: -152, y: -16, class: 'sv-kart-m sv-txt-warn' }, 'müssen · Zorunluluk'),
        svgEl('text', { x: -152, y: 12, class: 'sv-kart-d' }, 'nicht müssen = zorunda değilsin'),
        svgEl('text', { x: -152, y: 34, class: 'sv-kart-a' }, '(yasak değil, gerek yok)'),
      );
      refs.kartSag = svgEl('g', { transform: 'translate(585 112)' });
      refs.kartSagRect = svgEl('rect', { x: -173, y: -50, width: 346, height: 100, rx: 14, class: 'sv-kart-rect sv-kart-bad' });
      refs.kartSag.append(
        refs.kartSagRect,
        svgEl('text', { x: -152, y: -16, class: 'sv-kart-m sv-txt-bad' }, 'dürfen · İzin'),
        svgEl('text', { x: -152, y: 12, class: 'sv-kart-d' }, 'nicht dürfen = KESİN YASAK!'),
        svgEl('text', { x: -152, y: 34, class: 'sv-kart-a' }, '(kesinlikle yapamazsın)'),
      );
      refs.miniSerit = svgEl('text', { x: 400, y: 186, 'text-anchor': 'middle', class: 'sv-kart-a' }, 'Diğerleri: können (yetenek/rica) · möchten (kibar istek) · wollen (kararlı plan)');
      refs.soruPanel = svgEl('g', { opacity: 0 });
      refs.soruPanel.append(
        svgEl('rect', { x: 42, y: 206, width: 716, height: 214, rx: 16, class: 'sv-kart-rect' }),
        svgEl('text', { x: 400, y: 240, 'text-anchor': 'middle', class: 'sv-baslik' }, 'Soru: "Burada sigara içmek yasak" — hangisi doğru?'),
      );
      refs.secA = svgEl('g', { transform: 'translate(222 300)', style: 'cursor:pointer' });
      refs.secARect = svgEl('rect', { x: -155, y: -32, width: 310, height: 64, rx: 12, class: 'sv-kutu sv-notr' });
      refs.secATxt = svgEl('text', { x: 0, y: 7, 'text-anchor': 'middle', class: 'sv-kart-m sv-txt-acc' }, 'A) musst nicht');
      refs.secA.append(refs.secARect, refs.secATxt);
      refs.secA.addEventListener?.('click', (e) => { e.stopPropagation(); onSecim?.('yanlis'); });

      refs.secB = svgEl('g', { transform: 'translate(578 300)', style: 'cursor:pointer' });
      refs.secBRect = svgEl('rect', { x: -155, y: -32, width: 310, height: 64, rx: 12, class: 'sv-kutu sv-notr' });
      refs.secBTxt = svgEl('text', { x: 0, y: 7, 'text-anchor': 'middle', class: 'sv-kart-m sv-txt-acc' }, 'B) darfst nicht');
      refs.secB.append(refs.secBRect, refs.secBTxt);
      refs.secB.addEventListener?.('click', (e) => { e.stopPropagation(); onSecim?.('dogru'); });

      refs.sayacG = svgEl('g', { transform: 'translate(400 374)', opacity: 0 });
      refs.sayacLbl = svgEl('text', { x: 0, y: -12, 'text-anchor': 'middle', class: 'sv-etiket sv-etiket-warn' }, 'DURAKLATILDI · CEVABI SEÇ');
      refs.sayacTrack = svgEl('rect', { x: -240, y: -2, width: 480, height: 12, rx: 6, class: 'sv-yuva' });
      refs.sayacDolgu = svgEl('rect', { x: -240, y: -2, width: 0, height: 12, rx: 6, class: 'sv-sayac-dolgu' });
      refs.sayacG.append(refs.sayacLbl, refs.sayacTrack, refs.sayacDolgu);
      refs.cevapBant = svgEl('g', { transform: 'translate(400 376)', opacity: 0 });
      refs.cevapBant.append(
        svgEl('rect', { x: -290, y: -22, width: 580, height: 44, rx: 12, class: 'sv-banner sv-ok' }),
        svgEl('text', { x: 0, y: 7, 'text-anchor': 'middle', class: 'sv-banner-txt sv-txt-ok' }, '✓ Doğru: Sie dürfen nicht rauchen. (nicht dürfen = YASAK!)'),
      );
      refs.muhur = svgEl('g', { transform: 'translate(668 258) rotate(-7)', opacity: 0 });
      refs.muhur.append(
        svgEl('rect', { x: -58, y: -15, width: 116, height: 30, rx: 8, class: 'sv-muhur' }),
        svgEl('text', { x: 0, y: 5, 'text-anchor': 'middle', class: 'sv-muhur-txt' }, 'YASAK!'),
      );
      refs.soruPanel.append(refs.secA, refs.secB, refs.sayacG, refs.cevapBant, refs.muhur);
      svg.append(refs.baslik, refs.kartSol, refs.kartSag, refs.miniSerit, refs.soruPanel);
      return refs;
    }

    if (sahneId === 'ayakkabi') {
      refs.baslik = svgEl('text', { x: 400, y: 42, 'text-anchor': 'middle', class: 'sv-baslik' }, 'Ayakkabı Kuralı (Schuh-Regel): Tekilde Değişir · Çoğulda Mastar');
      refs.solG = svgEl('g', { transform: 'translate(42 66)' });
      refs.solRect = svgEl('rect', { x: 0, y: 0, width: 344, height: 248, rx: 16, class: 'sv-kart-rect sv-kart-warn' });
      refs.solG.append(refs.solRect, svgEl('text', { x: 172, y: 30, 'text-anchor': 'middle', class: 'sv-etiket sv-etiket-warn' }, 'TEKİL (AYAKKABI) · GÖVDE DEĞİŞİR'));
      const tekiller = [['ich', 'kann · muss · darf · will', 'EK YOK', true], ['du', 'kannst · musst · darfst · willst', '-st', false], ['er/sie/es', 'kann · muss · darf · will', 'EK YOK', true]];
      refs.tekSatirlar = tekiller.map(([kisi, f, ek, altin], idx) => {
        const g = svgEl('g', { transform: `translate(14 ${52 + idx * 62})` });
        const bg = svgEl('rect', { x: 0, y: 0, width: 316, height: 52, rx: 10, class: `sv-satir-bg ${altin ? 'sv-satir-warn' : ''}`, opacity: altin ? 1 : 0 });
        g.append(bg, svgEl('text', { x: 12, y: 32, class: `sv-tab-kisi ${altin ? 'sv-txt-warn' : 'sv-txt-acc'}` }, kisi), svgEl('text', { x: 96, y: 32, class: 'sv-tab-hucre-k' }, f), svgEl('text', { x: 304, y: 32, 'text-anchor': 'end', class: `sv-tab-ek ${altin ? 'sv-txt-warn' : 'sv-txt-acc'}` }, ek));
        refs.solG.append(g);
        return bg;
      });
      refs.ayakkabiCizme = svgEl('rect', { x: -4, y: -4, width: 352, height: 256, rx: 20, fill: 'none', class: 'sv-ayakkabi-cerceve', 'stroke-dasharray': '1240', 'stroke-dashoffset': '1240' });
      refs.solG.append(refs.ayakkabiCizme);

      refs.sagG = svgEl('g', { transform: 'translate(404 66)' });
      refs.sagRect = svgEl('rect', { x: 0, y: 0, width: 358, height: 248, rx: 16, class: 'sv-kart-rect' });
      refs.sagG.append(refs.sagRect, svgEl('text', { x: 179, y: 30, 'text-anchor': 'middle', class: 'sv-etiket sv-etiket-ok' }, 'ÇOĞUL · DÜZENLİ MASTAR KÖKÜ'));
      [['wir', 'können · müssen · dürfen · wollen', 'mastar'], ['ihr', 'könnt · müsst · dürft · wollt', '-t'], ['sie/Sie', 'können · müssen · dürfen · wollen', 'mastar']].forEach(([kisi, f, ek], idx) => {
        const g = svgEl('g', { transform: `translate(12 ${52 + idx * 62})` });
        g.append(svgEl('rect', { x: 0, y: 0, width: 334, height: 52, rx: 10, class: 'sv-satir-bg sv-satir-acc', opacity: 0.45 }), svgEl('text', { x: 10, y: 32, class: 'sv-tab-kisi sv-txt-acc' }, kisi), svgEl('text', { x: 74, y: 32, class: 'sv-tab-hucre-k' }, f), svgEl('text', { x: 324, y: 32, 'text-anchor': 'end', class: 'sv-tab-ek sv-txt-ok' }, ek));
        refs.sagG.append(g);
      });
      refs.uyariG = svgEl('g', { transform: 'translate(400 374)', opacity: 0 });
      refs.uyariG.append(
        svgEl('rect', { x: -358, y: -36, width: 716, height: 72, rx: 16, class: 'sv-kart-rect' }),
        svgEl('text', { x: -240, y: 7, 'text-anchor': 'middle', class: 'sv-etiket sv-etiket-bad' }, 'SAKIN DEME:'),
        svgEl('text', { x: -95, y: 10, 'text-anchor': 'middle', class: 'sv-kelime sv-txt-bad' }, 'er wollt'),
        svgEl('text', { x: 55, y: 8, 'text-anchor': 'middle', class: 'sv-etiket sv-etiket-ok' }, '→ DOĞRUSU:'),
        svgEl('text', { x: 205, y: 10, 'text-anchor': 'middle', class: 'sv-kelime sv-txt-ok' }, 'er will'),
      );
      refs.carpi1 = svgEl('line', { x1: -158, y1: -12, x2: -32, y2: 20, class: 'sv-carpi', 'stroke-dasharray': '140', 'stroke-dashoffset': '140' });
      refs.carpi2 = svgEl('line', { x1: -32, y1: -12, x2: -158, y2: 20, class: 'sv-carpi', 'stroke-dasharray': '140', 'stroke-dashoffset': '140' });
      refs.tik = svgEl('path', { d: 'M 268 0 L 280 14 L 302 -12', fill: 'none', class: 'sv-tik', 'stroke-dasharray': '60', 'stroke-dashoffset': '60' });
      refs.uyariG.append(refs.carpi1, refs.carpi2, refs.tik);
      svg.append(refs.baslik, refs.solG, refs.sagG, refs.uyariG);
      return refs;
    }

    refs.baslik = svgEl('text', { x: 400, y: 46, 'text-anchor': 'middle', class: 'sv-baslik' }, 'Soruda Modal 1. Sıraya · Ayrılabilir Fiil Sonda Birleşir!');
    refs.soruCerceve = svgEl('path', { d: 'M 155 276 L 155 296 Q 155 306 165 306 L 560 306 Q 570 306 570 296 L 570 276', fill: 'none', class: 'sv-cerceve-yol', 'stroke-dasharray': '490', 'stroke-dashoffset': '490' });
    refs.kWillst = kelimeKutuYap('willst', 152, 'Willst', '1 · Modal başa', 'warn');
    refs.kDu = kelimeKutuYap('du', 110, 'Du', '1 · Özne', 'notr');
    refs.kKomm = kelimeKutuYap('komm', 166, 'kommst', '2 · Ayrılan fiil', 'acc');
    refs.kMit = kelimeKutuYap('mit', 110, 'mit.', 'SON · Ön-ek', 'acc');
    refs.kBirlesik = kelimeKutuYap('mitkommen', 246, 'mitkommen?', 'SON · Bitişik Mastar', 'ok');
    seslenebilirYap(refs.kBirlesik.g, 'Willst du mitkommen?');
    refs.parlama = svgEl('rect', { x: -131, y: -44, width: 262, height: 88, rx: 18, class: 'sv-parlama-ok', opacity: 0 });
    refs.kBirlesik.g.insertBefore(refs.parlama, refs.kBirlesik.rect);
    refs.ozetG = svgEl('g', { transform: 'translate(400 368)', opacity: 0 });
    refs.ozetG.append(
      svgEl('rect', { x: -348, y: -28, width: 696, height: 56, rx: 14, class: 'sv-banner sv-acc' }),
      svgEl('text', { x: 0, y: 6, 'text-anchor': 'middle', class: 'sv-banner-txt sv-txt-acc' }, 'Özet: Çekimli modal 1./2. sırada · Asıl fiil mastar olarak EN SONDA!'),
    );
    svg.append(refs.baslik, refs.soruCerceve, refs.kDu.g, refs.kKomm.g, refs.kMit.g, refs.kWillst.g, refs.kBirlesik.g, refs.ozetG);
    return refs;
  }

  function svgSahneGuncelle(refs, zamanMs) {
    const t = Math.max(0, Number(zamanMs) || 0);
    const id = refs.sahneId;

    if (id === 'kopru') {
      const girisP = easeOutCubic(lerp01(t, 300, 1200));
      const bolunmeP = easeInOutCubic(lerp01(t, 7600, 9400));
      const inisP = easeInOutCubic(lerp01(t, 9200, 14200));
      const yerlesP = easeOutCubic(lerp01(t, 8800, 10800));
      refs.trKutu1.g.setAttribute('opacity', clamp(girisP * (1 - inisP * 0.4), 0, 1).toFixed(2));
      refs.bolmeCizgi.setAttribute('stroke-dashoffset', (96 * (1 - clamp(bolunmeP * 2, 0, 1))).toFixed(1));
      if (inisP < 0.08) {
        refs.birlesikG.setAttribute('opacity', clamp(girisP, 0, 1).toFixed(2));
        refs.parcaSol.g.setAttribute('opacity', '0');
        refs.parcaSag.g.setAttribute('opacity', '0');
      } else {
        refs.birlesikG.setAttribute('opacity', (1 - lerp01(inisP, 0.08, 0.25)).toFixed(2));
        const ayrisOp = lerp01(inisP, 0.08, 0.25) * (1 - lerp01(inisP, 0.72, 0.95));
        refs.parcaSol.g.setAttribute('opacity', ayrisOp.toFixed(2));
        refs.parcaSag.g.setAttribute('opacity', ayrisOp.toFixed(2));
        const solY = lerp(118, 294, inisP) - Math.sin(inisP * Math.PI) * 58;
        const sagY = lerp(142, 294, inisP) + Math.sin(inisP * Math.PI) * 28;
        refs.parcaSol.g.setAttribute('transform', `translate(${lerp(405, 646, inisP).toFixed(1)} ${solY.toFixed(1)})`);
        refs.parcaSag.g.setAttribute('transform', `translate(${lerp(565, 268, inisP).toFixed(1)} ${sagY.toFixed(1)})`);
      }
      refs.yuvG.setAttribute('opacity', yerlesP.toFixed(2));
      refs.deIch.g.setAttribute('opacity', yerlesP.toFixed(2));
      refs.deIch.g.setAttribute('transform', `translate(115 ${lerp(314, 294, yerlesP).toFixed(1)})`);
      refs.deDeutsch.g.setAttribute('opacity', yerlesP.toFixed(2));
      refs.deDeutsch.g.setAttribute('transform', `translate(446 ${lerp(314, 294, yerlesP).toFixed(1)})`);
      const sonOp = easeOutBack(lerp01(t, 12800, 14600));
      refs.deModal.g.setAttribute('opacity', clamp(sonOp, 0, 1).toFixed(2));
      refs.deModal.g.setAttribute('transform', `translate(268 294) scale(${(0.86 + 0.14 * sonOp).toFixed(3)})`);
      refs.deMastar.g.setAttribute('opacity', clamp(sonOp, 0, 1).toFixed(2));
      refs.deMastar.g.setAttribute('transform', `translate(646 294) scale(${(0.86 + 0.14 * sonOp).toFixed(3)})`);
      refs.altNot.setAttribute('opacity', easeOutCubic(lerp01(t, 14800, 16000)).toFixed(2));
      return;
    }

    if (id === 'hata_ucus') {
      const titreme = t >= 19800 && t <= 23200 ? Math.sin(t * 0.045) * 3.5 : 0;
      const ucusT = easeInOutCubic(lerp01(t, 25400, 29400));
      const kaymaT = easeInOutCubic(lerp01(t, 25700, 28600));
      const duzeldi = ucusT >= 0.85;
      refs.k1.g.setAttribute('transform', 'translate(115 232)');
      refs.kModal.g.setAttribute('transform', 'translate(268 232)');
      refs.kDeutsch.g.setAttribute('transform', `translate(${lerp(646, 454, kaymaT).toFixed(1)} 232)`);
      const ax = cubicBezierPoint(454, 500, 600, 646, ucusT) + titreme;
      const ay = cubicBezierPoint(232, 118, 118, 232, ucusT);
      const rot = ucusT > 0 && ucusT < 1 ? Math.sin(ucusT * Math.PI) * 6 : 0;
      const sc = 1 + 0.06 * Math.sin(ucusT * Math.PI);
      refs.kAsil.g.setAttribute('transform', `translate(${ax.toFixed(1)} ${ay.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${sc.toFixed(3)})`);
      refs.kAsil.txt.textContent = duzeldi ? 'sprechen.' : 'sprechen';
      refs.kAsil.lbl.textContent = duzeldi ? 'SON · MASTAR' : (ucusT > 0.02 ? 'Sona uçuyor…' : '✗ Burada kalamaz!');
      kutuTipAyarla(refs.kAsil, duzeldi ? 'ok' : (ucusT > 0.02 ? 'acc' : 'bad'));
      refs.durumRect.setAttribute('class', `sv-banner ${duzeldi ? 'sv-ok' : 'sv-bad'}`);
      refs.durumTxt.setAttribute('class', `sv-banner-txt ${duzeldi ? 'sv-txt-ok' : 'sv-txt-bad'}`);
      refs.durumTxt.textContent = duzeldi ? '✓ DOĞRU: Ich kann Deutsch sprechen.' : '✗ YANLIŞ: Ich kann sprechen Deutsch.';
      const izP = clamp(ucusT * 1.15, 0, 1);
      refs.ucusYolu.setAttribute('stroke-dashoffset', (360 * (1 - izP)).toFixed(1));
      refs.ucusYolu.setAttribute('opacity', (ucusT > 0.02 ? lerp(0.95, 0.35, lerp01(t, 29400, 32000)) : 0).toFixed(2));
      if (ucusT > 0.04 && ucusT < 0.96) {
        refs.ucusOk.setAttribute('opacity', '0.9');
        refs.ucusOk.setAttribute('transform', `translate(${ax.toFixed(1)} ${(ay - 44).toFixed(1)})`);
      } else refs.ucusOk.setAttribute('opacity', '0');
      if (t >= 31200 && t < 31650) refs.k1.g.setAttribute('transform', 'translate(115 224) scale(1.07)');
      else if (t >= 31650 && t < 32100) refs.kModal.g.setAttribute('transform', 'translate(268 224) scale(1.08)');
      else if (t >= 32100 && t < 32600) refs.kDeutsch.g.setAttribute('transform', 'translate(454 224) scale(1.07)');
      else if (t >= 32600 && t < 33500) refs.kAsil.g.setAttribute('transform', 'translate(646 224) scale(1.08)');
      const parP = easeOutCubic(lerp01(t, 29200, 31200));
      refs.parantezG.setAttribute('opacity', (parP > 0 ? 1 : 0).toString());
      refs.parantezYol.setAttribute('stroke-dashoffset', (460 * (1 - parP)).toFixed(1));
      refs.parantezEtiket.setAttribute('opacity', easeOutCubic(lerp01(t, 30000, 31200)).toFixed(2));
      return;
    }

    if (id === 'tuzak_tahmin') {
      const mVurgu = t >= 36500 && t <= 40500;
      const dVurgu = t >= 40500 && t <= 45300;
      refs.kartSol.setAttribute('transform', `translate(215 112) scale(${mVurgu ? '1.03' : '1'})`);
      refs.kartSag.setAttribute('transform', `translate(585 112) scale(${dVurgu ? '1.03' : '1'})`);
      refs.soruPanel.setAttribute('opacity', easeOutCubic(lerp01(t, 45537, 46600)).toFixed(2));
      if (t < 45537 && refs.kullaniciSecim) refs.kullaniciSecim = null;
      const aciklandi = t >= 55156 || Boolean(refs.kullaniciSecim);
      const sayacOp = (t >= 52600 && !aciklandi) ? lerp01(t, 52600, 53500) : 0;
      refs.sayacG.setAttribute('opacity', sayacOp.toFixed(2));
      const dusunT = lerp01(t, 53606, 55156);
      refs.sayacDolgu.setAttribute('width', (480 * (1 - dusunT)).toFixed(1));
      refs.sayacLbl.textContent = refs.tahminDuraklatildi ? 'DURAKLATILDI · DOĞRUYU SEÇ' : 'HANGİSİ DOĞRU? (DOKUN)';

      if (!aciklandi) {
        refs.secARect.setAttribute('class', 'sv-kutu sv-notr');
        refs.secBRect.setAttribute('class', 'sv-kutu sv-notr');
        refs.secA.setAttribute('opacity', '1');
        refs.cevapBant.setAttribute('opacity', '0');
        refs.muhur.setAttribute('opacity', '0');
      } else {
        refs.secARect.setAttribute('class', 'sv-kutu sv-bad');
        refs.secA.setAttribute('opacity', '0.55');
        refs.secBRect.setAttribute('class', 'sv-kutu sv-ok');
        const cvOp = refs.kullaniciSecim ? 1 : easeOutCubic(lerp01(t, 55156, 56000));
        refs.cevapBant.setAttribute('opacity', cvOp.toFixed(2));
        const mOp = refs.kullaniciSecim ? 1 : easeOutBack(lerp01(t, 56400, 57400));
        refs.muhur.setAttribute('opacity', clamp(mOp, 0, 1).toFixed(2));
        refs.muhur.setAttribute('transform', `translate(668 258) rotate(-7) scale(${lerp(1.4, 1, clamp(mOp, 0, 1)).toFixed(3)})`);
      }
      return;
    }

    if (id === 'ayakkabi') {
      refs.ayakkabiCizme.setAttribute('stroke-dashoffset', (1240 * (1 - easeOutCubic(lerp01(t, 68200, 71800)))).toFixed(1));
      refs.uyariG.setAttribute('opacity', easeOutCubic(lerp01(t, 80400, 81300)).toFixed(2));
      refs.carpi1.setAttribute('stroke-dashoffset', (140 * (1 - easeOutCubic(lerp01(t, 81200, 81700)))).toFixed(1));
      refs.carpi2.setAttribute('stroke-dashoffset', (140 * (1 - easeOutCubic(lerp01(t, 81650, 82150)))).toFixed(1));
      refs.tik.setAttribute('stroke-dashoffset', (60 * (1 - easeOutCubic(lerp01(t, 82500, 83200)))).toFixed(1));
      refs.sagRect.setAttribute('class', `sv-kart-rect ${t >= 83800 ? 'sv-kart-ok' : ''}`);
      return;
    }

    const modalP = easeOutBack(lerp01(t, 90200, 92200));
    const itmeP = easeInOutCubic(lerp01(t, 90500, 92400));
    const birlesP = easeInOutCubic(lerp01(t, 93800, 97400));
    const birlesti = birlesP >= 0.88;
    refs.kWillst.g.setAttribute('opacity', clamp(modalP, 0, 1).toFixed(2));
    refs.kWillst.g.setAttribute('transform', `translate(155 ${lerp(84, 200, modalP).toFixed(1)}) scale(${(0.85 + 0.15 * modalP).toFixed(3)})`);
    refs.kDu.g.setAttribute('transform', `translate(${lerp(195, 312, itmeP).toFixed(1)} 200)`);
    refs.kDu.txt.textContent = itmeP > 0.5 ? 'du' : 'Du';
    refs.kDu.lbl.textContent = itmeP > 0.5 ? '2 · Özne' : '1 · Özne';
    if (!birlesti) {
      refs.kKomm.g.setAttribute('opacity', (1 - lerp01(birlesP, 0.72, 0.9)).toFixed(2));
      refs.kMit.g.setAttribute('opacity', (1 - lerp01(birlesP, 0.72, 0.9)).toFixed(2));
      refs.kKomm.g.setAttribute('transform', `translate(${lerp(395, 590, birlesP).toFixed(1)} 200)`);
      refs.kKomm.txt.textContent = birlesP > 0.45 ? 'kommen' : 'kommst';
      refs.kMit.g.setAttribute('transform', `translate(${lerp(590, 505, birlesP).toFixed(1)} ${(200 - Math.sin(birlesP * Math.PI) * 50).toFixed(1)})`);
      refs.kBirlesik.g.setAttribute('opacity', '0');
    } else {
      refs.kKomm.g.setAttribute('opacity', '0');
      refs.kMit.g.setAttribute('opacity', '0');
      const popP = easeOutBack(lerp01(birlesP, 0.88, 1));
      const karOk = t >= 98600 && t <= 99600 ? 1.07 : 1;
      refs.kBirlesik.g.setAttribute('opacity', '1');
      refs.kBirlesik.g.setAttribute('transform', `translate(570 200) scale(${((0.92 + 0.08 * popP) * karOk).toFixed(3)})`);
      refs.parlama.setAttribute('opacity', (Math.sin(clamp(popP, 0, 1) * Math.PI) * 0.85).toFixed(2));
    }
    if (t >= 97800 && t < 98200) refs.kWillst.g.setAttribute('transform', 'translate(155 192) scale(1.08)');
    else if (t >= 98200 && t < 98600) refs.kDu.g.setAttribute('transform', 'translate(312 192) scale(1.07)');
    refs.soruCerceve.setAttribute('stroke-dashoffset', (490 * (1 - easeOutCubic(lerp01(t, 97600, 99600)))).toFixed(1));
    const ozetP = easeOutCubic(lerp01(t, 100200, 101800));
    refs.ozetG.setAttribute('opacity', ozetP.toFixed(2));
    refs.ozetG.setAttribute('transform', `translate(400 ${lerp(390, 368, ozetP).toFixed(1)})`);
  }

  // ------------------------------------------------------------ Veri-odaklı Kinetik Şablon Motoru v3 (8 Şablon)
  function htmlEl(tag, cls, metin) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (metin !== undefined) el.textContent = metin;
    return el;
  }

  function parcaSpanleriEkle(ebeveyn, parcalar) {
    for (const p of parcalar) {
      const sp = document.createElement('span');
      const siniflar = [];
      if (p.art) siniflar.push('an-art', `art-${p.art}`);
      if (p.rol && p.rol !== 'notr') siniflar.push(`an-r-${p.rol}`);
      if (p.altCizgi) siniflar.push('an-alti');
      if (siniflar.length) sp.className = siniflar.join(' ');
      sp.textContent = p.metin;
      if (p.art || (p.rol && ['acc', 'ok', 'warn'].includes(p.rol))) {
        const aday = String(p.metin || '').trim();
        if (aday && !/[ıİğĞşŞçÇöÜ]/i.test(aday) && aday.length > 1) seslenebilirYap(sp, aday);
      }
      ebeveyn.appendChild(sp);
    }
  }

  function durumSinifiUygula(el, durum, ucusSinifi) {
    if (!el) return;
    const oncedenGizli = el.classList.contains('an-gizli');
    el.classList.remove('an-gizli', 'an-acik', 'an-odak');
    el.classList.add(durum);
    if (ucusSinifi && oncedenGizli && durum !== 'an-gizli') {
      el.classList.remove(ucusSinifi);
      void el.offsetWidth;
      el.classList.add(ucusSinifi);
    }
  }

  const SABLONLAR = {
    kopru: {
      kur(sahne) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-kopru');
        const ust = htmlEl('div', 'an-ust');
        ust.append(htmlEl('span', 'an-ust-bas', v.ustBaslik), htmlEl('span', 'an-ust-et', v.etiket));
        kok.appendChild(ust);

        const trSatir = htmlEl('div', 'an-tr-satir');
        trSatir.appendChild(htmlEl('span', 'an-tr-parca', v.trParca));
        const trFiil = htmlEl('div', 'an-kart an-r-warn an-tr-fiil');
        trFiil.append(htmlEl('span', '', v.trFiil), htmlEl('span', 'an-makas', '✂'));
        trSatir.appendChild(trFiil);
        kok.appendChild(trSatir);

        const yuvaWrap = htmlEl('div', 'an-yuva-wrap');
        const yuvaGrid = htmlEl('div', 'an-yuva-grid');
        const slotEls = v.slotlar.map(s => {
          const kart = htmlEl('div', `an-kart an-r-${s.rol} an-slot an-gizli`);
          kart.append(htmlEl('div', 'an-slot-ana', s.metin), htmlEl('div', 'an-slot-alt', s.alt));
          seslenebilirYap(kart, String(s.metin || '').replace(/…$/, ''));
          yuvaGrid.appendChild(kart);
          return kart;
        });
        yuvaWrap.appendChild(yuvaGrid);

        const yaySvg = svgEl('svg', { viewBox: '0 0 400 36', class: 'an-yay-svg', 'aria-hidden': 'true' });
        const yayPath = svgEl('path', { d: 'M 150 2 L 150 20 L 350 20 L 350 2', fill: 'none', class: 'an-yay-yol', 'stroke-dasharray': '260', 'stroke-dashoffset': '260' });
        const yayLbl = svgEl('text', { x: 250, y: 34, 'text-anchor': 'middle', class: 'an-yay-lbl', opacity: '0' }, v.parantezBaslik);
        yaySvg.append(yayPath, yayLbl);
        const yayMobil = htmlEl('div', 'an-yay-mobil an-gizli', `🔗 ${v.parantezBaslik}`);
        if (sahne.ornekDe) seslenebilirYap(yayMobil, sahne.ornekDe);
        yuvaWrap.append(yaySvg, yayMobil);
        kok.appendChild(yuvaWrap);

        return { kok, refs: { trFiil, slotEls, yayPath, yayLbl, yayMobil } };
      },
      guncelle(aktif, ms) {
        const v = aktif.sahne.veri;
        const { trFiil, slotEls, yayPath, yayLbl, yayMobil } = aktif.refs;
        const ilkSlotMs = v.slotlar[0]?.gosterMs ?? ms;
        const bolundu = ms >= ilkSlotMs;
        durumSinifiUygula(trFiil, bolundu ? 'an-acik' : 'an-odak');
        trFiil.classList.toggle('an-bolundu', bolundu);

        v.slotlar.forEach((s, i) => {
          if (ms < s.gosterMs) durumSinifiUygula(slotEls[i], 'an-gizli');
          else if (s.odakBitMs && ms < s.odakBitMs) durumSinifiUygula(slotEls[i], 'an-odak', 'an-ucus-gir');
          else durumSinifiUygula(slotEls[i], 'an-acik', 'an-ucus-gir');
        });

        const arcP = easeOutCubic(lerp01(ms, v.parantezBasMs, v.parantezBitMs));
        yayPath.setAttribute('stroke-dashoffset', (260 * (1 - arcP)).toFixed(1));
        yayLbl.setAttribute('opacity', arcP > 0.65 ? '1' : '0');
        durumSinifiUygula(yayMobil, arcP > 0.4 ? 'an-acik' : 'an-gizli');
      },
    },

    formul_sandvic: {
      kur(sahne) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-sandvic');
        const ust = htmlEl('div', 'an-ust');
        ust.append(htmlEl('span', 'an-ust-bas', v.ustBaslik), htmlEl('span', 'an-ust-et an-txt-warn', v.etiket));
        kok.appendChild(ust);

        const formul = htmlEl('div', 'an-formul-satir');
        const parcaEls = v.parcalar.map((p, idx) => {
          if (idx > 0) formul.appendChild(htmlEl('span', 'an-op', '+'));
          const kart = htmlEl('div', `an-kart an-r-${p.rol} an-parca an-gizli`);
          kart.append(htmlEl('div', 'an-parca-ana', p.metin), htmlEl('div', 'an-slot-alt', p.alt));
          formul.appendChild(kart);
          return kart;
        });
        formul.appendChild(htmlEl('span', 'an-op', '→'));
        const sonucEl = htmlEl('div', 'an-kart an-r-ok an-parca an-gizli');
        sonucEl.append(htmlEl('div', 'an-parca-ana', v.sonuc.metin), htmlEl('div', 'an-slot-alt', v.sonuc.alt));
        seslenebilirYap(sonucEl, v.sonuc.metin);
        formul.appendChild(sonucEl);
        kok.appendChild(formul);

        const ornekSatir = htmlEl('div', 'an-ornek-satir');
        const ornekEls = v.ornekler.map(o => {
          const chip = htmlEl('span', 'an-chip an-gizli');
          chip.append(document.createTextNode(o.on), htmlEl('b', 'an-r-ok', o.vurgulu));
          seslenebilirYap(chip, `${String(o.on || '').replace(/^[^:→]*[:→]\s*/, '')}${o.vurgulu}`);
          ornekSatir.appendChild(chip);
          return chip;
        });
        kok.appendChild(ornekSatir);

        const istisnaEl = htmlEl('div', 'an-kart an-r-warn an-istisna an-gizli');
        const istSol = htmlEl('div', 'an-istisna-sol');
        istSol.append(htmlEl('b', 'an-r-warn', v.istisna.kural), document.createTextNode(v.istisna.aciklama));
        const istSag = htmlEl('div', 'an-istisna-sag an-r-ok', v.istisna.ornekler);
        seslenebilirYap(istSag, String(v.istisna.ornekler || '').replace(/·/g, ','));
        istisnaEl.append(istSol, istSag);
        kok.appendChild(istisnaEl);

        return { kok, refs: { parcaEls, sonucEl, ornekEls, istisnaEl } };
      },
      guncelle(aktif, ms) {
        const v = aktif.sahne.veri;
        const { parcaEls, sonucEl, ornekEls, istisnaEl } = aktif.refs;
        v.parcalar.forEach((p, i) => durumSinifiUygula(parcaEls[i], ms >= p.gosterMs ? 'an-acik' : 'an-gizli', 'an-ucus-gir'));
        durumSinifiUygula(sonucEl, ms >= v.sonuc.gosterMs ? 'an-odak' : 'an-gizli', 'an-kilit-parla');
        v.ornekler.forEach((o, i) => durumSinifiUygula(ornekEls[i], ms >= o.gosterMs ? 'an-acik' : 'an-gizli', 'an-ucus-gir'));
        durumSinifiUygula(istisnaEl, ms >= v.istisna.gosterMs ? 'an-odak' : 'an-gizli', 'an-ucus-gir');
      },
    },

    tuzak_tahmin: {
      kur(sahne, onSecim, onPas) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-tuzak');

        const kartGrid = htmlEl('div', 'an-iki-grid');
        const kuralKartEls = v.kartlar.map(k => {
          const kart = htmlEl('div', `an-kart an-r-${k.rol} an-kural-kart an-gizli`);
          kart.appendChild(htmlEl('div', `an-kural-bas an-r-${k.rol}`, k.baslik));
          const ornek = htmlEl('div', 'an-kural-orn');
          if (Array.isArray(k.parcalar)) parcaSpanleriEkle(ornek, k.parcalar);
          else {
            ornek.append(document.createTextNode(k.on), htmlEl('b', '', k.vurgulu));
            seslenebilirYap(ornek, k.vurgulu);
          }
          kart.appendChild(ornek);
          kartGrid.appendChild(kart);
          return kart;
        });
        kok.appendChild(kartGrid);

        const tahminKutu = htmlEl('div', 'an-kart an-r-notr an-tahmin-kutu an-gizli');
        const tUst = htmlEl('div', 'an-ust');
        const tSoru = htmlEl('span', 'an-ust-bas', v.soru.baslik);
        const tDurum = htmlEl('span', 'an-ust-et an-r-warn', 'Düşün…');
        tUst.append(tSoru, tDurum);
        tahminKutu.appendChild(tUst);

        const secenekGrid = htmlEl('div', 'an-iki-grid');
        const secenekBtnler = {};
        v.soru.secenekler.forEach(s => {
          const btn = htmlEl('button', 'an-secenek-btn', s.metin);
          btn.type = 'button';
          btn.dataset.anSecenek = s.id;
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            onSecim?.(s.id);
          });
          secenekBtnler[s.id] = btn;
          secenekGrid.appendChild(btn);
        });
        tahminKutu.appendChild(secenekGrid);

        const sayacSar = htmlEl('div', 'an-sayac-sar');
        const sayacDolgu = htmlEl('div', 'an-sayac-dolgu');
        sayacSar.appendChild(sayacDolgu);
        tahminKutu.appendChild(sayacSar);

        const altSatir = htmlEl('div', 'an-tahmin-alt');
        const geriBildirim = htmlEl('div', 'an-tahmin-gb', v.soru.bekleAlt);
        const pasBtn = htmlEl('button', 'btn small an-pas-btn', 'Cevabı göster →');
        pasBtn.type = 'button';
        pasBtn.dataset.anPas = '1';
        pasBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          onPas?.();
        });
        altSatir.append(geriBildirim, pasBtn);
        tahminKutu.appendChild(altSatir);
        kok.appendChild(tahminKutu);

        return { kok, refs: { kuralKartEls, tahminKutu, tDurum, secenekBtnler, sayacDolgu, geriBildirim, pasBtn } };
      },
      guncelle(aktif, ms) {
        const v = aktif.sahne.veri;
        const q = v.soru;
        const { kuralKartEls, tahminKutu, tDurum, secenekBtnler, sayacDolgu, geriBildirim, pasBtn } = aktif.refs;

        v.kartlar.forEach((k, i) => durumSinifiUygula(kuralKartEls[i], ms >= k.gosterMs ? 'an-acik' : 'an-gizli', 'an-ucus-gir'));
        durumSinifiUygula(tahminKutu, ms >= q.soruBasMs ? 'an-acik' : 'an-gizli', 'an-ucus-gir');

        if (ms < q.soruBasMs && (aktif.kullaniciSecim || aktif.tahminGecildi)) {
          aktif.kullaniciSecim = null;
          aktif.tahminGecildi = false;
        }

        const cd = clamp((ms - q.geriSayimBasMs) / Math.max(1, q.geriSayimBitMs - q.geriSayimBasMs), 0, 1);
        const kilitli = ms >= q.cevapBasMs || Boolean(aktif.tahminGecildi);
        const durakli = Boolean(aktif.tahminDuraklatildi) && !aktif.kullaniciSecim && !kilitli;
        sayacDolgu.style.width = `${aktif.kullaniciSecim || kilitli ? 0 : (durakli ? 100 : Math.round((1 - cd) * 100))}%`;

        for (const s of q.secenekler) {
          const btn = secenekBtnler[s.id];
          btn.classList.remove('an-r-ok', 'an-r-bad');
          btn.textContent = s.metin;
        }

        if (aktif.kullaniciSecim === q.dogruId) {
          const dog = secenekBtnler[q.dogruId];
          dog.classList.add('an-r-ok');
          dog.textContent = `✓ ${q.secenekler.find(s => s.id === q.dogruId).metin}`;
          tDurum.className = 'an-ust-et an-r-ok';
          tDurum.textContent = q.dogruDurum;
          geriBildirim.className = 'an-tahmin-gb an-r-ok';
          geriBildirim.textContent = q.dogruMesaj;
          if (pasBtn) pasBtn.hidden = true;
        } else if (aktif.kullaniciSecim) {
          const sec = secenekBtnler[aktif.kullaniciSecim];
          const dog = secenekBtnler[q.dogruId];
          const secMetin = q.secenekler.find(s => s.id === aktif.kullaniciSecim)?.metin || '';
          const dogMetin = q.secenekler.find(s => s.id === q.dogruId)?.metin || '';
          if (sec) { sec.classList.add('an-r-bad'); sec.textContent = `✗ ${secMetin}`; }
          if (dog) { dog.classList.add('an-r-ok'); dog.textContent = `✓ ${dogMetin}`; }
          tDurum.className = 'an-ust-et an-r-bad';
          tDurum.textContent = q.yanlisDurum;
          geriBildirim.className = 'an-tahmin-gb an-r-bad';
          geriBildirim.textContent = q.yanlisMesaj;
          if (pasBtn) pasBtn.hidden = true;
        } else if (kilitli) {
          for (const s of q.secenekler) {
            const btn = secenekBtnler[s.id];
            if (s.id === q.dogruId) { btn.classList.add('an-r-ok'); btn.textContent = `✓ ${s.metin}`; }
            else { btn.classList.add('an-r-bad'); btn.textContent = `✗ ${s.metin}`; }
          }
          tDurum.className = 'an-ust-et an-r-ok';
          tDurum.textContent = q.kilitDurum;
          geriBildirim.className = 'an-tahmin-gb an-r-ok';
          geriBildirim.textContent = q.kilitMesaj;
          if (pasBtn) pasBtn.hidden = true;
        } else {
          tDurum.className = `an-ust-et an-r-warn${durakli ? ' an-tahmin-durak' : ''}`;
          tDurum.textContent = durakli ? 'Duraklatıldı · Cevabını seç' : 'Düşün…';
          geriBildirim.className = 'an-tahmin-gb';
          geriBildirim.textContent = q.bekleAlt;
          if (pasBtn) pasBtn.hidden = false;
        }
      },
    },

    araya_sikis: {
      kur(sahne) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-sikis');
        const ust = htmlEl('div', 'an-ust');
        const ustBas = htmlEl('span', 'an-ust-bas');
        ustBas.append(document.createTextNode(v.ustBaslik), htmlEl('span', 'an-r-acc', v.ustOnEk), document.createTextNode(v.ustGovde));
        ust.append(ustBas, htmlEl('span', 'an-ust-et an-r-warn', v.etiket));
        kok.appendChild(ust);

        const blokSatir = htmlEl('div', 'an-formul-satir an-sikis-satir an-bitisik');
        const onEl = htmlEl('div', 'an-kart an-r-acc an-parca');
        onEl.append(htmlEl('div', 'an-parca-ana', v.onEk.metin), htmlEl('div', 'an-slot-alt', v.onEk.alt));
        const ortaEl = htmlEl('div', 'an-kart an-r-warn an-parca an-gizli');
        ortaEl.append(htmlEl('div', 'an-parca-ana', v.ortaEk.metin), htmlEl('div', 'an-slot-alt', v.ortaEk.alt));
        const govdeEl = htmlEl('div', 'an-kart an-r-ok an-parca');
        govdeEl.append(htmlEl('div', 'an-parca-ana', v.govdeEk.metin), htmlEl('div', 'an-slot-alt', v.govdeEk.alt));
        blokSatir.append(onEl, ortaEl, govdeEl);
        kok.appendChild(blokSatir);

        const ornekSatir = htmlEl('div', 'an-ornek-satir an-gizli');
        const sonucChip = htmlEl('span', 'an-kart an-r-ok an-sonuc-chip', v.sonuc);
        seslenebilirYap(sonucChip, v.sonuc);
        ornekSatir.appendChild(sonucChip);
        v.ornekler.forEach(o => {
          const chip = htmlEl('span', 'an-chip');
          chip.append(document.createTextNode(o.bas), htmlEl('b', 'an-r-warn', o.orta), document.createTextNode(o.son));
          seslenebilirYap(chip, `${o.bas}${o.orta}${o.son}`);
          ornekSatir.appendChild(chip);
        });
        kok.appendChild(ornekSatir);

        const cumleEl = htmlEl('div', 'an-cumle-satir an-gizli');
        parcaSpanleriEkle(cumleEl, v.cumleParcalari);
        seslenebilirYap(cumleEl, v.cumleParcalari.map(p => p.metin).join(''));
        kok.appendChild(cumleEl);

        return { kok, refs: { blokSatir, onEl, ortaEl, govdeEl, ornekSatir, cumleEl } };
      },
      guncelle(aktif, ms) {
        const v = aktif.sahne.veri;
        const { blokSatir, ortaEl, ornekSatir, cumleEl } = aktif.refs;
        const acik = ms >= v.ayrilmaMs;
        blokSatir.classList.toggle('an-bitisik', !acik);
        durumSinifiUygula(ortaEl, acik ? 'an-odak' : 'an-gizli', 'an-dus-gir');
        durumSinifiUygula(ornekSatir, ms >= v.ornekGosterMs ? 'an-acik' : 'an-gizli', 'an-ucus-gir');
        durumSinifiUygula(cumleEl, ms >= v.cumleGosterMs ? 'an-acik' : 'an-gizli', 'an-ucus-gir');
      },
    },

    soru_ozet: {
      kur(sahne) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-ozet');
        const grid = htmlEl('div', 'an-iki-grid');
        const kartEls = v.kartlar.map(k => {
          const kart = htmlEl('div', `an-kart an-r-${k.rol} an-ozet-kart an-gizli`);
          kart.appendChild(htmlEl('div', `an-kural-bas an-r-${k.rol}`, k.baslik));
          const metin = htmlEl('div', 'an-ozet-cumle');
          parcaSpanleriEkle(metin, k.parcalar);
          kart.appendChild(metin);
          grid.appendChild(kart);
          return kart;
        });
        kok.appendChild(grid);

        const ozetKart = htmlEl('div', 'an-kart an-r-ok an-altin-ozet an-gizli');
        ozetKart.appendChild(htmlEl('div', 'an-kural-bas an-r-ok', v.ozetBaslik));
        const ozetMetin = htmlEl('div', 'an-ozet-cumle');
        parcaSpanleriEkle(ozetMetin, v.ozetParcalar);
        ozetKart.appendChild(ozetMetin);
        kok.appendChild(ozetKart);
        return { kok, refs: { kartEls, ozetKart } };
      },
      guncelle(aktif, ms) {
        const v = aktif.sahne.veri;
        const { kartEls, ozetKart } = aktif.refs;
        v.kartlar.forEach((k, i) => durumSinifiUygula(kartEls[i], ms >= k.gosterMs ? 'an-acik' : 'an-gizli', 'an-ucus-gir'));
        durumSinifiUygula(ozetKart, ms >= v.ozetGosterMs ? 'an-odak' : 'an-gizli', 'an-kilit-parla');
      },
    },

    tablo_vurgu: {
      kur(sahne) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-tablo-sahne');
        const ust = htmlEl('div', 'an-ust');
        ust.append(htmlEl('span', 'an-ust-bas', v.ustBaslik), htmlEl('span', 'an-ust-et', v.etiket));
        kok.appendChild(ust);

        const tablo = htmlEl('div', 'an-tablo');
        const cols = (v.sutunlar && v.sutunlar.length) || 3;
        tablo.style.setProperty('--an-cols', String(cols));
        const basSatir = htmlEl('div', 'an-tablo-satir an-tablo-bas');
        (v.sutunlar || []).forEach(s => basSatir.appendChild(htmlEl('div', 'an-tablo-h', s)));
        tablo.appendChild(basSatir);

        const satirEls = (v.satirlar || []).map(sat => {
          const rolSinif = sat.rol && sat.rol !== 'notr' ? ` an-tr-${sat.rol}` : '';
          const row = htmlEl('div', `an-tablo-satir an-tablo-veri${rolSinif} an-gizli`);
          const hucreler = sat.hucreler || [];
          hucreler.forEach((h, hIdx) => {
            const hucre = htmlEl('div', 'an-tablo-h');
            let hamMetin = '';
            if (typeof h === 'string') {
              hucre.textContent = h;
              hamMetin = h;
            } else if (h && Array.isArray(h.parcalar)) {
              parcaSpanleriEkle(hucre, h.parcalar);
              hamMetin = h.parcalar.map(p => p.metin).join('');
            } else if (h && typeof h === 'object') {
              parcaSpanleriEkle(hucre, [h]);
              hamMetin = h.metin || '';
            }
            if (hIdx === hucreler.length - 1 && hamMetin && !/[ıİğĞşŞçÇ]/.test(hamMetin) && !hamMetin.startsWith('—')) {
              const temiz = hamMetin.split('·')[0].replace(/\([^)]*\)/g, '').trim();
              if (temiz.length >= 3) seslenebilirYap(hucre, temiz);
            }
            row.appendChild(hucre);
          });
          tablo.appendChild(row);
          return row;
        });
        kok.appendChild(tablo);

        let altNotEl = null;
        if (v.altNot) {
          const rol = v.altNot.rol || 'warn';
          altNotEl = htmlEl('div', `an-kart an-r-${rol} an-tablo-not an-gizli`);
          if (Array.isArray(v.altNot.parcalar)) parcaSpanleriEkle(altNotEl, v.altNot.parcalar);
          else if (v.altNot.metin) altNotEl.textContent = v.altNot.metin;
          kok.appendChild(altNotEl);
        }
        return { kok, refs: { satirEls, altNotEl } };
      },
      guncelle(aktif, ms) {
        const v = aktif.sahne.veri;
        const { satirEls, altNotEl } = aktif.refs;
        let herhangiOdak = false;
        const durumlar = (v.satirlar || []).map(sat => {
          if (ms < sat.gosterMs) return 'an-gizli';
          if (sat.odakBasMs !== undefined && ms >= sat.odakBasMs && (sat.odakBitMs === undefined || ms < sat.odakBitMs)) {
            herhangiOdak = true;
            return 'an-odak';
          }
          return 'an-acik';
        });
        durumlar.forEach((d, i) => {
          durumSinifiUygula(satirEls[i], d, 'an-ucus-gir');
          satirEls[i].classList.toggle('an-pasif-satir', herhangiOdak && d === 'an-acik');
        });
        if (altNotEl && v.altNot) {
          durumSinifiUygula(altNotEl, ms >= v.altNot.gosterMs ? 'an-odak' : 'an-gizli', 'an-ucus-gir');
        }
      },
    },

    // FLIP ile öğeleri zaman çizelgesi boyunca fiziksel olarak uçuran dönüşüm şablonu
    donusum: {
      kur(sahne) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-donusum');
        const ust = htmlEl('div', 'an-ust');
        const bas = htmlEl('span', 'an-ust-bas', v.ustBaslik || '');
        const et = htmlEl('span', 'an-ust-et an-r-acc', '');
        ust.append(bas, et);
        kok.appendChild(ust);
        const ray = htmlEl('div', 'an-flip-ray');
        const notEl = htmlEl('div', 'an-kart an-r-notr an-tablo-not', '');
        kok.append(ray, notEl);
        const kartMap = new Map();
        const ilkDurum = (v.durumlar || [])[0];
        if (ilkDurum) {
          ilkDurum.parcalar.forEach(p => {
            const k = htmlEl('div', `an-kart an-r-${p.rol || 'notr'} an-slot`);
            k.dataset.flipId = p.id;
            k.append(htmlEl('div', 'an-slot-ana', p.metin), htmlEl('div', 'an-slot-alt', p.alt || ''));
            seslenebilirYap(k, p.metin);
            kartMap.set(p.id, k);
            ray.appendChild(k);
          });
        }
        return { kok, refs: { et, ray, notEl, kartMap, sonDurumIdx: -1 } };
      },
      guncelle(aktif, ms) {
        const durumlar = aktif.sahne.veri.durumlar || [];
        if (!durumlar.length) return;
        let idx = 0;
        for (let i = 0; i < durumlar.length; i++) {
          if (ms >= (durumlar[i].ms ?? 0)) idx = i;
        }
        const { et, ray, notEl, kartMap, sonDurumIdx } = aktif.refs;
        if (idx === sonDurumIdx) return;
        aktif.refs.sonDurumIdx = idx;
        const d = durumlar[idx];
        et.textContent = d.etiket || '';
        notEl.textContent = d.aciklama || '';
        flipUygula([...kartMap.values()], () => {
          const aktifIdler = new Set();
          d.parcalar.forEach(p => {
            aktifIdler.add(p.id);
            let k = kartMap.get(p.id);
            if (!k) {
              k = htmlEl('div', 'an-kart an-slot');
              k.dataset.flipId = p.id;
              k.append(htmlEl('div', 'an-slot-ana'), htmlEl('div', 'an-slot-alt'));
              kartMap.set(p.id, k);
            }
            k.className = `an-kart an-r-${p.rol || 'notr'} an-slot`;
            k.children[0].textContent = p.metin;
            k.children[1].textContent = p.alt || '';
            seslenebilirYap(k, p.metin);
            ray.appendChild(k);
          });
          for (const [id, el] of kartMap.entries()) {
            if (!aktifIdler.has(id)) el.remove();
          }
        });
      },
    },

    // Yatay zaman çizgisi şablonu (Perfekt / Plusquamperfekt / Futur II için)
    zaman_cizgisi: {
      kur(sahne) {
        const v = sahne.veri;
        const kok = htmlEl('div', 'an-sahne an-zaman');
        const ust = htmlEl('div', 'an-ust');
        ust.append(htmlEl('span', 'an-ust-bas', v.ustBaslik || ''), htmlEl('span', 'an-ust-et', v.etiket || ''));
        kok.appendChild(ust);

        const cizgiSar = htmlEl('div', 'an-zaman-sar');
        const cizgiYol = htmlEl('div', 'an-zaman-yol');
        cizgiSar.appendChild(cizgiYol);
        const noktaEls = (v.noktalar || []).map(n => {
          const kutu = htmlEl('div', `an-kart an-r-${n.rol || 'acc'} an-zaman-nokta an-gizli`);
          kutu.style.left = `${clamp(n.konumYuzde ?? 50, 8, 92)}%`;
          kutu.append(htmlEl('div', 'an-kural-bas', n.etiket || ''), htmlEl('div', 'an-slot-ana', n.ornekDe || ''));
          seslenebilirYap(kutu, n.ornekDe);
          cizgiSar.appendChild(kutu);
          return kutu;
        });
        kok.appendChild(cizgiSar);
        return { kok, refs: { noktaEls } };
      },
      guncelle(aktif, ms) {
        const noktalar = aktif.sahne.veri.noktalar || [];
        aktif.refs.noktaEls.forEach((el, i) => {
          const n = noktalar[i];
          durumSinifiUygula(el, ms >= (n.gosterMs ?? 0) ? 'an-odak' : 'an-gizli', 'an-ucus-gir');
        });
      },
    },
  };

  function sablonSahneKur(sahne, onSecim, onPas) {
    const sablon = SABLONLAR[sahne?.sablon];
    if (!sablon) return null;
    const kurulan = sablon.kur(sahne, onSecim, onPas);
    return {
      tip: 'sablon',
      sahneId: sahne.id,
      sablon: sahne.sablon,
      sahne,
      kok: kurulan.kok,
      refs: kurulan.refs,
      kullaniciSecim: null,
      tahminDuraklatildi: false,
      tahminGecildi: false,
    };
  }
  function sablonSahneGuncelle(aktif, ms) {
    SABLONLAR[aktif?.sablon]?.guncelle(aktif, ms);
  }

  // ------------------------------------------------------------ "Kendin Dene" Etkileşimli Oyuncak Motoru
  function karistir(dizi) {
    const kopya = [...dizi];
    for (let i = kopya.length - 1; i > 0; i--) {
      const j = (i * 7 + 3) % (i + 1);
      [kopya[i], kopya[j]] = [kopya[j], kopya[i]];
    }
    if (kopya.every((x, i) => x === dizi[i]) && kopya.length > 1) {
      [kopya[0], kopya[kopya.length - 1]] = [kopya[kopya.length - 1], kopya[0]];
    }
    return kopya;
  }

  const OYUNCAKLAR = {
    soz_dizimi(oyuncak) {
      const wrap = htmlEl('div', 'an-oyuncak-bolum');
      const durumBar = htmlEl('div', 'an-oyuncak-seciciler');
      const ray = htmlEl('div', 'an-flip-ray');
      const bilgi = htmlEl('div', 'an-oyuncak-bilgi');
      const kuralEl = htmlEl('div', 'an-oyuncak-kural');
      const dinleBtn = htmlEl('button', 'btn small', '🔊 Dinle');
      dinleBtn.type = 'button';
      bilgi.append(kuralEl, dinleBtn);
      wrap.append(durumBar, ray, bilgi);

      const kartMap = new Map();
      let aktifCumle = '';
      const durumSec = (d, ilk = false) => {
        durumBar.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.oyDurum === d.id));
        const mutasyon = () => {
          const aktifIdler = new Set();
          d.parcalar.forEach(p => {
            aktifIdler.add(p.id);
            let k = kartMap.get(p.id);
            if (!k) {
              k = htmlEl('div', 'an-kart an-slot');
              k.dataset.flipId = p.id;
              k.append(htmlEl('div', 'an-slot-ana'), htmlEl('div', 'an-slot-alt'));
              kartMap.set(p.id, k);
            }
            k.className = `an-kart an-r-${p.rol || 'notr'} an-slot`;
            k.children[0].textContent = p.metin;
            k.children[1].textContent = p.alt || '';
            seslenebilirYap(k, p.metin);
            ray.appendChild(k);
          });
          for (const [id, el] of kartMap.entries()) {
            if (!aktifIdler.has(id)) el.remove();
          }
        };
        if (ilk) mutasyon();
        else {
          flipUygula([...kartMap.values()], mutasyon, 460);
          sesEfekti('degis');
        }
        kuralEl.textContent = d.kural;
        aktifCumle = d.parcalar.map(p => p.metin).join(' ');
      };

      (oyuncak.durumlar || []).forEach((d, idx) => {
        const b = htmlEl('button', `anim-hap${idx === 0 ? ' on' : ''}`, d.etiket);
        b.type = 'button';
        b.dataset.oyDurum = d.id;
        b.addEventListener('click', (e) => { e.stopPropagation(); durumSec(d, false); });
        durumBar.appendChild(b);
      });
      dinleBtn.addEventListener('click', (e) => { e.stopPropagation(); sesEfekti('tik'); almancaOku(aktifCumle); });
      if (oyuncak.durumlar?.length) durumSec(oyuncak.durumlar[0], true);
      return wrap;
    },

    donusturucu(oyuncak) {
      const wrap = htmlEl('div', 'an-oyuncak-bolum');
      const seciciler = htmlEl('div', 'an-oyuncak-gruplar');
      const sonucKutu = htmlEl('div', 'an-kart an-r-acc an-donus-sonuc');
      const deEl = htmlEl('div', 'an-donus-de');
      const trEl = htmlEl('div', 'an-donus-tr');
      const kuralEl = htmlEl('div', 'an-oyuncak-kural');
      const alt = htmlEl('div', 'an-oyuncak-bilgi');
      const dinleBtn = htmlEl('button', 'btn small', '🔊 Dinle');
      dinleBtn.type = 'button';
      alt.append(kuralEl, dinleBtn);
      sonucKutu.append(deEl, trEl);
      wrap.append(seciciler, sonucKutu, alt);

      const secimler = (oyuncak.gruplar || []).map(g => g.secenekler[0]?.id || '');
      let aktifDe = '';
      const guncelle = (sesli = false) => {
        const anahtar = secimler.join('|');
        const kayit = oyuncak.sonuclar?.[anahtar] || Object.values(oyuncak.sonuclar || {})[0];
        if (!kayit) return;
        aktifDe = kayit.de;
        deEl.innerHTML = '';
        if (kayit.art) {
          const artRozet = htmlEl('span', `an-art art-${kayit.art}`, kayit.art);
          deEl.append(artRozet, document.createTextNode(' '));
        }
        if (kayit.vurgu && kayit.de.includes(kayit.vurgu)) {
          const i = kayit.de.indexOf(kayit.vurgu);
          deEl.append(
            document.createTextNode(kayit.de.slice(0, i)),
            htmlEl('span', 'an-r-warn an-alti', kayit.vurgu),
            document.createTextNode(kayit.de.slice(i + kayit.vurgu.length)),
          );
        } else {
          deEl.appendChild(document.createTextNode(kayit.de));
        }
        seslenebilirYap(sonucKutu, kayit.de.split('·')[0].trim());
        trEl.textContent = kayit.tr || '';
        kuralEl.textContent = kayit.kural || '';
        if (sesli) {
          sonucKutu.classList.remove('an-kilit-parla');
          void sonucKutu.offsetWidth;
          sonucKutu.classList.add('an-kilit-parla');
          sesEfekti('degis');
        }
      };

      (oyuncak.gruplar || []).forEach((g, gIdx) => {
        const satir = htmlEl('div', 'an-oyuncak-grup');
        satir.appendChild(htmlEl('span', 'an-oyuncak-etiket', `${g.etiket}:`));
        const haplar = htmlEl('div', 'an-oyuncak-seciciler');
        g.secenekler.forEach((s, sIdx) => {
          const b = htmlEl('button', `anim-hap${sIdx === 0 ? ' on' : ''}`, s.etiket);
          b.type = 'button';
          b.dataset.oyGrup = String(gIdx);
          b.dataset.oySec = s.id;
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            secimler[gIdx] = s.id;
            haplar.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
            guncelle(true);
          });
          haplar.appendChild(b);
        });
        satir.appendChild(haplar);
        seciciler.appendChild(satir);
      });
      dinleBtn.addEventListener('click', (e) => { e.stopPropagation(); sesEfekti('tik'); almancaOku(aktifDe.split('·')[0].trim()); });
      guncelle(false);
      return wrap;
    },

    cumle_kur(liste) {
      const sorular = Array.isArray(liste) ? liste : [];
      const wrap = htmlEl('div', 'an-oyuncak-bolum an-cumle-kur');
      if (!sorular.length) return wrap;

      let sIdx = 0;
      let kurulan = [];
      let havuz = [];

      const ust = htmlEl('div', 'an-ust');
      const bas = htmlEl('span', 'an-ust-bas', 'Cümle Kur');
      const sayac = htmlEl('span', 'an-ust-et', '');
      ust.append(bas, sayac);

      const ipucu = htmlEl('div', 'an-cumle-tr', '');
      const hedefAlan = htmlEl('div', 'an-kart an-r-notr an-cumle-hedef');
      const bankaAlan = htmlEl('div', 'an-cumle-banka');
      const gbEl = htmlEl('div', 'an-tahmin-gb', '');
      const butonlar = htmlEl('div', 'an-cumle-eylem');
      const kontrolBtn = htmlEl('button', 'btn small primary', 'Kontrol et');
      const sifirlaBtn = htmlEl('button', 'btn small', 'Sıfırla');
      const dinleBtn = htmlEl('button', 'btn small', '🔊 Dinle');
      const sonrakiBtn = htmlEl('button', 'btn small', 'Sonraki ›');
      [kontrolBtn, sifirlaBtn, dinleBtn, sonrakiBtn].forEach(b => { b.type = 'button'; });
      kontrolBtn.dataset.oyKontrol = '1';
      sifirlaBtn.dataset.oySifirla = '1';
      sonrakiBtn.dataset.oySonraki = '1';
      butonlar.append(kontrolBtn, sifirlaBtn, dinleBtn, sonrakiBtn);
      wrap.append(ust, ipucu, hedefAlan, bankaAlan, gbEl, butonlar);

      const ciz = () => {
        const s = sorular[sIdx];
        sayac.textContent = `${sIdx + 1} / ${sorular.length}`;
        ipucu.textContent = `🇹🇷 ${s.tr}`;
        hedefAlan.innerHTML = '';
        if (!kurulan.length) {
          hedefAlan.appendChild(htmlEl('span', 'small muted', 'Aşağıdaki kelimelere dokunarak cümleyi kur…'));
        } else {
          kurulan.forEach((o, i) => {
            const chip = htmlEl('button', 'an-chip an-kelime-chip', o.kelime);
            chip.type = 'button';
            chip.addEventListener('click', (e) => {
              e.stopPropagation();
              const [cikan] = kurulan.splice(i, 1);
              havuz[cikan.kaynakIdx].kullanildi = false;
              sesEfekti('tik');
              ciz();
            });
            hedefAlan.appendChild(chip);
          });
        }
        bankaAlan.innerHTML = '';
        havuz.forEach((h, hIdx) => {
          const chip = htmlEl('button', 'an-chip an-kelime-chip', h.kelime);
          chip.type = 'button';
          chip.disabled = h.kullanildi;
          chip.dataset.oyKelime = h.kelime;
          chip.addEventListener('click', (e) => {
            e.stopPropagation();
            if (h.kullanildi) return;
            h.kullanildi = true;
            kurulan.push({ kelime: h.kelime, kaynakIdx: hIdx });
            sesEfekti('tik');
            ciz();
          });
          bankaAlan.appendChild(chip);
        });
        kontrolBtn.disabled = kurulan.length !== s.kelimeler.length;
        sonrakiBtn.hidden = sorular.length < 2;
      };

      const yukleSoru = (yeniIdx) => {
        sIdx = (yeniIdx + sorular.length) % sorular.length;
        const s = sorular[sIdx];
        kurulan = [];
        havuz = karistir(s.kelimeler).map(kelime => ({ kelime, kullanildi: false }));
        hedefAlan.className = 'an-kart an-r-notr an-cumle-hedef';
        gbEl.className = 'an-tahmin-gb';
        gbEl.textContent = 'Kelime sırasına dikkat et (fiil konumu / artikel).';
        ciz();
      };

      kontrolBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const s = sorular[sIdx];
        const kurulanStr = kurulan.map(k => k.kelime).join(' ');
        const hedefStr = s.kelimeler.join(' ');
        if (kurulanStr === hedefStr) {
          hedefAlan.className = 'an-kart an-r-ok an-cumle-hedef';
          gbEl.className = 'an-tahmin-gb an-r-ok';
          gbEl.textContent = `✓ Harika! ${s.kural}`;
          sesEfekti('dogru');
        } else {
          hedefAlan.className = 'an-kart an-r-bad an-cumle-hedef';
          gbEl.className = 'an-tahmin-gb an-r-bad';
          gbEl.textContent = `✗ Tekrar dene (${kurulanStr}). İpucu: ${s.kural}`;
          sesEfekti('yanlis');
        }
      });
      sifirlaBtn.addEventListener('click', (e) => { e.stopPropagation(); yukleSoru(sIdx); });
      dinleBtn.addEventListener('click', (e) => { e.stopPropagation(); almancaOku(sorular[sIdx].kelimeler.join(' ')); });
      sonrakiBtn.addEventListener('click', (e) => { e.stopPropagation(); yukleSoru(sIdx + 1); });

      yukleSoru(0);
      return wrap;
    },
  };

  function oyuncakKur(oyuncak) {
    const kok = htmlEl('div', 'an-oyuncak');
    if (!oyuncak) {
      kok.appendChild(htmlEl('p', 'small muted', 'Bu ünite için etkileşimli laboratuvar henüz eklenmedi.'));
      return kok;
    }
    const baslik = htmlEl('div', 'an-ust');
    baslik.append(htmlEl('span', 'an-ust-bas', oyuncak.baslik || 'Kendin Dene'), htmlEl('span', 'an-ust-et an-r-acc', 'ETKİLEŞİMLİ LABORATUVAR'));
    const aciklama = htmlEl('div', 'small muted', oyuncak.aciklama || '');
    kok.append(baslik, aciklama);
    if (oyuncak.tip && OYUNCAKLAR[oyuncak.tip]) kok.appendChild(OYUNCAKLAR[oyuncak.tip](oyuncak));
    if (Array.isArray(oyuncak.cumleKur) && oyuncak.cumleKur.length) {
      kok.appendChild(OYUNCAKLAR.cumle_kur(oyuncak.cumleKur));
    }
    return kok;
  }

  // ------------------------------------------------------------ HTML Üretici & DOM Bağlama
  function konuIcinHtml(uniteId, secenek = {}) {
    const dersler = tumDersler(uniteId);
    if (!dersler.length) return '';
    const seciliAlt = !secenek?.aktifKayitId ? altKonuBul(uniteId, secenek) : null;
    const k = (secenek?.aktifKayitId && dersler.find(d => d.id === secenek.aktifKayitId))
      || (seciliAlt && dersler.find(d => d.id === seciliAlt.id))
      || dersler[0];
    const videoVar = Boolean(k.mp4);
    const proj = videoVar ? boyutProjeksiyonu(k.mp4Bayt, k.mp3Bayt, 120) : null;
    const mp4Etiket = videoVar ? boyutBicimle(k.mp4Bayt) : '';
    const mp3Etiket = boyutBicimle(k.mp3Bayt);
    const bolumler = k.bolumler || [];
    const ilkOrnek = bolumler[0]?.ornekDe || '';
    const rozetMetin = k.tur === 'alt'
      ? 'ALT KONU ANLATIMI · GEMİNİ 2.5 TTS + CANLI SAHNE'
      : (videoVar
        ? 'SESLİ KONU ANLATIMI · GEMİNİ 2.5 TTS + 60 FPS SVG'
        : 'SESLİ KONU ANLATIMI · GEMİNİ 2.5 TTS + CANLI SAHNE');

    return `<section class="anim-kutu" data-anim-id="${esc(k.id)}" data-unite="${esc(uniteId)}">
      ${dersler.length > 1 ? `<div class="anim-ders-secici" role="tablist" aria-label="Konu dersleri">
        ${dersler.map(d => `<button type="button" class="anim-ders-hap${d.id === k.id ? ' on' : ''}" data-ders-sec="${esc(d.id)}" role="tab" aria-selected="${d.id === k.id ? 'true' : 'false'}">${esc(d.tur === 'ozet' ? 'Ünite Özeti' : (d.kisaBaslik || d.baslik))}</button>`).join('')}
      </div>` : ''}
      <div class="anim-ust">
        <div>
          <div class="anim-rozet">${rozetMetin}</div>
          <h3 class="anim-baslik">${esc(k.baslik)}</h3>
          <div class="small muted">${esc(k.altBaslik)} · ${sureBicimle(k.sureMs)} · ${esc(mp3Etiket)}</div>
        </div>
        ${videoVar ? `<div class="anim-sekmeler" role="tablist" aria-label="Animasyon modu">
          <button type="button" class="anim-sekme on" data-anim-mod="svg" role="tab" aria-selected="true">
            Seçenek 2 · Canlı SVG + Ses (${esc(mp3Etiket)})
          </button>
          <button type="button" class="anim-sekme" data-anim-mod="video" role="tab" aria-selected="false">
            Seçenek 1 · Video (${esc(mp4Etiket)})
          </button>
        </div>` : ''}
      </div>

      ${proj ? `<div class="anim-projeksiyon">
        <span>GitHub Pages ~120 konu tahmini (sınır: ${proj.sinirMb} MB):</span>
        <span><b>Seçenek 2 SVG+MP3:</b> ~${proj.mp3ToplamMb} MB (%${proj.mp3Yuzde})</span>
        <span><b>Seçenek 1 MP4:</b> ~${proj.mp4ToplamMb} MB (%${proj.mp4Yuzde})</span>
      </div>` : ''}

      <div class="anim-panel" data-anim-panel="svg">
        <div class="anim-mod-cubuk">
          <div class="anim-sekmeler" role="tablist" aria-label="Çalışma modu">
            <button type="button" class="anim-sekme on" data-calisma-mod="sesli" role="tab" aria-selected="true">▶ Sesli Anlatım</button>
            <button type="button" class="anim-sekme" data-calisma-mod="adim" role="tab" aria-selected="false">👣 Adım Adım</button>
            <button type="button" class="anim-sekme" data-calisma-mod="oyuncak" role="tab" aria-selected="false">🎛 Kendin Dene</button>
          </div>
          <span class="small muted anim-ipucu-ses">${globalThis.sessizModMu?.() ? 'Sessiz mod · Adım Adım ve altyazı etkin' : 'Almanca bloklara dokunup dinleyebilirsin'}</span>
        </div>

        <div class="anim-sahne-sar">
          <div class="anim-sahne" data-svg-tuval title="Oynatmak veya duraklatmak için dokun"></div>
          <div class="anim-oyuncak-sar" data-oyuncak-tuval hidden></div>
          <div class="anim-altyazi-bant" data-svg-altyazi hidden></div>
        </div>

        <div class="anim-scrubber" data-scrubber-bar>
          <button type="button" class="btn small" data-s-onceki title="Önceki bölüm" aria-label="Önceki bölüm">‹ Önceki</button>
          <button type="button" class="btn small primary" data-s-oynat>▶ Oynat</button>
          <button type="button" class="btn small" data-s-sonraki title="Sonraki bölüm" aria-label="Sonraki bölüm">Sonraki ›</button>
          <input type="range" min="0" max="${k.sureMs}" value="0" step="20" data-s-zaman aria-label="Zaman çubuğu">
          <span class="small muted mono" data-s-sure>0:00 / ${sureBicimle(k.sureMs)}</span>
        </div>
        <div class="small muted mono" data-s-tani aria-live="polite" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" hidden></div>

        <div class="anim-bolumler" data-bolum-bar>
          ${bolumler.map((s, idx) => `<button type="button" class="anim-hap${idx === 0 ? ' on' : ''}" data-s-git="${s.startMs}">${esc(s.baslik)}</button>`).join('')}
          ${ilkOrnek ? `<button type="button" class="btn small anim-ornek-btn" data-s-ornek-dinle data-ornek="${esc(ilkOrnek)}">🔊 ${esc(ilkOrnek)}</button>` : ''}
        </div>

        <div class="anim-kontroller">
          <div class="row" data-hiz-bar>
            <span class="small muted">Hız:</span>
            <button type="button" class="btn small" data-s-hiz="0.75">0.75×</button>
            <button type="button" class="btn small primary-soft" data-s-hiz="1">1×</button>
            <button type="button" class="btn small" data-s-hiz="1.25">1.25×</button>
          </div>
          <div class="row">
            <button type="button" class="btn small" data-s-efekt="1">🔔 Efekt: ${efektAcikMi() ? 'Açık' : 'Kapalı'}</button>
            <button type="button" class="btn small" data-s-altyazi="1">Altyazı: Açık</button>
            <button type="button" class="btn small" data-anim-indir="svg">Çevrimdışı kaydet</button>
            <span class="small muted" data-anim-durum="svg"></span>
          </div>
        </div>
        <audio preload="metadata" src="${esc(k.mp3)}"></audio>
      </div>

      ${videoVar ? `<div class="anim-panel" data-anim-panel="video" hidden>
        <div class="anim-video-sar">
          <video class="anim-video" controls playsinline webkit-playsinline preload="metadata" poster="${esc(k.poster)}">
            <source src="${esc(k.mp4)}" type="video/mp4">
            <track kind="subtitles" srclang="tr" label="Türkçe / Almanca" src="${esc(k.vtt)}" default>
          </video>
        </div>
        <div class="anim-kontroller">
          <div class="row">
            <span class="small muted">Hız:</span>
            <button type="button" class="btn small" data-v-hiz="0.75">0.75×</button>
            <button type="button" class="btn small primary-soft" data-v-hiz="1">1×</button>
            <button type="button" class="btn small" data-v-hiz="1.25">1.25×</button>
          </div>
          <div class="row">
            <button type="button" class="btn small" data-v-altyazi="1">Altyazı: Açık</button>
            <button type="button" class="btn small" data-anim-indir="video">Çevrimdışı kaydet</button>
            <span class="small muted" data-anim-durum="video"></span>
          </div>
        </div>
      </div>` : ''}
    </section>`;
  }

  async function cevrimdisiKaydet(kayit, mod, durumEl, btn) {
    if (!globalThis.caches || typeof globalThis.fetch !== 'function') {
      if (durumEl) durumEl.textContent = 'Bu tarayıcıda önbellek yok';
      return;
    }
    const dosyalar = mod === 'video'
      ? [kayit.mp4, kayit.vtt, kayit.poster]
      : [kayit.mp3, kayit.timelineUrl, kayit.veriUrl];
    if (btn) btn.disabled = true;
    if (durumEl) durumEl.textContent = 'Kaydediliyor…';
    try {
      const cache = await globalThis.caches.open(MEDYA_CACHE);
      for (const yol of dosyalar) {
        if (!yol) continue;
        const mutlak = new URL(yol, globalThis.location?.href || 'http://localhost/').href;
        const yanit = await globalThis.fetch(mutlak);
        if (!yanit || !yanit.ok) throw new Error(`HTTP ${yanit?.status || '?'}`);
        await cache.put(mutlak, yanit.clone());
      }
      if (durumEl) durumEl.textContent = 'Çevrimdışı hazır ✓';
      if (btn) btn.textContent = 'Çevrimdışı hazır ✓';
    } catch {
      if (durumEl) durumEl.textContent = 'Kayıt başarısız';
      if (btn) btn.disabled = false;
    }
  }

  async function onbellekDurumunuGuncelle(kapsayici, kayit) {
    if (!globalThis.caches) return;
    try {
      const cache = await globalThis.caches.open(MEDYA_CACHE);
      const kontrol = async (yol, mod) => {
        if (!yol) return;
        const mutlak = new URL(yol, globalThis.location?.href || 'http://localhost/').href;
        if (await cache.match(mutlak)) {
          const d = kapsayici.querySelector(`[data-anim-durum="${mod}"]`);
          const b = kapsayici.querySelector(`[data-anim-indir="${mod}"]`);
          if (d) d.textContent = 'Çevrimdışı hazır ✓';
          if (b) b.textContent = 'Çevrimdışı hazır ✓';
        }
      };
      await Promise.all([kontrol(kayit.mp4, 'video'), kontrol(kayit.mp3, 'svg')]);
    } catch {}
  }

  function bagla(kapsayici, uniteId, secenek = {}) {
    const kok = kapsayici?.querySelector?.('[data-anim-id]');
    const hedefId = secenek?.aktifKayitId || kok?.dataset?.animId || altKonuBul(uniteId, secenek)?.id || uniteIcinKayitlar(uniteId)[0]?.id;
    const kayit = kayitBul(hedefId);
    if (!kayit || !kok) return null;

    temizle(kapsayici);

    const video = kok.querySelector('video');
    const audio = kok.querySelector('audio');
    const vPanel = kok.querySelector('[data-anim-panel="video"]');
    const sPanel = kok.querySelector('[data-anim-panel="svg"]');
    const sekmeBtnler = [...kok.querySelectorAll('[data-anim-mod]')];
    const calismaBtnler = [...kok.querySelectorAll('[data-calisma-mod]')];
    const tuval = kok.querySelector('[data-svg-tuval]');
    const oyuncakTuval = kok.querySelector('[data-oyuncak-tuval]');
    const altBant = kok.querySelector('[data-svg-altyazi]');
    const scrubberBar = kok.querySelector('[data-scrubber-bar]');
    const bolumBar = kok.querySelector('[data-bolum-bar]');
    const hizBar = kok.querySelector('[data-hiz-bar]');
    const oynatBtn = kok.querySelector('[data-s-oynat]');
    const oncekiBtn = kok.querySelector('[data-s-onceki]');
    const sonrakiBtn = kok.querySelector('[data-s-sonraki]');
    const ornekBtn = kok.querySelector('[data-s-ornek-dinle]');
    const zamanInput = kok.querySelector('[data-s-zaman]');
    const sureYazi = kok.querySelector('[data-s-sure]');
    const haplar = [...kok.querySelectorAll('[data-s-git]')];
    const efektBtn = kok.querySelector('[data-s-efekt]');

    let rafId = 0;
    let devamTimer = 0;
    let svgAltyaziAcik = true;
    let videoAltyaziAcik = true;
    let calismaModu = 'sesli'; // 'sesli' | 'adim' | 'oyuncak'
    let aktifRefs = null;
    let aktifSahneIdx = 0;
    let adimIdx = 0;
    let sonAudioMs = 0;
    let oynatIstendi = false;
    let akisTimer = 0;
    let enYuksekSahne = 0;
    let enYuksekAltyazi = 0;
    let blobDenendi = false;
    let blobUrl = '';
    let sonPerfMs = 0;
    let sahneler = [];
    let segmentler = [];
    let adimlar = [];
    let oyuncakVeri = null;
    let oyuncakKuruldu = false;
    let yokEdildi = false;
    // Aynı DOM yeniden bağlanabilir (details toggle); eski oturumun dinleyicileri DOM'da kalır. Sonlanmış oturum işlem yapmasın.
    const dinle = (hedef, tip, fn, secenek) => hedef?.addEventListener?.(tip, (e) => (yokEdildi ? undefined : fn(e)), secenek);
    const sessizAcilis = Boolean(globalThis.sessizModMu?.());
    let ilkSessizAdim = sessizAcilis;
    if (sessizAcilis) {
      if (audio) audio.muted = true;
      if (video) video.muted = true;
    }

    const aktifZamanMs = () => (calismaModu === 'adim' && adimlar[adimIdx])
      ? adimlar[adimIdx].ms
      : ((audio?.currentTime || 0) * 1000);

    const saatSifirla = (ms) => {
      sonAudioMs = ms;
      sonPerfMs = globalThis.performance?.now?.() || Date.now();
    };

    const svgDurdur = () => {
      if (rafId && globalThis.cancelAnimationFrame) globalThis.cancelAnimationFrame(rafId);
      rafId = 0;
      if (devamTimer) { clearTimeout(devamTimer); devamTimer = 0; }
      if (akisTimer) { clearTimeout(akisTimer); akisTimer = 0; }
      if (audio && !audio.paused) audio.pause?.();
      if (oynatBtn) oynatBtn.textContent = '▶ Oynat';
    };

    const videoDurdur = () => {
      if (video && !video.paused) video.pause?.();
    };

    const guncelleTahminDurumu = () => {
      if (!aktifRefs) return;
      if (aktifRefs.tip === 'sablon') sablonSahneGuncelle(aktifRefs, aktifZamanMs());
      else svgSahneGuncelle(aktifRefs, aktifZamanMs());
    };

    const secimYap = (secimId) => {
      if (!aktifRefs) return;
      const durakliydi = Boolean(aktifRefs.tahminDuraklatildi);
      aktifRefs.kullaniciSecim = secimId;
      aktifRefs.tahminDuraklatildi = false;
      const dogruId = aktifRefs.sahne?.veri?.soru?.dogruId || 'dogru';
      sesEfekti(secimId === dogruId ? 'dogru' : 'yanlis');
      guncelleTahminDurumu();
      if (calismaModu === 'sesli' && durakliydi) {
        const hedefMs = aktifRefs.sahne?.veri?.soru?.cevapBasMs ?? 55156;
        devamTimer = setTimeout(() => {
          if (yokEdildi || calismaModu !== 'sesli') return;
          konumaGit(hedefMs);
          oynatBaslat();
        }, 650);
      }
    };

    const tahminPas = () => {
      if (!aktifRefs) return;
      const durakliydi = Boolean(aktifRefs.tahminDuraklatildi);
      aktifRefs.tahminGecildi = true;
      aktifRefs.tahminDuraklatildi = false;
      sesEfekti('degis');
      const hedefMs = aktifRefs.sahne?.veri?.soru?.cevapBasMs ?? 55156;
      if (calismaModu === 'sesli') {
        konumaGit(hedefMs);
        if (durakliydi) oynatBaslat();
      } else {
        guncelleTahminDurumu();
      }
    };

    const svgCiz = (ms) => {
      if (!sahneler.length) return;
      const bulunan = sahneBul(ms, sahneler);
      if (!bulunan) return;
      aktifSahneIdx = bulunan.indeks;
      const alt = altyaziBul(ms, segmentler);
      if (tuval && typeof document?.createElementNS === 'function') {
        if (bulunan.sahne.sablon) {
          tuval.classList?.add('an-mod');
          if (!aktifRefs || aktifRefs.sahneId !== bulunan.sahne.id) {
            tuval.innerHTML = '';
            aktifRefs = sablonSahneKur(bulunan.sahne, secimYap, tahminPas);
            if (aktifRefs?.kok) tuval.appendChild(aktifRefs.kok);
          }
          sablonSahneGuncelle(aktifRefs, ms);
        } else {
          tuval.classList?.remove('an-mod');
          if (!aktifRefs || aktifRefs.sahneId !== bulunan.sahne.id) {
            tuval.innerHTML = '';
            aktifRefs = svgSahneKur(bulunan.sahne.id, secimYap);
            tuval.appendChild(aktifRefs.svg);
          }
          svgSahneGuncelle(aktifRefs, ms);
        }
      }
      // Sahne yüksekliği yalnız artar: farklı yükseklikte sahneler arası geçişte alttaki oynatıcı kaymasın.
      if (tuval?.offsetHeight > enYuksekSahne) {
        enYuksekSahne = tuval.offsetHeight;
        tuval.style.minHeight = `${enYuksekSahne}px`;
      }
      haplar.forEach((h, i) => h.classList.toggle('on', i === bulunan.indeks));
      if (calismaModu === 'adim') {
        if (oncekiBtn) oncekiBtn.disabled = adimIdx <= 0;
        if (sonrakiBtn) sonrakiBtn.disabled = adimIdx >= adimlar.length - 1;
        if (sureYazi) sureYazi.textContent = `Adım ${adimIdx + 1} / ${Math.max(1, adimlar.length)}`;
      } else {
        if (oncekiBtn) oncekiBtn.disabled = bulunan.indeks <= 0;
        if (sonrakiBtn) sonrakiBtn.disabled = bulunan.indeks >= sahneler.length - 1;
        if (sureYazi) sureYazi.textContent = `${sureBicimle(ms)} / ${sureBicimle(kayit.sureMs)}`;
      }
      if (ornekBtn && bulunan.sahne.ornekDe) {
        ornekBtn.dataset.ornek = bulunan.sahne.ornekDe;
        ornekBtn.textContent = `🔊 ${bulunan.sahne.ornekDe}`;
      }
      if (altBant) {
        // Bant hep yerinde kalır (boşken yalnız yazı silinir); aksi hâlde her cümlede alttaki oynatıcı kayar.
        if (svgAltyaziAcik) {
          altBant.hidden = false;
          const yazi = alt ? alt.text : '';
          if (altBant.textContent !== yazi) {
            altBant.textContent = yazi;
            // Dar ekranda uzun cümle kesilmesin; bant yalnız büyür ki alttaki oynatıcı her cümlede kaymasın.
            if (altBant.offsetHeight > enYuksekAltyazi) {
              enYuksekAltyazi = altBant.offsetHeight;
              altBant.style.minHeight = `${enYuksekAltyazi}px`;
            }
          }
        } else {
          altBant.hidden = true;
        }
      }
      if (zamanInput) zamanInput.value = String(Math.round(ms));
    };

    const konumaGit = (ms) => {
      const hedef = clamp(Number(ms) || 0, 0, kayit.sureMs);
      if (audio) audio.currentTime = hedef / 1000;
      if (aktifRefs) aktifRefs.tahminDuraklatildi = false;
      saatSifirla(hedef);
      svgCiz(hedef);
      // Çalarken konum değişti: bekçi ilerlemeyi yeni konumdan ölçsün.
      if (akisTimer) akisIzle();
    };

    const adimaGit = (yeniIdx) => {
      if (!adimlar.length) return;
      adimIdx = clamp(yeniIdx, 0, adimlar.length - 1);
      sesEfekti('tik');
      svgCiz(adimlar[adimIdx].ms);
    };

    const tahminDurakKontrol = (akiciMs) => {
      if (calismaModu !== 'sesli' || !aktifRefs || aktifRefs.kullaniciSecim || aktifRefs.tahminGecildi) return false;
      const q = aktifRefs.sahne?.veri?.soru;
      const basMs = q ? q.geriSayimBasMs : (aktifRefs.sahneId === 'tuzak_tahmin' ? 53606 : null);
      const bitMs = q ? q.cevapBasMs : (aktifRefs.sahneId === 'tuzak_tahmin' ? 55156 : null);
      if (basMs !== null && bitMs !== null && akiciMs >= basMs && akiciMs < bitMs) {
        aktifRefs.tahminDuraklatildi = true;
        svgDurdur();
        svgCiz(basMs + 80);
        return true;
      }
      return false;
    };

    const dongu = () => {
      if (!audio || audio.paused || audio.ended || calismaModu !== 'sesli') { rafId = 0; return; }
      const simdiPerf = globalThis.performance?.now?.() || Date.now();
      const gercekMs = (audio.currentTime || 0) * 1000;
      const hiz = audio.playbackRate || 1;
      if (Math.abs(gercekMs - sonAudioMs) > 2) {
        const tahminMs = sonAudioMs + (simdiPerf - sonPerfMs) * hiz;
        sonAudioMs = Math.abs(gercekMs - tahminMs) > 70 ? gercekMs : lerp(tahminMs, gercekMs, 0.35);
        sonPerfMs = simdiPerf;
      }
      const akiciMs = clamp(sonAudioMs + (simdiPerf - sonPerfMs) * hiz, 0, kayit.sureMs);
      svgCiz(akiciMs);
      if (tahminDurakKontrol(akiciMs)) return;
      rafId = globalThis.requestAnimationFrame?.(dongu) || 0;
    };

    function oynatBaslat() {
      if (!audio || calismaModu !== 'sesli') return;
      videoDurdur();
      // Sesli Anlatım'da Oynat'a basmak açık bir dinleme isteğidir: sessiz mod yalnız otomatik sesi engeller.
      audio.muted = false;
      oynatIstendi = true;
      // Ön yükleme kopmuşsa öğe hata durumunda takılı kalır; yeniden yükleyip bir kez daha dene.
      if (audio.error) { try { audio.load?.(); } catch {} }
      saatSifirla((audio.currentTime || 0) * 1000);
      const p = audio.play?.();
      if (p && typeof p.catch === 'function') p.catch((hata) => {
        if (yokEdildi || hata?.name === 'AbortError') return;
        svgDurdur();
        const kod = audio.error?.code ? ` · medya hatası ${audio.error.code}` : '';
        globalThis.toast?.(`Ses başlatılamadı (${hata?.name || 'bilinmiyor'}${kod}). Bağlantıyı kontrol edip yeniden dene.`, 4200);
      });
      if (oynatBtn) oynatBtn.textContent = '⏸ Duraklat';
      if (!rafId && globalThis.requestAnimationFrame) rafId = globalThis.requestAnimationFrame(dongu);
      akisIzle();
    }

    // Animasyon saati ses öğesinden gelir; bazı cihazlarda ses hata vermeden hiç ilerlemez (animasyon da donar).
    // İlerlemezse bir kez dosyayı tam indirip bellekten (blob) çalmayı dener; o da olmazsa durumu ekranda gösterir.
    function akisIzle() {
      if (akisTimer) clearTimeout(akisTimer);
      const baslangic = audio.currentTime || 0;
      akisTimer = setTimeout(() => {
        akisTimer = 0;
        if (yokEdildi || audio.paused || audio.ended || calismaModu !== 'sesli') return;
        if ((audio.currentTime || 0) > baslangic + 0.05) return;
        if (!blobDenendi) { blobDenendi = true; void blobYedegi(); return; }
        svgDurdur();
        const hata = audio.error?.code ? `, hata ${audio.error.code}` : '';
        globalThis.toast?.(`Ses başlamadı (hazır ${audio.readyState}, ağ ${audio.networkState}${hata}). Bu bilgiyi geliştiriciye ilet.`, 6000);
      }, 2200);
    }

    async function blobYedegi() {
      try {
        const yanit = await globalThis.fetch(audio.getAttribute?.('src') || kayit.mp3);
        if (!yanit.ok) throw new Error('HTTP ' + yanit.status);
        const tampon = await yanit.arrayBuffer();
        if (yokEdildi) return;
        // İndirme sürerken duraklatıldıysa ya da başka moda geçildiyse ses başlatma; sonraki Oynat yeniden dener.
        if (audio.paused || calismaModu !== 'sesli') { blobDenendi = false; return; }
        const konumSn = audio.currentTime || 0;
        if (blobUrl) globalThis.URL.revokeObjectURL(blobUrl);
        blobUrl = globalThis.URL.createObjectURL(new globalThis.Blob([tampon], { type: 'audio/mpeg' }));
        const hiz = audio.playbackRate || 1;
        audio.addEventListener('loadedmetadata', () => {
          try { audio.currentTime = konumSn; } catch {}
          audio.playbackRate = hiz;
        }, { once: true });
        audio.src = blobUrl;
        audio.load?.();
        audio.muted = false;
        saatSifirla(konumSn * 1000);
        const p = audio.play?.();
        if (p && typeof p.catch === 'function') p.catch((hata) => {
          if (yokEdildi || hata?.name === 'AbortError') return;
          svgDurdur();
          globalThis.toast?.(`Ses başlatılamadı (${hata?.name || 'bilinmiyor'}). Cihazın sesini kontrol et.`, 4200);
        });
        akisIzle();
      } catch (hata) {
        if (yokEdildi) return;
        svgDurdur();
        globalThis.toast?.(`Ses dosyası indirilemedi (${hata?.message || 'bilinmiyor'}). Bağlantıyı kontrol edip yeniden dene.`, 4200);
      }
    }

    // Oynat'a her basışta durum satırı: tablette sessiz kalan bir basışın nedenini ekranda gösterir.
    const taniYaz = (not) => {
      const el = kok.querySelector('[data-s-tani]');
      if (!el) return;
      el.hidden = false;
      const a = audio;
      el.textContent = `[Oynat] mod:${calismaModu} ses:${a ? (a.paused ? 'duru' : 'çalıyor') : 'yok'} t:${a ? (a.currentTime || 0).toFixed(1) : '-'} hazır:${a?.readyState ?? '-'} ağ:${a?.networkState ?? '-'}${a?.error ? ' hata:' + a.error.code : ''}${a?.muted ? ' sessiz' : ''}${not ? ' · ' + not : ''}`;
    };
    if (audio) ['playing', 'pause', 'stalled', 'waiting', 'error', 'ended'].forEach((o) =>
      audio.addEventListener?.(o, () => { if (oynatIstendi && !yokEdildi) taniYaz(o); }, true));

    const oynatDuraklat = () => {
      try {
        if (calismaModu === 'adim') {
          taniYaz('adım modu: ses yok, sonraki adıma geçildi');
          adimaGit(adimIdx + 1);
          return;
        }
        if (calismaModu !== 'sesli' || !audio) { taniYaz('ses modu değil/ses yok'); return; }
        taniYaz(audio.paused ? 'başlatılıyor' : 'duraklatılıyor');
        if (audio.paused) oynatBaslat();
        else svgDurdur();
      } catch (hata) {
        taniYaz('HATA ' + (hata?.message || hata));
        globalThis.toast?.('Oynat hatası: ' + (hata?.message || hata), 6000);
      }
    };

    const calismaModuSec = (mod) => {
      calismaModu = mod;
      calismaBtnler.forEach(b => {
        const on = b.dataset.calismaMod === mod;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (mod !== 'sesli') svgDurdur();
      if (tuval) tuval.hidden = mod === 'oyuncak';
      if (oyuncakTuval) oyuncakTuval.hidden = mod !== 'oyuncak';
      if (altBant) altBant.hidden = mod === 'oyuncak' || !svgAltyaziAcik;
      if (scrubberBar) scrubberBar.hidden = mod === 'oyuncak';
      if (bolumBar) bolumBar.hidden = mod === 'oyuncak';
      if (hizBar) hizBar.hidden = mod !== 'sesli';
      if (oynatBtn) oynatBtn.hidden = mod === 'adim';
      if (zamanInput) zamanInput.hidden = mod === 'adim';
      if (oncekiBtn) oncekiBtn.textContent = mod === 'adim' ? '‹ Önceki adım' : '‹ Önceki';
      if (sonrakiBtn) sonrakiBtn.textContent = mod === 'adim' ? 'Sonraki adım ›' : 'Sonraki ›';

      if (mod === 'oyuncak') {
        if (!oyuncakKuruldu && oyuncakTuval && oyuncakVeri) {
          oyuncakTuval.innerHTML = '';
          oyuncakTuval.appendChild(oyuncakKur(oyuncakVeri));
          oyuncakKuruldu = true;
        }
      } else if (mod === 'adim') {
        const mevcutMs = (audio?.currentTime || 0) * 1000;
        let enYakin = 0;
        adimlar.forEach((a, i) => { if (a.ms <= mevcutMs + 200) enYakin = i; });
        adimIdx = enYakin;
        if (adimlar[adimIdx]) svgCiz(adimlar[adimIdx].ms);
      } else {
        svgCiz((audio?.currentTime || 0) * 1000);
      }
      sesEfekti('tik');
    };

    // Sahne içinde Almanca bloklara tıklama -> duraklat + doğal Almanca seslendir
    const almancaTikla = (e) => {
      const hedef = e.target?.closest?.('[data-de]');
      if (!hedef) return;
      e.stopPropagation();
      const metin = hedef.dataset.de || '';
      if (!metin) return;
      svgDurdur();
      sesEfekti('tik');
      hedef.classList?.remove('an-ses-caliyor');
      void hedef.offsetWidth;
      hedef.classList?.add('an-ses-caliyor');
      almancaOku(metin);
    };
    dinle(tuval, 'click', almancaTikla);
    dinle(oyuncakTuval, 'click', almancaTikla);
    const klavyeSes = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const hedef = e.target?.closest?.('[data-de]');
        if (hedef && hedef.tagName !== 'BUTTON') {
          e.preventDefault();
          almancaTikla(e);
        }
      }
    };
    dinle(tuval, 'keydown', klavyeSes);
    dinle(oyuncakTuval, 'keydown', klavyeSes);

    calismaBtnler.forEach(b => dinle(b, 'click', () => calismaModuSec(b.dataset.calismaMod)));

    sekmeBtnler.forEach(btn => {
      dinle(btn, 'click', () => {
        const mod = btn.dataset.animMod;
        sekmeBtnler.forEach(b => {
          const on = b.dataset.animMod === mod;
          b.classList.toggle('on', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        if (mod === 'video') {
          svgDurdur();
          if (vPanel) vPanel.hidden = false;
          if (sPanel) sPanel.hidden = true;
        } else {
          videoDurdur();
          if (vPanel) vPanel.hidden = true;
          if (sPanel) sPanel.hidden = false;
          const ms = aktifZamanMs();
          saatSifirla(ms);
          svgCiz(ms);
        }
      });
    });

    kok.querySelectorAll('[data-v-hiz]').forEach(btn => {
      dinle(btn, 'click', () => {
        if (video) video.playbackRate = Number(btn.dataset.vHiz) || 1;
        kok.querySelectorAll('[data-v-hiz]').forEach(b => b.classList.toggle('primary-soft', b === btn));
      });
    });
    const vAltBtn = kok.querySelector('[data-v-altyazi]');
    dinle(vAltBtn, 'click', () => {
      videoAltyaziAcik = !videoAltyaziAcik;
      const tracks = video?.textTracks;
      if (tracks?.length) for (let i = 0; i < tracks.length; i++) tracks[i].mode = videoAltyaziAcik ? 'showing' : 'disabled';
      vAltBtn.textContent = `Altyazı: ${videoAltyaziAcik ? 'Açık' : 'Kapalı'}`;
    });

    kok.querySelectorAll('[data-s-hiz]').forEach(btn => {
      dinle(btn, 'click', () => {
        if (audio) audio.playbackRate = Number(btn.dataset.sHiz) || 1;
        kok.querySelectorAll('[data-s-hiz]').forEach(b => b.classList.toggle('primary-soft', b === btn));
      });
    });
    const sAltBtn = kok.querySelector('[data-s-altyazi]');
    dinle(sAltBtn, 'click', () => {
      svgAltyaziAcik = !svgAltyaziAcik;
      sAltBtn.textContent = `Altyazı: ${svgAltyaziAcik ? 'Açık' : 'Kapalı'}`;
      svgCiz(aktifZamanMs());
    });
    dinle(efektBtn, 'click', () => {
      const yeni = !efektAcikMi();
      efektAyarla(yeni);
      efektBtn.textContent = `🔔 Efekt: ${yeni ? 'Açık' : 'Kapalı'}`;
      if (yeni) sesEfekti('tik');
    });

    dinle(oynatBtn, 'click', oynatDuraklat);
    dinle(tuval, 'click', (e) => {
      if (e.target?.closest?.('[data-de], [data-an-secenek], [data-an-pas], button')) return;
      if (calismaModu === 'sesli') oynatDuraklat();
      else if (calismaModu === 'adim' && adimIdx < adimlar.length - 1) adimaGit(adimIdx + 1);
    });
    dinle(oncekiBtn, 'click', () => {
      if (calismaModu === 'adim') adimaGit(adimIdx - 1);
      else if (sahneler.length) konumaGit(sahneler[Math.max(0, aktifSahneIdx - 1)].startMs);
    });
    dinle(sonrakiBtn, 'click', () => {
      if (calismaModu === 'adim') adimaGit(adimIdx + 1);
      else if (sahneler.length) konumaGit(sahneler[Math.min(sahneler.length - 1, aktifSahneIdx + 1)].startMs);
    });
    dinle(ornekBtn, 'click', () => {
      const metin = ornekBtn.dataset.ornek || '';
      if (!metin) return;
      svgDurdur();
      sesEfekti('tik');
      almancaOku(metin);
    });
    dinle(zamanInput, 'input', () => konumaGit(zamanInput.value));
    haplar.forEach(h => dinle(h, 'click', () => {
      if (calismaModu === 'adim') {
        const hedefMs = Number(h.dataset.sGit) || 0;
        const idx = adimlar.findIndex(a => a.ms >= hedefMs);
        adimaGit(idx >= 0 ? idx : 0);
      } else {
        konumaGit(h.dataset.sGit);
      }
    }));

    const klavyeOk = (e) => {
      if (calismaModu !== 'adim' || !document.body?.contains?.(kok)) return;
      const t = e.target?.tagName;
      if (t === 'INPUT' || t === 'TEXTAREA') return;
      if (e.key === 'ArrowRight') { e.preventDefault(); adimaGit(adimIdx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); adimaGit(adimIdx - 1); }
    };
    document.addEventListener?.('keydown', klavyeOk);

    // Medya yüklenemezse (ağ/çözümleme) sessizce takılmak yerine hata kodunu göster. <source> hataları kabarmaz, bu yüzden yakalama aşaması.
    audio?.addEventListener('error', () => {
      if (yokEdildi || !oynatIstendi) return;
      svgDurdur();
      globalThis.toast?.(`Ses dosyası yüklenemedi (medya hatası ${audio.error?.code ?? '?'}). Bağlantıyı kontrol edip yeniden dene.`, 4200);
    }, true);
    video?.addEventListener('error', () => {
      if (yokEdildi || !vPanel || vPanel.hidden) return;
      globalThis.toast?.(`Video yüklenemedi (medya hatası ${video.error?.code ?? '?'}). Bağlantıyı kontrol edip yeniden dene.`, 4200);
    }, true);

    dinle(audio, 'ended', () => {
      svgDurdur();
      saatSifirla(kayit.sureMs);
      svgCiz(kayit.sureMs);
    });

    kok.querySelectorAll('[data-anim-indir]').forEach(btn => {
      dinle(btn, 'click', () => {
        const mod = btn.dataset.animIndir;
        void cevrimdisiKaydet(kayit, mod, kok.querySelector(`[data-anim-durum="${mod}"]`), btn);
      });
    });

    const veriyiUygula = (veri) => {
      if (yokEdildi || !veri) return;
      sahneler = veri.sahneler || [];
      segmentler = veri.segmentler || [];
      oyuncakVeri = veri.oyuncak || null;
      adimlar = adimlariCikar(sahneler);
      if (ilkSessizAdim && adimlar.length) {
        ilkSessizAdim = false;
        calismaModuSec('adim');
        return;
      }
      saatSifirla(0);
      svgCiz(0);
      if (calismaModu === 'oyuncak' && !oyuncakKuruldu && oyuncakTuval && oyuncakVeri) {
        oyuncakTuval.innerHTML = '';
        oyuncakTuval.appendChild(oyuncakKur(oyuncakVeri));
        oyuncakKuruldu = true;
      }
    };

    const hazir = veriOnbellekten(kayit.id);
    if (hazir) {
      veriyiUygula(hazir);
    } else {
      if (tuval) {
        tuval.classList?.add('an-mod');
        tuval.innerHTML = '<div class="small muted">Konu sahnesi yükleniyor…</div>';
      }
      void veriGetir(kayit).then(veriyiUygula).catch(() => {
        if (!yokEdildi && tuval) {
          tuval.innerHTML = '<div class="small muted">Sahne verisi yüklenemedi; sayfayı yenileyip tekrar dene.</div>';
        }
      });
    }
    void onbellekDurumunuGuncelle(kok, kayit);

    const dersDegisTikla = (e) => {
      const secBtn = e.target?.closest?.('[data-ders-sec]');
      const altBtn = e.target?.closest?.('[data-alt-konu-ac]');
      const yeniId = secBtn?.dataset?.dersSec || altBtn?.dataset?.altKonuAc;
      if (!yeniId || !kayitBul(yeniId)) return;
      e.preventDefault();
      if (yeniId === kayit.id) {
        if (altBtn) kok.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      const yeniSecenek = { ...secenek, aktifKayitId: yeniId };
      const yeniHtml = konuIcinHtml(uniteId, yeniSecenek);
      if (!yeniHtml) return;
      temizle(kapsayici);
      const gecici = document.createElement('div');
      gecici.innerHTML = yeniHtml;
      const yeniKok = gecici.firstElementChild;
      if (!yeniKok) return;
      if (typeof kok.replaceWith === 'function') kok.replaceWith(yeniKok);
      else kok.parentNode?.replaceChild?.(yeniKok, kok);
      bagla(kapsayici, uniteId, yeniSecenek);
      if (altBtn) yeniKok.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    };
    kapsayici?.addEventListener?.('click', dersDegisTikla);

    if (!altKatalog && typeof globalThis.fetch === 'function') {
      void altKatalogHazirla().then(kat => {
        if (yokEdildi || !kat || !document.body?.contains?.(kok)) return;
        if (audio && (!audio.paused || (audio.currentTime || 0) > 0)) return;
        if (!altKonular(uniteId).length) return;
        const hedef = secenek?.aktifKayitId || altKonuBul(uniteId, secenek)?.id || kayit.id;
        const yeniSecenek = { ...secenek, aktifKayitId: hedef };
        const yeniHtml = konuIcinHtml(uniteId, yeniSecenek);
        if (!yeniHtml) return;
        temizle(kapsayici);
        const gecici = document.createElement('div');
        gecici.innerHTML = yeniHtml;
        const yeniKok = gecici.firstElementChild;
        if (!yeniKok) return;
        if (typeof kok.replaceWith === 'function') kok.replaceWith(yeniKok);
        else kok.parentNode?.replaceChild?.(yeniKok, kok);
        bagla(kapsayici, uniteId, yeniSecenek);
      });
    }

    const kontrol = {
      temizle: () => {
        yokEdildi = true;
        kapsayici?.removeEventListener?.('click', dersDegisTikla);
        document.removeEventListener?.('keydown', klavyeOk);
        videoDurdur();
        svgDurdur();
        if (blobUrl) { try { globalThis.URL.revokeObjectURL(blobUrl); } catch {} blobUrl = ''; }
      },
      konumaGit,
    };
    AKTIF_OTURUMLAR.set(kapsayici, kontrol);
    return kontrol;
  }

  function temizle(kapsayici) {
    const mevcut = kapsayici && AKTIF_OTURUMLAR.get(kapsayici);
    if (mevcut) {
      mevcut.temizle();
      AKTIF_OTURUMLAR.delete(kapsayici);
    }
    kapsayici?.querySelectorAll?.('video, audio').forEach(m => {
      try { m.pause?.(); } catch {}
    });
  }

  globalThis.animasyonOynatici = {
    ANIMASYONLAR,
    MEDYA_CACHE,
    SABLONLAR,
    OYUNCAKLAR,
    altKatalogHazirla,
    altKatalogEnjekteEt,
    altKonular,
    tumDersler,
    altKonuBul,
    konuBaslikEslesmesi,
    uniteIcinKayitlar,
    uniteIcinVar,
    veriOnbellekten,
    veriEnjekteEt,
    veriGetir,
    adimlariCikar,
    oyuncakKur,
    sahneBul,
    altyaziBul,
    boyutProjeksiyonu,
    konuIcinHtml,
    bagla,
    temizle,
  };
})();
