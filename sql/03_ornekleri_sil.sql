-- Örnek (deneme) sayıları, yazıları ve yazarları siler. Gerçek sayılar 13'ten başlar, onlara dokunulmaz.
begin;
delete from public.issues where no between 8 and 12;
delete from public.articles where id ~ '^[a-e][0-9]$';
delete from public.authors where user_id is null and id in ('elif','selin','bora','deniz','ece','can','mert','derya');
commit;
