-- Create Profiles table (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text default 'attendant' check (role in ('owner', 'manager', 'attendant', 'veterinarian')),
  phone text,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Breeds table
create table if not exists public.breeds (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  average_litter_size integer,
  gestation_days integer,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Pens table
create table if not exists public.pens (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pen_type text not null check (pen_type in ('farrowing', 'nursery', 'growing', 'finishing', 'breeding', 'quarantine')),
  capacity integer not null,
  current_count integer default 0,
  location text,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Pigs table
create table if not exists public.pigs (
  id uuid primary key default gen_random_uuid(),
  tag_number text not null unique,
  name text,
  pig_class text not null check (pig_class in ('sow', 'boar', 'piglet', 'grower', 'finisher', 'gilt')),
  sex text not null check (sex in ('male', 'female')),
  breed_id uuid references public.breeds(id),
  pen_id uuid references public.pens(id),
  birth_date date,
  acquisition_date date not null,
  acquisition_type text check (acquisition_type in ('born', 'purchased')),
  purchase_price numeric(10,2),
  weight_kg numeric(8,2),
  status text default 'active' check (status in ('active', 'sold', 'deceased', 'culled', 'transferred')),
  mother_id uuid references public.pigs(id),
  father_id uuid references public.pigs(id),
  notes text,
  photo_url text,
  created_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Litters table
create table if not exists public.litters (
  id uuid primary key default gen_random_uuid(),
  litter_number text not null unique,
  sow_id uuid not null references public.pigs(id) on delete cascade,
  boar_id uuid references public.pigs(id),
  pen_id uuid references public.pens(id),
  born_alive integer,
  stillborn integer default 0,
  mummified integer default 0,
  weaned_count integer,
  farrowing_date date,
  weaning_date date,
  expected_farrowing_date date,
  status text default 'expected' check (status in ('expected', 'active', 'weaned', 'completed')),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Breeding Records table
create table if not exists public.breeding_records (
  id uuid primary key default gen_random_uuid(),
  sow_id uuid not null references public.pigs(id) on delete cascade,
  boar_id uuid references public.pigs(id),
  breeding_date date not null,
  breeding_type text check (breeding_type in ('natural', 'artificial_insemination')),
  expected_farrowing_date date,
  pregnancy_confirmed boolean default false,
  result text default 'pending' check (result in ('pending', 'pregnant', 'not_pregnant', 'aborted')),
  litter_id uuid references public.litters(id),
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Medications table
create table if not exists public.medications (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  type text check (type in ('antibiotic', 'vaccine', 'dewormer', 'supplement', 'other')),
  dosage_unit text,
  withdrawal_days integer default 0,
  instructions text,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Health Records table
create table if not exists public.health_records (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id) on delete cascade,
  record_type text not null check (record_type in ('diagnosis', 'treatment', 'vaccination', 'deworming', 'injury', 'observation')),
  diagnosis text,
  symptoms text,
  medication_id uuid references public.medications(id),
  dosage_given numeric(8,2),
  treatment_date date not null,
  withdrawal_end_date date,
  is_under_withdrawal boolean default false,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Feed Types table
create table if not exists public.feed_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text,
  protein_percentage numeric(5,2),
  cost_per_kg numeric(10,2),
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Feeding Records table
create table if not exists public.feeding_records (
  id uuid primary key default gen_random_uuid(),
  feed_type_id uuid not null references public.feed_types(id),
  pen_id uuid references public.pens(id),
  pig_id uuid references public.pigs(id),
  quantity_kg numeric(8,2) not null,
  feeding_date date not null,
  recorded_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Tasks table
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  task_type text not null check (task_type in ('heat_check', 'breeding', 'pregnancy_check', 'farrowing_prep', 'farrowing', 'tooth_clipping', 'tail_docking', 'iron_injection', 'castration', 'weaning', 'vaccination', 'deworming', 'feeding', 'medication', 'weight_check', 'pen_cleaning', 'health_check', 'custom')),
  pig_id uuid references public.pigs(id),
  litter_id uuid references public.litters(id),
  pen_id uuid references public.pens(id),
  due_date date not null,
  priority text default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  status text default 'pending' check (status in ('pending', 'in_progress', 'completed', 'cancelled', 'overdue')),
  assigned_to uuid references public.profiles(id),
  completed_at timestamp with time zone,
  completed_by uuid references public.profiles(id),
  notes text,
  created_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Sales table
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id) on delete cascade,
  sale_date date not null,
  sale_type text check (sale_type in ('slaughter', 'breeding_stock', 'live_sale')),
  buyer_name text,
  buyer_phone text,
  weight_at_sale numeric(8,2),
  price_per_kg numeric(10,2),
  total_price numeric(12,2) not null,
  payment_status text default 'pending' check (payment_status in ('pending', 'partial', 'paid')),
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Mortality Records table
create table if not exists public.mortality_records (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid not null references public.pigs(id) on delete cascade,
  death_date date not null,
  cause text,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create Financial Records table
create table if not exists public.financial_records (
  id uuid primary key default gen_random_uuid(),
  record_type text not null check (record_type in ('income', 'expense')),
  category text not null,
  amount numeric(12,2) not null,
  description text,
  transaction_date date not null,
  related_sale_id uuid references public.sales(id),
  recorded_by uuid references public.profiles(id),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.breeds enable row level security;
alter table public.pens enable row level security;
alter table public.pigs enable row level security;
alter table public.litters enable row level security;
alter table public.breeding_records enable row level security;
alter table public.medications enable row level security;
alter table public.health_records enable row level security;
alter table public.feed_types enable row level security;
alter table public.feeding_records enable row level security;
alter table public.tasks enable row level security;
alter table public.sales enable row level security;
alter table public.mortality_records enable row level security;
alter table public.financial_records enable row level security;

-- Create RLS policies for Profiles
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

-- Create RLS policies for other tables (basic - allow authenticated users)
create policy "breeds_select_all" on public.breeds for select using (true);
create policy "pens_select_all" on public.pens for select using (true);
create policy "pigs_select_all" on public.pigs for select using (true);
create policy "litters_select_all" on public.litters for select using (true);
create policy "breeding_records_select_all" on public.breeding_records for select using (true);
create policy "medications_select_all" on public.medications for select using (true);
create policy "health_records_select_all" on public.health_records for select using (true);
create policy "feed_types_select_all" on public.feed_types for select using (true);
create policy "feeding_records_select_all" on public.feeding_records for select using (true);
create policy "tasks_select_all" on public.tasks for select using (true);
create policy "sales_select_all" on public.sales for select using (true);
create policy "mortality_records_select_all" on public.mortality_records for select using (true);
create policy "financial_records_select_all" on public.financial_records for select using (true);

-- Create INSERT policies (allow authenticated users to insert)
create policy "breeds_insert" on public.breeds for insert with check (true);
create policy "pens_insert" on public.pens for insert with check (true);
create policy "pigs_insert" on public.pigs for insert with check (true);
create policy "litters_insert" on public.litters for insert with check (true);
create policy "breeding_records_insert" on public.breeding_records for insert with check (true);
create policy "medications_insert" on public.medications for insert with check (true);
create policy "health_records_insert" on public.health_records for insert with check (true);
create policy "feed_types_insert" on public.feed_types for insert with check (true);
create policy "feeding_records_insert" on public.feeding_records for insert with check (true);
create policy "tasks_insert" on public.tasks for insert with check (true);
create policy "sales_insert" on public.sales for insert with check (true);
create policy "mortality_records_insert" on public.mortality_records for insert with check (true);
create policy "financial_records_insert" on public.financial_records for insert with check (true);

-- Create UPDATE policies
create policy "breeds_update" on public.breeds for update using (true);
create policy "pens_update" on public.pens for update using (true);
create policy "pigs_update" on public.pigs for update using (true);
create policy "litters_update" on public.litters for update using (true);
create policy "breeding_records_update" on public.breeding_records for update using (true);
create policy "medications_update" on public.medications for update using (true);
create policy "health_records_update" on public.health_records for update using (true);
create policy "feed_types_update" on public.feed_types for update using (true);
create policy "feeding_records_update" on public.feeding_records for update using (true);
create policy "tasks_update" on public.tasks for update using (true);
create policy "sales_update" on public.sales for update using (true);
create policy "mortality_records_update" on public.mortality_records for update using (true);
create policy "financial_records_update" on public.financial_records for update using (true);

-- Create DELETE policies
create policy "breeds_delete" on public.breeds for delete using (true);
create policy "pens_delete" on public.pens for delete using (true);
create policy "pigs_delete" on public.pigs for delete using (true);
create policy "litters_delete" on public.litters for delete using (true);
create policy "breeding_records_delete" on public.breeding_records for delete using (true);
create policy "medications_delete" on public.medications for delete using (true);
create policy "health_records_delete" on public.health_records for delete using (true);
create policy "feed_types_delete" on public.feed_types for delete using (true);
create policy "feeding_records_delete" on public.feeding_records for delete using (true);
create policy "tasks_delete" on public.tasks for delete using (true);
create policy "sales_delete" on public.sales for delete using (true);
create policy "mortality_records_delete" on public.mortality_records for delete using (true);
create policy "financial_records_delete" on public.financial_records for delete using (true);
