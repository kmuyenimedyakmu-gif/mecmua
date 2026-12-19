-- Arşiv küçük resimleri: Sayı 13 ve 14'ün kapağı, paralaks kapağın tek resim hâli.
-- Adresler sitenin kendisinden gelir; eski APK'larda da görünür.
update public.issues set cover = 'https://kmuyenimedyakmu-gif.github.io/mecmua/img/s13/kapak.webp' where no = 13;
update public.issues set cover = 'https://kmuyenimedyakmu-gif.github.io/mecmua/img/s14/kapak.webp' where no = 14;
select no, title, cover from public.issues order by no desc limit 2;
