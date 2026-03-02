-- Financial Record Tracking System
-- Tracks vet costs, vaccine costs, treatment costs, and feed per litter per day

-- 1. Veterinary Costs Table - tracks all vet visits and services
create table if not exists public.vet_costs (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid references public.pigs(id) on delete cascade,
  litter_id uuid references public.litters(id) on delete cascade,
  service_date date not null default current_date,
  service_type text not null check (service_type in ('consultation', 'surgery', 'emergency', 'checkup', 'other')),
  vet_name text,
  description text not null,
  amount decimal(12,2) not null,
  is_paid boolean default false,
  payment_date date,
  receipt_number text,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Vaccine Costs Table - tracks all vaccinations
create table if not exists public.vaccine_costs (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid references public.pigs(id) on delete cascade,
  litter_id uuid references public.litters(id) on delete cascade,
  vaccine_date date not null default current_date,
  vaccine_name text not null,
  vaccine_type text check (vaccine_type in ('core', 'optional', 'emergency', 'booster')),
  dosage decimal(8,2),
  dosage_unit text default 'ml',
  unit_cost decimal(10,2) not null,
  quantity integer default 1,
  total_cost decimal(12,2) generated always as (unit_cost * quantity) stored,
  batch_number text,
  expiry_date date,
  administered_by uuid references public.profiles(id),
  next_dose_date date,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Treatment Costs Table - tracks all medical treatments
create table if not exists public.treatment_costs (
  id uuid primary key default gen_random_uuid(),
  pig_id uuid references public.pigs(id) on delete cascade,
  litter_id uuid references public.litters(id) on delete cascade,
  health_record_id uuid references public.health_records(id),
  treatment_date date not null default current_date,
  treatment_type text not null check (treatment_type in ('medication', 'procedure', 'supplement', 'deworming', 'wound_care', 'other')),
  diagnosis text,
  medication_name text,
  medication_id uuid references public.medications(id),
  dosage decimal(8,2),
  dosage_unit text default 'ml',
  duration_days integer default 1,
  unit_cost decimal(10,2) not null,
  quantity decimal(10,2) default 1,
  total_cost decimal(12,2) not null,
  is_recurring boolean default false,
  recurrence_interval_days integer,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 4. Litter Daily Feed Costs - incremental feed tracking per litter per day
create table if not exists public.litter_daily_feed (
  id uuid primary key default gen_random_uuid(),
  litter_id uuid not null references public.litters(id) on delete cascade,
  feed_date date not null default current_date,
  feed_type_id uuid not null references public.feed_types(id),
  quantity_kg decimal(10,3) not null,
  cost_per_kg decimal(10,2) not null,
  total_cost decimal(12,2) generated always as (quantity_kg * cost_per_kg) stored,
  piglet_count integer,
  avg_per_piglet_kg decimal(8,3),
  feeding_time text check (feeding_time in ('morning', 'afternoon', 'evening', 'night')),
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(litter_id, feed_date, feed_type_id, feeding_time)
);

-- 5. Employee Wages Table - tracks staff payments
create table if not exists public.employee_wages (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid references public.profiles(id),
  employee_name text not null,
  wage_period_start date not null,
  wage_period_end date not null,
  role text check (role in ('farm_manager', 'attendant', 'veterinarian', 'cleaner', 'security', 'driver', 'other')),
  base_wage decimal(12,2) not null,
  overtime_hours decimal(6,2) default 0,
  overtime_rate decimal(10,2) default 0,
  overtime_pay decimal(12,2) generated always as (overtime_hours * overtime_rate) stored,
  bonuses decimal(12,2) default 0,
  deductions decimal(12,2) default 0,
  total_wage decimal(12,2) not null,
  payment_method text check (payment_method in ('cash', 'bank_transfer', 'mobile_money', 'cheque', 'other')),
  payment_date date,
  is_paid boolean default false,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 6. Water Expenses Table - tracks water consumption costs
create table if not exists public.water_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  billing_period_start date,
  billing_period_end date,
  source text check (source in ('municipal', 'borehole', 'tanker', 'rainwater', 'other')),
  quantity_liters decimal(12,2),
  unit_cost decimal(10,4),
  total_amount decimal(12,2) not null,
  meter_reading_start decimal(12,2),
  meter_reading_end decimal(12,2),
  invoice_number text,
  is_paid boolean default false,
  payment_date date,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 7. Electricity Expenses Table - tracks power consumption costs
create table if not exists public.electricity_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  billing_period_start date,
  billing_period_end date,
  provider text,
  units_consumed decimal(12,2),
  unit_rate decimal(10,4),
  base_charge decimal(10,2) default 0,
  demand_charge decimal(10,2) default 0,
  total_amount decimal(12,2) not null,
  meter_reading_start decimal(12,2),
  meter_reading_end decimal(12,2),
  invoice_number text,
  is_paid boolean default false,
  payment_date date,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 8. Sanitation Expenses Table - tracks cleaning and sanitation liquid costs
create table if not exists public.sanitation_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  item_type text not null check (item_type in ('disinfectant', 'detergent', 'sanitizer', 'deodorizer', 'waste_disposal', 'pest_control', 'cleaning_tools', 'other')),
  item_name text not null,
  brand text,
  quantity decimal(10,2) not null,
  unit text default 'liters',
  unit_cost decimal(10,2) not null,
  total_cost decimal(12,2) generated always as (quantity * unit_cost) stored,
  supplier text,
  invoice_number text,
  expiry_date date,
  is_paid boolean default false,
  payment_date date,
  notes text,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 9. Financial Summary View - aggregates all costs
create or replace view public.financial_costs_summary as
select
  'vet' as cost_category,
  count(*) as record_count,
  sum(amount) as total_amount,
  min(service_date) as earliest_date,
  max(service_date) as latest_date
from public.vet_costs
union all
select
  'vaccine' as cost_category,
  count(*) as record_count,
  sum(total_cost) as total_amount,
  min(vaccine_date) as earliest_date,
  max(vaccine_date) as latest_date
from public.vaccine_costs
union all
select
  'treatment' as cost_category,
  count(*) as record_count,
  sum(total_cost) as total_amount,
  min(treatment_date) as earliest_date,
  max(treatment_date) as latest_date
from public.treatment_costs
union all
select
  'litter_feed' as cost_category,
  count(*) as record_count,
  sum(total_cost) as total_amount,
  min(feed_date) as earliest_date,
  max(feed_date) as latest_date
from public.litter_daily_feed
union all
select
  'employee_wages' as cost_category,
  count(*) as record_count,
  sum(total_wage) as total_amount,
  min(wage_period_start) as earliest_date,
  max(wage_period_end) as latest_date
from public.employee_wages
union all
select
  'water' as cost_category,
  count(*) as record_count,
  sum(total_amount) as total_amount,
  min(expense_date) as earliest_date,
  max(expense_date) as latest_date
from public.water_expenses
union all
select
  'electricity' as cost_category,
  count(*) as record_count,
  sum(total_amount) as total_amount,
  min(expense_date) as earliest_date,
  max(expense_date) as latest_date
from public.electricity_expenses
union all
select
  'sanitation' as cost_category,
  count(*) as record_count,
  sum(total_cost) as total_amount,
  min(expense_date) as earliest_date,
  max(expense_date) as latest_date
from public.sanitation_expenses;

-- 6. Litter Feed Summary View - daily/weekly/monthly aggregations
create or replace view public.litter_feed_summary as
select
  litter_id,
  l.litter_number,
  l.sow_id,
  count(distinct feed_date) as total_feeding_days,
  sum(quantity_kg) as total_feed_kg,
  sum(total_cost) as total_feed_cost,
  avg(quantity_kg) as avg_daily_feed_kg,
  avg(total_cost) as avg_daily_cost,
  min(feed_date) as first_feeding_date,
  max(feed_date) as last_feeding_date
from public.litter_daily_feed ldf
join public.litters l on l.id = ldf.litter_id
group by litter_id, l.litter_number, l.sow_id;

-- 7. Pig Health Costs Summary - per pig
create or replace view public.pig_health_costs_summary as
select
  pig_id,
  p.tag_number,
  p.name as pig_name,
  coalesce(sum(vc.amount), 0) as total_vet_costs,
  coalesce(sum(vac.total_cost), 0) as total_vaccine_costs,
  coalesce(sum(tc.total_cost), 0) as total_treatment_costs,
  coalesce(sum(vc.amount), 0) + coalesce(sum(vac.total_cost), 0) + coalesce(sum(tc.total_cost), 0) as total_health_costs
from public.pigs p
left join public.vet_costs vc on vc.pig_id = p.id
left join public.vaccine_costs vac on vac.pig_id = p.id
left join public.treatment_costs tc on tc.pig_id = p.id
group by pig_id, p.tag_number, p.name;

-- Enable RLS
alter table public.vet_costs enable row level security;
alter table public.vaccine_costs enable row level security;
alter table public.treatment_costs enable row level security;
alter table public.litter_daily_feed enable row level security;
alter table public.employee_wages enable row level security;
alter table public.water_expenses enable row level security;
alter table public.electricity_expenses enable row level security;
alter table public.sanitation_expenses enable row level security;

-- RLS Policies
create policy "vet_costs_all" on public.vet_costs for all to authenticated using (true);
create policy "vaccine_costs_all" on public.vaccine_costs for all to authenticated using (true);
create policy "treatment_costs_all" on public.treatment_costs for all to authenticated using (true);
create policy "litter_daily_feed_all" on public.litter_daily_feed for all to authenticated using (true);
create policy "employee_wages_all" on public.employee_wages for all to authenticated using (true);
create policy "water_expenses_all" on public.water_expenses for all to authenticated using (true);
create policy "electricity_expenses_all" on public.electricity_expenses for all to authenticated using (true);
create policy "sanitation_expenses_all" on public.sanitation_expenses for all to authenticated using (true);

-- Indexes for performance
create index if not exists idx_vet_costs_pig on public.vet_costs(pig_id);
create index if not exists idx_vet_costs_date on public.vet_costs(service_date);
create index if not exists idx_vaccine_costs_pig on public.vaccine_costs(pig_id);
create index if not exists idx_vaccine_costs_date on public.vaccine_costs(vaccine_date);
create index if not exists idx_treatment_costs_pig on public.treatment_costs(pig_id);
create index if not exists idx_treatment_costs_date on public.treatment_costs(treatment_date);
create index if not exists idx_litter_feed_litter on public.litter_daily_feed(litter_id);
create index if not exists idx_litter_feed_date on public.litter_daily_feed(feed_date);
create index if not exists idx_employee_wages_date on public.employee_wages(wage_period_start);
create index if not exists idx_water_expenses_date on public.water_expenses(expense_date);
create index if not exists idx_electricity_expenses_date on public.electricity_expenses(expense_date);
create index if not exists idx_sanitation_expenses_date on public.sanitation_expenses(expense_date);
