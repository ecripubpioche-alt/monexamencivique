-- À exécuter une fois dans Supabase : SQL Editor > New query > Run
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  prenom text, nom text, age int, telephone text,
  created_at timestamptz default now()
);
alter table public.profiles enable row level security;
create policy "Lire son profil" on public.profiles for select using (auth.uid() = id);
create policy "Modifier son profil" on public.profiles for update using (auth.uid() = id);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, prenom, nom, age, telephone)
  values (new.id, new.raw_user_meta_data->>'prenom', new.raw_user_meta_data->>'nom',
          nullif(new.raw_user_meta_data->>'age','')::int, new.raw_user_meta_data->>'telephone');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
