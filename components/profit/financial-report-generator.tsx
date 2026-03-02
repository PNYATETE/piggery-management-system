'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Download, FileText, TrendingUp } from 'lucide-react';

interface SowProfitData {
  sow_id: string;
  sow_tag: string;
  lifetime_profit: number;
  total_revenue: number;
  total_costs: number;
  roi_percent: number;
  total_parities: number;
  avg_piglets_weaned: number;
}

type ReportType = 'all_sows' | 'top_performers' | 'bottom_performers' | 'by_roi';

export function FinancialReportGenerator() {
  const [sowData, setSowData] = useState<SowProfitData[]>([]);
  const [reportType, setReportType] = useState<ReportType>('all_sows');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('sow_profit_summary')
          .select('*')
          .order('roi_percent', { ascending: false });

        if (data) {
          setSowData(data as SowProfitData[]);
        }
      } catch (error) {
        console.error('Error fetching profit data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const getFilteredData = (): SowProfitData[] => {
    switch (reportType) {
      case 'top_performers':
        return sowData.filter((s) => s.roi_percent > 50).slice(0, 10);
      case 'bottom_performers':
        return sowData.filter((s) => s.roi_percent < 0).slice(0, 10);
      case 'by_roi':
        return sowData.sort((a, b) => b.roi_percent - a.roi_percent);
      case 'all_sows':
      default:
        return sowData;
    }
  };

  const generateCSV = () => {
    const data = getFilteredData();
    let csv = 'Sow Profitability Report\n';
    csv += `Generated: ${new Date().toLocaleDateString()}\n`;
    csv += `Report Type: ${reportType.replace(/_/g, ' ').toUpperCase()}\n\n`;

    // Summary
    const totals = {
      profit: data.reduce((sum, s) => sum + s.lifetime_profit, 0),
      revenue: data.reduce((sum, s) => sum + s.total_revenue, 0),
      costs: data.reduce((sum, s) => sum + s.total_costs, 0),
      avgROI: data.reduce((sum, s) => sum + s.roi_percent, 0) / data.length,
    };

    csv += 'SUMMARY\n';
    csv += `Total Profit: $${totals.profit.toFixed(2)}\n`;
    csv += `Total Revenue: $${totals.revenue.toFixed(2)}\n`;
    csv += `Total Costs: $${totals.costs.toFixed(2)}\n`;
    csv += `Average ROI: ${totals.avgROI.toFixed(1)}%\n\n`;

    // Detail table
    csv += 'SOW DETAILS\n';
    csv +=
      'Sow Tag,Parities,Lifetime Profit,Total Revenue,Total Costs,ROI %,Avg Piglets Weaned\n';
    data.forEach((sow) => {
      csv += `${sow.sow_tag},${sow.total_parities},$${sow.lifetime_profit.toFixed(2)},$${sow.total_revenue.toFixed(2)},$${sow.total_costs.toFixed(2)},${sow.roi_percent.toFixed(1)}%,${sow.avg_piglets_weaned.toFixed(1)}\n`;
    });

    return csv;
  };

  const downloadCSV = () => {
    const csv = generateCSV();
    const element = document.createElement('a');
    element.setAttribute('href', `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`);
    element.setAttribute('download', `profit-report-${Date.now()}.csv`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const downloadPDF = () => {
    // PDF generation would require a library like jsPDF
    // For now, just download as CSV
    downloadCSV();
  };

  const displayData = getFilteredData();
  const totalProfit = displayData.reduce((sum, s) => sum + s.lifetime_profit, 0);
  const avgROI = displayData.reduce((sum, s) => sum + s.roi_percent, 0) / displayData.length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Financial Report Generator</CardTitle>
          <CardDescription>Generate and export sow profitability reports</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium">Report Type</label>
              <Select value={reportType} onValueChange={(value: any) => setReportType(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_sows">All Sows</SelectItem>
                  <SelectItem value="top_performers">Top Performers (ROI &gt; 50%)</SelectItem>
                  <SelectItem value="bottom_performers">Bottom Performers (ROI &lt; 0%)</SelectItem>
                  <SelectItem value="by_roi">Ranked by ROI</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end gap-2">
              <Button onClick={downloadCSV} className="flex-1 bg-transparent" variant="outline">
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
              <Button onClick={downloadPDF} variant="outline">
                <FileText className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Report Summary */}
          <div className="bg-slate-50 p-4 rounded-lg space-y-2">
            <p className="text-sm font-medium">Report Summary</p>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Total Sows</p>
                <p className="text-lg font-semibold">{displayData.length}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Total Profit</p>
                <p className="text-lg font-semibold">${totalProfit.toFixed(2)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Average ROI</p>
                <p className="text-lg font-semibold">{avgROI.toFixed(1)}%</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Report Preview */}
      <Card>
        <CardHeader>
          <CardTitle>Report Preview</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading data...</div>
          ) : displayData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No data available for selected report type</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sow Tag</TableHead>
                    <TableHead className="text-right">Parities</TableHead>
                    <TableHead className="text-right">Lifetime Profit</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Costs</TableHead>
                    <TableHead className="text-right">ROI %</TableHead>
                    <TableHead className="text-right">Avg Weaned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayData.map((sow) => (
                    <TableRow key={sow.sow_id}>
                      <TableCell className="font-medium">{sow.sow_tag}</TableCell>
                      <TableCell className="text-right">{sow.total_parities}</TableCell>
                      <TableCell
                        className={`text-right font-semibold ${
                          sow.lifetime_profit >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        ${sow.lifetime_profit.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">${sow.total_revenue.toFixed(2)}</TableCell>
                      <TableCell className="text-right">${sow.total_costs.toFixed(2)}</TableCell>
                      <TableCell
                        className={`text-right font-semibold ${
                          sow.roi_percent >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {sow.roi_percent.toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right">{sow.avg_piglets_weaned.toFixed(1)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
