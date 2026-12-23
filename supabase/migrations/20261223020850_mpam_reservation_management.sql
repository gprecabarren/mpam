begin;

create table public.mpam_booking_blocks (
  channel text not null,
  value text not null,
  created_at timestamptz not null default now(),
  primary key (channel, value),
  check (
    (channel = 'email' and value = lower(btrim(value)) and char_length(value) between 3 and 160) or
    (channel = 'phone' and value ~ '^\+56[2-9][0-9]{8}$')
  )
);

create table public.mpam_receipt_deletions (
  booking_id uuid primary key,
  path text not null check (starts_with(path, booking_id::text || '/')),
  created_at timestamptz not null default now()
);

alter table public.mpam_booking_blocks enable row level security;
alter table public.mpam_receipt_deletions enable row level security;
revoke all on public.mpam_booking_blocks, public.mpam_receipt_deletions from public, anon, authenticated;
grant select, insert, delete on public.mpam_booking_blocks, public.mpam_receipt_deletions to service_role;
grant delete on public.mpam_bookings, public.mpam_booking_payments to service_role;

create function public.mpam_reject_blocked_booking()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if exists (
    select 1 from public.mpam_booking_blocks b
    where (b.channel = 'email' and b.value = lower(btrim(new.client_email)))
       or (b.channel = 'phone' and b.value = new.client_phone)
  ) then
    raise exception using errcode = 'MP001', message = 'Booking contact blocked';
  end if;
  return new;
end;
$$;

revoke all on function public.mpam_reject_blocked_booking() from public, anon, authenticated;
grant execute on function public.mpam_reject_blocked_booking() to service_role;

create trigger mpam_booking_contact_blocked
before insert or update of client_email, client_phone on public.mpam_bookings
for each row execute function public.mpam_reject_blocked_booking();

create function public.mpam_delete_reservation(p_booking uuid)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_slot uuid;
  v_path text;
begin
  select slot_id into v_slot from public.mpam_bookings where id = p_booking;
  if not found then return; end if;
  perform 1 from public.mpam_slots where id = v_slot for update;
  select receipt_path into v_path from public.mpam_bookings where id = p_booking for update;
  if not found then return; end if;
  if v_path is not null then
    insert into public.mpam_receipt_deletions(booking_id, path) values (p_booking, v_path);
  end if;
  delete from public.mpam_booking_payments where booking_id = p_booking;
  delete from public.mpam_bookings where id = p_booking;
end;
$$;

revoke all on function public.mpam_delete_reservation(uuid) from public, anon, authenticated;
grant execute on function public.mpam_delete_reservation(uuid) to service_role;
notify pgrst, 'reload schema';

commit;
