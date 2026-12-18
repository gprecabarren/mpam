begin;

create table if not exists public.mpam_feedback (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('opinion', 'suggestion')),
  message text not null check (char_length(message) between 10 and 1200),
  sender_bucket text not null check (sender_bucket ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index if not exists mpam_feedback_recent on public.mpam_feedback (created_at desc, id desc);
create index if not exists mpam_feedback_sender_recent on public.mpam_feedback (sender_bucket, created_at desc);

alter table public.mpam_feedback enable row level security;
revoke all on public.mpam_feedback from public, anon, authenticated;
grant select, insert on public.mpam_feedback to service_role;

create or replace function public.submit_mpam_feedback(
  feedback_category text,
  feedback_message text,
  feedback_sender_bucket text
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
  insert into public.mpam_feedback (category, message, sender_bucket)
    values (feedback_category, feedback_message, feedback_sender_bucket);
  return true;
end;
$$;

revoke all on function public.submit_mpam_feedback(text, text, text) from public, anon, authenticated;
grant execute on function public.submit_mpam_feedback(text, text, text) to service_role;

commit;
