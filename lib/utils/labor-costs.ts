import { createClient } from '@/lib/supabase/server';

export interface LaborCostAllocation {
  totalCost: number;
  costPerSow: number;
  costPerParity: number;
  allocation: {
    sowId: string;
    parityNumber: number;
    allocatedCost: number;
  }[];
}

export async function getActiveSowsForAllocation(farmId: string, date: string) {
  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from('sow_parities')
    .select('sow_id, parity_number, farrowing_date, weaning_date')
    .eq('farm_id', farmId)
    .lte('farrowing_date', date)
    .or(`weaning_date.is.null,weaning_date.gt.${date}`);

  if (error) throw error;
  return data || [];
}

export async function calculateLaborAllocation(
  farmId: string,
  totalCost: number,
  allocationMethod: string,
  sowId?: string,
  parityNumber?: number
): Promise<LaborCostAllocation> {
  const supabase = await createClient();

  if (allocationMethod === 'per_sow' && sowId) {
    return {
      totalCost,
      costPerSow: totalCost,
      costPerParity: 0,
      allocation: [{ sowId, parityNumber: parityNumber || 0, allocatedCost: totalCost }],
    };
  }

  if (allocationMethod === 'per_parity' && sowId && parityNumber) {
    return {
      totalCost,
      costPerSow: 0,
      costPerParity: totalCost,
      allocation: [{ sowId, parityNumber, allocatedCost: totalCost }],
    };
  }

  // Farm-wide allocation - split among all active sows
  const activeSows = await getActiveSowsForAllocation(farmId, new Date().toISOString().split('T')[0]);
  const costPerSow = activeSows.length > 0 ? totalCost / activeSows.length : 0;

  return {
    totalCost,
    costPerSow,
    costPerParity: 0,
    allocation: activeSows.map((sow: any) => ({
      sowId: sow.sow_id,
      parityNumber: sow.parity_number,
      allocatedCost: costPerSow,
    })),
  };
}

export async function getLaborCostsByCategory(farmId: string, startDate: string, endDate: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('labor_costs')
    .select('labor_category, total_cost, cost_date')
    .eq('farm_id', farmId)
    .gte('cost_date', startDate)
    .lte('cost_date', endDate)
    .order('cost_date', { ascending: false });

  if (error) throw error;

  const summary = data?.reduce((acc: any, cost: any) => {
    const category = cost.labor_category;
    acc[category] = (acc[category] || 0) + (cost.total_cost || 0);
    return acc;
  }, {}) || {};

  return {
    total: Object.values(summary).reduce((a: number, b: any) => a + b, 0),
    byCategory: summary,
    records: data || [],
  };
}

export async function getSowLaborCosts(sowId: string) {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('labor_costs')
    .select('*')
    .eq('sow_id', sowId)
    .order('cost_date', { ascending: false });

  if (error) throw error;

  const total = data?.reduce((sum, cost) => sum + (cost.total_cost || 0), 0) || 0;

  return {
    total,
    byCategoryAndParity: data?.reduce((acc: any, cost: any) => {
      const key = `${cost.labor_category}_P${cost.parity_number}`;
      acc[key] = (acc[key] || 0) + (cost.total_cost || 0);
      return acc;
    }, {}) || {},
    records: data || [],
  };
}
