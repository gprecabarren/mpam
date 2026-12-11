create table if not exists public.mpam_site (
  id smallint primary key check (id = 1),
  content jsonb check (content is null or jsonb_typeof(content) = 'object'),
  revision integer not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now()
);

alter table public.mpam_site enable row level security;
revoke all on public.mpam_site from public, anon, authenticated;
grant select, update on public.mpam_site to service_role;

insert into public.mpam_site (id) values (1) on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mpam-media', 'mpam-media', true, 4000000, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

