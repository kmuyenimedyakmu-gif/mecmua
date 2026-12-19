# Mecmua

Yeni Medya ve İletişim öğrencilerinin haftalık dergisi — Android uygulaması (sürüm 0.8).

- Ekranlar `app/src/main/assets/www` klasöründeki web sayfasıdır (index.html, app.css, app.js).
- Sunucu: Supabase (proje `hcolarslnwgjnppmhvbt`, Avrupa). Adres ve herkese açık anahtar `config.js` içinde.
- Veritabanı şeması, güvenlik kuralları ve yayımlama fonksiyonu: `sql/01_sema.sql`.
- Örnek sayılar (8–12): `sql/02_ornek_icerik.sql`. Gerçek sayılar başlayınca `sql/03_ornekleri_sil.sql` ile silinebilir.
- Her sayı veritabanına kaydedilir; Sayı 14 kaydı: `sql/06_sayi14.sql`. Sayıya özel paralaks kapak sunucudaki sayı kaydının `layers` alanından gelir (`sql/07_kapak_katmanlari.sql`); görselleri `img/sNN/` klasörüne konur. Yeni kapak için APK yeniden kurulmaz.
- Bu depoya her yüklemede GitHub Actions APK'yı yeniden üretir: **Releases → Mecmua - son sürüm → Mecmua.apk**

## Roller
- **Okur:** Giriş yapmadan okur.
- **Aday:** E-postasıyla giriş yapıp adını yazan öğrenci. Editör onaylayana kadar yazı gönderemez.
- **Yazar:** Editörün onayladığı öğrenci. Taslak yazar, editöre gönderir.
- **Editör:** `editor_emails` tablosundaki adreslerle giriş yapanlar. Yazar başvurularını onaylar,
  yazıları inceler, sayı planını kurar ve sayıyı yayımlar.
