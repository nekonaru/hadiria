-- Manual attendances keep a nullable reference to the organizer who typed
-- them. Deleting that user must not fail on rows in other people's events.
alter table attendances
  drop constraint if exists attendances_input_by_fkey;

alter table attendances
  add constraint attendances_input_by_fkey
  foreign key (input_by) references users (id) on delete set null;
