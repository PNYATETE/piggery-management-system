-- Feed Schedule Reference Table
-- Based on standard pig feeding schedule by age

-- Create feed schedule reference table
CREATE TABLE IF NOT EXISTS public.feed_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  age_weeks INT NOT NULL,
  age_days INT NOT NULL,
  feed_level_kg DECIMAL(4,2) NOT NULL,
  feed_am TEXT NOT NULL CHECK (feed_am IN ('super_creep', 'starter', 'grower', 'finisher')),
  feed_mid TEXT CHECK (feed_mid IN ('super_creep', 'starter', 'grower', 'finisher', NULL)),
  feed_pm TEXT NOT NULL CHECK (feed_pm IN ('super_creep', 'starter', 'grower', 'finisher')),
  is_ad_lib BOOLEAN DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(age_weeks)
);

-- Insert the standard feeding schedule
INSERT INTO public.feed_schedule (age_weeks, age_days, feed_level_kg, feed_am, feed_mid, feed_pm, is_ad_lib, notes) VALUES
  (2, 16, 0.3, 'super_creep', NULL, 'super_creep', TRUE, 'Creep feeding starts - AD LIB. Use small quantities to ensure freshness.'),
  (4, 28, 0.5, 'super_creep', NULL, 'super_creep', TRUE, 'AD LIB feeding continues'),
  (5, 35, 0.6, 'super_creep', NULL, 'super_creep', TRUE, 'AD LIB feeding continues'),
  (6, 42, 0.7, 'super_creep', 'super_creep', 'super_creep', FALSE, 'Transition to measured feeding'),
  (7, 49, 0.8, 'super_creep', 'starter', 'super_creep', FALSE, 'Begin starter feed introduction at midday'),
  (8, 56, 0.9, 'starter', 'super_creep', 'starter', FALSE, 'Transitioning to starter feed'),
  (9, 63, 1.0, 'starter', 'starter', 'starter', FALSE, 'Full starter feed'),
  (10, 70, 1.2, 'starter', 'starter', 'starter', FALSE, 'Increased feed level'),
  (11, 77, 1.3, 'starter', 'grower', 'starter', FALSE, 'Begin grower feed introduction at midday'),
  (12, 84, 1.5, 'grower', 'starter', 'grower', FALSE, 'Transitioning to grower feed'),
  (13, 91, 1.7, 'grower', 'grower', 'grower', FALSE, 'Full grower feed'),
  (14, 98, 1.9, 'grower', 'grower', 'grower', FALSE, 'Increased feed level'),
  (15, 105, 2.1, 'grower', 'grower', 'grower', FALSE, 'Increased feed level'),
  (16, 112, 2.3, 'grower', 'grower', 'grower', FALSE, 'Increased feed level'),
  (17, 119, 2.5, 'grower', 'grower', 'grower', FALSE, 'Increased feed level'),
  (18, 126, 2.7, 'grower', 'finisher', 'grower', FALSE, 'Begin finisher feed introduction at midday'),
  (19, 133, 2.8, 'finisher', 'grower', 'finisher', FALSE, 'Transitioning to finisher feed'),
  (20, 140, 2.9, 'finisher', 'grower', 'finisher', FALSE, 'Transitioning to finisher feed'),
  (21, 147, 2.9, 'finisher', 'grower', 'finisher', FALSE, 'Transitioning to finisher feed'),
  (22, 154, 2.9, 'finisher', 'finisher', 'finisher', FALSE, 'Full finisher feed'),
  (23, 161, 3.0, 'finisher', 'finisher', 'finisher', FALSE, 'Market weight - maintain 3kg/day')
ON CONFLICT (age_weeks) DO NOTHING;

-- Feed types with prices (to be updated by farm owner)
CREATE TABLE IF NOT EXISTS public.feed_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  feed_name TEXT NOT NULL UNIQUE CHECK (feed_name IN ('super_creep', 'starter', 'grower', 'finisher')),
  display_name TEXT NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  updated_by UUID REFERENCES public.profiles(id)
);

-- Insert default feed types
INSERT INTO public.feed_types (feed_name, display_name, price_per_kg, description) VALUES
  ('super_creep', 'Super Creep', 85.00, 'High-protein feed for piglets 16-56 days old'),
  ('starter', 'Starter', 65.00, 'Starter feed for pigs 8-12 weeks old'),
  ('grower', 'Grower', 55.00, 'Grower feed for pigs 12-18 weeks old'),
  ('finisher', 'Finisher', 48.00, 'Finisher feed for pigs 18+ weeks old')
ON CONFLICT (feed_name) DO NOTHING;

-- View: Calculate daily feed cost per pig based on age
CREATE OR REPLACE VIEW public.pig_daily_feed_cost AS
SELECT
  fs.age_weeks,
  fs.age_days,
  fs.feed_level_kg,
  fs.feed_am,
  fs.feed_mid,
  fs.feed_pm,
  fs.is_ad_lib,
  ft_am.price_per_kg as am_price,
  ft_mid.price_per_kg as mid_price,
  ft_pm.price_per_kg as pm_price,
  -- Calculate daily cost (split feed_level across 3 meals if mid exists, else 2)
  CASE 
    WHEN fs.feed_mid IS NOT NULL THEN
      (fs.feed_level_kg / 3) * ft_am.price_per_kg +
      (fs.feed_level_kg / 3) * COALESCE(ft_mid.price_per_kg, 0) +
      (fs.feed_level_kg / 3) * ft_pm.price_per_kg
    ELSE
      (fs.feed_level_kg / 2) * ft_am.price_per_kg +
      (fs.feed_level_kg / 2) * ft_pm.price_per_kg
  END as daily_cost_per_pig
FROM public.feed_schedule fs
LEFT JOIN public.feed_types ft_am ON fs.feed_am = ft_am.feed_name
LEFT JOIN public.feed_types ft_mid ON fs.feed_mid = ft_mid.feed_name
LEFT JOIN public.feed_types ft_pm ON fs.feed_pm = ft_pm.feed_name
ORDER BY fs.age_weeks;

-- View: Litter feed cost calculator based on litter birth date
CREATE OR REPLACE VIEW public.litter_feed_requirements AS
SELECT
  l.id as litter_id,
  l.litter_code,
  l.birth_date,
  l.piglet_count,
  EXTRACT(DAY FROM (CURRENT_DATE - l.birth_date))::INT as age_days,
  (EXTRACT(DAY FROM (CURRENT_DATE - l.birth_date)) / 7)::INT as age_weeks,
  fs.feed_level_kg,
  fs.feed_am,
  fs.feed_mid,
  fs.feed_pm,
  fs.is_ad_lib,
  pfc.daily_cost_per_pig,
  (pfc.daily_cost_per_pig * l.piglet_count) as daily_litter_cost,
  (fs.feed_level_kg * l.piglet_count) as daily_feed_kg_required
FROM public.litters l
LEFT JOIN public.feed_schedule fs ON 
  (EXTRACT(DAY FROM (CURRENT_DATE - l.birth_date)) / 7)::INT = fs.age_weeks
LEFT JOIN public.pig_daily_feed_cost pfc ON fs.age_weeks = pfc.age_weeks
WHERE l.status = 'active';

-- Enable RLS
ALTER TABLE public.feed_schedule ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feed_types ENABLE ROW LEVEL SECURITY;

-- RLS Policies - everyone can read, only authenticated can modify
CREATE POLICY "feed_schedule_read" ON public.feed_schedule FOR SELECT TO authenticated USING (true);
CREATE POLICY "feed_types_read" ON public.feed_types FOR SELECT TO authenticated USING (true);
CREATE POLICY "feed_types_modify" ON public.feed_types FOR ALL TO authenticated USING (true);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_feed_schedule_weeks ON public.feed_schedule(age_weeks);
CREATE INDEX IF NOT EXISTS idx_feed_schedule_days ON public.feed_schedule(age_days);
