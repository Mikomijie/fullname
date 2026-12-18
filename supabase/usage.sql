-- Run this once in Supabase: SQL Editor > New query > paste > Run.
create table if not exists public.usage (
  bucket text not null,
  day date not null default current_date,
  n int not null default 0,
  primary key (bucket, day)
);
alter table public.usage enable row level security;

create or replace function public.bump_usage(p_bucket text, p_cost int default 1)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare total int;
begin
  if p_bucket is null or length(p_bucket) > 64 then return 0; end if;
  insert into public.usage (bucket, day, n) values (p_bucket, current_date, greatest(1, least(coalesce(p_cost,1), 5)))
  on conflict (bucket, day) do update set n = public.usage.n + greatest(1, least(coalesce(p_cost,1), 5))
  returning n into total;
  delete from public.usage where day < current_date - 3;
  return total;
end;
$$;
revoke all on function public.bump_usage(text, int) from public;
grant execute on function public.bump_usage(text, int) to anon, authenticated;
