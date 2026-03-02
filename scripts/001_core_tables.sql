-- Core tables for Piggery Management System

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'attendant',
  phone text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.pens (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pen_type text not null,
  capacity integer not null default 10,
  current_count integer default 0,
  location text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.breeds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  average_litter_size integer default 10,
  gestation_days integer default 114,
  created_at timestamptz default now()
);

create table if not exists public.pigs (
  id uuid primary key default gen_random_uuid(),
  tag_number text not null unique,
  name text,
  pig_class text not null,
  sex text not null,
  breed_id uuid references public.breeds(id),
  pen_id uuid references public.pens(id),
  birth_date date,
  acquisition_date date default current_date,
  acquisition_type text,
  purchase_price decimal(10,2),
  weight_kg decimal(6,2),
  status text not null default 'active',
  mother_id uuid references public.pigs(id),
  father_id uuid references public.pigs(id),
  notes text,
  photo_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.litters (
  id uuid primary key default gen_random_uuid(),
  litter_number text not null unique,
  sow_id uuid not null references public.pigs(id),
  boar_id uuid references public.pigs(id),
  pen_id uuid references public.pens(id),
  born_alive integer default 0,
  stillborn integer default 0,
  mummified integer default 0,
  weaned_count integer default 0,
  farrowing_date date,
  weaning_date date,
  expected_farrowing_date date,
  status text default 'active',
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.breeding_records (
  id uuid primary key default gen_random_uuid(),
  sow_id uuid not null references public.pigs(id),
  boar_id uuid references public.pigs(id),
  breeding_date date not null,
  breeding_type text,
  expected_farrowing_date date,
  pregnancy_confirmed boolean default false,
  result text default 'pending',
  litter_id uuid references public.litters(id),
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  task_type text not null,
  pig_id uuid references public.pigs(id),
  litter_id uuid references public.litters(id),
  pen_id uuid references public.pens(id),
  due_date date not null,
  priority text default 'medium',
  status text default 'pending',
  assigned_to uuid references public.profiles(id),
  completed_at timestamptz,
  completed_by uuid references public.profiles(id),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text,
  dosage_unit text default 'ml',
  withdrawal_days integer default 0,
  instructions text,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id) on delete cascade,
  record_type text not null,
  diagnosis text,
  symptoms text,
  medication_id uuid references public.medications(id),
  dosage_given decimal(8,2),
  treatment_date date not null default current_date,
  withdrawal_end_date date,
  is_under_withdrawal boolean default false,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.feed_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  protein_percentage decimal(5,2),
  cost_per_kg decimal(10,2),
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.feeding_records (
  id uuid primary key default gen_random_uuid(),
  feed_type_id uuid not null references public.feed_types(id),
  pen_id uuid references public.pens(id),
  pig_id uuid references public.pigs(id),
  quantity_kg decimal(8,2) not null,
  feeding_date date not null default current_date,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id),
  sale_date date not null default current_date,
  sale_type text,
  buyer_name text,
  buyer_phone text,
  weight_at_sale decimal(6,2),
  price_per_kg decimal(10,2),
  total_price decimal(12,2) not null,
  payment_status text default 'pending',
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

create table if not exists public.mortality_records (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id),
  death_date date not null default current_date,
  cause text,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.pens enable row level security;
alter table public.breeds enable row level security;
alter table public.pigs enable row level security;
alter table public.litters enable row level security;
alter table public.breeding_records enable row level security;
alter table public.tasks enable row level security;
alter table public.medications enable row level security;
alter table public.health_records enable row level security;
alter table public.feed_types enable row level security;
alter table public.feeding_records enable row level security;
alter table public.sales enable row level security;
alter table public.mortality_records enable row level security;

create policy "profiles_select" on public.profiles for select to authenticated using (true);
create policy "profiles_insert" on public.profiles for insert to authenticated with check (true);
create policy "profiles_update" on public.profiles for update to authenticated using (true);
create policy "profiles_delete" on public.profiles for delete to authenticated using (true);

create policy "pens_all" on public.pens for all to authenticated using (true);
create policy "breeds_all" on public.breeds for all to authenticated using (true);
create policy "pigs_all" on public.pigs for all to authenticated using (true);
create policy "litters_all" on public.litters for all to authenticated using (true);
create policy "breeding_all" on public.breeding_records for all to authenticated using (true);
create policy "tasks_all" on public.tasks for all to authenticated using (true);
create policy "medications_all" on public.medications for all to authenticated using (true);
create policy "health_all" on public.health_records for all to authenticated using (true);
create policy "feed_types_all" on public.feed_types for all to authenticated using (true);
create policy "feeding_all" on public.feeding_records for all to authenticated using (true);
create policy "sales_all" on public.sales for all to authenticated using (true);
create policy "mortality_all" on public.mortality_records for all to authenticated using (true);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'New User'),
    coalesce(new.raw_user_meta_data ->> 'role', 'attendant')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

insert into public.breeds (name, description, average_litter_size, gestation_days) values
  ('Large White', 'Excellent maternal qualities', 12, 114),
  ('Landrace', 'Long body, bacon producer', 11, 114),
  ('Duroc', 'Red color, excellent growth', 10, 114),
  ('Hampshire', 'Black with white belt', 9, 114),
  ('Crossbred', 'Mixed breed', 11, 114)
on conflict (name) do nothing;

insert into public.pens (name, pen_type, capacity, location) values
  ('Farrowing A', 'farrowing', 8, 'Building 1'),
  ('Farrowing B', 'farrowing', 8, 'Building 1'),
  ('Nursery 1', 'nursery', 30, 'Building 2'),
  ('Grower 1', 'growing', 50, 'Building 3'),
  ('Finisher 1', 'finishing', 40, 'Building 4'),
  ('Breeding Pen', 'breeding', 10, 'Building 5'),
  ('Quarantine', 'quarantine', 5, 'Isolation')
on conflict do nothing;

insert into public.medications (name, type, dosage_unit, withdrawal_days, instructions) values
  ('Iron Dextran', 'supplement', 'ml', 0, 'Administer 1ml IM at 3 days'),
  ('Ivermectin', 'dewormer', 'ml', 28, '1ml per 33kg'),
  ('Amoxicillin', 'antibiotic', 'ml', 14, 'As prescribed'),
  ('Mycoplasma Vaccine', 'vaccine', 'dose', 0, 'At 3 weeks'),
  ('Oxytocin', 'other', 'ml', 0, 'For difficult farrowing')
on conflict do nothing;

insert into public.feed_types (name, category, protein_percentage, cost_per_kg) values
  ('Piglet Starter', 'starter', 22.0, 85.00),
  ('Grower Feed', 'grower', 18.0, 65.00),
  ('Finisher Feed', 'finisher', 16.0, 55.00),
  ('Sow Gestation', 'sow', 14.0, 50.00),
  ('Sow Lactation', 'lactation', 18.0, 70.00),
  ('Boar Feed', 'boar', 16.0, 60.00)
on conflict do nothing;
