'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Package,
  ShoppingCart,
} from 'lucide-react';

interface FinancialData {
  totalRevenue: number;
  totalFeedCost: number;
  totalMedicineCost: number;
  netProfit: number;
  profitMargin: number;
  pigsSold: number;
  avgSalePrice: number;
  revenueByMonth: { month: string; revenue: number }[];
  costBreakdown: { name: string; value: number }[];
  profitTrend: { month: string; profit: number; revenue: number; costs: number }[];
}

const CHART_COLORS = {
  primary: '#4d7c0f',
  secondary: '#d4a373',
  destructive: '#b91c1c',
  success: '#16a34a',
};

export default function FinancesPage() {
  const [data, setData] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('6months');
  const [userRole, setUserRole] = useState<string>('');

  const supabase = createClient();

  useEffect(() => {
    const fetchUserRole = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();

        setUserRole(profile?.role || 'attendant');
      }
    };

    fetchUserRole();
  }, []);

  useEffect(() => {
    fetchFinancials();
  }, [period]);

  const fetchFinancials = async () => {
    setLoading(true);

    const months = period === '12months' ? 12 : period === '3months' ? 3 : 6;
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    const startDateStr = startDate.toISOString().split('T')[0];

    const [salesRes, feedingRes, healthRes] = await Promise.all([
      supabase
        .from('sales')
        .select('id, sale_date, total_price, weight_at_sale, price_per_kg')
        .gte('sale_date', startDateStr),
      supabase
        .from('feeding_records')
        .select('id, feeding_date, quantity_kg, feed_type:feed_types(cost_per_kg)')
        .gte('feeding_date', startDateStr),
      supabase
        .from('health_records')
        .select('id, treatment_date, medication:medications(name)')
        .gte('treatment_date', startDateStr),
    ]);

    const sales = salesRes.data || [];
    const feeding = feedingRes.data || [];

    // Calculate totals
    const totalRevenue = sales.reduce((sum, s) => sum + (s.total_price || 0), 0);
    const totalFeedCost = feeding.reduce((sum, f) => {
      const costPerKg = (f as any).feed_type?.cost_per_kg || 0;
      return sum + costPerKg * (f.quantity_kg || 0);
    }, 0);

    const totalMedicineCost = 5000; // Placeholder - would need medicine pricing
    const totalCosts = totalFeedCost + totalMedicineCost;
    const netProfit = totalRevenue - totalCosts;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    const pigsSold = sales.length;
    const avgSalePrice = pigsSold > 0 ? totalRevenue / pigsSold : 0;

    // Generate month labels
    const monthLabels: string[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      monthLabels.push(
        d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
      );
    }

    // Revenue by month
    const revenueByMonth = monthLabels.map((month, idx) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (months - 1 - idx));
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);

      const monthSales = sales.filter((s) => {
        const saleDate = new Date(s.sale_date);
        return saleDate >= monthStart && saleDate <= monthEnd;
      });

      return {
        month,
        revenue: monthSales.reduce((sum, s) => sum + (s.total_price || 0), 0),
      };
    });

    // Cost breakdown
    const costBreakdown = [
      { name: 'Feed', value: totalFeedCost },
      { name: 'Medicine', value: totalMedicineCost },
    ];

    // Profit trend
    const profitTrend = monthLabels.map((month, idx) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (months - 1 - idx));
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);

      const monthSales = sales.filter((s) => {
        const saleDate = new Date(s.sale_date);
        return saleDate >= monthStart && saleDate <= monthEnd;
      });

      const monthFeeding = feeding.filter((f) => {
        const date = new Date(f.feeding_date);
        return date >= monthStart && date <= monthEnd;
      });

      const monthRevenue = monthSales.reduce((sum, s) => sum + (s.total_price || 0), 0);
      const monthCosts =
        monthFeeding.reduce((sum, f) => {
          const costPerKg = (f as any).feed_type?.cost_per_kg || 0;
          return sum + costPerKg * (f.quantity_kg || 0);
        }, 0) +
        totalMedicineCost / 12;

      return {
        month,
        revenue: monthRevenue,
        costs: monthCosts,
        profit: monthRevenue - monthCosts,
      };
    });

    setData({
      totalRevenue,
      totalFeedCost,
      totalMedicineCost,
      netProfit,
      profitMargin,
      pigsSold,
      avgSalePrice,
      revenueByMonth,
      costBreakdown,
      profitTrend,
    });

    setLoading(false);
  };

  // Restrict access to owners and managers
  if (userRole && userRole !== 'owner' && userRole !== 'manager') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground mb-2">Access Restricted</p>
            <p className="text-sm">Only owners and managers can view financial data.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading financial data...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">No financial data available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Financial Dashboard</h1>
          <p className="text-muted-foreground">Revenue, costs, and profit analysis</p>
        </div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="3months">Last 3 Months</SelectItem>
            <SelectItem value="6months">Last 6 Months</SelectItem>
            <SelectItem value="12months">Last 12 Months</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">
                P{data.totalRevenue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {data.pigsSold} pigs sold
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Costs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">
                P{(data.totalFeedCost + data.totalMedicineCost).toLocaleString('en-US', {
                  maximumFractionDigits: 0,
                })}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Feed + Medicine
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Net Profit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {data.netProfit >= 0 ? (
                <TrendingUp className="h-5 w-5 text-success" />
              ) : (
                <TrendingDown className="h-5 w-5 text-destructive" />
              )}
              <span
                className={`text-2xl font-bold ${
                  data.netProfit >= 0 ? 'text-success' : 'text-destructive'
                }`}
              >
                P{data.netProfit.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {data.profitMargin.toFixed(1)}% margin
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Sale Price
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">
                P{data.avgSalePrice.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              per pig
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => [
                    `P${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
                    'Revenue',
                  ]}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="revenue" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profit vs Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.profitTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => [
                    `P${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,
                  ]}
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke={CHART_COLORS.success}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  name="Profit"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Cost Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Cost Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.costBreakdown.map((cost) => (
              <div key={cost.name} className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{cost.name}</span>
                <div className="flex items-center gap-4">
                  <div className="w-32 bg-muted rounded-full h-2">
                    <div
                      className="bg-primary h-2 rounded-full"
                      style={{
                        width: `${
                          ((cost.value /
                            (data.totalFeedCost + data.totalMedicineCost)) *
                            100) ||
                          0
                        }%`,
                      }}
                    ></div>
                  </div>
                  <span className="text-sm font-semibold text-foreground min-w-24">
                    P{cost.value.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
