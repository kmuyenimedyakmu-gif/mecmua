# Mecmua

Yeni Medya ve İletişim öğrencilerinin haftalık dergisi — Android uygulaması (sürüm 0.2).

- Ekranlar `app/src/main/assets/www` klasöründeki web sayfasıdır (index.html, app.css, app.js).
- Sunucu: Supabase (proje `hcolarslnwgjnppmhvbt`, Avrupa). Adres ve herkese açık anahtar `config.js` içinde.
- Veritabanı şeması, güvenlik kuralları ve yayımlama fonksiyonu: `sql/01_sema.sql`.
- Örnek sayılar (8–12): `sql/02_ornek_icerik.sql`. Gerçek sayılar başlayınca `sql/03_ornekleri_sil.sql` ile silinebilir.
- Haftalık sayının web sitesi `site/dergi` klasöründedir (index.html güncel sayı, sayi-NN.html arşiv). Adresi: https://kmuyenimedyakmu-gif.github.io/mecmua/dergi/ — uygulamaya ve APK'ya dahil edilmez.
- Bu depoya her yüklemede GitHub Actions APK'yı yeniden üretir: **Releases → Mecmua - son sürüm → Mecmua.apk**

## Roller
- **Okur:** Giriş yapmadan okur.
- **Aday:** E-postasıyla giriş yapıp adını yazan öğrenci. Editör onaylayana kadar yazı gönderemez.
- **Yazar:** Editörün onayladığı öğrenci. Taslak yazar, editöre gönderir.
- **Editör:** `editor_emails` tablosundaki adreslerle giriş yapanlar. Yazar başvurularını onaylar,
  yazıları inceler, sayı planını kurar ve sayıyı yayımlar.
