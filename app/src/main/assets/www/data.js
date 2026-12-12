/* Mecmua — örnek içerik.
   Gövde satırları: düz metin = paragraf, "## " = ara başlık, "> " = alıntı,
   "!img|dosya|alt yazı" = metin içi görsel. */
window.MECMUA_DATA = {
  sections: [
    { slug: 'haber', no: '01', name: 'Haber', label: 'HABER', desc: 'Kampüsten ve kentten haberler.', img: 'img/library.jpg' },
    { slug: 'kose', no: '02', name: 'Köşe Yazısı', label: 'KÖŞE YAZISI', desc: 'Gündelik hayata kişisel bir bakış.', img: 'img/typewriter.jpg' },
    { slug: 'roportaj', no: '03', name: 'Röportaj', label: 'RÖPORTAJ', desc: 'İnsanlar, hikâyeler ve uzun sohbetler.', img: 'img/machinist.jpg' },
    { slug: 'deneme', no: '04', name: 'Deneme', label: 'DENEME', desc: 'Düşüncenin serbest dolaştığı sayfalar.', img: 'img/ferry.jpg' },
    { slug: 'elestiri', no: '05', name: 'Eleştiri', label: 'ELEŞTİRİ', desc: 'Film ve medya üzerine okumalar.', img: 'img/projector.jpg' },
    { slug: 'kampus', no: '06', name: 'Kampüs', label: 'KAMPÜS', desc: 'Üniversite yaşamından notlar.', img: 'img/radio.jpg' },
    { slug: 'foto', no: '07', name: 'Foto-Öykü', label: 'FOTO-ÖYKÜ', desc: 'Objektifin anlattığı hikâyeler.', img: 'img/documentary.jpg' },
    { slug: 'karikatur', no: '08', name: 'Karikatür', label: 'KARİKATÜR', desc: 'Haftanın çizgili yorumu.', img: 'img/cartoon.jpg' },
    { slug: 'kitap', no: '09', name: 'Kitap', label: 'KİTAP', desc: 'Her hafta yeni çıkan bir kitabın okuması.', img: 'img/kitap.jpg' }
  ],

  authors: {
    elif: { name: 'Elif Yılmaz', column: 'Kenar Notları', img: 'img/elif.jpg', cls: 'Yeni Medya ve İletişim, 3. sınıf',
      bio: 'Gündelik hayat, ekran kültürü ve hafıza üzerine yazıyor. Defterinde yarım kalmış cümleler biriktiriyor.',
      short: 'Kenar Notları’nda gündelik hayat ve ekran kültürü üzerine yazıyor.' },
    selin: { name: 'Selin Aras', column: 'Başka Bir Yer', img: 'img/selin.jpg', cls: 'Yeni Medya ve İletişim, 4. sınıf',
      bio: 'Şehirler, yollar ve beklemek üzerine denemeler yazıyor. Not defterini hep otobüs duraklarında dolduruyor.',
      short: 'Başka Bir Yer’de şehir, yol ve bekleyiş üzerine denemeler yazıyor.' },
    bora: { name: 'Bora Şen', column: 'Arka Sıra', img: 'img/bora.jpg', cls: 'Yeni Medya ve İletişim, 3. sınıf',
      bio: 'Sinema salonlarının arka sırasından film ve dizi eleştirileri yazıyor. Jenerik bitmeden kalkmıyor.',
      short: 'Arka Sıra’da film ve medya eleştirileri yazıyor.' },
    deniz: { name: 'Deniz Acar', cls: 'Yeni Medya ve İletişim, 2. sınıf', bio: 'Kampüs haberlerini takip ediyor.', short: 'Mecmua’nın haber masasında çalışıyor.' },
    ece: { name: 'Ece Demir', cls: 'Yeni Medya ve İletişim, 4. sınıf', bio: 'Uzun röportajlar yapıyor; ses kaydı açıkken susmayı seviyor.', short: 'Mecmua’da röportajlar yapıyor.' },
    can: { name: 'Can Akın', cls: 'Yeni Medya ve İletişim, 2. sınıf', bio: 'Kampüs yaşamını ve öğrenci girişimlerini yazıyor.', short: 'Kampüs sayfalarını hazırlıyor.' },
    mert: { name: 'Mert Kaya', cls: 'Yeni Medya ve İletişim, 3. sınıf', bio: 'Mecmua’nın çizeri. Karikatür ve illüstrasyonlar hazırlıyor.', short: 'Mecmua’nın çizeri.' },
    derya: { name: 'Derya Aksoy', cls: 'Editör', bio: 'Mecmua’nın editörü.', short: 'Mecmua’nın editörü.' }
  },

  columnists: ['elif', 'selin', 'bora'],

  issues: [
    { no: 12, date: '7 Aralık 2026', title: 'Ekranın öbür yüzünde', cover: 'img/cover.jpg',
      lead: 'a1', items: ['a2', 'a3', 'a4', 'a5', 'a6'], cartoon: 'a8', more: ['a7'],
      contents: [['04', 'a1'], ['08', 'a2'], ['14', 'a3'], ['20', 'a4'], ['26', 'a5'], ['31', 'a6'], ['34', 'a7'], ['36', 'a8']],
      brief: [
        ['Gece kütüphanesi', 'Okuma salonu sınav haftasında 02.00’ye dek açık.'],
        ['Avluda takas masası', 'Öğrenciler perşembe günü kitaplarını değiş tokuş edecek.'],
        ['Radyoda açık çağrı', 'Yeni Medya FM, bahar dönemi için program önerilerini bekliyor.']
      ] },
    { no: 11, date: '30 Kasım 2026', title: 'Gece vardiyası', cover: 'img/issue11.jpg',
      contents: [['04', 'b1'], ['08', 'b2'], ['14', 'b3'], ['20', 'b4'], ['26', 'b5']] },
    { no: 10, date: '23 Kasım 2026', title: 'Sesin peşinde', cover: 'img/issue10.jpg',
      contents: [['04', 'c1'], ['10', 'c2'], ['16', 'c3']] },
    { no: 9, date: '16 Kasım 2026', title: 'Bir ara sokak', cover: 'img/issue09.jpg',
      contents: [['04', 'd1'], ['10', 'd2'], ['16', 'd3']] },
    { no: 8, date: '9 Kasım 2026', title: 'Perde arası', cover: 'img/issue08.jpg',
      contents: [['04', 'e1'], ['10', 'e2'], ['16', 'e3']] }
  ],

  articles: {
    a1: { section: 'kose', issue: 12, date: '7 Aralık 2026', author: 'elif', mins: 7,
      title: 'Ekranın öbür yüzünde büyümek',
      dek: 'Çocukluğumuzun dijital izleri bize ne anlatıyor? Bir öğrenci, kendi görüntü arşivine yeniden bakıyor.',
      img: 'img/typewriter.jpg', imgCap: 'Gece boyunca, bir öğrenci eski kayıtlarına dönüyor.', credit: 'Çizim: Mert Kaya',
      body: [
        'Telefonumdaki en eski videoyu açtığımda önce sesi tanıdım. Görüntü bulanıktı ama okulun bahçesindeki rüzgâr hâlâ oradaydı.',
        'Yıllarca görüntü biriktirdik. Geçen kış onları tarihe göre sıraladığımda, bir arşivden çok, kimi yerleri boş bırakılmış bir aile albümüne baktığımı fark ettim. Kamerayı ne zaman açtığımız kadar, ne zaman kapattığımız da bir şey söylüyordu.',
        '## Kayıt dışı kalanlar',
        'Telefonu dik tutunca pencerenin iki yanı da kadrajdan çıktı. Oysa o gün masanın etrafında kimlerin oturduğunu hatırlamamı sağlayan şey, kameranın hiç dönmediği o iki kenar.',
        '> Bir anı hatırlamakla, o anın kaydını izlemek aynı şey değil.',
        '!img|img/documentary.jpg|Kampüs arşivinden: Kış ışığında avlu.',
        '## Birlikte hatırlamak',
        'Arkadaşlarıma aynı günü sorduğumda herkes başka bir ayrıntı anlattı. Biri teneffüste yağan yağmuru, biri radyoda çalan şarkıyı hatırlıyordu. Videoyu kapatıp onları dinlediğimde, o kısa öğleden sonra ilk kez kadrajdan çıktı.'
      ] },
    a2: { section: 'haber', issue: 12, date: '7 Aralık 2026', author: 'deniz', mins: 3,
      title: 'Kampüs kütüphanesi sınav haftasında gece ikiye kadar açık',
      dek: 'Öğrenci temsilciliğinin talebi kabul edildi; okuma salonu final dönemi boyunca uzun saatler hizmet verecek.',
      img: 'img/library.jpg', imgCap: 'Kütüphanenin girişi, akşam saatlerinde.', credit: 'Çizim: Mert Kaya',
      body: [
        'Merkez kütüphanenin okuma salonu, final sınavlarının başladığı haftadan itibaren gece saat ikiye kadar açık kalacak. Uygulama dönem sonuna kadar sürecek.',
        'Öğrenci temsilciliği geçen ay yaptığı ankette, öğrencilerin büyük bölümünün akşam saatlerinde sessiz bir çalışma alanı bulmakta zorlandığını belirtmişti. Kütüphane yönetimi, gece vardiyası için ek görevli ve aydınlatma planı hazırladı.',
        '## Kartla giriş, sessiz salon',
        'Saat 22.00’den sonra salona yalnızca öğrenci kartıyla girilebilecek. Grup çalışma odaları gece yarısında kapanacak, okuma salonunun sessiz bölümü ise açık kalacak.',
        '> Gece de çalışılabilecek bir yer olması, yurtta yer bulamayanlar için büyük rahatlık.',
        'Kütüphane, uygulamanın ilk haftasındaki doluluk oranına göre saatlerin bahar döneminde de sürdürülüp sürdürülmeyeceğine karar verecek.'
      ] },
    a3: { section: 'roportaj', issue: 12, date: '7 Aralık 2026', author: 'ece', mins: 9,
      title: 'Kasabanın son makinistiyle bir öğleden sonra',
      dek: 'Kırk yıl lokomotif kullanan bir makinist, rayların, saatlerin ve bekleyen insanların hikâyesini anlatıyor.',
      img: 'img/machinist.jpg', imgCap: 'Emekli makinist, eski lokomotifin yanında.', credit: 'Çizim: Mert Kaya',
      body: [
        'Eski istasyonun bekleme salonunda buluştuk. Çayını karıştırırken ilk sorumu beklemeden anlatmaya başladı: “Treni kullanan ben değildim aslında, saatti.”',
        'Kırk yıl boyunca aynı hatta çalışmış. Sabahın beşinde makineyi ısıtmayı, sisli havalarda düdüğü bir kez fazla çalmayı, istasyonda el sallayan çocukları tek tek tanımayı anlatıyor.',
        '## Saatlerin adamı',
        '“Bir dakika gecikirsem bütün kasaba bilirdi. Fırıncı ekmeği ona göre çıkarırdı, okul zili ona göre çalardı. Şimdi herkesin cebinde saat var ama kimse treni beklemiyor.”',
        '> Yolcu bekler, makinist bekletmez. Bütün iş bu kadar.',
        '## Son sefer',
        'Hattın kapandığı günü hâlâ hatırlıyor. Son seferde vagonlar boşmuş ama peron doluymuş. “Binmeye değil, uğurlamaya gelmişlerdi,” diyor. Röportajın sonunda bize lokomotifin kumanda kolunu göstermek için ısrar ediyor; eli kolu kavradığında, kırk yılın ağırlığı bir anda hafifliyor.'
      ] },
    a4: { section: 'deneme', issue: 12, date: '7 Aralık 2026', author: 'selin', mins: 6,
      title: 'Dikey videonun bize unutturduğu şey: Ufuk çizgisi',
      dek: 'Telefonu dik tuttuğumuzda kadrajdan çıkan yalnızca manzara değil; bakışın genişliği de daralıyor.',
      img: 'img/ferry.jpg', imgCap: 'Vapur penceresinden ufuk.', credit: 'Çizim: Mert Kaya',
      body: [
        'Vapurda telefonunu çıkaran herkes aynı hareketi yapıyor: Ekranı dik tutup martıyı kovalıyor. Martı kadraja giriyor, deniz giriyor, ama ufuk hep dışarıda kalıyor.',
        'Ufuk çizgisi resim sanatının, sonra da sinemanın en eski dayanaklarından biri. Gözü yatay olarak dolaştırır, nereye baktığımızı ve nerede durduğumuzu söyler. Dikey kadraj ise bakışı yukarıdan aşağı akan bir sütuna çeviriyor.',
        '## Dar bir pencere',
        'Bu bir yakınma değil. Dikey video yeni bir dil kurdu; yüzleri, bedenleri, hızlı anları başka hiçbir biçimin yapamadığı kadar yakından gösteriyor. Ama her dilin unutturduğu kelimeler de var.',
        '> Telefonu yan çevirmek bazen bir cümleyi sonuna kadar dinlemek gibidir.',
        'Bir dahaki vapur yolculuğunda bir kez de telefonu yan çevirip bekleyin. Martı belki kadrajdan çıkacak, ama karşı kıyı, ilk kez, bütün genişliğiyle orada olacak.'
      ] },
    a5: { section: 'elestiri', issue: 12, date: '7 Aralık 2026', author: 'bora', mins: 8,
      title: 'Yavaş sinema hâlâ mümkün mü?',
      dek: 'Hızlandırılmış izleme alışkanlıklarının çağında, uzun planlar seyirciden sabırdan fazlasını istiyor.',
      img: 'img/projector.jpg', imgCap: 'Makine dairesinde eski bir projektör.', credit: 'Çizim: Mert Kaya',
      body: [
        'Bir arkadaşım diziyi 1,5 hızla izlediğini söylediğinde gülmüştüm. Sonra fark ettim ki ben de sıkıldığım sahneleri ileri sarıyorum. Sorun hızda değil, sabırsızlığın artık bir izleme biçimine dönüşmesinde.',
        'Yavaş sinema, uzun planları ve olay örgüsünü geri plana iten yapısıyla seyirciyi zamanla baş başa bırakır. Kamera bir koridorda dakikalarca bekler; biz de beklemeyi öğreniriz.',
        '## Beklemenin estetiği',
        'Bu filmler sıkıcı oldukları için değil, bize alışık olmadığımız bir dikkat biçimi önerdikleri için zorlayıcı. Uzun bir planın ortasında bir perdenin kıpırdaması, bir ana sahnenin söyleyemeyeceği kadar çok şey söyleyebilir.',
        '> Yavaşlık, filmin değil seyircinin sınavıdır.',
        'Belki de soru “yavaş sinema hâlâ mümkün mü” değil, “biz hâlâ yavaş izleyebiliyor muyuz” olmalı. Cevap salonun karanlığında, telefonu cebimizde bırakabildiğimiz ölçüde evet.'
      ] },
    a6: { section: 'kampus', issue: 12, date: '7 Aralık 2026', author: 'can', mins: 4,
      title: 'Yeni Medya FM yayında: İlk haftanın notları',
      dek: 'Bölümün öğrenci radyosu ilk haftasını geride bıraktı. Stüdyodan, playlistlerden ve ilk dinleyici mesajlarından notlar.',
      img: 'img/radio.jpg', imgCap: 'Stüdyonun mikrofonu, yayın öncesi.', credit: 'Çizim: Mert Kaya',
      body: [
        'Yeni Medya FM, öğrencilerin hazırladığı programlarla yayına başladı. İlk haftanın en çok konuşulan şeyi, playlistlerdeki az bilinen şarkılar oldu.',
        'Yayın ekibi, radyonun popüler listeleri tekrarlamak yerine keşif odaklı bir müzik seçkisi sunmasını hedefliyor. Hafta sonları ise kültür ve sanat üzerine konuşma programları yer alıyor.',
        '## Dinleyiciden ilk mesajlar',
        'İlk hafta gelen mesajların çoğu aynı soruyu soruyordu: “Bu şarkı neydi?” Ekip, çalan şarkının bilgisini uygulamada göstermeye başladı bile.',
        'Radyo, bahar dönemi için öğrencilerden program önerileri bekliyor. Öneriler bölüm sekreterliği aracılığıyla iletilebiliyor.'
      ] },
    a7: { section: 'foto', issue: 12, date: '7 Aralık 2026', author: 'mert', mins: 2,
      title: 'Kış ışığında kampüs avlusu',
      dek: 'Yağmurdan sonra avluya düşen ışık, kampüsün en kalabalık yerini birkaç dakikalığına boşaltıyor.',
      img: 'img/documentary.jpg', imgCap: 'Yağmurdan sonra avlu.', credit: 'Fotoğraf: Mert Kaya',
      body: [
        'Ders arasında avlu her zaman kalabalıktır. Ama yağmur dindikten hemen sonra, herkes henüz içerideyken, birkaç dakikalığına bütün avlu yalnızca ışığa ve ıslak taşlara kalıyor.',
        'Bu kareyi o birkaç dakikanın içinde çektim. İki kişi yürüyor, biri acele ediyor, öbürü hiç acele etmiyor; avlunun bütün hikâyesi o ikisinin arasındaki mesafede.'
      ] },
    a8: { section: 'karikatur', issue: 12, date: '7 Aralık 2026', author: 'mert', mins: 1, cartoon: true,
      title: 'Vize haftasında dikey video çekmek yasaklandı.',
      dek: 'Haftanın karikatürü.',
      img: 'img/cartoon.jpg', imgCap: '“Vize haftasında dikey video çekmek yasaklandı.”', credit: 'Çizim: Mert Kaya',
      body: [] },

    b1: { section: 'haber', issue: 11, date: '30 Kasım 2026', author: 'deniz', mins: 3,
      title: 'Kütüphanede gece vardiyası',
      dek: 'Sınav haftası öncesi kütüphanede uzun çalışma saatleri için ilk deneme yapıldı.',
      img: 'img/issue11.jpg', imgCap: 'Okuma salonu, gece yarısına doğru.', credit: 'Çizim: Mert Kaya',
      body: [
        'Kütüphane, sınav haftası öncesinde bir haftalık gece çalışma denemesi yaptı. Okuma salonu bu süre boyunca gece yarısına kadar açık kaldı.',
        'Görevliler, son saatlerde salonun hâlâ yarıya yakın dolu olduğunu söylüyor. Deneme sonuçları, final haftası için uzatılmış çalışma saatlerinin planlanmasında kullanılacak.'
      ] },
    b2: { section: 'kose', issue: 11, date: '30 Kasım 2026', author: 'elif', mins: 5,
      title: 'Sessize aldığımız şehir',
      dek: 'Bildirimleri kapattığımızda telefon susuyor; peki şehrin sesine ne oluyor?',
      img: 'img/bench.jpg', imgCap: 'Avlu, öğle arası.', credit: 'Çizim: Mert Kaya',
      body: [
        'Bir hafta boyunca telefonumun bütün bildirimlerini kapattım. İlk gün sürekli ekrana baktım; ikinci gün, kantindeki çay kaşıklarının sesini duydum.',
        'Şehir sessiz değilmiş. Biz onu bir süredir başka bir sesin altında dinliyormuşuz. Bildirimleri geri açtığımda, birkaç uygulamayı kapalı bıraktım; çay kaşıklarını kaybetmek istemedim.'
      ] },
    b3: { section: 'roportaj', issue: 11, date: '30 Kasım 2026', author: 'ece', mins: 8,
      title: 'Kampüsün en eski radyocusu anlatıyor',
      dek: 'Yirmi yıl önce koridorda kurulan bir hoparlörle başlayan yayın maceraları.',
      img: 'img/radio.jpg', imgCap: 'Eski stüdyodan kalan mikrofon.', credit: 'Çizim: Mert Kaya',
      body: [
        '“O zaman radyo dediğimiz şey, koridora asılmış tek bir hoparlördü,” diye başlıyor. Öğle aralarında şarkı çalıp duyuru okuyan bir grup öğrencinin hikâyesi bu.',
        'Bugün internet üzerinden yayın yapan öğrenci radyolarını dinlerken gülümsüyor: “Teknoloji değişti ama dert aynı: Birisi dinliyor mu?”'
      ] },
    b4: { section: 'deneme', issue: 11, date: '30 Kasım 2026', author: 'selin', mins: 5,
      title: 'Bir otobüs durağında beklemek',
      dek: 'Beklemek, şehrin bize öğrettiği en eski ders olabilir.',
      img: 'img/issue09.jpg', imgCap: 'Bir ara sokak, sabah.', credit: 'Çizim: Mert Kaya',
      body: [
        'Otobüsün kaç dakika sonra geleceğini gösteren ekran bozulduğunda durağın havası değişti. İnsanlar birbirine sormaya başladı.',
        'Belki de bekleme, bilgiyle değil başkalarıyla birlikte katlanılan bir şeydir. Ekran ertesi gün tamir edildi; kimse kimseye bir şey sormadı.'
      ] },
    b5: { section: 'elestiri', issue: 11, date: '30 Kasım 2026', author: 'bora', mins: 6,
      title: 'Jenerik akarken salonda kalmak',
      dek: 'Film bitti, ışıklar yanmadı. Jenerik, filmin son sahnesi olabilir mi?',
      img: 'img/issue08.jpg', imgCap: 'Salon, jenerik sırasında.', credit: 'Çizim: Mert Kaya',
      body: [
        'Jenerik başladığında salonun yarısı kalkar. Kalanlar ise bir filmin, adı geçen yüzlerce insanın emeğiyle var olduğunu satır satır izler.',
        'Bazı yönetmenler bunu bilir ve jeneriğin altına son bir ses, son bir görüntü saklar. Kalmak, filme verilecek en sessiz alkıştır.'
      ] },

    c1: { section: 'kose', issue: 10, date: '23 Kasım 2026', author: 'elif', mins: 5,
      title: 'Bir sesli mesajın ömrü',
      dek: 'Dinlenmeyi bekleyen sesli mesajlar, yazılı mesajlardan neden daha ağır gelir?',
      img: 'img/issue10.jpg', imgCap: 'Bir stüdyo masası.', credit: 'Çizim: Mert Kaya',
      body: [
        'Annem uzun sesli mesajlar gönderir. Yazılı mesajı hemen okurum, sesli mesajı ise “uygun bir an” için saklarım. Uygun an bazen hiç gelmez.',
        'Ses, yazının sakladığı şeyi saklayamıyor: Nefesi, duraksamayı, arkada açık kalan televizyonu. Belki de bu yüzden dinlemeyi erteliyoruz; bir sesi dinlemek, birini odaya almak demek.'
      ] },
    c2: { section: 'kampus', issue: 10, date: '23 Kasım 2026', author: 'can', mins: 4,
      title: 'Kampüste bir ses haritası',
      dek: 'Öğrenciler kampüsün farklı noktalarından ses kayıtları topluyor.',
      img: 'img/radio.jpg', imgCap: 'Kayıt ekipmanı.', credit: 'Çizim: Mert Kaya',
      body: [
        'Ses kaydı dersi öğrencileri, kampüsün her köşesinden bir dakikalık kayıtlar toplayarak bir ses haritası hazırlıyor.',
        'Kantinin uğultusu, kütüphanenin sessizliği ve avludaki kuşlar haritada yan yana duracak. Proje bahar döneminde sergilenecek.'
      ] },
    c3: { section: 'elestiri', issue: 10, date: '23 Kasım 2026', author: 'bora', mins: 6,
      title: 'Belgeselde sesin dürüstlüğü',
      dek: 'Bir belgeselde görüntü kadar ses de tanıklık eder.',
      img: 'img/projector.jpg', imgCap: 'Bir gösterim öncesi.', credit: 'Çizim: Mert Kaya',
      body: [
        'Belgesel denince aklımıza önce kamera gelir. Oysa bir mekânın gerçekliğini çoğu zaman sesi taşır: rüzgâr, uzak bir trafik, bir kapının gıcırtısı.',
        'Sonradan eklenen müzik bu tanıklığı kolayca bastırabilir. Sesi dürüst bırakmak, izleyiciye o yerde bulunma hakkı tanımaktır.'
      ] },

    d1: { section: 'deneme', issue: 9, date: '16 Kasım 2026', author: 'selin', mins: 5,
      title: 'Bir ara sokağın saatleri',
      dek: 'Aynı sokak, günün her saatinde başka bir hikâye anlatıyor.',
      img: 'img/issue09.jpg', imgCap: 'Çamaşır ipleri ve bisikletler.', credit: 'Çizim: Mert Kaya',
      body: [
        'Sabah yedide sokakta yalnızca fırının kokusu var. Öğlen çamaşır ipleri doluyor, akşamüstü bisikletler duvara yaslanıyor.',
        'Bir sokağı tanımak için onu bir kez değil, saatlerce izlemek gerekiyor. Haritalar sokağın yerini gösterir, saatlerini değil.'
      ] },
    d2: { section: 'foto', issue: 9, date: '16 Kasım 2026', author: 'mert', mins: 2,
      title: 'Çamaşır ipindeki mahalle',
      dek: 'Bir mahallenin hikâyesini balkonlar arasındaki iplerden okumak.',
      img: 'img/issue09.jpg', imgCap: 'Balkonlar arasında.', credit: 'Fotoğraf: Mert Kaya',
      body: [
        'Balkonlar arasına gerilen iplerde her evin başka bir rengi var. Bir hafta boyunca aynı sokağı aynı saatte fotoğrafladım; ipler her gün başka bir hikâye anlattı.'
      ] },
    d3: { section: 'haber', issue: 9, date: '16 Kasım 2026', author: 'deniz', mins: 2,
      title: 'Kampüse bisiklet park alanları geliyor',
      dek: 'Fakülte binalarının önüne yeni bisiklet park alanları yapılacak.',
      img: 'img/bench.jpg', imgCap: 'Fakülte önündeki avlu.', credit: 'Çizim: Mert Kaya',
      body: [
        'Öğrenci temsilciliğinin önerisiyle fakülte binalarının önüne bisiklet park alanları yapılacak. İlk alanın dönem sonundan önce tamamlanması planlanıyor.'
      ] },

    e1: { section: 'elestiri', issue: 8, date: '9 Kasım 2026', author: 'bora', mins: 6,
      title: 'Perde arasında konuşmak',
      dek: 'Eski salonlardaki ara, filmi bölmüyor muydu, yoksa tamamlıyor muydu?',
      img: 'img/issue08.jpg', imgCap: 'Eski bir sinema salonu.', credit: 'Çizim: Mert Kaya',
      body: [
        'Eski salonlarda filmin ortasında ışıklar yanardı. Herkes ilk yarı hakkında birkaç cümle kurar, sonra yeniden karanlığa dönerdi.',
        'Ara, filmi böldüğü kadar seyirciyi de birbirine bağlardı. Bugün evde tek başına durdurduğumuz filmlerde o kısa konuşma eksik.'
      ] },
    e2: { section: 'roportaj', issue: 8, date: '9 Kasım 2026', author: 'ece', mins: 7,
      title: 'Mahalle sinemasının son biletçisi',
      dek: 'Otuz yıl gişede çalışan bir biletçi, salonun en iyi koltuğunu açıklıyor.',
      img: 'img/projector.jpg', imgCap: 'Makine dairesi.', credit: 'Çizim: Mert Kaya',
      body: [
        '“En iyi koltuk mu? Ortadaki değil, kapıya yakın olan. Film kötüyse sessizce çıkarsın,” diyor gülerek.',
        'Otuz yıl boyunca bilet kesmiş. Salon kapandığında son bileti kendisi almış, filmi de en arkadan izlemiş.'
      ] },
    e3: { section: 'kose', issue: 8, date: '9 Kasım 2026', author: 'elif', mins: 4,
      title: 'Ön sıradan bakmak',
      dek: 'Sınıfta ön sırada oturmak, dikkat mi yoksa cesaret mi ister?',
      img: 'img/bench.jpg', imgCap: 'Ders arası.', credit: 'Çizim: Mert Kaya',
      body: [
        'Bütün okul hayatım boyunca arka sıralarda oturdum. Bu dönem bir derse geç kalınca ön sırada kaldım ve ilk kez hocanın sesini değil, sesindeki tereddüdü duydum.',
        'Ön sıra, söylenene değil söyleyene yakın olmak demekmiş. Sonraki haftalarda kimse beni oraya zorlamadı, ama oradan kalkmadım.'
      ] }
  },

  // Yazar defteri ve editör masası için başlangıç verisi (deneme sürümü, telefonda saklanır).
  desk: {
    me: 'elif',
    nextIssue: { no: 13, date: '14 Aralık 2026' },
    slots: [
      { key: 'kapak', name: 'Kapak yazısı', item: null },
      { key: 'kose', name: 'Köşe', item: null },
      { key: 'roportaj', name: 'Röportaj', item: null },
      { key: 'deneme', name: 'Deneme', item: 's2' },
      { key: 'elestiri', name: 'Eleştiri', item: null },
      { key: 'karikatur', name: 'Karikatür', item: 's3' }
    ],
    items: {
      k0: { author: 'elif', section: 'kose', status: 'yayinda', edited: '6 Aralık 2026', issue: 12, articleId: 'a1',
        title: 'Ekranın öbür yüzünde büyümek' },
      k1: { author: 'elif', section: 'kose', status: 'taslak', edited: '12 Aralık 2026',
        title: 'Kentin eski sesleri',
        dek: 'Bir kaset kutusundan çıkan kayıtlar, şehrin artık duymadığımız seslerini geri getiriyor.',
        img: 'img/typewriter.jpg', imgCap: 'Eski kayıtların arasında bir akşam.', credit: 'Mert Kaya',
        html: '<p>Tavan arasındaki kutuyu açtığımda, bantların üzerindeki tarihleri önce okuyamadım. Birini çalara taktım. Kayıtta uzaktan geçen bir vapurun düdüğüyle, sokağımızdaki satıcının sesi birbirine karışıyordu.</p><p>O kayıtlardan önce şehri daha sessiz hatırlıyordum. Eski kayıtlarda vapur düdüğünü duymak bugünkünden daha kolaydı. Ama bandı yeniden dinleyince fark ettim: Sesler azalmamış, sadece birbirine karışma biçimleri değişmişti.</p><h3>Dinlemeyi yeniden öğrenmek</h3><p>Bantlardan birinde anneannem pazarın yolunu tarif ediyor. Cümlesinin ortasında duruyor; bir bisiklet zili çalıyor. Bugün o köşeden geçerken, ilk defa etrafıma bakmadan bir süre bekledim.</p><blockquote>Kayıt bittiğinde bile insan, şehrin bir sonraki sesini bekliyor.</blockquote><figure><img src="img/documentary.jpg"><figcaption>Kampüs arşivinden: Kış ışığında avlu.</figcaption></figure><h3>Sesi paylaşmak</h3><p>Kayıtların bir kopyasını mahalledeki kütüphaneye bıraktım. Belki bir gün başka biri bu sesleri duyar ve kendi şehrinden bir ayrıntıyı hatırlar. Bir arşivin en güzel yanı, anlatının orada bitmemesi.</p>' },
      k2: { author: 'elif', section: 'deneme', status: 'editorde', edited: '11 Aralık 2026', sent: '11 Aralık, 18.05',
        title: 'Son vapurdan önce',
        dek: 'Gece yarısına doğru iskelede bekleyenlerin acelesi başka.',
        img: 'img/ferry.jpg', imgCap: 'Son vapurun penceresinden.', credit: 'Mert Kaya',
        html: '<p>Son vapura beş dakika kala iskeledeki herkes birbirine benziyor: Elinde poşetiyle koşan, bileti çoktan okutmuş ama yine de saate bakan, hiç acele etmeyen.</p><p>Bu kalabalıkta beni en çok, vapuru kaçırmayı göze almış gibi duran yaşlı adam etkiledi. Vapur kalkarken iskelede kaldı ve denize baktı. Belki de bazı yolculuklar, binmeden de tamamlanıyordur.</p>' },
      k3: { author: 'elif', section: 'kose', status: 'duzeltme', edited: '10 Aralık 2026', sent: '10 Aralık, 11.20',
        title: 'Bir sesin peşinde',
        dek: 'Tavan arasındaki bir kaset kutusundan çıkan kayıtlar, yıllardır duymadığımız sesleri geri getiriyor ve sokağın hafızasına yeniden bakmamızı sağlıyor.',
        img: 'img/radio.jpg', imgCap: 'Eski bir kasetçalar.', credit: 'Mert Kaya',
        html: '<p>Tavan arasındaki kutuyu açtığımda, bantların üzerindeki tarihleri önce okuyamadım. Birini çalara taktım. Kayıtta uzaktan geçen bir vapurun düdüğüyle, sokağımızdaki satıcının sesi birbirine karışıyordu.</p><p>O kayıtlardan önce şehri daha sessiz hatırlıyordum. Eski kayıtlarda vapur düdüğünü duymak bugünkünden daha kolaydı. Ama bandı yeniden dinleyince fark ettim: Sesler azalmamış, sadece birbirine karışma biçimleri değişmişti.</p><h3>Dinlemeyi yeniden öğrenmek</h3><p>Bantlardan birinde anneannem pazarın yolunu tarif ediyor. Cümlesinin ortasında duruyor; bir bisiklet zili çalıyor. Bugün o köşeden geçerken, ilk defa etrafıma bakmadan bir süre bekledim.</p>',
        comments: [
          { target: 'dek', note: 'Spotu biraz kısaltalım.' },
          { quote: 'Eski kayıtlarda vapur düdüğünü duymak bugünkünden daha kolaydı.', note: 'Bu iddia için bir kaynak gerekiyor.' }
        ],
        editorNote: 'Ses kayıtlarının tarihini ve kaynağını ekleyebilir misin?' },
      s1: { author: 'ece', section: 'roportaj', status: 'incelemede', sent: 'Dün, 16.25',
        title: 'Sahne kapanınca',
        dek: 'Kampüs tiyatro topluluğunun ışıkçısıyla, perde indikten sonraki yarım saat üzerine.',
        img: 'img/issue08.jpg', imgCap: 'Boş salon, gösteriden sonra.', credit: 'Mert Kaya',
        html: '<p>Seyirci çıktıktan sonra salonda yalnızca ışıkçı kalıyor. “Asıl gösteri o zaman başlar,” diyor; projektörleri tek tek kapatırken sahnenin nasıl yavaş yavaş sıradan bir zemine döndüğünü anlatıyor.</p><p>Topluluğa üç yıl önce katılmış. O zamandan beri hiçbir oyunu seyirci koltuğundan izlememiş.</p>' },
      s2: { author: 'selin', section: 'deneme', status: 'onaylandi', sent: '10 Aralık, 14.10',
        title: 'Bir sokağın hafızası',
        dek: 'Yıkılan bir binanın yerine bakarken, sokağın neyi hatırladığını düşünmek.',
        img: 'img/issue09.jpg', imgCap: 'Eski sokak.', credit: 'Mert Kaya',
        html: '<p>Köşedeki bina yıkıldığında sokak bir anda genişledi. Aylarca o boşluktan geçip gittik; kimse tam olarak orada ne olduğunu hatırlamıyordu.</p><p>Bir sokağın hafızası binalarda değil, o binaların önünden geçenlerin alışkanlıklarında. Hâlâ o köşede yavaşlıyorum.</p>' },
      s3: { author: 'mert', section: 'karikatur', status: 'onaylandi', sent: '9 Aralık, 10.00', cartoon: true,
        title: 'Kış provası',
        dek: 'Haftanın karikatürü.',
        img: 'img/cartoon.jpg', imgCap: '“Final haftası provası: Herkes telefonunu yan çevirsin.”', credit: 'Mert Kaya',
        html: '' }
    }
  }
};
