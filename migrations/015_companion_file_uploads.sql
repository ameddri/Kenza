-- Real file uploads in a companion's Files tab (binary stored alongside text notes).
alter table companion_files add column if not exists data bytea;
alter table companion_files add column if not exists size integer not null default 0;
update companion_files set size = octet_length(content) where size = 0 and content is not null;
