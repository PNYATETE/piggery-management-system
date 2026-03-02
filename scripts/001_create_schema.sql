-- Piggery Management System Database Schema
-- Simplified schema for v0 execution

-- ============================================
-- USER PROFILES & ROLES
-- ============================================

-- User profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'attendant' check (role in ('owner', 'manager', 'attendant', 'veterinarian')),
  phone text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- FARM CONFIGURATION
-- ============================================

-- Farm settings table
create table if not exists public.farm_settings (
  id uuid primary key default gen_random_uuid(),
  farm_name text not null default 'My Piggery Farm',
  address text,
  phone text,
  email text,
  currency text default 'KES',
  timezone text default 'Africa/Nairobi',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Pens/Enclosures table
create table if not exists public.pens (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pen_type text not null check (pen_type in ('farrowing', 'nursery', 'growing', 'finishing', 'breeding', 'quarantine')),
  capacity integer not null default 10,
  current_count integer default 0,
  location text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Breeds table
create table if not exists public.breeds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  average_litter_size integer default 10,
  gestation_days integer default 114,
  created_at timestamptz default now()
);

-- ============================================
-- PIG REGISTRY
-- ============================================

-- Pigs table (sows, boars, piglets, growers, finishers)
create table if not exists public.pigs (
  id uuid primary key default gen_random_uuid(),
  tag_number text not null unique,
  rfid_tag text unique,
  name text,
  pig_class text not null check (pig_class in ('sow', 'boar', 'piglet', 'grower', 'finisher', 'gilt')),
  sex text not null check (sex in ('male', 'female')),
  breed_id uuid references public.breeds(id),
  pen_id uuid references public.pens(id),
  birth_date date,
  acquisition_date date default current_date,
  acquisition_type text check (acquisition_type in ('born', 'purchased')),
  purchase_price decimal(10,2),
  weight_kg decimal(6,2),
  status text not null default 'active' check (status in ('active', 'sold', 'deceased', 'culled', 'transferred')),
  mother_id uuid references public.pigs(id),
  father_id uuid references public.pigs(id),
  litter_id uuid,
  notes text,
  photo_url text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Litters table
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
  status text default 'active' check (status in ('expected', 'active', 'weaned', 'completed')),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- BREEDING & LIFECYCLE
-- ============================================

-- Breeding records table
create table if not exists public.breeding_records (
  id uuid primary key default gen_random_uuid(),
  sow_id uuid not null references public.pigs(id),
  boar_id uuid references public.pigs(id),
  breeding_date date not null,
  breeding_type text check (breeding_type in ('natural', 'artificial_insemination')),
  expected_heat_date date,
  expected_farrowing_date date,
  pregnancy_confirmed boolean default false,
  pregnancy_confirmed_date date,
  result text check (result in ('pending', 'pregnant', 'not_pregnant', 'aborted')),
  litter_id uuid references public.litters(id),
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Weight records table
create table if not exists public.weight_records (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id) on delete cascade,
  weight_kg decimal(6,2) not null,
  recorded_date date not null default current_date,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now()
);

-- ============================================
-- TASKS & LIFECYCLE EVENTS
-- ============================================

-- Tasks table
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  task_type text not null check (task_type in (
    'heat_check', 'breeding', 'pregnancy_check', 'farrowing_prep',
    'farrowing', 'tooth_clipping', 'tail_docking', 'iron_injection',
    'castration', 'weaning', 'vaccination', 'deworming', 'feeding',
    'medication', 'weight_check', 'pen_cleaning', 'health_check', 'custom'
  )),
  pig_id uuid references public.pigs(id),
  litter_id uuid references public.litters(id),
  pen_id uuid references public.pens(id),
  due_date date not null,
  due_time time,
  priority text default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text default 'pending' check (status in ('pending', 'in_progress', 'completed', 'cancelled', 'overdue')),
  assigned_to uuid references public.profiles(id),
  completed_at timestamptz,
  completed_by uuid references public.profiles(id),
  is_recurring boolean default false,
  recurrence_pattern text,
  parent_task_id uuid references public.tasks(id),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Lifecycle events table
create table if not exists public.lifecycle_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  pig_id uuid references public.pigs(id),
  litter_id uuid references public.litters(id),
  event_date date not null default current_date,
  event_time time,
  description text,
  metadata jsonb,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- ============================================
-- VETERINARY & HEALTH
-- ============================================

-- Medications/Drugs library
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text check (type in ('antibiotic', 'vaccine', 'dewormer', 'supplement', 'other')),
  dosage_unit text default 'ml',
  dosage_per_kg decimal(8,4),
  withdrawal_days integer default 0,
  instructions text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Health records / Treatments
create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id) on delete cascade,
  record_type text not null check (record_type in ('diagnosis', 'treatment', 'vaccination', 'deworming', 'injury', 'observation')),
  diagnosis text,
  symptoms text,
  medication_id uuid references public.medications(id),
  dosage_given decimal(8,2),
  dosage_unit text,
  treatment_date date not null default current_date,
  withdrawal_end_date date,
  is_under_withdrawal boolean default false,
  temperature decimal(4,1),
  veterinarian_id uuid references public.profiles(id),
  photo_url text,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- FEEDS & NUTRITION
-- ============================================

-- Feed types table
create table if not exists public.feed_types (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text check (category in ('starter', 'grower', 'finisher', 'sow', 'boar', 'lactation', 'supplement')),
  protein_percentage decimal(5,2),
  cost_per_kg decimal(10,2),
  supplier text,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Feed inventory
create table if not exists public.feed_inventory (
  id uuid primary key default gen_random_uuid(),
  feed_type_id uuid not null references public.feed_types(id),
  quantity_kg decimal(10,2) not null default 0,
  batch_number text,
  purchase_date date,
  expiry_date date,
  cost_per_kg decimal(10,2),
  supplier text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Feeding records
create table if not exists public.feeding_records (
  id uuid primary key default gen_random_uuid(),
  feed_type_id uuid not null references public.feed_types(id),
  pen_id uuid references public.pens(id),
  pig_id uuid references public.pigs(id),
  quantity_kg decimal(8,2) not null,
  feeding_date date not null default current_date,
  feeding_time time,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now()
);

-- ============================================
-- SALES & MORTALITY
-- ============================================

-- Sales records
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id),
  sale_date date not null default current_date,
  sale_type text check (sale_type in ('slaughter', 'breeding_stock', 'live_sale')),
  buyer_name text,
  buyer_phone text,
  weight_at_sale decimal(6,2),
  price_per_kg decimal(10,2),
  total_price decimal(12,2) not null,
  payment_status text default 'pending' check (payment_status in ('pending', 'partial', 'paid')),
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Mortality records
create table if not exists public.mortality_records (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id),
  death_date date not null default current_date,
  cause text,
  age_at_death_days integer,
  weight_at_death decimal(6,2),
  autopsy_performed boolean default false,
  autopsy_findings text,
  disposal_method text,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now()
);

-- ============================================
-- AUDIT TRAIL
-- ============================================

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id),
  action text not null,
  table_name text not null,
  record_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz default now()
);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

alter table public.profiles enable row level security;
alter table public.farm_settings enable row level security;
alter table public.pens enable row level security;
alter table public.breeds enable row level security;
alter table public.pigs enable row level security;
alter table public.litters enable row level security;
alter table public.breeding_records enable row level security;
alter table public.weight_records enable row level security;
alter table public.tasks enable row level security;
alter table public.lifecycle_events enable row level security;
alter table public.medications enable row level security;
alter table public.health_records enable row level security;
alter table public.feed_types enable row level security;
alter table public.feed_inventory enable row level security;
alter table public.feeding_records enable row level security;
alter table public.sales enable row level security;
alter table public.mortality_records enable row level security;
alter table public.audit_logs enable row level security;

-- Allow authenticated users to read all data
create policy "Read all profiles" on public.profiles for select to authenticated using (true);
create policy "Read all farm_settings" on public.farm_settings for select to authenticated using (true);
create policy "Read all pens" on public.pens for select to authenticated using (true);
create policy "Read all breeds" on public.breeds for select to authenticated using (true);
create policy "Read all pigs" on public.pigs for select to authenticated using (true);
create policy "Read all litters" on public.litters for select to authenticated using (true);
create policy "Read all breeding_records" on public.breeding_records for select to authenticated using (true);
create policy "Read all weight_records" on public.weight_records for select to authenticated using (true);
create policy "Read all tasks" on public.tasks for select to authenticated using (true);
create policy "Read all lifecycle_events" on public.lifecycle_events for select to authenticated using (true);
create policy "Read all medications" on public.medications for select to authenticated using (true);
create policy "Read all health_records" on public.health_records for select to authenticated using (true);
create policy "Read all feed_types" on public.feed_types for select to authenticated using (true);
create policy "Read all feed_inventory" on public.feed_inventory for select to authenticated using (true);
create policy "Read all feeding_records" on public.feeding_records for select to authenticated using (true);
create policy "Read all sales" on public.sales for select to authenticated using (true);
create policy "Read all mortality_records" on public.mortality_records for select to authenticated using (true);
create policy "Read all audit_logs" on public.audit_logs for select to authenticated using (true);

-- Allow authenticated users to insert/update/delete (will refine per role in app)
create policy "Insert profiles" on public.profiles for insert to authenticated with check (true);
create policy "Update profiles" on public.profiles for update to authenticated using (true);
create policy "Delete profiles" on public.profiles for delete to authenticated using (true);

create policy "Manage farm_settings" on public.farm_settings for all to authenticated using (true);
create policy "Manage pens" on public.pens for all to authenticated using (true);
create policy "Manage breeds" on public.breeds for all to authenticated using (true);
create policy "Manage pigs" on public.pigs for all to authenticated using (true);
create policy "Manage litters" on public.litters for all to authenticated using (true);
create policy "Manage breeding_records" on public.breeding_records for all to authenticated using (true);
create policy "Manage weight_records" on public.weight_records for all to authenticated using (true);
create policy "Manage tasks" on public.tasks for all to authenticated using (true);
create policy "Manage lifecycle_events" on public.lifecycle_events for all to authenticated using (true);
create policy "Manage medications" on public.medications for all to authenticated using (true);
create policy "Manage health_records" on public.health_records for all to authenticated using (true);
create policy "Manage feed_types" on public.feed_types for all to authenticated using (true);
create policy "Manage feed_inventory" on public.feed_inventory for all to authenticated using (true);
create policy "Manage feeding_records" on public.feeding_records for all to authenticated using (true);
create policy "Manage sales" on public.sales for all to authenticated using (true);
create policy "Manage mortality_records" on public.mortality_records for all to authenticated using (true);
create policy "Manage audit_logs" on public.audit_logs for all to authenticated using (true);

-- ============================================
-- TRIGGER FOR AUTO-CREATING PROFILES
-- ============================================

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

-- ============================================
-- SEED DATA
-- ============================================

-- Insert default farm settings
insert into public.farm_settings (farm_name, currency, timezone)
values ('Demo Piggery Farm', 'KES', 'Africa/Nairobi')
on conflict do nothing;

-- Insert default breeds
insert into public.breeds (name, description, average_litter_size, gestation_days) values
  ('Large White', 'Excellent maternal qualities, high milk production', 12, 114),
  ('Landrace', 'Long body, excellent bacon producer', 11, 114),
  ('Duroc', 'Red color, excellent growth rate', 10, 114),
  ('Hampshire', 'Black with white belt, lean meat', 9, 114),
  ('Pietrain', 'Heavily muscled, low backfat', 10, 114),
  ('Crossbred', 'Mixed breed for hybrid vigor', 11, 114)
on conflict (name) do nothing;

-- Insert default pens
insert into public.pens (name, pen_type, capacity, location) values
  ('Farrowing Unit A', 'farrowing', 8, 'Building 1'),
  ('Farrowing Unit B', 'farrowing', 8, 'Building 1'),
  ('Nursery 1', 'nursery', 30, 'Building 2'),
  ('Nursery 2', 'nursery', 30, 'Building 2'),
  ('Grower House 1', 'growing', 50, 'Building 3'),
  ('Grower House 2', 'growing', 50, 'Building 3'),
  ('Finisher 1', 'finishing', 40, 'Building 4'),
  ('Finisher 2', 'finishing', 40, 'Building 4'),
  ('Breeding Pen', 'breeding', 10, 'Building 5'),
  ('Quarantine', 'quarantine', 5, 'Isolation Area')
on conflict do nothing;

-- Insert default medications
insert into public.medications (name, type, dosage_unit, withdrawal_days, instructions) values
  ('Iron Dextran', 'supplement', 'ml', 0, 'Administer 1ml IM to piglets at 3 days of age'),
  ('Ivermectin', 'dewormer', 'ml', 28, '1ml per 33kg body weight, SC injection'),
  ('Amoxicillin', 'antibiotic', 'ml', 14, 'As prescribed by veterinarian'),
  ('Mycoplasma Vaccine', 'vaccine', 'dose', 0, 'Single dose at 3 weeks of age'),
  ('PRRS Vaccine', 'vaccine', 'dose', 0, 'As per vaccination schedule'),
  ('Oxytocin', 'other', 'ml', 0, 'For difficult farrowing, as directed by vet')
on conflict do nothing;

-- Insert default feed types
insert into public.feed_types (name, category, protein_percentage, cost_per_kg) values
  ('Piglet Starter', 'starter', 22.0, 85.00),
  ('Grower Feed', 'grower', 18.0, 65.00),
  ('Finisher Feed', 'finisher', 16.0, 55.00),
  ('Sow Gestation', 'sow', 14.0, 50.00),
  ('Sow Lactation', 'lactation', 18.0, 70.00),
  ('Boar Feed', 'boar', 16.0, 60.00)
on conflict do nothing;
