-- Sayıya özel paralaks kapak: katmanlar sayı kaydında tutulur, uygulama yeniden kurulmadan görünür.
-- Alanlar: sky, mid, front (görsel adresi: img/... ya da https://...), alt (ön katmanın açıklaması),
-- isteğe bağlı sky_pos (gökyüzünün kadraj noktası), mid_w / mid_b ve front_w / front_b (katman genişliği ve alttan uzaklığı).
alter table public.issues add column if not exists layers jsonb;

update public.issues set layers = jsonb_build_object(
  'sky', 'img/s14/sky.webp', 'mid', 'img/s14/dunes.webp', 'front', 'img/s14/walker.webp',
  'sky_pos', '30% 30%', 'mid_w', 'max(102vw, 150svh)', 'mid_b', '8%', 'front_w', 'max(104vw, 160svh)', 'front_b', '-22%',
  'alt', 'İki aylı bir çöl göğü altında kum tepesinin sırtında yürüyen pelerinli bir yolcu, arkasında bir deve kervanı ve önünde kumun altında bir şeyin kıpırdadığını gösteren dev halkalar'
) where no = 14;

-- Yeni bir sayı için örnek (görseller depoda app/src/main/assets/www/img/sNN/ klasörüne konur, site yayımlanınca adresleri çalışır):
-- update public.issues set layers = jsonb_build_object(
--   'sky', 'https://kmuyenimedyakmu-gif.github.io/mecmua/img/s15/sky.webp',
--   'mid', 'https://kmuyenimedyakmu-gif.github.io/mecmua/img/s15/mid.webp',
--   'front', 'https://kmuyenimedyakmu-gif.github.io/mecmua/img/s15/front.webp',
--   'alt', 'Ön katmanda görünenin kısa açıklaması') where no = 15;

select no, title, layers->>'sky' as gokyuzu from public.issues order by no desc limit 2;
