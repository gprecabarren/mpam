begin;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'mpam-actividad-base-de-datos',
  '17 */6 * * *',
  $cron$select revision from public.mpam_site where id = 1;$cron$
);

commit;
