import { createClient } from '@/lib/supabase/server';

interface SowProfitReport {
  sow_tag: string;
  total_parities: number;
  lifetime_profit: number;
  total_revenue: number;
  total_costs: number;
  roi_percent: number;
  avg_piglets_weaned: number;
  status: string;
}

export async function generateSowProfitReport(): Promise<string> {
  const supabase = await createClient();

  const { data: sowProfits } = await supabase
    .from('sow_profit_summary')
    .select('*')
    .order('lifetime_profit', { ascending: false });

  if (!sowProfits || sowProfits.length === 0) {
    return generateEmptyReport();
  }

  const farmTotals = {
    totalProfit: sowProfits.reduce((sum: number, s: any) => sum + s.lifetime_profit, 0),
    totalRevenue: sowProfits.reduce((sum: number, s: any) => sum + s.total_revenue, 0),
    totalCosts: sowProfits.reduce((sum: number, s: any) => sum + s.total_costs, 0),
    avgROI: sowProfits.reduce((sum: number, s: any) => sum + s.roi_percent, 0) / sowProfits.length,
  };

  const reportDate = new Date().toLocaleDateString();
  let csv = 'Sow Profitability Report\n';
  csv += `Generated: ${reportDate}\n\n`;

  csv += 'FARM SUMMARY\n';
  csv += `Total Profit: $${farmTotals.totalProfit.toFixed(2)}\n`;
  csv += `Total Revenue: $${farmTotals.totalRevenue.toFixed(2)}\n`;
  csv += `Total Costs: $${farmTotals.totalCosts.toFixed(2)}\n`;
  csv += `Average ROI: ${farmTotals.avgROI.toFixed(1)}%\n\n`;

  csv += 'SOW DETAILS\n';
  csv +=
    'Sow Tag,Parities,Lifetime Profit,Total Revenue,Total Costs,ROI %,Avg Piglets Weaned,Status\n';

  sowProfits.forEach((sow: any) => {
    csv += `${sow.sow_tag},${sow.total_parities},$${sow.lifetime_profit.toFixed(2)},$${sow.total_revenue.toFixed(2)},$${sow.total_costs.toFixed(2)},${sow.roi_percent.toFixed(1)}%,${sow.avg_piglets_weaned.toFixed(1)},${sow.status}\n`;
  });

  return csv;
}

function generateEmptyReport(): string {
  let csv = 'Sow Profitability Report\n';
  csv += `Generated: ${new Date().toLocaleDateString()}\n\n`;
  csv += 'No sow data available\n';
  return csv;
}

export function downloadReport(csv: string, filename: string = 'sow-profit-report.csv'): void {
  const element = document.createElement('a');
  element.setAttribute('href', `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`);
  element.setAttribute('download', filename);
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
}
