-- 002: accounts (e-mail magic link + Google), sessions, phone verification, photo uploads.

alter table users add column google_sub text unique;
alter table users add column last_login_at timestamptz;
create unique index users_email_lower on users (lower(email));

-- Session cookie holds a random token; only its sha256 is stored.
create table sessions (
  token_hash  text primary key,
  user_id     uuid not null references users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  user_agent  text
);
create index sessions_user on sessions(user_id);

-- One-time login links sent by e-mail (15 min).
create table login_tokens (
  token_hash  text primary key,
  email       text not null,
  next_path   text,
  ip          inet,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz
);

-- SMS codes for phone verification (10 min, 5 attempts).
create table phone_codes (
  id          bigserial primary key,
  user_id     uuid not null references users(id) on delete cascade,
  phone       text not null,
  code_hash   text not null,
  attempts    int not null default 0,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz
);
create index phone_codes_user on phone_codes(user_id, created_at desc);

-- Simple sliding-window rate limits (login mails, SMS, uploads, new listings).
create table rate_events (
  bucket      text not null,
  created_at  timestamptz not null default now()
);
create index rate_events_bucket on rate_events(bucket, created_at);

-- Photos are uploaded before the listing is saved; saving attaches them.
create table uploads (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  width       int not null,
  height      int not null,
  bytes       int not null,
  created_at  timestamptz not null default now()
);
alter table listing_photos add column upload_id uuid references uploads(id);
create unique index listing_photos_upload on listing_photos(upload_id) where upload_id is not null;
