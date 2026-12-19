/* ==== config/ekonomi.js ==== */
/* Ekonomi ayarları: oyunun dengesini değiştirmek için önce bu dosyaya bakın. Tüm tutarlar TL ve gün bazındadır. */
(function (SM) {
  const C = (SM.C = SM.C || {});

  C.ayar = {
    surum: 1,
    baslangicParasi: 100,
    uyanikSaat: 16,
    satisKomisyonu: 0.04,        // ticaret pazarı satış komisyonu
    alisSpread: 0.01,
    borsaKomisyonu: 0.002,
    kurumlarVergisi: 0.15,       // işletme kârı üzerinden
    emlakKomisyonu: 0.03,
    emlakVergisiAylik: 0.0008,   // mülk değerinin aylık vergisi
    vadesizFaizGunluk: 0.0001,
    cevrimdisi: { azamiSaat: 12, saatBasinaGun: 2, asgariDakika: 3 },
    defterGun: 60, grafikGun: 120,
    yedekSayisi: 3,
  };

  /* Ekonomik döngü. etki: talep çarpanı, hisse: günlük piyasa sürüklenmesi, konut: günlük konut endeksi değişimi */
  C.evreler = {
    buyume:   { ad: 'Büyüme',    sure: [60, 110], talep: 1.08, hisse: 0.0027, konut: 0.0007, enf: 0.00028, faiz: 0.22, sonra: 'zirve',    renk: 'poz', ikon: 'trending-up', aciklama: 'Talep güçlü. İşletmeler ve hisseler için elverişli dönem.' },
    zirve:    { ad: 'Zirve',     sure: [18, 35],  talep: 1.16, hisse: 0.0007, konut: 0.0011, enf: 0.00055, faiz: 0.30, sonra: 'durgunluk', renk: 'alt', ikon: 'flame', aciklama: 'Fiyatlar şişti. Nakit biriktirmek ve kâr almak düşünülebilir.' },
    durgunluk:{ ad: 'Durgunluk', sure: [25, 50],  talep: 0.82, hisse: -0.0058, konut: -0.0012, enf: 0.00012, faiz: 0.34, sonra: 'toparlanma', renk: 'neg', ikon: 'trending-down', aciklama: 'Talep zayıf, fiyatlar düşüyor. Borçlu olanlar zorlanır.' },
    toparlanma:{ ad: 'Toparlanma', sure: [25, 45], talep: 0.97, hisse: 0.0045, konut: 0.0003, enf: 0.00016, faiz: 0.20, sonra: 'buyume', renk: 'poz', ikon: 'sunrise', aciklama: 'En kötüsü geride kaldı. Varlıklar hâlâ görece ucuz.' },
  };

  /* Şehirler: maas, yasam (maliyet), talep (işletme), bonus: işletme türü → talep çarpanı, urun: kategori → fiyat çarpanı */
  C.sehirler = {
    istanbul:  { ad: 'İstanbul',  maas: 1.18, yasam: 1.30, talep: 1.20, konut: 1.45, bonus: { teknoloji: 1.12, restoran: 1.08, lojistik: 1.05 }, urun: { kiyafet: 0.95 }, not: 'Yüksek maaş, yüksek masraf. En büyük pazar.' },
    ankara:    { ad: 'Ankara',    maas: 1.08, yasam: 1.05, talep: 1.05, konut: 1.05, bonus: { yazilim: 1.15, kahve: 1.08 }, urun: {}, not: 'Dengeli şehir. Ofis işleri ve yazılım güçlü.' },
    izmir:     { ad: 'İzmir',     maas: 1.03, yasam: 1.08, talep: 1.08, konut: 1.15, bonus: { kahve: 1.15, spor: 1.12 }, urun: { gida: 0.95 }, not: 'Mutlu şehir. Günlük mutluluk kaybı daha az.', mutluluk: 0.5 },
    antalya:   { ad: 'Antalya',   maas: 0.98, yasam: 1.05, talep: 1.06, konut: 1.10, bonus: { otel: 1.25, kiralama: 1.20, restoran: 1.08 }, urun: { gida: 0.92 }, not: 'Turizm merkezi. Otel ve araç kiralama için ideal.' },
    bursa:     { ad: 'Bursa',     maas: 1.02, yasam: 0.96, talep: 1.00, konut: 0.92, bonus: { fabrika: 1.20, yikama: 1.08 }, urun: { arac: 0.95, mobilya: 0.90 }, not: 'Sanayi kenti. Fabrika, mobilya ve araç ticareti.' },
    gaziantep: { ad: 'Gaziantep', maas: 0.92, yasam: 0.80, talep: 0.96, konut: 0.72, bonus: { restoran: 1.18, market: 1.10, fabrika: 1.08 }, urun: { gida: 0.90 }, not: 'Düşük yaşam maliyeti, güçlü gastronomi.' },
    trabzon:   { ad: 'Trabzon',   maas: 0.93, yasam: 0.84, talep: 0.95, konut: 0.80, bonus: { lojistik: 1.12, insaat: 1.12 }, urun: { koleksiyon: 0.95 }, not: 'Sakin ve uygun fiyatlı. İnşaat ve lojistikte fırsat.' },
  };

  C.profiller = {
    caliskan: { ad: 'Çalışkan',  ikon: 'hammer',     aciklama: 'Vardiyada %20 daha az enerji harcar.', enerji: 0.8 },
    tuccar:   { ad: 'Tüccar',    ikon: 'handshake',  aciklama: 'Satış komisyonu yarıya iner, depo +10.', komisyon: 0.5, depo: 10 },
    zeki:     { ad: 'Hızlı öğrenen', ikon: 'brain',  aciklama: 'Eğitimler ve beceriler %30 daha hızlı.', ogrenme: 1.3 },
    sosyal:   { ad: 'Sosyal',    ikon: 'users',      aciklama: 'Çalışan sadakati ve itibar daha hızlı artar.', sosyal: 1.3 },
    analist:  { ad: 'Analist',   ikon: 'chart-line', aciklama: 'Hisselerde adil değer aralığını görür, borsa komisyonu ödemez.', analiz: true },
    disiplin: { ad: 'Disiplinli', ikon: 'target',    aciklama: 'Stres birikimi %30 daha yavaş.', stres: 0.7 },
  };

  C.hedefler = {
    patron:  { ad: 'İş insanı',      ikon: 'briefcase', aciklama: 'İşletme kuruluş maliyeti %8 düşük.', kurulus: 0.92 },
    yatirim: { ad: 'Yatırımcı',      ikon: 'landmark',  aciklama: 'Temettü ve mevduat geliri %15 yüksek.', temettu: 1.15 },
    emlak:   { ad: 'Emlak kralı',    ikon: 'building-2', aciklama: 'Kira gelirleri %10 yüksek.', kira: 1.1 },
    kariyer: { ad: 'Profesyonel',    ikon: 'graduation-cap', aciklama: 'Maaşlar %12 yüksek.', maas: 1.12 },
    tuccar:  { ad: 'Tüccar',         ikon: 'store',     aciklama: 'Günlük toptan fırsat sayısı +1.', firsat: 1 },
  };

  /* İlerleme aşamaları. Koşul fonksiyonları motor/ilerleme.js içinde. */
  C.asamalar = [
    { ad: 'Hayatta kalma',     kosul: 'Oyuna başla', acar: 'Temel işler, gündelik işler, gıda ve kıyafet ticareti' },
    { ad: 'Çalışan',           kosul: 'Bir işe gir ve 2.500 TL servete ulaş', acar: 'Banka, eğitim, elektronik ve mobilya ticareti' },
    { ad: 'Küçük tüccar',      kosul: '10.000 TL servet ve 5 satış ya da 25.000 TL servet', acar: 'Borsa, telefon, bilgisayar ve koleksiyon ticareti' },
    { ad: 'Girişimci',         kosul: '35.000 TL servet', acar: 'Küçük işletmeler, ikinci el araç ticareti, işletme kredisi' },
    { ad: 'İşletme sahibi',    kosul: '150.000 TL servet ve bir işletme ya da 350.000 TL servet', acar: 'Gayrimenkul, şube açma, market ve restoran' },
    { ad: 'Milyoner',          kosul: '1 milyon TL servet', acar: 'Orta ölçekli işletmeler, altın ve gümüş, lüks eşya' },
    { ad: 'Yatırımcı',         kosul: '10 milyon TL servet', acar: 'Yatırım fonları, otel ve fabrika, ticari gayrimenkul' },
    { ad: 'Holding sahibi',    kosul: '100 milyon TL servet ve 4 işletme ya da 300 milyon TL servet', acar: 'Holding merkezi, şirket devralma, teknoloji şirketi' },
    { ad: 'Milyarder',         kosul: '1 milyar TL servet', acar: 'Gökdelen, özel jet, vakıf' },
    { ad: 'Dünyanın en zengini', kosul: 'Dünya sıralamasında 1. ol', acar: 'Efsane statüsü. Oyun devam eder.' },
  ];
})(globalThis.SM = globalThis.SM || {});
/* ==== config/kariyer.js ==== */
/* Meslekler, eğitimler ve gündelik işler. Yeni meslek eklemek için listeye bir satır eklemek yeterlidir. */
(function (SM) {
  const C = (SM.C = SM.C || {});
  C.beceriler = {
    guc:      { ad: 'Dayanıklılık', ikon: 'dumbbell' },
    iletisim: { ad: 'İletişim',     ikon: 'message-circle' },
    teknik:   { ad: 'Teknik',       ikon: 'wrench' },
    finans:   { ad: 'Finans',       ikon: 'calculator' },
    yonetim:  { ad: 'Yönetim',      ikon: 'crown' },
  };
  /* maas: günlük, saat, enerji, stres, kos: {egitim:[], beceri:{}, deneyim:{meslek:gün}}, b: geliştirdiği beceriler */
  C.meslekler = {
    temizlik:  { ad: 'Temizlik görevlisi', ikon: 'spray-can', maas: 560, saat: 7, enerji: 30, stres: 4, kos: {}, b: { guc: 1 }, unvan: ['Görevli', 'Kıdemli görevli', 'Ekip sorumlusu', 'Vardiya amiri', 'Bölge sorumlusu'] },
    garson:    { ad: 'Garson', ikon: 'utensils', maas: 580, saat: 8, enerji: 32, stres: 6, kos: {}, b: { iletisim: 1.1, guc: 0.3 }, bahsis: 0.35, unvan: ['Komi', 'Garson', 'Kıdemli garson', 'Şef garson', 'Salon müdürü'] },
    kurye:     { ad: 'Kurye', ikon: 'package', maas: 630, saat: 8, enerji: 36, stres: 6, kos: {}, b: { guc: 0.8, iletisim: 0.3 }, arac: 0.15, unvan: ['Yaya kurye', 'Kurye', 'Kıdemli kurye', 'Dağıtım sorumlusu', 'Operasyon şefi'] },
    insaat:    { ad: 'İnşaat işçisi', ikon: 'hard-hat', maas: 760, saat: 9, enerji: 46, stres: 6, kos: { beceri: { guc: 5 } }, b: { guc: 1.2, teknik: 0.5 }, unvan: ['İşçi', 'Kalfa yardımcısı', 'Kalfa', 'Usta', 'Ustabaşı'] },
    guvenlik:  { ad: 'Güvenlik görevlisi', ikon: 'shield', maas: 800, saat: 9, enerji: 26, stres: 5, kos: { egitim: ['guvenlik'] }, b: { guc: 0.6, iletisim: 0.5 }, unvan: ['Görevli', 'Kıdemli görevli', 'Vardiya amiri', 'Güvenlik şefi', 'Güvenlik müdürü'] },
    taksi:     { ad: 'Taksi şoförü', ikon: 'car-taxi-front', maas: 920, saat: 9, enerji: 32, stres: 9, kos: { egitim: ['ehliyet'] }, b: { iletisim: 0.8, finans: 0.3 }, bahsis: 0.2, unvan: ['Gündüz şoförü', 'Şoför', 'Kıdemli şoför', 'Durak sorumlusu', 'Filo şefi'] },
    satis:     { ad: 'Satış danışmanı', ikon: 'shopping-bag', maas: 860, saat: 8, enerji: 26, stres: 8, kos: { beceri: { iletisim: 10 } }, b: { iletisim: 1.1, finans: 0.6 }, prim: 0.4, unvan: ['Danışman', 'Kıdemli danışman', 'Takım lideri', 'Mağaza müdürü', 'Bölge müdürü'] },
    tamirci:   { ad: 'Tamirci', ikon: 'wrench', maas: 980, saat: 8, enerji: 34, stres: 6, kos: { beceri: { teknik: 8 } }, b: { teknik: 1.2, guc: 0.3 }, unvan: ['Çırak', 'Kalfa', 'Usta', 'Baş usta', 'Servis müdürü'] },
    muhasebe:  { ad: 'Muhasebeci', ikon: 'calculator', maas: 1500, saat: 8, enerji: 24, stres: 9, kos: { egitim: ['isletme'] }, b: { finans: 1.2 }, unvan: ['Stajyer', 'Muhasebeci', 'Uzman', 'Muhasebe müdürü', 'Mali işler direktörü'] },
    yazilim:   { ad: 'Yazılımcı', ikon: 'code', maas: 2100, saat: 8, enerji: 24, stres: 10, kos: { egitim: ['kodlama'] }, b: { teknik: 1.2 }, unvan: ['Stajyer', 'Geliştirici', 'Kıdemli geliştirici', 'Takım lideri', 'Baş mimar'] },
    muhendis:  { ad: 'Mühendis', ikon: 'drafting-compass', maas: 2500, saat: 8, enerji: 26, stres: 9, kos: { egitim: ['muhendislik'] }, b: { teknik: 1, yonetim: 0.5 }, unvan: ['Mühendis', 'Uzman mühendis', 'Proje lideri', 'Şantiye şefi', 'Teknik direktör'] },
    doktor:    { ad: 'Doktor', ikon: 'stethoscope', maas: 4200, saat: 9, enerji: 36, stres: 14, kos: { egitim: ['tip'] }, b: { iletisim: 0.6, teknik: 0.8 }, unvan: ['Pratisyen', 'Asistan', 'Uzman', 'Doçent', 'Başhekim'] },
    yonetici:  { ad: 'Yönetici', ikon: 'user-cog', maas: 3600, saat: 9, enerji: 28, stres: 13, kos: { egitim: ['isletme'], beceri: { yonetim: 20 } }, b: { yonetim: 1.1, iletisim: 0.5 }, unvan: ['Şef', 'Müdür yardımcısı', 'Müdür', 'Kıdemli müdür', 'Direktör'] },
    gm:        { ad: 'Genel müdür', ikon: 'crown', maas: 9500, saat: 10, enerji: 34, stres: 18, kos: { egitim: ['mba'], beceri: { yonetim: 45 }, deneyim: { yonetici: 60 } }, b: { yonetim: 1.2, finans: 0.8 }, unvan: ['Genel müdür', 'Kıdemli GM', 'Grup başkanı', 'İcra kurulu üyesi', 'CEO'] },
    girisimci: { ad: 'Girişimci', ikon: 'rocket', maas: 700, saat: 8, enerji: 28, stres: 10, kos: { isletme: 1 }, b: { yonetim: 1, finans: 0.6, iletisim: 0.4 }, girisim: true, unvan: ['Kurucu', 'Girişimci', 'Seri girişimci', 'Sektör lideri', 'Vizyoner'] },
  };
  C.terfiXp = [0, 12, 40, 100, 220];        // o kademe için gereken çalışılmış gün puanı
  C.terfiMaas = [1, 1.18, 1.42, 1.75, 2.2];

  /* Eğitimler: saat toplam ders saatidir; her çalışma 3 saattir. */
  C.egitimler = {
    ehliyet:     { ad: 'Sürücü kursu', ikon: 'id-card', fiyat: 2800, saat: 12, b: {}, asama: 0, aciklama: 'Taksi şoförlüğü ve motorlu araçlar için gerekli.' },
    guvenlik:    { ad: 'Güvenlik sertifikası', ikon: 'shield', fiyat: 1400, saat: 12, b: { guc: 3 }, asama: 0, aciklama: 'Güvenlik görevlisi olmanı sağlar.' },
    ilkyardim:   { ad: 'İlk yardım', ikon: 'heart-pulse', fiyat: 900, saat: 6, b: { iletisim: 2 }, asama: 1, aciklama: 'Sağlık kayıplarını azaltır.' },
    satisteknik: { ad: 'Satış teknikleri', ikon: 'messages-square', fiyat: 1800, saat: 9, b: { iletisim: 8, finans: 3 }, asama: 1, aciklama: 'Ticaret satış fiyatların %2 artar.' },
    teknikkurs:  { ad: 'Teknik servis kursu', ikon: 'cpu', fiyat: 2200, saat: 12, b: { teknik: 10 }, asama: 1, aciklama: 'Tamirci olmak için hızlı yol.' },
    kodlama:     { ad: 'Yazılım kampı', ikon: 'code', fiyat: 16000, saat: 60, b: { teknik: 12 }, asama: 1, aciklama: 'Yazılımcı olmanı sağlar. Yazılım ve teknoloji şirketlerine katkı verir.' },
    isletme:     { ad: 'İşletme diploması', ikon: 'book-open', fiyat: 14000, saat: 75, b: { finans: 12, yonetim: 10 }, asama: 1, aciklama: 'Muhasebeci ve yönetici olma yolunu açar.' },
    muhendislik: { ad: 'Mühendislik diploması', ikon: 'drafting-compass', fiyat: 26000, saat: 105, b: { teknik: 18 }, asama: 1, aciklama: 'Mühendis olmanı sağlar.' },
    tip:         { ad: 'Tıp diploması', ikon: 'stethoscope', fiyat: 60000, saat: 180, b: { teknik: 12, iletisim: 10 }, asama: 2, aciklama: 'Uzun ve pahalı ama en sağlam maaşlardan biri.' },
    yatirimkurs: { ad: 'Finansal analiz', ikon: 'chart-candlestick', fiyat: 8500, saat: 30, b: { finans: 12 }, asama: 2, aciklama: 'Hisselerin adil değer aralığını gösterir.' },
    liderlik:    { ad: 'Liderlik programı', ikon: 'users', fiyat: 24000, saat: 36, b: { yonetim: 14, iletisim: 4 }, asama: 3, aciklama: 'Tüm işletmelerde çalışan verimi %4 artar.' },
    mba:         { ad: 'MBA', ikon: 'graduation-cap', fiyat: 140000, saat: 90, b: { yonetim: 18, finans: 12 }, asama: 4, on: ['isletme'], aciklama: 'Genel müdürlük kapısı. İşletme giderleri %2 azalır.' },
  };

  /* Gündelik işler: her gün birkaçı çıkar. nadir: düşük olasılıklı, yüksek ödemeli */
  C.gundelikler = [
    { id: 'tasima', ad: 'Ev taşımaya yardım', ucret: 330, saat: 4, enerji: 22, b: { guc: 0.6 } },
    { id: 'kopek', ad: 'Köpek gezdirme', ucret: 170, saat: 2, enerji: 8, b: { guc: 0.2 }, mutluluk: 4 },
    { id: 'anket', ad: 'Anket doldurma', ucret: 110, saat: 2, enerji: 5, b: { iletisim: 0.2 } },
    { id: 'pazar', ad: 'Pazar tezgâhında satış', ucret: 300, saat: 4, enerji: 16, b: { iletisim: 0.7 } },
    { id: 'boya', ad: 'Duvar boyama', ucret: 420, saat: 5, enerji: 26, b: { teknik: 0.5, guc: 0.3 } },
    { id: 'ders', ad: 'Ödev için özel ders', ucret: 260, saat: 2, enerji: 8, b: { iletisim: 0.6 }, kos: { iletisim: 8 } },
    { id: 'telefon', ad: 'Telefon ekranı değişimi', ucret: 480, saat: 2, enerji: 8, b: { teknik: 0.8 }, kos: { teknik: 8 } },
    { id: 'hesap', ad: 'Esnafın defterini düzenleme', ucret: 640, saat: 3, enerji: 10, b: { finans: 0.9 }, kos: { finans: 12 } },
    { id: 'site', ad: 'Küçük web sitesi yapımı', ucret: 1900, saat: 5, enerji: 14, b: { teknik: 1.2 }, kos: { teknik: 22 } },
    { id: 'danis', ad: 'Yönetim danışmanlığı', ucret: 3800, saat: 4, enerji: 14, b: { yonetim: 1.2 }, kos: { yonetim: 25 } },
    { id: 'vip', ad: 'Ünlü bir konuğa refakat', ucret: 2600, saat: 5, enerji: 16, b: { iletisim: 1.5 }, nadir: true },
    { id: 'film', ad: 'Film setinde figüranlık', ucret: 1700, saat: 6, enerji: 14, b: { iletisim: 0.8 }, mutluluk: 10, nadir: true },
    { id: 'acil', ad: 'Acil gece teslimatı', ucret: 1900, saat: 4, enerji: 28, b: { guc: 0.8 }, nadir: true },
    { id: 'mezat', ad: 'Müzayede için ürün ayıklama', ucret: 3200, saat: 6, enerji: 18, b: { finans: 1.5 }, nadir: true, kos: { finans: 6 } },
  ];
})(globalThis.SM = globalThis.SM || {});
/* ==== config/ticaret.js ==== */
/* Ürün kategorileri ve ürünler. bozulma: günlük kayıp oranı, eskime: günlük değer kaybı, hacim: depo birimi, derinlik: fiyatı zorlamadan günlük alınıp satılabilen adet */
(function (SM) {
  const C = (SM.C = SM.C || {});
  C.kategoriler = {
    gida:       { ad: 'Gıda', ikon: 'apple', asama: 0, oyn: 0.055, evre: 0.1 },
    kiyafet:    { ad: 'Kıyafet', ikon: 'shirt', asama: 0, oyn: 0.05, evre: 0.4 },
    elektronik: { ad: 'Elektronik', ikon: 'headphones', asama: 1, oyn: 0.045, evre: 0.6 },
    mobilya:    { ad: 'Mobilya', ikon: 'armchair', asama: 1, oyn: 0.035, evre: 0.7 },
    telefon:    { ad: 'Telefon', ikon: 'smartphone', asama: 2, oyn: 0.042, evre: 0.6 },
    bilgisayar: { ad: 'Bilgisayar', ikon: 'laptop', asama: 2, oyn: 0.04, evre: 0.6 },
    koleksiyon: { ad: 'Koleksiyon', ikon: 'gem', asama: 2, oyn: 0.07, evre: 1.0 },
    arac:       { ad: 'İkinci el araç', ikon: 'car', asama: 3, oyn: 0.03, evre: 0.9 },
  };
  C.urunler = {
    simit:    { ad: 'Simit tepsisi', k: 'gida', fiyat: 28, hacim: 0.5, derinlik: 60, bozulma: 0.25 },
    meyve:    { ad: 'Meyve kasası', k: 'gida', fiyat: 85, hacim: 1, derinlik: 50, bozulma: 0.10 },
    kahvec:   { ad: 'Kahve çekirdeği', k: 'gida', fiyat: 240, hacim: 1, derinlik: 45, bozulma: 0.01 },
    tisort:   { ad: 'Tişört', k: 'kiyafet', fiyat: 110, hacim: 0.5, derinlik: 60, eskime: 0.002 },
    ayakkabi: { ad: 'Spor ayakkabı', k: 'kiyafet', fiyat: 720, hacim: 1, derinlik: 35, eskime: 0.003 },
    mont:     { ad: 'Kışlık mont', k: 'kiyafet', fiyat: 1150, hacim: 1.5, derinlik: 28, eskime: 0.003 },
    kulaklik: { ad: 'Kablosuz kulaklık', k: 'elektronik', fiyat: 850, hacim: 0.5, derinlik: 40, eskime: 0.003 },
    konsol:   { ad: 'Oyun konsolu', k: 'elektronik', fiyat: 14500, hacim: 2, derinlik: 14, eskime: 0.002 },
    tv:       { ad: 'Akıllı televizyon', k: 'elektronik', fiyat: 18500, hacim: 5, derinlik: 12, eskime: 0.002 },
    sandalye: { ad: 'Çalışma sandalyesi', k: 'mobilya', fiyat: 1600, hacim: 3, derinlik: 26 },
    masa:     { ad: 'Yemek masası', k: 'mobilya', fiyat: 6200, hacim: 6, derinlik: 16 },
    koltuk:   { ad: 'Koltuk takımı', k: 'mobilya', fiyat: 24000, hacim: 12, derinlik: 10 },
    giristel: { ad: 'Giriş seviyesi telefon', k: 'telefon', fiyat: 6800, hacim: 0.5, derinlik: 28, eskime: 0.003 },
    ustel:    { ad: 'Üst seviye telefon', k: 'telefon', fiyat: 42000, hacim: 0.5, derinlik: 14, eskime: 0.003 },
    ofispc:   { ad: 'Ofis bilgisayarı', k: 'bilgisayar', fiyat: 15500, hacim: 2, derinlik: 18, eskime: 0.002 },
    oyunpc:   { ad: 'Oyuncu bilgisayarı', k: 'bilgisayar', fiyat: 48000, hacim: 3, derinlik: 10, eskime: 0.002 },
    sunucu:   { ad: 'Sunucu kabini', k: 'bilgisayar', fiyat: 210000, hacim: 10, derinlik: 5, eskime: 0.002 },
    pul:      { ad: 'Nadir pul serisi', k: 'koleksiyon', fiyat: 3400, hacim: 0.2, derinlik: 16 },
    saat:     { ad: 'Antika cep saati', k: 'koleksiyon', fiyat: 26000, hacim: 0.3, derinlik: 8 },
    tablo:    { ad: 'Yağlı boya tablo', k: 'koleksiyon', fiyat: 340000, hacim: 3, derinlik: 4 },
    sehirici: { ad: 'Şehir içi hatchback', k: 'arac', fiyat: 165000, hacim: 15, derinlik: 6, eskime: 0.0006 },
    ticari:   { ad: 'Hafif ticari', k: 'arac', fiyat: 290000, hacim: 20, derinlik: 5, eskime: 0.0006 },
    klasik:   { ad: 'Klasik otomobil', k: 'arac', fiyat: 950000, hacim: 20, derinlik: 3 },
  };
  C.depolar = [
    { ad: 'Sırt çantası', kapasite: 20, kurulum: 0, kira: 0 },
    { ad: 'Küçük kiler', kapasite: 60, kurulum: 2500, kira: 40 },
    { ad: 'Garaj deposu', kapasite: 180, kurulum: 14000, kira: 160 },
    { ad: 'Ticari depo', kapasite: 600, kurulum: 90000, kira: 650 },
    { ad: 'Lojistik merkezi', kapasite: 2400, kurulum: 650000, kira: 3200 },
  ];
})(globalThis.SM = globalThis.SM || {});
/* ==== config/isletme.js ==== */
/* İşletme türleri. maliyet: kuruluş, net: ortalama koşullarda günlük net kâr hedefi, mus: günlük müşteri,
   slot: kilit personel sayısı, ekip: her kilit personelin temsil ettiği kişi, mal/kira/bakim/personel: ciroya oran, buyume: potansiyel (1-5) */
(function (SM) {
  const C = (SM.C = SM.C || {});
  C.isletmeler = {
    bufe:      { ad: 'Büfe', ikon: 'store', asama: 3, maliyet: 32000, net: 560, mus: 85, slot: 1, ekip: 1, mal: .42, kira: .10, bakim: .03, per: .22, buyume: 1, art: 'dukkan', renk: '#c9912f', ozellik: 'Krizlere dayanıklı', kriz: .4, isim: ['Köşe Büfe', 'Durak Büfe', 'Gece Gündüz'] },
    berber:    { ad: 'Berber', ikon: 'scissors', asama: 3, maliyet: 60000, net: 980, mus: 24, slot: 2, ekip: 1, mal: .10, kira: .14, bakim: .04, per: .42, buyume: 1, art: 'dukkan', renk: '#a8443e', ozellik: 'Sadık müşteri, yavaş itibar kaybı', kriz: .4, sadik: .6, isim: ['Ustura', 'Makas Sanat', 'Beyefendi'] },
    kahve:     { ad: 'Kahve dükkânı', ikon: 'coffee', asama: 3, maliyet: 92000, net: 1500, mus: 130, slot: 2, ekip: 1, mal: .30, kira: .16, bakim: .04, per: .24, buyume: 3, art: 'dukkan', renk: '#7a5236', ozellik: 'Reklama iki kat duyarlı', reklam: 2, kriz: 1, isim: ['Fincan', 'Üçüncü Dalga', 'Kavruk'] },
    telefoncu: { ad: 'Telefon mağazası', ikon: 'smartphone', asama: 3, maliyet: 190000, net: 2800, mus: 16, slot: 2, ekip: 1, mal: .62, kira: .06, bakim: .02, per: .10, buyume: 2, art: 'dukkan', renk: '#2f6fb0', ozellik: 'Telefon fiyatları yükselince kâr artar', kriz: 1.1, urun: 'telefon', isim: ['Ekran Mobil', 'Hat Çekiyor', 'Cepçi'] },
    yikama:    { ad: 'Oto yıkama', ikon: 'car', asama: 4, maliyet: 240000, net: 3400, mus: 45, slot: 2, ekip: 2, mal: .14, kira: .14, bakim: .10, per: .34, buyume: 1, art: 'garaj', renk: '#2b8c9c', ozellik: 'Düşük yönetim ihtiyacı', yonetim: .5, kriz: .8, isim: ['Köpük Oto', 'Pırıl', 'Damla Yıkama'] },
    market:    { ad: 'Market', ikon: 'shopping-cart', asama: 4, maliyet: 340000, net: 4700, mus: 420, slot: 3, ekip: 2, mal: .66, kira: .05, bakim: .02, per: .09, buyume: 3, art: 'dukkan', renk: '#2f8f5b', ozellik: 'Krizde talep artar', kriz: -.3, isim: ['Bereket Market', 'Mahalle Market', 'Yeşil Sepet'] },
    restoran:  { ad: 'Restoran', ikon: 'chef-hat', asama: 4, maliyet: 580000, net: 8200, mus: 110, slot: 4, ekip: 2, mal: .34, kira: .11, bakim: .04, per: .27, buyume: 3, art: 'dukkan', renk: '#9c3b4e', ozellik: 'İtibara çok duyarlı', itibar: 1.6, kriz: 1.3, isim: ['Sofra', 'Ocakbaşı 34', 'Lezzet Konağı'] },
    spor:      { ad: 'Spor salonu', ikon: 'dumbbell', asama: 5, maliyet: 950000, net: 12500, mus: 260, slot: 3, ekip: 3, mal: .05, kira: .24, bakim: .12, per: .28, buyume: 2, art: 'garaj', renk: '#5a4fa3', ozellik: 'Abonelik: dalgalanma düşük', dalga: .3, kriz: .9, isim: ['Forma', 'Demir Kulüp', 'Nabız'] },
    kiralama:  { ad: 'Araç kiralama şirketi', ikon: 'key-round', asama: 5, maliyet: 2100000, net: 26000, mus: 60, slot: 3, ekip: 4, mal: .22, kira: .10, bakim: .22, per: .18, buyume: 2, art: 'garaj', renk: '#32658f', ozellik: 'Bakım kritik', bakimKritik: 1.8, kriz: 1.2, isim: ['Yol Arkadaşı', 'Anahtar Rent', 'Rota Kiralama'] },
    yazilim:   { ad: 'Yazılım şirketi', ikon: 'code', asama: 5, maliyet: 3200000, net: 39000, mus: 12, slot: 5, ekip: 3, mal: .04, kira: .07, bakim: .03, per: .56, buyume: 5, art: 'ofis', renk: '#2c7a8f', ozellik: 'Çalışan becerisi belirleyici', beceri: 1.6, kriz: .7, isim: ['Kodhane', 'Bit Atölyesi', 'Satır Yazılım'] },
    lojistik:  { ad: 'Lojistik firması', ikon: 'truck', asama: 5, maliyet: 4800000, net: 56000, mus: 190, slot: 4, ekip: 8, mal: .30, kira: .07, bakim: .16, per: .23, buyume: 3, art: 'fabrika', renk: '#b0702c', ozellik: 'Depo ve ticaret maliyetini düşürür', kriz: 1, isim: ['Hızır Lojistik', 'Rota Nakliyat', 'Köprü Kargo'] },
    otel:      { ad: 'Otel', ikon: 'hotel', asama: 6, maliyet: 19000000, net: 205000, mus: 140, slot: 5, ekip: 20, mal: .20, kira: .10, bakim: .14, per: .32, buyume: 3, art: 'otel', renk: '#8a6d3b', ozellik: 'Yaz sezonunda talep patlar', sezon: true, kriz: 1.4, isim: ['Mavi Koy Otel', 'Grand Servet', 'Liman Palas'] },
    fabrika:   { ad: 'Fabrika', ikon: 'factory', asama: 6, maliyet: 32000000, net: 320000, mus: 900, slot: 5, ekip: 60, mal: .48, kira: .04, bakim: .10, per: .16, buyume: 4, art: 'fabrika', renk: '#5d6f80', ozellik: 'Market ve mağazaların maliyetini düşürür', kriz: 1.2, isim: ['Anadolu Üretim', 'Çelik Üretim', 'Öz Sanayi'] },
    insaat:    { ad: 'İnşaat şirketi', ikon: 'hard-hat', asama: 6, maliyet: 64000000, net: 640000, mus: 8, slot: 5, ekip: 80, mal: .46, kira: .03, bakim: .08, per: .20, buyume: 4, art: 'fabrika', renk: '#c27c2c', ozellik: 'Mülk yenileme %30 ucuz, konut döngüsüne bağlı', konut: true, kriz: 1.7, isim: ['Temel Yapı', 'Kule İnşaat', 'Kale Grup'] },
    teknoloji: { ad: 'Teknoloji şirketi', ikon: 'cpu', asama: 7, maliyet: 160000000, net: 1500000, mus: 5000, slot: 6, ekip: 60, mal: .12, kira: .05, bakim: .06, per: .46, buyume: 5, art: 'ofis', renk: '#3558a8', ozellik: 'En yüksek büyüme potansiyeli, sert dalgalanma', dalga: 1.8, beceri: 1.4, kriz: 1.1, isim: ['Ufuk Teknoloji', 'Kuanta', 'Nova Sistemleri'] },
  };
  /* Seviye: müşteri ve kapasite çarpanı, sepet çarpanı, yükseltme maliyeti (kuruluşa oran), azami şube */
  C.seviyeler = [
    { ad: 'Başlangıç', mus: 1, sepet: 1, maliyet: 0, sube: 3 },
    { ad: 'Gelişen', mus: 1.25, sepet: 1.03, maliyet: .7, sube: 6 },
    { ad: 'Kurumsal', mus: 1.55, sepet: 1.06, maliyet: 1.5, sube: 12 },
    { ad: 'Lider', mus: 1.95, sepet: 1.1, maliyet: 2.8, sube: 25 },
    { ad: 'Simge', mus: 2.45, sepet: 1.15, maliyet: 5, sube: 50 },
  ];
  C.fiyatPolitikasi = {
    ucuz:   { ad: 'Uygun', sepet: .94, talep: 1.2, itibar: -4 },
    normal: { ad: 'Dengeli', sepet: 1, talep: 1, itibar: 0 },
    yuksek: { ad: 'Premium', sepet: 1.1, talep: .78, itibar: 3, esik: 60, mal: 1.05 },
  };
  C.reklamlar = [ { ad: 'Yok', oran: 0, etki: 0 }, { ad: 'Yerel', oran: .03, etki: .07 }, { ad: 'Şehir', oran: .07, etki: .14 }, { ad: 'Ulusal', oran: .13, etki: .21 } ];
  C.bakimlar = [ { ad: 'Minimum', oran: .4, hiz: -.9 }, { ad: 'Standart', oran: 1, hiz: .5 }, { ad: 'Özenli', oran: 1.6, hiz: 1.6 } ];
  C.holding = {
    kurulus: 25000000,
    birimler: {
      satinalma: { ad: 'Ortak satın alma', ikon: 'package-check', etki: 'Mal maliyeti seviye başına −%1,5', azami: 10 },
      merkez:    { ad: 'Yönetim merkezi', ikon: 'building-2', etki: 'Tüm işletmelerde yönetim ve verim +%2', azami: 10 },
      marka:     { ad: 'Kurumsal marka', ikon: 'badge-check', etki: 'Talep seviye başına +%2,5', azami: 10 },
      arge:      { ad: 'Ar-Ge', ikon: 'flask-conical', etki: 'Müşteri başı gelir +%2,5', azami: 10 },
      hukuk:     { ad: 'Hukuk ve vergi', ikon: 'scale', etki: 'Vergi −%0,6 puan, olay zararı −%5', azami: 10 },
    },
    temel: 15000000, carpan: 2.1,
  };
  C.calisanAdlari = { on: ['Ayşe', 'Mehmet', 'Elif', 'Murat', 'Zeynep', 'Emre', 'Derya', 'Kerem', 'Selin', 'Onur', 'Buse', 'Tolga', 'Ceren', 'Hakan', 'İrem', 'Barış', 'Gizem', 'Serkan', 'Melis', 'Cem', 'Nazlı', 'Volkan', 'Esra', 'Yusuf', 'Pelin', 'Okan', 'Sude', 'Kaan', 'Leyla', 'Umut'],
    soy: ['Aksu', 'Demirel', 'Korkut', 'Yalın', 'Sezer', 'Ünal', 'Taşkın', 'Erdem', 'Güneş', 'Bulut', 'Karaca', 'Toprak', 'Işık', 'Duman', 'Özgür', 'Sarı', 'Tekin', 'Uçar', 'Kaya', 'Arslan'] };
})(globalThis.SM = globalThis.SM || {});
/* ==== config/yatirim.js ==== */
/* Kurgusal yatırım araçları ve gayrimenkul. Gerçek kurum veya piyasa ile ilgisi yoktur. */
(function (SM) {
  const C = (SM.C = SM.C || {});
  C.sektorler = {
    teknoloji: { ad: 'Teknoloji', ikon: 'cpu' }, enerji: { ad: 'Enerji', ikon: 'zap' }, otomotiv: { ad: 'Otomotiv', ikon: 'car' },
    banka: { ad: 'Bankacılık', ikon: 'landmark' }, emtia: { ad: 'Değerli metal', ikon: 'coins' }, fon: { ad: 'Fon', ikon: 'chart-pie' },
  };
  /* fiyat: başlangıç, oyn: günlük oynaklık, beta: piyasa duyarlılığı, tem: yıllık temettü verimi, hacim: günlük derinlik (TL) */
  C.hisseler = {
    NVTK: { ad: 'Novatek Yazılım', s: 'teknoloji', fiyat: 84, oyn: .026, beta: 1.4, tem: 0, hacim: 4e8 },
    BLUT: { ad: 'Bulutas Veri', s: 'teknoloji', fiyat: 212, oyn: .029, beta: 1.6, tem: 0, hacim: 6e8 },
    ROBA: { ad: 'Roba Robotik', s: 'teknoloji', fiyat: 37, oyn: .033, beta: 1.5, tem: 0, hacim: 2e8 },
    CIPM: { ad: 'Çipmar Yarı İletken', s: 'teknoloji', fiyat: 146, oyn: .028, beta: 1.5, tem: .01, hacim: 5e8 },
    GNRG: { ad: 'Güneşer Enerji', s: 'enerji', fiyat: 58, oyn: .019, beta: .9, tem: .05, hacim: 5e8 },
    RUZG: { ad: 'Rüzgârlı Elektrik', s: 'enerji', fiyat: 41, oyn: .02, beta: .8, tem: .055, hacim: 3e8 },
    PTRN: { ad: 'Petrona Rafineri', s: 'enerji', fiyat: 173, oyn: .021, beta: 1, tem: .07, hacim: 8e8 },
    OTOK: { ad: 'Anka Otomotiv', s: 'otomotiv', fiyat: 96, oyn: .022, beta: 1.2, tem: .035, hacim: 5e8 },
    VOLT: { ad: 'Voltara Elektrikli Araç', s: 'otomotiv', fiyat: 64, oyn: .031, beta: 1.6, tem: 0, hacim: 4e8 },
    LAST: { ad: 'Lastur Lastik', s: 'otomotiv', fiyat: 29, oyn: .018, beta: .9, tem: .05, hacim: 2e8 },
    ANBK: { ad: 'Anadolya Bank', s: 'banka', fiyat: 47, oyn: .018, beta: 1.2, tem: .08, hacim: 9e8 },
    MRBK: { ad: 'Marmarin Bank', s: 'banka', fiyat: 72, oyn: .019, beta: 1.2, tem: .07, hacim: 8e8 },
    KRDF: { ad: 'Kredifin Katılım', s: 'banka', fiyat: 21, oyn: .023, beta: 1.3, tem: .06, hacim: 3e8 },
    ALTN: { ad: 'Altın (gram)', s: 'emtia', fiyat: 2400, oyn: .009, beta: -.45, tem: 0, hacim: 4e9, asama: 5 },
    GUMS: { ad: 'Gümüş (gram)', s: 'emtia', fiyat: 31, oyn: .016, beta: -.15, tem: 0, hacim: 1e9, asama: 5 },
    ENDX: { ad: 'Endeks Fonu', s: 'fon', fiyat: 100, oyn: .004, beta: 1, tem: .03, hacim: 2e10, asama: 6, sepet: 'hisse' },
    DNGE: { ad: 'Denge Fonu', s: 'fon', fiyat: 100, oyn: .003, beta: .35, tem: .06, hacim: 2e10, asama: 6, sepet: 'denge' },
    TEKF: { ad: 'Yenilik Fonu', s: 'fon', fiyat: 100, oyn: .006, beta: 1.45, tem: 0, hacim: 1e10, asama: 6, sepet: 'teknoloji' },
  };

  /* kira: günlük brüt verim, bos: boş kalma eğilimi, bakim: günlük değer oranı, konut: oturulabilir */
  C.mulkler = {
    kucuk:    { ad: 'Küçük daire', ikon: 'door-open', fiyat: 480000, kira: 0.00237, bos: .10, bakim: .00010, konut: 2, asama: 4, art: 'apartman' },
    normal:   { ad: 'Normal daire', ikon: 'house', fiyat: 1150000, kira: 0.00225, bos: .09, bakim: .00010, konut: 3, asama: 4, art: 'apartman' },
    mustakil: { ad: 'Müstakil ev', ikon: 'house-plus', fiyat: 3200000, kira: 0.00205, bos: .12, bakim: .00013, konut: 4, asama: 5, art: 'ev' },
    villa:    { ad: 'Villa', ikon: 'trees', fiyat: 14000000, kira: 0.00195, bos: .16, bakim: .00016, konut: 5, asama: 5, art: 'villa' },
    rezidans: { ad: 'Lüks rezidans', ikon: 'sparkles', fiyat: 36000000, kira: 0.00200, bos: .15, bakim: .00014, konut: 6, asama: 6, art: 'ofis' },
    apartman: { ad: 'Apartman', ikon: 'building', fiyat: 22000000, kira: 0.00275, bos: .07, bakim: .00016, asama: 6, art: 'apartman' },
    ismerkezi:{ ad: 'İş merkezi', ikon: 'building-2', fiyat: 120000000, kira: 0.00305, bos: .13, bakim: .00017, asama: 6, art: 'ofis' },
    avm:      { ad: 'Alışveriş merkezi', ikon: 'shopping-bag', fiyat: 850000000, kira: 0.00338, bos: .12, bakim: .00022, asama: 7, art: 'avm' },
    gokdelen: { ad: 'Gökdelen', ikon: 'building-2', fiyat: 4200000000, kira: 0.00350, bos: .10, bakim: .00020, asama: 8, art: 'gokdelen' },
  };
  C.semtler = ['Çınaraltı', 'Yeni Mahalle', 'Sahil Yolu', 'Bahçelievler', 'Kuleli', 'Taşköprü', 'Merkez', 'Fenerönü', 'Gülbahçe', 'Tepeüstü'];
  C.krediTurleri = {
    ihtiyac: { ad: 'İhtiyaç kredisi', ikon: 'wallet', asama: 1, marj: .012, vadeler: [3, 6, 12], aciklama: 'Gelirine göre limit.' },
    isletme: { ad: 'İşletme finansmanı', ikon: 'briefcase', asama: 3, marj: .006, vadeler: [6, 12, 24], aciklama: 'Servet ve işletme değerine göre daha yüksek limit, daha düşük faiz.' },
  };
  C.mevduatlar = [ { gun: 15, carpan: .8 }, { gun: 30, carpan: .95 }, { gun: 90, carpan: 1.1 }, { gun: 180, carpan: 1.2 } ];
})(globalThis.SM = globalThis.SM || {});
/* ==== config/yasam.js ==== */
/* Yaşam: beslenme, barınma, aktiviteler, araçlar, lüks eşyalar, güvenceler */
(function (SM) {
  const C = (SM.C = SM.C || {});
  C.beslenme = {
    ekonomik: { ad: 'Ekonomik', fiyat: 60, aclik: 62, saglik: -.5, mutluluk: -.8 },
    dengeli:  { ad: 'Dengeli', fiyat: 140, aclik: 80, saglik: .6, mutluluk: .2 },
    gurme:    { ad: 'Gurme', fiyat: 520, aclik: 92, saglik: .9, mutluluk: 1.6 },
    sef:      { ad: 'Özel şef', fiyat: 4500, aclik: 100, saglik: 1.6, mutluluk: 2.6, asama: 5 },
  };
  /* Kiralık barınma. konfor: uykuda toparlanma ve mutluluk */
  C.evler = {
    pansiyon: { ad: 'Pansiyon odası', kira: 55, konfor: 0, prestij: 0 },
    oda:      { ad: 'Kiralık oda', kira: 120, konfor: 1, prestij: 0 },
    daire:    { ad: 'Kiralık daire', kira: 300, konfor: 2, prestij: 2 },
    modern:   { ad: 'Modern daire', kira: 850, konfor: 3, prestij: 6, asama: 3 },
    luks:     { ad: 'Kiralık rezidans', kira: 4200, konfor: 4, prestij: 18, asama: 5 },
  };
  C.aktiviteler = {
    dinlen: { ad: 'Dinlen', ikon: 'sofa', saat: 2, fiyat: 0, e: { enerji: 14, stres: -7 } },
    yemek:  { ad: 'Dışarıda yemek', ikon: 'utensils', saat: 1, fiyat: 180, e: { aclik: 35, mutluluk: 4, sosyal: 3 } },
    spor:   { ad: 'Spor yap', ikon: 'dumbbell', saat: 2, fiyat: 40, e: { enerji: -10, saglik: 5, stres: -9, mutluluk: 2 }, b: { guc: .4 } },
    yuruyus:{ ad: 'Sahilde yürüyüş', ikon: 'footprints', saat: 1, fiyat: 0, e: { enerji: -3, stres: -4, saglik: 1, mutluluk: 1 } },
    kitap:  { ad: 'Kitap oku', ikon: 'book-open', saat: 2, fiyat: 25, e: { stres: -5, mutluluk: 1 }, b: { finans: .25, yonetim: .25 } },
    arkadas:{ ad: 'Arkadaşlarla buluş', ikon: 'users', saat: 3, fiyat: 160, e: { sosyal: 22, mutluluk: 7, stres: -6, enerji: -5 }, b: { iletisim: .3 } },
    sinema: { ad: 'Sinema', ikon: 'film', saat: 3, fiyat: 140, e: { mutluluk: 9, stres: -6, sosyal: 4 } },
    konser: { ad: 'Konser', ikon: 'music', saat: 4, fiyat: 650, e: { mutluluk: 16, stres: -10, sosyal: 10, enerji: -10 } },
    doktor: { ad: 'Doktor kontrolü', ikon: 'stethoscope', saat: 2, fiyat: 600, e: { saglik: 24, stres: -2 } },
    spa:    { ad: 'Spa günü', ikon: 'bath', saat: 4, fiyat: 2200, e: { stres: -28, saglik: 5, mutluluk: 9, enerji: 15 }, asama: 3 },
    davet:  { ad: 'İş dünyası daveti', ikon: 'handshake', saat: 4, fiyat: 12000, e: { sosyal: 25, mutluluk: 6, enerji: -10 }, asama: 5, itibar: 1.5 },
  };
  C.tatiller = {
    kamp:    { ad: 'Kamp', ikon: 'tent', gun: 2, fiyat: 900, e: { stres: -40, mutluluk: 18, saglik: 6, sosyal: 8 } },
    sahil:   { ad: 'Sahil tatili', ikon: 'sun', gun: 4, fiyat: 9000, e: { stres: -70, mutluluk: 34, saglik: 10, sosyal: 14 } },
    avrupa:  { ad: 'Avrupa turu', ikon: 'plane', gun: 5, fiyat: 60000, e: { stres: -85, mutluluk: 50, saglik: 8, sosyal: 20 }, prestij: 2, asama: 4 },
    ozelada: { ad: 'Özel ada kaçamağı', ikon: 'palmtree', gun: 6, fiyat: 1800000, e: { stres: -100, mutluluk: 80, saglik: 20, sosyal: 30 }, prestij: 10, asama: 6 },
  };
  /* saat: günlük kazandırdığı zaman */
  C.araclar = {
    bisiklet: { ad: 'Bisiklet', ikon: 'bike', fiyat: 2400, bakim: 4, saat: .5, prestij: 0, konfor: 0, asama: 0 },
    motosiklet:{ ad: 'Motosiklet', ikon: 'motorbike', fiyat: 48000, bakim: 70, saat: 1, prestij: 2, konfor: 1, asama: 1, ehliyet: true },
    ikinciel: { ad: 'İkinci el otomobil', ikon: 'car', fiyat: 175000, bakim: 210, saat: 1.5, prestij: 4, konfor: 3, asama: 2, ehliyet: true },
    otomobil: { ad: 'Otomobil', ikon: 'car-front', fiyat: 720000, bakim: 420, saat: 1.5, prestij: 12, konfor: 6, asama: 4, ehliyet: true },
    spor:     { ad: 'Spor otomobil', ikon: 'gauge', fiyat: 4200000, bakim: 2600, saat: 2, prestij: 40, konfor: 9, asama: 5, ehliyet: true },
    super:    { ad: 'Süper spor otomobil', ikon: 'zap', fiyat: 24000000, bakim: 12000, saat: 2, prestij: 110, konfor: 12, asama: 6, ehliyet: true },
    yat:      { ad: 'Özel yat', ikon: 'ship', fiyat: 190000000, bakim: 85000, saat: 2, prestij: 320, konfor: 20, asama: 7 },
    jet:      { ad: 'Özel jet', ikon: 'plane', fiyat: 1400000000, bakim: 520000, saat: 3, prestij: 900, konfor: 26, asama: 8 },
  };
  C.luksler = {
    takim:   { ad: 'Terzi dikimi takım', ikon: 'shirt', fiyat: 45000, prestij: 6, mutluluk: .2, asama: 4 },
    kolsaati:{ ad: 'Mekanik kol saati', ikon: 'watch', fiyat: 380000, prestij: 18, mutluluk: .2, asama: 5 },
    sinemao: { ad: 'Ev sineması', ikon: 'tv', fiyat: 650000, prestij: 10, mutluluk: .6, asama: 5 },
    mucevher:{ ad: 'Mücevher koleksiyonu', ikon: 'gem', fiyat: 5500000, prestij: 60, mutluluk: .2, asama: 6 },
    sanat:   { ad: 'Çağdaş sanat koleksiyonu', ikon: 'palette', fiyat: 28000000, prestij: 140, mutluluk: .4, asama: 6, deger: .0003 },
    atlar:   { ad: 'Yarış atı çiftliği', ikon: 'trophy', fiyat: 95000000, prestij: 260, mutluluk: .5, asama: 7 },
    kulup:   { ad: 'Spor kulübü', ikon: 'medal', fiyat: 2600000000, prestij: 1200, mutluluk: .8, asama: 8 },
    ada:     { ad: 'Özel ada', ikon: 'palmtree', fiyat: 9000000000, prestij: 2600, mutluluk: 1, asama: 8 },
  };
  /* Güvenceler: olumsuz olaylara karşı önlemler. ucret: sabit günlük, oran: net servete oranlı günlük */
  C.guvenceler = {
    saglik:  { ad: 'Sağlık sigortası', ikon: 'heart-pulse', ucret: 35, oran: 0, asama: 0, etki: 'Hastane masrafının %90’ını karşılar.' },
    isyeri:  { ad: 'İşyeri ve konut sigortası', ikon: 'umbrella', ucret: 40, oran: .0000045, asama: 3, etki: 'Yangın, su baskını ve hırsızlık zararının %85’ini karşılar.' },
    siber:   { ad: 'Siber güvenlik', ikon: 'shield-check', ucret: 30, oran: .0000025, asama: 2, etki: 'Dolandırıcılık ve siber saldırıları engeller.' },
    hukuk:   { ad: 'Hukuk danışmanı', ikon: 'scale', ucret: 70, oran: .0000035, asama: 4, etki: 'Ceza ve dava zararını %70 azaltır.' },
  };
  C.esAdlari = { k: ['Defne', 'Ece', 'Nehir', 'Asya', 'Duru', 'Mina'], e: ['Deniz', 'Arda', 'Mert', 'Efe', 'Kuzey', 'Alp'] };
  C.cocukAdlari = ['Ada', 'Rüzgâr', 'Güneş', 'Toprak', 'Derin', 'Umut', 'Bilge', 'Ilgaz'];
})(globalThis.SM = globalThis.SM || {});
/* ==== config/rakipler.js ==== */
/* 32 kurgusal rakip girişimci. servet: başlangıç net serveti (TL), tarz: davranış */
(function (SM) {
  const C = (SM.C = SM.C || {});
  C.tarzlar = {
    temkinli:   { ad: 'Temkinli', risk: .5, borc: .1, buyume: .9 },
    dengeli:    { ad: 'Dengeli', risk: 1, borc: .3, buyume: 1 },
    saldirgan:  { ad: 'Saldırgan', risk: 1.6, borc: .7, buyume: 1.12 },
    spekulator: { ad: 'Spekülatör', risk: 2.3, borc: .6, buyume: 1.05 },
    yenilikci:  { ad: 'Yenilikçi', risk: 1.5, borc: .35, buyume: 1.1 },
  };
  const R = (ad, ulke, sektor, sirket, servet, tarz) => ({ ad, ulke, sektor, sirket, servet, tarz });
  C.rakipler = [
    R('Viktor Halvorsen', 'Norvia', 'enerji', 'Halvorsen Enerji', 240e9, 'temkinli'),
    R('Meiling Zhao-Ren', 'Doğu Lian', 'teknoloji', 'Renlink', 205e9, 'yenilikci'),
    R('Augustus Pell', 'Meridya', 'perakende', 'Pell Mağazaları', 168e9, 'dengeli'),
    R('Sahra El-Nasiri', 'Kumar', 'enerji', 'Nasiri Petrokimya', 140e9, 'temkinli'),
    R('Dmitri Orlenko', 'Volkia', 'sanayi', 'Orlenko Çelik', 112e9, 'saldirgan'),
    R('Beatriz Olmeda', 'Costa Verda', 'perakende', 'Olmeda Grup', 92e9, 'dengeli'),
    R('Rajan Vishwa', 'Indara', 'teknoloji', 'Vishwa Telekom', 78e9, 'saldirgan'),
    R('Ingrid Solberg', 'Norvia', 'lojistik', 'Solberg Denizcilik', 61e9, 'temkinli'),
    R('Kenji Morimoto', 'Nihara', 'otomotiv', 'Morimoto Motor', 52e9, 'temkinli'),
    R('Cassandra Wexley', 'Meridya', 'teknoloji', 'Wexley Labs', 41e9, 'yenilikci'),
    R('Orhan Selçukbey', 'Türkiye', 'insaat', 'Selçukbey Holding', 33e9, 'dengeli'),
    R('Lucien Fontaval', 'Galya', 'lüks', 'Maison Fontaval', 27e9, 'temkinli'),
    R('Nadia Karimova', 'Turania', 'enerji', 'Karim Gaz', 21e9, 'saldirgan'),
    R('Tobias Kranz', 'Rhenia', 'otomotiv', 'Kranz Parça', 16.5e9, 'dengeli'),
    R('Feride Aksoylu', 'Türkiye', 'perakende', 'Aksoylu Market', 12.4e9, 'saldirgan'),
    R('Mateo Barragán', 'Costa Verda', 'turizm', 'Barragán Otelleri', 9.1e9, 'dengeli'),
    R('Priya Anandkar', 'Indara', 'teknoloji', 'Anandkar Yazılım', 6.8e9, 'yenilikci'),
    R('Levent Korhanlı', 'Türkiye', 'lojistik', 'Korhanlı Lojistik', 4.9e9, 'saldirgan'),
    R('Sofia Lindqvist', 'Norvia', 'perakende', 'Lind Kahve', 3.6e9, 'yenilikci'),
    R('Emeka Obiora', 'Zambara', 'sanayi', 'Obiora Çimento', 2.5e9, 'dengeli'),
    R('Zerrin Tunaboylu', 'Türkiye', 'teknoloji', 'Tuna Yazılım', 1.7e9, 'yenilikci'),
    R('Gideon Marsh', 'Meridya', 'finans', 'Marsh Kapital', 1.2e9, 'spekulator'),
    R('Yaman Dirikoç', 'Türkiye', 'insaat', 'Dirikoç Yapı', 780e6, 'saldirgan'),
    R('Chiara Bellanti', 'Romalya', 'lüks', 'Bellanti Moda', 510e6, 'dengeli'),
    R('Suat Özbatur', 'Türkiye', 'turizm', 'Özbatur Turizm', 320e6, 'dengeli'),
    R('Ivana Petrikova', 'Volkia', 'finans', 'Petrikova Fon', 190e6, 'spekulator'),
    R('Cemre Altınsoy', 'Türkiye', 'perakende', 'Altınsoy Kafe', 96e6, 'yenilikci'),
    R('Hugo Delacourt', 'Galya', 'turizm', 'Delacourt Tatil', 54e6, 'spekulator'),
    R('Tarık Bozdoğan', 'Türkiye', 'otomotiv', 'Bozdoğan Oto', 26e6, 'saldirgan'),
    R('Mina Ferhatlı', 'Türkiye', 'teknoloji', 'Pikselden', 12e6, 'yenilikci'),
    R('Rıza Çakmaklı', 'Türkiye', 'perakende', 'Çakmaklı Büfeleri', 4.5e6, 'temkinli'),
    R('Aslı Yedikardeş', 'Türkiye', 'perakende', 'Yedikardeş Gıda', 1.4e6, 'dengeli'),
  ];
  /* Sektör → hangi oyuncu işletmeleriyle rekabet eder */
  C.rekabet = {
    perakende: ['bufe', 'kahve', 'market', 'telefoncu', 'restoran', 'berber'], teknoloji: ['yazilim', 'teknoloji', 'telefoncu'], lojistik: ['lojistik'],
    otomotiv: ['yikama', 'kiralama'], turizm: ['otel', 'restoran', 'kiralama'], sanayi: ['fabrika'], insaat: ['insaat'], enerji: [], finans: [], 'lüks': ['spor', 'otel'],
  };
  C.rakipSektor = { perakende: 1, teknoloji: 1.12, lojistik: 1, otomotiv: .98, turizm: .97, sanayi: .98, insaat: 1, enerji: 1.02, finans: 1.05, 'lüks': 1 };
})(globalThis.SM = globalThis.SM || {});
/* ==== config/basarim.js ==== */
/* Başarımlar, görev şablonları ve başlangıç rehberi. k: sayaç anahtarı veya fonksiyon, h: hedef, g: gizli */
(function (SM) {
  const C = (SM.C = SM.C || {});
  const b = (id, ad, aciklama, ikon, k, h, p = 2, g = 0) => ({ id, ad, aciklama, ikon, k, h, p, g });
  const sv = () => SM.S.enServet || 0, say = (k) => () => SM.S.say[k] || 0;
  C.basarimlar = [
    b('ilkmaas', 'İlk maaş', 'İlk vardiyanı tamamla', 'wallet', 'vardiya', 1), b('emekci', 'Emektar', '50 vardiya tamamla', 'briefcase', 'vardiya', 50, 4), b('caliskan', 'Yorulmaz', '250 vardiya tamamla', 'medal', 'vardiya', 250, 10),
    b('terfi1', 'Basamak', 'İlk terfini al', 'award', 'terfi', 1), b('terfi5', 'Tırmanış', '5 terfi al', 'trending-up', 'terfi', 5, 5), b('zirvekariyer', 'Kariyer zirvesi', 'Bir meslekte en üst kademeye ulaş', 'crown', () => Math.max(0, ...Object.values(SM.S.isGecmis).map((x) => x.kademe)), 4, 12),
    b('meslek5', 'Çok yönlü', '5 farklı meslekte çalış', 'users', () => Object.values(SM.S.isGecmis).filter((x) => x.gun > 0).length, 5, 5), b('meslek10', 'Her işin ustası', '10 farklı meslekte çalış', 'star', () => Object.values(SM.S.isGecmis).filter((x) => x.gun > 0).length, 10, 14),
    b('egitim1', 'Öğrenci', 'İlk eğitimini tamamla', 'book-open', 'mezun', 1), b('egitim6', 'Akademik', '6 eğitim tamamla', 'graduation-cap', 'mezun', 6, 10), b('gundelik10', 'El emeği', '10 gündelik iş yap', 'hammer', 'gundelik', 10, 3),
    b('satis1', 'İlk kâr', 'Kârlı bir satış yap', 'hand-coins', 'karliSatis', 1), b('satis25', 'Pazarcı', '25 kârlı satış', 'store', 'karliSatis', 25, 4), b('satis150', 'Tüccar başı', '150 kârlı satış', 'handshake', 'karliSatis', 150, 12),
    b('tickar', 'Ticaret ustası', 'Ticaretten toplam 100.000 TL kâr', 'coins', 'ticKar', 1e5, 5), b('ticmilyon', 'Ticaret devi', 'Ticaretten toplam 5 milyon TL kâr', 'gem', 'ticKar', 5e6, 12), b('toptan', 'Toptancı', '15 toptan fırsat değerlendir', 'package', 'toptan', 15, 4),
    b('s10b', 'Beş hane', '10.000 TL servet', 'piggy-bank', sv, 1e4), b('s100b', 'Altı hane', '100.000 TL servet', 'piggy-bank', sv, 1e5, 3), b('s1m', 'Milyoner', '1 milyon TL servet', 'gem', sv, 1e6, 8), b('s10m', 'Sekiz hane', '10 milyon TL servet', 'gem', sv, 1e7, 10), b('s100m', 'Dokuz hane', '100 milyon TL servet', 'gem', sv, 1e8, 14), b('s1mr', 'Milyarder', '1 milyar TL servet', 'crown', sv, 1e9, 25), b('s50mr', 'Dev', '50 milyar TL servet', 'crown', sv, 5e10, 40), b('s1tn', 'Trilyoner', '1 trilyon TL servet', 'sparkles', sv, 1e12, 80),
    b('isletme1', 'Kepenkler açıldı', 'İlk işletmeni kur', 'store', 'isletmeKur', 1, 4), b('isletme5', 'Zincirleme', '5 işletmeye aynı anda sahip ol', 'building', () => SM.S.isletme.length, 5, 8), b('isletme10', 'İmparatorluk', '10 işletmeye aynı anda sahip ol', 'building-2', () => SM.S.isletme.length, 10, 18),
    b('sube10', 'Her köşede', 'Toplam 10 şube aç', 'map-pin', 'sube', 10, 6), b('sube100', 'Ulusal marka', 'Toplam 100 şube aç', 'globe', 'sube', 100, 24), b('itibar90', 'Kusursuz isim', 'Bir işletmede 88 itibara ulaş', 'badge-check', () => Math.max(0, ...SM.S.isletme.map((x) => x.itibar)), 88, 10), b('simge', 'Simge', 'Bir işletmeyi en üst seviyeye çıkar', 'trophy', () => Math.max(0, ...SM.S.isletme.map((x) => x.seviye)), 4, 16),
    b('yonetici', 'Yetki devri', '3 yönetici ata', 'user-cog', 'yonetici', 3, 4), b('egitimci', 'İyi patron', 'Çalışanlara 20 eğitim aldır', 'users', 'calisanEgitim', 20, 5), b('devir', 'Al, büyüt, sat', 'Bir işletmeyi kârla devret', 'handshake', 'karliDevir', 1, 6),
    b('hisse1', 'Piyasaya giriş', 'İlk hisse alımını yap', 'chart-line', 'hisseAl', 1), b('hisse20', 'Borsacı', '20 kârlı satış işlemi', 'chart-candlestick', 'karliHisse', 20, 8), b('temettu', 'Pay sahibi', 'Temettü geliri al', 'hand-coins', 'temettu', 1, 3), b('borsamn', 'Keskin göz', 'Borsadan 1 milyon TL gerçekleşmiş kâr', 'target', 'borsaKar', 1e6, 12),
    b('tapu', 'Tapu sahibi', 'İlk mülkünü al', 'key-round', 'mulkAl', 1, 4), b('mulk10', 'Mülk ağası', 'Aynı anda 10 mülk', 'building', () => SM.S.mulk.length, 10, 12), b('tadilat', 'Usta eli', '5 tadilat yaptır', 'paint-roller', 'tadilat', 5, 5), b('gokdelen', 'Bulutların üstü', 'Bir gökdelen sahibi ol', 'building-2', () => (SM.S.bayrak.mulk_gokdelen ? 1 : 0), 1, 40),
    b('kredibitti', 'Borçsuz', 'Bir krediyi tamamen öde', 'check-check', 'krediBitti', 1, 3), b('not1600', 'Güvenilir isim', 'Kredi notunu 1600 yap', 'shield-check', () => SM.S.not, 1600, 8), b('holding', 'Holding', 'Kendi holdingini kur', 'landmark', 'holding', 1, 20), b('devral', 'Avcı', 'Rakipten bir şirket devral', 'swords', 'devral', 1, 20),
    b('evlilik', 'Hayat ortağı', 'Evlen', 'heart', 'evlilik', 1, 6), b('tatil3', 'Gezgin', '3 tatile çık', 'plane', 'tatil', 3, 4), b('garaj', 'Garaj', '4 araca sahip ol', 'car', () => SM.S.arac.length, 4, 8), b('hayir', 'Hayırsever', 'Toplam 1 milyon TL bağışla', 'heart-handshake', 'bagisTop', 1e6, 15), b('yil', 'Bir yıl', '360 gün geçir', 'calendar', () => SM.S.gun, 360, 6),
    b('bir', 'Dünyanın en zengini', 'Dünya sıralamasında birinci ol', 'crown', () => (SM.S.bayrak.birinci ? 1 : 0), 1, 200),
    b('g_durust', 'Altın kalp', '3 kez dürüst davran', 'heart', () => SM.S.bayrak.durust || 0, 3, 10, 1), b('g_dip', 'Küllerinden doğan', 'Konkordatodan sonra milyoner ol', 'flame', () => (SM.S.konkordato && SM.servet() >= 1e6 ? 1 : 0), 1, 40, 1), b('g_simit', 'Simit sarayı', '40 simit tepsisini aynı anda stokla', 'apple', () => (SM.S.stok.simit || {}).adet || 0, 40, 4, 1), b('g_uyku', 'Keyif benim', 'İşsizken 30 gün üst üste ayakta kal', 'sofa', () => SM.S.bayrak.issizGun || 0, 30, 6, 1),
    b('g_kriz', 'Fırtına kuşu', 'Durgunlukta 10 hisse alımı yap', 'umbrella', 'krizAlim', 10, 10, 1), b('g_dolandir', 'Kül yutmaz', '5 dolandırıcılığı geri çevir', 'shield-check', 'dolandirmaRed', 5, 8, 1), b('g_aile', 'Kalabalık sofra', '3 çocuğun olsun', 'users', () => SM.S.aile.cocuk.length, 3, 12, 1), b('g_hayir', 'Satılık değil', '5 satın alma teklifini reddet', 'lock', () => SM.S.bayrak.satmadi || 0, 5, 8, 1),
  ];
  /* Görev şablonları: k sayaç, n hedef (aşamaya göre), kos uygunluk */
  C.gunlukGorev = [
    { k: 'vardiya', ad: 'Bir vardiya tamamla', n: () => 1, kos: () => !!SM.S.is }, { k: 'satis', ad: '{n} satış yap', n: () => 2 }, { k: 'karliSatis', ad: 'Kârlı bir satış yap', n: () => 1 }, { k: 'aktivite', ad: '{n} yaşam aktivitesi yap', n: () => 2 }, { k: 'ders', ad: 'Bir ders çalış', n: () => 1, kos: () => Object.keys(SM.S.kurs).length }, { k: 'gundelik', ad: 'Bir gündelik iş yap', n: () => 1, kos: () => SM.S.asama < 5 }, { k: 'denetim', ad: 'Bir işletmeni denetle', n: () => 1, kos: () => SM.S.isletme.length }, { k: 'hisseAl', ad: 'Borsada bir alım yap', n: () => 1, kos: () => SM.S.asama >= 2 }, { k: 'calisanEgitim', ad: 'Bir çalışanı eğit', n: () => 1, kos: () => SM.S.isletme.length }, { k: 'akt_spor', ad: 'Spor yap', n: () => 1 }, { k: 'aileVakit', ad: 'Ailenle vakit geçir', n: () => 1, kos: () => SM.S.aile.es },
  ];
  C.haftalikGorev = [
    { k: 'vardiya', ad: '5 vardiya tamamla', n: () => 5, kos: () => !!SM.S.is }, { k: 'ticKar', ad: 'Ticaretten {t} kâr et', para: 1.2 }, { k: 'satis', ad: '8 satış yap', n: () => 8 }, { k: 'toptan', ad: '2 toptan fırsat al', n: () => 2 }, { k: 'sube', ad: 'Yeni bir şube aç', n: () => 1, kos: () => SM.S.isletme.length && SM.S.asama >= 4 }, { k: 'denetim', ad: '4 denetim yap', n: () => 4, kos: () => SM.S.isletme.length }, { k: 'calisanEgitim', ad: '4 çalışan eğitimi ver', n: () => 4, kos: () => SM.S.isletme.length }, { k: 'hisseSat', ad: 'Borsada 2 satış yap', n: () => 2, kos: () => SM.S.asama >= 2 }, { k: 'karar', ad: '2 karar olayı çöz', n: () => 2 }, { k: 'aktivite', ad: '8 yaşam aktivitesi yap', n: () => 8 }, { k: 'ders', ad: '4 ders çalış', n: () => 4, kos: () => Object.keys(SM.S.kurs).length },
  ];
  /* Başlangıç rehberi: ekran, yönlendirme hedefi */
  C.rehber = [
    { ad: 'İlk işini bul', m: 'Kariyer ekranından şartsız bir işe gir. Temizlik, garsonluk ya da kuryelik uygun.', git: 'kariyer', k: () => !!SM.S.is || (SM.S.say.iseGiris || 0) > 0, odul: 60 },
    { ad: 'Vardiyanı tamamla', m: 'Ana sayfadaki “Çalış” düğmesiyle bugünkü vardiyanı yap.', git: 'ana', k: () => (SM.S.say.vardiya || 0) > 0, odul: 60 },
    { ad: 'Toptan fırsatı yakala', m: 'Ticaret pazarında indirimli simit tepsileri var. Al ve aynı gün perakende sat.', git: 'ticaret', k: () => (SM.S.say.alis || 0) > 0, odul: 80 },
    { ad: 'İlk satışını yap', m: 'Depondaki ürünü fiyat iyiyken sat. Simit çabuk bozulur, bekletme.', git: 'ticaret', k: () => (SM.S.say.satis || 0) > 0, odul: 100 },
    { ad: 'Günü bitir', m: 'Günü bitirince yemek ve kira düşer, enerji yenilenir, piyasa değişir.', git: 'ana', k: () => SM.S.gun > 1, odul: 100 },
    { ad: 'Çalışan ol', m: 'Servetini 2.500 TL yap. Banka, eğitim ve yeni ürünler açılır.', git: 'ana', k: () => SM.S.asama >= 1, odul: 300 },
    { ad: 'Kendine yatırım yap', m: 'Kariyer → Eğitim bölümünden bir kursa yazıl. Daha iyi işler eğitim ister.', git: 'kariyer:egitim', k: () => (SM.S.say.kursKayit || 0) > 0, odul: 300 },
    { ad: 'Küçük tüccar ol', m: 'Servetini 10.000 TL yap ve 5 satış tamamla. Borsa açılır.', git: 'ticaret', k: () => SM.S.asama >= 2, odul: 800 },
    { ad: 'İlk işletmeni kur', m: '35.000 TL servette küçük işletmeler açılır. İyi yönetirsen sen yokken de kazanır.', git: 'isletmeler', k: () => (SM.S.say.isletmeKur || 0) > 0, odul: 3000 },
    { ad: 'Yönetici ata', m: 'İşletme detayında bir çalışanı yönetici yap. Yönetim puanı kendiliğinden korunur.', git: 'isletmeler', k: () => (SM.S.say.yonetici || 0) > 0, odul: 4000 },
    { ad: 'Milyoner ol', m: 'Yol haritan artık sende. İşletme, borsa, emlak ya da ticaret: hepsi mümkün.', git: 'ana', k: () => SM.S.asama >= 5, odul: 30000 },
  ];
})(globalThis.SM = globalThis.SM || {});
/* ==== engine/cekirdek.js ==== */
/* Çekirdek: rastgelelik, biçimlendirme, para hareketleri, yeni oyun durumu */
(function (SM) {
  const C = SM.C;
  const U = (SM.U = {});
  U.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  /* Tohumlu rastgelelik (mulberry32). Tohum kayıtta tutulur; testler tekrarlanabilir. */
  U.rnd = () => {
    const S = SM.S; let t = (S.tohum = (S.tohum + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  U.ara = (a, b) => a + (b - a) * U.rnd();
  U.tam = (a, b) => Math.floor(U.ara(a, b + 1));
  U.sans = (p) => U.rnd() < p;
  U.sec = (d) => d[Math.floor(U.rnd() * d.length)];
  U.normal = () => { let u = 0; for (let i = 0; i < 6; i++) u += U.rnd(); return (u - 3) * 1.414; };
  U.id = () => (SM.S.sayac = (SM.S.sayac || 0) + 1);
  U.ort = (d) => (d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0);
  U.yuv = (x) => { x = Math.round(Number(x)); return Number.isFinite(x) ? x : 0; };

  const bin = (n) => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const BIRIM = [[1e18, 'Kn'], [1e15, 'Kt'], [1e12, 'Tn'], [1e9, 'Mr'], [1e6, 'Mn']];
  /* Para biçimi: 1 Mn altı tam yazılır, üstü kısaltılır */
  U.sayi = (n) => {
    if (!Number.isFinite(n)) return '0';
    const a = Math.abs(n), isr = n < 0 && Math.round(a) !== 0 ? '−' : '';
    for (let i = 0; i < BIRIM.length; i++) {
      if (a >= BIRIM[i][0] * 0.9999995) {
        const v = a / BIRIM[i][0];
        if (v >= 1e4) return isr + v.toExponential(2).replace('.', ',') + ' ' + BIRIM[i][1];
        const h = v >= 100 ? 1 : 2, kes = Math.floor(v * 10 ** h + 1e-6) / 10 ** h;
        return isr + kes.toFixed(h).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d),?)/g, (m, g, o, s) => (o < s.indexOf(',') ? '.' : '')) + ' ' + BIRIM[i][1];
      }
    }
    return isr + bin(a);
  };
  U.tl = (n) => U.sayi(n) + ' TL';
  U.tli = (n) => (n > 0 ? '+' : '') + U.tl(n);
  U.fiyat = (n) => (n >= 1000 ? bin(n) : n.toFixed(2).replace('.', ',')) + ' TL';
  U.yuzde = (x, h = 1) => (x > 0 ? '+' : x < 0 ? '−' : '') + '%' + Math.abs(x * 100).toFixed(h).replace('.', ',');
  U.oran = (x, h = 0) => '%' + (x * 100).toFixed(h).replace('.', ',');
  U.tarih = (g) => { const y = Math.floor((g - 1) / 360) + 1, a = Math.floor(((g - 1) % 360) / 30), d = ((g - 1) % 30) + 1; return { y, a, d, ad: d + ' ' + ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'][a], kisa: d + ' ' + ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][a] }; };
  U.tamam = (msg, ek) => Object.assign({ ok: true, msg }, ek);
  U.hata = (msg) => ({ ok: false, msg });

  /* ---------- PARA ---------- Tüm para hareketleri buradan geçer ve deftere yazılır. */
  const defter = () => SM.S.bugun;
  SM.harcanabilir = () => SM.S.nakit + SM.S.banka;
  SM.gelir = (t, kalem) => { t = U.yuv(t); if (t <= 0) return 0; const S = SM.S; S.nakit += t; const d = defter(); d.g[kalem] = (d.g[kalem] || 0) + t; return t; };
  /* İsteğe bağlı harcama: bakiye yetmezse hiçbir şey olmaz */
  SM.ode = (t, kalem) => {
    t = U.yuv(t); if (t <= 0) return true; const S = SM.S;
    if (SM.harcanabilir() < t) return false;
    const n = Math.min(S.nakit, t); S.nakit -= n; S.banka -= t - n;
    const d = defter(); d.c[kalem] = (d.c[kalem] || 0) + t; return true;
  };
  /* Zorunlu gider: yetmeyen kısım faizsiz birikmiş borca yazılır, bakiye asla eksiye düşmez */
  SM.zorunlu = (t, kalem) => {
    t = U.yuv(t); if (t <= 0) return 0; const S = SM.S, v = Math.min(SM.harcanabilir(), t);
    if (v > 0) SM.ode(v, kalem);
    const e = t - v; if (e > 0) { S.birikmis += e; const d = defter(); d.b = (d.b || 0) + e; }
    return e;
  };
  SM.yetersiz = (t) => U.hata('Yetersiz bakiye. ' + U.tl(Math.max(0, U.yuv(t) - SM.harcanabilir())) + ' daha gerekiyor.');
  SM.haber = (metin, tip = 'bilgi', ikon = 'bell') => { const S = SM.S; S.haberler.unshift({ g: S.gun, m: metin, t: tip, i: ikon }); if (S.haberler.length > 60) S.haberler.length = 60; };
  SM.arttir = (k, n = 1) => { SM.S.say[k] = (SM.S.say[k] || 0) + n; };
  SM.rekor = (k, v) => { const R = SM.S.rekor; if (R[k] === undefined || v > R[k]) R[k] = v; };

  const bosGun = (g) => ({ n: g, g: {}, c: {} });
  SM.bosGun = bosGun;

  SM.yeniOyun = (o = {}) => {
    const S = (SM.S = {
      v: C.ayar.surum, tohum: (o.tohum === undefined ? (Math.random() * 2 ** 31) | 0 : o.tohum) | 0, sayac: 0,
      oyuncu: { ad: (o.ad || 'Oyuncu').slice(0, 18), yas: U.clamp(Math.round(o.yas || 24), 18, 60), profil: C.profiller[o.profil] ? o.profil : 'caliskan', hedef: C.hedefler[o.hedef] ? o.hedef : 'patron', sehir: C.sehirler[o.sehir] ? o.sehir : 'ankara', ten: o.ten || 0, sac: o.sac || 0 },
      gun: 1, saat: C.ayar.uyanikSaat, asama: 0,
      nakit: C.ayar.baslangicParasi, banka: 0, birikmis: 0,
      bugun: bosGun(1), defter: [], servetG: [100],
      iht: { aclik: 70, enerji: 85, saglik: 85, mutluluk: 60, stres: 15, sosyal: 50 },
      beceri: { guc: 5, iletisim: 5, teknik: 3, finans: 3, yonetim: 2 },
      is: null, isGecmis: {}, egitim: {}, kurs: {}, calisti: false, ortPerf: 0.9, gundelik: [], teklif: null,
      rutin: { calis: true, mod: 'normal', plan: ['', ''] },
      eko: { evre: 'toparlanma', kalan: 28, gecen: 0, P: 1, konut: 1, talep: 0.97, enfY: 0, pGecmis: [1], piyasa: 0, sok: [] },
      pazar: {}, stok: {}, firsat: [], depo: 0, tic: { xp: 0, gecmis: [] },
      isletme: [], aday: [], adayGun: 0, rekabet: {}, holding: null, istirak: [],
      hisse: {}, portfoy: {}, islem: [], gerceklesen: 0, temettu: 0,
      mulk: [], ilan: [], ilanGun: 0,
      kredi: [], mevduat: [], not: 1000, yapilandirma: 0, destekGun: -99, konkordato: 0,
      beslenme: 'ekonomik', ev: 'pansiyon', arac: [], luks: [], guvence: {}, prestij: 0, tatil: 0,
      aile: { es: null, bag: 0, evli: false, cocuk: [] },
      rakip: [], bekleyen: [], planli: [], olayGun: {}, bayrak: {}, haberler: [], sonKarar: 0,
      say: {}, rekor: {}, basarim: {}, gorev: { gun: [], hafta: [] }, rehber: 0,
      ayar: { tema: 'koyu', ses: true, titresim: true, hareket: true }, sonGorulme: Date.now(), kurulum: Date.now(),
    });
    SM.motorlar.forEach((m) => m.kur && m.kur(S));
    SM.haber(S.oyuncu.ad + ', cebinde 100 TL ile ' + C.sehirler[S.oyuncu.sehir].ad + ' yollarında. Hikâye başlıyor.', 'poz', 'flag');
    return S;
  };
  SM.motorlar = [];
  SM.sehir = () => C.sehirler[SM.S.oyuncu.sehir];
  SM.P = () => SM.S.eko.P;
  SM.profil = () => C.profiller[SM.S.oyuncu.profil];
  SM.hedef = () => C.hedefler[SM.S.oyuncu.hedef];
  SM.yas = () => SM.S.oyuncu.yas + Math.floor((SM.S.gun - 1) / 360);

  /* ---------- NET SERVET ---------- */
  SM.bilanco = () => {
    const S = SM.S, v = {
      nakit: S.nakit, banka: S.banka, mevduat: S.mevduat.reduce((a, m) => a + m.ana, 0),
      stok: SM.stokDegeri(), portfoy: SM.portfoyDegeri(), isletme: S.isletme.reduce((a, b) => a + SM.isletmeDegeri(b), 0),
      istirak: S.istirak.reduce((a, b) => a + b.deger, 0), holding: S.holding ? S.holding.deger * 0.6 : 0,
      mulk: S.mulk.reduce((a, m) => a + SM.mulkDegeri(m), 0), arac: SM.aracDegeri(), luks: SM.luksDegeri(),
      kredi: -S.kredi.reduce((a, k) => a + k.kalan, 0), birikmis: -S.birikmis,
    };
    let net = 0; for (const k in v) { v[k] = U.yuv(v[k]); net += v[k]; }
    v.net = U.yuv(net); v.borc = -(v.kredi + v.birikmis); return v;
  };
  SM.servet = () => SM.bilanco().net;
})(globalThis.SM = globalThis.SM || {});
