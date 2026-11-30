-- Record when each set was completed, so the order exercises were actually
-- performed can be derived (first completed set per exercise).
--
-- Sets are created empty when a session starts, so created_at is identical for
-- every exercise. completed_at is stamped on the transition to done = true.

alter table sets add column if not exists completed_at timestamptz;

create or replace function stamp_set_completed_at()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.completed_at := case when new.done then now() else null end;
  elsif new.done and not coalesce(old.done, false) then
    new.completed_at := now();
  elsif not new.done then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists sets_stamp_completed_at on sets;
create trigger sets_stamp_completed_at
  before insert or update of done on sets
  for each row execute function stamp_set_completed_at();

create index if not exists sets_session_exercise_completed_idx
  on sets (session_exercise_id, completed_at)
  where completed_at is not null;
