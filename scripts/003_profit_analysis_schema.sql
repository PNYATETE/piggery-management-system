-- ============================================
-- PROFIT PRECISION UPGRADE - PROFIT ANALYSIS TABLES
-- Extends existing system with profit tracking per sow
-- Does NOT modify or duplicate existing tables
-- ============================================

-- ============================================
-- 1. SOW COST ALLOCATION TABLE
-- Maps breeding costs (AI, boar service, etc.) to sows
-- ============================================
create table if not exists public.sow_breeding_costs (
  id uuid primary key default gen_random_uuid(),
  sow_id uuid not null references public.pigs(id) on delete cascade,
  breeding_record_id uuid references public.breeding_records(id),
  cost_type text not null check (cost_type in ('artificial_insemination', 'boar_service', 'breeding_supplies', 'other')),
  amount decimal(10,2) not null,
  cost_date date not null default current_date,
  description text,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- 2. SOW PARITY TRACKING TABLE
-- Tracks each parity (pregnancy cycle) for a sow
-- Used to allocate feed costs per parity
-- ============================================
create table if not exists public.sow_parities (
  id uuid primary key default gen_random_uuid(),
  sow_id uuid not null references public.pigs(id) on delete cascade,
  parity_number integer not null,
  breeding_record_id uuid references public.breeding_records(id),
  litter_id uuid references public.litters(id),
  start_date date not null,
  expected_farrowing_date date,
  farrowing_date date,
  weaning_date date,
  end_date date,
  status text default 'active' check (status in ('active', 'completed', 'aborted', 'lost')),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(sow_id, parity_number)
);

-- ============================================
-- 3. FEED COST ALLOCATION TABLE
-- Tracks feed consumption with cost allocation to sow/parity
-- Links feeding records to sows and their parities
-- ============================================
create table if not exists public.sow_feed_costs (
  id uuid primary key default gen_random_uuid(),
  feeding_record_id uuid not null references public.feeding_records(id) on delete cascade,
  sow_id uuid not null references public.pigs(id) on delete cascade,
  sow_parity_id uuid references public.sow_parities(id),
  feed_type_id uuid not null references public.feed_types(id),
  quantity_kg decimal(8,2) not null,
  cost_per_kg decimal(10,2) not null,
  total_cost decimal(12,2) generated always as (quantity_kg * cost_per_kg) stored,
  allocation_type text default 'direct' check (allocation_type in ('direct', 'shared')),
  feeding_date date not null,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now()
);

-- ============================================
-- 4. HEALTH COST ALLOCATION TABLE
-- Tracks health costs (medications, treatments) per sow
-- ============================================
create table if not exists public.sow_health_costs (
  id uuid primary key default gen_random_uuid(),
  health_record_id uuid not null references public.health_records(id) on delete cascade,
  sow_id uuid not null references public.pigs(id) on delete cascade,
  sow_parity_id uuid references public.sow_parities(id),
  medication_id uuid references public.medications(id),
  amount decimal(10,2) not null,
  treatment_date date not null default current_date,
  cost_category text check (cost_category in ('medication', 'treatment', 'vaccine', 'diagnosis', 'other')),
  description text,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now()
);

-- ============================================
-- 5. OFFSPRING REVENUE TABLE
-- Tracks revenue from selling piglets/offspring from a sow
-- ============================================
create table if not exists public.offspring_sales (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  piglet_id uuid not null references public.pigs(id),
  sow_id uuid not null references public.pigs(id),
  litter_id uuid references public.litters(id),
  sale_date date not null,
  weight_at_sale decimal(6,2),
  price_per_kg decimal(10,2),
  total_price decimal(12,2) not null,
  buyer_name text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================
-- 6. SOW RETIREMENT/CULLING REVENUE TABLE
-- Tracks revenue from selling the sow itself
-- ============================================
create table if not exists public.sow_culling_sales (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales(id) on delete cascade,
  sow_id uuid not null references public.pigs(id) on delete cascade,
  culling_date date not null,
  culling_reason text check (culling_reason in ('age', 'fertility', 'health', 'injury', 'other')),
  final_weight_kg decimal(6,2),
  price_per_kg decimal(10,2),
  total_price decimal(12,2) not null,
  buyer_name text,
  notes text,
  created_at timestamptz default now()
);

-- ============================================
-- 7. MISCELLANEOUS COSTS TABLE
-- Tracks other costs (labor, supplies, etc.) per sow
-- ============================================
create table if not exists public.sow_misc_costs (
  id uuid primary key default gen_random_uuid(),
  sow_id uuid not null references public.pigs(id) on delete cascade,
  sow_parity_id uuid references public.sow_parities(id),
  cost_type text not null check (cost_type in ('labor', 'supplies', 'utilities', 'maintenance', 'other')),
  amount decimal(10,2) not null,
  cost_date date not null default current_date,
  allocation_method text default 'per_sow' check (allocation_method in ('per_sow', 'per_parity', 'shared')),
  description text,
  recorded_by uuid references public.profiles(id),
  notes text,
  created_at timestamptz default now()
);

-- ============================================
-- 8. SOW PROFIT SUMMARY VIEW
-- Aggregates all costs and revenues per sow
-- ============================================
create or replace view public.sow_profit_summary as
select
  p.id as sow_id,
  p.tag_number,
  p.name,
  b.name as breed_name,
  p.birth_date,
  p.acquisition_date,
  p.status,
  
  -- Revenue calculations
  coalesce(sum(case when os.total_price is not null then os.total_price else 0 end), 0) as total_offspring_revenue,
  coalesce(scs.total_price, 0) as sow_sale_revenue,
  coalesce(sum(case when os.total_price is not null then os.total_price else 0 end), 0) + coalesce(scs.total_price, 0) as total_revenue,
  
  -- Cost calculations
  coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) as breeding_costs,
  coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) as feed_costs,
  coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) as health_costs,
  coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0) as misc_costs,
  coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) +
  coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) +
  coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) +
  coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0) as total_costs,
  
  -- Profit calculation
  (coalesce(sum(case when os.total_price is not null then os.total_price else 0 end), 0) + coalesce(scs.total_price, 0)) -
  (coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) +
   coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) +
   coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) +
   coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0)) as total_profit,
   
  -- ROI calculation
  case
    when (coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) +
          coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) +
          coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) +
          coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0)) > 0
    then ((((coalesce(sum(case when os.total_price is not null then os.total_price else 0 end), 0) + coalesce(scs.total_price, 0)) -
           (coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) +
            coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) +
            coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) +
            coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0))) /
          (coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) +
           coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) +
           coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) +
           coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0))) * 100)
    else null
  end as roi_percentage,
  
  -- Count metrics
  count(distinct l.id) as total_litters,
  count(distinct sp.id) as total_parities,
  
  p.created_at
  
from public.pigs p
left join public.breeds b on p.breed_id = b.id
left join public.litters l on p.id = l.sow_id
left join public.sow_parities sp on p.id = sp.sow_id
left join public.offspring_sales os on p.id = os.sow_id
left join public.sow_culling_sales scs on p.id = scs.sow_id
left join public.sow_breeding_costs sbc on p.id = sbc.sow_id
left join public.sow_feed_costs sfc on p.id = sfc.sow_id
left join public.sow_health_costs shc on p.id = shc.sow_id
left join public.sow_misc_costs smc on p.id = smc.sow_id

where p.pig_class = 'sow'

group by p.id, p.tag_number, p.name, b.name, p.birth_date, p.acquisition_date, p.status, p.created_at, scs.total_price;

-- ============================================
-- 9. SOW PARITY PROFIT VIEW
-- Aggregates profit by sow and parity cycle
-- ============================================
create or replace view public.sow_parity_profit as
select
  sp.id as sow_parity_id,
  sp.sow_id,
  p.tag_number,
  sp.parity_number,
  sp.start_date,
  sp.farrowing_date,
  sp.weaning_date,
  sp.end_date,
  sp.status,
  
  -- Revenue
  coalesce(sum(case when os.total_price is not null then os.total_price else 0 end), 0) as offspring_revenue,
  
  -- Costs
  coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) as breeding_costs,
  coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) as feed_costs,
  coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) as health_costs,
  coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0) as misc_costs,
  
  -- Total calculations
  coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) +
  coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) +
  coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) +
  coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0) as total_costs,
  
  coalesce(sum(case when os.total_price is not null then os.total_price else 0 end), 0) -
  (coalesce(sum(case when sbc.amount is not null then sbc.amount else 0 end), 0) +
   coalesce(sum(case when sfc.total_cost is not null then sfc.total_cost else 0 end), 0) +
   coalesce(sum(case when shc.amount is not null then shc.amount else 0 end), 0) +
   coalesce(sum(case when smc.amount is not null then smc.amount else 0 end), 0)) as net_profit,
   
  -- Litter info
  l.litter_number,
  l.born_alive,
  l.weaned_count
  
from public.sow_parities sp
join public.pigs p on sp.sow_id = p.id
left join public.litters l on sp.litter_id = l.id
left join public.offspring_sales os on sp.litter_id = os.litter_id
left join public.sow_breeding_costs sbc on sp.sow_id = sbc.sow_id and sbc.breeding_record_id = (
  select id from public.breeding_records where sow_id = sp.sow_id and id = (
    select breeding_record_id from public.sow_parities sp2 where sp2.id = sp.id
  )
)
left join public.sow_feed_costs sfc on sp.id = sfc.sow_parity_id
left join public.sow_health_costs shc on sp.id = shc.sow_parity_id
left join public.sow_misc_costs smc on sp.id = smc.sow_parity_id

group by sp.id, sp.sow_id, p.tag_number, sp.parity_number, sp.start_date, sp.farrowing_date, sp.weaning_date, sp.end_date, sp.status, l.litter_number, l.born_alive, l.weaned_count;

-- ============================================
-- 10. ENABLE ROW LEVEL SECURITY
-- ============================================
alter table public.sow_breeding_costs enable row level security;
alter table public.sow_parities enable row level security;
alter table public.sow_feed_costs enable row level security;
alter table public.sow_health_costs enable row level security;
alter table public.offspring_sales enable row level security;
alter table public.sow_culling_sales enable row level security;
alter table public.sow_misc_costs enable row level security;

-- ============================================
-- 11. ROW LEVEL SECURITY POLICIES
-- ============================================
create policy "Read sow_breeding_costs" on public.sow_breeding_costs for select to authenticated using (true);
create policy "Manage sow_breeding_costs" on public.sow_breeding_costs for all to authenticated using (true);

create policy "Read sow_parities" on public.sow_parities for select to authenticated using (true);
create policy "Manage sow_parities" on public.sow_parities for all to authenticated using (true);

create policy "Read sow_feed_costs" on public.sow_feed_costs for select to authenticated using (true);
create policy "Manage sow_feed_costs" on public.sow_feed_costs for all to authenticated using (true);

create policy "Read sow_health_costs" on public.sow_health_costs for select to authenticated using (true);
create policy "Manage sow_health_costs" on public.sow_health_costs for all to authenticated using (true);

create policy "Read offspring_sales" on public.offspring_sales for select to authenticated using (true);
create policy "Manage offspring_sales" on public.offspring_sales for all to authenticated using (true);

create policy "Read sow_culling_sales" on public.sow_culling_sales for select to authenticated using (true);
create policy "Manage sow_culling_sales" on public.sow_culling_sales for all to authenticated using (true);

create policy "Read sow_misc_costs" on public.sow_misc_costs for select to authenticated using (true);
create policy "Manage sow_misc_costs" on public.sow_misc_costs for all to authenticated using (true);

-- ============================================
-- 12. INDEXES FOR PERFORMANCE
-- ============================================
create index if not exists idx_sow_breeding_costs_sow_id on public.sow_breeding_costs(sow_id);
create index if not exists idx_sow_parities_sow_id on public.sow_parities(sow_id);
create index if not exists idx_sow_feed_costs_sow_id on public.sow_feed_costs(sow_id);
create index if not exists idx_sow_health_costs_sow_id on public.sow_health_costs(sow_id);
create index if not exists idx_offspring_sales_sow_id on public.offspring_sales(sow_id);
create index if not exists idx_sow_culling_sales_sow_id on public.sow_culling_sales(sow_id);
create index if not exists idx_sow_misc_costs_sow_id on public.sow_misc_costs(sow_id);

-- ============================================
-- END OF PROFIT PRECISION UPGRADE SCHEMA
-- ============================================
