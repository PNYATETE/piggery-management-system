-- Task Templates and Automation Schema

-- Task templates table for storing recurring task definitions
create table if not exists public.task_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  task_type text not null,
  template_type text not null, -- 'breeding_cycle', 'health_schedule', 'maintenance', 'custom'
  trigger_event text, -- 'breeding_date', 'farrowing_date', 'weaning_date', 'days_since_event'
  days_offset integer default 0, -- days from trigger event to create task
  priority text default 'medium',
  assign_to_role text, -- 'manager', 'vet', 'attendant', 'owner'
  instructions text,
  is_active boolean default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Task instances generated from templates
create table if not exists public.task_instances (
  id uuid primary key default gen_random_uuid(),
  task_template_id uuid references public.task_templates(id),
  task_id uuid not null references public.tasks(id) on delete cascade,
  pig_id uuid references public.pigs(id),
  litter_id uuid references public.litters(id),
  source_event text, -- the event that triggered this task
  source_event_date date, -- the date of the triggering event
  created_at timestamptz default now()
);

-- Task escalation rules
create table if not exists public.task_escalation_rules (
  id uuid primary key default gen_random_uuid(),
  task_template_id uuid references public.task_templates(id),
  hours_since_due integer not null, -- how many hours after due before escalation
  escalate_to_role text not null, -- 'manager', 'owner'
  escalation_level integer default 1,
  notify_via text default 'in_app', -- 'in_app', 'email', 'sms'
  message_template text, -- template for notification message
  created_by uuid references public.profiles(id),
  created_at timestamptz default now()
);

-- Task notifications sent
create table if not exists public.task_notifications (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id),
  escalation_level integer default 1,
  notification_type text, -- 'due_soon', 'overdue', 'escalation'
  message text,
  read_at timestamptz,
  sent_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Enable RLS for new tables
alter table public.task_templates enable row level security;
alter table public.task_instances enable row level security;
alter table public.task_escalation_rules enable row level security;
alter table public.task_notifications enable row level security;

-- RLS Policies
create policy "task_templates_read" on public.task_templates for select to authenticated using (true);
create policy "task_templates_create" on public.task_templates for insert to authenticated with check (true);
create policy "task_templates_update" on public.task_templates for update to authenticated using (true);

create policy "task_instances_read" on public.task_instances for select to authenticated using (true);
create policy "task_instances_create" on public.task_instances for insert to authenticated with check (true);
create policy "task_instances_update" on public.task_instances for update to authenticated using (true);

create policy "task_escalation_rules_read" on public.task_escalation_rules for select to authenticated using (true);
create policy "task_escalation_rules_create" on public.task_escalation_rules for insert to authenticated with check (true);
create policy "task_escalation_rules_update" on public.task_escalation_rules for update to authenticated using (true);

create policy "task_notifications_read" on public.task_notifications for select to authenticated using (auth.uid() = recipient_id);
create policy "task_notifications_create" on public.task_notifications for insert to authenticated with check (true);
create policy "task_notifications_update" on public.task_notifications for update to authenticated using (auth.uid() = recipient_id);

-- Insert default task templates based on the user's requirements
insert into public.task_templates (name, description, task_type, template_type, trigger_event, days_offset, priority, assign_to_role, instructions) values
  ('Breeding Confirmation', 'Confirm pregnancy via ultrasound', 'health_check', 'breeding_cycle', 'breeding_date', 14, 'high', 'vet', 'Perform pregnancy check via ultrasound'),
  ('Farrowing Watch Setup', 'Prepare farrowing pen and equipment', 'farrowing', 'breeding_cycle', 'expected_farrowing_date', -3, 'high', 'manager', 'Set up heat lamp, water, fresh straw in farrowing pen'),
  ('Farrowing Monitoring', 'Monitor sow during farrowing', 'farrowing', 'breeding_cycle', 'expected_farrowing_date', 0, 'high', 'attendant', 'Monitor closely for contractions and piglet births'),
  ('Piglet Iron Injection', 'Administer iron supplement to piglets', 'health_check', 'breeding_cycle', 'farrowing_date', 3, 'high', 'vet', 'Give 1ml iron dextran IM to each piglet'),
  ('Vaccination - 3 Weeks', 'Administer mycoplasma vaccine', 'vaccination', 'breeding_cycle', 'farrowing_date', 21, 'high', 'vet', 'Administer mycoplasma vaccine to all piglets'),
  ('Vaccination - 8 Weeks', 'Administer PRRS and porcine parvovirus vaccines', 'vaccination', 'breeding_cycle', 'farrowing_date', 56, 'high', 'vet', 'Vaccinate against PRRS and parvovirus'),
  ('Weaning Preparation', 'Prepare pigs for weaning', 'weaning', 'breeding_cycle', 'farrowing_date', 18, 'medium', 'attendant', 'Start reducing sow feed, increase piglet starter feed'),
  ('Weaning', 'Wean piglets from sow', 'weaning', 'breeding_cycle', 'farrowing_date', 21, 'high', 'manager', 'Separate piglets from sow, move to nursery'),
  ('Post-Weaning Health Check', 'Assess piglets after weaning', 'health_check', 'breeding_cycle', 'farrowing_date', 24, 'high', 'vet', 'Check for signs of stress or illness post-weaning'),
  ('Sow Recovery Check', 'Monitor sow post-farrowing', 'health_check', 'breeding_cycle', 'farrowing_date', 7, 'high', 'vet', 'Check for fever, mastitis, or metritis'),
  ('Sow Re-breeding', 'Check sow for next breeding', 'breeding', 'breeding_cycle', 'farrowing_date', 28, 'medium', 'manager', 'Assess sow body condition and readiness for breeding')
on conflict do nothing;
