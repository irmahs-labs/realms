-- migrate:up
-- Which of its two avatars a draconoid wears: there are two for each
-- element and affinity (LOOKS in src/realms/court-of-draconia/rules.ts).
-- Draconoids made before there was a choice wear the first.
alter table court_of_draconia_draconoids
  add column look smallint not null default 1 check (look in (1, 2));

-- migrate:down
alter table court_of_draconia_draconoids drop column look;
