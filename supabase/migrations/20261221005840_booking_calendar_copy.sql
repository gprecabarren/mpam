begin;

alter table public.mpam_slots add column is_demo boolean not null default false;
alter table public.mpam_slots drop constraint mpam_slots_tstzrange_excl;
alter table public.mpam_slots
  add constraint mpam_real_slots_no_overlap exclude using gist (tstzrange(starts_at, ends_at) with &&) where (enabled and not is_demo),
  add constraint mpam_demo_slots_no_overlap exclude using gist (tstzrange(starts_at, ends_at) with &&) where (enabled and is_demo);

create function public.mpam_open_calendar_slots(p_demo boolean)
returns table (id uuid, starts_at timestamptz, ends_at timestamptz)
language sql security invoker set search_path = '' as $$
  select s.id,s.starts_at,s.ends_at from public.mpam_slots s
  where s.enabled and s.is_demo=p_demo and s.starts_at > now() + interval '20 minutes' and s.starts_at < now() + interval '120 days'
    and not exists (
      select 1 from public.mpam_bookings b where b.slot_id=s.id
        and (b.status='paid' or (b.status='held' and b.hold_until > now()))
    )
  order by s.starts_at limit 400;
$$;

create function public.mpam_write_calendar_slots(p_id uuid,p_local timestamp,p_duration integer,p_enabled boolean,p_weeks integer,p_demo boolean)
returns integer language plpgsql security invoker set search_path = '' as $$
declare occurrence integer;
declare local_start timestamp;
declare start_utc timestamptz;
declare slot_id uuid;
begin
  if p_weeks not between 1 and 12 or p_duration not between 10 and 180 then return 0; end if;
  if p_id is not null then
    if not exists (select 1 from public.mpam_slots where id=p_id and is_demo=p_demo) then return 0; end if;
    slot_id := public.mpam_save_slot(p_id,p_local,p_duration,p_enabled);
    return case when slot_id is null then 0 else 1 end;
  end if;
  for occurrence in 0..(p_weeks-1) loop
    local_start := p_local+pg_catalog.make_interval(weeks=>occurrence);
    start_utc := local_start at time zone 'America/Santiago';
    if (start_utc at time zone 'America/Santiago')<>local_start or start_utc<=now() or start_utc>=now()+interval '120 days' then
      raise exception using errcode='22023',message='Fecha fuera del período permitido';
    end if;
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mpam-calendar:'||p_demo::text||':'||local_start::date::text,0));
    insert into public.mpam_slots(starts_at,ends_at,enabled,is_demo)
      values(start_utc,start_utc+pg_catalog.make_interval(mins=>p_duration),p_enabled,p_demo);
  end loop;
  return p_weeks;
end;
$$;

create function public.mpam_copy_calendar_day(p_from date,p_to date,p_demo boolean)
returns integer language plpgsql security invoker set search_path = '' as $$
declare source public.mpam_slots;
declare target timestamp;
declare target_utc timestamptz;
declare copied integer := 0;
begin
  if p_from=p_to then return 0; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mpam-calendar:'||p_demo::text||':'||p_to::text,0));
  for source in
    select * from public.mpam_slots
      where is_demo=p_demo and starts_at>now() and (starts_at at time zone 'America/Santiago')::date=p_from
      order by starts_at
  loop
    target := p_to+(source.starts_at at time zone 'America/Santiago')::time;
    target_utc := target at time zone 'America/Santiago';
    if exists (select 1 from public.mpam_slots where is_demo=p_demo and starts_at=target_utc) then
      raise exception using errcode='23P01',message='La fecha de destino ya tiene uno de estos horarios';
    end if;
    perform public.mpam_write_calendar_slots(null,target,(extract(epoch from (source.ends_at-source.starts_at))/60)::integer,source.enabled,1,p_demo);
    copied := copied+1;
  end loop;
  return copied;
end;
$$;

revoke all on function public.mpam_open_calendar_slots(boolean),
  public.mpam_write_calendar_slots(uuid,timestamp,integer,boolean,integer,boolean),
  public.mpam_copy_calendar_day(date,date,boolean) from public, anon, authenticated;
grant execute on function public.mpam_open_calendar_slots(boolean),
  public.mpam_write_calendar_slots(uuid,timestamp,integer,boolean,integer,boolean),
  public.mpam_copy_calendar_day(date,date,boolean) to service_role;

notify pgrst, 'reload schema';
commit;
