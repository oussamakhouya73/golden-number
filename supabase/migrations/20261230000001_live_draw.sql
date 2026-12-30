-- A live draw is a normal draw that is also published as a post with a spinning wheel.
-- The winner is picked in the database before anything is shown. Visitors only ever receive masked numbers.
-- The API cannot write posts.draw (inserts and updates are granted on body and image_path only).
alter table public.posts add column draw jsonb;

-- 0612345678 is shown as 06123456**
create function private.mask_phone(p_phone text) returns text
language sql immutable set search_path = '' as $$
  select overlay(n placing '**' from char_length(n) - 1 for 2)
    from (select regexp_replace(p_phone, '^\+212', '0') as n) x
$$;

create function public.server_now() returns timestamptz
language sql volatile set search_path = '' as $$ select clock_timestamp() $$;

create function public.admin_live_draw(p_slug text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.contests;
  r jsonb;
  w public.winners;
  v_labels text[];
  v_index int;
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into c from public.contests where slug = p_slug for update;
  if c.id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if exists (select 1 from public.posts where draw ->> 'contest' = p_slug
             and (draw ->> 'starts_at')::timestamptz > clock_timestamp() - interval '30 seconds') then
    return jsonb_build_object('ok', false, 'error', 'draw_running');
  end if;

  r := public.admin_draw_winner(p_slug);
  if not (r ->> 'ok')::boolean then return r; end if;
  -- The row just inserted: this function holds the contest lock, and one phone wins a contest only once.
  select * into w from public.winners where contest_id = c.id and phone = r ->> 'phone';

  -- The wheel: the winner and up to 11 other eligible numbers, in random order.
  select array_agg(private.mask_phone(t.phone) order by t.shuffle),
         array_position(array_agg(t.phone order by t.shuffle), w.phone)
    into v_labels, v_index
    from (
      select w.phone as phone, random() as shuffle
      union all
      (select o.phone, random()
         from (select distinct en.phone from public.entries en
                 join public.participants p on p.id = en.participant_id
                 left join public.chances ch on ch.id = en.chance_id
                where en.contest_id = c.id and not p.banned and not coalesce(ch.voided, false)
                  and not exists (select 1 from public.winners x where x.contest_id = c.id
                                  and (x.participant_id = en.participant_id or x.phone = en.phone))) o
        order by random() limit 11)
    ) t;

  insert into public.posts (body, draw) values ('سحب مباشر: ' || c.title, jsonb_build_object(
    'contest', p_slug, 'winner_id', w.id, 'labels', v_labels, 'index', v_index - 1,
    'pool', w.pool_size, 'starts_at', clock_timestamp() + interval '20 seconds', 'voided', false));
  return r;
end $$;

create or replace function public.admin_void_winner(p_winner uuid, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 5 then
    return jsonb_build_object('ok', false, 'error', 'reason_required');
  end if;
  update public.winners set voided_at = now(), void_reason = btrim(p_reason)
    where id = p_winner and voided_at is null;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  update public.posts set draw = jsonb_set(draw, '{voided}', 'true') where draw ->> 'winner_id' = p_winner::text;
  perform private.log('void_winner', jsonb_build_object('winner', p_winner, 'reason', btrim(p_reason)));
  return jsonb_build_object('ok', true);
end $$;

revoke all on function private.mask_phone(text) from public, anon, authenticated;
revoke all on function public.server_now(), public.admin_live_draw(text) from public, anon, authenticated;
grant execute on function public.server_now() to anon, authenticated;
grant execute on function public.admin_live_draw(text) to authenticated;
