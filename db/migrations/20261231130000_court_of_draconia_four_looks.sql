-- migrate:up
-- Four avatars for each element now, instead of two (LOOKS in
-- src/realms/court-of-draconia/rules.ts).
alter table court_of_draconia_draconoids
  drop constraint court_of_draconia_draconoids_look_check,
  add constraint court_of_draconia_draconoids_look_check
    check (look in (1, 2, 3, 4));

-- migrate:down
update court_of_draconia_draconoids set look = 1 where look > 2;
alter table court_of_draconia_draconoids
  drop constraint court_of_draconia_draconoids_look_check,
  add constraint court_of_draconia_draconoids_look_check
    check (look in (1, 2));
