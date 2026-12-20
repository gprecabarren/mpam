begin;

do $$
begin
  if not exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    create extension pg_cron with schema pg_catalog;
  end if;
end;
$$;

select cron.schedule(
  'mpam-actividad-base-de-datos',
  '17 */6 * * *',
  $cron$select revision from public.mpam_site where id = 1;$cron$
);

commit;
