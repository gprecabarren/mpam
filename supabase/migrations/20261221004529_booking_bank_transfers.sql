begin;

alter table public.mpam_bookings
  add column payment_method text not null default 'mercadopago' check (payment_method in ('mercadopago', 'transfer')),
  add column transfer_details jsonb,
  add column transfer_reference text,
  add column transfer_notified_at timestamptz,
  add column transfer_reviewed_at timestamptz,
  add column transfer_reviewer text;

create function public.mpam_hold_transfer(p_slot uuid, p_name text, p_email text, p_offer text, p_amount integer,
  p_window integer, p_review integer, p_lead integer, p_details jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare reservation public.mpam_bookings;
declare deadline timestamptz;
begin
  if p_window not between 15 and 240 or p_review not between 1 and 72 or p_lead not between 1 and 72 then
    return null;
  end if;
  if not exists (select 1 from public.mpam_slots where id = p_slot and starts_at >= now() + pg_catalog.make_interval(hours => p_lead)) then
    return null;
  end if;
  select * into reservation from public.mpam_hold_booking(p_slot, p_name, p_email, p_offer, p_amount);
  if not found then return null; end if;
  if reservation.starts_at < now() + pg_catalog.make_interval(hours => p_lead) then
    raise exception using errcode = '40001', message = 'El horario cambió mientras se reservaba';
  end if;
  deadline := least(now() + pg_catalog.make_interval(mins => p_window), reservation.starts_at - interval '20 minutes');
  update public.mpam_bookings
    set payment_method = 'transfer', transfer_details = p_details || pg_catalog.jsonb_build_object('reviewHours', p_review),
        checkout_until = deadline, hold_until = deadline
    where id = reservation.id;
  return reservation.id;
end;
$$;

create function public.mpam_report_transfer(p_booking uuid, p_reference text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare reservation public.mpam_bookings;
declare target_slot uuid;
begin
  select slot_id into target_slot from public.mpam_bookings where id = p_booking and payment_method = 'transfer';
  if not found then return false; end if;
  perform 1 from public.mpam_slots where id = target_slot for update;
  select * into reservation from public.mpam_bookings where id = p_booking for update;
  if reservation.transfer_notified_at is not null then return true; end if;
  if reservation.status <> 'held' or reservation.checkout_until <= now() or char_length(trim(p_reference)) not between 3 and 80 then
    return false;
  end if;
  update public.mpam_bookings
    set transfer_reference = trim(p_reference), transfer_notified_at = now(),
        hold_until = least(starts_at, now() + pg_catalog.make_interval(hours => (transfer_details->>'reviewHours')::integer))
    where id = p_booking;
  return true;
end;
$$;

create function public.mpam_review_transfer(p_booking uuid, p_approve boolean, p_editor text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare reservation public.mpam_bookings;
declare slot public.mpam_slots;
begin
  select s.* into slot from public.mpam_slots s join public.mpam_bookings b on b.slot_id = s.id
    where b.id = p_booking and b.payment_method = 'transfer' for update of s;
  if not found then return false; end if;
  select * into reservation from public.mpam_bookings where id = p_booking for update;
  if reservation.transfer_notified_at is null then return false; end if;
  if reservation.transfer_reviewed_at is not null then
    return case when p_approve then reservation.status = 'paid' else reservation.status = 'released' end;
  end if;
  if reservation.status <> 'held' then return false; end if;
  if p_approve and (reservation.hold_until <= now() or not slot.enabled or slot.starts_at <> reservation.starts_at
    or slot.ends_at <> reservation.ends_at or slot.starts_at <= now() or exists (
      select 1 from public.mpam_bookings b where b.slot_id = slot.id and b.id <> reservation.id
        and (b.status = 'paid' or (b.status = 'held' and b.hold_until > now()))
    )) then return false; end if;
  update public.mpam_bookings set status = case when p_approve then 'paid' else 'released' end,
    transfer_reviewed_at = now(), transfer_reviewer = p_editor where id = p_booking;
  return true;
end;
$$;

create function public.mpam_save_weekly_slots(p_local timestamp, p_duration integer, p_enabled boolean, p_weeks integer)
returns integer language plpgsql security invoker set search_path = '' as $$
declare occurrence integer;
begin
  if p_weeks not between 1 and 12 then return 0; end if;
  for occurrence in 0..(p_weeks - 1) loop
    if public.mpam_save_slot(null, p_local + pg_catalog.make_interval(weeks => occurrence), p_duration, p_enabled) is null then
      raise exception using errcode = '22023', message = 'Una de las fechas queda fuera del período permitido';
    end if;
  end loop;
  return p_weeks;
end;
$$;

revoke all on function public.mpam_hold_transfer(uuid,text,text,text,integer,integer,integer,integer,jsonb),
  public.mpam_report_transfer(uuid,text), public.mpam_review_transfer(uuid,boolean,text),
  public.mpam_save_weekly_slots(timestamp,integer,boolean,integer) from public, anon, authenticated;
grant execute on function public.mpam_hold_transfer(uuid,text,text,text,integer,integer,integer,integer,jsonb),
  public.mpam_report_transfer(uuid,text), public.mpam_review_transfer(uuid,boolean,text),
  public.mpam_save_weekly_slots(timestamp,integer,boolean,integer) to service_role;

notify pgrst, 'reload schema';
commit;
