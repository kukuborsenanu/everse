-- Everse pilot schema (v1)
-- Principles (see plan, "Security, privacy and moderation"):
--   * Every event-scoped table carries event_id and is protected by RLS.
--   * Public profile and private contact details live in separate tables,
--     because RLS works per row, not per column.
--   * Nobody is discoverable or Spotlight-eligible unless they choose it.
--   * Multi-step writes (join, vote, respond to Spotlight) go through
--     SECURITY DEFINER functions that validate state before writing.


-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.event_status as enum ('draft', 'published', 'live', 'ended');
create type public.access_mode as enum ('open', 'approval', 'guest_list');
create type public.member_role as enum ('owner', 'organiser', 'mc', 'moderator', 'attendee');
create type public.member_status as enum ('active', 'pending', 'removed');
create type public.visibility as enum ('hidden', 'attendees');
create type public.connection_status as enum ('pending', 'accepted', 'declined');
create type public.poll_kind as enum ('poll', 'quiz');
create type public.poll_status as enum ('draft', 'open', 'closed');
create type public.spotlight_status as enum ('invited', 'accepted', 'declined', 'expired', 'ended');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Six-character event codes without look-alike characters (no 0/O, 1/I/L).
create or replace function public.generate_event_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  result text := '';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return result;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles (public part) and contacts (private part)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  headline text not null default '' check (char_length(headline) <= 120),
  bio text not null default '' check (char_length(bio) <= 500),
  avatar_path text,
  interests text[] not null default '{}' check (cardinality(interests) <= 10),
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Shared only with accepted connections. The owner picks what goes in.
create table public.profile_contacts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 32),
  links jsonb not null default '{}'::jsonb, -- e.g. {"linkedin": "...", "x": "..."}
  updated_at timestamptz not null default now()
);

create trigger profile_contacts_updated_at before update on public.profile_contacts
  for each row execute function public.set_updated_at();

-- Create an empty profile for each new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''));
  insert into public.profile_contacts (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Events and membership
-- ---------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default public.generate_event_code()
    check (code ~ '^[A-Z2-9]{6}$'),
  name text not null check (char_length(name) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  venue text not null default '' check (char_length(venue) <= 200),
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text not null default 'Africa/Accra',
  access_mode public.access_mode not null default 'open',
  status public.event_status not null default 'draft',
  cover_path text,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);

create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();

create table public.event_members (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'attendee',
  status public.member_status not null default 'active',
  visibility public.visibility not null default 'attendees',
  open_to_spotlight boolean not null default false,
  joined_at timestamptz not null default now(),
  checked_in_at timestamptz,
  primary key (event_id, user_id)
);

create index event_members_user_idx on public.event_members (user_id);

-- Role checks used by RLS. SECURITY DEFINER avoids recursive RLS on
-- event_members; each one only answers about the calling user.
create or replace function public.event_role(p_event_id uuid)
returns public.member_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.event_members
  where event_id = p_event_id and user_id = auth.uid() and status = 'active';
$$;

create or replace function public.is_event_member(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.event_role(p_event_id) is not null;
$$;

-- Organisers and owners: settings, people, data.
create or replace function public.is_event_admin(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.event_role(p_event_id) in ('owner', 'organiser'), false);
$$;

-- Anyone who runs the room: admins plus the MC.
create or replace function public.is_event_runner(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.event_role(p_event_id) in ('owner', 'organiser', 'mc'), false);
$$;

-- The creator becomes the owner automatically.
create or replace function public.handle_new_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.event_members (event_id, user_id, role, visibility)
  values (new.id, new.created_by, 'owner', 'hidden');
  return new;
end;
$$;

create trigger on_event_created after insert on public.events
  for each row execute function public.handle_new_event();

-- ---------------------------------------------------------------------------
-- Blocks and reports
-- ---------------------------------------------------------------------------
create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('harassment', 'spam', 'impersonation', 'inappropriate', 'other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'reviewed', 'actioned')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Connections
-- ---------------------------------------------------------------------------
create table public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid references public.events (id) on delete set null,
  note text not null default '' check (char_length(note) <= 280),
  status public.connection_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester_id <> addressee_id)
);

-- One connection per pair, whichever direction it was requested in.
create unique index connections_pair_idx on public.connections (
  least(requester_id, addressee_id), greatest(requester_id, addressee_id)
);

create or replace function public.are_connected(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.connections
    where status = 'accepted'
      and ((requester_id = a and addressee_id = b) or (requester_id = b and addressee_id = a))
  );
$$;

-- Can the calling user see this person's public profile?
--   * themselves
--   * accepted connections, and anyone with a pending request either way
--   * fellow active members of an event where the target chose "attendees"
--   * admins of an event the target joined (needed for check-in)
-- Blocking overrides everything except seeing yourself.
create or replace function public.can_see_profile(p_target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_target = auth.uid()
    or (
      not public.is_blocked_between(auth.uid(), p_target)
      and (
        exists (
          select 1 from public.connections c
          where (c.requester_id = auth.uid() and c.addressee_id = p_target)
             or (c.requester_id = p_target and c.addressee_id = auth.uid())
        )
        or exists (
          select 1
          from public.event_members target
          join public.event_members viewer
            on viewer.event_id = target.event_id
           and viewer.user_id = auth.uid()
           and viewer.status = 'active'
          where target.user_id = p_target
            and target.status = 'active'
            and (
              target.visibility = 'attendees'
              or viewer.role in ('owner', 'organiser')
            )
        )
      )
    );
$$;

-- ---------------------------------------------------------------------------
-- Polls and quizzes
-- ---------------------------------------------------------------------------
create table public.polls (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  kind public.poll_kind not null default 'poll',
  question text not null check (char_length(question) between 2 and 200),
  status public.poll_status not null default 'draft',
  position int not null default 0,
  correct_option_id uuid, -- quizzes only; never exposed while open (see view)
  opened_at timestamptz,
  closed_at timestamptz,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

create index polls_event_idx on public.polls (event_id, position);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 80),
  position int not null default 0
);

create index poll_options_poll_idx on public.poll_options (poll_id, position);

alter table public.polls
  add constraint polls_correct_option_fk
  foreign key (correct_option_id) references public.poll_options (id) on delete set null;

create table public.poll_votes (
  poll_id uuid not null references public.polls (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  option_id uuid not null references public.poll_options (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Live screen state (public data only, by construction)
-- ---------------------------------------------------------------------------
create table public.screen_state (
  event_id uuid primary key references public.events (id) on delete cascade,
  scene text not null default 'idle'
    check (scene in ('idle', 'arrivals', 'poll', 'leaderboard', 'spotlight', 'announcement')),
  payload jsonb not null default '{}'::jsonb,
  seq bigint not null default 0,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

-- Hashed, revocable keys that let a venue laptop show the screen
-- without signing in. The raw key is only shown once to the organiser.
create table public.screen_keys (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  key_hash text not null unique,
  label text not null default 'Main screen',
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Spotlight
-- ---------------------------------------------------------------------------
create table public.spotlight_invitations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  method text not null default 'random' check (method in ('random', 'interest', 'quiz', 'vote', 'challenge')),
  status public.spotlight_status not null default 'invited',
  -- Fields the attendee agreed to show; chosen on their phone at accept time.
  shared_fields text[] not null default '{}'
    check (shared_fields <@ array['photo', 'name', 'headline', 'interests']::text[]),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 seconds',
  responded_at timestamptz,
  ended_at timestamptz
);

create index spotlight_event_idx on public.spotlight_invitations (event_id, created_at desc);

-- Only one live invitation (invited or accepted) per event at a time.
create unique index spotlight_one_active_idx on public.spotlight_invitations (event_id)
  where status in ('invited', 'accepted');

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.events enable row level security;
alter table public.event_members enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.connections enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.screen_state enable row level security;
alter table public.screen_keys enable row level security;
alter table public.spotlight_invitations enable row level security;

-- Profiles
create policy "profiles: visible when allowed" on public.profiles
  for select to authenticated using (public.can_see_profile(id));
create policy "profiles: owner updates" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Contacts: self, or accepted connections only.
create policy "contacts: self or connected" on public.profile_contacts
  for select to authenticated
  using (user_id = auth.uid() or public.are_connected(auth.uid(), user_id));
create policy "contacts: owner updates" on public.profile_contacts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Events: only members read the table. Visitors holding a code get a
-- limited preview through event_preview(), so events cannot be listed.
create policy "events: members read" on public.events
  for select to authenticated using (public.is_event_member(id));
create policy "events: anyone signed in can create" on public.events
  for insert to authenticated with check (created_by = auth.uid());
create policy "events: admins update" on public.events
  for update to authenticated using (public.is_event_admin(id)) with check (public.is_event_admin(id));
create policy "events: owner deletes" on public.events
  for delete to authenticated using (public.event_role(id) = 'owner');

-- Members
create policy "members: see self" on public.event_members
  for select to authenticated using (user_id = auth.uid());
create policy "members: admins see all" on public.event_members
  for select to authenticated using (public.is_event_admin(event_id));
create policy "members: attendees see discoverable people" on public.event_members
  for select to authenticated
  using (
    status = 'active'
    and visibility = 'attendees'
    and public.is_event_member(event_id)
    and not public.is_blocked_between(auth.uid(), user_id)
  );
-- Attendees change only their own privacy choices. Organisers cannot loosen
-- them, and role changes will go through admin functions (column grant below).
create policy "members: self updates privacy" on public.event_members
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "members: leave event" on public.event_members
  for delete to authenticated using (user_id = auth.uid() and role <> 'owner');

revoke update on public.event_members from authenticated;
grant update (visibility, open_to_spotlight) on public.event_members to authenticated;

-- Blocks and reports
create policy "blocks: own" on public.blocks
  for all to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy "reports: create" on public.reports
  for insert to authenticated with check (reporter_id = auth.uid());
create policy "reports: own or event admin" on public.reports
  for select to authenticated
  using (reporter_id = auth.uid() or (event_id is not null and public.is_event_admin(event_id)));

-- Connections: parties read; requests and responses go through functions.
create policy "connections: parties read" on public.connections
  for select to authenticated using (auth.uid() in (requester_id, addressee_id));
create policy "connections: parties delete" on public.connections
  for delete to authenticated using (auth.uid() in (requester_id, addressee_id));

-- Polls: members read non-draft polls; runners manage.
create policy "polls: members read live" on public.polls
  for select to authenticated
  using (public.is_event_runner(event_id) or (status <> 'draft' and public.is_event_member(event_id)));
create policy "polls: runners manage" on public.polls
  for all to authenticated using (public.is_event_runner(event_id)) with check (public.is_event_runner(event_id));
-- correct_option_id must not leak while a quiz is open.
revoke select on public.polls from authenticated;
grant select (id, event_id, kind, question, status, position, opened_at, closed_at, created_by, created_at)
  on public.polls to authenticated;

create policy "options: follow poll" on public.poll_options
  for select to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id
                 and (public.is_event_runner(p.event_id)
                      or (p.status <> 'draft' and public.is_event_member(p.event_id)))));
create policy "options: runners manage" on public.poll_options
  for all to authenticated
  using (exists (select 1 from public.polls p where p.id = poll_id and public.is_event_runner(p.event_id)))
  with check (exists (select 1 from public.polls p where p.id = poll_id and public.is_event_runner(p.event_id)));

-- Votes: you see only your own; totals come from poll_results().
create policy "votes: own" on public.poll_votes
  for select to authenticated using (user_id = auth.uid());

-- Screen state: members can read (it only ever holds public data).
create policy "screen: members read" on public.screen_state
  for select to authenticated using (public.is_event_member(event_id));
create policy "screen: runners write" on public.screen_state
  for all to authenticated using (public.is_event_runner(event_id)) with check (public.is_event_runner(event_id));

create policy "screen keys: admins" on public.screen_keys
  for all to authenticated using (public.is_event_admin(event_id)) with check (public.is_event_admin(event_id));

-- Spotlight: the invitee and the people running the room.
create policy "spotlight: invitee or runner reads" on public.spotlight_invitations
  for select to authenticated using (user_id = auth.uid() or public.is_event_runner(event_id));

-- ---------------------------------------------------------------------------
-- Functions for validated writes
-- ---------------------------------------------------------------------------

-- Create an event and become its owner in one call.
create or replace function public.create_event(
  p_name text,
  p_starts_at timestamptz default null,
  p_venue text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  -- Retry on the (unlikely) event-code collision.
  for i in 1..5 loop
    begin
      insert into public.events (name, starts_at, venue, created_by)
      values (p_name, p_starts_at, coalesce(p_venue, ''), auth.uid())
      returning id into v_id;
      return v_id;
    exception when unique_violation then
      if i = 5 then raise; end if;
    end;
  end loop;
end;
$$;

-- Preview for the join page. Works for visitors who are not signed in,
-- but only for a known code and only for published or live events.
create or replace function public.event_preview(p_code text)
returns table (id uuid, code text, name text, description text, venue text,
               starts_at timestamptz, ends_at timestamptz, timezone text,
               access_mode public.access_mode, status public.event_status, cover_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.code, e.name, e.description, e.venue, e.starts_at, e.ends_at,
         e.timezone, e.access_mode, e.status, e.cover_path
  from public.events e
  where e.code = upper(trim(p_code)) and e.status in ('published', 'live');
$$;

-- Join by code. Visibility is chosen by the attendee at join time.
create or replace function public.join_event(
  p_code text,
  p_visibility public.visibility default 'attendees',
  p_open_to_spotlight boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event public.events;
  v_status public.member_status;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_event from public.events
  where code = upper(trim(p_code)) and status in ('published', 'live');
  if not found then
    raise exception 'event_not_found' using errcode = 'P0002';
  end if;

  v_status := case when v_event.access_mode = 'open' then 'active' else 'pending' end;

  insert into public.event_members (event_id, user_id, role, status, visibility, open_to_spotlight)
  values (v_event.id, auth.uid(), 'attendee', v_status, p_visibility, p_open_to_spotlight)
  on conflict (event_id, user_id) do update
    set visibility = excluded.visibility,
        open_to_spotlight = excluded.open_to_spotlight
    where public.event_members.status <> 'removed';

  return v_event.id;
end;
$$;

-- Mark yourself as in the room (scanning the venue QR on the day).
create or replace function public.check_in(p_event_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.event_members
     set checked_in_at = coalesce(checked_in_at, now())
   where event_id = p_event_id and user_id = auth.uid() and status = 'active';
$$;

create or replace function public.request_connection(p_addressee uuid, p_event_id uuid, p_note text default '')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.can_see_profile(p_addressee) or p_addressee = auth.uid() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  -- Rate limit: at most 30 requests an hour.
  if (select count(*) from public.connections
      where requester_id = auth.uid() and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.connections (requester_id, addressee_id, event_id, note)
  values (auth.uid(), p_addressee, p_event_id, left(coalesce(p_note, ''), 280))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.respond_connection(p_connection_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.connections
     set status = case when p_accept then 'accepted'::public.connection_status
                       else 'declined'::public.connection_status end,
         responded_at = now()
   where id = p_connection_id and addressee_id = auth.uid() and status = 'pending';
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.cast_vote(p_poll_id uuid, p_option_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event uuid;
begin
  select p.event_id into v_event from public.polls p
  join public.poll_options o on o.poll_id = p.id and o.id = p_option_id
  where p.id = p_poll_id and p.status = 'open';
  if v_event is null then
    raise exception 'poll_closed' using errcode = 'P0001';
  end if;
  if not public.is_event_member(v_event) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  insert into public.poll_votes (poll_id, user_id, option_id)
  values (p_poll_id, auth.uid(), p_option_id)
  on conflict (poll_id, user_id) do update set option_id = excluded.option_id, created_at = now();
end;
$$;

-- Aggregate results; members only. Quiz answers are revealed once closed.
create or replace function public.poll_results(p_poll_id uuid)
returns table (option_id uuid, label text, votes bigint, is_correct boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, o.label, count(v.user_id),
         case when p.status = 'closed' and p.kind = 'quiz' then o.id = p.correct_option_id end
  from public.polls p
  join public.poll_options o on o.poll_id = p.id
  left join public.poll_votes v on v.option_id = o.id
  where p.id = p_poll_id
    and public.is_event_member(p.event_id)
    and (p.status <> 'draft' or public.is_event_runner(p.event_id))
  group by o.id, o.label, o.position, p.status, p.kind, p.correct_option_id
  order by o.position;
$$;

-- Live counts for the screen and console.
create or replace function public.event_counts(p_event_id uuid)
returns table (joined bigint, checked_in bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) filter (where role = 'attendee'),
         count(*) filter (where role = 'attendee' and checked_in_at is not null)
  from public.event_members
  where event_id = p_event_id and status = 'active' and public.is_event_member(p_event_id);
$$;

-- Spotlight: the MC invites one random opted-in, active attendee.
create or replace function public.invite_random_spotlight(p_event_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_id uuid;
begin
  if not public.is_event_runner(p_event_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  -- Expire a stale invitation so a new one can start.
  update public.spotlight_invitations
     set status = 'expired'
   where event_id = p_event_id and status = 'invited' and expires_at < now();

  select m.user_id into v_user
  from public.event_members m
  where m.event_id = p_event_id
    and m.status = 'active'
    and m.role = 'attendee'
    and m.open_to_spotlight
    and m.visibility = 'attendees'
    and not exists (  -- nobody is asked twice at the same event
      select 1 from public.spotlight_invitations s
      where s.event_id = p_event_id and s.user_id = m.user_id)
  order by random()
  limit 1;

  if v_user is null then
    raise exception 'no_eligible_attendee' using errcode = 'P0002';
  end if;

  insert into public.spotlight_invitations (event_id, user_id, method)
  values (p_event_id, v_user, 'random')
  returning id into v_id;
  return v_id;
end;
$$;

-- The invitee answers on their own phone. Only they can accept.
create or replace function public.respond_spotlight(
  p_invitation_id uuid,
  p_accept boolean,
  p_shared_fields text[] default array['photo', 'name', 'headline', 'interests']
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_accept then
    update public.spotlight_invitations
       set status = 'accepted', shared_fields = p_shared_fields, responded_at = now()
     where id = p_invitation_id and user_id = auth.uid()
       and status = 'invited' and expires_at >= now();
  else
    update public.spotlight_invitations
       set status = 'declined', responded_at = now()
     where id = p_invitation_id and user_id = auth.uid() and status = 'invited';
  end if;
  if not found then
    raise exception 'invitation_unavailable' using errcode = 'P0002';
  end if;
end;
$$;

-- Either the attendee or the MC can end a Spotlight at any time.
create or replace function public.end_spotlight(p_invitation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.spotlight_invitations s
     set status = 'ended', ended_at = now()
   where s.id = p_invitation_id
     and s.status in ('invited', 'accepted')
     and (s.user_id = auth.uid() or public.is_event_runner(s.event_id));
  if not found then
    raise exception 'invitation_unavailable' using errcode = 'P0002';
  end if;
end;
$$;

-- What the big screen may show about a Spotlight: only accepted
-- invitations, and only the fields the attendee agreed to.
create or replace function public.spotlight_public_card(p_invitation_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'invitation_id', s.id,
    'name', case when 'name' = any (s.shared_fields) then p.display_name end,
    'headline', case when 'headline' = any (s.shared_fields) then p.headline end,
    'avatar_path', case when 'photo' = any (s.shared_fields) then p.avatar_path end,
    'interests', case when 'interests' = any (s.shared_fields) then to_jsonb(p.interests) end
  ))
  from public.spotlight_invitations s
  join public.profiles p on p.id = s.user_id
  where s.id = p_invitation_id
    and s.status = 'accepted'
    and public.is_event_runner(s.event_id);
$$;

-- Lock function execution down to signed-in users.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.event_preview(text) to anon, authenticated;
grant execute on function
  public.create_event(text, timestamptz, text),
  public.join_event(text, public.visibility, boolean),
  public.check_in(uuid),
  public.request_connection(uuid, uuid, text),
  public.respond_connection(uuid, boolean),
  public.cast_vote(uuid, uuid),
  public.poll_results(uuid),
  public.event_counts(uuid),
  public.invite_random_spotlight(uuid),
  public.respond_spotlight(uuid, boolean, text[]),
  public.end_spotlight(uuid),
  public.spotlight_public_card(uuid),
  public.event_role(uuid),
  public.is_event_member(uuid),
  public.is_event_admin(uuid),
  public.is_event_runner(uuid),
  public.can_see_profile(uuid),
  public.are_connected(uuid, uuid),
  public.is_blocked_between(uuid, uuid)
to authenticated;
-- Used as a column default when an anonymous visitor's request inserts nothing,
-- but events are only created by signed-in users.
grant execute on function public.generate_event_code() to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime authorisation (private channels)
--   event:<event_id>  public event state; members may listen
--   user:<user_id>    personal events such as a Spotlight invitation
-- Clients never broadcast; only the server (service role) sends.
-- ---------------------------------------------------------------------------
create or replace function public.can_listen(p_topic text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_topic like 'event:%' then
    begin
      v_id := substring(p_topic from 7)::uuid;
    exception when invalid_text_representation then
      return false;
    end;
    return public.is_event_member(v_id);
  elsif p_topic like 'user:%' then
    return p_topic = 'user:' || auth.uid()::text;
  end if;
  return false;
end;
$$;

grant execute on function public.can_listen(text) to authenticated;

create policy "realtime: listen to allowed topics" on realtime.messages
  for select to authenticated
  using (public.can_listen((select realtime.topic())));
