begin;

alter table public.mpam_feedback
  add column author_name text check (char_length(btrim(author_name)) between 2 and 80),
  add column status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  add column moderated_at timestamptz;

create index mpam_feedback_approved_date_idx on public.mpam_feedback (created_at desc, id desc)
  where status = 'approved';
grant update (status, moderated_at) on public.mpam_feedback to service_role;

create function public.submit_mpam_feedback(
  feedback_category text,
  feedback_message text,
  feedback_sender_bucket text,
  feedback_author_name text
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(feedback_sender_bucket, 0));
  if (select count(*) from public.mpam_feedback
      where sender_bucket = feedback_sender_bucket and created_at >= now() - interval '1 hour') >= 4 then
    return false;
  end if;
  insert into public.mpam_feedback (category, message, sender_bucket, author_name)
    values (feedback_category, feedback_message, feedback_sender_bucket, feedback_author_name);
  return true;
end;
$$;

revoke all on function public.submit_mpam_feedback(text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_mpam_feedback(text, text, text, text) to service_role;

commit;
