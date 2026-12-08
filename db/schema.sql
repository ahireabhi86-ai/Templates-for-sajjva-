-- Reference schema for a future Supabase/PostgreSQL implementation.
-- Not executed by the browser-only prototype. Use reviewed migrations only after
-- inspecting the live application's repository/backend and confirming policies.

create extension if not exists pgcrypto;
create extension if not exists citext;

create type public.invitation_status as enum ('draft', 'published', 'archived', 'expired');
create type public.rsvp_response_status as enum ('attending', 'declined', 'maybe');

create table public.customers (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone_e164 text,
  email citext,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id text primary key,
  name text not null,
  region text not null check (region in ('Maharashtra', 'Gujarat', 'North India', 'South India')),
  religion text not null check (religion in ('Hindu', 'Buddhist', 'Muslim', 'Christian')),
  occasion text not null check (occasion in ('Engagement', 'Wedding')),
  collection_order integer not null default 0,
  is_listed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id text not null references public.templates(id) on delete restrict,
  version_number integer not null check (version_number > 0),
  config jsonb not null,
  artwork_manifest jsonb not null default '[]'::jsonb,
  supported_languages text[] not null default array['en'],
  cultural_review_status text not null default 'pending'
    check (cultural_review_status in ('pending', 'in_review', 'approved', 'changes_requested')),
  reviewer_metadata jsonb not null default '{}'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  published_at timestamptz,
  unique (template_id, version_number),
  unique (template_id, id)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  template_id text not null references public.templates(id) on delete restrict,
  template_version_id uuid not null,
  status public.invitation_status not null default 'draft',
  language text not null default 'en',
  time_zone text not null default 'Asia/Kolkata',
  unique_slug citext unique,
  current_revision integer not null default 1 check (current_revision > 0),
  published_snapshot_id uuid,
  rsvp_enabled boolean not null default true,
  rsvp_deadline timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  archived_at timestamptz,
  unique (id, customer_id),
  foreign key (template_id, template_version_id)
    references public.template_versions(template_id, id) on delete restrict,
  check ((status = 'published' and unique_slug is not null and published_snapshot_id is not null) or status <> 'published')
);
create index invitations_owner_updated_idx on public.invitations (customer_id, updated_at desc);
create index invitations_template_idx on public.invitations (template_id, template_version_id);

create table public.invitation_revisions (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  revision_number integer not null check (revision_number > 0),
  content jsonb not null,
  language text not null,
  editor_id uuid not null references public.customers(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (invitation_id, revision_number),
  unique (invitation_id, id)
);

create table public.invitation_events (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null,
  revision_id uuid not null,
  event_key text not null,
  label text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  time_zone text not null default 'Asia/Kolkata',
  venue_name text,
  address text,
  city text,
  map_url text,
  display_order integer not null default 0,
  guest_visibility boolean not null default true,
  created_at timestamptz not null default now(),
  unique (revision_id, event_key),
  foreign key (invitation_id, revision_id)
    references public.invitation_revisions(invitation_id, id) on delete cascade
);
create index invitation_events_timeline_idx on public.invitation_events (invitation_id, display_order);

create table public.uploaded_assets (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  invitation_id uuid,
  storage_bucket text not null default 'customer-private',
  storage_key text not null unique,
  media_type text not null,
  bytes bigint not null check (bytes >= 0),
  width integer,
  height integer,
  alt_text text,
  crop jsonb not null default '{}'::jsonb,
  rights_confirmed_at timestamptz,
  visibility text not null default 'private' check (visibility in ('private', 'published')),
  created_at timestamptz not null default now(),
  foreign key (invitation_id, customer_id)
    references public.invitations(id, customer_id) on delete cascade
);
create index uploaded_assets_owner_idx on public.uploaded_assets (customer_id, created_at desc);

create table public.published_invitation_snapshots (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null,
  revision_id uuid not null,
  template_version_id uuid not null references public.template_versions(id) on delete restrict,
  snapshot_number integer not null check (snapshot_number > 0),
  slug citext not null unique,
  content_snapshot jsonb not null,
  events_snapshot jsonb not null default '[]'::jsonb,
  artwork_snapshot jsonb not null default '{}'::jsonb,
  language text not null,
  og_title text not null,
  og_description text,
  og_image_asset_id uuid references public.uploaded_assets(id) on delete set null,
  is_current boolean not null default true,
  published_at timestamptz not null default now(),
  unpublished_at timestamptz,
  unique (invitation_id, snapshot_number),
  unique (invitation_id, id),
  foreign key (invitation_id, revision_id)
    references public.invitation_revisions(invitation_id, id) on delete cascade
);
create index published_snapshot_public_lookup on public.published_invitation_snapshots (slug) where is_current = true;

-- Composite deferred reference ensures an invitation points only to one of its
-- own immutable snapshots. Deferral allows invitation deletion and its cascades
-- to remove both sides in one transaction.
alter table public.invitations
  add constraint invitations_published_snapshot_fk
  foreign key (id, published_snapshot_id)
  references public.published_invitation_snapshots(invitation_id, id)
  deferrable initially deferred;

create table public.guest_lists (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null,
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null default 'Guest list',
  created_at timestamptz not null default now(),
  unique (invitation_id, id),
  foreign key (invitation_id, customer_id)
    references public.invitations(id, customer_id) on delete cascade
);

create table public.guest_list_entries (
  id uuid primary key default gen_random_uuid(),
  guest_list_id uuid not null,
  invitation_id uuid not null,
  display_name text not null,
  email citext,
  phone_e164 text,
  household_key text,
  invite_count integer not null default 1 check (invite_count between 1 and 50),
  guest_notes text,
  created_at timestamptz not null default now(),
  unique (invitation_id, id),
  foreign key (invitation_id, guest_list_id)
    references public.guest_lists(invitation_id, id) on delete cascade
);
create index guest_list_entries_list_idx on public.guest_list_entries (guest_list_id, display_name);

create table public.rsvp_responses (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  snapshot_id uuid references public.published_invitation_snapshots(id) on delete set null,
  guest_list_entry_id uuid references public.guest_list_entries(id) on delete set null,
  guest_name text not null,
  guest_email citext,
  guest_phone_e164 text,
  response public.rsvp_response_status not null,
  party_size integer not null default 1 check (party_size between 0 and 50),
  note text,
  submitted_at timestamptz not null default now(),
  source text not null default 'public_invitation',
  moderation_status text not null default 'visible' check (moderation_status in ('visible', 'hidden', 'flagged'))
);
create index rsvp_responses_invitation_time_idx on public.rsvp_responses (invitation_id, submitted_at desc);

create table public.analytics_events (
  id bigint generated always as identity primary key,
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  snapshot_id uuid references public.published_invitation_snapshots(id) on delete set null,
  event_type text not null check (event_type in ('view', 'opening_started', 'opening_skipped', 'rsvp_submitted', 'share_clicked', 'map_clicked')),
  occurred_at timestamptz not null default now(),
  country_code char(2),
  device_class text check (device_class in ('mobile', 'tablet', 'desktop', 'unknown')),
  session_hash text,
  metadata jsonb not null default '{}'::jsonb
);
create index analytics_events_owner_rollup_idx on public.analytics_events (invitation_id, occurred_at desc);

-- Enable RLS. Anonymous public pages are rendered by a trusted server route that
-- reads only the current published snapshot. Do not grant public SELECT on RSVP,
-- guest-list, draft, asset or analytics data.
alter table public.customers enable row level security;
alter table public.templates enable row level security;
alter table public.template_versions enable row level security;
alter table public.invitations enable row level security;
alter table public.invitation_revisions enable row level security;
alter table public.invitation_events enable row level security;
alter table public.uploaded_assets enable row level security;
alter table public.published_invitation_snapshots enable row level security;
alter table public.guest_lists enable row level security;
alter table public.guest_list_entries enable row level security;
alter table public.rsvp_responses enable row level security;
alter table public.analytics_events enable row level security;

create policy customers_read_own on public.customers for select using (id = auth.uid());
create policy customers_update_own on public.customers for update using (id = auth.uid()) with check (id = auth.uid());

create policy templates_public_list on public.templates for select using (is_listed = true);
create policy published_template_versions_public on public.template_versions for select using (is_published = true);

create policy invitations_owner_read on public.invitations for select using (customer_id = auth.uid());
create policy invitations_owner_insert on public.invitations for insert with check (customer_id = auth.uid());
create policy invitations_owner_update on public.invitations for update using (customer_id = auth.uid()) with check (customer_id = auth.uid());
create policy invitations_owner_delete on public.invitations for delete using (customer_id = auth.uid());

create policy revisions_owner_access on public.invitation_revisions for all
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()))
  with check (editor_id = auth.uid() and exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));

create policy events_owner_access on public.invitation_events for all
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()))
  with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));

create policy assets_owner_access on public.uploaded_assets for all
  using (customer_id = auth.uid() and (invitation_id is null or exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid())))
  with check (customer_id = auth.uid() and (invitation_id is null or exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid())));

create policy snapshots_owner_read on public.published_invitation_snapshots for select
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));

create policy guest_lists_owner_access on public.guest_lists for all
  using (customer_id = auth.uid() and exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()))
  with check (customer_id = auth.uid() and exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));

create policy guest_entries_owner_access on public.guest_list_entries for all
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()))
  with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));

create policy rsvps_owner_read on public.rsvp_responses for select
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));
create policy rsvps_owner_update on public.rsvp_responses for update
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()))
  with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));
-- Intentionally no anon INSERT policy: validate public RSVP writes server-side,
-- including that a guest-list entry (if supplied) belongs to the invitation.

create policy analytics_owner_read on public.analytics_events for select
  using (exists (select 1 from public.invitations i where i.id = invitation_id and i.customer_id = auth.uid()));
-- Analytics events and published snapshots are written by trusted server code,
-- not by the guest browser. Never ship a service-role key to the client.
