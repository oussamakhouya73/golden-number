-- Golden Number v2: tables, row level security and server side functions.
-- The browser never writes to a table that affects contests; it calls the functions below.

create schema if not exists private;
revoke all on schema private from public;

-- Tables -------------------------------------------------------------------

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 30),
  referral_code text unique check (referral_code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  is_root boolean not null default false,
  banned boolean not null default false,
  joined_grand_at timestamptz,
  join_ip_hash text,
  recovery_hash text unique,
  created_at timestamptz not null default now()
);

create table public.participant_devices (
  auth_uid uuid primary key references auth.users (id) on delete cascade,
  participant_id uuid not null references public.participants (id),
  created_at timestamptz not null default now()
);

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.contests (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('free', 'grand')),
  kind text not null check (kind in ('free', 'referral')),
  title text not null,
  prize text,
  referrals_per_chance int not null default 5 check (referrals_per_chance > 0),
  winners_count int not null default 1 check (winners_count > 0),
  status text not null default 'draft' check (status in ('draft', 'open', 'closed'))
);

insert into public.contests (slug, kind, title, prize) values
  ('free', 'free', 'سحب 500 درهم', '500 درهم'),
  ('grand', 'referral', 'الجائزة الكبرى', null);

create table public.referrals (
  referred_id uuid primary key references public.participants (id),
  referrer_id uuid not null references public.participants (id),
  status text not null default 'counted' check (status in ('counted', 'flagged', 'rejected')),
  ip_hash text,
  created_at timestamptz not null default now(),
  check (referrer_id <> referred_id)
);
create index on public.referrals (referrer_id, status);

create table public.chances (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants (id),
  contest_id uuid not null references public.contests (id),
  number int not null check (number > 0),
  voided boolean not null default false,
  used_at timestamptz,
  created_at timestamptz not null default now(),
  unique (participant_id, contest_id, number)
);

-- One phone number per participant and per contest, and the other way round.
create table public.contest_phones (
  contest_id uuid not null references public.contests (id),
  phone text not null,
  participant_id uuid not null references public.participants (id),
  primary key (contest_id, phone),
  unique (contest_id, participant_id)
);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null,
  participant_id uuid not null references public.participants (id),
  phone text not null,
  chance_id uuid unique references public.chances (id),
  created_at timestamptz not null default now(),
  foreign key (contest_id, phone) references public.contest_phones (contest_id, phone)
);
create unique index entries_free_once on public.entries (contest_id, participant_id) where chance_id is null;

create table public.winners (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id),
  entry_id uuid not null unique references public.entries (id),
  participant_id uuid not null references public.participants (id),
  phone text not null,
  pool_size int not null,
  drawn_by uuid not null,
  drawn_at timestamptz not null default now(),
  voided_at timestamptz,
  void_reason text,
  unique (contest_id, phone)
);

create table public.admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid not null,
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 5000),
  image_path text,
  likes_count int not null default 0,
  dislikes_count int not null default 0,
  comments_count int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.posts (created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  participant_id uuid not null references public.participants (id),
  author_name text not null,
  body text not null check (char_length(body) between 1 and 500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.comments (post_id, created_at);
create index on public.comments (parent_id);
create index on public.comments (participant_id);

create table public.reactions (
  post_id uuid not null references public.posts (id) on delete cascade,
  participant_id uuid not null references public.participants (id),
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (post_id, participant_id)
);

create table private.settings (
  id boolean primary key default true check (id),
  salt text not null default gen_random_uuid()::text || gen_random_uuid()::text
);
insert into private.settings default values;

create table private.rate_events (
  who text not null,
  action text not null,
  at timestamptz not null default now()
);
create index on private.rate_events (who, action, at);

-- Internal helpers ----------------------------------------------------------

create function private.me() returns uuid
language sql stable security definer set search_path = '' as $$
  select participant_id from public.participant_devices where auth_uid = auth.uid()
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
     and exists (select 1 from public.admins where user_id = auth.uid())
$$;

create function private.ip_hash() returns text
language sql stable security definer set search_path = '' as $$
  with h as (select nullif(current_setting('request.headers', true), '')::json as j),
  ip as (select coalesce(j ->> 'cf-connecting-ip', trim(split_part(j ->> 'x-forwarded-for', ',', 1))) as v from h)
  select case when coalesce(ip.v, '') = '' then null
    else encode(sha256(convert_to(ip.v || s.salt, 'UTF8')), 'hex') end
  from ip, private.settings s
$$;

-- Records an attempt and says whether it is within the limits (per session and per address).
create function private.allow(p_action text, p_max int, p_window interval) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_uid text := auth.uid()::text;
  v_ip text := private.ip_hash();
begin
  perform pg_advisory_xact_lock(hashtextextended(p_action || coalesce(v_ip, v_uid), 0));
  delete from private.rate_events where action = p_action and at < now() - p_window and who in (v_uid, v_ip);
  if (select count(*) from private.rate_events where who = v_uid and action = p_action) >= p_max
     or (select count(*) from private.rate_events where who = v_ip and action = p_action) >= p_max * 4 then
    return false;
  end if;
  insert into private.rate_events (who, action) values (v_uid, p_action);
  if v_ip is not null then
    insert into private.rate_events (who, action) values (v_ip, p_action);
  end if;
  return true;
end $$;

create function private.random_code(p_length int) returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := extensions.gen_random_bytes(p_length);
  result text := '';
begin
  for i in 0..p_length - 1 loop
    result := result || substr(alphabet, get_byte(bytes, i) % 32 + 1, 1);
  end loop;
  return result;
end $$;

create function private.normalize_phone(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    translate(coalesce(p, ''), '٠١٢٣٤٥٦٧٨٩', '0123456789'),
    '[\s().-]', '', 'g'),
    '^00', '+'),
    '^0([5-7][0-9]{8})$', '+212\1'),
    '^\+2120([5-7][0-9]{8})$', '+212\1')
$$;

create function private.log(p_action text, p_details jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.admin_log (admin_id, action, details) values (auth.uid(), p_action, p_details)
$$;

-- Keeps the chances of a participant in line with the number of counted referrals.
create function private.sync_chances(p_participant uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  c public.contests;
  p public.participants;
  target int;
begin
  select * into p from public.participants where id = p_participant for update;
  if p.is_root then return; end if;
  select * into c from public.contests where slug = 'grand';
  select count(*) / c.referrals_per_chance into target
    from public.referrals where referrer_id = p_participant and status = 'counted';
  insert into public.chances (participant_id, contest_id, number)
    select p_participant, c.id, n from generate_series(1, target) n
    on conflict (participant_id, contest_id, number) do nothing;
  update public.chances set voided = (number > target)
    where participant_id = p_participant and contest_id = c.id;
end $$;

-- Guards --------------------------------------------------------------------

create function private.forbid() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'immutable_record';
end $$;

create trigger admin_log_immutable before update or delete on public.admin_log
  for each row execute function private.forbid();
create trigger winners_keep before delete on public.winners
  for each row execute function private.forbid();
create trigger winners_frozen before update on public.winners for each row
  when (old.voided_at is not null
    or row(old.contest_id, old.entry_id, old.participant_id, old.phone, old.pool_size, old.drawn_by, old.drawn_at)
       is distinct from
       row(new.contest_id, new.entry_id, new.participant_id, new.phone, new.pool_size, new.drawn_by, new.drawn_at))
  execute function private.forbid();
create trigger referrals_fixed before update on public.referrals for each row
  when (old.referrer_id is distinct from new.referrer_id or old.referred_id is distinct from new.referred_id)
  execute function private.forbid();
create trigger chances_used_once before update on public.chances for each row
  when (old.used_at is not null and new.used_at is distinct from old.used_at)
  execute function private.forbid();

create function private.count_comments() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_post uuid := coalesce(new.post_id, old.post_id);
begin
  update public.posts set comments_count =
    (select count(*) from public.comments where post_id = v_post and not hidden)
    where id = v_post;
  return null;
end $$;
create trigger comments_counter after insert or update or delete on public.comments
  for each row execute function private.count_comments();

create function private.count_reactions() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_post uuid := coalesce(new.post_id, old.post_id);
begin
  perform 1 from public.posts where id = v_post for update;
  update public.posts set
    likes_count = (select count(*) from public.reactions where post_id = v_post and value = 1),
    dislikes_count = (select count(*) from public.reactions where post_id = v_post and value = -1)
    where id = v_post;
  return null;
end $$;
create trigger reactions_counter after insert or update or delete on public.reactions
  for each row execute function private.count_reactions();

-- Visitor functions ---------------------------------------------------------
-- They return {"ok": false, "error": "..."} for expected failures, so that rate limit records are kept.

create function public.set_name(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  v_me uuid;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'no_session'); end if;
  if char_length(v_name) not between 2 and 30 or v_name ~ '[[:cntrl:]<>]' then
    return jsonb_build_object('ok', false, 'error', 'bad_name');
  end if;
  if v_name ~* '(admin|الإدارة|الادارة|الرقم الذهبي)' then
    return jsonb_build_object('ok', false, 'error', 'name_reserved');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('name' || auth.uid()::text, 0));
  if not private.allow('set_name', 10, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  v_me := private.me();
  if v_me is null then
    insert into public.participants (name) values (v_name) returning id into v_me;
    insert into public.participant_devices (auth_uid, participant_id) values (auth.uid(), v_me);
  else
    update public.participants set name = v_name where id = v_me;
    update public.comments set author_name = v_name where participant_id = v_me;
  end if;
  return jsonb_build_object('ok', true, 'name', v_name);
end $$;

-- A private code that brings the account back on another phone or browser. Only its hash is stored.
create function public.new_recovery_code() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.me();
  v_code text := private.random_code(16);
begin
  if v_me is null then return jsonb_build_object('ok', false, 'error', 'no_name'); end if;
  if not private.allow('new_recovery', 5, interval '1 day') then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  update public.participants set recovery_hash = encode(sha256(convert_to(v_code, 'UTF8')), 'hex') where id = v_me;
  return jsonb_build_object('ok', true, 'code', v_code);
end $$;

create function public.recover_account(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[\s-]', '', 'g'));
  p public.participants;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'no_session'); end if;
  if not private.allow('recover', 5, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  select * into p from public.participants where recovery_hash = encode(sha256(convert_to(v_code, 'UTF8')), 'hex');
  if p.id is null then return jsonb_build_object('ok', false, 'error', 'no_such_code'); end if;
  insert into public.participant_devices (auth_uid, participant_id) values (auth.uid(), p.id)
    on conflict (auth_uid) do update set participant_id = excluded.participant_id;
  return jsonb_build_object('ok', true, 'name', p.name);
end $$;

-- Entering the big contest: a valid inviter code is required, and the referral counts at once.
create function public.join_grand(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[\s-]', '', 'g'));
  v_me uuid := private.me();
  v_ip text := private.ip_hash();
  v_mine text;
  me public.participants;
  inviter public.participants;
  v_status text := 'counted';
begin
  if v_me is null then return jsonb_build_object('ok', false, 'error', 'no_name'); end if;
  select * into me from public.participants where id = v_me for update;
  if me.referral_code is not null then return jsonb_build_object('ok', true, 'code', me.referral_code); end if;
  if me.banned then return jsonb_build_object('ok', false, 'error', 'banned'); end if;
  if (select status from public.contests where slug = 'grand') <> 'open' then
    return jsonb_build_object('ok', false, 'error', 'contest_closed');
  end if;
  if not private.allow('join', 10, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  select * into inviter from public.participants
    where referral_code = v_code and id <> v_me and not banned for update;
  if inviter.id is null then return jsonb_build_object('ok', false, 'error', 'no_such_code'); end if;

  -- Suspicious referrals are kept but wait for the administrator before they count.
  if not inviter.is_root and v_ip is not null and (
       v_ip = inviter.join_ip_hash
       or (select count(*) from public.referrals
           where referrer_id = inviter.id and ip_hash = v_ip and created_at > now() - interval '1 day') >= 2) then
    v_status := 'flagged';
  end if;

  loop
    v_mine := private.random_code(8);
    exit when not exists (select 1 from public.participants where referral_code = v_mine);
  end loop;
  update public.participants set referral_code = v_mine, joined_grand_at = now(), join_ip_hash = v_ip where id = v_me;
  insert into public.referrals (referred_id, referrer_id, status, ip_hash) values (v_me, inviter.id, v_status, v_ip);
  perform private.sync_chances(inviter.id);
  return jsonb_build_object('ok', true, 'code', v_mine);
end $$;

create function public.submit_entry(p_slug text, p_phone text, p_chance uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.me();
  v_phone text := private.normalize_phone(p_phone);
  v_saved text;
  v_chance uuid;
  me public.participants;
  c public.contests;
begin
  if v_me is null then return jsonb_build_object('ok', false, 'error', 'no_name'); end if;
  select * into me from public.participants where id = v_me for update;
  if me.banned then return jsonb_build_object('ok', false, 'error', 'banned'); end if;
  select * into c from public.contests where slug = p_slug for share;
  if c.id is null or c.status <> 'open' then return jsonb_build_object('ok', false, 'error', 'contest_closed'); end if;
  if not private.allow('entry', 20, interval '1 hour') then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  if not (case when v_phone like '+212%' then v_phone ~ '^\+212[5-7][0-9]{8}$' else v_phone ~ '^\+[0-9]{9,15}$' end) then
    return jsonb_build_object('ok', false, 'error', 'bad_phone');
  end if;

  if c.kind = 'referral' then
    select id into v_chance from public.chances
      where participant_id = v_me and contest_id = c.id and used_at is null and not voided
        and (p_chance is null or id = p_chance)
      order by number limit 1 for update;
    if v_chance is null then return jsonb_build_object('ok', false, 'error', 'no_chance'); end if;
  elsif exists (select 1 from public.entries where contest_id = c.id and participant_id = v_me) then
    return jsonb_build_object('ok', false, 'error', 'already_entered');
  end if;

  insert into public.contest_phones (contest_id, phone, participant_id) values (c.id, v_phone, v_me)
    on conflict do nothing;
  select phone into v_saved from public.contest_phones where contest_id = c.id and participant_id = v_me;
  if v_saved is null then return jsonb_build_object('ok', false, 'error', 'phone_used'); end if;
  if v_saved <> v_phone then return jsonb_build_object('ok', false, 'error', 'phone_mismatch'); end if;

  insert into public.entries (contest_id, participant_id, phone, chance_id) values (c.id, v_me, v_phone, v_chance);
  update public.chances set used_at = now() where id = v_chance;
  return jsonb_build_object('ok', true);
end $$;

create function public.my_dashboard() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_me uuid := private.me();
  me public.participants;
  per int;
  v_counted int;
  v_flagged int;
begin
  if v_me is null then return jsonb_build_object('ok', false, 'error', 'no_name'); end if;
  select * into me from public.participants where id = v_me;
  select referrals_per_chance into per from public.contests where slug = 'grand';
  select count(*) filter (where status = 'counted'), count(*) filter (where status = 'flagged')
    into v_counted, v_flagged from public.referrals where referrer_id = v_me;
  return jsonb_build_object(
    'ok', true, 'name', me.name, 'code', me.referral_code,
    'referrals', v_counted, 'under_review', v_flagged, 'per_chance', per,
    'until_next', per - v_counted % per,
    'free_entered', exists (select 1 from public.entries e join public.contests c on c.id = e.contest_id
                            where e.participant_id = v_me and c.slug = 'free'),
    'chances', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'number', number, 'used', used_at is not null) order by number)
                         from public.chances where participant_id = v_me and not voided), '[]'::jsonb));
end $$;

create function public.add_comment(p_post uuid, p_body text, p_parent uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.me();
  v_body text := btrim(coalesce(p_body, ''));
  v_parent uuid;
  v_id uuid;
  me public.participants;
begin
  if v_me is null then return jsonb_build_object('ok', false, 'error', 'no_name'); end if;
  select * into me from public.participants where id = v_me;
  if me.banned then return jsonb_build_object('ok', false, 'error', 'banned'); end if;
  if char_length(v_body) not between 1 and 500 then return jsonb_build_object('ok', false, 'error', 'bad_comment'); end if;
  if not exists (select 1 from public.posts where id = p_post) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if p_parent is not null then
    -- Replies are one level deep: answering a reply attaches to the same comment.
    select coalesce(parent_id, id) into v_parent from public.comments
      where id = p_parent and post_id = p_post and not hidden;
    if v_parent is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  end if;
  if not private.allow('comment', 5, interval '1 minute') then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  insert into public.comments (post_id, parent_id, participant_id, author_name, body)
    values (p_post, v_parent, v_me, me.name, v_body) returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id);
end $$;

-- value: 1 like, -1 dislike, 0 remove.
create function public.react(p_post uuid, p_value int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := private.me();
begin
  if v_me is null then return jsonb_build_object('ok', false, 'error', 'no_name'); end if;
  if p_value is null or p_value not in (-1, 0, 1) or not exists (select 1 from public.posts where id = p_post) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if (select banned from public.participants where id = v_me) then
    return jsonb_build_object('ok', false, 'error', 'banned');
  end if;
  if not private.allow('react', 60, interval '1 minute') then
    return jsonb_build_object('ok', false, 'error', 'too_many');
  end if;
  if p_value = 0 then
    delete from public.reactions where post_id = p_post and participant_id = v_me;
  else
    insert into public.reactions (post_id, participant_id, value) values (p_post, v_me, p_value)
      on conflict (post_id, participant_id) do update set value = excluded.value;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- Administrator functions ---------------------------------------------------

create function public.admin_create_root_code(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := private.random_code(8);
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  insert into public.participants (name, referral_code, is_root, joined_grand_at)
    values (p_name, v_code, true, now());
  perform private.log('root_code', jsonb_build_object('name', p_name, 'code', v_code));
  return jsonb_build_object('ok', true, 'code', v_code);
end $$;

create function public.admin_set_contest_status(p_slug text, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.contests;
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into c from public.contests where slug = p_slug for update;
  if c.id is null or p_status not in ('draft', 'open', 'closed') then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  if p_status <> 'closed' and exists (select 1 from public.winners where contest_id = c.id) then
    return jsonb_build_object('ok', false, 'error', 'already_drawn');
  end if;
  update public.contests set status = p_status where id = c.id;
  perform private.log('contest_status', jsonb_build_object('contest', p_slug, 'from', c.status, 'to', p_status));
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_review_referral(p_referred uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into r from public.referrals where referred_id = p_referred for update;
  if r.referred_id is null or p_status not in ('counted', 'flagged', 'rejected') then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  update public.referrals set status = p_status where referred_id = p_referred;
  perform private.sync_chances(r.referrer_id);
  perform private.log('referral_review', jsonb_build_object('referred', p_referred, 'from', r.status, 'to', p_status));
  return jsonb_build_object('ok', true);
end $$;

create function public.admin_set_banned(p_participant uuid, p_banned boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  update public.participants set banned = p_banned where id = p_participant;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  perform private.log('banned', jsonb_build_object('participant', p_participant, 'banned', p_banned));
  return jsonb_build_object('ok', true);
end $$;

-- Picks one eligible entry with cryptographic randomness. Every used chance is one ticket.
create function public.admin_draw_winner(p_slug text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.contests;
  v_pool uuid[];
  v_size int;
  v_pick int;
  v_bytes bytea;
  e public.entries;
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into c from public.contests where slug = p_slug for update;
  if c.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if c.status <> 'closed' then return jsonb_build_object('ok', false, 'error', 'close_first'); end if;
  if (select count(*) from public.winners where contest_id = c.id and voided_at is null) >= c.winners_count then
    return jsonb_build_object('ok', false, 'error', 'already_drawn');
  end if;
  select array_agg(en.id order by en.created_at, en.id) into v_pool
    from public.entries en
    join public.participants p on p.id = en.participant_id
    left join public.chances ch on ch.id = en.chance_id
    where en.contest_id = c.id and not p.banned and not coalesce(ch.voided, false)
      and not exists (select 1 from public.winners w
                      where w.contest_id = c.id and (w.participant_id = en.participant_id or w.phone = en.phone));
  v_size := coalesce(array_length(v_pool, 1), 0);
  if v_size = 0 then return jsonb_build_object('ok', false, 'error', 'no_entries'); end if;
  v_bytes := extensions.gen_random_bytes(7);
  v_pick := (('x' || encode(v_bytes, 'hex'))::bit(56)::bigint % v_size)::int + 1;
  select * into e from public.entries where id = v_pool[v_pick];
  insert into public.winners (contest_id, entry_id, participant_id, phone, pool_size, drawn_by)
    values (c.id, e.id, e.participant_id, e.phone, v_size, auth.uid());
  perform private.log('draw', jsonb_build_object('contest', p_slug, 'entry', e.id, 'pool', v_size));
  return jsonb_build_object('ok', true, 'phone', e.phone, 'pool', v_size);
end $$;

-- A result is never edited or deleted. It can be cancelled once, with a reason that stays in the log.
create function public.admin_void_winner(p_winner uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 5 then
    return jsonb_build_object('ok', false, 'error', 'reason_required');
  end if;
  update public.winners set voided_at = now(), void_reason = btrim(p_reason)
    where id = p_winner and voided_at is null;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  perform private.log('void_winner', jsonb_build_object('winner', p_winner, 'reason', btrim(p_reason)));
  return jsonb_build_object('ok', true);
end $$;

-- Privileges ----------------------------------------------------------------
-- Supabase grants everything on new objects by default, so start from nothing.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all tables in schema private from public, anon, authenticated;

grant usage on schema private to anon, authenticated;
grant execute on function private.me(), private.is_admin() to anon, authenticated;

grant execute on function
  public.set_name(text), public.new_recovery_code(), public.recover_account(text),
  public.join_grand(text), public.submit_entry(text, text, uuid), public.my_dashboard(),
  public.add_comment(uuid, text, uuid), public.react(uuid, int),
  public.admin_create_root_code(text), public.admin_set_contest_status(text, text),
  public.admin_review_referral(uuid, text), public.admin_set_banned(uuid, boolean),
  public.admin_draw_winner(text), public.admin_void_winner(uuid, text)
  to authenticated;

alter table public.participants enable row level security;
alter table public.participant_devices enable row level security;
alter table public.admins enable row level security;
alter table public.contests enable row level security;
alter table public.referrals enable row level security;
alter table public.chances enable row level security;
alter table public.contest_phones enable row level security;
alter table public.entries enable row level security;
alter table public.winners enable row level security;
alter table public.admin_log enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;

grant select on public.posts, public.contests to anon, authenticated;
grant select (id, post_id, parent_id, participant_id, author_name, body, hidden, created_at)
  on public.comments to anon, authenticated;
grant select (id, name, referral_code, is_root, banned, joined_grand_at, created_at) on public.participants to authenticated;
grant select on public.admins, public.referrals, public.chances, public.contest_phones, public.entries,
  public.winners, public.admin_log, public.reactions to authenticated;
grant insert (body, image_path), update (body, image_path), delete on public.posts to authenticated;
grant update (hidden), delete on public.comments to authenticated;
grant update (title, prize) on public.contests to authenticated;

create policy read_all on public.posts for select using (true);
create policy admin_write on public.posts for insert to authenticated with check ((select private.is_admin()));
create policy admin_edit on public.posts for update to authenticated using ((select private.is_admin()));
create policy admin_remove on public.posts for delete to authenticated using ((select private.is_admin()));

create policy read_visible on public.comments for select using (not hidden or (select private.is_admin()));
create policy admin_hide on public.comments for update to authenticated using ((select private.is_admin()));
create policy admin_remove on public.comments for delete to authenticated using ((select private.is_admin()));

create policy read_all on public.contests for select using (true);
create policy admin_edit on public.contests for update to authenticated using ((select private.is_admin()));

create policy own_or_admin on public.participants for select to authenticated
  using (id = (select private.me()) or (select private.is_admin()));
create policy own_or_admin on public.chances for select to authenticated
  using (participant_id = (select private.me()) or (select private.is_admin()));
create policy own_or_admin on public.entries for select to authenticated
  using (participant_id = (select private.me()) or (select private.is_admin()));
create policy own_or_admin on public.reactions for select to authenticated
  using (participant_id = (select private.me()) or (select private.is_admin()));
create policy own_row on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy admin_only on public.referrals for select to authenticated using ((select private.is_admin()));
create policy admin_only on public.contest_phones for select to authenticated using ((select private.is_admin()));
create policy admin_only on public.winners for select to authenticated using ((select private.is_admin()));
create policy admin_only on public.admin_log for select to authenticated using ((select private.is_admin()));
