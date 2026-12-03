-- 001: core model. One pool of listings; a "site" is a filtered, skinned view of it.
create extension if not exists pg_trgm;

create table sites (
  id              text primary key,                 -- 'kuuluta-ee', 'kava-ee'
  name            text not null,                    -- shown in the header
  domains         text[] not null default '{}',     -- hosts that resolve to this site
  country         text not null,                    -- 'EE' | 'LV' | 'LT'
  default_lang    text not null,                    -- 'et' | 'lv' | 'lt' | 'ru' | 'en'
  category_paths  text[] not null default '{}',     -- empty = all categories
  skin            text not null default 'default',
  created_at      timestamptz not null default now()
);

create table categories (
  id         serial primary key,
  parent_id  int references categories(id) on delete restrict,
  slug       text not null,
  path       text not null unique,                  -- 'elektroonika/telerid'
  names      jsonb not null,                        -- {"et": "...", "ru": "...", "en": "..."}
  icon       text,                                  -- top level only (lucide name)
  tint       text,                                  -- top level only (skin tint key)
  fields     jsonb not null default '[]',           -- per-category attributes, inherited by children
  sort       int not null default 0
);
create index categories_parent on categories(parent_id, sort);

create table users (
  id                 uuid primary key default gen_random_uuid(),
  email              text unique,
  name               text not null,
  phone              text,
  phone_verified_at  timestamptz,
  created_at         timestamptz not null default now()
);

create table listings (
  id           bigserial primary key,
  user_id      uuid not null references users(id),
  site_id      text not null references sites(id),  -- where it was posted
  site_only    boolean not null default false,      -- true = do not show in the shared pool
  category_id  int not null references categories(id),
  title        text not null check (length(title) between 3 and 120),
  description  text not null default '',
  price_cents  int check (price_cents >= 0),
  price_type   text not null default 'fixed' check (price_type in ('fixed','negotiable','free','swap')),
  currency     text not null default 'EUR',
  condition    text check (condition in ('new','like_new','used','for_parts')),
  country      text not null default 'EE',
  region       text,
  city         text,
  attrs        jsonb not null default '{}',
  status       text not null default 'active' check (status in ('draft','active','expired','removed')),
  views        int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '30 days',
  search       tsvector generated always as (
                 setweight(to_tsvector('simple', coalesce(title,'')), 'A') ||
                 setweight(to_tsvector('simple', coalesce(description,'')), 'B')) stored
);
create index listings_active_new on listings(created_at desc) where status = 'active';
create index listings_category on listings(category_id, created_at desc) where status = 'active';
create index listings_search on listings using gin(search);
create index listings_title_trgm on listings using gin(title gin_trgm_ops);

create table listing_photos (
  id          bigserial primary key,
  listing_id  bigint not null references listings(id) on delete cascade,
  url         text not null,
  width       int,
  height      int,
  sort        int not null default 0
);
create index listing_photos_listing on listing_photos(listing_id, sort);

create table conversations (
  id          bigserial primary key,
  listing_id  bigint not null references listings(id) on delete cascade,
  buyer_id    uuid not null references users(id),
  created_at  timestamptz not null default now(),
  unique (listing_id, buyer_id)
);

create table messages (
  id               bigserial primary key,
  conversation_id  bigint not null references conversations(id) on delete cascade,
  sender_id        uuid not null references users(id),
  body             text not null,
  created_at       timestamptz not null default now(),
  read_at          timestamptz
);
create index messages_conversation on messages(conversation_id, created_at);

create table reports (
  id          bigserial primary key,
  listing_id  bigint not null references listings(id) on delete cascade,
  reason      text not null,
  note        text,
  reporter_ip inet,
  created_at  timestamptz not null default now(),
  handled_at  timestamptz
);
