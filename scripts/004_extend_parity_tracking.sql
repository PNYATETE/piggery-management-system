-- ============================================
-- UPDATE: EXTEND SOW PARITY TRACKING
-- Adds piglet metrics and auto-calculated views
-- ============================================

-- ============================================
-- 1. ALTER SOW_PARITIES TABLE TO ADD PIGLET METRICS
-- ============================================
alter table if exists public.sow_parities add column if not exists piglets_born_alive integer default 0;
alter table if exists public.sow_parities add column if not exists stillbirths integer default 0;
alter table if exists public.sow_parities add column if not exists piglet_deaths_pre_weaning integer default 0;

-- ============================================
-- 2. CREATE VIEW: SOW PARITY METRICS
-- Auto-calculates total piglets, survival rate per parity
-- ============================================
create or replace view public.sow_parity_metrics as
select
  sp.id as sow_parity_id,
  sp.sow_id,
  p.tag_number,
  sp.parity_number,
  sp.start_date,
  sp.farrowing_date,
  sp.weaning_date,
  sp.status,
  
  -- Piglet counts
  sp.piglets_born_alive,
  sp.stillbirths,
  sp.piglet_deaths_pre_weaning,
  
  -- Auto-calculated metrics
  (sp.piglets_born_alive + sp.stillbirths) as total_piglets_born,
  (sp.piglets_born_alive - sp.piglet_deaths_pre_weaning) as piglets_weaned,
  
  -- Survival rate calculations
  case
    when sp.piglets_born_alive > 0
    then round((cast(sp.piglets_born_alive - sp.piglet_deaths_pre_weaning as decimal) / sp.piglets_born_alive * 100)::numeric, 2)
    else null
  end as piglet_survival_rate_percent,
  
  case
    when (sp.piglets_born_alive + sp.stillbirths) > 0
    then round((cast(sp.piglets_born_alive as decimal) / (sp.piglets_born_alive + sp.stillbirths) * 100)::numeric, 2)
    else null
  end as farrowing_success_rate_percent,
  
  -- Litter info
  l.litter_number,
  l.litter_weight_kg,
  
  p.created_at
  
from public.sow_parities sp
join public.pigs p on sp.sow_id = p.id
left join public.litters l on sp.litter_id = l.id

order by sp.sow_id, sp.parity_number desc;

-- ============================================
-- 3. CREATE VIEW: SOW LIFETIME PIGLET STATS
-- Total piglets per sow, average per parity
-- ============================================
create or replace view public.sow_lifetime_piglet_stats as
select
  p.id as sow_id,
  p.tag_number,
  p.name,
  b.name as breed_name,
  p.birth_date,
  
  -- Total counts across all parities
  count(distinct sp.id) as total_parities,
  coalesce(sum(sp.piglets_born_alive), 0) as total_piglets_born_alive,
  coalesce(sum(sp.stillbirths), 0) as total_stillbirths,
  coalesce(sum(sp.piglet_deaths_pre_weaning), 0) as total_piglet_deaths,
  coalesce(sum(sp.piglets_born_alive + sp.stillbirths), 0) as total_piglets_born,
  coalesce(sum(sp.piglets_born_alive - sp.piglet_deaths_pre_weaning), 0) as total_piglets_weaned,
  
  -- Average calculations per parity
  case
    when count(distinct sp.id) > 0
    then round(cast(coalesce(sum(sp.piglets_born_alive), 0) as decimal) / count(distinct sp.id), 2)
    else 0
  end as avg_piglets_per_parity,
  
  case
    when count(distinct sp.id) > 0
    then round(cast(coalesce(sum(sp.piglets_born_alive - sp.piglet_deaths_pre_weaning), 0) as decimal) / count(distinct sp.id), 2)
    else 0
  end as avg_piglets_weaned_per_parity,
  
  -- Overall survival rate
  case
    when coalesce(sum(sp.piglets_born_alive), 0) > 0
    then round((cast(coalesce(sum(sp.piglets_born_alive - sp.piglet_deaths_pre_weaning), 0) as decimal) / coalesce(sum(sp.piglets_born_alive), 0) * 100)::numeric, 2)
    else null
  end as overall_survival_rate_percent,
  
  p.status,
  p.created_at
  
from public.pigs p
left join public.breeds b on p.breed_id = b.id
left join public.sow_parities sp on p.id = sp.sow_id

where p.pig_class = 'sow'

group by p.id, p.tag_number, p.name, b.name, p.birth_date, p.status, p.created_at;

-- ============================================
-- 4. CREATE VIEW: PARITY PERFORMANCE RANKING
-- Ranks parities by productivity metrics
-- ============================================
create or replace view public.sow_parity_performance_ranking as
select
  sp.id as sow_parity_id,
  sp.sow_id,
  p.tag_number,
  sp.parity_number,
  sp.farrowing_date,
  
  sp.piglets_born_alive,
  (sp.piglets_born_alive - sp.piglet_deaths_pre_weaning) as piglets_weaned,
  
  case
    when sp.piglets_born_alive > 0
    then round((cast(sp.piglets_born_alive - sp.piglet_deaths_pre_weaning as decimal) / sp.piglets_born_alive * 100)::numeric, 2)
    else null
  end as survival_rate_percent,
  
  -- Rank parities by piglets born (within each sow)
  rank() over (partition by sp.sow_id order by sp.piglets_born_alive desc) as parity_rank_by_born,
  
  -- Rank parities by piglets weaned (within each sow)
  rank() over (partition by sp.sow_id order by (sp.piglets_born_alive - sp.piglet_deaths_pre_weaning) desc) as parity_rank_by_weaned
  
from public.sow_parities sp
join public.pigs p on sp.sow_id = p.id

where sp.status in ('completed', 'active')
order by sp.sow_id, sp.parity_number desc;

-- ============================================
-- END OF PARITY TRACKING EXTENSION
-- ============================================
