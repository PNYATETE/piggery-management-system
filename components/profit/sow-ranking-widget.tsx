'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowUp, ArrowDown, TrendingUp } from 'lucide-react';

interface SowRanking {
  sow_id: string;
  sow_tag: string;
  roi_percent: number;
  lifetime_profit: number;
  total_parities: number;
  avg_piglets_weaned: number;
  rank: number;
  trend?: 'up' | 'down' | 'stable';
}

export function SowProfitabilityRankingWidget() {
  const [rankings, setRankings] = useState<SowRanking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRankings = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('sow_profit_summary')
          .select('sow_id, sow_tag, roi_percent, lifetime_profit, total_parities, avg_piglets_weaned')
          .order('roi_percent', { ascending: false })
          .limit(10);

        if (data) {
          const rankedData = (data as any[]).map((sow, index) => ({
            ...sow,
            rank: index + 1,
            trend: index < 3 ? 'up' : index > 6 ? 'down' : 'stable',
          })) as SowRanking[];
          setRankings(rankedData);
        }
      } catch (error) {
        console.error('Error fetching rankings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRankings();
  }, []);

  const getRankColor = (rank: number): string => {
    if (rank === 1) return 'bg-yellow-50 border-yellow-200';
    if (rank === 2) return 'bg-gray-50 border-gray-200';
    if (rank === 3) return 'bg-orange-50 border-orange-200';
    return 'bg-white border-border';
  };

  const getRoiBadgeColor = (roi: number): string => {
    if (roi >= 100) return 'bg-green-100 text-green-800';
    if (roi >= 50) return 'bg-green-50 text-green-700';
    if (roi >= 0) return 'bg-blue-50 text-blue-700';
    if (roi >= -50) return 'bg-orange-50 text-orange-700';
    return 'bg-red-100 text-red-800';
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Top Sow Rankings</CardTitle>
            <CardDescription>By Return on Investment (ROI)</CardDescription>
          </div>
          <TrendingUp className="h-5 w-5 text-primary" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        ) : rankings.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No sow data available</p>
        ) : (
          <div className="space-y-2">
            {rankings.map((sow) => (
              <div
                key={sow.sow_id}
                className={`p-3 rounded-lg border-2 transition-all ${getRankColor(sow.rank)}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1">
                    {/* Rank Badge */}
                    <div className="flex items-center justify-center h-8 w-8 rounded-full font-bold text-xs bg-primary text-primary-foreground flex-shrink-0">
                      {sow.rank}
                    </div>

                    {/* Sow Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm truncate">{sow.sow_tag}</p>
                        {sow.trend === 'up' && (
                          <ArrowUp className="h-3 w-3 text-green-600 flex-shrink-0" />
                        )}
                        {sow.trend === 'down' && (
                          <ArrowDown className="h-3 w-3 text-red-600 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {sow.total_parities} parities • {sow.avg_piglets_weaned.toFixed(1)} avg weaned
                      </p>
                    </div>
                  </div>

                  {/* ROI Badge */}
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <Badge className={getRoiBadgeColor(sow.roi_percent)}>
                      {sow.roi_percent.toFixed(0)}% ROI
                    </Badge>
                    <p className="text-xs font-semibold text-right">
                      ${sow.lifetime_profit.toFixed(0)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
