-- 003: one login for the whole network (Firebase project shared with kava.ee, foorumid.ee, app.tvstart.com…).
-- The Firebase UID links a kuuluta account to the same person on the other sites.
alter table users add column firebase_uid text unique;
alter table users add column picture text;
