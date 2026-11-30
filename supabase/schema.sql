-- FITCONTROL: esquema inicial con aislamiento por usuario (Row Level Security).
-- Ejecuta este archivo en Supabase SQL Editor antes de iniciar la app.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'user')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated;

create table if not exists public.training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  notes text,
  week_start date,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.training_plans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  day_of_week smallint check (day_of_week between 1 and 7),
  title text not null,
  instructions text,
  sort_order integer not null default 0
);

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  sets integer,
  reps text,
  duration_seconds integer,
  rest_seconds integer,
  instructions text,
  sort_order integer not null default 0
);

create table if not exists public.nutrition_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  guidance text,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.nutrition_meals (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.nutrition_plans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  meal_name text not null,
  suggested_time text,
  description text,
  sort_order integer not null default 0
);

create table if not exists public.training_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid references public.training_plans(id) on delete set null,
  exercise_id uuid references public.exercises(id) on delete set null,
  completed boolean not null default false,
  actual_reps text,
  actual_duration_seconds integer,
  effort smallint check (effort between 1 and 10),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.nutrition_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  meal_id uuid references public.nutrition_meals(id) on delete set null,
  completed boolean not null default false,
  notes text,
  created_at timestamptz not null default now()
);

-- RLS activado en todas las tablas que contienen datos personales.
alter table public.profiles enable row level security;
alter table public.training_plans enable row level security;
alter table public.training_sessions enable row level security;
alter table public.exercises enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.nutrition_meals enable row level security;
alter table public.training_logs enable row level security;
alter table public.nutrition_logs enable row level security;

-- Perfiles: cada persona ve el suyo; el administrador puede consultar todos.
create policy "profile read self or admin" on public.profiles
for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "profile update self or admin" on public.profiles
for update to authenticated using (id = (select auth.uid()) or public.is_admin())
with check (id = (select auth.uid()) or public.is_admin());

-- Evita que un usuario normal se eleve a administrador desde la app.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Los planes y su contenido son asignados/administrados por administradores.
create policy "training plans read own or admin" on public.training_plans
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "training plans admin insert" on public.training_plans
for insert to authenticated with check (public.is_admin());
create policy "training plans admin update" on public.training_plans
for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "training plans admin delete" on public.training_plans
for delete to authenticated using (public.is_admin());

create policy "sessions read own or admin" on public.training_sessions
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "sessions admin all" on public.training_sessions
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "exercises read own or admin" on public.exercises
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "exercises admin all" on public.exercises
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "nutrition plans read own or admin" on public.nutrition_plans
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "nutrition plans admin all" on public.nutrition_plans
for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "meals read own or admin" on public.nutrition_meals
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "meals admin all" on public.nutrition_meals
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Los usuarios crean y consultan solo sus propios registros. Admin puede revisar todos.
create policy "training logs read own or admin" on public.training_logs
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "training logs insert own" on public.training_logs
for insert to authenticated with check (user_id = (select auth.uid()));
create policy "training logs update own or admin" on public.training_logs
for update to authenticated using (user_id = (select auth.uid()) or public.is_admin())
with check (user_id = (select auth.uid()) or public.is_admin());
create policy "training logs delete own or admin" on public.training_logs
for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());

create policy "nutrition logs read own or admin" on public.nutrition_logs
for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());
create policy "nutrition logs insert own" on public.nutrition_logs
for insert to authenticated with check (user_id = (select auth.uid()));
create policy "nutrition logs update own or admin" on public.nutrition_logs
for update to authenticated using (user_id = (select auth.uid()) or public.is_admin())
with check (user_id = (select auth.uid()) or public.is_admin());
create policy "nutrition logs delete own or admin" on public.nutrition_logs
for delete to authenticated using (user_id = (select auth.uid()) or public.is_admin());

-- La cuenta administradora inicial se promueve manualmente desde el SQL Editor,
-- después de registrarla. Sustituye el UUID por el ID de auth.users.
-- update public.profiles set role = 'admin' where id = 'UUID-DE-TU-CUENTA';


-- Respuestas libres enviadas por los usuarios: solo el administrador puede leerlas.
create table if not exists public.private_feedback_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null,
  answer text not null,
  created_at timestamptz not null default now()
);
alter table public.private_feedback_responses enable row level security;

-- El usuario puede enviar únicamente respuestas asociadas a su propio perfil.
create policy "user submit own private feedback"
on public.private_feedback_responses
for insert to authenticated
with check (user_id = (select auth.uid()));

-- Solo el administrador puede consultar, modificar o eliminar las respuestas.
create policy "admin read private feedback"
on public.private_feedback_responses
for select to authenticated
using (public.is_admin());

create policy "admin update private feedback"
on public.private_feedback_responses
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "admin delete private feedback"
on public.private_feedback_responses
for delete to authenticated
using (public.is_admin());
