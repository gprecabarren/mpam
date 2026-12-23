begin;

alter table public.mpam_push_devices
  add column booking_enabled boolean not null default true,
  add column feedback_enabled boolean not null default true;

create function public.submit_mpam_feedback_with_id(
  feedback_category text,
  feedback_message text,
  feedback_sender_bucket text,
  feedback_author_name text
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare comment_id uuid;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(feedback_sender_bucket, 0));
  if (select count(*) from public.mpam_feedback
      where sender_bucket = feedback_sender_bucket and created_at >= now() - interval '1 hour') >= 4 then
    return null;
  end if;
  insert into public.mpam_feedback (category, message, sender_bucket, author_name)
    values (feedback_category, feedback_message, feedback_sender_bucket, feedback_author_name)
    returning id into comment_id;
  return comment_id;
end;
$$;

revoke all on function public.submit_mpam_feedback_with_id(text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_mpam_feedback_with_id(text, text, text, text) to service_role;

create or replace function public.submit_mpam_feedback(
  feedback_category text,
  feedback_message text,
  feedback_sender_bucket text,
  feedback_author_name text
) returns boolean
language sql security invoker set search_path = '' as $$
  select public.submit_mpam_feedback_with_id(feedback_category, feedback_message, feedback_sender_bucket, feedback_author_name) is not null;
$$;

notify pgrst, 'reload schema';
commit;
