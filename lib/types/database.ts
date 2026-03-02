export type UserRole = "owner" | "manager" | "attendant" | "veterinarian";

export type PigClass =
  | "sow"
  | "boar"
  | "piglet"
  | "grower"
  | "finisher"
  | "gilt";

export type PigStatus =
  | "active"
  | "sold"
  | "deceased"
  | "culled"
  | "transferred";

export type PenType =
  | "farrowing"
  | "nursery"
  | "growing"
  | "finishing"
  | "breeding"
  | "quarantine";

export type TaskType =
  | "heat_check"
  | "breeding"
  | "pregnancy_check"
  | "farrowing_prep"
  | "farrowing"
  | "tooth_clipping"
  | "tail_docking"
  | "iron_injection"
  | "castration"
  | "weaning"
  | "vaccination"
  | "deworming"
  | "feeding"
  | "medication"
  | "weight_check"
  | "pen_cleaning"
  | "health_check"
  | "custom";

export type TaskStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "overdue";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type BreedingResult = "pending" | "pregnant" | "not_pregnant" | "aborted";

export type LitterStatus = "expected" | "active" | "weaned" | "completed";

export type HealthRecordType =
  | "diagnosis"
  | "treatment"
  | "vaccination"
  | "deworming"
  | "injury"
  | "observation";

export type MedicationType =
  | "antibiotic"
  | "vaccine"
  | "dewormer"
  | "supplement"
  | "other";

export type SaleType = "slaughter" | "breeding_stock" | "live_sale";

export type PaymentStatus = "pending" | "partial" | "paid";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Pen {
  id: string;
  name: string;
  pen_type: PenType;
  capacity: number;
  current_count: number;
  location: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Breed {
  id: string;
  name: string;
  description: string | null;
  average_litter_size: number;
  gestation_days: number;
  created_at: string;
}

export interface Pig {
  id: string;
  tag_number: string;
  name: string | null;
  pig_class: PigClass;
  sex: "male" | "female";
  breed_id: string | null;
  pen_id: string | null;
  birth_date: string | null;
  acquisition_date: string;
  acquisition_type: "born" | "purchased" | null;
  purchase_price: number | null;
  weight_kg: number | null;
  status: PigStatus;
  mother_id: string | null;
  father_id: string | null;
  notes: string | null;
  photo_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  breed?: Breed;
  pen?: Pen;
  mother?: Pig;
  father?: Pig;
}

export interface Litter {
  id: string;
  litter_number: string;
  sow_id: string;
  boar_id: string | null;
  pen_id: string | null;
  born_alive: number;
  stillborn: number;
  mummified: number;
  weaned_count: number;
  farrowing_date: string | null;
  weaning_date: string | null;
  expected_farrowing_date: string | null;
  status: LitterStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  sow?: Pig;
  boar?: Pig;
  pen?: Pen;
}

export interface BreedingRecord {
  id: string;
  sow_id: string;
  boar_id: string | null;
  breeding_date: string;
  breeding_type: "natural" | "artificial_insemination" | null;
  expected_farrowing_date: string | null;
  pregnancy_confirmed: boolean;
  result: BreedingResult;
  litter_id: string | null;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  sow?: Pig;
  boar?: Pig;
  litter?: Litter;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  task_type: TaskType;
  pig_id: string | null;
  litter_id: string | null;
  pen_id: string | null;
  due_date: string;
  priority: TaskPriority;
  status: TaskStatus;
  assigned_to: string | null;
  completed_at: string | null;
  completed_by: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Joined fields
  pig?: Pig;
  litter?: Litter;
  pen?: Pen;
  assignee?: Profile;
}

export interface Medication {
  id: string;
  name: string;
  type: MedicationType | null;
  dosage_unit: string;
  withdrawal_days: number;
  instructions: string | null;
  is_active: boolean;
  created_at: string;
}

export interface HealthRecord {
  id: string;
  pig_id: string;
  record_type: HealthRecordType;
  diagnosis: string | null;
  symptoms: string | null;
  medication_id: string | null;
  dosage_given: number | null;
  treatment_date: string;
  withdrawal_end_date: string | null;
  is_under_withdrawal: boolean;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  // Joined fields
  pig?: Pig;
  medication?: Medication;
}

export interface FeedType {
  id: string;
  name: string;
  category: string | null;
  protein_percentage: number | null;
  cost_per_kg: number | null;
  is_active: boolean;
  created_at: string;
}

export interface FeedingRecord {
  id: string;
  feed_type_id: string;
  pen_id: string | null;
  pig_id: string | null;
  quantity_kg: number;
  feeding_date: string;
  recorded_by: string | null;
  created_at: string;
  // Joined fields
  feed_type?: FeedType;
  pen?: Pen;
  pig?: Pig;
}

export interface Sale {
  id: string;
  pig_id: string;
  sale_date: string;
  sale_type: SaleType | null;
  buyer_name: string | null;
  buyer_phone: string | null;
  weight_at_sale: number | null;
  price_per_kg: number | null;
  total_price: number;
  payment_status: PaymentStatus;
  notes: string | null;
  recorded_by: string | null;
  created_at: string;
  // Joined fields
  pig?: Pig;
}

export interface MortalityRecord {
  id: string;
  pig_id: string;
  death_date: string;
  cause: string | null;
  recorded_by: string | null;
  notes: string | null;
  created_at: string;
  // Joined fields
  pig?: Pig;
}

// Dashboard stats
export interface DashboardStats {
  totalPigs: number;
  activeSows: number;
  activeBoars: number;
  pregnantSows: number;
  pendingTasks: number;
  overdueTasks: number;
  upcomingFarrowings: number;
  pigsUnderWithdrawal: number;
  recentSales: number;
  recentMortality: number;
}
