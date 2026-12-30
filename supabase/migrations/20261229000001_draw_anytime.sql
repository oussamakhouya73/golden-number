-- The administrator draws whenever they want, open or closed, as many times as they want, and can reopen a
-- contest after a draw. Past winners stay out of later draws, and results are still never edited or deleted.
create or replace function public.admin_set_contest_status(p_slug text, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  c public.contests;
begin
  if not private.is_admin() then raise exception 'not_admin' using errcode = '42501'; end if;
  select * into c from public.contests where slug = p_slug for update;
  if c.id is null or p_status not in ('draft', 'open', 'closed') then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  update public.contests set status = p_status where id = c.id;
  perform private.log('contest_status', jsonb_build_object('contest', p_slug, 'from', c.status, 'to', p_status));
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_draw_winner(p_slug text) returns jsonb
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
