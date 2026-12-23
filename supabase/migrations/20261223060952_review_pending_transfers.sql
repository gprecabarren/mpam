create or replace function public.mpam_review_transfer(p_booking uuid, p_approve boolean, p_editor text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare reservation public.mpam_bookings;
declare slot public.mpam_slots;
begin
  select s.* into slot from public.mpam_slots s join public.mpam_bookings b on b.slot_id = s.id
    where b.id = p_booking and b.payment_method = 'transfer' for update of s;
  if not found then return false; end if;

  select * into reservation from public.mpam_bookings where id = p_booking for update;
  if not found then return false; end if;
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
