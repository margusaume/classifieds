-- Filters on category fields (listings.attrs) + a per-category card summary template.
alter table categories add column if not exists card text; -- e.g. '{width}/{profile} R{rim} · {season} · {tread_mm} mm'
create index if not exists listings_attrs_gin on listings using gin (attrs jsonb_path_ops);
