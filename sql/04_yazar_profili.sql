-- Mecmua · 04 · yazar profili: fotoğraf ve kısa tanıtım
alter table public.profiles add column if not exists img text;
alter table public.profiles add column if not exists bio text;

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
