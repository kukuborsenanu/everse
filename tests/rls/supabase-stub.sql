-- Minimal stand-in for the parts of Supabase the migrations depend on, so
-- the schema and its RLS policies can be tested in-process with PGlite.
-- Not used in production.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create table auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);

create function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create schema realtime;
create table realtime.messages (id bigserial primary key, topic text not null, payload jsonb);
create function realtime.topic() returns text
language sql stable as $$
  select current_setting('realtime.topic', true)
$$;

grant usage on schema public, auth, realtime to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated;
grant execute on function realtime.topic() to authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
grant select on realtime.messages to authenticated;
alter table realtime.messages enable row level security;
