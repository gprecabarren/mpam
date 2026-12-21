begin;

alter table public.mpam_bookings add column client_phone text check (client_phone ~ '^\+56[2-9][0-9]{8}$');

create function public.mpam_hold_booking_with_contact(
  p_slot uuid,p_name text,p_email text,p_phone text,p_offer text,p_amount integer,p_method text,p_demo boolean,
  p_window integer default null,p_review integer default null,p_lead integer default null,p_details jsonb default null
) returns table(id uuid,checkout_until timestamptz)
language plpgsql security invoker set search_path = '' as $$
declare reservation_id uuid;
begin
  if p_phone is null or p_phone !~ '^\+56[2-9][0-9]{8}$' or p_demo is null or
    not exists(select 1 from public.mpam_slots s where s.id=p_slot and s.is_demo=p_demo) then return; end if;

  if p_method='transfer' then
    if p_details is null or p_window is null or p_review is null or p_lead is null then return; end if;
    reservation_id := public.mpam_hold_transfer(p_slot,p_name,p_email,p_offer,p_amount,p_window,p_review,p_lead,
      p_details || jsonb_build_object('demo',p_demo));
  elsif p_method='mercadopago' and not p_demo then
    select booking.id into reservation_id from public.mpam_hold_booking(p_slot,p_name,p_email,p_offer,p_amount) booking;
  end if;
  if reservation_id is null then return; end if;

  return query update public.mpam_bookings b set client_phone=p_phone where b.id=reservation_id returning b.id,b.checkout_until;
end;
$$;

revoke all on function public.mpam_hold_booking_with_contact(uuid,text,text,text,text,integer,text,boolean,integer,integer,integer,jsonb) from public,anon,authenticated;
grant execute on function public.mpam_hold_booking_with_contact(uuid,text,text,text,text,integer,text,boolean,integer,integer,integer,jsonb) to service_role;

notify pgrst, 'reload schema';
commit;
