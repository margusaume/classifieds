-- Tyres and rims become two categories; private listing fields (IMEI); saved searches with e-mail alerts.

-- "Rehvid ja veljed" → "Rehvid" (the seed then adds "Veljed" and moves rim listings there).
update categories set slug = 'rehvid', path = 'soidukid/rehvid'
 where path = 'soidukid/rehvid-veljed' and not exists (select 1 from categories where path = 'soidukid/rehvid');

-- Fields the seller gives but the public never sees (phone IMEI). Never selected by public queries.
alter table listings add column if not exists private_attrs jsonb not null default '{}';
create index if not exists listings_imei on listings ((private_attrs->>'imei')) where private_attrs ? 'imei';

create table if not exists saved_searches (
  id           bigserial primary key,
  user_id      uuid not null references users(id) on delete cascade,
  site_id      text not null references sites(id),
  category_id  int not null references categories(id) on delete cascade,
  params       jsonb not null default '{}',   -- the category page's normalised query string
  label        text not null,
  unsub_token  text not null unique,           -- one-click "stop these e-mails" link
  sent_day     date,
  sent_count   int not null default 0,         -- e-mails sent on sent_day (capped per day)
  created_at   timestamptz not null default now(),
  unique (user_id, category_id, params)
);
create index if not exists saved_searches_category on saved_searches (category_id);
