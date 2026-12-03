-- 004: buyer ↔ seller messages, reports, moderation queue, admin.

-- Listing states: 'held' = waiting for a moderator (automatic checks or reports);
-- 'blocked' = removed by a moderator (the seller cannot publish it again).
alter table listings drop constraint listings_status_check;
alter table listings add constraint listings_status_check
  check (status in ('draft','active','expired','removed','held','blocked'));
alter table listings add column moderation_note text;     -- why it was held / blocked (shown to admin and owner)
alter table listings add column moderated_at timestamptz;
create index listings_held on listings(created_at) where status = 'held';

alter table users add column is_admin boolean not null default false;
alter table users add column blocked_at timestamptz;
alter table users add column blocked_reason text;

-- Conversations: one per (listing, buyer). Last message time drives the inbox order.
alter table conversations add column last_message_at timestamptz not null default now();
create index conversations_buyer on conversations(buyer_id, last_message_at desc);
create index conversations_listing on conversations(listing_id);
create index messages_unread on messages(conversation_id) where read_at is null;

-- A user can block another user: no more messages between them.
create table user_blocks (
  blocker_id  uuid not null references users(id) on delete cascade,
  blocked_id  uuid not null references users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

-- Reports: who (if logged in), resolution.
alter table reports add column reporter_id uuid references users(id) on delete set null;
alter table reports add column resolution text;            -- 'removed' | 'dismissed' | 'approved'
alter table reports add column handled_by uuid references users(id);
create index reports_open on reports(listing_id) where handled_at is null;

-- Words that send a listing to the moderation queue (editable in /adm1n).
create table moderation_words (
  word        text primary key,                         -- lower case, matched as a substring
  created_at  timestamptz not null default now()
);
insert into moderation_words (word) values
  ('western union'), ('moneygram'), ('bitcoin'), ('krüpto'), ('crypto'), ('usdt'),
  ('whatsapp ainult'), ('only whatsapp'), ('только whatsapp'), ('ettemaks'), ('предоплата'), ('advance payment');

-- Perceptual hash of each uploaded photo: the same picture reused by another account is a scam sign.
alter table uploads add column dhash text;
create index uploads_dhash on uploads(dhash);

-- Everything a moderator does.
create table admin_actions (
  id           bigserial primary key,
  admin_id     uuid not null references users(id),
  action       text not null,                           -- 'approve' | 'block_listing' | 'dismiss' | 'block_user' | 'unblock_user' | 'word_add' | 'word_remove'
  target_type  text not null,                           -- 'listing' | 'user' | 'word'
  target_id    text not null,
  note         text,
  created_at   timestamptz not null default now()
);
create index admin_actions_recent on admin_actions(created_at desc);
