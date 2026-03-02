"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Users,
  DollarSign,
  Baby,
  Skull,
} from "lucide-react";

interface AnalyticsData {
  totalPigs: number;
  activePigs: number;
  soldPigs: number;
  deadPigs: number;
  totalRevenue: number;
  totalLitters: number;
  avgLitterSize: number;
  mortalityRate: number;
  pigsByClass: { name: string; value: number }[];
  salesByMonth: { month: string; revenue: number; count: number }[];
  littersByMonth: { month: string; born: number; weaned: number }[];
  feedCostByMonth: { month: string; cost: number }[];
}

// Colors computed in JavaScript for Recharts
const CHART_COLORS = {
  primary: "#4d7c0f",    // oklch(0.45 0.12 145) approximation
  secondary: "#d4a373",  // oklch(0.75 0.14 55) approximation
  success: "#4d7c0f",    // same as primary
  destructive: "#b91c1c", // oklch(0.55 0.22 25) approximation
  chart1: "#4d7c0f",
  chart2: "#d4a373",
  chart3: "#0891b2",
  chart4: "#ea580c",
  chart5: "#7c3aed",
};

const PIE_COLORS = [
  CHART_COLORS.chart1,
  CHART_COLORS.chart2,
  CHART_COLORS.chart3,
  CHART_COLORS.chart4,
  CHART_COLORS.chart5,
];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("6months");

  const supabase = createClient();

  const fetchAnalytics = async () => {
    setLoading(true);

    const months = period === "12months" ? 12 : period === "3months" ? 3 : 6;
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);
    const startDateStr = startDate.toISOString().split("T")[0];

    const [pigsRes, salesRes, littersRes, feedingRes, mortalityRes] =
      await Promise.all([
        supabase.from("pigs").select("id, pig_class, status"),
        supabase
          .from("sales")
          .select("id, sale_date, total_price")
          .gte("sale_date", startDateStr),
        supabase
          .from("litters")
          .select("id, farrowing_date, born_alive, weaned_count")
          .gte("farrowing_date", startDateStr),
        supabase
          .from("feeding_records")
          .select("id, feeding_date, quantity_kg, feed_type:feed_types(cost_per_kg)")
          .gte("feeding_date", startDateStr),
        supabase
          .from("mortality_records")
          .select("id, death_date")
          .gte("death_date", startDateStr),
      ]);

    const pigs = pigsRes.data || [];
    const sales = salesRes.data || [];
    const litters = littersRes.data || [];
    const feeding = feedingRes.data || [];
    const mortality = mortalityRes.data || [];

    // Calculate stats
    const totalPigs = pigs.length;
    const activePigs = pigs.filter((p) => p.status === "active").length;
    const soldPigs = pigs.filter((p) => p.status === "sold").length;
    const deadPigs = pigs.filter((p) => p.status === "dead").length;
    const totalRevenue = sales.reduce((sum, s) => sum + (s.total_price || 0), 0);
    const totalLitters = litters.length;
    const totalBorn = litters.reduce((sum, l) => sum + (l.born_alive || 0), 0);
    const avgLitterSize = totalLitters > 0 ? totalBorn / totalLitters : 0;
    const mortalityRate =
      activePigs + deadPigs > 0
        ? (deadPigs / (activePigs + deadPigs)) * 100
        : 0;

    // Pigs by class
    const classCount: Record<string, number> = {};
    pigs.forEach((p) => {
      const cls = p.pig_class || "other";
      classCount[cls] = (classCount[cls] || 0) + 1;
    });
    const pigsByClass = Object.entries(classCount).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
    }));

    // Generate month labels
    const monthLabels: string[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      monthLabels.push(d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }));
    }

    // Sales by month
    const salesByMonth = monthLabels.map((month, idx) => {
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
        count: monthSales.length,
      };
    });

    // Litters by month
    const littersByMonth = monthLabels.map((month, idx) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (months - 1 - idx));
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);

      const monthLitters = litters.filter((l) => {
        if (!l.farrowing_date) return false;
        const date = new Date(l.farrowing_date);
        return date >= monthStart && date <= monthEnd;
      });

      return {
        month,
        born: monthLitters.reduce((sum, l) => sum + (l.born_alive || 0), 0),
        weaned: monthLitters.reduce((sum, l) => sum + (l.weaned_count || 0), 0),
      };
    });

    // Feed cost by month
    const feedCostByMonth = monthLabels.map((month, idx) => {
      const d = new Date();
      d.setMonth(d.getMonth() - (months - 1 - idx));
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0);

      const monthFeeding = feeding.filter((f) => {
        const date = new Date(f.feeding_date);
        return date >= monthStart && date <= monthEnd;
      });

      const cost = monthFeeding.reduce((sum, f) => {
        const costPerKg = (f as any).feed_type?.cost_per_kg || 0;
        return sum + costPerKg * (f.quantity_kg || 0);
      }, 0);

      return { month, cost };
    });

    setData({
      totalPigs,
      activePigs,
      soldPigs,
      deadPigs,
      totalRevenue,
      totalLitters,
      avgLitterSize,
      mortalityRate,
      pigsByClass,
      salesByMonth,
      littersByMonth,
      feedCostByMonth,
    });

    setLoading(false);
  };

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading analytics...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">No data available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-muted-foreground">
            Farm performance metrics and insights
          </p>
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Pigs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{data.activePigs}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              of {data.totalPigs} total
            </p>
          </CardContent>
        </Card>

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
                P{data.totalRevenue.toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-success" />
              {data.soldPigs} pigs sold
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Litter Size
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Baby className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold">
                {data.avgLitterSize.toFixed(1)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              from {data.totalLitters} litters
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Mortality Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Skull className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">
                {data.mortalityRate.toFixed(1)}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              {data.mortalityRate < 5 ? (
                <>
                  <TrendingDown className="h-3 w-3 text-success" />
                  Good
                </>
              ) : (
                <>
                  <TrendingUp className="h-3 w-3 text-destructive" />
                  Needs attention
                </>
              )}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.salesByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => [`P${value.toLocaleString()}`, "Revenue"]}
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="revenue" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Herd Composition</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.pigsByClass}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {data.pigsByClass.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [value, "Count"]}
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Litter Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.littersByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="born"
                  name="Born Alive"
                  stroke={CHART_COLORS.primary}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="weaned"
                  name="Weaned"
                  stroke={CHART_COLORS.secondary}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Feed Costs</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.feedCostByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: number) => [`P${value.toLocaleString()}`, "Cost"]}
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                  }}
                />
                <Bar dataKey="cost" fill={CHART_COLORS.chart4} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
