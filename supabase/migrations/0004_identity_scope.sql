-- Identitas unik bisa dicek per event (default) atau per sesi, supaya
-- peserta acara multi-hari bisa absen sekali di tiap sesi. Kunci uniknya
-- disimpan terdenormalisasi di attendances agar tetap dijaga database.

alter table events
  add column if not exists identity_scope text not null default 'event'
    check (identity_scope in ('event', 'session'));

alter table attendances
  add column if not exists identity_key text;

update attendances
  set identity_key = identity_value
  where identity_key is null and identity_value is not null;

drop index if exists ux_attendances_event_identity;

create unique index if not exists ux_attendances_event_identity_key
  on attendances (event_id, identity_key)
  where identity_key is not null;
