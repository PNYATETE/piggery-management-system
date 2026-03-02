'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  AlertCircle,
  Download,
  Filter,
  Search,
} from 'lucide-react';

interface SowProfitData {
  sow_id: string;
  sow_tag: string;
  lifetime_profit: number;
  roi_percent: number;
  total_revenue: number;
  total_costs: number;
  total_parities: number;
  avg_piglets_weaned: number;
  status: 'active' | 'culled';
}

interface ParityProfitData {
  parity_number: number;
  revenue: number;
  costs: number;
  profit: number;
  piglets_weaned: number;
  farrowing_date: string;
}

const COLORS = {
  profit: '#16a34a',
  loss: '#b91c1c',
  neutral: '#64748b',
  primary: '#4d7c0f',
};

export default function ProfitAnalysisPage() {
  const [sowProfits, setSowProfits] = useState<SowProfitData[]>([]);
  const [selectedSow, setSelectedSow] = useState<SowProfitData | null>(null);
  const [parityProfits, setParityProfits] = useState<ParityProfitData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'roi' | 'profit' | 'parities'>('roi');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'culled'>('all');

  useEffect(() => {
    const fetchProfitData = async () => {
      try {
        setLoading(true);
        const supabase = createClient();
        
        // Get authenticated user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Fetch sow profit summary
        const { data: profitData } = await supabase
          .from('sow_profit_summary')
          .select('*')
          .order('roi_percent', { ascending: false });

        if (profitData) {
          setSowProfits(profitData as SowProfitData[]);
          if (profitData.length > 0) {
            setSelectedSow(profitData[0] as SowProfitData);
            await fetchParityProfits((profitData[0] as SowProfitData).sow_id);
          }
        }
      } catch (error) {
        console.error('Error fetching profit data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfitData();
  }, []);

  const fetchParityProfits = async (sowId: string) => {
    try {
      const supabase = createClient();
      const { data } = await supabase
        .from('sow_parity_profit')
        .select('*')
        .eq('sow_id', sowId)
        .order('parity_number', { ascending: true });

      if (data) {
        setParityProfits(data as ParityProfitData[]);
      }
    } catch (error) {
      console.error('Error fetching parity profits:', error);
    }
  };

  const handleSowSelect = (sow: SowProfitData) => {
    setSelectedSow(sow);
    fetchParityProfits(sow.sow_id);
  };

  const filteredAndSortedSows = sowProfits
    .filter(sow => {
      const matchesSearch = sow.sow_tag.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'all' || sow.status === filterStatus;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'roi') return b.roi_percent - a.roi_percent;
      if (sortBy === 'profit') return b.lifetime_profit - a.lifetime_profit;
      return b.total_parities - a.total_parities;
    });

  const topProfitableSows = [...filteredAndSortedSows].sort((a, b) => b.roi_percent - a.roi_percent).slice(0, 5);
  const lowProfitSows = [...filteredAndSortedSows].filter(s => s.roi_percent < 0).slice(0, 3);

  const farmTotals = {
    totalProfit: sowProfits.reduce((sum, sow) => sum + sow.lifetime_profit, 0),
    averageROI: sowProfits.length > 0 ? sowProfits.reduce((sum, sow) => sum + sow.roi_percent, 0) / sowProfits.length : 0,
    totalRevenue: sowProfits.reduce((sum, sow) => sum + sow.total_revenue, 0),
    totalCosts: sowProfits.reduce((sum, sow) => sum + sow.total_costs, 0),
  };

  const profitabilityChart = topProfitableSows.map(sow => ({
    name: sow.sow_tag,
    roi: sow.roi_percent,
    profit: sow.lifetime_profit,
  }));

  const costBreakdownData = [
    {
      name: 'Breeding Costs',
      value: Math.round(farmTotals.totalCosts * 0.15),
    },
    {
      name: 'Feed Costs',
      value: Math.round(farmTotals.totalCosts * 0.45),
    },
    {
      name: 'Health Costs',
      value: Math.round(farmTotals.totalCosts * 0.20),
    },
    {
      name: 'Labor',
      value: Math.round(farmTotals.totalCosts * 0.15),
    },
    {
      name: 'Other',
      value: Math.round(farmTotals.totalCosts * 0.05),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Profit Analysis</h1>
        <p className="text-muted-foreground mt-2">Per-sow profitability tracking and cost analysis</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Farm Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${farmTotals.totalProfit.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">Lifetime across all sows</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Average ROI</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${farmTotals.averageROI >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {farmTotals.averageROI.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">Per sow average</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${farmTotals.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">From sales</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Costs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${farmTotals.totalCosts.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground mt-1">Across all operations</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sow List */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Sow Profitability</CardTitle>
              <CardDescription>Ranked by ROI</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search sow..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="Sort by..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="roi">Sort by ROI</SelectItem>
                    <SelectItem value="profit">Sort by Profit</SelectItem>
                    <SelectItem value="parities">Sort by Parities</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={(value: any) => setFilterStatus(value)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue placeholder="Status..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="culled">Culled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="max-h-[500px] overflow-y-auto space-y-2">
                {filteredAndSortedSows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No sows found</p>
                ) : (
                  filteredAndSortedSows.map((sow) => (
                    <button
                      key={sow.sow_id}
                      onClick={() => handleSowSelect(sow)}
                      className={`w-full p-3 rounded-lg border-2 transition-all text-left text-sm ${
                        selectedSow?.sow_id === sow.sow_id
                          ? 'border-primary bg-primary/5'
                          : 'border-transparent hover:border-border'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{sow.sow_tag}</p>
                          <p className="text-xs text-muted-foreground">{sow.total_parities} parities</p>
                        </div>
                        <div className="text-right">
                          <p className={`font-bold ${sow.roi_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {sow.roi_percent.toFixed(0)}%
                          </p>
                          <p className="text-xs text-muted-foreground">${sow.lifetime_profit.toFixed(0)}</p>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sow Details */}
        <div className="lg:col-span-2 space-y-6">
          {selectedSow && (
            <>
              {/* Sow Detail Card */}
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle>{selectedSow.sow_tag}</CardTitle>
                      <CardDescription>{selectedSow.status === 'active' ? 'Active Sow' : 'Culled'}</CardDescription>
                    </div>
                    <Button size="sm" variant="outline">
                      <Download className="h-4 w-4 mr-2" />
                      Export
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Lifetime Profit</p>
                      <p className={`text-lg font-semibold ${selectedSow.lifetime_profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        ${selectedSow.lifetime_profit.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">ROI</p>
                      <p className={`text-lg font-semibold ${selectedSow.roi_percent >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {selectedSow.roi_percent.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Revenue</p>
                      <p className="text-lg font-semibold">${selectedSow.total_revenue.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Total Costs</p>
                      <p className="text-lg font-semibold">${selectedSow.total_costs.toFixed(2)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Parity Profit Chart */}
              {parityProfits.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Parity Profitability</CardTitle>
                    <CardDescription>Per breeding cycle</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={parityProfits}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="parity_number" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="revenue" fill={COLORS.primary} name="Revenue" />
                        <Bar dataKey="costs" fill={COLORS.loss} name="Costs" />
                        <Bar dataKey="profit" fill={COLORS.profit} name="Profit" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Top Profitable Sows */}
          <Card>
            <CardHeader>
              <CardTitle>Top Profitable Sows</CardTitle>
              <CardDescription>Highest ROI performers</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={profitabilityChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="roi" fill={COLORS.primary} name="ROI %" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Alerts */}
          {lowProfitSows.length > 0 && (
            <Card className="border-orange-200 bg-orange-50">
              <CardHeader>
                <div className="flex gap-2">
                  <AlertCircle className="h-5 w-5 text-orange-600" />
                  <CardTitle className="text-orange-900">Low Profitability Alert</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-orange-800 mb-3">
                  The following sows have negative ROI and should be reviewed for culling:
                </p>
                <ul className="space-y-2">
                  {lowProfitSows.map((sow) => (
                    <li key={sow.sow_id} className="flex justify-between text-sm">
                      <span>{sow.sow_tag}</span>
                      <span className="font-semibold text-orange-600">{sow.roi_percent.toFixed(1)}% ROI</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
