"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, TrendingDown, DollarSign, AlertCircle, 
  Download, Calendar, PieChart, BarChart3, Shield,
  ArrowUpRight, ArrowDownRight, Minus
} from "lucide-react";

interface ExpenseCategory {
  category: string;
  label: string;
  total: number;
  count: number;
  icon: React.ReactNode;
  color: string;
}

interface RevenueSource {
  source: string;
  label: string;
  total: number;
  count: number;
}

interface ProfitLossData {
  totalRevenue: number;
  totalExpenses: number;
  netProfitLoss: number;
  profitMargin: number;
  expenses: ExpenseCategory[];
  revenues: RevenueSource[];
}

export default function ProfitLossPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [data, setData] = useState<ProfitLossData | null>(null);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), 0, 1).toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
  });
  const [period, setPeriod] = useState<string>("ytd");

  useEffect(() => {
    checkAuthorization();
  }, []);

  useEffect(() => {
    if (authorized) {
      fetchProfitLossData();
    }
  }, [authorized, dateRange]);

  const checkAuthorization = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role === "owner") {
      setAuthorized(true);
      setUserRole(profile.role);
    }
    setLoading(false);
  };

  const handlePeriodChange = (value: string) => {
    setPeriod(value);
    const today = new Date();
    let start: Date;

    switch (value) {
      case "today":
        start = today;
        break;
      case "week":
        start = new Date(today.setDate(today.getDate() - 7));
        break;
      case "month":
        start = new Date(today.getFullYear(), today.getMonth(), 1);
        break;
      case "quarter":
        const quarter = Math.floor(today.getMonth() / 3);
        start = new Date(today.getFullYear(), quarter * 3, 1);
        break;
      case "ytd":
        start = new Date(today.getFullYear(), 0, 1);
        break;
      case "year":
        start = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
        break;
      case "all":
        start = new Date(2020, 0, 1);
        break;
      default:
        start = new Date(today.getFullYear(), 0, 1);
    }

    setDateRange({
      startDate: start.toISOString().split("T")[0],
      endDate: new Date().toISOString().split("T")[0],
    });
  };

  const fetchProfitLossData = async () => {
    setLoading(true);

    try {
      // Fetch all revenue (sales)
      const { data: salesData } = await supabase
        .from("sales")
        .select("total_price, sale_type, sale_date")
        .gte("sale_date", dateRange.startDate)
        .lte("sale_date", dateRange.endDate);

      // Fetch all expense categories
      const [vetCosts, vaccineCosts, treatmentCosts, feedCosts, wages, water, electricity, sanitation] = await Promise.all([
        supabase.from("vet_costs").select("amount, service_date").gte("service_date", dateRange.startDate).lte("service_date", dateRange.endDate),
        supabase.from("vaccine_costs").select("total_cost, vaccine_date").gte("vaccine_date", dateRange.startDate).lte("vaccine_date", dateRange.endDate),
        supabase.from("treatment_costs").select("total_cost, treatment_date").gte("treatment_date", dateRange.startDate).lte("treatment_date", dateRange.endDate),
        supabase.from("litter_daily_feed").select("total_cost, feed_date").gte("feed_date", dateRange.startDate).lte("feed_date", dateRange.endDate),
        supabase.from("employee_wages").select("total_wage, wage_period_start").gte("wage_period_start", dateRange.startDate).lte("wage_period_start", dateRange.endDate),
        supabase.from("water_expenses").select("total_amount, expense_date").gte("expense_date", dateRange.startDate).lte("expense_date", dateRange.endDate),
        supabase.from("electricity_expenses").select("total_amount, expense_date").gte("expense_date", dateRange.startDate).lte("expense_date", dateRange.endDate),
        supabase.from("sanitation_expenses").select("total_cost, expense_date").gte("expense_date", dateRange.startDate).lte("expense_date", dateRange.endDate),
      ]);

      // Calculate totals
      const revenueByType: { [key: string]: { total: number; count: number } } = {};
      (salesData || []).forEach((sale: any) => {
        const type = sale.sale_type || "other";
        if (!revenueByType[type]) revenueByType[type] = { total: 0, count: 0 };
        revenueByType[type].total += Number(sale.total_price) || 0;
        revenueByType[type].count += 1;
      });

      const revenues: RevenueSource[] = Object.entries(revenueByType).map(([source, data]) => ({
        source,
        label: source.charAt(0).toUpperCase() + source.slice(1).replace(/_/g, " "),
        total: data.total,
        count: data.count,
      }));

      const totalRevenue = revenues.reduce((sum, r) => sum + r.total, 0);

      // Calculate expense totals
      const expenses: ExpenseCategory[] = [
        {
          category: "vet",
          label: "Veterinary Services",
          total: (vetCosts.data || []).reduce((sum: number, r: any) => sum + (Number(r.amount) || 0), 0),
          count: (vetCosts.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-red-500",
        },
        {
          category: "vaccine",
          label: "Vaccines",
          total: (vaccineCosts.data || []).reduce((sum: number, r: any) => sum + (Number(r.total_cost) || 0), 0),
          count: (vaccineCosts.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-blue-500",
        },
        {
          category: "treatment",
          label: "Treatments",
          total: (treatmentCosts.data || []).reduce((sum: number, r: any) => sum + (Number(r.total_cost) || 0), 0),
          count: (treatmentCosts.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-purple-500",
        },
        {
          category: "feed",
          label: "Feed Costs",
          total: (feedCosts.data || []).reduce((sum: number, r: any) => sum + (Number(r.total_cost) || 0), 0),
          count: (feedCosts.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-amber-500",
        },
        {
          category: "wages",
          label: "Employee Wages",
          total: (wages.data || []).reduce((sum: number, r: any) => sum + (Number(r.total_wage) || 0), 0),
          count: (wages.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-green-500",
        },
        {
          category: "water",
          label: "Water Expenses",
          total: (water.data || []).reduce((sum: number, r: any) => sum + (Number(r.total_amount) || 0), 0),
          count: (water.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-cyan-500",
        },
        {
          category: "electricity",
          label: "Electricity",
          total: (electricity.data || []).reduce((sum: number, r: any) => sum + (Number(r.total_amount) || 0), 0),
          count: (electricity.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-yellow-500",
        },
        {
          category: "sanitation",
          label: "Sanitation",
          total: (sanitation.data || []).reduce((sum: number, r: any) => sum + (Number(r.total_cost) || 0), 0),
          count: (sanitation.data || []).length,
          icon: <BarChart3 className="h-4 w-4" />,
          color: "bg-teal-500",
        },
      ];

      const totalExpenses = expenses.reduce((sum, e) => sum + e.total, 0);
      const netProfitLoss = totalRevenue - totalExpenses;
      const profitMargin = totalRevenue > 0 ? (netProfitLoss / totalRevenue) * 100 : 0;

      setData({
        totalRevenue,
        totalExpenses,
        netProfitLoss,
        profitMargin,
        expenses,
        revenues,
      });
    } catch (err) {
      console.error("Error fetching P&L data:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const exportToCSV = () => {
    if (!data) return;

    let csv = "Profit & Loss Statement\n";
    csv += `Period: ${dateRange.startDate} to ${dateRange.endDate}\n\n`;
    
    csv += "REVENUE\n";
    csv += "Source,Count,Amount\n";
    data.revenues.forEach(r => {
      csv += `${r.label},${r.count},${r.total}\n`;
    });
    csv += `Total Revenue,,${data.totalRevenue}\n\n`;

    csv += "EXPENSES\n";
    csv += "Category,Count,Amount\n";
    data.expenses.forEach(e => {
      csv += `${e.label},${e.count},${e.total}\n`;
    });
    csv += `Total Expenses,,${data.totalExpenses}\n\n`;

    csv += `NET PROFIT/LOSS,,${data.netProfitLoss}\n`;
    csv += `Profit Margin,,${data.profitMargin.toFixed(2)}%\n`;

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `profit-loss-${dateRange.startDate}-to-${dateRange.endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardHeader className="text-center">
            <Shield className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <CardTitle>Access Restricted</CardTitle>
            <CardDescription>
              Only farm owners and managers can access the Profit & Loss dashboard.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Please contact your farm owner if you need access to financial reports.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Profit & Loss</h1>
          <p className="text-muted-foreground">
            Automated financial performance analysis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">
            <Shield className="h-3 w-3 mr-1" />
            {userRole === "owner" ? "Owner Access" : "Manager Access"}
          </Badge>
          <Button variant="outline" size="sm" onClick={exportToCSV} disabled={!data}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Date Range Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Report Period
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <Label>Quick Select</Label>
              <Select value={period} onValueChange={handlePeriodChange}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">Last 7 Days</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="quarter">This Quarter</SelectItem>
                  <SelectItem value="ytd">Year to Date</SelectItem>
                  <SelectItem value="year">Last 12 Months</SelectItem>
                  <SelectItem value="all">All Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => {
                  setDateRange({ ...dateRange, startDate: e.target.value });
                  setPeriod("custom");
                }}
              />
            </div>
            <div className="space-y-2">
              <Label>End Date</Label>
              <Input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => {
                  setDateRange({ ...dateRange, endDate: e.target.value });
                  setPeriod("custom");
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {data && (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                <ArrowUpRight className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{formatCurrency(data.totalRevenue)}</div>
                <p className="text-xs text-muted-foreground">
                  From {data.revenues.reduce((sum, r) => sum + r.count, 0)} sales
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                <ArrowDownRight className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{formatCurrency(data.totalExpenses)}</div>
                <p className="text-xs text-muted-foreground">
                  Across {data.expenses.filter(e => e.count > 0).length} categories
                </p>
              </CardContent>
            </Card>

            <Card className={data.netProfitLoss >= 0 ? "border-green-200 bg-green-50/50" : "border-red-200 bg-red-50/50"}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Net Profit/Loss</CardTitle>
                {data.netProfitLoss >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-500" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-500" />
                )}
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${data.netProfitLoss >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {formatCurrency(data.netProfitLoss)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {data.netProfitLoss >= 0 ? "Profit" : "Loss"} for period
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Profit Margin</CardTitle>
                <PieChart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${data.profitMargin >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {data.profitMargin.toFixed(1)}%
                </div>
                <Progress 
                  value={Math.min(Math.abs(data.profitMargin), 100)} 
                  className={`mt-2 ${data.profitMargin >= 0 ? "[&>div]:bg-green-500" : "[&>div]:bg-red-500"}`}
                />
              </CardContent>
            </Card>
          </div>

          {/* Detailed Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Revenue Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-500" />
                  Revenue Breakdown
                </CardTitle>
                <CardDescription>Income sources for the period</CardDescription>
              </CardHeader>
              <CardContent>
                {data.revenues.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Source</TableHead>
                        <TableHead className="text-right">Count</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.revenues.map((revenue) => (
                        <TableRow key={revenue.source}>
                          <TableCell className="font-medium">{revenue.label}</TableCell>
                          <TableCell className="text-right">{revenue.count}</TableCell>
                          <TableCell className="text-right text-green-600">{formatCurrency(revenue.total)}</TableCell>
                        </TableRow>
                      ))}
                      <TableRow className="bg-muted/50 font-bold">
                        <TableCell>Total Revenue</TableCell>
                        <TableCell className="text-right">{data.revenues.reduce((sum, r) => sum + r.count, 0)}</TableCell>
                        <TableCell className="text-right text-green-600">{formatCurrency(data.totalRevenue)}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    No revenue recorded for this period
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Expense Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-red-500" />
                  Expense Breakdown
                </CardTitle>
                <CardDescription>Cost categories for the period</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Records</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.expenses.map((expense) => (
                      <TableRow key={expense.category}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`h-2 w-2 rounded-full ${expense.color}`} />
                            <span className="font-medium">{expense.label}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">{expense.count}</TableCell>
                        <TableCell className="text-right text-red-600">{formatCurrency(expense.total)}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-muted/50 font-bold">
                      <TableCell>Total Expenses</TableCell>
                      <TableCell className="text-right">{data.expenses.reduce((sum, e) => sum + e.count, 0)}</TableCell>
                      <TableCell className="text-right text-red-600">{formatCurrency(data.totalExpenses)}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>

          {/* Visual Expense Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Expense Distribution</CardTitle>
              <CardDescription>Percentage breakdown of operating costs</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.expenses
                  .filter(e => e.total > 0)
                  .sort((a, b) => b.total - a.total)
                  .map((expense) => {
                    const percentage = data.totalExpenses > 0 ? (expense.total / data.totalExpenses) * 100 : 0;
                    return (
                      <div key={expense.category} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{expense.label}</span>
                          <span className="text-muted-foreground">
                            {formatCurrency(expense.total)} ({percentage.toFixed(1)}%)
                          </span>
                        </div>
                        <Progress value={percentage} className={`h-2 [&>div]:${expense.color}`} />
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
