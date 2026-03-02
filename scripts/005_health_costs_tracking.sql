-- Veterinary & Health Costs Tracking
-- Tracks all vet services and medications costs that can be allocated to sows, parities, or piglet groups

create table if not exists public.health_costs (
  id uuid primary key default gen_random_uuid(),
  cost_date date not null default current_date,
  
  -- Optional allocation to specific entities
  sow_id uuid references public.pigs(id) on delete set null,
  parity_number integer,
  litter_id uuid references public.litters(id) on delete set null,
  pig_id uuid references public.pigs(id) on delete set null,
  
  -- Cost details
  service_type text not null, -- 'medication', 'vaccination', 'checkup', 'treatment', 'other'
  medication_id uuid references public.medications(id) on delete set null,
  service_description text,
  
  -- Quantity and pricing
  quantity decimal(10,2) default 1,
  unit text, -- 'dose', 'bottle', 'service', 'kg', 'ml', etc
  unit_cost decimal(10,2) not null,
  total_cost decimal(12,2) not null,
  
  -- Additional info
  veterinarian_name text,
  notes text,
  recorded_by uuid references public.profiles(id),
  
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  
  -- Constraint: must have at least one allocation
  constraint health_cost_allocation check (
    sow_id is not null or 
    pig_id is not null or 
    litter_id is not null
  )
);

-- Index for quick lookups
create index if not exists idx_health_costs_sow_id on public.health_costs(sow_id);
create index if not exists idx_health_costs_litter_id on public.health_costs(litter_id);
create index if not exists idx_health_costs_pig_id on public.health_costs(pig_id);
create index if not exists idx_health_costs_cost_date on public.health_costs(cost_date);
create index if not exists idx_health_costs_service_type on public.health_costs(service_type);

-- Enable RLS
alter table public.health_costs enable row level security;

-- RLS Policy: Allow all authenticated users to read and write
create policy "Enable read health costs for authenticated users"
on public.health_costs for select
using (auth.role() = 'authenticated');

create policy "Enable insert health costs for authenticated users"
on public.health_costs for insert
with check (auth.role() = 'authenticated');

create policy "Enable update health costs for authenticated users"
on public.health_costs for update
using (auth.role() = 'authenticated')
with check (auth.role() = 'authenticated');

create policy "Enable delete health costs for authenticated users"
on public.health_costs for delete
using (auth.role() = 'authenticated');

-- VIEW: Health costs per sow (allocated and calculated)
create or replace view public.sow_health_costs_view as
select
  hc.sow_id,
  hc.parity_number,
  hc.service_type,
  count(*) as service_count,
  sum(hc.total_cost) as total_spent,
  min(hc.cost_date) as first_service_date,
  max(hc.cost_date) as last_service_date,
  array_agg(distinct hc.service_type) as service_types
from public.health_costs hc
where hc.sow_id is not null
group by hc.sow_id, hc.parity_number, hc.service_type;

-- VIEW: Lifetime health costs per sow
create or replace view public.sow_lifetime_health_costs_view as
select
  hc.sow_id,
  count(*) as total_treatments,
  sum(hc.total_cost) as lifetime_health_cost,
  avg(hc.total_cost) as avg_treatment_cost,
  min(hc.cost_date) as first_treatment_date,
  max(hc.cost_date) as last_treatment_date,
  json_object_agg(hc.service_type, hc.total_cost) as costs_by_service
from public.health_costs hc
where hc.sow_id is not null
group by hc.sow_id;

-- VIEW: Litter/piglet group health costs
create or replace view public.litter_health_costs_view as
select
  hc.litter_id,
  hc.sow_id,
  count(*) as treatment_count,
  sum(hc.total_cost) as total_litter_health_cost,
  min(hc.cost_date) as first_treatment_date,
  max(hc.cost_date) as last_treatment_date,
  array_agg(distinct hc.service_type) as service_types
from public.health_costs hc
where hc.litter_id is not null
group by hc.litter_id, hc.sow_id;

-- VIEW: Parity-level health costs summary
create or replace view public.parity_health_costs_view as
select
  sp.sow_id,
  sp.parity_number,
  count(hc.id) as treatment_count,
  sum(hc.total_cost) as total_parity_health_cost,
  min(hc.cost_date) as first_treatment_date,
  max(hc.cost_date) as last_treatment_date
from public.sow_parities sp
left join public.health_costs hc 
  on hc.sow_id = sp.sow_id 
  and hc.parity_number = sp.parity_number
group by sp.sow_id, sp.parity_number;
