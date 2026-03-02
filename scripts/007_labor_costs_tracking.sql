-- Labor Costs Tracking
-- Allocates labor costs across sows, parities, or farm-wide

-- Main labor costs table
CREATE TABLE IF NOT EXISTS public.labor_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL,
  labor_category TEXT NOT NULL CHECK (labor_category IN ('feeding', 'cleaning', 'farrowing', 'piglet_care', 'breeding', 'health_management', 'record_keeping', 'other')),
  allocation_method TEXT NOT NULL CHECK (allocation_method IN ('per_sow', 'per_parity', 'farm_wide')),
  sow_id UUID REFERENCES public.pigs(id) ON DELETE CASCADE,
  sow_parity_id UUID REFERENCES public.sow_parities(id) ON DELETE SET NULL,
  litter_id UUID REFERENCES public.litters(id) ON DELETE SET NULL,
  work_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hours DECIMAL(8, 2),
  hourly_rate DECIMAL(10, 2),
  fixed_cost DECIMAL(10, 2),
  total_cost DECIMAL(12, 2) NOT NULL,
  staff_member_id UUID REFERENCES public.profiles(id),
  description TEXT,
  notes TEXT,
  recorded_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT valid_hours CHECK (hours IS NULL OR hours > 0),
  CONSTRAINT valid_costs CHECK ((hours IS NOT NULL AND hourly_rate IS NOT NULL) OR fixed_cost IS NOT NULL)
);

-- Labor rate standards table
CREATE TABLE IF NOT EXISTS public.labor_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL,
  labor_category TEXT NOT NULL CHECK (labor_category IN ('feeding', 'cleaning', 'farrowing', 'piglet_care', 'breeding', 'health_management', 'record_keeping', 'other')),
  hourly_rate DECIMAL(10, 2) NOT NULL,
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Labor costs by category view
CREATE OR REPLACE VIEW public.labor_costs_by_category AS
SELECT
  farm_id,
  labor_category,
  DATE_TRUNC('month', work_date)::DATE as month,
  COUNT(*) as entry_count,
  SUM(hours) as total_hours,
  AVG(hourly_rate) as avg_hourly_rate,
  SUM(total_cost) as total_labor_cost
FROM public.labor_costs
GROUP BY farm_id, labor_category, DATE_TRUNC('month', work_date);

-- Labor allocation by sow view
CREATE OR REPLACE VIEW public.sow_labor_allocation AS
SELECT
  sow_id,
  sow_parity_id,
  labor_category,
  allocation_method,
  SUM(total_cost) as labor_cost,
  SUM(hours) as total_hours,
  COUNT(*) as labor_entries
FROM public.labor_costs
WHERE allocation_method IN ('per_sow', 'per_parity')
GROUP BY sow_id, sow_parity_id, labor_category, allocation_method;

-- Farm-wide labor allocation by period
CREATE OR REPLACE VIEW public.farm_labor_costs_allocation AS
SELECT
  farm_id,
  DATE_TRUNC('month', work_date)::DATE as period,
  COUNT(DISTINCT sow_id) as sows_benefiting,
  SUM(total_cost) as total_farm_labor_cost,
  SUM(total_cost) / NULLIF(COUNT(DISTINCT sow_id), 0) as avg_cost_per_sow
FROM public.labor_costs
WHERE allocation_method = 'farm_wide'
GROUP BY farm_id, DATE_TRUNC('month', work_date);

-- Enable RLS
ALTER TABLE public.labor_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.labor_rates ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Read labor_costs" ON public.labor_costs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Manage labor_costs" ON public.labor_costs FOR ALL TO authenticated USING (true);
CREATE POLICY "Read labor_rates" ON public.labor_rates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Manage labor_rates" ON public.labor_rates FOR ALL TO authenticated USING (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_labor_costs_farm_id ON public.labor_costs(farm_id);
CREATE INDEX IF NOT EXISTS idx_labor_costs_sow_id ON public.labor_costs(sow_id);
CREATE INDEX IF NOT EXISTS idx_labor_costs_category ON public.labor_costs(labor_category);
CREATE INDEX IF NOT EXISTS idx_labor_costs_allocation ON public.labor_costs(allocation_method);
CREATE INDEX IF NOT EXISTS idx_labor_costs_work_date ON public.labor_costs(work_date);
