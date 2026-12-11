-- Mecmua veritabanı şeması
-- Roller: aday (giriş yaptı, onay bekliyor), yazar, editor, reddedildi

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  class_info text,
  role text not null default 'aday' check (role in ('aday','yazar','editor','reddedildi')),
  img text,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.editor_emails (email text primary key);

create table if not exists public.authors (
  id text primary key,
  user_id uuid unique references public.profiles(id) on delete set null,
  name text not null,
  column_name text,
  bio text,
  class_info text,
  img text,
  short text,
  columnist_order int
);

create table if not exists public.articles (
  id text primary key,
  section text not null,
  issue int,
  date_label text,
  author text references public.authors(id),
  mins int not null default 1,
  title text not null,
  dek text,
  img text, img_cap text, credit text,
  body jsonb, html text,
  cartoon boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.issues (
  no int primary key,
  date_label text not null,
  title text,
  cover text,
  lead text,
  items jsonb not null default '[]',
  cartoon text,
  more jsonb not null default '[]',
  brief jsonb not null default '[]',
  contents jsonb not null default '[]',
  published_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  section text not null default 'kose',
  status text not null default 'taslak' check (status in ('taslak','editorde','incelemede','duzeltme','onaylandi','yayinda')),
  title text not null default '',
  dek text not null default '',
  img text, img_cap text, credit text,
  html text not null default '',
  cartoon boolean not null default false,
  comments jsonb not null default '[]',
  resolved jsonb not null default '[]',
  editor_note text,
  issue int, article_id text,
  edited_at timestamptz not null default now(),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.desk (
  id int primary key default 1 check (id = 1),
  next_no int not null,
  next_date date not null,
  slots jsonb not null
);

-- ---------------------------------------------------------------- yardımcılar
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_editor() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.my_role() = 'editor', false) $$;

create or replace function public.is_writer() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.my_role() in ('yazar','editor'), false) $$;

create or replace function public.tr_date(d date) returns text
language sql immutable as
$$ select extract(day from d)::int || ' ' ||
   (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from d)::int]
   || ' ' || extract(year from d)::int $$;

-- yeni giriş yapan herkes için profil; editör listesindeki adresler doğrudan editör olur
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email,
          case when exists (select 1 from public.editor_emails e where lower(e.email) = lower(new.email))
               then 'editor' else 'aday' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- rolü ve e-postayı yalnızca editör değiştirebilir
create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_editor() then
    new.role := old.role;
    new.email := old.email;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile();

-- profil değişince yayımlanmış yazar kaydı da güncellensin (ad, sınıf, fotoğraf, tanıtım)
create or replace function public.sync_author() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.img is not null and new.img !~ '^https://[a-z0-9]+\.supabase\.co/storage/' then
    new.img := old.img;
  end if;
  update public.authors set
    name = coalesce(nullif(new.full_name, ''), name),
    class_info = new.class_info,
    img = new.img,
    bio = new.bio,
    short = coalesce(nullif(case when length(new.bio) > 160 then left(new.bio, 157) || '…' else new.bio end, ''), short)
  where user_id = new.id;
  return new;
end $$;

drop trigger if exists profiles_sync on public.profiles;
create trigger profiles_sync before update on public.profiles
  for each row execute function public.sync_author();


-- yazar yalnızca kendi taslağını düzenleyip editöre gönderebilir; yorumlara ve karara dokunamaz
create or replace function public.protect_item() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_editor() then
    if tg_op = 'UPDATE' and new.status = 'editorde' and old.status is distinct from 'editorde' and old.author_id = auth.uid() then
      new.sent_at := now();
      new.resolved := old.resolved || old.comments;
      new.comments := '[]';
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.author_id := auth.uid();
    new.status := 'taslak';
    new.comments := '[]'; new.resolved := '[]';
    new.editor_note := null; new.issue := null; new.article_id := null; new.sent_at := null;
    return new;
  end if;
  if old.status not in ('taslak','duzeltme') then
    raise exception 'Bu yazı şu an düzenlenemez';
  end if;
  if new.status not in ('taslak','duzeltme','editorde') then
    raise exception 'Geçersiz durum';
  end if;
  new.author_id := old.author_id;
  new.editor_note := old.editor_note;
  new.issue := old.issue;
  new.article_id := old.article_id;
  if new.status = 'editorde' then
    new.sent_at := now();
    new.resolved := old.resolved || old.comments;
    new.comments := '[]';
  else
    new.status := old.status;
    new.comments := old.comments;
    new.resolved := old.resolved;
    new.sent_at := old.sent_at;
  end if;
  new.edited_at := now();
  return new;
end $$;

drop trigger if exists items_protect on public.items;
create trigger items_protect before insert or update on public.items
  for each row execute function public.protect_item();

-- ---------------------------------------------------------------- satır güvenliği
alter table public.profiles enable row level security;
alter table public.editor_emails enable row level security;
alter table public.authors enable row level security;
alter table public.articles enable row level security;
alter table public.issues enable row level security;
alter table public.items enable row level security;
alter table public.desk enable row level security;

drop policy if exists "profil okuma" on public.profiles;
create policy "profil okuma" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_editor());
drop policy if exists "profil guncelleme" on public.profiles;
create policy "profil guncelleme" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_editor()) with check (id = auth.uid() or public.is_editor());

drop policy if exists "herkes okur" on public.authors;
create policy "herkes okur" on public.authors for select to anon, authenticated using (true);
drop policy if exists "editor yazar" on public.authors;
create policy "editor yazar" on public.authors for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists "herkes okur" on public.articles;
create policy "herkes okur" on public.articles for select to anon, authenticated using (true);
drop policy if exists "editor yazi" on public.articles;
create policy "editor yazi" on public.articles for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists "herkes okur" on public.issues;
create policy "herkes okur" on public.issues for select to anon, authenticated using (true);
drop policy if exists "editor sayi" on public.issues;
create policy "editor sayi" on public.issues for all to authenticated using (public.is_editor()) with check (public.is_editor());

drop policy if exists "kendi yazilari" on public.items;
create policy "kendi yazilari" on public.items for select to authenticated
  using (author_id = auth.uid() or public.is_editor());
drop policy if exists "yazar ekler" on public.items;
create policy "yazar ekler" on public.items for insert to authenticated
  with check (public.is_writer());
drop policy if exists "yazar gunceller" on public.items;
create policy "yazar gunceller" on public.items for update to authenticated
  using (author_id = auth.uid() or public.is_editor())
  with check (author_id = auth.uid() or public.is_editor());
drop policy if exists "taslak siler" on public.items;
create policy "taslak siler" on public.items for delete to authenticated
  using ((author_id = auth.uid() and status = 'taslak') or public.is_editor());

drop policy if exists "editor masa" on public.desk;
create policy "editor masa" on public.desk for all to authenticated
  using (public.is_editor()) with check (public.is_editor());

-- ---------------------------------------------------------------- erişim izinleri
grant usage on schema public to anon, authenticated;
grant select on public.authors, public.articles, public.issues to anon;
grant select, insert, update, delete on public.authors, public.articles, public.issues, public.items, public.desk to authenticated;
grant select, update on public.profiles to authenticated;
grant execute on function public.my_role(), public.is_editor(), public.is_writer(), public.tr_date(date) to anon, authenticated;

-- ---------------------------------------------------------------- sayıyı yayımla
create or replace function public.publish_issue() returns int
language plpgsql security definer set search_path = public as $$
declare
  d public.desk;
  s jsonb;
  it public.items;
  prof public.profiles;
  aid text; au text;
  lead_id text; cartoon_id text;
  others jsonb := '[]';
  contents jsonb := '[]';
  page int := 4; n int; cnt int := 0;
  lead_a public.articles;
  is_cartoon boolean;
begin
  if not public.is_editor() then raise exception 'Yalnızca editör yayımlayabilir'; end if;
  select * into d from public.desk where id = 1 for update;
  for s in select * from jsonb_array_elements(d.slots) loop
    if coalesce(s->>'item','') = '' then continue; end if;
    select * into it from public.items where id = (s->>'item')::uuid;
    if not found then continue; end if;
    au := it.author_id::text;
    if not exists (select 1 from public.authors where id = au) then
      select * into prof from public.profiles where id = it.author_id;
      insert into public.authors (id, user_id, name, class_info, short, bio, img)
      values (au, it.author_id, coalesce(nullif(prof.full_name,''), split_part(prof.email,'@',1)), prof.class_info,
              coalesce(nullif(case when length(prof.bio) > 160 then left(prof.bio, 157) || '…' else prof.bio end,''), 'Mecmua yazarı.'), prof.bio, prof.img);
    end if;
    is_cartoon := it.cartoon or it.section = 'karikatur';
    aid := 'y' || substr(replace(it.id::text,'-',''), 1, 12);
    n := greatest(1, round(coalesce(array_length(regexp_split_to_array(
           trim(regexp_replace(coalesce(it.html,''), '<[^>]+>', ' ', 'g')), '\s+'), 1), 0) / 200.0)::int);
    insert into public.articles (id, section, issue, date_label, author, mins, title, dek, img, img_cap, credit, html, cartoon)
    values (aid, it.section, d.next_no, public.tr_date(d.next_date), au, n, it.title, it.dek, it.img, it.img_cap,
            case when coalesce(it.credit,'') = '' then null
                 when it.section = 'foto' then 'Fotoğraf: ' || it.credit else 'Çizim: ' || it.credit end,
            it.html, is_cartoon)
    on conflict (id) do update set issue = excluded.issue, date_label = excluded.date_label, title = excluded.title,
      dek = excluded.dek, img = excluded.img, img_cap = excluded.img_cap, credit = excluded.credit,
      html = excluded.html, mins = excluded.mins, cartoon = excluded.cartoon;
    update public.items set status = 'yayinda', issue = d.next_no, article_id = aid where id = it.id;
    if s->>'key' = 'kapak' and lead_id is null then lead_id := aid;
    elsif is_cartoon then cartoon_id := aid;
    else others := others || to_jsonb(aid);
    end if;
    contents := contents || jsonb_build_array(jsonb_build_array(lpad(page::text, 2, '0'), aid));
    page := page + case when is_cartoon then 2 else 6 end;
    cnt := cnt + 1;
  end loop;
  if cnt = 0 then raise exception 'Sayı planı boş'; end if;
  if lead_id is null then
    if jsonb_array_length(others) > 0 then lead_id := others->>0; others := others - 0;
    else lead_id := cartoon_id; cartoon_id := null; end if;
  end if;
  select * into lead_a from public.articles where id = lead_id;
  insert into public.issues (no, date_label, title, cover, lead, items, cartoon, contents)
  values (d.next_no, public.tr_date(d.next_date), lead_a.title, coalesce(lead_a.img, 'img/cover.jpg'),
          lead_id, others, cartoon_id, contents);
  update public.desk set
    next_no = d.next_no + 1,
    next_date = d.next_date + 7,
    slots = (select jsonb_agg(jsonb_set(x, '{item}', 'null'::jsonb)) from jsonb_array_elements(d.slots) x)
  where id = 1;
  return d.next_no;
end $$;
revoke all on function public.publish_issue() from public, anon;
grant execute on function public.publish_issue() to authenticated;

-- ---------------------------------------------------------------- görseller
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gorseller', 'gorseller', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "yazar gorsel yukler" on storage.objects;
create policy "yazar gorsel yukler" on storage.objects for insert to authenticated
  with check (bucket_id = 'gorseller' and public.is_writer() and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "gorsel silme" on storage.objects;
create policy "gorsel silme" on storage.objects for delete to authenticated
  using (bucket_id = 'gorseller' and (owner = auth.uid() or public.is_editor()));
