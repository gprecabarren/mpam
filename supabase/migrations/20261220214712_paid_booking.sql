begin;

create table public.mpam_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  enabled boolean not null default true,
  check (ends_at > starts_at),
  exclude using gist (tstzrange(starts_at, ends_at) with &&) where (enabled)
);

create table public.mpam_bookings (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid not null references public.mpam_slots(id),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  client_name text not null,
  client_email text not null,
  offer text not null,
  amount integer not null check (amount >= 100),
  status text not null default 'held' check (status in ('held','paid','released','review','cancelled')),
  created_at timestamptz not null default now(),
  checkout_until timestamptz not null,
  hold_until timestamptz not null,
  preference_id text,
  paid_with text
);

create table public.mpam_booking_payments (
  payment_id text primary key,
  booking_id uuid not null references public.mpam_bookings(id),
  updated_at timestamptz not null,
  status text not null,
  issue text
);
create index mpam_bookings_slot_idx on public.mpam_bookings(slot_id);
create index mpam_bookings_start_idx on public.mpam_bookings(starts_at desc,id);
create index mpam_payments_booking_idx on public.mpam_booking_payments(booking_id);

alter table public.mpam_slots enable row level security;
alter table public.mpam_bookings enable row level security;
alter table public.mpam_booking_payments enable row level security;
revoke all on public.mpam_slots, public.mpam_bookings, public.mpam_booking_payments from public, anon, authenticated;
grant select, insert, update on public.mpam_slots, public.mpam_bookings, public.mpam_booking_payments to service_role;

create function public.mpam_available_slots()
returns table (id uuid, starts_at timestamptz, ends_at timestamptz)
language sql security invoker set search_path = ''
as $$
  select s.id,s.starts_at,s.ends_at from public.mpam_slots s
  where s.enabled and s.starts_at > now() + interval '20 minutes' and s.starts_at < now() + interval '120 days'
    and not exists (
      select 1 from public.mpam_bookings b where b.slot_id=s.id
        and (b.status='paid' or (b.status='held' and b.hold_until > now()))
    )
  order by s.starts_at limit 400;
$$;

create function public.mpam_hold_booking(p_slot uuid,p_name text,p_email text,p_offer text,p_amount integer)
returns setof public.mpam_bookings
language plpgsql security invoker set search_path = ''
as $$
declare s public.mpam_slots;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('mpam-booking:' || lower(p_email),0));
  select * into s from public.mpam_slots where id=p_slot for update;
  if not found or not s.enabled or s.starts_at <= now() + interval '20 minutes'
     or s.starts_at >= now() + interval '120 days' then return; end if;
  if exists (select 1 from public.mpam_bookings where slot_id=s.id
     and (status='paid' or (status='held' and hold_until > now()))) then return; end if;
  if (select count(*) from public.mpam_bookings where client_email=p_email
      and status='held' and hold_until > now()) >= 2 then return; end if;
  return query insert into public.mpam_bookings(slot_id,starts_at,ends_at,client_name,client_email,offer,amount,checkout_until,hold_until)
    values(s.id,s.starts_at,s.ends_at,p_name,p_email,p_offer,p_amount,now()+interval '15 minutes',now()+interval '18 minutes')
    returning *;
end;
$$;

create function public.mpam_save_slot(p_id uuid,p_local timestamp,p_duration integer,p_enabled boolean)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare start_utc timestamptz := p_local at time zone 'America/Santiago';
declare end_utc timestamptz := start_utc + make_interval(mins=>p_duration);
declare updated_id uuid;
begin
  if start_utc at time zone 'America/Santiago' <> p_local or start_utc <= now() or start_utc >= now() + interval '120 days'
     or p_duration not between 10 and 180 then return null; end if;
  if p_id is null then
    insert into public.mpam_slots(starts_at,ends_at,enabled) values(start_utc,end_utc,p_enabled) returning id into updated_id;
  else
    perform 1 from public.mpam_slots where id=p_id for update;
    if not found or exists (select 1 from public.mpam_bookings where slot_id=p_id
      and (status='paid' or (status='held' and hold_until>now()))) then return null; end if;
    update public.mpam_slots set starts_at=start_utc,ends_at=end_utc,enabled=p_enabled where id=p_id returning id into updated_id;
  end if;
  return updated_id;
end;
$$;

create function public.mpam_apply_booking_payment(
  p_booking uuid, p_payment text, p_status text, p_currency text, p_amount numeric,
  p_approved timestamptz, p_updated timestamptz
) returns void
language plpgsql security invoker set search_path = ''
as $$
declare b public.mpam_bookings;
declare s public.mpam_slots;
declare payment_updated text;
declare problem text;
begin
  select slot_id into b.slot_id from public.mpam_bookings where id=p_booking;
  if not found then return; end if;
  select * into s from public.mpam_slots where id=b.slot_id for update;
  select * into b from public.mpam_bookings where id=p_booking for update;
  insert into public.mpam_booking_payments(payment_id,booking_id,status,updated_at)
    values(p_payment,p_booking,p_status,p_updated)
    on conflict(payment_id) do update set status=excluded.status,updated_at=excluded.updated_at
    where mpam_booking_payments.booking_id=excluded.booking_id and mpam_booking_payments.updated_at <= excluded.updated_at
    returning payment_id into payment_updated;
  if payment_updated is null then return; end if;
  if p_status='approved' then
    if p_currency <> 'CLP' or p_amount <> b.amount then problem := 'Monto o moneda incorrectos';
    elsif b.paid_with=p_payment then return;
    elsif b.paid_with is not null then problem := 'Se recibió un segundo pago';
    elsif b.status <> 'held' or p_approved is null or p_approved > b.checkout_until then problem := 'Pago fuera del plazo de reserva';
    elsif not s.enabled or s.starts_at<>b.starts_at or s.ends_at<>b.ends_at or s.starts_at<=now()
      or exists (select 1 from public.mpam_bookings return_booking where return_booking.slot_id=s.id and return_booking.id<>b.id
        and (return_booking.status='paid' or (return_booking.status='held' and return_booking.hold_until>now())))
      then problem := 'El horario ya no está disponible';
    else
      update public.mpam_bookings set status='paid',paid_with=p_payment where id=p_booking;
    end if;
    if problem is not null and b.status='held' then update public.mpam_bookings set status='review' where id=p_booking; end if;
  elsif p_status in ('refunded','charged_back','cancelled') and b.paid_with=p_payment then
    problem := 'Pago revertido en Mercado Pago';
    update public.mpam_bookings set status='cancelled' where id=p_booking;
  end if;
  if problem is not null then update public.mpam_booking_payments set issue=problem where payment_id=p_payment; end if;
end;
$$;

revoke all on function public.mpam_available_slots(), public.mpam_hold_booking(uuid,text,text,text,integer),
  public.mpam_save_slot(uuid,timestamp,integer,boolean), public.mpam_apply_booking_payment(uuid,text,text,text,numeric,timestamptz,timestamptz)
  from public, anon, authenticated;
grant execute on function public.mpam_available_slots(), public.mpam_hold_booking(uuid,text,text,text,integer),
  public.mpam_save_slot(uuid,timestamp,integer,boolean), public.mpam_apply_booking_payment(uuid,text,text,text,numeric,timestamptz,timestamptz)
  to service_role;
commit;
