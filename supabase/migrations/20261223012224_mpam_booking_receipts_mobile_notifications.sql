begin;

alter table public.mpam_bookings
  add column receipt_path text,
  add column receipt_type text,
  add column receipt_uploaded_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mpam-receipts', 'mpam-receipts', false, 4000000,
  array['image/jpeg','image/png','image/webp','image/heic','image/heif','application/pdf'])
on conflict (id) do nothing;

create table public.mpam_push_identity (
  singleton boolean primary key default true check (singleton),
  public_key text not null,
  private_key text not null
);

create table public.mpam_push_devices (
  endpoint text primary key,
  device_id uuid not null unique,
  editor_email text not null,
  p256dh text not null,
  auth_secret text not null,
  last_test_at timestamptz
);

create table public.mpam_booking_notices (
  booking_id uuid not null references public.mpam_bookings(id) on delete cascade,
  kind text not null check (kind in ('booking','transfer','paid')),
  created_at timestamptz not null default now(),
  primary key (booking_id, kind)
);

create index mpam_booking_notices_created_idx on public.mpam_booking_notices(created_at desc);
create index mpam_push_devices_editor_idx on public.mpam_push_devices(editor_email);

alter table public.mpam_push_identity enable row level security;
alter table public.mpam_push_devices enable row level security;
alter table public.mpam_booking_notices enable row level security;
revoke all on public.mpam_push_identity, public.mpam_push_devices, public.mpam_booking_notices from public, anon, authenticated;
grant select, insert on public.mpam_push_identity, public.mpam_booking_notices to service_role;
grant select, insert, update, delete on public.mpam_push_devices to service_role;

create function public.mpam_notify_bank_transfer(p_booking uuid)
returns table (first_notice boolean, deadline timestamptz)
language plpgsql security invoker set search_path = '' as $$
declare
  v_slot uuid;
  b public.mpam_bookings;
begin
  select slot_id into v_slot from public.mpam_bookings where id=p_booking and payment_method='transfer';
  if not found then return; end if;
  perform 1 from public.mpam_slots where id=v_slot for update;
  select * into b from public.mpam_bookings where id=p_booking for update;
  if b.status <> 'held' or b.hold_until <= now() then return; end if;
  if b.transfer_notified_at is not null then
    return query select false, b.hold_until;
    return;
  end if;
  if b.checkout_until <= now() then return; end if;
  update public.mpam_bookings
    set transfer_notified_at = now(),
        hold_until = least(b.starts_at, now() + pg_catalog.make_interval(hours => (b.transfer_details->>'reviewHours')::integer))
    where id=p_booking
    returning hold_until into deadline;
  return query select true, deadline;
end;
$$;
revoke all on function public.mpam_notify_bank_transfer(uuid) from public, anon, authenticated;
grant execute on function public.mpam_notify_bank_transfer(uuid) to service_role;

notify pgrst, 'reload schema';
commit;
