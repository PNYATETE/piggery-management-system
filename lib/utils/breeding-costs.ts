import { createClient } from '@/lib/supabase/server';

export interface BreedingCost {
  id: string;
  sow_id: string;
  parity_number: number;
  cost_type: 'artificial_insemination' | 'boar_service' | 'breeding_supplies' | 'other';
  amount: number;
  cost_date: string;
  description?: string;
  notes?: string;
  recorded_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface BreedingCostSummary {
  total_lifetime_cost: number;
  total_parity_cost: number;
  cost_by_type: {
    [key: string]: number;
  };
  entry_count: number;
}

/**
 * Get all breeding costs for a sow
 */
export async function getSowBreedingCosts(sowId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('sow_breeding_costs')
    .select('*')
    .eq('sow_id', sowId)
    .order('cost_date', { ascending: false });

  if (error) throw new Error(`Failed to fetch breeding costs: ${error.message}`);
  return data as BreedingCost[];
}

/**
 * Get breeding costs for a specific parity
 */
export async function getParityBreedingCosts(sowId: string, parityNumber: number) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('sow_breeding_costs')
    .select('*')
    .eq('sow_id', sowId)
    .eq('parity_number', parityNumber)
    .order('cost_date', { ascending: false });

  if (error) throw new Error(`Failed to fetch parity breeding costs: ${error.message}`);
  return data as BreedingCost[];
}

/**
 * Calculate breeding cost summary for a sow
 */
export async function calculateBreedingCostSummary(sowId: string): Promise<BreedingCostSummary> {
  const costs = await getSowBreedingCosts(sowId);

  const summary: BreedingCostSummary = {
    total_lifetime_cost: 0,
    total_parity_cost: 0,
    cost_by_type: {},
    entry_count: costs.length,
  };

  costs.forEach((cost) => {
    summary.total_lifetime_cost += cost.amount;
    
    // Group by cost type
    if (!summary.cost_by_type[cost.cost_type]) {
      summary.cost_by_type[cost.cost_type] = 0;
    }
    summary.cost_by_type[cost.cost_type] += cost.amount;
  });

  return summary;
}

/**
 * Calculate breeding cost summary for a specific parity
 */
export async function calculateParityBreedingCostSummary(
  sowId: string,
  parityNumber: number
): Promise<BreedingCostSummary> {
  const costs = await getParityBreedingCosts(sowId, parityNumber);

  const summary: BreedingCostSummary = {
    total_lifetime_cost: 0,
    total_parity_cost: 0,
    cost_by_type: {},
    entry_count: costs.length,
  };

  costs.forEach((cost) => {
    summary.total_parity_cost += cost.amount;
    
    // Group by cost type
    if (!summary.cost_by_type[cost.cost_type]) {
      summary.cost_by_type[cost.cost_type] = 0;
    }
    summary.cost_by_type[cost.cost_type] += cost.amount;
  });

  return summary;
}

/**
 * Get average breeding cost per parity across all sows
 */
export async function getAverageBreedingCostPerParity(farmId?: string) {
  const supabase = await createClient();

  let query = supabase
    .from('sow_breeding_costs')
    .select('parity_number, amount');

  if (farmId) {
    // Would need farm_id in the table to filter by farm
    // For now, we'll assume all data belongs to the authenticated user's farm
  }

  const { data, error } = await query;

  if (error) throw new Error(`Failed to calculate average costs: ${error.message}`);

  const costByParity: { [key: number]: { total: number; count: number } } = {};

  (data as any[]).forEach((item) => {
    if (!costByParity[item.parity_number]) {
      costByParity[item.parity_number] = { total: 0, count: 0 };
    }
    costByParity[item.parity_number].total += item.amount;
    costByParity[item.parity_number].count += 1;
  });

  const averages: { [key: number]: number } = {};
  Object.entries(costByParity).forEach(([parity, stats]) => {
    averages[parseInt(parity)] = stats.total / stats.count;
  });

  return averages;
}
